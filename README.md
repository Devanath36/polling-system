# Quorum – Live Polling System

A real-time audience polling platform built with React, TypeScript, Go, MongoDB, Redis, and WebSockets.

Quorum enables authenticated users to create and manage polls, share public voting links, collect votes from participants, and monitor results in real time without refreshing the page.

Developed as part of the **Full-Stack Developer Internship V3 Assignment**.

---

## Overview

Quorum is a full-stack polling application designed to make audience participation simple, interactive, and reliable.

Poll creators can manage their polls through a dashboard, while participants can vote through publicly accessible links without creating an account.

The platform uses WebSockets and Redis Pub/Sub to distribute live voting updates. MongoDB maintains persistent poll and vote records, while duplicate-vote prevention is enforced on the server side.

## Key Features

### Authentication & Security
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes and ownership validation.
- HttpOnly cookie session support.
- CORS allowlist and CSRF origin validation.
- Token-bucket rate limiting.
- Trusted proxy configuration.

### Poll Management
- Create polls with 2–10 unique options.
- Edit poll questions and options.
- Close and reopen voting.
- Delete polls and associated votes.
- Generate unique public voting links.
- Manage polls through a dedicated dashboard.

### Public Voting
- Participants can vote without creating an account.
- Shareable voting links.
- Server-side duplicate-vote prevention.
- Validation against closed polls.
- Public access to poll results.

### Real-Time Results
- Live vote count updates.
- WebSocket-based communication.
- Redis Pub/Sub broadcasting.
- Automatic WebSocket reconnection.
- Exponential backoff for reconnection.
- MongoDB-to-Redis counter reconciliation.

### Dashboard & Analytics
- Poll overview and KPI metrics.
- Search and filter polls by status.
- Animated result bars.
- Live vote counts and percentages.
- Poll status management.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| API Client | Axios |
| Backend | Go 1.22, Gin |
| Live Preview Server | Node.js, Express |
| Database | MongoDB 7 |
| Cache & Messaging | Redis 7 |
| Real-Time Communication | WebSockets |
| Authentication | JWT, bcrypt |
| Infrastructure | Docker, Docker Compose, Nginx |
| Testing | Go Tests, Node API Tests, React Tests |

### Architecture

Quorum contains two backend implementations:

- **Production Go Backend:** Gin, MongoDB, Redis, and Gorilla WebSocket, located in `/backend`.
- **Live Sandbox Runtime:** Express, Node.js WebSockets, serialized persistence, and Redis-compatible Pub/Sub, located in `/server` and `server.ts`.

The React frontend communicates with the backend through REST APIs and WebSocket connections.

---

## Project Structure

```text
polling-system/
│
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── services/
│   ├── types/
│   └── utils/
│
├── backend/
│   ├── config/
│   ├── internal/
│   │   ├── auth/
│   │   ├── database/
│   │   ├── polls/
│   │   ├── realtime/
│   │   ├── redis/
│   │   ├── users/
│   │   └── votes/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── Dockerfile
│   ├── go.mod
│   └── main.go
│
├── server/
│   ├── app.ts
│   ├── auth.ts
│   ├── pubsub.ts
│   ├── ratelimit.ts
│   ├── store.ts
│   ├── types.ts
│   └── wsHub.ts
│
├── tests/
├── docs/
│   └── ARCHITECTURE.md
│
├── data/
├── Dockerfile.frontend
├── docker-compose.yml
├── nginx.conf
├── server.ts
├── package.json
├── .env.example
└── README.md
```

---

## Prerequisites

Install the following tools before running the application:

- Node.js 20 or later.
- Go 1.22 or later.
- Docker Engine 24 or later.
- Docker Compose v2.
- MongoDB 7.
- Redis 7.

Docker Compose can run the full application stack without requiring separate local MongoDB and Redis installations.

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Devanath36/polling-system.git

cd polling-system
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Configure the required environment variables according to your development or production environment.

Never commit `.env`, `backend/.env`, or other files containing actual credentials.

### 4. Run the Application

#### Option A: Full Stack Using Docker Compose

