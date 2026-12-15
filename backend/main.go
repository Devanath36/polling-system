package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/config"
	"github.com/quorum/live-polling-system/internal/auth"
	"github.com/quorum/live-polling-system/internal/database"
	"github.com/quorum/live-polling-system/internal/polls"
	"github.com/quorum/live-polling-system/internal/realtime"
	redisstore "github.com/quorum/live-polling-system/internal/redis"
	"github.com/quorum/live-polling-system/internal/users"
	"github.com/quorum/live-polling-system/internal/votes"
	"github.com/quorum/live-polling-system/routes"
)

func main() {
	cfg, err := config.LoadValidated()
	if err != nil {
		log.Fatalf("configuration error: %v", err)
	}

	mongoDB, err := database.Connect(cfg.MongoURI, cfg.MongoDBName)
	if err != nil {
		log.Fatalf("failed to connect to MongoDB (%s): %v", cfg.MongoDBName, err)
	}
	defer func() {
		_ = mongoDB.Client.Disconnect(context.Background())
	}()

	redisClient, redisErr := redisstore.New(cfg)
	if redisClient == nil && redisErr != nil {
		log.Fatalf("invalid Redis configuration: %v", redisErr)
	}
	defer func() {
		_ = redisClient.Close()
	}()

	if redisErr != nil {
		log.Printf("WARN: Redis unavailable at startup (%s): %v — running with MongoDB persistence until Redis reconnects", redisClient.SafeEndpoint(), redisErr)
	} else {
		log.Printf("Connected to Redis (%s)", redisClient.SafeEndpoint())
	}

	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	userRepo := users.NewRepository(mongoDB.DB)
	pollRepo := polls.NewRepository(mongoDB.DB)
	voteRepo := votes.NewRepository(mongoDB.DB)

	hub := realtime.NewHub(redisClient, cfg.AllowedOrigins)
	defer hub.Close()

	authService := auth.NewServiceWithTTL(userRepo, cfg.JWTSecret, cfg.JWTExpiresIn)
	pollService := polls.NewService(pollRepo, redisClient)
	voteService := votes.NewService(voteRepo, pollRepo, redisClient)

	monitorCtx, cancelMonitor := context.WithCancel(context.Background())
	defer cancelMonitor()

	if redisErr == nil {
		if err := pollService.ReconcileActivePolls(monitorCtx); err != nil {
			log.Printf("WARN: initial MongoDB-to-Redis reconciliation failed: %v", err)
		}
	}

	redisClient.StartHealthMonitor(monitorCtx, 10*time.Second, func(ctx context.Context) {
		if err := pollService.ReconcileActivePolls(ctx); err != nil {
			log.Printf("WARN: post-reconnect MongoDB-to-Redis reconciliation failed: %v", err)
		}
	})

	authHandler := auth.NewHandler(authService)
	pollHandler := polls.NewHandler(pollService, hub)
	voteHandler := votes.NewHandler(voteService)

	router := gin.Default()
	var trustedProxyList []string
	if len(cfg.TrustedProxies) > 0 {
		trustedProxyList = cfg.TrustedProxies
	}
	if err := router.SetTrustedProxies(trustedProxyList); err != nil {
		log.Fatalf("failed to configure trusted proxies: %v", err)
	}

	routes.Register(router, mongoDB, redisClient, authService, authHandler, pollHandler, voteHandler, cfg.AllowedOrigins)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf(
			"Quorum Go backend listening on :%s (env=%s, frontend=%s, trusted_proxies=%d)",
			cfg.Port,
			cfg.Env,
			cfg.FrontendURL,
			len(cfg.TrustedProxies),
		)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	cancelMonitor()
	hub.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}
