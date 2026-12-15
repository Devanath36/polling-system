# Quorum — Live Polling System

A full-stack, real-time audience polling platform built for the **Full-Stack Developer Internship V3** assignment. Authenticated creators can build and manage polls, share public voting links, enforce one-vote-per-participant policies, and stream live results to connected viewers without page refreshes.

## Features

- **Authentication & Security**: User registration, login, bcrypt password hashing, JWT (`HS256`) verification, protected routes, ownership enforcement, CORS allowlists, and token-bucket rate limiting.
- **Poll Lifecycle Management**: Create polls (2–10 unique options), edit questions/options, close or reopen voting, delete polls, and copy unique shareable `/vote/:slug` links.
- **Public Voting**: Frictionless guest voting without requiring accounts, paired with server-side duplicate-vote prevention.
- **Real-Time Engine**: Live vote counters and Pub/Sub broadcasting pushing updates over WebSockets (`/api/ws/polls/:id`) with automatic reconnection and MongoDB-to-Redis counter reconciliation.
- **Dashboard & Live Results**: KPI metrics (`tabular-nums`), search and status filtering, and animated real-time result bars.

## Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, Lucide Icons
- **Production Go Backend (`/backend`)**: Go 1.22, Gin Framework, MongoDB Go Driver, `go-redis/v9`, Gorilla WebSocket, `golang-jwt/jwt/v5`, `bcrypt`
- **Live Sandbox Runtime (`/server` + `server.ts`)**: Express, `ws` WebSocket Server, `bcryptjs`, `jsonwebtoken`, serialized atomic persistence, and Redis-compatible Pub/Sub engine
- **Infrastructure**: Docker, multi-stage Dockerfiles, Nginx reverse proxy, Docker Compose (MongoDB 7 + Redis 7 + Go + React)

## Folder Structure

```text
.
├── src/                        # React + Vite frontend
│   ├── components/             # Reusable UI (LiveResultsPanel, PollForm, ConfirmModal, ProtectedRoute)
│   ├── context/                # AuthContext (in-memory JWT + HttpOnly cookie session hydration)
│   ├── hooks/                  # useLivePollResults (WebSocket + exponential backoff reconnect)
│   ├── layouts/                # MarketingLayout & DashboardLayout
│   ├── pages/                  # Landing, Signup, Login, Dashboard, Create, Edit, Detail, Vote, Results, 404
│   ├── services/               # Axios API client (in-memory Bearer + timeout & 401 handling)
│   ├── types/                  # TypeScript models
│   └── utils/                  # Realtime payload guards, WS URL builder, and form validation
├── backend/                    # Complete Go (Gin) + MongoDB + Redis backend
│   ├── config/                 # Environment configuration loader (including TRUSTED_PROXIES)
│   ├── internal/
│   │   ├── auth/               # bcrypt (72-byte cap) + HS256 JWT + HttpOnly cookie handlers & tests
│   │   ├── database/           # MongoDB client & unique index initialization
│   │   ├── polls/              # Poll repository, service, handlers & unit tests
│   │   ├── realtime/           # Gorilla WebSocket hub, Redis Pub/Sub bridge & tests
│   │   ├── redis/              # Atomic HINCRBY/INCR counters, reconciliation, Pub/Sub & tests
│   │   ├── users/              # User repository
│   │   └── votes/              # Vote repository, service, duplicate prevention & tests
│   ├── middleware/             # JWT Auth + cookie CSRF checks, CORS allowlist, bounded rate limiter & tests
│   ├── models/                 # User, Poll, Vote BSON/JSON structs
│   ├── routes/                 # Gin REST & WS route wiring
│   ├── tests/                  # Go end-to-end integration tests
│   ├── Dockerfile
│   ├── go.mod
│   └── main.go
├── server/ & server.ts         # Node/Express + WebSocket runtime for live preview
├── tests/                      # Automated Node API/WS integration (api.test.ts) & React tests (frontend.test.tsx)
├── docs/ARCHITECTURE.md        # Architecture & security deep-dive
├── docker-compose.yml          # Full-stack MongoDB + Redis + Go + Nginx orchestration
├── Dockerfile.frontend
├── nginx.conf
└── .env.example
```

## Prerequisites

- **Docker Compose Stack**: Docker Engine 24+ and Docker Compose v2
- **Local Go Development**: Go 1.22+, MongoDB 7+, Redis 7+, Node.js 20+

## Environment Variables

