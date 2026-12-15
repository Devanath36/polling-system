import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { BarChart3 } from 'lucide-react';
import { ConfirmModal } from '../src/components/ConfirmModal.tsx';
import { LiveResultsPanel } from '../src/components/LiveResultsPanel.tsx';
import { AnimatedDecimal, NumberTicker } from '../src/components/NumberTicker.tsx';
import { PollForm } from '../src/components/PollForm.tsx';
import { StatCard } from '../src/components/StatCard.tsx';
import { AuthProvider } from '../src/context/AuthContext.tsx';
import { LandingPage } from '../src/pages/LandingPage.tsx';
import { LoginPage } from '../src/pages/LoginPage.tsx';
import { NotFoundPage } from '../src/pages/NotFoundPage.tsx';
import { SignupPage } from '../src/pages/SignupPage.tsx';
import {
  api,
  authApi,
  extractErrorMessage,
  getApiToken,
  pollsApi,
  REQUEST_TIMEOUT_MS,
  setApiToken,
  setUnauthorizedHandler,
} from '../src/services/api.ts';
import type { Poll, PollResultsPayload } from '../src/types/polling.ts';
import {
  buildPollWebSocketUrl,
  isPollResultsPayload,
  shouldApplyResultsUpdate,
} from '../src/utils/realtime.ts';
import { validatePollInput, validateSignupInput } from '../src/utils/validation.ts';

const defaultAdapter = api.defaults.adapter;

afterEach(() => {
  api.defaults.adapter = defaultAdapter;
  setApiToken(null);
  setUnauthorizedHandler(null);
});

function mockAdapter(
  handler: (config: InternalAxiosRequestConfig) => { status?: number; data?: unknown }
): AxiosAdapter {
  return async (config) => {
    const result = handler(config);
    const status = result.status ?? 200;
    if (status >= 400) {
      const error = Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        config,
        response: {
          status,
          statusText: 'Error',
          headers: {},
          config,
          data: result.data ?? {},
        },
      });
      throw error;
    }
    return {
      data: result.data ?? {},
      status,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
}

