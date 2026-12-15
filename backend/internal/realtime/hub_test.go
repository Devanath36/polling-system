package realtime

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

type mockPubSub struct {
	mu          sync.Mutex
	subs        map[string][]*mockSubscription
	failNext    atomic.Int32
	subAttempts atomic.Int32
}

type mockSubscription struct {
	ch      chan []byte
	closeFn func() error
}

func newMockPubSub() *mockPubSub {
	return &mockPubSub{
		subs: make(map[string][]*mockSubscription),
	}
}

func (m *mockPubSub) SubscribeChannel(ctx context.Context, pollID string) (<-chan []byte, func() error, error) {
	m.subAttempts.Add(1)
	if m.failNext.Load() > 0 {
		m.failNext.Add(-1)
		return nil, nil, errors.New("simulated redis subscribe failure")
	}

	ch := make(chan []byte, 64)
	var once sync.Once
	closeFn := func() error {
		once.Do(func() {
			m.mu.Lock()
			list := m.subs[pollID]
			for i, candidate := range list {
				if candidate.ch == ch {
					m.subs[pollID] = append(list[:i], list[i+1:]...)
					break
				}
			}
			m.mu.Unlock()
			close(ch)
		})
		return nil
	}
	sub := &mockSubscription{ch: ch, closeFn: closeFn}
	m.mu.Lock()
	m.subs[pollID] = append(m.subs[pollID], sub)
	m.mu.Unlock()

	go func() {
		<-ctx.Done()
		_ = closeFn()
	}()

	return ch, closeFn, nil
}

func (m *mockPubSub) Publish(pollID string, payload []byte) {
	m.mu.Lock()
	targets := make([]*mockSubscription, len(m.subs[pollID]))
	copy(targets, m.subs[pollID])
	m.mu.Unlock()

	for _, sub := range targets {
		func() {
			defer func() { _ = recover() }()
			select {
			case sub.ch <- payload:
			default:
			}
		}()
	}
}

func (m *mockPubSub) DropActiveChannels(pollID string) {
	m.mu.Lock()
	targets := m.subs[pollID]
	delete(m.subs, pollID)
	m.mu.Unlock()

	for _, sub := range targets {
		_ = sub.closeFn()
	}
}

func testHubConfig() HubConfig {
	return HubConfig{
		MaxClientsPerPoll:     50,
		MaxTotalClients:       100,
		MaxMessageBytes:       512,
		MaxIncomingMsgsPer10s: 5,
		PingInterval:          5 * time.Second,
		ReadTimeout:           10 * time.Second,
		WriteTimeout:          2 * time.Second,
		SendBufferSize:        16,
		ReconnectMinDelay:     15 * time.Millisecond,
		ReconnectMaxDelay:     60 * time.Millisecond,
	}
}

func dialWS(t *testing.T, tsURL, pollID string, origin string) (*websocket.Conn, *http.Response, error) {
	t.Helper()
	wsURL := "ws" + strings.TrimPrefix(tsURL, "http") + "/ws/" + pollID
	header := http.Header{}
	if origin != "" {
		header.Set("Origin", origin)
	}
	return websocket.DefaultDialer.Dial(wsURL, header)
}

func waitUntil(t *testing.T, timeout time.Duration, cond func() bool, msg string) {
	t.Helper()
	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if cond() {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatalf("timed out: %s", msg)
}

func TestHub_RegistrationAndRemoval(t *testing.T) {
	ps := newMockPubSub()
	hub := NewHubWithConfig(ps, []string{"http://localhost:3000"}, testHubConfig())
	defer hub.Close()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, []byte(`{"event":"poll.snapshot","total_votes":0}`))
	}))
	defer srv.Close()

	conn, resp, err := dialWS(t, srv.URL, "poll_123", "http://localhost:3000")
	if err != nil {
		t.Fatalf("expected dial success, got %v", err)
	}
	_ = resp.Body.Close()

	_, msg, err := conn.ReadMessage()
	if err != nil || !strings.Contains(string(msg), `"poll.snapshot"`) {
		t.Fatalf("expected initial snapshot, got msg=%q err=%v", string(msg), err)
	}

	if hub.ClientCount("poll_123") != 1 || hub.TotalClients() != 1 || hub.RoomCount() != 1 {
		t.Fatalf("unexpected hub counts: room=%d total=%d rooms=%d", hub.ClientCount("poll_123"), hub.TotalClients(), hub.RoomCount())
	}

	_ = conn.Close()
	waitUntil(t, time.Second, func() bool {
		return hub.TotalClients() == 0 && hub.RoomCount() == 0
	}, "room cleanup after client disconnect")
}