```bash
docker compose up --build
```

Services:

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Go Backend Health | http://localhost:8080/api/health |
| Redis Health | http://localhost:8080/api/health/redis |

#### Option B: Live Node/Vite Development Runtime

```bash
npm install
npm run dev
```

The development application runs at:

```text
http://localhost:3000
```

This starts the Express, WebSocket, and Vite development runtime.

---

## Environment Variables

The following variables configure the backend and application services.

| Variable | Description |
|---|---|
| `PORT` | HTTP server port |
| `NODE_ENV` | Runtime environment |
| `MONGODB_URI` | MongoDB connection URI |
| `MONGODB_DB_NAME` | MongoDB database name |
| `REDIS_URL` | Full Redis connection URL |
| `REDIS_ADDR` | Redis host and port fallback |
| `REDIS_USERNAME` | Redis ACL username |
| `REDIS_PASSWORD` | Redis password |
| `REDIS_DB` | Redis logical database index |
| `REDIS_TLS` | Redis TLS configuration |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | JWT and session lifetime |
| `FRONTEND_URL` | Frontend base URL |
| `ALLOWED_ORIGINS` | Allowed CORS and WebSocket origins |
| `TRUSTED_PROXIES` | Explicit trusted proxy IPs or CIDRs |

### Security Configuration

- Production JWT secrets must be at least 32 characters and must not use example placeholders.
- Redis credentials and database connection strings must remain private.
- When `REDIS_URL` is configured, it takes precedence over individual Redis connection fields.
- `rediss://` connections automatically enable TLS.
- Configure explicit trusted proxy IPs or CIDRs when running behind a reverse proxy.
- Never expose secrets in frontend code or commit them to GitHub.

Refer to `.env.example` for the complete configuration and defaults.

---

## API Documentation

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | Clear the session |
| GET | `/api/auth/me` | Retrieve the current user |

### Poll Management APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/polls` | Create a poll |
| GET | `/api/polls` | List authenticated user's polls |
| GET | `/api/polls/:id` | Retrieve poll details |
| PUT | `/api/polls/:id` | Update a poll |
| POST | `/api/polls/:id/close` | Close voting |
| POST | `/api/polls/:id/reopen` | Reopen voting |
| DELETE | `/api/polls/:id` | Delete a poll |

### Public Voting APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/public/polls/:slug` | Retrieve a public poll |
| POST | `/api/public/polls/:slug/vote` | Submit a vote |
| GET | `/api/polls/:id/results` | Retrieve poll results |

### Real-Time API

| Type | Endpoint | Description |
|---|---|---|
| WebSocket | `/api/ws/polls/:id` | Subscribe to live poll updates |

### Health APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check MongoDB and Redis connectivity |
| GET | `/api/health/redis` | Check Redis connectivity and latency |

---

## Database Design

Quorum uses MongoDB for persistent data storage.

### Users

Stores registered user information:

- User ID
- Name
- Email
- Password hash
- Account creation date

### Polls

Stores poll information:

- Poll ID
- Owner ID
- Unique slug
- Question
- Options
- Poll status
- Total votes
- Creation and update timestamps

### Votes

Stores submitted voting records:

- Vote ID
- Poll ID
- Option ID
- Participant ID
- Creation timestamp

A compound unique index on `(poll_id, participant_id)` enforces duplicate-vote prevention.

---

## Real-Time Architecture

Quorum combines MongoDB, Redis, and WebSockets to deliver live polling updates.

### Voting Workflow

1. A participant opens a public voting link.
2. The participant selects an option and submits a vote.
3. The backend validates the poll and prevents duplicate voting.
4. MongoDB stores the accepted vote.
5. Redis atomically updates the vote counters.
6. Redis Pub/Sub broadcasts the updated results.
7. Connected WebSocket clients receive the latest results.
8. The frontend updates vote counts and result bars without refreshing the page.

### Reliability

- MongoDB remains the persistent source of vote records.
- Redis maintains fast vote counters.
- Counter reconciliation restores Redis data from MongoDB when required.
- WebSocket subscriptions reconnect using exponential backoff.

