package routes

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/auth"
	"github.com/quorum/live-polling-system/internal/database"
	"github.com/quorum/live-polling-system/internal/polls"
	redisstore "github.com/quorum/live-polling-system/internal/redis"
	"github.com/quorum/live-polling-system/internal/votes"
	"github.com/quorum/live-polling-system/middleware"
)

func Register(
	r *gin.Engine,
	mongoDB *database.MongoDB,
	redisClient *redisstore.Client,
	authService *auth.Service,
	authHandler *auth.Handler,
	pollHandler *polls.Handler,
	voteHandler *votes.Handler,
	allowedOrigins []string,
) {
	r.Use(middleware.CORS(allowedOrigins))

	authLimiter := middleware.NewRateLimiter(30).Middleware()
	voteLimiter := middleware.NewRateLimiter(60).Middleware()

	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
			defer cancel()

			mongoStatus := "up"
			if mongoDB == nil || mongoDB.Client.Ping(ctx, nil) != nil {
				mongoStatus = "down"
			}

			redisStatus := "up"
			var redisLatencyMs int64
			if redisClient == nil {
				redisStatus = "down"
			} else if latency, err := redisClient.Ping(ctx); err != nil {
				redisStatus = "down"
			} else {
				redisLatencyMs = latency.Milliseconds()
			}

			overall := "ok"
			statusCode := http.StatusOK
			if mongoStatus != "up" || redisStatus != "up" {
				overall = "degraded"
				statusCode = http.StatusServiceUnavailable
			}

			c.JSON(statusCode, gin.H{
				"status":           overall,
				"mongodb":          mongoStatus,
				"redis":            redisStatus,
				"redis_latency_ms": redisLatencyMs,
			})
		})

		api.GET("/health/redis", func(c *gin.Context) {
			if redisClient == nil {
				c.JSON(http.StatusServiceUnavailable, gin.H{"status": "down"})
				return
			}
			ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
			defer cancel()

			latency, err := redisClient.Ping(ctx)
			if err != nil {
				c.JSON(http.StatusServiceUnavailable, gin.H{
					"status":   "down",
					"endpoint": redisClient.SafeEndpoint(),
				})
				return
			}
			c.JSON(http.StatusOK, gin.H{
				"status":     "up",
				"endpoint":   redisClient.SafeEndpoint(),
				"latency_ms": latency.Milliseconds(),
			})
		})

		authGroup := api.Group("/auth")
		{
			authGroup.POST("/register", authLimiter, authHandler.Register)
			authGroup.POST("/login", authLimiter, authHandler.Login)
			authGroup.POST("/logout", authHandler.Logout)
			authGroup.GET("/me", middleware.AuthRequiredWithOrigins(authService, allowedOrigins), authHandler.Me)
		}

		pollsGroup := api.Group("/polls")
		pollsGroup.Use(middleware.AuthRequiredWithOrigins(authService, allowedOrigins))
		{
			pollsGroup.POST("", pollHandler.Create)
			pollsGroup.GET("", pollHandler.List)
			pollsGroup.GET("/:id", pollHandler.Get)
			pollsGroup.PUT("/:id", pollHandler.Update)
			pollsGroup.DELETE("/:id", pollHandler.Delete)
			pollsGroup.POST("/:id/close", pollHandler.Close)
			pollsGroup.POST("/:id/reopen", pollHandler.Reopen)
		}

		publicGroup := api.Group("/public")
		{
			publicGroup.GET("/polls/:slug", pollHandler.GetPublicBySlug)
			publicGroup.POST("/polls/:slug/vote", voteLimiter, voteHandler.CastVote)
		}

		api.GET("/polls/:id/results", pollHandler.GetResults)
		api.GET("/ws/polls/:id", pollHandler.StreamWS)
	}
}
