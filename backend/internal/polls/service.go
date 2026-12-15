package polls

import (
	"context"
	"errors"
	"log"
	"math"
	"reflect"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/quorum/live-polling-system/models"
	"github.com/quorum/live-polling-system/utils"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

var ErrForbidden = errors.New("you do not have permission to access this poll")

// PollRepository defines the persistence operations required by polls.Service.
type PollRepository interface {
	Create(ctx context.Context, poll *models.Poll) error
	FindByOwner(ctx context.Context, ownerID primitive.ObjectID) ([]models.Poll, error)
	FindByID(ctx context.Context, id primitive.ObjectID) (*models.Poll, error)
	FindBySlug(ctx context.Context, slug string) (*models.Poll, error)
	FindActive(ctx context.Context) ([]models.Poll, error)
	Update(ctx context.Context, id primitive.ObjectID, question string, optSlice []models.PollOption, status models.PollStatus, totalVotes int64) (*models.Poll, error)
	UpdateStatus(ctx context.Context, id primitive.ObjectID, status models.PollStatus) (*models.Poll, error)
	Delete(ctx context.Context, id primitive.ObjectID) error
}

// RedisCache defines the Redis operations required by polls.Service.
type RedisCache interface {
	IsConnected() bool
	GetLiveCounts(ctx context.Context, pollID string) (map[string]int64, int64, bool, error)
	ReconcilePoll(ctx context.Context, poll *models.Poll) error
	PublishResults(ctx context.Context, pollID string, payload models.PollResultsPayload) error
	DeletePollKeys(ctx context.Context, pollID string) error
}

type Service struct {
	repo  PollRepository
	redis RedisCache
}

func NewService(repo PollRepository, redis RedisCache) *Service {
	return &Service{repo: repo, redis: normalizeCache(redis)}
}

func normalizeCache(c RedisCache) RedisCache {
	if c == nil {
		return nil
	}
	v := reflect.ValueOf(c)
	if v.Kind() == reflect.Ptr && v.IsNil() {
		return nil
	}
	return c
}

func (s *Service) Create(ctx context.Context, ownerHex, question string, optionTexts []string) (*models.Poll, error) {
	ownerID, err := primitive.ObjectIDFromHex(ownerHex)
	if err != nil {
		return nil, errors.New("invalid owner id")
	}

	question = strings.TrimSpace(question)
	if qLen := utf8.RuneCountInString(question); qLen < 3 || qLen > 300 {
		return nil, errors.New("question must be between 3 and 300 characters")
	}

	options, err := buildOptions(optionTexts, nil)
	if err != nil {
		return nil, err
	}

	poll := &models.Poll{
		OwnerID:    ownerID,
		Slug:       utils.GenerateSlug(question),
		Question:   question,
		Options:    options,
		Status:     models.PollStatusActive,
		TotalVotes: 0,
	}

	if err := s.repo.Create(ctx, poll); err != nil {
		return nil, err
	}

	if s.redis != nil {
		if err := s.redis.ReconcilePoll(ctx, poll); err != nil {
			log.Printf("WARN: Redis reconcile after create failed for poll %s: %v", poll.ID.Hex(), err)
		}
	}
	return poll, nil
}

func (s *Service) ListByOwner(ctx context.Context, ownerHex string) ([]models.Poll, error) {
	ownerID, err := primitive.ObjectIDFromHex(ownerHex)
	if err != nil {
		return nil, errors.New("invalid owner id")
	}
	list, err := s.repo.FindByOwner(ctx, ownerID)
	if err != nil {
		return nil, err
	}
	for i := range list {
		s.hydrateLiveCounts(ctx, &list[i])
	}
	return list, nil
}

func (s *Service) GetByIDForOwner(ctx context.Context, idHex, ownerHex string) (*models.Poll, error) {
	oid, err := primitive.ObjectIDFromHex(idHex)
	if err != nil {
		return nil, ErrPollNotFound
	}
	poll, err := s.repo.FindByID(ctx, oid)
	if err != nil {
		return nil, err
	}
	if poll.OwnerID.Hex() != ownerHex {
		return nil, ErrForbidden
	}
	s.hydrateLiveCounts(ctx, poll)
	return poll, nil
}

func (s *Service) GetBySlugPublic(ctx context.Context, slug string) (*models.Poll, error) {
	poll, err := s.repo.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	s.hydrateLiveCounts(ctx, poll)
	return poll, nil
}

func (s *Service) Update(ctx context.Context, idHex, ownerHex, question string, optionTexts []string, status models.PollStatus) (*models.Poll, error) {
	existing, err := s.GetByIDForOwner(ctx, idHex, ownerHex)
	if err != nil {
		return nil, err
	}

	question = strings.TrimSpace(question)
	if qLen := utf8.RuneCountInString(question); qLen < 3 || qLen > 300 {
		return nil, errors.New("question must be between 3 and 300 characters")
	}

	if status != models.PollStatusActive && status != models.PollStatusClosed {
		status = existing.Status
	}

	options, err := buildOptions(optionTexts, existing.Options)
	if err != nil {
		return nil, err
	}

	var totalVotes int64
	for _, opt := range options {
		totalVotes += opt.VoteCount
	}

	updated, err := s.repo.Update(ctx, existing.ID, question, options, status, totalVotes)
	if err != nil {
		return nil, err
	}
	if s.redis != nil {
		if err := s.redis.ReconcilePoll(ctx, updated); err != nil {
			log.Printf("WARN: Redis reconcile after update failed for poll %s: %v", updated.ID.Hex(), err)
		}
		if err := s.redis.PublishResults(ctx, updated.ID.Hex(), BuildResultsPayloadWithEvent(updated, "poll.updated")); err != nil {
			log.Printf("WARN: Redis publish after update failed for poll %s: %v", updated.ID.Hex(), err)
		}
	}
	return updated, nil
}

func (s *Service) SetStatus(ctx context.Context, idHex, ownerHex string, status models.PollStatus) (*models.Poll, error) {
	existing, err := s.GetByIDForOwner(ctx, idHex, ownerHex)
	if err != nil {
		return nil, err
	}
	updated, err := s.repo.UpdateStatus(ctx, existing.ID, status)
	if err != nil {
		return nil, err
	}
	if s.redis != nil {
		event := "poll.reopened"
		if status == models.PollStatusClosed {
			event = "poll.closed"
		}
		if err := s.redis.PublishResults(ctx, updated.ID.Hex(), BuildResultsPayloadWithEvent(updated, event)); err != nil {
			log.Printf("WARN: Redis publish after status change failed for poll %s: %v", updated.ID.Hex(), err)
		}
	}
	return updated, nil
}

func (s *Service) Delete(ctx context.Context, idHex, ownerHex string) error {
	existing, err := s.GetByIDForOwner(ctx, idHex, ownerHex)
	if err != nil {
		return err
	}
	if err := s.repo.Delete(ctx, existing.ID); err != nil {
		return err
	}
	if s.redis != nil {
		if err := s.redis.DeletePollKeys(ctx, existing.ID.Hex()); err != nil {
			log.Printf("WARN: Redis key cleanup failed for poll %s: %v", existing.ID.Hex(), err)
		}
	}
	return nil
}

func (s *Service) GetResults(ctx context.Context, idHex string) (*models.PollResultsPayload, error) {
	oid, err := primitive.ObjectIDFromHex(idHex)
	if err != nil {
		return nil, ErrPollNotFound
	}
	poll, err := s.repo.FindByID(ctx, oid)
	if err != nil {
		return nil, err
	}
	s.hydrateLiveCounts(ctx, poll)
	payload := BuildResultsPayloadWithEvent(poll, "poll.snapshot")
	return &payload, nil
}

func (s *Service) ReconcileActivePolls(ctx context.Context) error {
	if s.redis == nil {
		return nil
	}
	active, err := s.repo.FindActive(ctx)
	if err != nil {
		return err
	}
	for i := range active {
		if err := s.redis.ReconcilePoll(ctx, &active[i]); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) hydrateLiveCounts(ctx context.Context, poll *models.Poll) {
	if s.redis == nil || !s.redis.IsConnected() {
		return
	}
	counts, total, hit, err := s.redis.GetLiveCounts(ctx, poll.ID.Hex())
	if err != nil {
		log.Printf("WARN: Redis GetLiveCounts failed for poll %s: %v", poll.ID.Hex(), err)
		return
	}
	// MongoDB is authoritative: if Redis is cold or behind MongoDB, rebuild Redis instead of regressing counts.
	if !hit || total < poll.TotalVotes {
		if err := s.redis.ReconcilePoll(ctx, poll); err != nil {
			log.Printf("WARN: Redis reconcile failed for poll %s: %v", poll.ID.Hex(), err)
		}
		return
	}
	poll.TotalVotes = total
	for i := range poll.Options {
		if v, ok := counts[poll.Options[i].ID]; ok {
			poll.Options[i].VoteCount = v
		}
	}
}

func BuildResultsPayload(poll *models.Poll) models.PollResultsPayload {
	return BuildResultsPayloadWithEvent(poll, "poll.snapshot")
}

func BuildResultsPayloadWithEvent(poll *models.Poll, event string) models.PollResultsPayload {
	opts := make([]models.OptionResult, len(poll.Options))
	for i, o := range poll.Options {
		pct := 0.0
		if poll.TotalVotes > 0 {
			pct = math.Round((float64(o.VoteCount)/float64(poll.TotalVotes))*1000) / 10
		}
		opts[i] = models.OptionResult{
			ID:         o.ID,
			Text:       o.Text,
			VoteCount:  o.VoteCount,
			Percentage: pct,
		}
	}
	return models.PollResultsPayload{
		Event:       event,
		PollID:      poll.ID.Hex(),
		Slug:        poll.Slug,
		Question:    poll.Question,
		Status:      poll.Status,
		TotalVotes:  poll.TotalVotes,
		Options:     opts,
		LastUpdated: time.Now().UTC(),
	}
}

func buildOptions(texts []string, existing []models.PollOption) ([]models.PollOption, error) {
	cleaned := make([]string, 0, len(texts))
	seen := make(map[string]bool)
	for _, t := range texts {
		trimmed := strings.TrimSpace(t)
		if trimmed == "" {
			continue
		}
		if utf8.RuneCountInString(trimmed) > 150 {
			return nil, errors.New("each option must be 150 characters or fewer")
		}
		lower := strings.ToLower(trimmed)
		if seen[lower] {
			return nil, errors.New("poll options must be unique")
		}
		seen[lower] = true
		cleaned = append(cleaned, trimmed)
	}
	if len(cleaned) < 2 || len(cleaned) > 10 {
		return nil, errors.New("poll must contain between 2 and 10 unique options")
	}

	usedExisting := make([]bool, len(existing))
	existingByLower := make(map[string]int, len(existing))
	for i, opt := range existing {
		existingByLower[strings.ToLower(strings.TrimSpace(opt.Text))] = i
	}

	out := make([]models.PollOption, len(cleaned))
	matched := make([]bool, len(cleaned))

	// Pass 1: preserve exact option IDs & vote counts by normalized text match
	for i, text := range cleaned {
		if idx, ok := existingByLower[strings.ToLower(text)]; ok && !usedExisting[idx] {
			usedExisting[idx] = true
			matched[i] = true
			out[i] = models.PollOption{
				ID:        existing[idx].ID,
				Text:      text,
				VoteCount: existing[idx].VoteCount,
			}
		}
	}

	// Pass 2: positional fallback only for unmatched slots whose original index is still unclaimed
	for i, text := range cleaned {
		if matched[i] {
			continue
		}
		if i < len(existing) && !usedExisting[i] {
			usedExisting[i] = true
			out[i] = models.PollOption{
				ID:        existing[i].ID,
				Text:      text,
				VoteCount: existing[i].VoteCount,
			}
		} else {
			out[i] = models.PollOption{
				ID:        uuid.NewString(),
				Text:      text,
				VoteCount: 0,
			}
		}
	}
	return out, nil
}
