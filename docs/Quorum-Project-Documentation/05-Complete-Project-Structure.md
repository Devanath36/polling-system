# QUORUM
## DOCUMENT 5 — COMPLETE PROJECT FOLDER STRUCTURE

**Project Name:** Quorum – Live Polling System  
**Document Type:** Project Directory Structure and Source Code Explanation  
**Project Location:** `C:\Users\devan\polling system`  
**Frontend:** React, TypeScript and Vite  
**Backend:** Go  
**Additional Server:** Node.js, Express and Vite middleware  
**Database:** MongoDB  
**Real-Time Communication:** WebSocket

---

# TABLE OF CONTENTS

1. Introduction
2. Project Directory Overview
3. Complete Project Folder Structure
4. Root-Level Files
5. Backend Folder Structure
6. Backend Internal Modules
7. Node.js Server Folder
8. Frontend Source Folder
9. Frontend Components and Pages
10. Tests Folder
11. Data and Database Files
12. Documentation Folder
13. Dependencies and Configuration
14. Environment Configuration Files
15. Project Folder Responsibilities
16. Conclusion

---

# 1. INTRODUCTION

A well-organized project folder structure is important for developing, maintaining and understanding a software application.

The Quorum Live Polling System is organized into separate directories for frontend development, backend processing, server functionality, testing, data storage and project documentation.

The project uses React and TypeScript for the frontend, Go for the main backend service, and a separate Node.js server for the frontend development and preview runtime.

This document explains the actual folder and file structure obtained from the Windows CMD `tree /f` command.

It describes the purpose of the main directories and important source files based on their names and locations. The explanations do not assume implementation details that have not been inspected.

# 2. PROJECT DIRECTORY OVERVIEW

The Quorum project is stored in the following location:

```text
C:\Users\devan\polling system
```

The project contains these major directories:

| Directory | Responsibility |
|---|---|
| `backend` | Go backend application |
| `server` | Node.js server-side application modules |
| `src` | React frontend source code |
| `tests` | Frontend and API test files |
| `data` | Local application data |
| `docs` | Project documentation |
| `node_modules` | Installed Node.js dependencies |
| `.aistudio` | AI Studio artifact files |

The root directory also contains application configuration, dependency manifests, environment files, server entry points and deployment-related files.

# 3. COMPLETE PROJECT FOLDER STRUCTURE

The following structure is based on the uploaded Windows CMD directory listing.

Generated dependency files inside `node_modules` are represented by the directory name rather than expanded individually.

