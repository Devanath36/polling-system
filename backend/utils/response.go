package utils

import (
	"crypto/rand"
	"encoding/hex"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

var nonAlnumRegex = regexp.MustCompile(`[^a-z0-9]+`)

func RespondError(c *gin.Context, status int, message string) {
	c.AbortWithStatusJSON(status, gin.H{"error": message})
}

func GenerateSlug(question string) string {
	base := strings.ToLower(strings.TrimSpace(question))
	base = nonAlnumRegex.ReplaceAllString(base, "-")
	base = strings.Trim(base, "-")
	if len(base) > 36 {
		base = strings.Trim(base[:36], "-")
	}
	if base == "" {
		base = "poll"
	}
	buf := make([]byte, 4)
	_, _ = rand.Read(buf)
	return base + "-" + hex.EncodeToString(buf)
}
