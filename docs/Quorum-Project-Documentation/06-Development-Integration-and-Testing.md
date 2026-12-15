# QUORUM
## DOCUMENT 6 — DEVELOPMENT, INTEGRATION & TESTING REPORT

**Project Name:** Quorum – Live Polling System  
**Document Type:** Development, Integration and Testing Report  
**Frontend:** React 19, TypeScript and Vite  
**Backend:** Go  
**Additional Server:** Node.js and Express  
**Database:** MongoDB  
**Supporting Service:** Memurai (Redis-compatible)  
**Communication:** REST API and WebSocket  
**Development Environment:** Windows

---

# TABLE OF CONTENTS

1. Introduction
2. Development Environment
3. Project Development Approach
4. Frontend Development
5. Backend Development
6. Database Integration
7. Redis-Compatible Service Integration
8. Frontend and Backend Integration
9. REST API Integration
10. WebSocket Integration
11. Authentication and Security
12. Application Execution
13. Testing Strategy
14. Automated Testing Results
15. Backend Integration Testing
16. Issues Identified and Fixes
17. Security Improvements
18. Deployment Configuration
19. Pending Verification and Future Work
20. Conclusion

---

# 1. INTRODUCTION

Software development involves designing, implementing, integrating and testing different application components to ensure that they work together correctly.

Quorum – Live Polling System was developed as a web-based application for creating polls, collecting votes and retrieving poll results.

The project uses React and TypeScript for the frontend, Go for the main backend, MongoDB for persistent data storage and WebSocket for real-time communication.

An additional Node.js server provides API and frontend development and preview functionality.

This document explains the development process, integration between application components, testing activities, issues identified, improvements made and remaining verification requirements.

# 2. DEVELOPMENT ENVIRONMENT

The project was developed and tested using the following environment.

| Component | Technology |
|---|---|
| Operating System | Windows 10 Home Single Language |
| Code Editor | Visual Studio Code |
| Browser | Google Chrome |
| Frontend | React 19 |
| Programming Language | TypeScript |
| Frontend Tool | Vite |
| Backend Language | Go |
| Additional Runtime | Node.js |
| Server Framework | Express |
| Database | MongoDB |
| Redis-Compatible Service | Memurai |
| Real-Time Communication | WebSocket |
| Version Control Tool | Git |

The development tools and installation details are documented separately in Document 1.

# 3. PROJECT DEVELOPMENT APPROACH

The application was developed using a modular approach.

The main development areas were:

1. Frontend interface development.
2. Backend API development.
3. Authentication implementation.
4. Poll management implementation.
5. Voting and validation implementation.
6. Database integration.
7. Real-time communication.
8. Frontend and backend integration.
9. Automated testing.
10. Security and configuration improvements.

The project separates frontend interface responsibilities from backend processing and data management.

# 4. FRONTEND DEVELOPMENT

## 4.1 Technologies Used

The frontend uses:

- React for building user interfaces.
- TypeScript for type-safe application development.
- Vite for development and production build tooling.
- React Router for application navigation.
- Tailwind CSS for interface styling.

## 4.2 Frontend Responsibilities

The frontend is responsible for:

- Displaying the application interface.
- Providing registration and login pages.
- Displaying dashboard information.
- Providing poll creation and editing interfaces.
- Displaying poll details.
- Providing public voting interfaces.
- Displaying live poll results.
- Communicating with backend APIs.
- Handling real-time updates.

## 4.3 Important Frontend Files

| File | Responsibility |
|---|---|
| `src/App.tsx` | Main application component |
| `src/main.tsx` | Frontend entry point |
| `src/services/api.ts` | API communication |
| `src/context/AuthContext.tsx` | Authentication context |
| `src/hooks/useLivePollResults.ts` | Live results hook |
| `src/utils/realtime.ts` | Real-time update utilities |
| `src/utils/validation.ts` | Validation utilities |
| `src/types/polling.ts` | Polling-related TypeScript types |

## 4.4 Frontend Pages

The frontend contains pages for:

- Landing page.
- Login.
- Signup.
- Dashboard.
- Poll creation.
- Poll editing.
- Poll details.
- Public voting.
- Live results.
- Not-found handling.

These pages provide the main user-facing application workflow.

# 5. BACKEND DEVELOPMENT

## 5.1 Go Backend

The main backend is developed using Go.