func TestHub_RoomIsolationAndBroadcast(t *testing.T) {
	ps := newMockPubSub()
	hub := NewHubWithConfig(ps, []string{"http://localhost:3000"}, testHubConfig())
	defer hub.Close()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, nil)
	}))
	defer srv.Close()

	connA, _, err := dialWS(t, srv.URL, "pollA", "")
	if err != nil {
		t.Fatalf("dial pollA failed: %v", err)
	}
	defer connA.Close()

	connB, _, err := dialWS(t, srv.URL, "pollB", "")
	if err != nil {
		t.Fatalf("dial pollB failed: %v", err)
	}
	defer connB.Close()

	waitUntil(t, time.Second, func() bool {
		ps.mu.Lock()
		defer ps.mu.Unlock()
		return len(ps.subs["pollA"]) == 1 && len(ps.subs["pollB"]) == 1
	}, "both poll rooms subscribed")

	ps.Publish("pollA", []byte(`{"poll_id":"pollA","total_votes":5}`))

	_ = connA.SetReadDeadline(time.Now().Add(time.Second))
	_, msgA, err := connA.ReadMessage()
	if err != nil || !strings.Contains(string(msgA), `"pollA"`) {
		t.Fatalf("expected pollA update, got %q err=%v", string(msgA), err)
	}

	_ = connB.SetReadDeadline(time.Now().Add(80 * time.Millisecond))
	if _, msgB, err := connB.ReadMessage(); err == nil {
		t.Fatalf("pollB client should not receive pollA message, got %q", string(msgB))
	}
}

func TestHub_PubSubReconnectAfterFailureAndDrop(t *testing.T) {
	ps := newMockPubSub()
	ps.failNext.Store(1)

	hub := NewHubWithConfig(ps, nil, testHubConfig())
	defer hub.Close()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, nil)
	}))
	defer srv.Close()

	conn, _, err := dialWS(t, srv.URL, "pollRetry", "")
	if err != nil {
		t.Fatalf("dial failed: %v", err)
	}
	defer conn.Close()

	waitUntil(t, time.Second, func() bool {
		ps.mu.Lock()
		defer ps.mu.Unlock()
		return len(ps.subs["pollRetry"]) == 1
	}, "initial subscription after retry")

	// Simulate unexpected Redis channel drop
	ps.DropActiveChannels("pollRetry")

	waitUntil(t, time.Second, func() bool {
		ps.mu.Lock()
		defer ps.mu.Unlock()
		return len(ps.subs["pollRetry"]) == 1 && ps.subAttempts.Load() >= 3
	}, "resubscription after unexpected channel closure")

	ps.Publish("pollRetry", []byte(`{"poll_id":"pollRetry","total_votes":9}`))
	_ = conn.SetReadDeadline(time.Now().Add(time.Second))
	_, msg, err := conn.ReadMessage()
	if err != nil || !strings.Contains(string(msg), `"total_votes":9`) {
		t.Fatalf("expected update after resubscribe, got %q err=%v", string(msg), err)
	}
}

func TestHub_SecurityValidationAndLimits(t *testing.T) {
	ps := newMockPubSub()
	cfg := testHubConfig()
	cfg.MaxClientsPerPoll = 2
	hub := NewHubWithConfig(ps, []string{"http://localhost:3000"}, cfg)
	defer hub.Close()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, nil)
	}))
	defer srv.Close()

	// 1. Invalid poll ID rejected with 400
	_, badIDResp, err := dialWS(t, srv.URL, "invalid$poll!id", "http://localhost:3000")
	if err == nil || badIDResp == nil || badIDResp.StatusCode != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid poll ID, got err=%v resp=%v", err, badIDResp)
	}

	// 2. Disallowed Origin rejected with 403
	_, badOriginResp, err := dialWS(t, srv.URL, "pollSec", "https://evil.example.com")
	if err == nil || badOriginResp == nil || badOriginResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 for bad origin, got err=%v resp=%v", err, badOriginResp)
	}

	// 3. Valid client + observer client
	c1, _, err := dialWS(t, srv.URL, "pollSec", "http://localhost:3000")
	if err != nil {
		t.Fatalf("c1 dial failed: %v", err)
	}
	defer c1.Close()

	c2, _, err := dialWS(t, srv.URL, "pollSec", "http://localhost:3000")
	if err != nil {
		t.Fatalf("c2 dial failed: %v", err)
	}
	defer c2.Close()

	// 4. Third client hits MaxClientsPerPoll (429)
	_, limitResp, err := dialWS(t, srv.URL, "pollSec", "http://localhost:3000")
	if err == nil || limitResp == nil || limitResp.StatusCode != http.StatusTooManyRequests {
		t.Fatalf("expected 429 when poll room full, got err=%v resp=%v", err, limitResp)
	}

	// 5. Valid ping heartbeat receives pong
	if err := c1.WriteMessage(websocket.TextMessage, []byte(`{"type":"ping"}`)); err != nil {
		t.Fatalf("write ping failed: %v", err)
	}
	_ = c1.SetReadDeadline(time.Now().Add(time.Second))
	_, pongMsg, err := c1.ReadMessage()
	if err != nil || !strings.Contains(string(pongMsg), `"pong"`) {
		t.Fatalf("expected pong reply, got %q err=%v", string(pongMsg), err)
	}

	// 6. Unauthorized vote injection over WS closes c1 and is NEVER broadcast to c2
	if err := c1.WriteMessage(websocket.TextMessage, []byte(`{"type":"vote","option_id":"opt1"}`)); err != nil {
		t.Fatalf("write unauthorized msg failed: %v", err)
	}
	_ = c1.SetReadDeadline(time.Now().Add(time.Second))
	if _, _, err := c1.ReadMessage(); err == nil {
		t.Fatalf("expected c1 connection to be closed after unauthorized payload")
	}

	_ = c2.SetReadDeadline(time.Now().Add(80 * time.Millisecond))
	if _, leaked, err := c2.ReadMessage(); err == nil {
		t.Fatalf("unauthorized client payload leaked to c2: %q", string(leaked))
	}
}

