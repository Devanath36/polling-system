package config

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	Port           string
	Env            string
	MongoURI       string
	MongoDBName    string
	RedisURL       string
	RedisAddr      string
	RedisUsername  string
	RedisPassword  string
	RedisDB        int
	RedisTLS       bool
	JWTSecret      string
	JWTExpiresIn   time.Duration
	FrontendURL    string
	AllowedOrigins []string
	TrustedProxies []string
}

var insecureSecretExamples = map[string]bool{
	"secret":                               true,
	"changeme":                             true,
	"change-me":                            true,
	"change-me-in-production":              true,
	"change-me-in-production-32-chars-min": true,
	"your-secret-key":                      true,
	"your_jwt_secret":                      true,
	"my_jwt_secret":                        true,
	"jwt_secret":                           true,
	"dev-secret":                           true,
	"my-secret":                            true,
}

// Load reads and validates configuration from environment variables, exiting on invalid values.
func Load() *Config {
	cfg, err := LoadValidated()
	if err != nil {
		log.Fatalf("configuration error: %v", err)
	}
	return cfg
}

// LoadValidated loads environment variables via godotenv and validates all configuration fields.
func LoadValidated() (*Config, error) {
	_ = godotenv.Load()
	return LoadFromLookup(os.LookupEnv)
}

// LoadFromLookup allows deterministic unit testing without mutating process-wide environment variables.
func LoadFromLookup(lookup func(string) (string, bool)) (*Config, error) {
	get := func(key, fallback string) string {
		if val, ok := lookup(key); ok {
			trimmed := strings.TrimSpace(val)
			if trimmed != "" {
				return trimmed
			}
		}
		return fallback
	}

	envName := strings.ToLower(get("NODE_ENV", "development"))
	switch envName {
	case "development", "test", "production":
	default:
		return nil, fmt.Errorf("NODE_ENV must be development, test, or production (got %q)", envName)
	}

	portStr := get("PORT", "8080")
	portNum, err := strconv.Atoi(portStr)
	if err != nil || portNum < 1 || portNum > 65535 {
		return nil, fmt.Errorf("PORT must be a valid TCP port between 1 and 65535 (got %q)", portStr)
	}

	mongoURIRaw, _ := lookup("MONGODB_URI")
	mongoURI := strings.TrimSpace(mongoURIRaw)
	if mongoURI == "" {
		if envName == "production" {
			return nil, errors.New("MONGODB_URI is required in production")
		}
		mongoURI = "mongodb://localhost:27017"
	}
	if err := validateMongoURI(mongoURI); err != nil {
		return nil, err
	}

	mongoDBName := get("MONGODB_DB_NAME", "quorum")

	redisURLRaw, _ := lookup("REDIS_URL")
	redisURL := strings.TrimSpace(redisURLRaw)

	redisAddrRaw, hasRedisAddr := lookup("REDIS_ADDR")
	redisAddr := strings.TrimSpace(redisAddrRaw)
	if redisURL == "" && !hasRedisAddr {
		redisAddr = "localhost:6379"
	}

	redisUsernameRaw, _ := lookup("REDIS_USERNAME")
	redisUsername := strings.TrimSpace(redisUsernameRaw)
	redisPassword, _ := lookup("REDIS_PASSWORD")

	redisDB := 0
	if rawDB, ok := lookup("REDIS_DB"); ok && strings.TrimSpace(rawDB) != "" {
		parsedDB, err := strconv.Atoi(strings.TrimSpace(rawDB))
		if err != nil || parsedDB < 0 || parsedDB > 15 {
			return nil, fmt.Errorf("REDIS_DB must be an integer between 0 and 15 (got %q)", strings.TrimSpace(rawDB))
		}
		redisDB = parsedDB
	}

	redisTLS := false
	if rawTLS, ok := lookup("REDIS_TLS"); ok && strings.TrimSpace(rawTLS) != "" {
		parsedTLS, err := strconv.ParseBool(strings.TrimSpace(rawTLS))
		if err != nil {
			return nil, fmt.Errorf("REDIS_TLS must be true or false (got %q)", strings.TrimSpace(rawTLS))
		}
		redisTLS = parsedTLS
	}

	jwtSecretRaw, _ := lookup("JWT_SECRET")
	jwtSecret := strings.TrimSpace(jwtSecretRaw)
	if jwtSecret == "" {
		if envName == "production" {
			return nil, errors.New("JWT_SECRET is required in production and must be at least 32 characters")
		}
		buf := make([]byte, 32)
		if _, err := rand.Read(buf); err != nil {
			return nil, errors.New("failed to generate ephemeral JWT secret")
		}
		jwtSecret = hex.EncodeToString(buf)
		log.Println("WARN: JWT_SECRET not set; using ephemeral in-memory secret")
	} else {
		if err := validateJWTSecret(jwtSecret, envName); err != nil {
			return nil, err
		}
	}

	jwtExpiresRaw := get("JWT_EXPIRES_IN", "24h")
	jwtExpiresIn, err := parseJWTDuration(jwtExpiresRaw)
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_EXPIRES_IN: %w", err)
	}

	frontendURL := strings.TrimRight(get("FRONTEND_URL", "http://localhost:3000"), "/")
	if err := validateOriginURL(frontendURL); err != nil {
		return nil, fmt.Errorf("invalid FRONTEND_URL %q: %w", frontendURL, err)
	}

	originsRaw := get("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173")
	origins, err := parseAllowedOrigins(originsRaw, frontendURL)
	if err != nil {
		return nil, err
	}

	proxiesRaw, _ := lookup("TRUSTED_PROXIES")
	trustedProxies, err := parseTrustedProxies(proxiesRaw)
	if err != nil {
		return nil, err
	}

	return &Config{
		Port:           portStr,
		Env:            envName,
		MongoURI:       mongoURI,
		MongoDBName:    mongoDBName,
		RedisURL:       redisURL,
		RedisAddr:      redisAddr,
		RedisUsername:  redisUsername,
		RedisPassword:  redisPassword,
		RedisDB:        redisDB,
		RedisTLS:       redisTLS,
		JWTSecret:      jwtSecret,
		JWTExpiresIn:   jwtExpiresIn,
		FrontendURL:    frontendURL,
		AllowedOrigins: origins,
		TrustedProxies: trustedProxies,
	}, nil
}