describe('Frontend API Service Layer', () => {
  it('configures default request timeout and attaches JWT Bearer and X-Participant-Id headers', async () => {
    assert.equal(REQUEST_TIMEOUT_MS, 15000);
    assert.equal(api.defaults.timeout, 15000);

    setApiToken('jwt-test-token');
    let seenAuth = '';
    let seenParticipant = '';

    api.defaults.adapter = mockAdapter((config) => {
      seenAuth = String(config.headers.Authorization || '');
      seenParticipant = String(config.headers['X-Participant-Id'] || '');
      return { data: { polls: [] } };
    });

    const list = await pollsApi.list();
    assert.deepEqual(list, []);
    assert.equal(seenAuth, 'Bearer jwt-test-token');
    assert.ok(seenParticipant.length > 0);
  });

  it('supports Go /api/auth/me response without token and stateless 404 logout', async () => {
    setApiToken('existing-go-jwt');
    api.defaults.adapter = mockAdapter((config) => {
      if (config.url === '/auth/me') {
        return {
          data: {
            user: {
              id: '65f000000000000000000001',
              name: 'Alice',
              email: 'alice@example.com',
              created_at: '2026-01-01T00:00:00Z',
            },
          },
        };
      }
      if (config.url === '/auth/logout') {
        return { status: 404, data: { error: '404 page not found' } };
      }
      return { status: 500 };
    });

    const me = await authApi.me();
    assert.equal(me.user.email, 'alice@example.com');
    assert.equal(me.token, undefined);
    assert.equal(getApiToken(), 'existing-go-jwt');

    await authApi.logout();
  });

  it('invokes unauthorized handler and clears token on 401 from protected endpoints', async () => {
    setApiToken('expired-jwt');
    let unauthorizedTriggered = false;
    setUnauthorizedHandler(() => {
      unauthorizedTriggered = true;
    });

    api.defaults.adapter = mockAdapter(() => ({
      status: 401,
      data: { error: 'invalid or expired token' },
    }));

    await assert.rejects(() => pollsApi.list());
    assert.equal(unauthorizedTriggered, true);
    assert.equal(getApiToken(), null);
  });

  it('calls Go poll management and public voting endpoints with expected shapes', async () => {
    const requests: Array<{ method?: string; url?: string; body?: unknown }> = [];
    const samplePoll: Poll = {
      id: '65f000000000000000000099',
      owner_id: '65f000000000000000000001',
      slug: 'best-db-123',
      question: 'Best database?',
      status: 'active',
      total_votes: 1,
      options: [
        { id: 'opt-1', text: 'MongoDB', vote_count: 1 },
        { id: 'opt-2', text: 'Postgres', vote_count: 0 },
      ],
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };

    api.defaults.adapter = mockAdapter((config) => {
      requests.push({
        method: config.method,
        url: config.url,
        body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      });

      if (config.url === '/polls' && config.method === 'post') {
        return { status: 201, data: { poll: samplePoll } };
      }
      if (config.url === `/public/polls/${samplePoll.slug}/vote`) {
        return {
          status: 201,
          data: {
            message: 'vote recorded',
            results: {
              event: 'vote.recorded',
              poll_id: samplePoll.id,
              slug: samplePoll.slug,
              question: samplePoll.question,
              status: 'active',
              total_votes: 1,
              options: [
                { id: 'opt-1', text: 'MongoDB', vote_count: 1, percentage: 100 },
                { id: 'opt-2', text: 'Postgres', vote_count: 0, percentage: 0 },
              ],
              last_updated: '2026-01-01T00:00:05Z',
            },
          },
        };
      }
      return { data: { poll: samplePoll } };
    });

    const created = await pollsApi.create('Best database?', ['MongoDB', 'Postgres']);
    assert.equal(created.id, samplePoll.id);

    const voteRes = await pollsApi.castVote(samplePoll.slug, 'opt-1');
    assert.equal(voteRes.results.total_votes, 1);

    await pollsApi.close(samplePoll.id);
    await pollsApi.reopen(samplePoll.id);

    assert.equal(requests[0].url, '/polls');
    assert.equal(requests[1].url, `/public/polls/${samplePoll.slug}/vote`);
    assert.deepEqual(requests[1].body, { option_id: 'opt-1' });
    assert.equal(requests[2].url, `/polls/${samplePoll.id}/close`);
    assert.equal(requests[3].url, `/polls/${samplePoll.id}/reopen`);
  });

  it('formats timeout and network error messages clearly', () => {
    const timeoutErr = { isAxiosError: true, code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' };
    assert.match(extractErrorMessage(timeoutErr), /timed out/i);

    const networkErr = { isAxiosError: true, message: 'Network Error' };
    assert.match(extractErrorMessage(networkErr), /unable to reach the server/i);
  });

  it('keeps JWT tokens strictly in memory without persisting to localStorage', () => {
    const store = new Map<string, string>();
    const originalWindow = (globalThis as { window?: unknown }).window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      },
    });

    try {
      setApiToken('sensitive-jwt-value');
      assert.equal(getApiToken(), 'sensitive-jwt-value');
      assert.equal(store.size, 0);
      assert.equal(store.get('quorum_auth_token'), undefined);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
      });
    }
  });
});

