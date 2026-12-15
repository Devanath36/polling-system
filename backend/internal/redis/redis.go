package redisstore

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"net/url"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"github.com/quorum/live-polling-system/config"
	"github.com/quorum/live-polling-system/models"
	"github.com/redis/go-redis/v9"
)

type Client struct {
	RDB       *redis.Client
	endpoint  string
	connected atomic.Bool
}

// buildRedisOptions resolves Redis connection options with strict priority:
//  1. If REDIS_URL is set, use it exclusively (supporting redis:// and rediss:// TLS)
//     without mixing individual REDIS_ADDR/USERNAME/PASSWORD/DB/TLS fields.
//  2. Otherwise construct options from REDIS_ADDR, REDIS_USERNAME, REDIS_PASSWORD, REDIS_DB, and REDIS_TLS.
func buildRedisOptions(cfg *config.Config) (*redis.Options, error) {
	if cfg == nil {
		return nil, errors.New("redis configuration is nil")
	}

	var opts *redis.Options
	redisURL := strings.TrimSpace(cfg.RedisURL)

	if redisURL != "" {
		parsedURL, err := url.Parse(redisURL)
		if err != nil {
			// Do not echo the raw URL so passwords are never logged in error messages.
			return nil, errors.New("invalid REDIS_URL format")
		}
		if parsedURL.Scheme != "redis" && parsedURL.Scheme != "rediss" {
			return nil, fmt.Errorf("invalid REDIS_URL scheme %q: expected redis or rediss", parsedURL.Scheme)
		}
		if strings.TrimSpace(parsedURL.Hostname()) == "" {
			return nil, errors.New("invalid REDIS_URL: host is required")
		}

		parsedOpts, err := redis.ParseURL(redisURL)
		if err != nil {
			return nil, errors.New("invalid REDIS_URL configuration")
		}
		if strings.TrimSpace(parsedOpts.Addr) == "" {
			return nil, errors.New("invalid REDIS_URL: endpoint address is required")
		}
		if parsedURL.Scheme == "rediss" {
			if parsedOpts.TLSConfig == nil {
				parsedOpts.TLSConfig = &tls.Config{}
			}
			parsedOpts.TLSConfig.MinVersion = tls.VersionTLS12
			if parsedOpts.TLSConfig.ServerName == "" {
				parsedOpts.TLSConfig.ServerName = parsedURL.Hostname()
			}
		}
		opts = parsedOpts
	} else {
		addr := strings.TrimSpace(cfg.RedisAddr)
		if addr == "" {
			return nil, errors.New("incomplete Redis configuration: set REDIS_URL or REDIS_ADDR")
		}
		host, portStr, err := net.SplitHostPort(addr)
		if err != nil || strings.TrimSpace(host) == "" {
			return nil, errors.New("invalid REDIS_ADDR: expected host:port")
		}
		port, err := strconv.Atoi(portStr)
		if err != nil || port < 1 || port > 65535 {
			return nil, errors.New("invalid REDIS_ADDR: port must be between 1 and 65535")
		}
		if cfg.RedisDB < 0 || cfg.RedisDB > 15 {
			return nil, fmt.Errorf("invalid REDIS_DB %d: must be between 0 and 15", cfg.RedisDB)
		}

		opts = &redis.Options{
			Addr:     addr,
			Username: strings.TrimSpace(cfg.RedisUsername),
			Password: cfg.RedisPassword,
			DB:       cfg.RedisDB,
		}
		if cfg.RedisTLS {
			opts.TLSConfig = &tls.Config{
				MinVersion: tls.VersionTLS12,
				ServerName: host,
			}
		}
	}

	// Free-tier friendly connection pool sizing (Redis Cloud free tier allows max 30 connections)
	opts.PoolSize = 10
	opts.MinIdleConns = 2
	opts.ConnMaxIdleTime = 5 * time.Minute
	opts.DialTimeout = 5 * time.Second
	opts.ReadTimeout = 3 * time.Second
	opts.WriteTimeout = 3 * time.Second
	opts.MaxRetries = 3
	opts.MinRetryBackoff = 150 * time.Millisecond
	opts.MaxRetryBackoff = 2 * time.Second

	return opts, nil
}

// New initializes a real go-redis client from validated configuration.
// Compatible with Redis Cloud free tier, Upstash (rediss://), and local Redis.
// Never falls back to an in-memory mock.
func New(cfg *config.Config) (*Client, error) {
	opts, err := buildRedisOptions(cfg)
	if err != nil {
		return nil, err
	}

	rdb := redis.NewClient(opts)
	client := &Client{
		RDB:      rdb,
		endpoint: opts.Addr,
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := rdb.Ping(ctx).Err(); err != nil {
		client.connected.Store(false)
		return client, err
	}

	client.connected.Store(true)
	return client, nil
}

// Connect preserves backward compatibility for callers expecting an error on initial ping failure,
// while returning the configured client so callers can run in degraded mode if desired.
func Connect(addr, password string, db int) (*Client, error) {
	return New(&config.Config{
		RedisAddr:     addr,
		RedisPassword: password,
		RedisDB:       db,
	})
}

func (c *Client) SafeEndpoint() string {
	return c.endpoint
}

func (c *Client) IsConnected() bool {
	return c.connected.Load()
}

func (c *Client) Ping(ctx context.Context) (time.Duration, error) {
	start := time.Now()
	err := c.RDB.Ping(ctx).Err()
	latency := time.Since(start)
	c.connected.Store(err == nil)
	return latency, err
}

// StartHealthMonitor periodically verifies Redis connectivity and triggers onReconnect
// when Redis recovers after a disconnect so live counters can reconcile from MongoDB.
func (c *Client) StartHealthMonitor(ctx context.Context, interval time.Duration, onReconnect func(context.Context)) {
	ticker := time.NewTicker(interval)
	go func() {
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				wasConnected := c.connected.Load()
				pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
				err := c.RDB.Ping(pingCtx).Err()
				cancel()

				if err != nil {
					if wasConnected {
						log.Printf("WARN: Redis connection lost (%s): %v", c.endpoint, err)
					}
					c.connected.Store(false)
					continue
				}

				c.connected.Store(true)
				if !wasConnected {
					log.Printf("INFO: Redis reconnected (%s); reconciling active polls from MongoDB", c.endpoint)
					if onReconnect != nil {
						reconcileCtx, reconcileCancel := context.WithTimeout(ctx, 10*time.Second)
						onReconnect(reconcileCtx)
						reconcileCancel()
					}
				}
			}
		}
	}()
}

