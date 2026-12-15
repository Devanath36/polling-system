package config

import (
	"testing"
	"time"
)

func lookupFromMap(m map[string]string) func(string) (string, bool) {
	return func(k string) (string, bool) {
		v, ok := m[k]
		return v, ok
	}
}

func TestLoadFromLookup_DefaultsAndAllVars(t *testing.T) {
	cfg, err := LoadFromLookup(lookupFromMap(map[string]string{
		"PORT":            "9090",
		"NODE_ENV":        "production",
		"MONGODB_URI":     "mongodb+srv://cluster.example.net/quorum",
		"MONGODB_DB_NAME": "quorum_prod",
		"REDIS_URL":       "rediss://default:pass123@redis.example.com:6379",
		"REDIS_ADDR":      "ignored:6379",
		"REDIS_USERNAME":  "default",
		"REDIS_PASSWORD":  "ignored-pass",
		"REDIS_DB":        "2",
		"REDIS_TLS":       "true",
		"JWT_SECRET":      "a-very-strong-production-secret-32-chars-minimum",
		"JWT_EXPIRES_IN":  "7d",
		"FRONTEND_URL":    "https://polls.example.com/",
		"ALLOWED_ORIGINS": "https://admin.example.com, https://polls.example.com",
		"TRUSTED_PROXIES": "127.0.0.1, 10.0.0.0/8",
	}))
	if err != nil {
		t.Fatalf("expected valid production config, got error: %v", err)
	}

	if cfg.Port != "9090" || cfg.Env != "production" {
		t.Fatalf("unexpected port/env: %s %s", cfg.Port, cfg.Env)
	}
	if cfg.MongoDBName != "quorum_prod" {
		t.Fatalf("unexpected db name: %s", cfg.MongoDBName)
	}
	if cfg.JWTExpiresIn != 7*24*time.Hour {
		t.Fatalf("expected 7d JWTExpiresIn, got %v", cfg.JWTExpiresIn)
	}
	if cfg.FrontendURL != "https://polls.example.com" {
		t.Fatalf("expected normalized FrontendURL, got %q", cfg.FrontendURL)
	}
	if len(cfg.AllowedOrigins) != 2 {
		t.Fatalf("expected deduplicated 2 AllowedOrigins, got %v", cfg.AllowedOrigins)
	}
	if len(cfg.TrustedProxies) != 2 || cfg.TrustedProxies[0] != "127.0.0.1" || cfg.TrustedProxies[1] != "10.0.0.0/8" {
		t.Fatalf("unexpected TrustedProxies: %v", cfg.TrustedProxies)
	}
	if !cfg.RedisTLS || cfg.RedisDB != 2 {
		t.Fatalf("unexpected RedisTLS/DB parsing: %v %d", cfg.RedisTLS, cfg.RedisDB)
	}
}

func TestLoadFromLookup_TrustedProxiesAllowsEmptyAndRejectsInvalid(t *testing.T) {
	cfg, err := LoadFromLookup(lookupFromMap(map[string]string{
		"TRUSTED_PROXIES": "",
	}))
	if err != nil {
		t.Fatalf("expected empty TRUSTED_PROXIES to succeed in local dev, got %v", err)
	}
	if len(cfg.TrustedProxies) != 0 {
		t.Fatalf("expected zero trusted proxies when TRUSTED_PROXIES is empty, got %v", cfg.TrustedProxies)
	}

	for _, bad := range []string{"*", "0.0.0.0/0", "::/0", "not-an-ip", "10.0.0.0/99", "127.0.0.1,,10.0.0.1"} {
		if _, err := LoadFromLookup(lookupFromMap(map[string]string{
			"TRUSTED_PROXIES": bad,
		})); err == nil {
			t.Fatalf("expected error for invalid TRUSTED_PROXIES=%q", bad)
		}
	}
}

func TestLoadFromLookup_SecurityValidations(t *testing.T) {
	// Production must require strong non-example JWT_SECRET and MONGODB_URI
	if _, err := LoadFromLookup(lookupFromMap(map[string]string{
		"NODE_ENV":    "production",
		"MONGODB_URI": "mongodb://localhost:27017",
	})); err == nil {
		t.Fatalf("expected error when JWT_SECRET missing in production")
	}

	if _, err := LoadFromLookup(lookupFromMap(map[string]string{
		"NODE_ENV":    "production",
		"MONGODB_URI": "mongodb://localhost:27017",
		"JWT_SECRET":  "change-me-in-production-32-chars-min",
	})); err == nil {
		t.Fatalf("expected error for example JWT_SECRET placeholder")
	}

	if _, err := LoadFromLookup(lookupFromMap(map[string]string{
		"NODE_ENV":   "production",
		"JWT_SECRET": "a-very-strong-production-secret-32-chars-minimum",
	})); err == nil {
		t.Fatalf("expected error when MONGODB_URI missing in production")
	}

	if _, err := LoadFromLookup(lookupFromMap(map[string]string{
		"JWT_EXPIRES_IN": "invalid",
	})); err == nil {
		t.Fatalf("expected error for invalid JWT_EXPIRES_IN")
	}

	if _, err := LoadFromLookup(lookupFromMap(map[string]string{
		"REDIS_TLS": "not-a-bool",
	})); err == nil {
		t.Fatalf("expected error for invalid REDIS_TLS")
	}
}