describe('Real-Time WebSocket Utilities', () => {
  const baseResults: PollResultsPayload = {
    event: 'vote.recorded',
    poll_id: 'poll-1',
    slug: 'poll-slug',
    question: 'Favorite Go router?',
    status: 'active',
    total_votes: 5,
    options: [
      { id: 'a', text: 'Gin', vote_count: 3, percentage: 60 },
      { id: 'b', text: 'Chi', vote_count: 2, percentage: 40 },
    ],
    last_updated: '2026-01-01T00:00:10.000Z',
  };

  it('filters out WebSocket pong control frames and validates PollResultsPayload', () => {
    assert.equal(isPollResultsPayload({ type: 'pong' }), false);
    assert.equal(isPollResultsPayload(null), false);
    assert.equal(isPollResultsPayload(baseResults), true);
  });

  it('prevents stale or lower total_votes snapshots from overwriting newer results', () => {
    const olderVote: PollResultsPayload = {
      ...baseResults,
      total_votes: 4,
      last_updated: '2026-01-01T00:00:08.000Z',
    };
    assert.equal(shouldApplyResultsUpdate(baseResults, olderVote), false);

    const newerVote: PollResultsPayload = {
      ...baseResults,
      total_votes: 6,
      last_updated: '2026-01-01T00:00:12.000Z',
    };
    assert.equal(shouldApplyResultsUpdate(baseResults, newerVote), true);
  });

  it('accepts poll.closed, poll.reopened, and poll.updated lifecycle events', () => {
    const closedEvent: PollResultsPayload = {
      ...baseResults,
      event: 'poll.closed',
      status: 'closed',
      last_updated: '2026-01-01T00:00:11.000Z',
    };
    assert.equal(shouldApplyResultsUpdate(baseResults, closedEvent), true);

    const updatedEvent: PollResultsPayload = {
      ...closedEvent,
      event: 'poll.updated',
      question: 'Updated question?',
      last_updated: '2026-01-01T00:00:12.000Z',
    };
    assert.equal(shouldApplyResultsUpdate(closedEvent, updatedEvent), true);

    const mismatchedPoll: PollResultsPayload = {
      ...updatedEvent,
      poll_id: 'other-poll',
    };
    assert.equal(shouldApplyResultsUpdate(updatedEvent, mismatchedPoll), false);

    const staleLifecycle: PollResultsPayload = {
      ...updatedEvent,
      event: 'poll.reopened',
      status: 'active',
      last_updated: '2026-01-01T00:00:09.000Z',
    };
    assert.equal(shouldApplyResultsUpdate(updatedEvent, staleLifecycle), false);
  });

  it('builds Go-compatible /api/ws/polls/:id URLs for proxy and explicit backend origins', () => {
    assert.equal(
      buildPollWebSocketUrl('65f123', {
        apiBaseUrl: '/api',
        location: { protocol: 'https:', host: 'quorum.example.com' },
      }),
      'wss://quorum.example.com/api/ws/polls/65f123'
    );
    assert.equal(
      buildPollWebSocketUrl('65f123', {
        apiBaseUrl: 'http://localhost:8080/api',
      }),
      'ws://localhost:8080/api/ws/polls/65f123'
    );
    assert.equal(
      buildPollWebSocketUrl('65f123', {
        wsBaseUrl: 'wss://api.quorum.dev',
      }),
      'wss://api.quorum.dev/api/ws/polls/65f123'
    );
  });
});

describe('Form Validation Utilities', () => {
  it('validates poll question length and unique answer options', () => {
    assert.equal(validatePollInput('Hi', ['A', 'B']).valid, false);
    assert.equal(validatePollInput('Valid question?', ['Only one']).valid, false);
    assert.equal(validatePollInput('Valid question?', ['Go', 'go']).valid, false);

    const ok = validatePollInput('  Preferred stack?  ', ['  Go ', ' React ', '']);
    assert.equal(ok.valid, true);
    assert.equal(ok.question, 'Preferred stack?');
    assert.deepEqual(ok.options, ['Go', 'React']);
  });

  it('validates signup name, email, and 8-72 character password boundaries', () => {
    assert.ok(validateSignupInput('A', 'a@b.com', 'password123'));
    assert.ok(validateSignupInput('Alex', 'not-an-email', 'password123'));
    assert.ok(validateSignupInput('Alex', 'alex@example.com', 'short'));
    assert.ok(validateSignupInput('Alex', 'alex@example.com', 'x'.repeat(73)));
    assert.equal(validateSignupInput('Alex Rivera', 'alex@example.com', 'password123'), null);
  });
});

