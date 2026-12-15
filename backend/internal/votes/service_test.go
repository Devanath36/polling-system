package votes

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/quorum/live-polling-system/internal/polls"
	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type mockVoteRepo struct {
	mu           sync.Mutex
	votes        map[string]*models.Vote
	failRecord   error
	deleteCalled int
}

func newMockVoteRepo() *mockVoteRepo {
	return &mockVoteRepo{votes: make(map[string]*models.Vote)}
}

func (m *mockVoteRepo) RecordVote(_ context.Context, vote *models.Vote) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failRecord != nil {
		return m.failRecord
	}
	key := vote.PollID.Hex() + "|" + vote.ParticipantID
	if _, exists := m.votes[key]; exists {
		return ErrDuplicateVote
	}
	vote.ID = primitive.NewObjectID()
	vote.CreatedAt = time.Now().UTC()
	cp := *vote
	m.votes[key] = &cp
	return nil
}

func (m *mockVoteRepo) DeleteVote(_ context.Context, voteID primitive.ObjectID) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.deleteCalled++
	for k, v := range m.votes {
		if v.ID == voteID {
			delete(m.votes, k)
			break
		}
	}
	return nil
}

type mockPollVoteRepo struct {
	mu      sync.Mutex
	poll    *models.Poll
	failInc error
}

func (m *mockPollVoteRepo) FindBySlug(_ context.Context, slug string) (*models.Poll, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.poll == nil || m.poll.Slug != slug {
		return nil, polls.ErrPollNotFound
	}
	cp := *m.poll
	cp.Options = append([]models.PollOption(nil), m.poll.Options...)
	return &cp, nil
}

func (m *mockPollVoteRepo) IncrementOptionVote(_ context.Context, pollID primitive.ObjectID, optionID string) (*models.Poll, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failInc != nil {
		return nil, m.failInc
	}
	if m.poll == nil || m.poll.ID != pollID || m.poll.Status != models.PollStatusActive {
		return nil, polls.ErrPollNotFound
	}
	found := false
	for i := range m.poll.Options {
		if m.poll.Options[i].ID == optionID {
			m.poll.Options[i].VoteCount++
			found = true
			break
		}
	}
	if !found {
		return nil, polls.ErrPollNotFound
	}
	m.poll.TotalVotes++
	cp := *m.poll
	cp.Options = append([]models.PollOption(nil), m.poll.Options...)
	return &cp, nil
}

type mockLiveSync struct {
	mu           sync.Mutex
	counts       map[string]map[string]int64
	totals       map[string]int64
	published    []models.PollResultsPayload
	reconcileCnt int
	incCnt       int
	errGet       error
	errInc       error
	errPub       error
}

func newMockLiveSync() *mockLiveSync {
	return &mockLiveSync{
		counts: make(map[string]map[string]int64),
		totals: make(map[string]int64),
	}
}

func (m *mockLiveSync) GetLiveCounts(_ context.Context, pollID string) (map[string]int64, int64, bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.errGet != nil {
		return nil, 0, false, m.errGet
	}
	total, ok := m.totals[pollID]
	if !ok {
		return nil, 0, false, nil
	}
	cp := make(map[string]int64, len(m.counts[pollID]))
	for k, v := range m.counts[pollID] {
		cp[k] = v
	}
	return cp, total, true, nil
}

func (m *mockLiveSync) ReconcilePoll(_ context.Context, poll *models.Poll) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.reconcileCnt++
	pid := poll.ID.Hex()
	m.counts[pid] = make(map[string]int64, len(poll.Options))
	for _, opt := range poll.Options {
		m.counts[pid][opt.ID] = opt.VoteCount
	}
	m.totals[pid] = poll.TotalVotes
	return nil
}

func (m *mockLiveSync) IncrementVote(_ context.Context, pollID, optionID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.errInc != nil {
		return m.errInc
	}
	m.incCnt++
	if m.counts[pollID] == nil {
		m.counts[pollID] = make(map[string]int64)
	}
	m.counts[pollID][optionID]++
	m.totals[pollID]++
	return nil
}

func (m *mockLiveSync) PublishResults(_ context.Context, _ string, payload models.PollResultsPayload) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.errPub != nil {
		return m.errPub
	}
	m.published = append(m.published, payload)
	return nil
}

func samplePoll() *models.Poll {
	return &models.Poll{
		ID:       primitive.NewObjectID(),
		OwnerID:  primitive.NewObjectID(),
		Slug:     "fav-lang-abc",
		Question: "Favorite language?",
		Status:   models.PollStatusActive,
		Options: []models.PollOption{
			{ID: "opt-go", Text: "Go", VoteCount: 0},
			{ID: "opt-ts", Text: "TypeScript", VoteCount: 0},
		},
	}
}

