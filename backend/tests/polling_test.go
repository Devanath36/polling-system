package tests

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/quorum/live-polling-system/config"
	"github.com/quorum/live-polling-system/internal/auth"
	"github.com/quorum/live-polling-system/internal/database"
	"github.com/quorum/live-polling-system/internal/polls"
	"github.com/quorum/live-polling-system/internal/realtime"
	redisstore "github.com/quorum/live-polling-system/internal/redis"
	"github.com/quorum/live-polling-system/internal/users"
	"github.com/quorum/live-polling-system/internal/votes"
	"github.com/quorum/live-polling-system/models"
	"github.com/quorum/live-polling-system/routes"
)

func setupTestServer(t *testing.T) (*httptest.Server, *redisstore.Client, func()) {
	t.Helper()
	mongoURI := os.Getenv("TEST_MONGODB_URI")
	if mongoURI == "" {
		mongoURI = "mongodb://localhost:27017"
	}

	redisURL := os.Getenv("TEST_REDIS_URL")
	redisAddr := os.Getenv("TEST_REDIS_ADDR")
	if redisURL == "" && redisAddr == "" {
		redisAddr = "localhost:6379"
	}
	redisDB, _ := strconv.Atoi(os.Getenv("TEST_REDIS_DB"))

	mongoDB, err := database.Connect(mongoURI, "live_polling_test")
	if err != nil {
		t.Skipf("skipping Go integration test (MongoDB unavailable): %v", err)
	}

	redisClient, err := redisstore.New(&config.Config{
		RedisURL:      redisURL,
		RedisAddr:     redisAddr,
		RedisPassword: os.Getenv("TEST_REDIS_PASSWORD"),
		RedisDB:       redisDB,
	})
	if err != nil {
		t.Skipf("skipping Go integration test (Redis unavailable): %v", err)
	}

	ctx := context.Background()
	_ = mongoDB.DB.Drop(ctx)

	// Recreate indexes after drop
	mongoDB, err = database.Connect(mongoURI, "live_polling_test")
	if err != nil {
		t.Fatalf("reconnect failed: %v", err)
	}

	gin.SetMode(gin.TestMode)
	userRepo := users.NewRepository(mongoDB.DB)
	pollRepo := polls.NewRepository(mongoDB.DB)
	voteRepo := votes.NewRepository(mongoDB.DB)

	hub := realtime.NewHub(redisClient, []string{"http://localhost:3000"})
	authService := auth.NewService(userRepo, "test-jwt-secret-key-for-ci")
	pollService := polls.NewService(pollRepo, redisClient)
	voteService := votes.NewService(voteRepo, pollRepo, redisClient)

	router := gin.New()
	routes.Register(
		router,
		mongoDB,
		redisClient,
		authService,
		auth.NewHandler(authService),
		polls.NewHandler(pollService, hub),
		votes.NewHandler(voteService),
		[]string{"http://localhost:3000"},
	)

	ts := httptest.NewServer(router)
	cleanup := func() {
		hub.Close()
		ts.Close()
		_ = redisClient.Close()
		_ = mongoDB.DB.Drop(context.Background())
		_ = mongoDB.Client.Disconnect(context.Background())
	}
	return ts, redisClient, cleanup
}