describe('Frontend Component Rendering', () => {
  it('renders LiveResultsPanel with vote counts, percentages, voter highlight, and connection status', () => {
    const html = renderToStaticMarkup(
      React.createElement(LiveResultsPanel, {
        results: {
          event: 'vote.recorded',
          poll_id: 'p1',
          slug: 'slug-1',
          question: 'Which cache layer?',
          status: 'active',
          total_votes: 10,
          options: [
            { id: 'o1', text: 'Redis', vote_count: 7, percentage: 70 },
            { id: 'o2', text: 'Memcached', vote_count: 3, percentage: 30 },
          ],
          last_updated: '2026-01-01T00:00:00Z',
        },
        wsStatus: 'connected',
        highlightOptionId: 'o1',
      })
    );

    assert.match(html, /Which cache layer\?/);
    assert.match(html, /70\.0%/);
    assert.match(html, /30\.0%/);
    assert.match(html, /Your vote/);
    assert.match(html, /Live updates connected/);
    assert.match(html, /role="progressbar"/);
  });

  it('renders LiveResultsPanel closed and zero-vote states', () => {
    const html = renderToStaticMarkup(
      React.createElement(LiveResultsPanel, {
        results: {
          event: 'poll.closed',
          poll_id: 'p2',
          slug: 'slug-2',
          question: 'Closed poll question?',
          status: 'closed',
          total_votes: 0,
          options: [
            { id: 'o1', text: 'Yes', vote_count: 0, percentage: 0 },
            { id: 'o2', text: 'No', vote_count: 0, percentage: 0 },
          ],
          last_updated: '2026-01-01T00:00:00Z',
        },
        wsStatus: 'reconnecting',
      })
    );

    assert.match(html, /Voting Closed/);
    assert.match(html, /Reconnecting stream/);
    assert.match(html, /Waiting for the first participant vote/);
  });

  it('renders PollForm with status toggle and error alert', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(PollForm, {
          initialQuestion: 'Edit question?',
          initialOptions: ['Option A', 'Option B'],
          initialStatus: 'active',
          showStatusToggle: true,
          submitLabel: 'Save Changes',
          submitting: false,
          error: 'Simulated backend validation error',
          onSubmit: async () => {},
          onCancel: () => {},
        })
      )
    );

    assert.match(html, /Edit question\?/);
    assert.match(html, /Simulated backend validation error/);
    assert.match(html, /Voting Status/);
    assert.match(html, /Save Changes/);
  });

  it('renders ConfirmModal only when open', () => {
    const closedHtml = renderToStaticMarkup(
      React.createElement(ConfirmModal, {
        open: false,
        title: 'Delete poll?',
        description: 'Permanent action.',
        onConfirm: () => {},
        onCancel: () => {},
      })
    );
    assert.equal(closedHtml, '');

    const openHtml = renderToStaticMarkup(
      React.createElement(ConfirmModal, {
        open: true,
        title: 'Delete poll?',
        description: 'Permanent action.',
        onConfirm: () => {},
        onCancel: () => {},
      })
    );
    assert.match(openHtml, /role="dialog"/);
    assert.match(openHtml, /Delete poll\?/);
  });

  it('renders LoginPage, SignupPage, and NotFoundPage cleanly inside AuthProvider and Router', () => {
    const loginHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(LoginPage))
      )
    );
    assert.match(loginHtml, /Sign in to Quorum/);
    assert.match(loginHtml, /type="email"/);
    assert.match(loginHtml, /type="password"/);

    const signupHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(SignupPage))
      )
    );
    assert.match(signupHtml, /Create your account/);
    assert.match(signupHtml, /maxLength="72"/);

    const notFoundHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(NotFoundPage))
      )
    );
    assert.match(notFoundHtml, /Page not found/);
  });

  it('renders redesigned LandingPage sections, navigation, and StatCard states', () => {
    const landingHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(LandingPage))
      )
    );
    assert.match(landingHtml, /Every Vote Matters\. Every Result Happens Live\./);
    assert.match(landingHtml, /Create Your First Poll/);
    assert.match(landingHtml, /Explore How It Works/);
    assert.match(landingHtml, /Instant Poll Creation/);
    assert.match(landingHtml, /Ready to Make Every Voice Count\?/);
    assert.match(landingHtml, /Get Started with Quorum/);

    const statHtml = renderToStaticMarkup(
      React.createElement(StatCard, {
        label: 'Total Votes',
        value: 1420,
        sublabel: '24 avg votes per poll',
        icon: BarChart3,
        tone: 'accent',
      })
    );
    assert.match(statHtml, /Total Votes/);
    assert.match(statHtml, /1,420/);

    const loadingStatHtml = renderToStaticMarkup(
      React.createElement(StatCard, {
        label: 'Active Polls',
        value: 0,
        icon: BarChart3,
        loading: true,
      })
    );
    assert.match(loadingStatHtml, /animate-pulse/);

    const tickerHtml = renderToStaticMarkup(
      React.createElement(NumberTicker, { value: 12045 })
    );
    assert.match(tickerHtml, /12,045/);
    assert.match(tickerHtml, /tabular-nums/);

    const pctHtml = renderToStaticMarkup(
      React.createElement(AnimatedDecimal, { value: 66.66, decimals: 1, suffix: '%' })
    );
    assert.match(pctHtml, /66\.7%/);
  });
});