The backend is responsible for processing application requests, validating data, managing authentication, handling polls and votes, communicating with the database and supporting real-time events.

## 5.2 Backend Modules

| Module | Responsibility |
|---|---|
| Authentication | Registration and login processing |
| Polls | Poll creation, retrieval and management |
| Votes | Vote validation and processing |
| Users | User repository operations |
| Database | MongoDB integration |
| Redis | Redis-compatible service integration |
| Realtime | WebSocket hub functionality |
| Middleware | Authentication, CORS and rate limiting |
| Routes | API route registration |
| Models | User, poll and vote data structures |

## 5.3 Backend Entry Point

File:

`backend/main.go`

This is the main entry point of the Go backend application.

The backend uses its configuration and route modules to initialize application functionality.

## 5.4 Additional Node.js Server

The project also contains a Node.js server.

Important files include:

- `server.ts`
- `server/app.ts`
- `server/auth.ts`
- `server/pubsub.ts`
- `server/ratelimit.ts`
- `server/store.ts`
- `server/wsHub.ts`

The inspected `server.ts` implementation creates an HTTP server, attaches the API application and WebSocket hub, and integrates Vite middleware in development mode.

It also supports serving the frontend build output in production mode.

The Node.js server and Go backend are separate application components. Their individual responsibilities and deployment configurations should not be treated as interchangeable.

# 6. DATABASE INTEGRATION

## 6.1 MongoDB Integration

MongoDB is used as the primary database for the Go backend.

The local development configuration uses:

```text
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=quorum
```

The backend uses the MongoDB integration module:

`backend/internal/database/mongo.go`

## 6.2 Database Responsibilities

The database integration supports the application's persistent data operations.

These include the storage and retrieval of information associated with users, polls and votes.

## 6.3 MongoDB Connectivity Verification

The following checks were completed in the local Windows environment:

- MongoDB Windows service was running.
- MongoDB connection was established.
- MongoDB ping command returned a successful response.

Example MongoDB verification:

```javascript
db.runCommand({ ping: 1 })
```

Expected successful response:

```json
{
  "ok": 1
}
```

This confirms that the local MongoDB service responded successfully to the ping request.

# 7. REDIS-COMPATIBLE SERVICE INTEGRATION

## 7.1 Memurai

Memurai Developer is used as the Redis-compatible supporting service.

The local development environment uses:

| Property | Value |
|---|---|
| Service | Memurai |
| Version | 4.3.2 |
| Port | 6379 |
| Status | Running |

The Go integration is located in:

`backend/internal/redis/redis.go`

## 7.2 Connectivity Verification

The Memurai service was checked using PowerShell:

```powershell
Test-NetConnection 127.0.0.1 -Port 6379
```

The local port connectivity test returned:

```text
TcpTestSucceeded : True
```

This confirms that the local service was reachable through the tested port.

The exact production Redis deployment and recovery behavior require separate infrastructure verification.

# 8. FRONTEND AND BACKEND INTEGRATION

Frontend and backend integration allows the browser application to communicate with server-side application functionality.

The frontend sends HTTP requests to backend endpoints and processes the returned responses.

## 8.1 Frontend API Configuration

The local frontend configuration uses:

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_WS_BASE_URL=ws://localhost:8080
```

These variables configure the API and WebSocket base addresses for local development.

## 8.2 Backend Configuration

The Go backend was configured to listen on port `8080`.

The frontend development server was configured to run on port `3000`.

## 8.3 Integration Workflow

```text
USER
 |
 v
GOOGLE CHROME
 |
 v
REACT FRONTEND
 |
 v
API SERVICE
 |
 v
HTTP REQUEST
 |
 v
GO BACKEND
 |
 +-------------------+
 |                   |
 v                   v
MONGODB             MEMURAI
 |                   |
 +---------+---------+
           |
           v
     BACKEND RESPONSE
           |
           v
     REACT FRONTEND
           |
           v
      USER INTERFACE