```text
polling system/
│
├── .aistudio/
│   └── artifacts/
│       └── brain/
│           └── 2ef221a5-56dd-41f7-8479-c7ff03a5ae27/
│               ├── walkthrough.md
│               └── walkthrough.md.metadata.json
│
├── backend/
│   ├── .env
│   ├── .envcheck.go
│   ├── go.mod
│   ├── go.sum
│   ├── main.go
│   │
│   ├── config/
│   │   ├── config.go
│   │   └── config_test.go
│   │
│   ├── internal/
│   │   ├── auth/
│   │   │   ├── handler.go
│   │   │   ├── service.go
│   │   │   └── service_test.go
│   │   │
│   │   ├── database/
│   │   │   └── mongo.go
│   │   │
│   │   ├── polls/
│   │   │   ├── handler.go
│   │   │   ├── repository.go
│   │   │   ├── service.go
│   │   │   └── service_test.go
│   │   │
│   │   ├── realtime/
│   │   │   ├── hub.go
│   │   │   └── hub_test.go
│   │   │
│   │   ├── redis/
│   │   │   ├── redis.go
│   │   │   └── redis_test.go
│   │   │
│   │   ├── users/
│   │   │   └── repository.go
│   │   │
│   │   └── votes/
│   │       ├── handler.go
│   │       ├── repository.go
│   │       ├── service.go
│   │       └── service_test.go
│   │
│   ├── middleware/
│   │   ├── auth.go
│   │   ├── cors.go
│   │   ├── middleware_test.go
│   │   └── ratelimit.go
│   │
│   ├── models/
│   │   ├── poll.go
│   │   ├── user.go
│   │   └── vote.go
│   │
│   ├── routes/
│   │   └── routes.go
│   │
│   ├── tests/
│   │   └── polling_test.go
│   │
│   └── utils/
│       └── response.go
│
├── data/
│   └── quorum.db.json
│
├── docs/
│   ├── ARCHITECTURE.md
│   │
│   └── Quorum-Project-Documentation/
│       ├── 01-Software-Installation.md
│       ├── 02-Browser-and-VS-Code-Extensions.md
│       ├── 03-Project-Overview-and-Demonstration.md
│       ├── 04-Problem-Statement-and-Solution.md
│       ├── 05-Complete-Project-Structure.md
│       └── 06-Development-Integration-and-Testing.md
│
├── node_modules/
│   └── Installed Node.js dependencies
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
├── src/
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   │
│   ├── assets/
│   │   └── images/
│   │       └── hero_polling_studio_1797182211184.jpg
│   │
│   ├── components/
│   │   ├── ConfirmModal.tsx
│   │   ├── LiveResultsPanel.tsx
│   │   ├── NumberTicker.tsx
│   │   ├── PollForm.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── QuorumLogo.tsx
│   │   ├── StatCard.tsx
│   │   └── Toast.tsx
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── hooks/
│   │   └── useLivePollResults.ts
│   │
│   ├── layouts/
│   │   ├── DashboardLayout.tsx
│   │   └── MarketingLayout.tsx
│   │
│   ├── pages/
│   │   ├── CreatePollPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── EditPollPage.tsx
│   │   ├── LandingPage.tsx
│   │   ├── LiveResultsPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── NotFoundPage.tsx
│   │   ├── PollDetailPage.tsx
│   │   ├── PublicVotePage.tsx
│   │   └── SignupPage.tsx
│   │
│   ├── services/
│   │   └── api.ts
│   │
│   ├── types/
│   │   └── polling.ts
│   │
│   └── utils/
│       ├── realtime.ts
│       └── validation.ts
│
├── tests/
│   ├── api.test.ts
│   └── frontend.test.tsx
│
├── .env.example
├── .env.local
├── .gitignore
├── bun.lock
├── docker-compose.yml
├── Dockerfile.frontend
├── index.html
├── metadata.json
├── nginx.conf
├── package-lock.json
├── package.json
├── project-structure.txt
├── README.md
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

**Figure 1: Complete Quorum Project Directory Structure**

[Insert screenshot of the actual CMD output showing the project folders and files.]

# 4. ROOT-LEVEL FILES

The root directory contains important project configuration files and application entry points.

| File | Description |
|---|---|
| `.env.example` | Example environment configuration file |
| `.env.local` | Local environment configuration |
| `.gitignore` | Specifies files and directories Git should ignore |
| `bun.lock` | Bun dependency lockfile |
| `docker-compose.yml` | Docker Compose configuration |
| `Dockerfile.frontend` | Frontend Docker build instructions |
| `index.html` | Main HTML entry document |
| `metadata.json` | Project metadata |
| `nginx.conf` | Nginx configuration |
| `package-lock.json` | npm dependency lockfile |
| `package.json` | Node.js project metadata, dependencies and scripts |
| `project-structure.txt` | Exported directory listing |
| `README.md` | Project introduction and setup documentation |
| `server.ts` | Node.js server entry point |
| `tsconfig.json` | TypeScript compiler configuration |
| `vite.config.ts` | Vite configuration |

## 4.1 package.json

The `package.json` file contains Node.js project metadata, dependency declarations and available npm scripts.

It is important for installing dependencies and running the configured development commands.

## 4.2 package-lock.json

The `package-lock.json` file records the npm dependency tree and resolved package versions.

It supports reproducible npm installations.

## 4.3 bun.lock

The `bun.lock` file is a dependency lockfile associated with Bun.

It is present alongside the npm lockfile in the project directory.

## 4.4 server.ts

The `server.ts` file is the entry point for the Node.js server.

The inspected server implementation creates an HTTP server, attaches the API application and WebSocket hub, and integrates Vite middleware during development.

In production mode, it serves frontend build files from the `dist` directory.

## 4.5 vite.config.ts

This file contains the Vite configuration used by the frontend development and build environment.

## 4.6 tsconfig.json

This file defines TypeScript compiler configuration for the project.

## 4.7 README.md

The README file provides the main project documentation and information for developers.

## 4.8 docker-compose.yml and Dockerfile.frontend

These files provide container-related configuration for the application.

Their actual build and deployment behavior should be understood from their contents.

## 4.9 nginx.conf

The Nginx configuration file provides web-server or reverse-proxy configuration for the project.

# 5. BACKEND FOLDER STRUCTURE

The `backend` directory contains the Go backend application.

It separates application configuration, internal modules, middleware, data models, routes, tests and utility functions.

## 5.1 Main Backend Files

| File | Description |
|---|---|
| `main.go` | Main Go backend entry point |
| `go.mod` | Go module and dependency declarations |
| `go.sum` | Go dependency checksums |
| `.env` | Backend environment configuration |
| `.envcheck.go` | Environment-checking utility source file |

## 5.2 config Folder

Path:

`backend/config/`

Files:

- `config.go`
- `config_test.go`

This folder contains backend configuration code and its associated test file.

The configuration module is responsible for organizing the application's configuration handling.

## 5.3 internal Folder

Path:

`backend/internal/`

The `internal` directory contains backend application modules.

It includes authentication, database access, poll processing, real-time communication, Redis connectivity, user repository operations and vote processing.

The Go `internal` directory convention also restricts which other Go packages may import its contents.

# 6. BACKEND INTERNAL MODULES

## 6.1 Authentication Module

Path:

`backend/internal/auth/`

Files:

- `handler.go`
- `service.go`
- `service_test.go`

Responsibilities indicated by the module structure:

- Authentication request handling.
- Authentication service operations.
- Authentication-related testing.

## 6.2 Database Module

Path:

`backend/internal/database/`

File:

- `mongo.go`

This file belongs to the MongoDB database integration module.

It provides the backend's database-related implementation.

## 6.3 Polls Module

Path:

`backend/internal/polls/`

Files:

- `handler.go`
- `repository.go`
- `service.go`
- `service_test.go`

Responsibilities:

- Handling poll-related requests.
- Repository operations for poll data.
- Poll service logic.
- Poll service testing.

The separation of handlers, repositories and services helps organize poll-related backend functionality.

## 6.4 Real-Time Module

Path:

`backend/internal/realtime/`

Files:

- `hub.go`
- `hub_test.go`

This module contains the backend real-time hub implementation and its test file.

It supports the WebSocket-related backend functionality.

## 6.5 Redis Module

Path:

`backend/internal/redis/`

Files:

- `redis.go`
- `redis_test.go`

This module contains Redis-compatible service integration and its associated test file.

It is related to the Memurai service used in the local development environment.

## 6.6 Users Module

Path:

`backend/internal/users/`

File:

- `repository.go`

This module contains the user repository implementation.

## 6.7 Votes Module

Path:

`backend/internal/votes/`

Files:

- `handler.go`
- `repository.go`
- `service.go`
- `service_test.go`

Responsibilities:

- Handling voting requests.
- Repository operations for vote data.
- Vote processing.
- Vote service testing.

# 7. OTHER BACKEND FOLDERS

## 7.1 Middleware Folder

Path:

`backend/middleware/`

Files:

- `auth.go`
- `cors.go`
- `middleware_test.go`
- `ratelimit.go`

This folder contains middleware-related source code.

| File | Description |
|---|---|
| `auth.go` | Authentication middleware |
| `cors.go` | Cross-Origin Resource Sharing middleware |
| `middleware_test.go` | Middleware tests |
| `ratelimit.go` | Rate-limiting middleware |

Middleware components are used to process requests before they reach the relevant application handlers.

## 7.2 Models Folder

Path:

`backend/models/`

Files:

- `poll.go`
- `user.go`
- `vote.go`

This folder contains the Go model definitions associated with polls, users and votes.

These models help organize application data structures.

## 7.3 Routes Folder

Path:

`backend/routes/`

File:

- `routes.go`

This file contains backend route configuration.

It is responsible for organizing the application's API routes.

## 7.4 Tests Folder

Path:

`backend/tests/`

File:

- `polling_test.go`

This folder contains the backend polling integration or functional test file.

## 7.5 Utils Folder

Path:

`backend/utils/`

File:

- `response.go`

This folder contains shared response-related utility functionality.

# 8. NODE.JS SERVER FOLDER

Path:

`server/`

The `server` directory contains the Node.js and TypeScript server-side modules.

It is separate from the Go backend directory.

| File | Description |
|---|---|
| `app.ts` | Server application creation and API integration |
| `auth.ts` | Authentication-related server functionality |
| `pubsub.ts` | Publish-subscribe functionality |
| `ratelimit.ts` | Rate-limiting functionality |
| `store.ts` | Application data store functionality |
| `types.ts` | Type definitions |
| `wsHub.ts` | WebSocket hub functionality |

The root-level `server.ts` file imports server modules and starts the HTTP server.

The inspected implementation also integrates Vite middleware during development and serves the frontend build directory in production mode.

# 9. FRONTEND SOURCE FOLDER

Path:

`src/`

The `src` directory contains the main React and TypeScript frontend source code.

It is organized into components, contexts, hooks, layouts, pages, services, types, utilities and assets.

## 9.1 Main Frontend Files

| File | Description |
|---|---|
| `App.tsx` | Main React application component |
| `index.css` | Global CSS styles |
| `main.tsx` | Frontend application entry point |

## 9.2 Assets Folder

Path:

`src/assets/`

Subfolder:

`src/assets/images/`

File:

- `hero_polling_studio_1797182211184.jpg`

This directory contains the image asset listed in the project structure.

## 9.3 Components Folder

Path:

`src/components/`

Files:

| Component | Description |
|---|---|
| `ConfirmModal.tsx` | Confirmation modal component |
| `LiveResultsPanel.tsx` | Live results display component |
| `NumberTicker.tsx` | Number display or ticker component |
| `PollForm.tsx` | Poll form component |
| `ProtectedRoute.tsx` | Protected route component |
| `QuorumLogo.tsx` | Quorum logo component |
| `StatCard.tsx` | Statistics card component |
| `Toast.tsx` | Toast notification component |

The components folder contains reusable interface elements used by the frontend.

## 9.4 Context Folder

Path:

`src/context/`

File:

- `AuthContext.tsx`

This file contains the authentication context implementation.

It provides a shared location for authentication-related frontend state and functionality.

## 9.5 Hooks Folder

Path:

`src/hooks/`

File:

- `useLivePollResults.ts`

This file contains a custom React hook associated with live poll results.

It supports the frontend's real-time results functionality.

## 9.6 Layouts Folder

Path:

`src/layouts/`

Files:

- `DashboardLayout.tsx`
- `MarketingLayout.tsx`

These files contain the dashboard and marketing layout components.

They help organize the visual structure of different frontend sections.

## 9.7 Pages Folder

Path:

`src/pages/`

Files:

| Page | Description |
|---|---|
| `CreatePollPage.tsx` | Poll creation page |
| `DashboardPage.tsx` | Dashboard page |
| `EditPollPage.tsx` | Poll editing page |
| `LandingPage.tsx` | Landing page |
| `LiveResultsPage.tsx` | Live results page |
| `LoginPage.tsx` | Login page |
| `NotFoundPage.tsx` | Page for unavailable routes |
| `PollDetailPage.tsx` | Poll detail page |
| `PublicVotePage.tsx` | Public voting page |
| `SignupPage.tsx` | User registration page |

These files organize the application's main page-level interface components.

## 9.8 Services Folder

Path:

`src/services/`

File:

- `api.ts`

This file contains the frontend API service implementation.

It provides the frontend's API communication layer.

## 9.9 Types Folder

Path:

`src/types/`

File:

- `polling.ts`

This file contains TypeScript types related to polling functionality.

It helps define the data structures used in the frontend.

## 9.10 Utils Folder

Path:

`src/utils/`

Files:

- `realtime.ts`
- `validation.ts`

| File | Description |
|---|---|
| `realtime.ts` | Real-time communication utility functions |
| `validation.ts` | Validation utility functions |

These utilities help organize reusable frontend functionality.

# 10. TESTS FOLDER

Path:

`tests/`

Files:

- `api.test.ts`
- `frontend.test.tsx`

This folder contains the frontend and API test files listed in the directory structure.

| File | Description |
|---|---|
| `api.test.ts` | API-related test file |
| `frontend.test.tsx` | Frontend test file |

These files are separate from the Go backend tests stored under `backend`.

# 11. DATA AND DATABASE FILES

## 11.1 Data Folder

Path:

`data/`

File:

- `quorum.db.json`

This folder contains a JSON data file associated with the local application.

The exact data schema and its relationship to the active MongoDB backend should be confirmed by inspecting the application configuration and source code.

The file name alone does not establish that it is the production database.

# 12. DOCUMENTATION FOLDER

Path:

`docs/`

This folder contains project-level documentation.

## 12.1 Architecture Documentation

File:

`docs/ARCHITECTURE.md`

This file is intended for documenting the project architecture.

## 12.2 Quorum Project Documentation

Path:

`docs/Quorum-Project-Documentation/`

The folder contains six separate project documents:

| No. | File Name | Document Title |
|---|---|---|
| 1 | `01-Software-Installation.md` | Software & Development Tools Installation |
| 2 | `02-Browser-and-VS-Code-Extensions.md` | Browser & VS Code Extensions |
| 3 | `03-Project-Overview-and-Demonstration.md` | Project Overview & Working Demonstration |
| 4 | `04-Problem-Statement-and-Solution.md` | Problem Statement & Solution Design |
| 5 | `05-Complete-Project-Structure.md` | Complete Project Folder Structure |
| 6 | `06-Development-Integration-and-Testing.md` | Development, Integration & Testing |

This directory provides a centralized location for the project's technical documentation.

# 13. DEPENDENCIES AND CONFIGURATION

## 13.1 node_modules Folder

Path:

`node_modules/`

This directory contains installed Node.js packages and their supporting files.

It includes dependencies required by the frontend and Node.js server environment.

The uploaded tree contains a very large number of dependency files. They are not individually reproduced in this document because they are generated or installed package contents rather than the main Quorum source files.

The directory is normally recreated by installing dependencies from the project's package manifest and lockfile.

## 13.2 Environment Configuration

The project contains:

- Root `.env.example`
- Root `.env.local`
- Backend `.env`

These files are used for environment-specific configuration.

Environment files may contain sensitive configuration values. Their contents should not be copied into public documentation or committed to a public source repository.

## 13.3 TypeScript and Vite Configuration

The following files configure the TypeScript and frontend development environment:

- `tsconfig.json`
- `vite.config.ts`

They support the project's TypeScript compilation and Vite development setup.

## 13.4 Container and Web Server Configuration

The project also contains:

- `docker-compose.yml`
- `Dockerfile.frontend`
- `nginx.conf`

These files provide configuration for container-related and web-server deployment workflows.

# 14. PROJECT FOLDER RESPONSIBILITIES

The project uses separate folders to organize different responsibilities.

| Project Area | Main Folder or File | Responsibility |
|---|---|---|
| Frontend | `src/` | User interface and frontend logic |
| Go backend | `backend/` | Main backend application |
| Node.js server | `server/` and `server.ts` | Server application and Vite integration |
| Database data | `data/` | Local JSON data file |
| Tests | `tests/` and `backend/tests/` | Frontend, API and backend testing |
| Documentation | `docs/` | Technical project documents |
| Dependencies | `node_modules/` | Installed Node.js packages |
| Configuration | Root configuration files | Development and deployment settings |

## 14.1 Separation of Responsibilities

The project structure separates the main application responsibilities:

1. Frontend interface and pages are organized under `src`.
2. Go backend functionality is organized under `backend`.
3. Node.js server modules are organized under `server`.
4. Test files are organized in frontend and backend test directories.
5. Documentation is organized under `docs`.
6. Configuration and dependency files are maintained at the project root.

This organization makes it easier to locate application code and understand the overall project layout.

# 15. CONCLUSION

The Quorum Live Polling System uses a modular project folder structure to organize its frontend, backend, server, tests, data and documentation.

The frontend is maintained under the `src` directory, with separate folders for reusable components, pages, layouts, services, hooks, contexts, types and utilities.

The Go backend is maintained under the `backend` directory, with separate modules for authentication, polls, users, votes, database connectivity, Redis connectivity, middleware, routes and models.

The additional Node.js server modules are maintained under the `server` directory, while root-level configuration files support the development and deployment environment.

The directory structure provides a clear overview of the application's organization and helps developers understand where important source files and configuration files are maintained.

---

**END OF DOCUMENT 5**

**Project:** Quorum – Live Polling System  
**Document:** Complete Project Folder Structure  
**Source:** Windows CMD `tree /f` output supplied for the Quorum project