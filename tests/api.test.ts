import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import WebSocket from 'ws';
import { createApiApp } from '../server/app.js';
import { attachWebSocketHub } from '../server/wsHub.js';

let server: http.Server;
let baseUrl: string;
let wsBaseUrl: string;
let tmpDir: string;

let wss: ReturnType<typeof attachWebSocketHub>;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quorum-test-'));
  const dbPath = path.join(tmpDir, 'test.db.json');
  const { app, store, pubsub, isAllowedOrigin } = createApiApp(dbPath);
  server = http.createServer(app);
  wss = attachWebSocketHub(server, store, pubsub, isAllowedOrigin);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
        wsBaseUrl = `ws://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  wss.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function apiFetch(
  route: string,
  options: RequestInit & { token?: string; participantId?: string } = {}
) {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }
  if (options.participantId) {
    headers.set('X-Participant-Id', options.participantId);
  }
  const res = await fetch(`${baseUrl}${route}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json as Record<string, any>, headers: res.headers };
}

describe('Quorum Live Polling System Integration Tests', () => {
  let aliceToken = '';
  let bobToken = '';
  let pollId = '';
  let pollSlug = '';
  let optionIds: string[] = [];

  it('registers a user, prevents duplicate email, and excludes password_hash', async () => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice Engineer',
        email: 'alice@quorum.test',
        password: 'securePassword123',
      }),
    });
    assert.equal(res.status, 201);
    assert.ok(res.data.token);
    assert.equal(res.data.user.email, 'alice@quorum.test');
    assert.equal(res.data.user.password_hash, undefined);
    aliceToken = res.data.token;

    const dup = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice Clone',
        email: 'ALICE@quorum.test',
        password: 'anotherPassword123',
      }),
    });
    assert.equal(dup.status, 409);
  });

  it('rejects invalid credentials and signs in valid user', async () => {
    const bad = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@quorum.test', password: 'wrongpassword' }),
    });
    assert.equal(bad.status, 401);

    const good = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@quorum.test', password: 'securePassword123' }),
    });
    assert.equal(good.status, 200);
    assert.ok(good.data.token);

    const me = await apiFetch('/api/auth/me', { token: good.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'alice@quorum.test');
  });

  it('enforces auth on protected routes and creates/edits polls with ownership checks', async () => {
    const unauth = await apiFetch('/api/polls', {
      method: 'POST',
      body: JSON.stringify({ question: 'Unauth?', options: ['Yes', 'No'] }),
    });
    assert.equal(unauth.status, 401);

    const created = await apiFetch('/api/polls', {
      method: 'POST',
      token: aliceToken,
      body: JSON.stringify({
        question: 'Which database powers our primary store?',
        options: ['MongoDB', 'PostgreSQL', 'DynamoDB'],
      }),
    });
    assert.equal(created.status, 201);
    pollId = created.data.poll.id;
    pollSlug = created.data.poll.slug;
    optionIds = created.data.poll.options.map((o: { id: string }) => o.id);
    assert.equal(optionIds.length, 3);

    // Register Bob and verify Bob cannot edit or delete Alice's poll
    const bobReg = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bob Viewer',
        email: 'bob@quorum.test',
        password: 'bobPassword123',
      }),
    });
    bobToken = bobReg.data.token;

    const forbiddenEdit = await apiFetch(`/api/polls/${pollId}`, {
      method: 'PUT',
      token: bobToken,
      body: JSON.stringify({ question: 'Hijacked?', options: ['A', 'B'] }),
    });
    assert.equal(forbiddenEdit.status, 403);

    // Alice edits her own poll
    const edited = await apiFetch(`/api/polls/${pollId}`, {
      method: 'PUT',
      token: aliceToken,
      body: JSON.stringify({
        question: 'Which database powers our primary store (Updated)?',
        options: ['MongoDB', 'PostgreSQL', 'Redis'],
      }),
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.poll.options[2].text, 'Redis');
  });

  it('validates public votes, blocks duplicates, handles concurrency, and broadcasts over WebSockets', async () => {
    // Connect 2 concurrent WebSocket viewers
    const ws1 = new WebSocket(`${wsBaseUrl}/api/ws/polls/${pollId}`);
    const ws2 = new WebSocket(`${wsBaseUrl}/api/ws/polls/${pollId}`);

    const ws1Messages: any[] = [];
    const ws2Messages: any[] = [];

    await Promise.all([
      new Promise<void>((resolve) => {
        ws1.on('message', (raw) => {
          ws1Messages.push(JSON.parse(raw.toString()));
          if (ws1Messages.length === 1) resolve();
        });
      }),
      new Promise<void>((resolve) => {
        ws2.on('message', (raw) => {
          ws2Messages.push(JSON.parse(raw.toString()));
          if (ws2Messages.length === 1) resolve();
        });
      }),
    ]);

    // Invalid option ID
    const badOpt = await apiFetch(`/api/public/polls/${pollSlug}/vote`, {
      method: 'POST',
      participantId: 'bad-voter',
      body: JSON.stringify({ option_id: 'non-existent-option' }),
    });
    assert.equal(badOpt.status, 400);

    // Cast 12 concurrent votes from distinct participants
    const concurrentRequests = Array.from({ length: 12 }, (_, idx) =>
      apiFetch(`/api/public/polls/${pollSlug}/vote`, {
        method: 'POST',
        participantId: `participant-${idx}`,
        body: JSON.stringify({ option_id: optionIds[idx % 3] }),
      })
    );
    const responses = await Promise.all(concurrentRequests);
    for (const r of responses) {
      assert.equal(r.status, 201);
    }

    // Duplicate vote from participant-0 must be rejected with 409 Conflict
    const dupVote = await apiFetch(`/api/public/polls/${pollSlug}/vote`, {
      method: 'POST',
      participantId: 'participant-0',
      body: JSON.stringify({ option_id: optionIds[1] }),
    });
    assert.equal(dupVote.status, 409);

    // Wait briefly for WebSocket broadcast settlement
    await new Promise((r) => setTimeout(r, 100));
    const latest1 = ws1Messages[ws1Messages.length - 1];
    const latest2 = ws2Messages[ws2Messages.length - 1];
    assert.equal(latest1.total_votes, 12);
    assert.equal(latest2.total_votes, 12);

    ws1.close();
    ws2.close();
  });

  it('closes voting, rejects votes on closed polls, and deletes the poll', async () => {
    const closed = await apiFetch(`/api/polls/${pollId}/close`, {
      method: 'POST',
      token: aliceToken,
    });
    assert.equal(closed.status, 200);
    assert.equal(closed.data.poll.status, 'closed');

    const voteWhileClosed = await apiFetch(`/api/public/polls/${pollSlug}/vote`, {
      method: 'POST',
      participantId: 'late-voter',
      body: JSON.stringify({ option_id: optionIds[0] }),
    });
    assert.equal(voteWhileClosed.status, 409);

    const deleted = await apiFetch(`/api/polls/${pollId}`, {
      method: 'DELETE',
      token: aliceToken,
    });
    assert.equal(deleted.status, 200);

    const afterDelete = await apiFetch(`/api/public/polls/${pollSlug}`);
    assert.equal(afterDelete.status, 404);
  });

  it('preserves option vote counts by option text when options are removed and recalculates total_votes', async () => {
    const created = await apiFetch('/api/polls', {
      method: 'POST',
      token: aliceToken,
      body: JSON.stringify({
        question: 'Choose a cloud provider',
        options: ['AWS', 'GCP', 'Azure'],
      }),
    });
    assert.equal(created.status, 201);
    const id = created.data.poll.id as string;
    const slug = created.data.poll.slug as string;
    const opts = created.data.poll.options as Array<{ id: string; text: string }>;

    // Cast 2 votes for AWS, 1 vote for GCP
    await apiFetch(`/api/public/polls/${slug}/vote`, {
      method: 'POST',
      participantId: 'cloud-v1',
      body: JSON.stringify({ option_id: opts[0].id }),
    });
    await apiFetch(`/api/public/polls/${slug}/vote`, {
      method: 'POST',
      participantId: 'cloud-v2',
      body: JSON.stringify({ option_id: opts[0].id }),
    });
    await apiFetch(`/api/public/polls/${slug}/vote`, {
      method: 'POST',
      participantId: 'cloud-v3',
      body: JSON.stringify({ option_id: opts[1].id }),
    });

    // Remove "AWS" and replace "Azure" with "Cloudflare"
    const updated = await apiFetch(`/api/polls/${id}`, {
      method: 'PUT',
      token: aliceToken,
      body: JSON.stringify({
        question: 'Choose a cloud provider (updated)',
        options: ['GCP', 'Cloudflare'],
      }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.poll.options[0].text, 'GCP');
    assert.equal(updated.data.poll.options[0].vote_count, 1);
    assert.equal(updated.data.poll.options[1].text, 'Cloudflare');
    assert.equal(updated.data.poll.options[1].vote_count, 0);
    assert.equal(updated.data.poll.total_votes, 1);
  });

  it('enforces cookie CSRF checks, voter cookie consistency, and 72-byte password boundary', async () => {
    // Reject >72 byte password
    const tooLongPw = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Long Pass',
        email: 'longpass@quorum.test',
        password: 'p'.repeat(73),
      }),
    });
    assert.equal(tooLongPw.status, 400);

    // Login sets HttpOnly quorum_auth cookie
    const loginRes = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@quorum.test', password: 'securePassword123' }),
    });
    assert.equal(loginRes.status, 200);
    const authCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
    assert.match(authCookie, /^quorum_auth=/);

    // Cookie-authenticated POST from cross-origin must fail 403
    const evilPost = await apiFetch('/api/polls', {
      method: 'POST',
      headers: {
        Cookie: authCookie,
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ question: 'CSRF Poll?', options: ['A', 'B'] }),
    });
    assert.equal(evilPost.status, 403);

    // Cookie-authenticated POST without Origin/Referer must fail 403
    const noOriginPost = await apiFetch('/api/polls', {
      method: 'POST',
      headers: { Cookie: authCookie },
      body: JSON.stringify({ question: 'No Origin Poll?', options: ['A', 'B'] }),
    });
    assert.equal(noOriginPost.status, 403);

    // Cookie-authenticated POST from matching host Origin succeeds 201
    const hostHeader = new URL(baseUrl).host;
    const validCookiePost = await apiFetch('/api/polls', {
      method: 'POST',
      headers: {
        Cookie: authCookie,
        Origin: `http://${hostHeader}`,
      },
      body: JSON.stringify({ question: 'Cookie Poll?', options: ['Yes', 'No'] }),
    });
    assert.equal(validCookiePost.status, 201);
    const cookiePollSlug = validCookiePost.data.poll.slug as string;
    const cookieOptId = validCookiePost.data.poll.options[0].id as string;

    // Vote once WITHOUT X-Participant-Id; returned quorum_voter_id cookie must block 2nd vote
    const firstVote = await apiFetch(`/api/public/polls/${cookiePollSlug}/vote`, {
      method: 'POST',
      body: JSON.stringify({ option_id: cookieOptId }),
    });
    assert.equal(firstVote.status, 201);
    const voterCookie = (firstVote.headers.get('set-cookie') || '').split(';')[0];
    assert.match(voterCookie, /^quorum_voter_id=fp(%3A|:)/);

    const secondVoteWithCookie = await apiFetch(`/api/public/polls/${cookiePollSlug}/vote`, {
      method: 'POST',
      headers: { Cookie: voterCookie },
      body: JSON.stringify({ option_id: cookieOptId }),
    });
    assert.equal(secondVoteWithCookie.status, 409);

    // Logout clears session cookie
    const logoutRes = await apiFetch('/api/auth/logout', { method: 'POST' });
    assert.equal(logoutRes.status, 200);
  });

  it('isolates WebSocket rooms per poll, supports reopening polls, and serves health checks', async () => {
    const health = await apiFetch('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const redisHealth = await apiFetch('/api/health/redis');
    assert.equal(redisHealth.status, 200);
    assert.equal(redisHealth.data.status, 'up');

    // Create two separate polls owned by Alice
    const pollA = await apiFetch('/api/polls', {
      method: 'POST',
      token: aliceToken,
      body: JSON.stringify({ question: 'Room Isolation A?', options: ['A1', 'A2'] }),
    });
    const pollB = await apiFetch('/api/polls', {
      method: 'POST',
      token: aliceToken,
      body: JSON.stringify({ question: 'Room Isolation B?', options: ['B1', 'B2'] }),
    });
    assert.equal(pollA.status, 201);
    assert.equal(pollB.status, 201);

    const pollAId = pollA.data.poll.id as string;
    const pollASlug = pollA.data.poll.slug as string;
    const pollAOpt = pollA.data.poll.options[0].id as string;
    const pollBId = pollB.data.poll.id as string;
    const pollBSlug = pollB.data.poll.slug as string;
    const pollBOpt = pollB.data.poll.options[0].id as string;

    // Close and reopen Poll A to verify reopen flow restores voting
    const closedA = await apiFetch(`/api/polls/${pollAId}/close`, { method: 'POST', token: aliceToken });
    assert.equal(closedA.status, 200);
    assert.equal(closedA.data.poll.status, 'closed');

    const reopenedA = await apiFetch(`/api/polls/${pollAId}/reopen`, { method: 'POST', token: aliceToken });
    assert.equal(reopenedA.status, 200);
    assert.equal(reopenedA.data.poll.status, 'active');

    // Subscribe to Poll A and Poll B WebSockets concurrently
    const wsA = new WebSocket(`${wsBaseUrl}/api/ws/polls/${pollAId}`);
    const wsB = new WebSocket(`${wsBaseUrl}/api/ws/polls/${pollBId}`);
    const messagesA: any[] = [];
    const messagesB: any[] = [];

    await Promise.all([
      new Promise<void>((resolve) => {
        wsA.on('message', (raw) => {
          messagesA.push(JSON.parse(raw.toString()));
          if (messagesA.length === 1) resolve();
        });
      }),
      new Promise<void>((resolve) => {
        wsB.on('message', (raw) => {
          messagesB.push(JSON.parse(raw.toString()));
          if (messagesB.length === 1) resolve();
        });
      }),
    ]);

    // Vote on Poll B — only wsB should receive an update
    const voteB = await apiFetch(`/api/public/polls/${pollBSlug}/vote`, {
      method: 'POST',
      participantId: 'room-voter-b',
      body: JSON.stringify({ option_id: pollBOpt }),
    });
    assert.equal(voteB.status, 201);

    await new Promise((r) => setTimeout(r, 80));
    assert.equal(messagesA.length, 1);
    assert.equal(messagesA[0].poll_id, pollAId);
    assert.equal(messagesB[messagesB.length - 1].poll_id, pollBId);
    assert.equal(messagesB[messagesB.length - 1].total_votes, 1);

    // Vote on reopened Poll A — wsA receives Poll A update cleanly
    const voteA = await apiFetch(`/api/public/polls/${pollASlug}/vote`, {
      method: 'POST',
      participantId: 'room-voter-a',
      body: JSON.stringify({ option_id: pollAOpt }),
    });
    assert.equal(voteA.status, 201);

    await new Promise((r) => setTimeout(r, 80));
    assert.equal(messagesA[messagesA.length - 1].poll_id, pollAId);
    assert.equal(messagesA[messagesA.length - 1].total_votes, 1);

    wsA.close();
    wsB.close();
  });
});
