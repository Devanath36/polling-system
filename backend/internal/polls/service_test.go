package polls

import (
	"context"
	"errors"
	"testing"

	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type mockPollRepo struct {
	polls map[primitive.ObjectID]*models.Poll
}

func newMockPollRepo() *mockPollRepo {
	return &mockPollRepo{polls: make(map[primitive.ObjectID]*models.Poll)}
}

func (m *mockPollRepo) Create(_ context.Context, poll *models.Poll) error {
	poll.ID = primitive.NewObjectID()
	cp := *poll
	cp.Options = append([]models.PollOption(nil), poll.Options...)
	m.polls[poll.ID] = &cp
	return nil
}

func (m *mockPollRepo) FindByOwner(_ context.Context, ownerID primitive.ObjectID) ([]models.Poll, error) {
	var out []models.Poll
	for _, p := range m.polls {
		if p.OwnerID == ownerID {
			out = append(out, *p)
		}
	}
	return out, nil
}

func (m *mockPollRepo) FindByID(_ context.Context, id primitive.ObjectID) (*models.Poll, error) {
	p, ok := m.polls[id]
	if !ok {
		return nil, ErrPollNotFound
	}
	cp := *p
	cp.Options = append([]models.PollOption(nil), p.Options...)
	return &cp, nil
}

func (m *mockPollRepo) FindBySlug(_ context.Context, slug string) (*models.Poll, error) {
	for _, p := range m.polls {
		if p.Slug == slug {
			cp := *p
			cp.Options = append([]models.PollOption(nil), p.Options...)
			return &cp, nil
		}
	}
	return nil, ErrPollNotFound
}

func (m *mockPollRepo) FindActive(_ context.Context) ([]models.Poll, error) {
	var out []models.Poll
	for _, p := range m.polls {
		if p.Status == models.PollStatusActive {
			out = append(out, *p)
		}
	}
	return out, nil
}

func (m *mockPollRepo) Update(_ context.Context, id primitive.ObjectID, question string, optSlice []models.PollOption, status models.PollStatus, totalVotes int64) (*models.Poll, error) {
	p, ok := m.polls[id]
	if !ok {
		return nil, ErrPollNotFound
	}
	p.Question = question
	p.Options = optSlice
	p.Status = status
	p.TotalVotes = totalVotes
	cp := *p
	return &cp, nil
}

func (m *mockPollRepo) UpdateStatus(_ context.Context, id primitive.ObjectID, status models.PollStatus) (*models.Poll, error) {
	p, ok := m.polls[id]
	if !ok {
		return nil, ErrPollNotFound
	}
	p.Status = status
	cp := *p
	return &cp, nil
}

func (m *mockPollRepo) Delete(_ context.Context, id primitive.ObjectID) error {
	if _, ok := m.polls[id]; !ok {
		return ErrPollNotFound
	}
	delete(m.polls, id)
	return nil
}

type mockRedisCache struct {
	connected  bool
	counts     map[string]map[string]int64
	totals     map[string]int64
	reconciled int
	published  []models.PollResultsPayload
	deleted    int
}

func newMockRedisCache() *mockRedisCache {
	return &mockRedisCache{
		connected: true,
		counts:    make(map[string]map[string]int64),
		totals:    make(map[string]int64),
	}
}

func (m *mockRedisCache) IsConnected() bool { return m.connected }

func (m *mockRedisCache) GetLiveCounts(_ context.Context, pollID string) (map[string]int64, int64, bool, error) {
	total, ok := m.totals[pollID]
	if !ok {
		return nil, 0, false, nil
	}
	return m.counts[pollID], total, true, nil
}

func (m *mockRedisCache) ReconcilePoll(_ context.Context, poll *models.Poll) error {
	m.reconciled++
	pid := poll.ID.Hex()
	m.counts[pid] = make(map[string]int64, len(poll.Options))
	for _, opt := range poll.Options {
		m.counts[pid][opt.ID] = opt.VoteCount
	}
	m.totals[pid] = poll.TotalVotes
	return nil
}

func (m *mockRedisCache) PublishResults(_ context.Context, _ string, payload models.PollResultsPayload) error {
	m.published = append(m.published, payload)
	return nil
}

func (m *mockRedisCache) DeletePollKeys(_ context.Context, pollID string) error {
	m.deleted++
	delete(m.counts, pollID)
	delete(m.totals, pollID)
	return nil
}

func TestPollService_ReconciliationAndStatusBroadcasts(t *testing.T) {
	repo := newMockPollRepo()
	cache := newMockRedisCache()
	svc := NewService(repo, cache)

	owner := primitive.NewObjectID()
	poll, err := svc.Create(context.Background(), owner.Hex(), "Preferred runtime?", []string{"Go", "Node"})
	if err != nil {
		t.Fatalf("create failed: %v", err)
	}

	// Simulate authoritative MongoDB votes while Redis cache was wiped
	repo.polls[poll.ID].Options[0].VoteCount = 7
	repo.polls[poll.ID].Options[1].VoteCount = 3
	repo.polls[poll.ID].TotalVotes = 10
	delete(cache.totals, poll.ID.Hex())
	delete(cache.counts, poll.ID.Hex())

	res, err := svc.GetResults(context.Background(), poll.ID.Hex())
	if err != nil {
		t.Fatalf("GetResults failed: %v", err)
	}
	if res.TotalVotes != 10 || cache.totals[poll.ID.Hex()] != 10 {
		t.Fatalf("expected MongoDB-to-Redis reconciliation to restore 10 votes, got res=%d cache=%d", res.TotalVotes, cache.totals[poll.ID.Hex()])
	}

	// Close poll and verify poll.closed event published
	if _, err := svc.SetStatus(context.Background(), poll.ID.Hex(), owner.Hex(), models.PollStatusClosed); err != nil {
		t.Fatalf("close poll failed: %v", err)
	}
	if len(cache.published) != 1 || cache.published[0].Event != "poll.closed" {
		t.Fatalf("expected poll.closed broadcast, got %+v", cache.published)
	}

	// Non-owner authorization check
	otherOwner := primitive.NewObjectID()
	if _, err := svc.GetByIDForOwner(context.Background(), poll.ID.Hex(), otherOwner.Hex()); !errors.Is(err, ErrForbidden) {
		t.Fatalf("expected ErrForbidden for non-owner, got %v", err)
	}
}

func TestPollService_StaleLowerRedisCountReconcilesFromMongoDB(t *testing.T) {
	repo := newMockPollRepo()
	cache := newMockRedisCache()
	svc := NewService(repo, cache)

	owner := primitive.NewObjectID()
	poll, err := svc.Create(context.Background(), owner.Hex(), "Preferred database?", []string{"MongoDB", "PostgreSQL"})
	if err != nil {
		t.Fatalf("create failed: %v", err)
	}

	// Simulate MongoDB having 10 votes while stale Redis only holds 4 votes
	repo.polls[poll.ID].Options[0].VoteCount = 6
	repo.polls[poll.ID].Options[1].VoteCount = 4
	repo.polls[poll.ID].TotalVotes = 10
	cache.totals[poll.ID.Hex()] = 4
	cache.counts[poll.ID.Hex()] = map[string]int64{
		poll.Options[0].ID: 3,
		poll.Options[1].ID: 1,
	}

	res, err := svc.GetResults(context.Background(), poll.ID.Hex())
	if err != nil {
		t.Fatalf("GetResults failed: %v", err)
	}
	if res.TotalVotes != 10 {
		t.Fatalf("expected authoritative MongoDB total 10 (not stale Redis 4), got %d", res.TotalVotes)
	}
	if cache.totals[poll.ID.Hex()] != 10 {
		t.Fatalf("expected Redis cache reconciled to 10, got %d", cache.totals[poll.ID.Hex()])
	}
}

func TestPollService_ReconcileActivePolls(t *testing.T) {
	repo := newMockPollRepo()
	cache := newMockRedisCache()
	svc := NewService(repo, cache)

	owner := primitive.NewObjectID()
	activePoll, err := svc.Create(context.Background(), owner.Hex(), "Active question?", []string{"Yes", "No"})
	if err != nil {
		t.Fatalf("create active poll failed: %v", err)
	}
	closedPoll, err := svc.Create(context.Background(), owner.Hex(), "Closed question?", []string{"A", "B"})
	if err != nil {
		t.Fatalf("create closed poll failed: %v", err)
	}
	_, _ = svc.SetStatus(context.Background(), closedPoll.ID.Hex(), owner.Hex(), models.PollStatusClosed)

	repo.polls[activePoll.ID].Options[0].VoteCount = 5
	repo.polls[activePoll.ID].TotalVotes = 5
	cache.totals = make(map[string]int64)
	cache.counts = make(map[string]map[string]int64)

	if err := svc.ReconcileActivePolls(context.Background()); err != nil {
		t.Fatalf("ReconcileActivePolls failed: %v", err)
	}
	if cache.totals[activePoll.ID.Hex()] != 5 {
		t.Fatalf("expected active poll reconciled to 5, got %d", cache.totals[activePoll.ID.Hex()])
	}
	if _, exists := cache.totals[closedPoll.ID.Hex()]; exists {
		t.Fatalf("expected closed poll not to be reconciled into active cache")
	}
}

func TestPollService_UpdatePreservesVoteCountsAndRecalculatesTotal(t *testing.T) {
	repo := newMockPollRepo()
	cache := newMockRedisCache()
	svc := NewService(repo, cache)

	owner := primitive.NewObjectID()
	poll, err := svc.Create(context.Background(), owner.Hex(), "Best language?", []string{"Go", "Rust", "Node"})
	if err != nil {
		t.Fatalf("create failed: %v", err)
	}

	// Seed votes: Go=5, Rust=3, Node=2 (Total=10)
	repo.polls[poll.ID].Options[0].VoteCount = 5
	repo.polls[poll.ID].Options[1].VoteCount = 3
	repo.polls[poll.ID].Options[2].VoteCount = 2
	repo.polls[poll.ID].TotalVotes = 10
	_ = cache.ReconcilePoll(context.Background(), repo.polls[poll.ID])

	// Remove "Go" and rename "Node" -> "Bun" (only Rust & Bun remain)
	updated, err := svc.Update(context.Background(), poll.ID.Hex(), owner.Hex(), "Best language (v2)?", []string{"Rust", "Bun"}, models.PollStatusActive)
	if err != nil {
		t.Fatalf("update failed: %v", err)
	}
	if updated.Options[0].Text != "Rust" || updated.Options[0].VoteCount != 3 {
		t.Fatalf("expected Rust to retain its 3 votes (not inherit Go's 5), got %+v", updated.Options[0])
	}
	if updated.Options[1].Text != "Bun" || updated.Options[1].VoteCount != 0 {
		t.Fatalf("expected newly added Bun at index 1 (whose slot was originally Rust) to start at 0 votes, got %+v", updated.Options[1])
	}
	if updated.TotalVotes != 3 || cache.totals[poll.ID.Hex()] != 3 {
		t.Fatalf("expected recalculated TotalVotes=3 in DB and Redis, got db=%d redis=%d", updated.TotalVotes, cache.totals[poll.ID.Hex()])
	}
}

func TestPollService_ValidationRejectsInvalidInputs(t *testing.T) {
	repo := newMockPollRepo()
	svc := NewService(repo, nil)
	owner := primitive.NewObjectID().Hex()

	if _, err := svc.Create(context.Background(), owner, "Hi", []string{"A", "B"}); err == nil {
		t.Fatalf("expected short question error")
	}
	if _, err := svc.Create(context.Background(), owner, "Valid question?", []string{"OnlyOne"}); err == nil {
		t.Fatalf("expected minimum 2 options error")
	}
	if _, err := svc.Create(context.Background(), owner, "Valid question?", []string{"Go", "go"}); err == nil {
		t.Fatalf("expected duplicate option error")
	}
}