func TestCastVote_SuccessAndBroadcast(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	_ = live.ReconcilePoll(context.Background(), poll)

	svc := NewService(voteRepo, pollRepo, live)
	res, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-1")
	if err != nil {
		t.Fatalf("expected vote success, got %v", err)
	}
	if res.TotalVotes != 1 || res.Event != "vote.recorded" {
		t.Fatalf("unexpected vote payload: %+v", res)
	}
	if len(live.published) != 1 || live.totals[poll.ID.Hex()] != 1 {
		t.Fatalf("expected 1 broadcast and Redis total=1, got pubs=%d total=%d", len(live.published), live.totals[poll.ID.Hex()])
	}
}

func TestCastVote_FailedValidationNeverBroadcasts(t *testing.T) {
	poll := samplePoll()
	poll.Status = models.PollStatusClosed
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	svc := NewService(voteRepo, pollRepo, live)

	// Closed poll
	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-1"); !errors.Is(err, ErrPollClosed) {
		t.Fatalf("expected ErrPollClosed, got %v", err)
	}
	// Invalid option
	poll.Status = models.PollStatusActive
	if _, err := svc.CastVote(context.Background(), poll.Slug, "non-existent", "voter-1"); !errors.Is(err, ErrInvalidOption) {
		t.Fatalf("expected ErrInvalidOption, got %v", err)
	}
	// Unknown slug
	if _, err := svc.CastVote(context.Background(), "missing-slug", "opt-go", "voter-1"); !errors.Is(err, polls.ErrPollNotFound) {
		t.Fatalf("expected ErrPollNotFound, got %v", err)
	}

	if len(live.published) != 0 || len(voteRepo.votes) != 0 {
		t.Fatalf("failed votes must never persist or broadcast: pubs=%d votes=%d", len(live.published), len(voteRepo.votes))
	}
}

func TestCastVote_DuplicateVotePrevention(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	svc := NewService(voteRepo, pollRepo, live)

	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-dup"); err != nil {
		t.Fatalf("first vote failed: %v", err)
	}
	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-ts", "voter-dup"); !errors.Is(err, ErrDuplicateVote) {
		t.Fatalf("expected ErrDuplicateVote, got %v", err)
	}
	if poll.TotalVotes != 1 || len(live.published) != 1 {
		t.Fatalf("duplicate vote must not increment or broadcast: total=%d pubs=%d", poll.TotalVotes, len(live.published))
	}
}

func TestCastVote_PartialFailureRollback(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll, failInc: errors.New("simulated db error")}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	svc := NewService(voteRepo, pollRepo, live)

	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-rb"); err == nil {
		t.Fatalf("expected error on IncrementOptionVote failure")
	}
	if voteRepo.deleteCalled != 1 || len(voteRepo.votes) != 0 {
		t.Fatalf("expected vote rollback DeleteVote called once and 0 stored votes, got delete=%d votes=%d", voteRepo.deleteCalled, len(voteRepo.votes))
	}
	if len(live.published) != 0 {
		t.Fatalf("must not broadcast when MongoDB increment failed")
	}
}

func TestCastVote_ColdCacheReconcilesWithoutDoubleCounting(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync() // Cold cache: no entry yet
	svc := NewService(voteRepo, pollRepo, live)

	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-1"); err != nil {
		t.Fatalf("vote failed: %v", err)
	}
	if live.reconcileCnt != 1 || live.incCnt != 0 {
		t.Fatalf("cold cache should reconcile once without IncrementVote double-count: reconcile=%d inc=%d", live.reconcileCnt, live.incCnt)
	}
	if live.totals[poll.ID.Hex()] != 1 {
		t.Fatalf("expected reconciled Redis total=1, got %d", live.totals[poll.ID.Hex()])
	}
}

func TestCastVote_RedisFailureGraceful(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	live.errGet = errors.New("redis connection refused")
	live.errPub = errors.New("redis connection refused")

	svc := NewService(voteRepo, pollRepo, live)
	res, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-1")
	if err != nil {
		t.Fatalf("vote should succeed via MongoDB even when Redis is down: %v", err)
	}
	if res.TotalVotes != 1 || poll.TotalVotes != 1 {
		t.Fatalf("expected authoritative MongoDB vote recorded, got %d", res.TotalVotes)
	}
}

func TestCastVote_ConcurrentVotesRaceSafety(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	svc := NewService(voteRepo, pollRepo, live)

	const voters = 20
	var wg sync.WaitGroup
	for i := 0; i < voters; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			opt := "opt-go"
			if idx%2 == 1 {
				opt = "opt-ts"
			}
			pid := "voter-" + string(rune('A'+idx))
			if _, err := svc.CastVote(context.Background(), poll.Slug, opt, pid); err != nil {
				t.Errorf("concurrent vote %d failed: %v", idx, err)
			}
			// Simultaneous duplicate attempt from same participant must fail
			if _, err := svc.CastVote(context.Background(), poll.Slug, opt, pid); !errors.Is(err, ErrDuplicateVote) {
				t.Errorf("expected duplicate error for %s, got %v", pid, err)
			}
		}(i)
	}
	wg.Wait()

	if poll.TotalVotes != voters {
		t.Fatalf("expected total %d in MongoDB, got %d", voters, poll.TotalVotes)
	}
	if live.totals[poll.ID.Hex()] != voters {
		t.Fatalf("expected total %d in Redis without double-counting, got %d", voters, live.totals[poll.ID.Hex()])
	}
}