```

**Figure 1: Frontend and Backend Integration**

## 8.4 Integration Verification

The following local development checks were completed:

- Frontend development server started.
- Go backend health endpoint responded successfully.
- MongoDB connectivity was confirmed.
- Memurai port connectivity was confirmed.
- Authentication and polling operations were tested against the backend.

# 9. REST API INTEGRATION

REST APIs allow the frontend and backend to exchange application data through HTTP requests.

The project includes endpoints for authentication, poll management, voting, results and health monitoring.

## 9.1 Main API Endpoint Groups

| Endpoint | Purpose |
|---|---|
| `/api/health` | Backend health check |
| `/api/auth/register` | User registration |
| `/api/auth/login` | User login |
| `/api/auth/me` | Current authenticated user |
| `/api/auth/logout` | Logout operation in the audited implementation |
| `/api/polls` | Poll management |
| `/api/polls/:id` | Individual poll operations |
| `/api/public/polls/:slug` | Public poll retrieval |
| `/api/public/polls/:slug/vote` | Public vote submission |
| `/api/ws/polls/:id` | Poll WebSocket communication |

## 9.2 HTTP Methods

The API uses HTTP methods according to the operation being performed.

| Method | Typical Purpose |
|---|---|
| GET | Retrieve information |
| POST | Create or submit information |
| PUT | Update information |
| DELETE | Delete information |

The exact methods and authentication requirements are defined by the backend route implementation.

## 9.3 API Testing

The backend operations were tested for:

- Successful requests.
- Invalid request handling.
- Authentication failures.
- Missing poll handling.
- Duplicate voting.
- Poll lifecycle operations.

The later Phase 6 audit also recorded API consistency checks across the frontend, Node preview runtime and Go backend.

# 10. WEBSOCKET INTEGRATION

## 10.1 Introduction

WebSocket provides a persistent communication connection between the client and server.

It allows supported poll-related updates to be delivered to connected clients without requiring a new HTTP request for every update.

## 10.2 WebSocket Endpoint

The tested local endpoint structure is:

```text
ws://localhost:8080/api/ws/polls/<POLL_ID>
```

## 10.3 Frontend WebSocket Files

The main frontend files involved are:

- `src/hooks/useLivePollResults.ts`
- `src/utils/realtime.ts`

## 10.4 Backend WebSocket File

The backend real-time implementation includes:

`backend/internal/realtime/hub.go`

## 10.5 Verified WebSocket Behavior

The local backend WebSocket test received:

1. An initial poll snapshot.
2. A `vote.recorded` event after a voting operation.

These checks confirmed that the tested backend WebSocket connection could provide the initial snapshot and voting event.

## 10.6 Real-Time Workflow

```text
PARTICIPANT
     |
     v
SUBMITS VOTE
     |
     v
BACKEND VALIDATION
     |
     v
VOTE RECORDING
     |
     v
WEBSOCKET EVENT
     |
     v
CONNECTED CLIENTS
     |
     v