---

## Testing

### Frontend and Node Runtime

```bash
npm run lint
npm test
npm run build
```

### Go Unit Tests

```bash
cd backend

go test -race ./internal/auth/... ./internal/polls/... ./internal/votes/... ./internal/realtime/... ./internal/redis/... ./middleware/... -v

go vet ./...
```

### Go Integration Tests

Configure the test database and Redis connection:

```bash
export TEST_MONGODB_URI="mongodb://localhost:27017"

export TEST_REDIS_URL="redis://default:<YOUR_PASSWORD>@<YOUR_REDIS_ENDPOINT>"
```

Run:

```bash
go test ./tests/... -v
```

### Production Verification

Before a production release, run:

```bash
npm run lint
npm test
npm run build
```

Then:

```bash
cd backend

go test ./...
go test -race ./...
go vet ./...
go build -o ./bin/live-polling-server ./main.go
```

---

## Deployment Guide

### 1. Database Setup

Provision the following managed services:

- MongoDB Atlas M0 cluster.
- Upstash Redis or Redis Cloud.

Configure the connection URLs through private environment variables.

### 2. Backend Deployment

The Go backend can be deployed using `backend/Dockerfile` on platforms such as:

- Render
- Fly.io
- Google Cloud Run
- Railway
- Virtual Machines

Configure the required production variables, including:

```env
NODE_ENV=production
PORT=8080
MONGODB_URI=<YOUR_MONGODB_URI>
MONGODB_DB_NAME=quorum
REDIS_URL=<YOUR_REDIS_URL>
JWT_SECRET=<YOUR_RANDOM_SECRET>
JWT_EXPIRES_IN=24h
FRONTEND_URL=<YOUR_FRONTEND_URL>
ALLOWED_ORIGINS=<YOUR_ALLOWED_ORIGINS>
TRUSTED_PROXIES=<YOUR_TRUSTED_PROXY_IPS>
```

Verify backend health endpoints after deployment.

### 3. Frontend Deployment

The frontend can be deployed using `Dockerfile.frontend` or a static hosting provider.

For split-origin deployment, configure the API and WebSocket URLs at build time:

```bash
docker build -f Dockerfile.frontend \
  --build-arg VITE_API_BASE_URL=https://api.example.com/api \
  --build-arg VITE_WS_BASE_URL=wss://api.example.com \
  -t quorum-frontend .
```

For a same-origin deployment, Docker Compose and Nginx can serve the frontend and proxy API and WebSocket requests to the Go backend.

---

## Demo Instructions

No hardcoded demo credentials are included in the codebase.

To explore the application:

1. Open the application.
2. Navigate to the registration page.
3. Create a new creator account.
4. Sign in and open the dashboard.
5. Create a poll with multiple options.
6. Copy the generated public voting link.
7. Open the link in another browser or an incognito window.
8. Submit votes and observe live result updates.
9. Try submitting another vote from the same participant session to test duplicate-vote prevention.
10. Close and reopen the poll from the creator dashboard.

---

## Demonstration Video Guide

A suggested 3–5 minute project demonstration:

| Duration | Demonstration |
|---|---|
| 0:00–0:45 | Introduction, landing page, and system architecture |
| 0:45–2:00 | Registration, login, dashboard, and poll creation |
| 2:00–3:30 | Multi-browser voting, live results, and duplicate-vote prevention |
| 3:30–4:30 | MongoDB, Redis, WebSocket architecture, and recovery |
| 4:30–5:00 | Security implementation and development disclosures |

---

## Project Goals

Quorum focuses on delivering:

- Simple poll creation and management.
- Accessible public voting.
- Reliable duplicate-vote prevention.
- Real-time result broadcasting.
- Secure user authentication and poll ownership.
- Scalable backend architecture.
- Maintainable frontend and backend code.

---

## License

This project is distributed under the license included in the repository. See [LICENSE](LICENSE) for details.

---

**Built with React, TypeScript, Go, MongoDB, Redis, and WebSockets.**

**Quorum – Make Every Vote Count.**