func TestCastVote_FailedRecordNeverBroadcasts(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	voteRepo.failRecord = errors.New("mongodb write error")
	live := newMockLiveSync()
	svc := NewService(voteRepo, pollRepo, live)

	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-err"); err == nil {
		t.Fatalf("expected RecordVote error to propagate")
	}
	if poll.TotalVotes != 0 || len(live.published) != 0 || len(live.totals) != 0 {
		t.Fatalf("failed RecordVote must not increment poll, sync Redis, or broadcast: total=%d pubs=%d", poll.TotalVotes, len(live.published))
	}
}

func TestCastVote_IncrementErrorFallsBackToReconcile(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	_ = live.ReconcilePoll(context.Background(), poll)
	live.errInc = errors.New("transient increment error")

	svc := NewService(voteRepo, pollRepo, live)
	res, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-inc-err")
	if err != nil {
		t.Fatalf("expected vote to succeed via MongoDB even if IncrementVote errors: %v", err)
	}
	if res.TotalVotes != 1 || live.reconcileCnt != 2 || live.totals[poll.ID.Hex()] != 1 {
		t.Fatalf("expected fallback ReconcilePoll to restore Redis total=1 (reconciles=%d, total=%d)", live.reconcileCnt, live.totals[poll.ID.Hex()])
	}
	if len(live.published) != 1 {
		t.Fatalf("expected 1 broadcast after recovery, got %d", len(live.published))
	}
}

func TestCastVote_OutOfOrderSyncPreventsDoubleCountAndStaleBroadcast(t *testing.T) {
	poll := samplePoll()
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync() // cold cache
	svc := NewService(voteRepo, pollRepo, live)

	// Simulate two completed MongoDB votes where vote 2 (total=2) enters syncAndPublish before vote 1 (total=1)
	snap1 := *poll
	snap1.Options = []models.PollOption{{ID: "opt-go", Text: "Go", VoteCount: 1}, {ID: "opt-ts", Text: "TypeScript", VoteCount: 0}}
	snap1.TotalVotes = 1
	payload1 := polls.BuildResultsPayloadWithEvent(&snap1, "vote.recorded")

	snap2 := *poll
	snap2.Options = []models.PollOption{{ID: "opt-go", Text: "Go", VoteCount: 1}, {ID: "opt-ts", Text: "TypeScript", VoteCount: 1}}
	snap2.TotalVotes = 2
	payload2 := polls.BuildResultsPayloadWithEvent(&snap2, "vote.recorded")

	svc.syncAndPublish(context.Background(), &snap2, "opt-ts", payload2)
	svc.syncAndPublish(context.Background(), &snap1, "opt-go", payload1)

	pid := poll.ID.Hex()
	if live.totals[pid] != 2 || live.reconcileCnt != 1 || live.incCnt != 0 {
		t.Fatalf("out-of-order cold sync must not double-count: total=%d reconcile=%d inc=%d", live.totals[pid], live.reconcileCnt, live.incCnt)
	}
	if len(live.published) != 1 || live.published[0].TotalVotes != 2 {
		t.Fatalf("stale snapshot (total=1) must not be broadcast after total=2: pubs=%+v", live.published)
	}
}

func TestCastVote_BroadcastsAfterPollEditLowersTotalVotes(t *testing.T) {
	poll := samplePoll()
	poll.Options[0].VoteCount = 5
	poll.TotalVotes = 5
	pollRepo := &mockPollVoteRepo{poll: poll}
	voteRepo := newMockVoteRepo()
	live := newMockLiveSync()
	_ = live.ReconcilePoll(context.Background(), poll)
	svc := NewService(voteRepo, pollRepo, live)

	// Record vote #6 so lastSyncedTotals becomes 6
	if _, err := svc.CastVote(context.Background(), poll.Slug, "opt-go", "voter-6"); err != nil {
		t.Fatalf("vote #6 failed: %v", err)
	}

	// Simulate owner editing poll to remove opt-go (lowering authoritative total to 1 in DB and Redis)
	pollRepo.mu.Lock()
	poll.Options = []models.PollOption{{ID: "opt-ts", Text: "TypeScript", VoteCount: 1}}
	poll.TotalVotes = 1
	pollRepo.mu.Unlock()
	_ = live.ReconcilePoll(context.Background(), poll)

	// Next vote brings total to 2 (less than old peak 6, but 1 more than reconciled Redis total 1)
	res, err := svc.CastVote(context.Background(), poll.Slug, "opt-ts", "voter-after-edit")
	if err != nil {
		t.Fatalf("vote after edit failed: %v", err)
	}
	if res.TotalVotes != 2 || len(live.published) != 2 || live.published[1].TotalVotes != 2 {
		t.Fatalf("expected live broadcast for total=2 after edit reconciliation, got res=%d pubs=%+v", res.TotalVotes, live.published)
	}
}
