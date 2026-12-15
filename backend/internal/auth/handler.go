package auth

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/users"
	"github.com/quorum/live-polling-system/utils"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

type registerRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type loginRequest struct {
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func isSecureRequest(c *gin.Context) bool {
	if c.Request.TLS != nil {
		return true
	}
	proto := strings.Split(c.GetHeader("X-Forwarded-Proto"), ",")[0]
	return strings.EqualFold(strings.TrimSpace(proto), "https")
}

func setAuthCookie(c *gin.Context, token string, maxAge int) {
	secure := isSecureRequest(c)
	if secure {
		c.SetSameSite(http.SameSiteNoneMode)
	} else {
		c.SetSameSite(http.SameSiteLaxMode)
	}
	c.SetCookie("quorum_auth", token, maxAge, "/", "", secure, true)
}

func (h *Handler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondError(c, http.StatusBadRequest, "name, email, and password are required")
		return
	}

	user, token, err := h.service.Register(c.Request.Context(), req.Name, req.Email, req.Password)
	if err != nil {
		if errors.Is(err, users.ErrDuplicateEmail) {
			utils.RespondError(c, http.StatusConflict, "an account with this email already exists")
			return
		}
		utils.RespondError(c, http.StatusBadRequest, err.Error())
		return
	}

	setAuthCookie(c, token, int(h.service.TokenTTL().Seconds()))
	c.JSON(http.StatusCreated, gin.H{
		"user":  user,
		"token": token,
	})
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondError(c, http.StatusBadRequest, "email and password are required")
		return
	}

	user, token, err := h.service.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		utils.RespondError(c, http.StatusUnauthorized, "invalid email or password")
		return
	}

	setAuthCookie(c, token, int(h.service.TokenTTL().Seconds()))
	c.JSON(http.StatusOK, gin.H{
		"user":  user,
		"token": token,
	})
}

func (h *Handler) Logout(c *gin.Context) {
	setAuthCookie(c, "", -1)
	c.JSON(http.StatusOK, gin.H{"message": "signed out"})
}

func (h *Handler) Me(c *gin.Context) {
	userID := c.GetString("user_id")
	user, err := h.service.GetUserByID(c.Request.Context(), userID)
	if err != nil {
		utils.RespondError(c, http.StatusUnauthorized, "user not found")
		return
	}
	token, err := h.service.IssueToken(user)
	if err != nil {
		utils.RespondError(c, http.StatusInternalServerError, "failed to refresh session token")
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"user":  user,
		"token": token,
	})
}