Copy `.env.example` to `.env` (and keep `backend/.env` untracked — never commit `.env` files):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `3000` (Node) / `8080` (Go) |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `MONGODB_URI` | MongoDB connection URI (`mongodb://` or `mongodb+srv://`; required in production) | `mongodb://localhost:27017` |
| `MONGODB_DB_NAME` | MongoDB database name | `quorum` |
| `REDIS_URL` | Primary full Redis connection URL (`redis://` or `rediss://`); ignores individual fields when set | `""` |
| `REDIS_ADDR` | Redis `host:port` fallback used when `REDIS_URL` is empty | `localhost:6379` (if unset) |
| `REDIS_USERNAME` | Redis ACL username for fallback mode (Redis Cloud / Upstash use `default`) | `""` |
| `REDIS_PASSWORD` | Redis password for fallback mode (never logged or committed) | `""` |
| `REDIS_DB` | Redis logical database index (`0`–`15`) for fallback mode | `0` |
| `REDIS_TLS` | Enables TLS 1.2+ with SNI in fallback (`REDIS_ADDR`) mode | `false` (config example sets `true`) |
| `JWT_SECRET` | HS256 signing secret (required, `>= 32` chars, and non-example in production; ephemeral in dev if unset) | Ephemeral dev secret |
| `JWT_EXPIRES_IN` | JWT token and `HttpOnly` cookie lifetime (`24h`, `30m`, `7d`, etc.) | `24h` |
| `FRONTEND_URL` | Primary frontend base URL (automatically included in allowed CORS/WS origins) | `http://localhost:3000` |
| `ALLOWED_ORIGINS` | Comma-separated CORS, cookie CSRF, and WebSocket allowed origins | `http://localhost:3000,http://localhost:5173` |
| `TRUSTED_PROXIES` | Comma-separated proxy IPs/CIDRs trusted for client IP headers; empty trusts zero proxies | `""` (empty) |

### Configuration Priority & Security Rules

1. **Redis Precedence (`REDIS_URL` vs. Fallback Fields)**: If `REDIS_URL` is non-empty, the Go backend parses `REDIS_URL` exclusively and ignores `REDIS_ADDR`, `REDIS_USERNAME`, `REDIS_PASSWORD`, `REDIS_DB`, and `REDIS_TLS` so conflicting settings never mix. `rediss://` URLs enable TLS 1.2+ automatically. When `REDIS_URL` is empty, `REDIS_ADDR`, `REDIS_USERNAME`, `REDIS_PASSWORD`, `REDIS_DB`, and `REDIS_TLS` construct the client.
2. **Trusted Proxies (`TRUSTED_PROXIES=`)**: Leaving `TRUSTED_PROXIES` empty instructs Gin to trust zero proxies (`SetTrustedProxies(nil)`), which is safe for local development. In production behind Nginx or a load balancer, set explicit proxy IPs or CIDRs; wildcard values (`*`, `0.0.0.0/0`, `::/0`) and malformed ranges are rejected at startup.
3. **Secret Hygiene**: `JWT_SECRET` rejects known example placeholders and enforces at least 32 characters in `production`. MongoDB URIs, Redis passwords, and JWT secrets are never logged.

## Free-Tier Managed Redis Setup (No Credit Card Required)

The Go backend supports both **Upstash Redis Free Tier (TLS `rediss://`)** and **Redis Cloud Free Tier (30 MB Essentials)** without requiring a paid plan or credit card:

1. **Upstash Redis (TLS `rediss://`):**
   - Create a free Redis database at Upstash and copy the `rediss://` connection URL into `REDIS_URL`:
     ```env
     REDIS_URL=rediss://default:<YOUR_PASSWORD>@<YOUR_UPSTASH_HOST>:<PORT>
     ```
   - `rediss://` automatically configures TLS 1.2+ with server name verification.

2. **Redis Cloud (Free 30 MB, 30 max connections, 100 ops/s):**
   - Create a **Free** subscription at Redis Cloud (no payment method required) and copy your **Public endpoint** (`host:port`) and password.
   - Set `REDIS_URL` (`redis://default:<YOUR_PASSWORD>@<YOUR_ENDPOINT>`) or clear `REDIS_URL=` and populate the fallback fields (`REDIS_ADDR`, `REDIS_USERNAME=default`, `REDIS_PASSWORD`, `REDIS_DB=0`, `REDIS_TLS=false` or `true` if TLS is enabled on your plan).
   - Connection pooling in `backend/internal/redis/redis.go` is capped at `PoolSize: 10` so the app stays safely under Redis Cloud's 30-connection free-tier ceiling.

## Local Development & Running

