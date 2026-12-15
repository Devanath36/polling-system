package middleware

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/quorum/live-polling-system/internal/auth"
	"github.com/quorum/live-polling-system/utils"
)

func AuthRequired(authService *auth.Service) gin.HandlerFunc {
	return AuthRequiredWithOrigins(authService, nil)
}

func AuthRequiredWithOrigins(authService *auth.Service, allowedOrigins []string) gin.HandlerFunc {
	allowMap := make(map[string]bool, len(allowedOrigins))
	for _, o := range allowedOrigins {
		trimmed := strings.TrimSpace(o)
		if trimmed != "" {
			allowMap[trimmed] = true
		}
	}

	return func(c *gin.Context) {
		tokenStr := ""
		usedCookie := false

		authHeader := c.GetHeader("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			tokenStr = strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		} else if cookieToken, err := c.Cookie("quorum_auth"); err == nil && cookieToken != "" {
			tokenStr = cookieToken
			usedCookie = true
		}

		if tokenStr == "" {
			utils.RespondError(c, http.StatusUnauthorized, "authentication required")
			return
		}

		if usedCookie && isStateChangingMethod(c.Request.Method) {
			if !isValidCookieOrigin(c, allowMap) {
				utils.RespondError(c, http.StatusForbidden, "cross-origin mutation rejected")
				return
			}
		}

		claims, err := authService.ParseToken(tokenStr)
		if err != nil {
			utils.RespondError(c, http.StatusUnauthorized, "invalid or expired token")
			return
		}

		c.Set("user_id", claims.UserID)
		c.Set("user_email", claims.Email)
		c.Next()
	}
}

func isStateChangingMethod(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

func isValidCookieOrigin(c *gin.Context, allowMap map[string]bool) bool {
	origin := strings.TrimSpace(c.GetHeader("Origin"))
	host := strings.TrimSpace(strings.Split(c.GetHeader("X-Forwarded-Host"), ",")[0])
	if host == "" {
		host = strings.TrimSpace(c.Request.Host)
	}

	if origin != "" {
		if origin == "null" {
			return false
		}
		if allowMap[origin] {
			return true
		}
		parsed, err := url.Parse(origin)
		if err != nil || parsed.Host == "" || host == "" {
			return false
		}
		return strings.EqualFold(parsed.Host, host)
	}

	referer := strings.TrimSpace(c.GetHeader("Referer"))
	if referer != "" {
		parsed, err := url.Parse(referer)
		if err != nil || parsed.Host == "" || host == "" {
			return false
		}
		return strings.EqualFold(parsed.Host, host)
	}

	return false
}