func countsKey(pollID string) string {
	return fmt.Sprintf("poll:%s:counts", pollID)
}

func totalKey(pollID string) string {
	return fmt.Sprintf("poll:%s:total", pollID)
}

func ChannelName(pollID string) string {
	return fmt.Sprintf("poll:updates:%s", pollID)
}

// IncrementVote atomically increments the option counter and total vote counter in Redis.
func (c *Client) IncrementVote(ctx context.Context, pollID, optionID string) error {
	pipe := c.RDB.TxPipeline()
	pipe.HIncrBy(ctx, countsKey(pollID), optionID, 1)
	pipe.Incr(ctx, totalKey(pollID))
	pipe.Expire(ctx, countsKey(pollID), 30*24*time.Hour)
	pipe.Expire(ctx, totalKey(pollID), 30*24*time.Hour)
	_, err := pipe.Exec(ctx)
	if err != nil {
		c.connected.Store(false)
	}
	return err
}

// ReconcilePoll syncs Redis live counters from MongoDB source-of-truth counts.
func (c *Client) ReconcilePoll(ctx context.Context, poll *models.Poll) error {
	pipe := c.RDB.TxPipeline()
	key := countsKey(poll.ID.Hex())
	pipe.Del(ctx, key)
	for _, opt := range poll.Options {
		pipe.HSet(ctx, key, opt.ID, opt.VoteCount)
	}
	pipe.Set(ctx, totalKey(poll.ID.Hex()), poll.TotalVotes, 30*24*time.Hour)
	pipe.Expire(ctx, key, 30*24*time.Hour)
	_, err := pipe.Exec(ctx)
	if err != nil {
		c.connected.Store(false)
	}
	return err
}

// GetLiveCounts retrieves option counts from Redis; returns false if cache is cold or incomplete.
func (c *Client) GetLiveCounts(ctx context.Context, pollID string) (map[string]int64, int64, bool, error) {
	exists, err := c.RDB.Exists(ctx, totalKey(pollID)).Result()
	if err != nil {
		c.connected.Store(false)
		return nil, 0, false, err
	}
	if exists == 0 {
		return nil, 0, false, nil
	}

	rawMap, err := c.RDB.HGetAll(ctx, countsKey(pollID)).Result()
	if err != nil {
		c.connected.Store(false)
		return nil, 0, false, err
	}
	if len(rawMap) == 0 {
		return nil, 0, false, nil
	}

	totalStr, err := c.RDB.Get(ctx, totalKey(pollID)).Result()
	if err != nil {
		c.connected.Store(false)
		return nil, 0, false, err
	}
	total, _ := strconv.ParseInt(totalStr, 10, 64)

	counts := make(map[string]int64, len(rawMap))
	for k, v := range rawMap {
		parsed, _ := strconv.ParseInt(v, 10, 64)
		counts[k] = parsed
	}
	return counts, total, true, nil
}

// PublishResults publishes live poll results to the poll-specific Redis Pub/Sub channel.
func (c *Client) PublishResults(ctx context.Context, pollID string, payload models.PollResultsPayload) error {
	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	err = c.RDB.Publish(ctx, ChannelName(pollID), string(data)).Err()
	if err != nil {
		c.connected.Store(false)
	}
	return err
}

func (c *Client) Subscribe(ctx context.Context, pollID string) *redis.PubSub {
	return c.RDB.Subscribe(ctx, ChannelName(pollID))
}

// SubscribeChannel subscribes to a poll's Redis Pub/Sub channel and forwards message payloads
// onto a closed-on-exit byte slice channel so callers can mock Pub/Sub cleanly.
func (c *Client) SubscribeChannel(ctx context.Context, pollID string) (<-chan []byte, func() error, error) {
	pubsub := c.RDB.Subscribe(ctx, ChannelName(pollID))
	if _, err := pubsub.Receive(ctx); err != nil {
		_ = pubsub.Close()
		c.connected.Store(false)
		return nil, nil, err
	}

	out := make(chan []byte, 64)
	src := pubsub.Channel()

	go func() {
		defer close(out)
		for {
			select {
			case <-ctx.Done():
				return
			case msg, ok := <-src:
				if !ok {
					return
				}
				select {
				case out <- []byte(msg.Payload):
				case <-ctx.Done():
					return
				}
			}
		}
	}()

	return out, pubsub.Close, nil
}

func (c *Client) DeletePollKeys(ctx context.Context, pollID string) error {
	err := c.RDB.Del(ctx, countsKey(pollID), totalKey(pollID)).Err()
	if err != nil {
		c.connected.Store(false)
	}
	return err
}

func (c *Client) Close() error {
	return c.RDB.Close()
}