### Option A: Full Stack with Docker Compose (Go + MongoDB + Redis + Nginx)

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Go Backend Health Check (MongoDB + Redis ping): `http://localhost:8080/api/health`
- Dedicated Redis Ping Check: `http://localhost:8080/api/health/redis`

### Option B: Live Node/Vite Preview Server

```bash
npm install
npm run dev
```

Runs Express + WebSockets + Vite on `http://localhost:3000`.

## API Documentation

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies MongoDB & Redis connectivity (`200` ok / `503` degraded) |
| `GET` | `/api/health/redis` | Public | Pings Redis and reports connection latency |
| `POST` | `/api/auth/register` | Public | Register account (`201 Created`, sets `HttpOnly` cookie + returns JWT, `409` on duplicate email) |
| `POST` | `/api/auth/login` | Public | Sign in (`200 OK`, sets `HttpOnly` cookie + returns JWT, `401` on invalid) |
| `POST` | `/api/auth/logout` | Public | Clear `HttpOnly` session cookie (`200 OK`) |
| `GET` | `/api/auth/me` | Bearer/Cookie | Current user profile + refreshed in-memory JWT |
| `POST` | `/api/polls` | Required | Create poll with 2–10 unique options |
| `GET` | `/api/polls` | Required | List authenticated user's polls |
| `GET` | `/api/polls/:id` | Owner | Fetch poll details |
| `PUT` | `/api/polls/:id` | Owner | Edit question, options, or status |
| `POST` | `/api/polls/:id/close` | Owner | Close voting |
| `POST` | `/api/polls/:id/reopen` | Owner | Reopen voting |
| `DELETE` | `/api/polls/:id` | Owner | Delete poll and recorded votes |
| `GET` | `/api/public/polls/:slug` | Public | Fetch poll for public voting |
| `POST` | `/api/public/polls/:slug/vote` | Public | Cast one vote (`201 Created`, `409` on duplicate/closed) |
| `GET` | `/api/polls/:id/results` | Public | Fetch current result counts and percentages |
| `WS` | `/api/ws/polls/:id` | Public | WebSocket stream of `PollResultsPayload` updates |

## Database Design (MongoDB)

- **`users`**: `_id`, `name`, `email` (unique index), `password_hash`, `created_at`
- **`polls`**: `_id`, `owner_id` (indexed), `slug` (unique index), `question`, `options[]`, `status`, `total_votes`, `created_at`, `updated_at`
- **`votes`**: `_id`, `poll_id`, `option_id`, `participant_id`, `created_at` — enforced by a compound unique index on `(poll_id, participant_id)`.

## Redis & WebSocket Implementation

- **Counters**: `poll:<id>:counts` (Hash of `option_id -> count`) and `poll:<id>:total` incremented atomically via Redis `TxPipeline` (`HINCRBY` + `INCR`).
- **Reconciliation & Recovery**: If Redis restarts, drops temporarily, or evicts keys, MongoDB retains every vote. A background health monitor (`StartHealthMonitor`) detects reconnection and reconciles active polls from MongoDB via `ReconcileActivePolls`, and cold reads automatically hydrate via `ReconcilePoll`.
- **Pub/Sub & Resilient Reconnect**: Every vote publishes a JSON `PollResultsPayload` to `poll:updates:<poll_id>`. The WebSocket Hub subscribes per active poll room with automatic exponential-backoff resubscription if Redis Pub/Sub drops.

## Testing

### Run Frontend, Type-Check & Node API/WS Tests

```bash
npm run lint
npm test
npm run build
```

### Run Go Unit Tests (No External Services Required)

```bash
cd backend
go test -race ./internal/auth/... ./internal/polls/... ./internal/votes/... ./internal/realtime/... ./internal/redis/... ./middleware/... -v
go vet ./...
```

### Run Go Integration Tests Against Real MongoDB & Free-Tier Redis

```bash
cd backend
export TEST_MONGODB_URI="mongodb://localhost:27017"
export TEST_REDIS_URL="redis://default:<YOUR_PASSWORD>@<YOUR_REDIS_CLOUD_ENDPOINT>"
go test ./tests/... -v
```

### Production Verification Checklist

Before tagging a release or recording the submission demo, run all verification checks in a full Go + Docker environment:

```bash
# Frontend & Node integration suite
npm run lint
npm test
npm run build

# Go backend unit, race, static analysis, and binary build
cd backend
go test ./...
go test -race ./...
go vet ./...
go build -o ./bin/live-polling-server ./main.go
```

## Production Deployment Guide

