package redisstore

import (
	"crypto/tls"
	"strings"
	"testing"

	"github.com/quorum/live-polling-system/config"
)

func TestKeyAndChannelFormatting(t *testing.T) {
	if got := ChannelName("abc123"); got != "poll:updates:abc123" {
		t.Fatalf("unexpected channel name: %s", got)
	}
	if got := countsKey("abc123"); got != "poll:abc123:counts" {
		t.Fatalf("unexpected counts key: %s", got)
	}
	if got := totalKey("abc123"); got != "poll:abc123:total" {
		t.Fatalf("unexpected total key: %s", got)
	}
}

func TestBuildRedisOptions_URLTakesPriorityWithoutConflict(t *testing.T) {
	opts, err := buildRedisOptions(&config.Config{
		RedisURL:      "rediss://urluser:urlpass@upstash.example.com:6379/1",
		RedisAddr:     "fallback.example.com:6380",
		RedisUsername: "otheruser",
		RedisPassword: "otherpassword",
		RedisDB:       5,
		RedisTLS:      false,
	})
	if err != nil {
		t.Fatalf("expected valid rediss URL options, got %v", err)
	}
	if opts.Addr != "upstash.example.com:6379" {
		t.Fatalf("expected REDIS_URL addr, got %s", opts.Addr)
	}
	if opts.Username != "urluser" || opts.Password != "urlpass" || opts.DB != 1 {
		t.Fatalf("expected REDIS_URL credentials/DB without fallback overrides, got user=%q db=%d", opts.Username, opts.DB)
	}
	if opts.TLSConfig == nil || opts.TLSConfig.MinVersion != tls.VersionTLS12 || opts.TLSConfig.ServerName != "upstash.example.com" {
		t.Fatalf("expected TLS 1.2+ config for rediss:// URL")
	}
}

func TestBuildRedisOptions_FallbackAndTLS(t *testing.T) {
	opts, err := buildRedisOptions(&config.Config{
		RedisAddr:     "redis-cloud.example.com:14200",
		RedisUsername: "default",
		RedisPassword: "secret-password",
		RedisDB:       0,
		RedisTLS:      true,
	})
	if err != nil {
		t.Fatalf("expected valid fallback TLS options, got %v", err)
	}
	if opts.Addr != "redis-cloud.example.com:14200" || opts.Username != "default" || opts.Password != "secret-password" {
		t.Fatalf("unexpected fallback options: addr=%s user=%s", opts.Addr, opts.Username)
	}
	if opts.TLSConfig == nil || opts.TLSConfig.MinVersion != tls.VersionTLS12 || opts.TLSConfig.ServerName != "redis-cloud.example.com" {
		t.Fatalf("expected TLS 1.2 config with SNI host for REDIS_TLS=true")
	}
}

func TestBuildRedisOptions_RejectsIncompleteAndRedactsSecrets(t *testing.T) {
	if _, err := buildRedisOptions(&config.Config{}); err == nil {
		t.Fatalf("expected error when both REDIS_URL and REDIS_ADDR are empty")
	}
	if _, err := buildRedisOptions(&config.Config{RedisAddr: "invalid-no-port"}); err == nil {
		t.Fatalf("expected error for REDIS_ADDR missing port")
	}
	if _, err := buildRedisOptions(&config.Config{RedisURL: "http://localhost:6379"}); err == nil {
		t.Fatalf("expected error for invalid REDIS_URL scheme")
	}

	_, err := New(&config.Config{RedisURL: "redis://default:super-secret-pass@[invalid"})
	if err == nil {
		t.Fatalf("expected error for malformed REDIS_URL")
	}
	if strings.Contains(err.Error(), "super-secret-pass") {
		t.Fatalf("error message must never contain Redis password")
	}
}

func TestNew_InvalidURLReturnsErrorWithoutPanic(t *testing.T) {
	client, err := New(&config.Config{RedisURL: "://bad-url"})
	if err == nil || client != nil {
		t.Fatalf("expected error for malformed REDIS_URL, got client=%v err=%v", client, err)
	}
}

func TestNew_UnreachableRedisDegradesGracefully(t *testing.T) {
	// Port 1 is closed locally; New must return a configured client with err != nil and IsConnected == false
	client, err := New(&config.Config{
		RedisURL: "redis://default:secret@127.0.0.1:1/0",
	})
	if err == nil {
		_ = client.Close()
		t.Fatalf("expected ping error for closed port")
	}
	if client == nil {
		t.Fatalf("expected non-nil client for graceful degraded startup")
	}
	defer client.Close()

	if client.IsConnected() {
		t.Fatalf("expected IsConnected=false when ping fails")
	}
	if client.SafeEndpoint() != "127.0.0.1:1" {
		t.Fatalf("expected SafeEndpoint without password, got %q", client.SafeEndpoint())
	}
}
