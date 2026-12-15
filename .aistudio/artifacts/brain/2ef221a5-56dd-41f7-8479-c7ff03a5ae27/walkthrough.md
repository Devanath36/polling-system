# Security Summary

**Reviewed Files**: 52
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Session Token Storage | `src/services/api.ts` | 51-63 | Auth JWT was written to browser `localStorage`, making it readable by injected scripts. | High | Fixed | Kept JWT strictly in JS memory (`inMemoryToken`) and relied on `HttpOnly` cookies via `/api/auth/me` for page-reload session restoration across both Node and Go backends. |
| Cookie CSRF Protection | `backend/middleware/auth.go` & `server/auth.ts` | 36-50 / 108-140 | Cookie-authenticated mutations lacked `Origin`/`Referer` verification in Go and permitted missing/null origins in Node. | High | Fixed | Added `AuthRequiredWithOrigins` in Go and strict `Origin`/`Referer` host verification in both Go and Node for cookie-authenticated `POST`/`PUT`/`PATCH`/`DELETE` requests. |
| Duplicate-Vote Cookie Bypass | `backend/internal/votes/handler.go` & `server/app.ts` | 81-100 / 51-76 | First uncookied vote stored an IP/UA fingerprint (`fp:...`) in DB while setting a random UUID in `quorum_voter_id`, letting the second vote pass with a different ID. | Medium | Fixed | Stored the exact derived `fp:...` identifier in the `HttpOnly` `quorum_voter_id` cookie with dynamic `Secure`/`SameSite=None` support over HTTPS. |
| Proxy IP Spoofing & Rate-Limiter Memory | `backend/main.go`, `backend/middleware/ratelimit.go`, `server/ratelimit.ts` | 83 / 24-60 / 8-35 | Gin trusted all proxies by default, and rate-limiter IP maps grew without eviction. | Medium | Fixed | Configured `TRUSTED_PROXIES` on Gin and added TTL pruning plus max-entry bounds to both Go and Node rate limiters. |
| Password Bcrypt Boundary | `backend/internal/auth/service.go` & `server/app.ts` | 64 / 165 | Passwords up to 128 bytes were accepted by validation even though Go `bcrypt` errors past 72 bytes. | Low | Fixed | Aligned password boundary validation to 8–72 bytes/characters across Go, Node, and frontend validation. |
| Poll Update Vote Integrity | `backend/internal/polls/service.go`, `backend/internal/polls/repository.go`, `server/store.ts` | 310-346 / 77 / 144-174 | Poll updates matched options strictly by array index and omitted `total_votes` updates in MongoDB, misattributing option votes and leaving stale totals when options were removed. | High | Fixed | Matched retained options by normalized text first before positional fallback and recalculated `total_votes` from retained options in MongoDB and Node. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Credentials | `.env.example`, `backend/config/config.go`, `server/auth.ts` | Database URIs, Redis passwords, and JWT secrets are read exclusively from environment variables (with ephemeral in-memory dev JWT fallback) and never exposed in frontend code. |
| Output Rendering | `src/pages/*.tsx`, `src/components/*.tsx` | All user-authored poll questions, option text, and user names render via React JSX text bindings with zero `dangerouslySetInnerHTML` or `innerHTML` sinks. |
| WebSocket Isolation | `backend/internal/realtime/hub.go`, `server/wsHub.ts` | WebSocket upgrades check Origin allowlists, isolate broadcasts per poll room, enforce per-client buffer limits, and reject unauthorized client messages. |
| Database Constraints | `backend/internal/database/mongo.go`, `server/store.ts` | Unique MongoDB indexes on `users.email`, `polls.slug`, and `(votes.poll_id, votes.participant_id)` enforce uniqueness atomically at the persistence layer. |

## PoC Verification

### 1. Eliminating `localStorage` JWT Persistence & Cross-Origin Cookie Mutations

#### Summary
| Field | Value |
|---|---|
| Issue Type | Browser Token Exposure & Cookie CSRF |
| Impact | High |
| Affected File | `src/services/api.ts:51-63`, `backend/middleware/auth.go:36-50`, `server/auth.ts:108-140` |
| Test Scenario | Sign in and inspect `window.localStorage` (`quorum_auth_token`), then replay a `POST /api/polls` request with `Cookie: quorum_auth=...` and `Origin: https://evil.example.com` (or omitted `Origin`). |

#### How It Was Fixed
Removed `localStorage` storage of auth tokens in `src/services/api.ts`, added `HttpOnly` cookie issuance/clearing to Go `auth.Handler`, and enforced strict `Origin`/`Referer` host verification on cookie-authenticated mutations in both Go and Node middlewares.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `setApiToken(token)` runs in `src/services/api.ts:55` | Writes only to module-scoped `inMemoryToken`; `localStorage` stays empty. |
| 2 | Cross-origin `POST /api/polls` with `quorum_auth` cookie arrives at `AuthRequiredWithOrigins` (`backend/middleware/auth.go:36`) or `requireAuth` (`server/auth.ts:108`) | `usedCookie` is `true` and method is `POST`, triggering `isValidCookieOrigin`. |
| 3 | `Origin: https://evil.example.com` fails host & allowlist check (`backend/middleware/auth.go:73` / `server/auth.ts:119`) | **Blocked with HTTP 403** before reaching route handlers. |

#### Conclusion
**Fix Verified** — Auth tokens remain inaccessible via `localStorage`, and cross-origin cookie-authenticated mutations are rejected with HTTP 403.

### 2. Blocking the Uncookied Two-Vote Bypass

#### Summary
| Field | Value |
|---|---|
| Issue Type | Duplicate Vote Bypass |
| Impact | Medium |
| Affected File | `backend/internal/votes/handler.go:77-99`, `server/app.ts:51-77` |
| Test Scenario | Submit `POST /api/public/polls/:slug/vote` without `X-Participant-Id` or cookies, capture the returned `Set-Cookie: quorum_voter_id=...`, and immediately submit a second vote using that cookie. |

#### How It Was Fixed
Both handlers now compute `fp:<sha256(ip|ua)>` once and persist that exact `fp:...` value into the `quorum_voter_id` `HttpOnly` cookie.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | First vote enters `resolveParticipantID` without cookie or `X-Participant-Id` | Computes `fp:<hash>`, sets `quorum_voter_id=fp:<hash>`, returns `fp:<hash>`. |
| 2 | Second vote arrives with `Cookie: quorum_voter_id=fp:<hash>` | Reads `quorum_voter_id` (`fp:<hash>`) matching the first vote's stored `participant_id`. |
| 3 | Persistence layer checks `(poll_id, participant_id)` uniqueness | **Rejected with HTTP 409 Conflict**. |

#### Conclusion
**Fix Verified** — Verified by automated integration test in `tests/api.test.ts` (`voterCookie` matches `^quorum_voter_id=fp(%3A|:)` and second vote returns `409`).
