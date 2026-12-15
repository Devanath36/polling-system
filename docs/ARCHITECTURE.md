# Quorum — Live Polling System Architecture

## 1. End-to-End Vote Data Flow

1. **Public Participant Vote**: A participant opens `/vote/:slug` (no login required), selects an option, and submits `POST /api/public/polls/:slug/vote`.
2. **Validation & Duplicate Prevention**:
   - Server checks that the poll exists, is in `active` status, and that `option_id` belongs to the poll.
   - Server resolves `participant_id` from an `HttpOnly` cookie (`quorum_voter_id`), header (`X-Participant-Id`), or deterministic IP/User-Agent fingerprint hash.
   - MongoDB's unique compound index `(poll_id, participant_id)` (and serialized store queue in Node runtime) atomically rejects duplicate ballots with `409 Conflict`.
3. **Persistent Write + Live Counter Sync**:
   - Persistent vote document and poll counters are updated atomically.
   - Live counters (`poll:<id>:counts` hash & `poll:<id>:total` key in Redis) increment safely. If Redis is cold or restarted, `ReconcilePoll` seeds counters directly from MongoDB's persistent source of truth.
4. **Pub/Sub Fan-Out & WebSocket Broadcast**:
   - The backend publishes the updated `PollResultsPayload` JSON to channel `poll:updates:<poll_id>`.
   - Active WebSocket rooms subscribed to that poll immediately push the update frame to every connected browser client on `/api/ws/polls/:id` or `/api/ws/polls/slug/:slug`.

## 2. Security Boundaries

- Passwords are hashed using `bcrypt` (cost 10) and `password_hash` is excluded from all API JSON responses.
- JWT (`HS256`) tokens are verified on every `/api/auth/me` and `/api/polls/*` endpoint, with strict `owner_id` authorization checks on read/update/close/delete.
- Browser clients hold JWTs strictly in React memory (`Authorization: Bearer`) paired with `HttpOnly; SameSite` session cookies—never in `localStorage`.
- WebSocket upgrades validate the `Origin` header against configured allowlists.
- Token-bucket rate limiting guards `/api/auth/*` and `/api/public/polls/:slug/vote`.
