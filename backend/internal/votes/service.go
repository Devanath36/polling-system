package votes

import (
	"context"
	"errors"
	"log"
	"reflect"
	"sync"

	"github.com/quorum/live-polling-system/internal/polls"
	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

var (
	ErrPollClosed    = errors.New("voting is closed for this poll")
	ErrInvalidOption = errors.New("selected option does not belong to this poll")
)

// VoteRepository defines persistent vote operations required by votes.Service.
type VoteRepository interface {
	RecordVote(ctx context.Context, vote *models.Vote) error
	DeleteVote(ctx context.Context, voteID primitive.ObjectID) error
}

// PollVoteRepository defines poll read/increment operations required by votes.Service.
type PollVoteRepository interface {
	FindBySlug(ctx context.Context, slug string) (*models.Poll, error)
	IncrementOptionVote(ctx context.Context, pollID primitive.ObjectID, optionID string) (*models.Poll, error)
}

// LiveSyncClient defines Redis counter and Pub/Sub operations used after vote persistence.
type LiveSyncClient interface {
	GetLiveCounts(ctx context.Context, pollID string) (map[string]int64, int64, bool, error)
	ReconcilePoll(ctx context.Context, poll *models.Poll) error
	IncrementVote(ctx context.Context, pollID, optionID string) error
	PublishResults(ctx context.Context, pollID string, payload models.PollResultsPayload) error
}

type Service struct {
	voteRepo VoteRepository
	pollRepo PollVoteRepository
	redis    LiveSyncClient

	syncMu           sync.Mutex
	pollLocks        map[string]*sync.Mutex
	lastSyncedTotals map[string]int64
}

func NewService(voteRepo VoteRepository, pollRepo PollVoteRepository, redis LiveSyncClient) *Service {
	var normalized LiveSyncClient
	if redis != nil {
		v := reflect.ValueOf(redis)
		if v.Kind() != reflect.Ptr || !v.IsNil() {
			normalized = redis
		}
	}
	return &Service{
		voteRepo:         voteRepo,
		pollRepo:         pollRepo,
		redis:            normalized,
		pollLocks:        make(map[string]*sync.Mutex),
		lastSyncedTotals: make(map[string]int64),
	}
}

func (s *Service) getPollLock(pollID string) *sync.Mutex {
	s.syncMu.Lock()
	defer s.syncMu.Unlock()
	mu, ok := s.pollLocks[pollID]
	if !ok {
		mu = &sync.Mutex{}
		s.pollLocks[pollID] = mu
	}
	return mu
}

func (s *Service) CastVote(ctx context.Context, slug, optionID, participantID string) (*models.PollResultsPayload, error) {
	poll, err := s.pollRepo.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	if poll.Status != models.PollStatusActive {
		return nil, ErrPollClosed
	}

	validOption := false
	for _, opt := range poll.Options {
		if opt.ID == optionID {
			validOption = true
			break
		}
	}
	if !validOption {
		return nil, ErrInvalidOption
	}

	// 1. Insert vote record into MongoDB first (atomic unique index blocks concurrent duplicates)
	vote := &models.Vote{
		PollID:        poll.ID,
		OptionID:      optionID,
		ParticipantID: participantID,
	}
	if err := s.voteRepo.RecordVote(ctx, vote); err != nil {
		return nil, err
	}

	// 2. Atomically increment persistent counts in MongoDB; roll back vote record on partial failure
	updatedPoll, err := s.pollRepo.IncrementOptionVote(ctx, poll.ID, optionID)
	if err != nil {
		if rbErr := s.voteRepo.DeleteVote(ctx, vote.ID); rbErr != nil {
			log.Printf("ERROR: rollback DeleteVote failed for vote %s: %v", vote.ID.Hex(), rbErr)
		}
		if errors.Is(err, polls.ErrPollNotFound) {
			return nil, ErrPollClosed
		}
		return nil, err
	}

	payload := polls.BuildResultsPayloadWithEvent(updatedPoll, "vote.recorded")

	// 3. Synchronize Redis counter and publish via Pub/Sub ONLY after MongoDB persistence succeeded.
	if s.redis != nil {
		s.syncAndPublish(ctx, updatedPoll, optionID, payload)
	}

	return &payload, nil
}

func (s *Service) syncAndPublish(ctx context.Context, updatedPoll *models.Poll, optionID string, payload models.PollResultsPayload) {
	pollID := updatedPoll.ID.Hex()
	lock := s.getPollLock(pollID)
	lock.Lock()
	defer lock.Unlock()

	incrementedFromLive := false
	_, redisTotal, hit, cacheErr := s.redis.GetLiveCounts(ctx, pollID)
	if cacheErr != nil {
		log.Printf("WARN: Redis unavailable during vote for poll %s: %v", pollID, cacheErr)
	} else if !hit || redisTotal < updatedPoll.TotalVotes-1 {
		if err := s.redis.ReconcilePoll(ctx, updatedPoll); err != nil {
			log.Printf("WARN: Redis reconcile failed for poll %s: %v", pollID, err)
		}
	} else if redisTotal == updatedPoll.TotalVotes-1 {
		incrementedFromLive = true
		if err := s.redis.IncrementVote(ctx, pollID, optionID); err != nil {
			log.Printf("WARN: Redis IncrementVote failed for poll %s; attempting reconcile: %v", pollID, err)
			if recErr := s.redis.ReconcilePoll(ctx, updatedPoll); recErr != nil {
				log.Printf("WARN: Redis fallback reconcile failed for poll %s: %v", pollID, recErr)
			}
		}
	}
	// If redisTotal >= updatedPoll.TotalVotes, another concurrent reconcile/sync already
	// incorporated this vote into Redis, so skip IncrementVote to avoid double-counting.

	// Avoid broadcasting an older out-of-order snapshot if a higher total was already broadcast,
	// unless Redis held the exact reconciled pre-vote total (TotalVotes-1), which happens when
	// an owner edit removed voted options and lowered the authoritative total.
	s.syncMu.Lock()
	prevTotal := s.lastSyncedTotals[pollID]
	stale := !incrementedFromLive && updatedPoll.TotalVotes < prevTotal
	if !stale {
		s.lastSyncedTotals[pollID] = updatedPoll.TotalVotes
	}
	s.syncMu.Unlock()

	if stale {
		return
	}

	if err := s.redis.PublishResults(ctx, pollID, payload); err != nil {
		log.Printf("WARN: Redis Pub/Sub publish failed for poll %s: %v", pollID, err)
	}
}
