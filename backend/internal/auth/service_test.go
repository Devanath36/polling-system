package auth

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/quorum/live-polling-system/internal/users"
	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"golang.org/x/crypto/bcrypt"
)

type mockUserRepo struct {
	byEmail map[string]*models.User
	byID    map[primitive.ObjectID]*models.User
}

func newMockUserRepo() *mockUserRepo {
	return &mockUserRepo{
		byEmail: make(map[string]*models.User),
		byID:    make(map[primitive.ObjectID]*models.User),
	}
}

func (m *mockUserRepo) Create(_ context.Context, user *models.User) error {
	email := strings.ToLower(strings.TrimSpace(user.Email))
	if _, exists := m.byEmail[email]; exists {
		return users.ErrDuplicateEmail
	}
	user.ID = primitive.NewObjectID()
	user.Email = email
	user.CreatedAt = time.Now().UTC()
	cp := *user
	m.byEmail[email] = &cp
	m.byID[user.ID] = &cp
	return nil
}

func (m *mockUserRepo) FindByEmail(_ context.Context, email string) (*models.User, error) {
	u, ok := m.byEmail[strings.ToLower(strings.TrimSpace(email))]
	if !ok {
		return nil, users.ErrUserNotFound
	}
	cp := *u
	return &cp, nil
}

func (m *mockUserRepo) FindByID(_ context.Context, id primitive.ObjectID) (*models.User, error) {
	u, ok := m.byID[id]
	if !ok {
		return nil, users.ErrUserNotFound
	}
	cp := *u
	return &cp, nil
}

func TestAuthService_RegisterLoginAndValidation(t *testing.T) {
	repo := newMockUserRepo()
	svc := NewService(repo, "super-secret-jwt-test-key-32bytes")

	// Reject malformed inputs
	if _, _, err := svc.Register(context.Background(), "A", "alice@example.com", "password123"); err == nil {
		t.Fatalf("expected error for short name")
	}
	if _, _, err := svc.Register(context.Background(), "Alice", "Alice <alice@example.com>", "password123"); err == nil {
		t.Fatalf("expected error for display-name email format")
	}
	if _, _, err := svc.Register(context.Background(), "Alice", "user@localhost", "password123"); err == nil {
		t.Fatalf("expected error for domain without TLD")
	}
	if _, _, err := svc.Register(context.Background(), "Alice", "alice@example.com", "short"); err == nil {
		t.Fatalf("expected error for short password")
	}
	// 3 multi-byte runes (12 UTF-8 bytes >= 8 bytes, but < 8 characters) must fail
	if _, _, err := svc.Register(context.Background(), "Alice", "alice@example.com", "🔑🔑🔑"); err == nil {
		t.Fatalf("expected error for multi-byte password fewer than 8 characters")
	}
	if _, _, err := svc.Register(context.Background(), "Alice", "alice@example.com", strings.Repeat("a", 73)); err == nil {
		t.Fatalf("expected error for password exceeding 72-byte bcrypt limit")
	}
	// 40 two-byte runes (40 characters <= 72 chars, but 80 bytes > 72-byte bcrypt cap) must fail
	if _, _, err := svc.Register(context.Background(), "Alice", "alice@example.com", strings.Repeat("é", 40)); err == nil {
		t.Fatalf("expected error for multi-byte password exceeding 72 bytes")
	}

	// Register valid user
	user, token, err := svc.Register(context.Background(), "Alice Rivera", "ALICE@Example.com", "securePass123")
	if err != nil {
		t.Fatalf("expected register success, got %v", err)
	}
	if user.Email != "alice@example.com" || token == "" {
		t.Fatalf("unexpected user or empty token: %+v", user)
	}
	if user.PasswordHash == "securePass123" || bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte("securePass123")) != nil {
		t.Fatalf("password must be bcrypt-hashed")
	}

	// Duplicate email returns ErrDuplicateEmail
	if _, _, err := svc.Register(context.Background(), "Alice Two", "alice@example.com", "anotherPass123"); !errors.Is(err, users.ErrDuplicateEmail) {
		t.Fatalf("expected ErrDuplicateEmail, got %v", err)
	}

	// Login checks
	if _, _, err := svc.Login(context.Background(), "alice@example.com", "wrongPass"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("expected ErrInvalidCredentials on bad password, got %v", err)
	}
	if _, _, err := svc.Login(context.Background(), "nobody@example.com", "securePass123"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("expected ErrInvalidCredentials on unknown email, got %v", err)
	}
	loggedIn, loginToken, err := svc.Login(context.Background(), "alice@example.com", "securePass123")
	if err != nil || loggedIn.ID != user.ID || loginToken == "" {
		t.Fatalf("expected login success, got err=%v", err)
	}
}

func TestAuthService_JWTVerificationAndRejection(t *testing.T) {
	repo := newMockUserRepo()
	svc := NewService(repo, "super-secret-jwt-test-key-32bytes")

	user := &models.User{ID: primitive.NewObjectID(), Email: "alice@example.com"}
	token, err := svc.IssueToken(user)
	if err != nil {
		t.Fatalf("IssueToken failed: %v", err)
	}

	claims, err := svc.ParseToken(token)
	if err != nil || claims.UserID != user.ID.Hex() || claims.Email != user.Email {
		t.Fatalf("expected valid parsed claims, got claims=%+v err=%v", claims, err)
	}

	// Tampered signature must fail
	if _, err := svc.ParseToken(token + "tampered"); err == nil {
		t.Fatalf("expected tampered token to be rejected")
	}

	// alg=none unsigned token must fail
	unsigned := jwt.NewWithClaims(jwt.SigningMethodNone, Claims{
		UserID: user.ID.Hex(),
		Email:  user.Email,
	})
	noneToken, _ := unsigned.SignedString(jwt.UnsafeAllowNoneSignatureType)
	if _, err := svc.ParseToken(noneToken); err == nil {
		t.Fatalf("expected alg=none token to be rejected")
	}

	// Expired token must fail
	expired := jwt.NewWithClaims(jwt.SigningMethodHS256, Claims{
		UserID: user.ID.Hex(),
		Email:  user.Email,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(-time.Hour)),
		},
	})
	expiredStr, _ := expired.SignedString([]byte("super-secret-jwt-test-key-32bytes"))
	if _, err := svc.ParseToken(expiredStr); err == nil {
		t.Fatalf("expected expired token to be rejected")
	}

	// Custom TTL via NewServiceWithTTL
	shortSvc := NewServiceWithTTL(repo, "super-secret-jwt-test-key-32bytes", 30*time.Minute)
	shortTok, err := shortSvc.IssueToken(user)
	if err != nil {
		t.Fatalf("IssueToken with custom TTL failed: %v", err)
	}
	shortClaims, err := shortSvc.ParseToken(shortTok)
	if err != nil {
		t.Fatalf("ParseToken custom TTL failed: %v", err)
	}
	ttl := shortClaims.ExpiresAt.Time.Sub(shortClaims.IssuedAt.Time)
	if ttl < 29*time.Minute || ttl > 31*time.Minute {
		t.Fatalf("expected ~30m TTL, got %v", ttl)
	}
}
