package middleware

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/auth"
	"github.com/quorum/live-polling-system/internal/users"
	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type stubUserRepo struct{}

func (s *stubUserRepo) Create(_ context.Context, _ *models.User) error { return nil }
func (s *stubUserRepo) FindByEmail(_ context.Context, _ string) (*models.User, error) {
	return nil, users.ErrUserNotFound
}
func (s *stubUserRepo) FindByID(_ context.Context, _ primitive.ObjectID) (*models.User, error) {
	return nil, users.ErrUserNotFound
}

func TestAuthRequiredWithOrigins_BearerAndCookieCSRF(t *testing.T) {
	gin.SetMode(gin.TestMode)
	authSvc := auth.NewService(&stubUserRepo{}, "test-secret-key-32-chars-minimum!")
	token, err := authSvc.IssueToken(&models.User{
		ID:    primitive.NewObjectID(),
		Email: "owner@example.com",
	})
	if err != nil {
		t.Fatalf("IssueToken failed: %v", err)
	}

	r := gin.New()
	r.Use(AuthRequiredWithOrigins(authSvc, []string{"http://localhost:3000"}))
	r.POST("/protected", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"user_id": c.GetString("user_id")})
	})

	// 1. Missing auth -> 401
	w1 := httptest.NewRecorder()
	req1, _ := http.NewRequest(http.MethodPost, "/protected", nil)
	r.ServeHTTP(w1, req1)
	if w1.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", w1.Code)
	}

	// 2. Bearer token -> 200
	w2 := httptest.NewRecorder()
	req2, _ := http.NewRequest(http.MethodPost, "/protected", nil)
	req2.Header.Set("Authorization", "Bearer "+token)
	r.ServeHTTP(w2, req2)
	if w2.Code != http.StatusOK {
		t.Fatalf("expected 200 with Bearer token, got %d", w2.Code)
	}

	// 3. Cookie mutation with disallowed Origin -> 403
	w3 := httptest.NewRecorder()
	req3, _ := http.NewRequest(http.MethodPost, "/protected", nil)
	req3.AddCookie(&http.Cookie{Name: "quorum_auth", Value: token})
	req3.Header.Set("Origin", "https://evil.example.com")
	r.ServeHTTP(w3, req3)
	if w3.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for cross-origin cookie mutation, got %d", w3.Code)
	}

	// 4. Cookie mutation without Origin or Referer -> 403
	w4 := httptest.NewRecorder()
	req4, _ := http.NewRequest(http.MethodPost, "/protected", nil)
	req4.AddCookie(&http.Cookie{Name: "quorum_auth", Value: token})
	r.ServeHTTP(w4, req4)
	if w4.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for missing origin on cookie mutation, got %d", w4.Code)
	}

	// 5. Cookie mutation from allowed Origin -> 200
	w5 := httptest.NewRecorder()
	req5, _ := http.NewRequest(http.MethodPost, "/protected", nil)
	req5.AddCookie(&http.Cookie{Name: "quorum_auth", Value: token})
	req5.Header.Set("Origin", "http://localhost:3000")
	r.ServeHTTP(w5, req5)
	if w5.Code != http.StatusOK {
		t.Fatalf("expected 200 for allowed-origin cookie mutation, got %d", w5.Code)
	}
}

func TestCORS_AllowlistAndPreflight(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(CORS([]string{"http://localhost:3000"}))
	r.GET("/ping", func(c *gin.Context) { c.Status(http.StatusOK) })

	wAllowed := httptest.NewRecorder()
	reqAllowed, _ := http.NewRequest(http.MethodOptions, "/ping", nil)
	reqAllowed.Header.Set("Origin", "http://localhost:3000")
	r.ServeHTTP(wAllowed, reqAllowed)
	if wAllowed.Code != http.StatusNoContent || wAllowed.Header().Get("Access-Control-Allow-Origin") != "http://localhost:3000" {
		t.Fatalf("expected allowed CORS preflight headers, got code=%d header=%q", wAllowed.Code, wAllowed.Header().Get("Access-Control-Allow-Origin"))
	}

	wDenied := httptest.NewRecorder()
	reqDenied, _ := http.NewRequest(http.MethodGet, "/ping", nil)
	reqDenied.Header.Set("Origin", "https://untrusted.example.com")
	r.ServeHTTP(wDenied, reqDenied)
	if wDenied.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatalf("disallowed origin must not receive Access-Control-Allow-Origin")
	}
}

func TestRateLimiter_EnforcesLimitAndPrunesStaleBuckets(t *testing.T) {
	gin.SetMode(gin.TestMode)
	rl := NewRateLimiter(2)
	rl.ttl = time.Millisecond

	r := gin.New()
	r.Use(rl.Middleware())
	r.GET("/vote", func(c *gin.Context) { c.Status(http.StatusOK) })

	for i := 0; i < 2; i++ {
		w := httptest.NewRecorder()
		req, _ := http.NewRequest(http.MethodGet, "/vote", nil)
		req.RemoteAddr = "192.0.2.10:1234"
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("request %d expected 200, got %d", i+1, w.Code)
		}
	}

	// 3rd request from same IP hits 429
	wLimit := httptest.NewRecorder()
	reqLimit, _ := http.NewRequest(http.MethodGet, "/vote", nil)
	reqLimit.RemoteAddr = "192.0.2.10:1234"
	r.ServeHTTP(wLimit, reqLimit)
	if wLimit.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 on 3rd request, got %d", wLimit.Code)
	}

	// Stale entry pruning removes expired buckets cleanly
	rl.mu.Lock()
	rl.buckets["198.51.100.5"] = &bucket{tokens: 1, lastCheck: time.Now().Add(-time.Hour)}
	rl.lastCleanup = time.Now().Add(-2 * time.Minute)
	rl.pruneLocked(time.Now())
	_, exists := rl.buckets["198.51.100.5"]
	rl.mu.Unlock()
	if exists {
		t.Fatalf("expected expired rate limiter bucket to be pruned")
	}
}