### 1. Provision Cloud Databases (Free Tier Supported)
- **MongoDB Atlas**: Create an `M0` cluster, add your runtime egress IP/VPC rule, create a least-privilege database user, and copy the `mongodb+srv://...` connection string into `MONGODB_URI` (`MONGODB_DB_NAME=quorum`).
- **Upstash Redis / Redis Cloud**: Copy your `rediss://default:<PASSWORD>@<HOST>:<PORT>` URI into `REDIS_URL`. Leave `REDIS_ADDR` empty when `REDIS_URL` is set.

### 2. Deploy Backend (`backend/Dockerfile`)
Set required production environment variables on your host (Render, Fly.io, Cloud Run, Railway, or VM):
- `NODE_ENV=production`
- `PORT=8080`
- `MONGODB_URI=<YOUR_ATLAS_URI>`
- `MONGODB_DB_NAME=quorum`
- `REDIS_URL=<YOUR_UPSTASH_OR_REDIS_CLOUD_URL>`
- `JWT_SECRET=<RANDOM_32_PLUS_CHAR_SECRET>`
- `JWT_EXPIRES_IN=24h`
- `FRONTEND_URL=https://<your-frontend-domain>`
- `ALLOWED_ORIGINS=https://<your-frontend-domain>`
- `TRUSTED_PROXIES=<explicit reverse-proxy IPs/CIDRs>`

Verify backend readiness and graceful shutdown:
- `GET /api/health` returns `200 OK` with MongoDB and Redis status.
- `GET /api/health/redis` returns `200 OK` with Redis round-trip latency.
- Sending `SIGTERM` drains active HTTP/WebSocket handlers cleanly and closes MongoDB/Redis clients.

### 3. Deploy Frontend (`Dockerfile.frontend` or Static Host)
- **Same-origin Docker Compose + Nginx**: `docker compose up --build -d` serves React on port `3000` (`nginx.conf` proxies `/api/` and `/api/ws/` to `backend:8080` with `Upgrade`, `X-Forwarded-For`, and extended 120s WebSocket timeouts).
- **Split-origin static hosting (Vercel / Netlify / Cloudflare Pages)**: Pass build-time API and WebSocket origins:
  ```bash
  docker build -f Dockerfile.frontend \
    --build-arg VITE_API_BASE_URL=https://api.example.com/api \
    --build-arg VITE_WS_BASE_URL=wss://api.example.com \
    -t quorum-frontend .
  ```

## Demo Account Creation (Submission)

No hardcoded credentials are shipped in the codebase. To test or evaluate the live app:
1. Open `/signup` (or call `POST /api/auth/register`) to register a fresh creator account (passwords are hashed with bcrypt at runtime).
2. Sign in at `/login`, create a poll from `/dashboard`, and copy the public `/vote/:slug` link into an incognito window to test real-time voting and duplicate-vote protection.

## Demonstration Video Outline (3–5 Minutes)

1. **0:00 – 0:45 — Architecture & Landing Overview**: Show `/` marketing page, explain React + Go (Gin) + MongoDB Atlas + Upstash Redis (`rediss://`) + WebSocket architecture.
2. **0:45 – 2:00 — Creator Workflow**: Register/login (`/signup` -> `/dashboard`), create a poll (`/polls/new`), inspect KPI cards and poll status controls, edit a question, and copy the `/vote/:slug` share link.
3. **2:00 – 3:30 — Live Multi-Browser Voting & Duplicate Protection**: Open `/results/:id` and two separate voter sessions on `/vote/:slug`; cast votes and watch instant WebSocket bar/percentage updates without page refresh; re-submit from the same voter session to demonstrate `409 Conflict` duplicate blocking; close and reopen the poll.
4. **3:30 – 4:30 — Technical Challenges & Resilience**: Briefly walk through `backend/internal/votes/service.go` (MongoDB authoritative unique index `(poll_id, participant_id)` before Redis increment), `backend/internal/redis/redis.go` (TLS `rediss://`, `TxPipeline`, `ReconcileActivePolls` recovery), and `backend/internal/realtime/hub.go` (room isolation + exponential-backoff Pub/Sub reconnect).
5. **4:30 – 5:00 — Security & AI Disclosure**: Highlight `HttpOnly` cookie + in-memory Bearer auth, CSRF origin validation, `TRUSTED_PROXIES`, rate limiting, and transparent disclosure of AI assistance used during development and testing.
#   Q u o r u m - L i v e - P o l l i n g - S y s t e m  
 #   Q u o r u m - L i v e - P o l l i n g - S y s t e m  
 