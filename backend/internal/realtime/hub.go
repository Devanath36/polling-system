package realtime

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"regexp"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

var validPollIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`)

// PubSubSubscriber abstracts Redis Pub/Sub subscription so the hub can be
// tested with an isolated in-memory implementation without external Redis.
type PubSubSubscriber interface {
	SubscribeChannel(ctx context.Context, pollID string) (<-chan []byte, func() error, error)
}

type HubConfig struct {
	MaxClientsPerPoll     int
	MaxTotalClients       int
	MaxMessageBytes       int64
	MaxIncomingMsgsPer10s int
	PingInterval          time.Duration
	ReadTimeout           time.Duration
	WriteTimeout          time.Duration
	SendBufferSize        int
	ReconnectMinDelay     time.Duration
	ReconnectMaxDelay     time.Duration
}

func DefaultHubConfig() HubConfig {
	return HubConfig{
		MaxClientsPerPoll:     1000,
		MaxTotalClients:       10000,
		MaxMessageBytes:       512,
		MaxIncomingMsgsPer10s: 10,
		PingInterval:          30 * time.Second,
		ReadTimeout:           60 * time.Second,
		WriteTimeout:          10 * time.Second,
		SendBufferSize:        64,
		ReconnectMinDelay:     time.Second,
		ReconnectMaxDelay:     15 * time.Second,
	}
}

type Client struct {
	hub       *Hub
	pollID    string
	conn      *websocket.Conn
	send      chan []byte
	closeOnce sync.Once
}

func (c *Client) closeSend() {
	c.closeOnce.Do(func() {
		close(c.send)
	})
}

type Hub struct {
	mu             sync.RWMutex
	rooms          map[string]map[*Client]bool
	roomCancels    map[string]context.CancelFunc
	totalClients   int
	pubsub         PubSubSubscriber
	allowedOrigins map[string]bool
	upgrader       websocket.Upgrader
	cfg            HubConfig
}

func NewHub(pubsub PubSubSubscriber, allowedOrigins []string) *Hub {
	return NewHubWithConfig(pubsub, allowedOrigins, DefaultHubConfig())
}

func NewHubWithConfig(pubsub PubSubSubscriber, allowedOrigins []string, cfg HubConfig) *Hub {
	originSet := make(map[string]bool, len(allowedOrigins))
	for _, o := range allowedOrigins {
		originSet[o] = true
	}

	if cfg.MaxClientsPerPoll <= 0 {
		cfg.MaxClientsPerPoll = 1000
	}
	if cfg.MaxTotalClients <= 0 {
		cfg.MaxTotalClients = 10000
	}
	if cfg.MaxMessageBytes <= 0 {
		cfg.MaxMessageBytes = 512
	}
	if cfg.MaxIncomingMsgsPer10s <= 0 {
		cfg.MaxIncomingMsgsPer10s = 10
	}
	if cfg.PingInterval <= 0 {
		cfg.PingInterval = 30 * time.Second
	}
	if cfg.ReadTimeout <= 0 {
		cfg.ReadTimeout = 60 * time.Second
	}
	if cfg.WriteTimeout <= 0 {
		cfg.WriteTimeout = 10 * time.Second
	}
	if cfg.SendBufferSize <= 0 {
		cfg.SendBufferSize = 64
	}
	if cfg.ReconnectMinDelay <= 0 {
		cfg.ReconnectMinDelay = time.Second
	}
	if cfg.ReconnectMaxDelay <= 0 {
		cfg.ReconnectMaxDelay = 15 * time.Second
	}

	h := &Hub{
		rooms:          make(map[string]map[*Client]bool),
		roomCancels:    make(map[string]context.CancelFunc),
		pubsub:         pubsub,
		allowedOrigins: originSet,
		cfg:            cfg,
	}

	h.upgrader = websocket.Upgrader{
		ReadBufferSize:  1024,
		WriteBufferSize: 1024,
		CheckOrigin: func(r *http.Request) bool {
			origin := r.Header.Get("Origin")
			if origin == "" {
				return true
			}
			return h.allowedOrigins[origin]
		},
	}

	return h
}

func IsValidPollID(pollID string) bool {
	return validPollIDPattern.MatchString(pollID)
}

func (h *Hub) ClientCount(pollID string) int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.rooms[pollID])
}

func (h *Hub) TotalClients() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return h.totalClients
}

func (h *Hub) RoomCount() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.rooms)
}

func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request, pollID string, initialPayload []byte) {
	if !IsValidPollID(pollID) {
		http.Error(w, `{"error":"invalid poll identifier"}`, http.StatusBadRequest)
		return
	}

	// Pre-check capacity before upgrading connection
	h.mu.RLock()
	roomFull := len(h.rooms[pollID]) >= h.cfg.MaxClientsPerPoll
	hubFull := h.totalClients >= h.cfg.MaxTotalClients
	h.mu.RUnlock()
	if roomFull || hubFull {
		http.Error(w, `{"error":"too many active live viewers"}`, http.StatusTooManyRequests)
		return
	}

	conn, err := h.upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WARN: websocket upgrade failed for poll %s: %v", pollID, err)
		return
	}

	client := &Client{
		hub:    h,
		pollID: pollID,
		conn:   conn,
		send:   make(chan []byte, h.cfg.SendBufferSize),
	}

	if !h.register(client, initialPayload) {
		_ = conn.WriteControl(
			websocket.CloseMessage,
			websocket.FormatCloseMessage(websocket.CloseTryAgainLater, "connection limit reached"),
			time.Now().Add(h.cfg.WriteTimeout),
		)
		_ = conn.Close()
		return
	}

	go client.writePump()
	go client.readPump()
}

func (h *Hub) register(c *Client, initialPayload []byte) bool {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.totalClients >= h.cfg.MaxTotalClients || len(h.rooms[c.pollID]) >= h.cfg.MaxClientsPerPoll {
		return false
	}

	if h.rooms[c.pollID] == nil {
		h.rooms[c.pollID] = make(map[*Client]bool)
		if h.pubsub != nil {
			ctx, cancel := context.WithCancel(context.Background())
			h.roomCancels[c.pollID] = cancel
			go h.listenPubSub(ctx, c.pollID)
		}
	}

	h.rooms[c.pollID][c] = true
	h.totalClients++

	if len(initialPayload) > 0 {
		select {
		case c.send <- initialPayload:
		default:
		}
	}
	return true
}

func (h *Hub) unregister(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	clients, ok := h.rooms[c.pollID]
	if !ok {
		return
	}
	if _, exists := clients[c]; exists {
		delete(clients, c)
		h.totalClients--
		c.closeSend()
	}
	if len(clients) == 0 {
		delete(h.rooms, c.pollID)
		if cancel, ok := h.roomCancels[c.pollID]; ok {
			cancel()
			delete(h.roomCancels, c.pollID)
		}
	}
}

// Broadcast sends a payload only to clients subscribed to the given pollID.
// Slow or stalled clients are evicted without blocking healthy clients.
func (h *Hub) Broadcast(pollID string, data []byte) {
	if len(data) == 0 {
		return
	}

	var slow []*Client

	h.mu.RLock()
	clients := h.rooms[pollID]
	for c := range clients {
		select {
		case c.send <- data:
		default:
			slow = append(slow, c)
		}
	}
	h.mu.RUnlock()

	for _, c := range slow {
		log.Printf("WARN: dropping slow websocket client on poll %s", pollID)
		h.unregister(c)
	}
}

// Close shuts down all active rooms and client channels cleanly.
func (h *Hub) Close() {
	h.mu.Lock()
	defer h.mu.Unlock()

	for pollID, cancel := range h.roomCancels {
		cancel()
		delete(h.roomCancels, pollID)
	}
	for pollID, clients := range h.rooms {
		for c := range clients {
			c.closeSend()
			delete(clients, c)
		}
		delete(h.rooms, pollID)
	}
	h.totalClients = 0
}

func (h *Hub) listenPubSub(ctx context.Context, pollID string) {
	backoff := h.cfg.ReconnectMinDelay

	for {
		if ctx.Err() != nil {
			return
		}

		ch, closeSub, err := h.pubsub.SubscribeChannel(ctx, pollID)
		if err != nil {
			log.Printf("WARN: Pub/Sub subscribe failed for poll %s: %v; retrying in %s", pollID, err, backoff)
		} else {
			backoff = h.cfg.ReconnectMinDelay
			closedUnexpectedly := h.consumePubSubChannel(ctx, pollID, ch)
			if closeSub != nil {
				_ = closeSub()
			}
			if !closedUnexpectedly || ctx.Err() != nil {
				return
			}
			log.Printf("WARN: Pub/Sub channel closed for poll %s; retrying in %s", pollID, backoff)
		}

		timer := time.NewTimer(backoff)
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-timer.C:
		}
		backoff *= 2
		if backoff > h.cfg.ReconnectMaxDelay {
			backoff = h.cfg.ReconnectMaxDelay
		}
	}
}

func (h *Hub) consumePubSubChannel(ctx context.Context, pollID string, ch <-chan []byte) bool {
	for {
		select {
		case <-ctx.Done():
			return false
		case payload, ok := <-ch:
			if !ok {
				return true
			}
			h.Broadcast(pollID, payload)
		}
	}
}

type clientControlMessage struct {
	Type string `json:"type"`
}

func (c *Client) readPump() {
	defer func() {
		c.hub.unregister(c)
		_ = c.conn.Close()
	}()

	c.conn.SetReadLimit(c.hub.cfg.MaxMessageBytes)
	_ = c.conn.SetReadDeadline(time.Now().Add(c.hub.cfg.ReadTimeout))
	c.conn.SetPongHandler(func(string) error {
		return c.conn.SetReadDeadline(time.Now().Add(c.hub.cfg.ReadTimeout))
	})

	windowStart := time.Now()
	msgCount := 0

	for {
		msgType, payload, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		now := time.Now()
		if now.Sub(windowStart) >= 10*time.Second {
			windowStart = now
			msgCount = 0
		}
		msgCount++
		if msgCount > c.hub.cfg.MaxIncomingMsgsPer10s {
			log.Printf("WARN: closing websocket client on poll %s: message rate limit exceeded", c.pollID)
			_ = c.conn.WriteControl(
				websocket.CloseMessage,
				websocket.FormatCloseMessage(websocket.ClosePolicyViolation, "message rate limit exceeded"),
				time.Now().Add(c.hub.cfg.WriteTimeout),
			)
			break
		}

		if msgType != websocket.TextMessage {
			_ = c.conn.WriteControl(
				websocket.CloseMessage,
				websocket.FormatCloseMessage(websocket.CloseUnsupportedData, "binary frames not allowed"),
				time.Now().Add(c.hub.cfg.WriteTimeout),
			)
			break
		}

		var ctrl clientControlMessage
		if err := json.Unmarshal(payload, &ctrl); err != nil || ctrl.Type != "ping" {
			// WebSocket stream is read-only; block clients from injecting votes or arbitrary updates.
			log.Printf("WARN: closing websocket client on poll %s: unauthorized client payload", c.pollID)
			_ = c.conn.WriteControl(
				websocket.CloseMessage,
				websocket.FormatCloseMessage(websocket.ClosePolicyViolation, "read-only stream: unauthorized client message"),
				time.Now().Add(c.hub.cfg.WriteTimeout),
			)
			break
		}

		// Respond to valid client heartbeat ping without holding lock
		c.hub.mu.RLock()
		if clients := c.hub.rooms[c.pollID]; clients != nil && clients[c] {
			select {
			case c.send <- []byte(`{"type":"pong"}`):
			default:
			}
		}
		c.hub.mu.RUnlock()
	}
}

func (c *Client) writePump() {
	ticker := time.NewTicker(c.hub.cfg.PingInterval)
	defer func() {
		ticker.Stop()
		_ = c.conn.Close()
	}()
	for {
		select {
		case message, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(c.hub.cfg.WriteTimeout))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}
		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(c.hub.cfg.WriteTimeout))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