func validateMongoURI(raw string) error {
	parsed, err := url.Parse(raw)
	if err != nil || (parsed.Scheme != "mongodb" && parsed.Scheme != "mongodb+srv") || parsed.Host == "" {
		return errors.New("MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection URI")
	}
	return nil
}

func validateJWTSecret(secret, envName string) error {
	lower := strings.ToLower(secret)
	if insecureSecretExamples[lower] || strings.HasPrefix(lower, "your-") || strings.HasPrefix(lower, "example") {
		return errors.New("JWT_SECRET must not use an example or placeholder value")
	}
	minLen := 16
	if envName == "production" {
		minLen = 32
	}
	if len(secret) < minLen {
		return fmt.Errorf("JWT_SECRET must be at least %d characters in %s mode", minLen, envName)
	}
	return nil
}

func parseJWTDuration(raw string) (time.Duration, error) {
	trimmed := strings.TrimSpace(strings.ToLower(raw))
	if trimmed == "" {
		return 0, errors.New("duration cannot be empty")
	}
	var dur time.Duration
	var err error
	if strings.HasSuffix(trimmed, "d") {
		daysStr := strings.TrimSuffix(trimmed, "d")
		days, convErr := strconv.Atoi(daysStr)
		if convErr != nil || days <= 0 {
			return 0, errors.New("expected positive duration such as 24h or 7d")
		}
		dur = time.Duration(days) * 24 * time.Hour
	} else {
		dur, err = time.ParseDuration(trimmed)
		if err != nil {
			return 0, errors.New("expected duration such as 24h, 30m, or 7d")
		}
	}
	if dur < time.Minute || dur > 30*24*time.Hour {
		return 0, errors.New("duration must be between 1m and 30d")
	}
	return dur, nil
}

func validateOriginURL(raw string) error {
	if raw == "*" {
		return errors.New("wildcard '*' is not permitted")
	}
	parsed, err := url.Parse(raw)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" {
		return errors.New("must be an http:// or https:// origin with a host")
	}
	if parsed.User != nil {
		return errors.New("must not embed userinfo credentials")
	}
	return nil
}

func parseAllowedOrigins(raw, frontendURL string) ([]string, error) {
	seen := make(map[string]bool)
	var origins []string

	addOrigin := func(candidate string) error {
		normalized := strings.TrimRight(strings.TrimSpace(candidate), "/")
		if normalized == "" {
			return nil
		}
		if err := validateOriginURL(normalized); err != nil {
			return fmt.Errorf("invalid ALLOWED_ORIGINS entry %q: %w", normalized, err)
		}
		if !seen[normalized] {
			seen[normalized] = true
			origins = append(origins, normalized)
		}
		return nil
	}

	if err := addOrigin(frontendURL); err != nil {
		return nil, err
	}
	for _, entry := range strings.Split(raw, ",") {
		if err := addOrigin(entry); err != nil {
			return nil, err
		}
	}
	return origins, nil
}

func parseTrustedProxies(raw string) ([]string, error) {
	trimmedAll := strings.TrimSpace(raw)
	if trimmedAll == "" {
		return []string{}, nil
	}

	var proxies []string
	seen := make(map[string]bool)
	for _, token := range strings.Split(trimmedAll, ",") {
		p := strings.TrimSpace(token)
		if p == "" {
			return nil, errors.New("TRUSTED_PROXIES contains an empty entry")
		}
		if p == "*" || p == "0.0.0.0/0" || p == "::/0" {
			return nil, fmt.Errorf("TRUSTED_PROXIES refuses wildcard/unrestricted range %q", p)
		}
		if strings.Contains(p, "/") {
			if _, _, err := net.ParseCIDR(p); err != nil {
				return nil, fmt.Errorf("invalid CIDR in TRUSTED_PROXIES %q: %w", p, err)
			}
		} else if net.ParseIP(p) == nil {
			return nil, fmt.Errorf("invalid IP address in TRUSTED_PROXIES %q", p)
		}
		if !seen[p] {
			seen[p] = true
			proxies = append(proxies, p)
		}
	}
	return proxies, nil
}
