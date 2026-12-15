package polls

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/realtime"
	"github.com/quorum/live-polling-system/models"
	"github.com/quorum/live-polling-system/utils"
)

type Handler struct {
	service *Service
	hub     *realtime.Hub
}

func NewHandler(service *Service, hub *realtime.Hub) *Handler {
	return &Handler{service: service, hub: hub}
}

type createPollRequest struct {
	Question string   `json:"question" binding:"required"`
	Options  []string `json:"options" binding:"required"`
}

type updatePollRequest struct {
	Question string            `json:"question" binding:"required"`
	Options  []string          `json:"options" binding:"required"`
	Status   models.PollStatus `json:"status"`
}

func (h *Handler) Create(c *gin.Context) {
	var req createPollRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondError(c, http.StatusBadRequest, "question and options are required")
		return
	}
	poll, err := h.service.Create(c.Request.Context(), c.GetString("user_id"), req.Question, req.Options)
	if err != nil {
		utils.RespondError(c, http.StatusBadRequest, err.Error())
		return
	}
	c.JSON(http.StatusCreated, gin.H{"poll": poll})
}

func (h *Handler) List(c *gin.Context) {
	list, err := h.service.ListByOwner(c.Request.Context(), c.GetString("user_id"))
	if err != nil {
		utils.RespondError(c, http.StatusInternalServerError, "failed to load polls")
		return
	}
	c.JSON(http.StatusOK, gin.H{"polls": list})
}

func (h *Handler) Get(c *gin.Context) {
	poll, err := h.service.GetByIDForOwner(c.Request.Context(), c.Param("id"), c.GetString("user_id"))
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"poll": poll})
}

func (h *Handler) Update(c *gin.Context) {
	var req updatePollRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondError(c, http.StatusBadRequest, "question and options are required")
		return
	}
	poll, err := h.service.Update(c.Request.Context(), c.Param("id"), c.GetString("user_id"), req.Question, req.Options, req.Status)
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"poll": poll})
}

func (h *Handler) Close(c *gin.Context) {
	poll, err := h.service.SetStatus(c.Request.Context(), c.Param("id"), c.GetString("user_id"), models.PollStatusClosed)
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"poll": poll})
}

func (h *Handler) Reopen(c *gin.Context) {
	poll, err := h.service.SetStatus(c.Request.Context(), c.Param("id"), c.GetString("user_id"), models.PollStatusActive)
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"poll": poll})
}

func (h *Handler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id"), c.GetString("user_id")); err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "poll deleted"})
}

func (h *Handler) GetPublicBySlug(c *gin.Context) {
	poll, err := h.service.GetBySlugPublic(c.Request.Context(), c.Param("slug"))
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"poll": poll})
}

func (h *Handler) GetResults(c *gin.Context) {
	results, err := h.service.GetResults(c.Request.Context(), c.Param("id"))
	if err != nil {
		handlePollError(c, err)
		return
	}
	c.JSON(http.StatusOK, results)
}

func (h *Handler) StreamWS(c *gin.Context) {
	pollID := c.Param("id")
	if !realtime.IsValidPollID(pollID) {
		utils.RespondError(c, http.StatusBadRequest, "invalid poll identifier")
		return
	}
	results, err := h.service.GetResults(c.Request.Context(), pollID)
	if err != nil {
		handlePollError(c, err)
		return
	}
	initial, err := json.Marshal(results)
	if err != nil {
		utils.RespondError(c, http.StatusInternalServerError, "failed to serialize poll results")
		return
	}
	h.hub.ServeWS(c.Writer, c.Request, results.PollID, initial)
}

func handlePollError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, ErrPollNotFound):
		utils.RespondError(c, http.StatusNotFound, "poll not found")
	case errors.Is(err, ErrForbidden):
		utils.RespondError(c, http.StatusForbidden, err.Error())
	default:
		utils.RespondError(c, http.StatusBadRequest, err.Error())
	}
}
