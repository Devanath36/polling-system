package votes

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"
	"unicode"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/polls"
	"github.com/quorum/live-polling-system/utils"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

type castVoteRequest struct {
	OptionID string `json:"option_id" binding:"required"`
}

func (h *Handler) CastVote(c *gin.Context) {
	var req castVoteRequest
	if err := c.ShouldBindJSON(&req); err != nil || strings.TrimSpace(req.OptionID) == "" {
		utils.RespondError(c, http.StatusBadRequest, "option_id is required")
		return
	}

	participantID := resolveParticipantID(c)
	payload, err := h.service.CastVote(c.Request.Context(), c.Param("slug"), strings.TrimSpace(req.OptionID), participantID)
	if err != nil {
		switch {
		case errors.Is(err, polls.ErrPollNotFound):
			utils.RespondError(c, http.StatusNotFound, "poll not found")
		case errors.Is(err, ErrPollClosed):
			utils.RespondError(c, http.StatusConflict, err.Error())
		case errors.Is(err, ErrInvalidOption):
			utils.RespondError(c, http.StatusBadRequest, err.Error())
		case errors.Is(err, ErrDuplicateVote):
			utils.RespondError(c, http.StatusConflict, err.Error())
		default:
			utils.RespondError(c, http.StatusInternalServerError, "failed to record vote")
		}
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "vote recorded",
		"results": payload,
	})
}

func isValidParticipantHeader(val string) bool {
	if len(val) < 4 || len(val) > 128 {
		return false
	}
	for _, r := range val {
		if unicode.IsControl(r) {
			return false
		}
	}
	return true
}

func isSecureVoteRequest(c *gin.Context) bool {
	if c.Request.TLS != nil {
		return true
	}
	proto := strings.Split(c.GetHeader("X-Forwarded-Proto"), ",")[0]
	return strings.EqualFold(strings.TrimSpace(proto), "https")
}

func resolveParticipantID(c *gin.Context) string {
	if pid, err := c.Cookie("quorum_voter_id"); err == nil && isValidParticipantHeader(pid) {
		return pid
	}
	if headerID := strings.TrimSpace(c.GetHeader("X-Participant-Id")); isValidParticipantHeader(headerID) {
		return headerID
	}

	// Derive a deterministic fingerprint ID and store that exact ID in the HttpOnly cookie
	// so both first-time cookie issuance and subsequent requests resolve to the same participant key.
	sum := sha256.Sum256([]byte(c.ClientIP() + "|" + c.Request.UserAgent()))
	fp := "fp:" + hex.EncodeToString(sum[:16])

	secure := isSecureVoteRequest(c)
	if secure {
		c.SetSameSite(http.SameSiteNoneMode)
	} else {
		c.SetSameSite(http.SameSiteLaxMode)
	}
	c.SetCookie("quorum_voter_id", fp, 60*60*24*365, "/", "", secure, true)

	return fp
}