func TestEndToEndPollingWorkflow(t *testing.T) {
	ts, redisClient, cleanup := setupTestServer(t)
	defer cleanup()

	// 0. Health endpoints verify live MongoDB and Redis connectivity
	healthResp, err := http.Get(ts.URL + "/api/health/redis")
	if err != nil || healthResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on /api/health/redis, got %v %v", healthResp.StatusCode, err)
	}
	_ = healthResp.Body.Close()

	// 1. Register user & prevent duplicate email
	regBody := `{"name":"Alice","email":"alice@example.com","password":"password123"}`
	resp, err := http.Post(ts.URL+"/api/auth/register", "application/json", bytes.NewBufferString(regBody))
	if err != nil || resp.StatusCode != http.StatusCreated {
		t.Fatalf("expected 201 on register, got %v %v", resp.StatusCode, err)
	}
	var authRes struct {
		Token string `json:"token"`
	}
	_ = json.NewDecoder(resp.Body).Decode(&authRes)
	_ = resp.Body.Close()

	dupResp, _ := http.Post(ts.URL+"/api/auth/register", "application/json", bytes.NewBufferString(regBody))
	if dupResp.StatusCode != http.StatusConflict {
		t.Fatalf("expected 409 on duplicate email, got %d", dupResp.StatusCode)
	}
	_ = dupResp.Body.Close()

	// 2. Invalid credentials
	badLogin, _ := http.Post(ts.URL+"/api/auth/login", "application/json", bytes.NewBufferString(`{"email":"alice@example.com","password":"wrong"}`))
	if badLogin.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on bad login, got %d", badLogin.StatusCode)
	}
	_ = badLogin.Body.Close()

	// 3. Unauthorized poll creation
	unauthReq, _ := http.Post(ts.URL+"/api/polls", "application/json", bytes.NewBufferString(`{"question":"Best DB?","options":["Mongo","Postgres"]}`))
	if unauthReq.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on unauthenticated create, got %d", unauthReq.StatusCode)
	}
	_ = unauthReq.Body.Close()

	// 4. Create poll
	createReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/polls", bytes.NewBufferString(`{"question":"Preferred language?","options":["Go","TypeScript","Rust"]}`))
	createReq.Header.Set("Content-Type", "application/json")
	createReq.Header.Set("Authorization", "Bearer "+authRes.Token)
	createResp, err := http.DefaultClient.Do(createReq)
	if err != nil || createResp.StatusCode != http.StatusCreated {
		t.Fatalf("expected 201 on create poll, got %v", createResp.StatusCode)
	}
	var created struct {
		Poll models.Poll `json:"poll"`
	}
	_ = json.NewDecoder(createResp.Body).Decode(&created)
	_ = createResp.Body.Close()

	// 5. Connect WebSocket for live updates
	wsURL := "ws" + ts.URL[len("http"):] + "/api/ws/polls/" + created.Poll.ID.Hex()
	wsConn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("websocket dial failed: %v", err)
	}
	defer wsConn.Close()

	// Drain initial state
	_, _, _ = wsConn.ReadMessage()

	// 6. Concurrent voting + duplicate-vote prevention
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			payload, _ := json.Marshal(map[string]string{"option_id": created.Poll.Options[idx%2].ID})
			req, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/public/polls/"+created.Poll.Slug+"/vote", bytes.NewReader(payload))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("X-Participant-Id", "voter-"+string(rune('A'+idx)))
			r, err := http.DefaultClient.Do(req)
			if err == nil {
				_ = r.Body.Close()
			}
		}(i)
	}
	wg.Wait()

	// Duplicate vote check
	dupPayload, _ := json.Marshal(map[string]string{"option_id": created.Poll.Options[0].ID})
	dupVoteReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/public/polls/"+created.Poll.Slug+"/vote", bytes.NewReader(dupPayload))
	dupVoteReq.Header.Set("Content-Type", "application/json")
	dupVoteReq.Header.Set("X-Participant-Id", "voter-A")
	dupVoteResp, _ := http.DefaultClient.Do(dupVoteReq)
	if dupVoteResp.StatusCode != http.StatusConflict {
		t.Fatalf("expected 409 on duplicate vote, got %d", dupVoteResp.StatusCode)
	}
	_ = dupVoteResp.Body.Close()

	// Verify Redis counters match 10 votes
	_, total, hit, err := redisClient.GetLiveCounts(context.Background(), created.Poll.ID.Hex())
	if err != nil || !hit || total != 10 {
		t.Fatalf("expected 10 votes in Redis, got total=%d hit=%v err=%v", total, hit, err)
	}

	// Verify WebSocket received live update
	_ = wsConn.SetReadDeadline(time.Now().Add(2 * time.Second))
	if _, msg, err := wsConn.ReadMessage(); err != nil || len(msg) == 0 {
		t.Fatalf("expected WebSocket live broadcast, got err=%v", err)
	}

	// 7. Verify MongoDB-to-Redis reconciliation when Redis keys are evicted/deleted
	if err := redisClient.DeletePollKeys(context.Background(), created.Poll.ID.Hex()); err != nil {
		t.Fatalf("failed to delete poll keys: %v", err)
	}
	resResp, err := http.Get(ts.URL + "/api/polls/" + created.Poll.ID.Hex() + "/results")
	if err != nil || resResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on results after Redis eviction, got %v", err)
	}
	_ = resResp.Body.Close()

	_, reconciledTotal, reconciledHit, err := redisClient.GetLiveCounts(context.Background(), created.Poll.ID.Hex())
	if err != nil || !reconciledHit || reconciledTotal != 10 {
		t.Fatalf("expected Redis reconciliation to restore 10 votes from MongoDB, got total=%d hit=%v err=%v", reconciledTotal, reconciledHit, err)
	}
}