FRONTEND UPDATE
```

**Figure 2: WebSocket Real-Time Communication**

# 11. AUTHENTICATION AND SECURITY

Authentication and security are important for applications that manage user accounts and voting operations.

## 11.1 Authentication

The application supports user registration and login operations.

The backend processes authentication requests and supports JWT-based authorization.

## 11.2 Bearer Token Authorization

Authenticated API requests support Bearer token authorization.

The later Phase 6 audit also recorded improvements to the authentication session design.

## 11.3 Security Improvements

The Phase 6 audit recorded the following improvements:

- Removed JWT persistence from browser localStorage.
- Introduced in-memory JWT handling with HttpOnly cookie session support.
- Added a logout endpoint in the Go implementation.
- Added Origin and Referer checks for cookie-authenticated mutations.
- Added trusted proxy configuration.
- Improved rate-limiter memory management.
- Enabled strict TypeScript compiler checking.
- Improved password boundary validation.
- Improved email validation.
- Improved poll update vote preservation.

## 11.4 Duplicate-Vote Prevention

Duplicate-vote prevention was verified during backend functional testing.

The later audit also addressed a mismatch between the stored participant fingerprint and the voter cookie value.

## 11.5 Production Security

Before public deployment, the following items must be configured and reviewed:

- Production JWT secret.
- HTTPS.
- Allowed origins.
- Trusted proxies.
- Database credentials.
- Redis credentials.
- Secure environment variable management.

# 12. APPLICATION EXECUTION

## 12.1 Starting the Go Backend

Open a terminal and navigate to the backend directory:

```powershell
cd "C:\Users\devan\polling system\backend"
```

Start the backend using:

```powershell
go run .
```

The configured backend port is `8080`.

## 12.2 Starting the Frontend and Node.js Development Server

Open another terminal in the project root:

```powershell
cd "C:\Users\devan\polling system"
```

Start the configured development command:

```powershell
npm run dev
```

The development server was configured to run at:

```text
http://localhost:3000
```

## 12.3 Accessing the Application

Open Google Chrome and visit:

```text
http://localhost:3000
```

The frontend can then communicate with the configured backend.

The exact startup scripts should always be checked in the current `package.json` before running them.

# 13. TESTING STRATEGY

Testing helps identify defects and verify that application components behave as expected.

The Quorum project uses different testing levels.

## 13.1 Unit Testing

Unit tests check individual functions and application modules.

The project contains Go unit test files for configuration, authentication, polls, real-time communication, Redis integration, votes and middleware.

## 13.2 Integration Testing

Integration testing checks communication between different application components.

The project includes API tests and backend polling integration tests.

## 13.3 Frontend Testing

Frontend tests check application interface behavior and frontend logic.

The test file is:

`tests/frontend.test.tsx`

## 13.4 API Testing

API tests verify request processing, response handling and supported backend operations.

The test file is:

`tests/api.test.ts`

## 13.5 Manual Testing

Manual testing was used to verify local service connectivity, authentication, poll lifecycle operations and WebSocket behavior.

# 14. AUTOMATED TESTING RESULTS

The Phase 6 audit recorded the following test results.

## 14.1 Node.js API and Frontend Tests

Command:

```bash
npm test
```

Reported result:

<badge color="success">24/24 passed</badge>

- Total tests: 24
- Node API integration tests: 7
- Frontend tests: 17
- Failed tests: 0
- Test suites: 5

## 14.2 TypeScript and Lint Verification

Command:

```bash
npm run lint
```

Reported result:

<badge color="success">Passed</badge>

- TypeScript strict checking enabled.
- Compiler errors: 0.

## 14.3 Production Build

Command:

```bash
npm run build
```

Reported result:

<badge color="success">Passed</badge>

The Vite production bundle was built successfully in the audited environment.

## 14.4 Dependency Audit

Command:

```bash
bun audit
```

Reported result:

<badge color="success">Passed</badge>

- Packages checked: 288.
- Reported vulnerabilities: 0.

These results are from the recorded Phase 6 audit and should not be interpreted as a fresh test run in the current environment.

# 15. BACKEND INTEGRATION TESTING

The local Windows development environment was used to verify backend connectivity and polling operations.

## 15.1 Health Check

Endpoint:

```text
http://localhost:8080/api/health
```

Verified response:

```json
{
  "mongodb": "up",
  "redis": "up",
  "redis_latency_ms": 0,
  "status": "ok"
}
```

This confirmed that the backend health check reported both supporting services as available during the test.

## 15.2 Poll Lifecycle Testing

The local backend polling workflow was tested through these operations:

1. Poll creation.
2. Poll update.
3. Public poll retrieval.
4. Vote submission.
5. Duplicate-vote prevention.
6. Results retrieval.
7. WebSocket update.
8. Poll closing.
9. Poll reopening.
10. Re-voting after reopening, according to the tested lifecycle.
11. Poll deletion.
12. Verification that the deleted poll returned HTTP 404.

The recorded local polling lifecycle test reported 12/12 checks passed.

## 15.3 Authentication Testing

The local backend authentication flow was tested with registration and login requests.

A test account was used during development. Its password and authentication token are intentionally excluded from this document.

## 15.4 WebSocket Testing

The local WebSocket test confirmed receipt of an initial snapshot and a voting-related event.

# 16. ISSUES IDENTIFIED AND FIXES

During the Phase 6 audit, several application issues were identified.

The following table summarizes the issues and recorded fixes.

| Issue | Recorded Improvement |
|---|---|
| JWT stored in localStorage | Changed to in-memory token handling and HttpOnly cookie session support |
| Incomplete cookie CSRF checks | Added Origin and Referer validation |
| Poll option vote misattribution | Preserved votes by matching retained options |
| Incorrect total vote count after updates | Recalculated and persisted total votes |
| Voter cookie mismatch | Aligned voter cookie and stored participant fingerprint |
| Password length boundary | Enforced bcrypt-compatible length limits |
| Weak email validation | Improved email validation |
| Unbounded rate-limiter memory | Added TTL eviction and capacity limits |
| Untrusted proxy configuration | Added trusted proxy configuration |
| Stale frontend state | Improved state reset and component lifecycle handling |
| TypeScript strictness disabled | Enabled strict compiler checks |
| Docker build configuration issues | Improved Dockerfile handling for dependency lockfiles |

## 16.1 Frontend Fixes

The audit recorded improvements to:

- Live results state when poll IDs change.
- Public voting option state after poll edits.
- Component unmount handling.
- Authentication context state updates.
- Signup validation.

## 16.2 Backend Fixes

The audit recorded improvements to:

- Authentication service validation.
- Authentication middleware.
- Poll update vote preservation.
- Vote participant identification.
- Rate-limiting behavior.
- Trusted proxy configuration.

## 16.3 Infrastructure Fixes

The audit recorded updates to:

- `Dockerfile.frontend`
- `backend/Dockerfile`
- `nginx.conf`
- `.env.example`
- `README.md`

# 17. SECURITY IMPROVEMENTS

The Phase 6 audit recorded the following security-related changes.

## 17.1 Cookie-Based Session Handling

JWT persistence in localStorage was removed from the audited frontend implementation.

The updated design uses in-memory token handling and HttpOnly cookie support.

## 17.2 CSRF Protection

Cookie-authenticated mutation requests were updated to require valid same-host or allowlisted Origin/Referer information.

Missing or `null` origins are rejected by the audited implementation.

## 17.3 Rate-Limiter Improvements

The rate limiters were updated with:

- 10-minute TTL eviction.
- A maximum capacity of 10,000 entries.

## 17.4 TypeScript Strict Mode

Strict TypeScript checking was enabled in `tsconfig.json`.

This improves compile-time checking of the frontend and Node.js TypeScript code.

# 18. DEPLOYMENT CONFIGURATION

The project contains configuration files for future deployment.

| File | Purpose |
|---|---|
| `Dockerfile.frontend` | Frontend container build |
| `docker-compose.yml` | Multi-service container configuration |
| `backend/Dockerfile` | Go backend container build |
| `nginx.conf` | Reverse-proxy and web-server configuration |
| `.env.example` | Example environment variables |

These files provide a foundation for deployment configuration.

However, the presence of these files does not prove that a complete container deployment has been successfully executed.

# 19. PENDING VERIFICATION AND FUTURE WORK

The Phase 6 audit explicitly listed several checks as unexecuted or unverified in its execution environment.

## 19.1 Go Backend Automated Tests

The following commands were pending execution in a Go-enabled audit environment:

```bash
go test ./...
```

```bash
go test -race ./...
```

```bash
go vet ./...
```

```bash
go build ./...
```

The audit environment reported that the Go toolchain was unavailable there.

This does not mean Go was absent from the user's local Windows development machine.

## 19.2 Docker Verification

The following deployment checks were pending in the audit:

```bash
docker compose build
```

```bash
docker compose up
```

Nginx reverse-proxy verification also remained pending.

## 19.3 Production Infrastructure

The following configuration was listed as required for Phase 7:

- MongoDB Atlas or self-hosted production MongoDB.
- Hosted Redis-compatible service.
- Production JWT secret.
- Production allowed origins.
- Trusted proxy configuration.
- Full Go test and build pipeline.
- Docker Compose deployment verification.

## 19.4 Additional Improvements

Further work can include:

1. Full Go automated testing.
2. Race-condition testing.
3. Production deployment.
4. Performance and load testing.
5. Additional browser compatibility testing.
6. Production security review.
7. Monitoring and logging improvements.
8. Backup and recovery verification.

# 20. CONCLUSION

Quorum – Live Polling System was developed using a modular architecture that separates frontend functionality, backend processing, database integration and real-time communication.

The project includes React and TypeScript frontend functionality, a Go backend, an additional Node.js server, MongoDB integration and WebSocket communication.

Local development verification confirmed successful backend health checks, MongoDB connectivity, Memurai connectivity, authentication operations, poll lifecycle operations and WebSocket event handling.

The Phase 6 audit separately recorded 24/24 passing Node API and frontend tests, successful TypeScript checking, a successful production frontend build and a dependency audit reporting zero vulnerabilities.

The audit also identified security and reliability improvements and clearly documented the remaining Go, Docker and production infrastructure checks.

Overall, the development and integration work provides a tested foundation for the Quorum application, while the remaining verification activities are important before production deployment.

---

**END OF DOCUMENT 6**

**Project:** Quorum – Live Polling System  
**Document:** Development, Integration & Testing Report  
**Sources:** Local development verification records and Phase 6 Final Audit & Verification Report