func TestHub_SlowClientEvictedWithoutBlockingOthers(t *testing.T) {
	ps := newMockPubSub()
	cfg := testHubConfig()
	cfg.SendBufferSize = 1
	hub := NewHubWithConfig(ps, nil, cfg)
	defer hub.Close()

	slow := &Client{hub: hub, pollID: "pollFast", send: make(chan []byte, 1)}
	fast := &Client{hub: hub, pollID: "pollFast", send: make(chan []byte, 16)}

	hub.register(slow, nil)
	hub.register(fast, nil)

	// Fill slow client's buffer and never drain it
	slow.send <- []byte("prefill")

	// Broadcast 3 updates: slow must be evicted; fast must receive all 3 immediately
	hub.Broadcast("pollFast", []byte("update-1"))
	hub.Broadcast("pollFast", []byte("update-2"))
	hub.Broadcast("pollFast", []byte("update-3"))

	if hub.ClientCount("pollFast") != 1 {
		t.Fatalf("expected slow client evicted leaving 1 client, got %d", hub.ClientCount("pollFast"))
	}
	if len(fast.send) != 3 {
		t.Fatalf("expected fast client to have 3 buffered messages, got %d", len(fast.send))
	}
}

func TestHub_ConcurrentConnectionsAndBroadcasts(t *testing.T) {
	ps := newMockPubSub()
	hub := NewHubWithConfig(ps, nil, testHubConfig())
	defer hub.Close()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, []byte(`{"event":"poll.snapshot"}`))
	}))
	defer srv.Close()

	const clientCount = 20
	var wg sync.WaitGroup

	for i := 0; i < clientCount; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			conn, _, err := dialWS(t, srv.URL, "pollRace", "")
			if err != nil {
				t.Errorf("client %d dial failed: %v", idx, err)
				return
			}
			_ = conn.SetReadDeadline(time.Now().Add(time.Second))
			_, _, _ = conn.ReadMessage()
			_ = conn.WriteMessage(websocket.TextMessage, []byte(`{"type":"ping"}`))
			time.Sleep(30 * time.Millisecond)
			_ = conn.Close()
		}(i)
	}

	// Concurrent broadcasts while clients connect and disconnect
	wg.Add(1)
	go func() {
		defer wg.Done()
		for j := 0; j < 25; j++ {
			hub.Broadcast("pollRace", []byte(`{"event":"vote.recorded"}`))
			time.Sleep(2 * time.Millisecond)
		}
	}()

	wg.Wait()
	waitUntil(t, 2*time.Second, func() bool {
		return hub.TotalClients() == 0 && hub.RoomCount() == 0
	}, "all concurrent clients cleaned up")
}

func TestHub_ShutdownClosesActiveClientsAndRooms(t *testing.T) {
	ps := newMockPubSub()
	hub := NewHubWithConfig(ps, nil, testHubConfig())

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pollID := strings.TrimPrefix(r.URL.Path, "/ws/")
		hub.ServeWS(w, r, pollID, nil)
	}))
	defer srv.Close()

	c1, _, err := dialWS(t, srv.URL, "pollClose1", "")
	if err != nil {
		t.Fatalf("c1 dial failed: %v", err)
	}
	defer c1.Close()

	c2, _, err := dialWS(t, srv.URL, "pollClose2", "")
	if err != nil {
		t.Fatalf("c2 dial failed: %v", err)
	}
	defer c2.Close()

	waitUntil(t, time.Second, func() bool {
		return hub.TotalClients() == 2 && hub.RoomCount() == 2
	}, "two active rooms registered before shutdown")

	hub.Close()

	if hub.TotalClients() != 0 || hub.RoomCount() != 0 {
		t.Fatalf("expected 0 clients and 0 rooms after Hub.Close, got clients=%d rooms=%d", hub.TotalClients(), hub.RoomCount())
	}

	_ = c1.SetReadDeadline(time.Now().Add(time.Second))
	if _, _, err := c1.ReadMessage(); err == nil {
		t.Fatalf("expected c1 connection closed after Hub.Close")
	}
	_ = c2.SetReadDeadline(time.Now().Add(time.Second))
	if _, _, err := c2.ReadMessage(); err == nil {
		t.Fatalf("expected c2 connection closed after Hub.Close")
	}
}
