package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/utils"
)

type bucket struct {
	tokens    float64
	lastCheck time.Time
}

type RateLimiter struct {
	mu          sync.Mutex
	buckets     map[string]*bucket
	rate        float64
	capacity    float64
	ttl         time.Duration
	maxEntries  int
	lastCleanup time.Time
}

func NewRateLimiter(requestsPerMinute int) *RateLimiter {
	return &RateLimiter{
		buckets:     make(map[string]*bucket),
		rate:        float64(requestsPerMinute) / 60.0,
		capacity:    float64(requestsPerMinute),
		ttl:         10 * time.Minute,
		maxEntries:  10000,
		lastCleanup: time.Now(),
	}
}

func (rl *RateLimiter) pruneLocked(now time.Time) {
	if now.Sub(rl.lastCleanup) < time.Minute && len(rl.buckets) < rl.maxEntries {
		return
	}
	rl.lastCleanup = now
	for key, b := range rl.buckets {
		if now.Sub(b.lastCheck) > rl.ttl {
			delete(rl.buckets, key)
		}
	}
	if len(rl.buckets) >= rl.maxEntries {
		for key := range rl.buckets {
			delete(rl.buckets, key)
			if len(rl.buckets) < rl.maxEntries/2 {
				break
			}
		}
	}
}

func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()

		rl.mu.Lock()
		rl.pruneLocked(now)
		b, ok := rl.buckets[ip]
		if !ok {
			b = &bucket{tokens: rl.capacity, lastCheck: now}
			rl.buckets[ip] = b
		} else {
			elapsed := now.Sub(b.lastCheck).Seconds()
			b.tokens += elapsed * rl.rate
			if b.tokens > rl.capacity {
				b.tokens = rl.capacity
			}
			b.lastCheck = now
		}

		if b.tokens < 1 {
			rl.mu.Unlock()
			utils.RespondError(c, http.StatusTooManyRequests, "rate limit exceeded; please try again shortly")
			return
		}
		b.tokens -= 1
		rl.mu.Unlock()

		c.Next()
	}
}
