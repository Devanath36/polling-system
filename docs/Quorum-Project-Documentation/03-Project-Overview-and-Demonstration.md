# QUORUM
## DOCUMENT 3 — PROJECT OVERVIEW & WORKING DEMONSTRATION

**Project Name:** Quorum – Live Polling System  
**Document Type:** Project Overview and Application Demonstration Report  
**Frontend:** React, TypeScript, Vite and Tailwind CSS  
**Backend:** Go and Node.js/Express  
**Database:** MongoDB  
**Real-Time Support:** WebSocket  
**Caching and Supporting Service:** Memurai (Redis-compatible)

---

# TABLE OF CONTENTS

1. Introduction
2. Project Overview
3. Problem Statement
4. Project Objectives
5. Proposed System
6. Technology Stack
7. System Architecture
8. Major Modules and Features
9. Application Workflow
10. Backend and Frontend Communication
11. Database and Real-Time Functionality
12. Working Demonstration
13. Testing and Verification
14. Screenshots and Evidence
15. Advantages and Applications
16. Limitations and Future Enhancements
17. Conclusion

---

# 1. INTRODUCTION

Quorum is a web-based Live Polling System designed to allow users to participate in polls and view voting results. The system combines a web-based frontend with a backend service that manages authentication, polls, votes and results.

The application uses a React-based frontend and a Go backend. MongoDB is used for data storage, while Memurai provides Redis-compatible supporting functionality. WebSocket communication is used to support real-time poll updates.

The main purpose of Quorum is to provide an interactive polling environment in which poll information and voting results can be handled through a web application.

This document describes the project, its technology stack, system architecture, major features and working demonstration.

# 2. PROJECT OVERVIEW

## 2.1 Project Description

Quorum is a web application developed to support online polling and voting.

Users can access available polls, submit votes and view poll results. Poll management operations are handled through backend APIs, while real-time communication allows connected clients to receive poll updates.

The application separates frontend responsibilities from backend processing. The frontend provides the user interface, while the backend handles application logic, authentication, database operations and real-time communication.

## 2.2 Project Name

**Quorum – Live Polling System**

The name Quorum represents participation and collective decision-making.

## 2.3 Project Type

- Web-based application.
- Live polling and voting system.
- Client-server architecture.
- REST API-based backend.
- WebSocket-enabled real-time communication.

## 2.4 Project Purpose

The purpose of Quorum is to provide a centralized online platform for creating and managing polls, collecting votes and displaying voting results.

The system aims to make polling activities accessible through a browser-based interface while supporting backend validation and real-time updates.

# 3. PROBLEM STATEMENT

Traditional polling methods may involve manual collection of responses, separate communication channels and delayed result preparation.

These methods can make it difficult to manage poll information, prevent repeated voting and communicate updated results efficiently.

A web-based polling application can help organize these activities in one system.

The Quorum project addresses the need for an application that can:

- Manage poll information through a centralized backend.
- Allow users to participate in available polls.
- Record and validate submitted votes.
- Prevent duplicate voting where supported by the application.
- Retrieve and display poll results.
- Communicate poll updates to connected clients in real time.

# 4. PROJECT OBJECTIVES

The main objectives of the Quorum Live Polling System are:

1. To develop a browser-based polling application.
2. To provide a user interface for interacting with polls.
3. To implement user authentication.
4. To support poll creation and management.
5. To allow participants to submit votes.
6. To prevent duplicate votes.
7. To retrieve and display poll results.
8. To support poll closing and reopening.
9. To provide real-time updates through WebSocket communication.
10. To store application data using MongoDB.
11. To organize frontend and backend responsibilities separately.
12. To provide health-check functionality for backend services.

# 5. PROPOSED SYSTEM

The proposed system is a web-based polling platform that connects users to a backend service through API communication.

The frontend is responsible for displaying the application interface and collecting user interactions.

The Go backend processes requests, validates operations and communicates with MongoDB and Memurai.

WebSocket communication supports real-time updates for connected clients.

## 5.1 Main Functions

The system supports the following verified backend operations:

- User registration.
- User login.
- Poll creation.
- Poll updating.
- Poll retrieval.
- Vote submission.
- Duplicate-vote prevention.
- Poll result retrieval.
- Poll closing.
- Poll reopening.
- Poll deletion.
- Real-time WebSocket updates.

## 5.2 Expected System Output

The application is designed to provide:

- Authentication responses.
- Poll information.
- Voting responses.
- Updated poll results.
- Poll status information.
- Real-time events for connected clients.
- Backend health information.

# 6. TECHNOLOGY STACK

The Quorum project uses the following technologies.

## 6.1 Frontend Technologies

| Technology | Purpose |
|---|---|
| React 19 | Building the user interface |
| TypeScript | Type-safe application development |
| Vite | Frontend development and build tooling |
| Tailwind CSS | Styling and layout |
| React Router | Frontend navigation |

### React

React is a JavaScript library used to develop component-based user interfaces.

In Quorum, it provides the frontend structure and interactive application components.

### TypeScript

TypeScript adds static typing to JavaScript.

It helps organize application data, functions and component properties.

### Vite

Vite provides the frontend development and build environment.

It supports fast development workflows and serves the frontend during development.

### Tailwind CSS

Tailwind CSS provides utility classes for styling the application interface.

### React Router

React Router supports navigation between frontend routes.

## 6.2 Backend Technologies

| Technology | Purpose |
|---|---|
| Go | Main backend application |
| Node.js | JavaScript runtime for the frontend development server |
| Express | HTTP server and frontend development integration |
| WebSocket | Real-time communication |

### Go

Go is used to implement the main backend service.

It handles application operations, API requests, authentication-related processing, database communication and WebSocket support.

### Node.js and Express

Node.js provides the runtime for the JavaScript server.

Express is used by the project's server integration, which also runs the Vite frontend development middleware.

The frontend development server listens on port 3000.

The Go backend listens on port 8080.

## 6.3 Database and Supporting Technologies

| Technology | Purpose |
|---|---|
| MongoDB | Application data storage |
| Memurai Developer | Redis-compatible supporting service |
| WebSocket | Real-time poll communication |

### MongoDB

MongoDB is the database used by Quorum.

The local database name configured for the project is `quorum`.

### Memurai

Memurai provides Redis-compatible functionality and runs as a Windows service.

It is configured to use port `6379`.

### WebSocket

WebSocket provides two-way communication between connected clients and the backend.

It supports the delivery of real-time poll events.

# 7. SYSTEM ARCHITECTURE

## 7.1 Architecture Overview

Quorum follows a client-server architecture.

The frontend communicates with the backend through HTTP API requests. The backend processes requests and interacts with the database and supporting services.

A separate WebSocket connection is used for real-time updates.

## 7.2 Architecture Diagram

```text
                 USER / PARTICIPANT
                         |
                         |
                  Google Chrome
                         |
                         |
              React + TypeScript UI
                         |
                         |
                  HTTP REST API
                         |
                         v
                GO BACKEND SERVER
                    Port 8080
                         |
             +-----------+-----------+
             |           |           |
             v           v           v
         Authentication  Polls     WebSocket
             |           |           |
             |           |           |
             +-----------+-----------+
                         |
                         v
                      MongoDB
                    Database
                     quorum
                         |
                         |
                   Memurai Service
                    Port 6379
```

**Figure 1: Quorum System Architecture**

[Insert a professionally prepared architecture diagram based on the verified project structure.]

## 7.3 Frontend Layer

The frontend layer provides the browser-based user interface.

Its responsibilities include:

- Displaying application pages.
- Collecting user input.
- Communicating with backend APIs.
- Displaying poll information.
- Displaying voting results.
- Receiving real-time updates.

## 7.4 Backend Layer

The Go backend handles application processing.

Its responsibilities include:

- Authentication operations.
- Poll management.
- Vote processing.
- Result retrieval.
- Database operations.
- Request validation.
- WebSocket communication.

## 7.5 Data Layer

MongoDB stores the application's persistent data.

Memurai provides a Redis-compatible supporting service for backend operations.

# 8. MAJOR MODULES AND FEATURES

## 8.1 Authentication Module

The authentication module provides user registration and login functionality.

### Main Operations

- Register a user.
- Authenticate a user.
- Generate an authentication token.
- Support authenticated API requests.

The backend uses JWT-based authentication.

Authenticated API requests use the Bearer token authorization mechanism.

**Figure 2: Authentication Interface**

[Insert screenshot of the actual registration or login page.]

## 8.2 Poll Management Module

The poll management module handles poll-related operations.

### Main Operations

- Create a poll.
- Retrieve poll information.
- Update poll information.
- Close a poll.
- Reopen a poll.
- Delete a poll.

The backend provides API endpoints for these operations.

**Figure 3: Poll Management Interface**

[Insert screenshot of the actual poll management page.]

## 8.3 Voting Module

The voting module allows participants to submit their choices for available polls.

### Main Functions

- Retrieve poll information.
- Submit a vote.
- Validate voting requests.
- Prevent duplicate voting.
- Return the voting operation result.

Duplicate-vote prevention was verified during backend testing.

**Figure 4: Voting Interface**

[Insert screenshot of an actual poll and voting interface.]

## 8.4 Results Module

The results module retrieves poll voting results.

### Main Functions

- Request poll results.
- Retrieve recorded voting information.
- Provide result data to the frontend.
- Support updated results after voting activity.

**Figure 5: Poll Results Interface**

[Insert screenshot of the actual results display.]

## 8.5 Real-Time Communication Module

The real-time communication module uses WebSocket connections.

It enables connected clients to receive poll-related events without relying exclusively on repeated HTTP requests.

Verified WebSocket events include:

- Initial snapshot.
- `vote.recorded`.

The backend was tested by connecting to a poll WebSocket endpoint and receiving a snapshot and vote event.

**Figure 6: Real-Time Poll Update**

[Insert screenshot showing an actual WebSocket connection and received messages.]

## 8.6 Poll Lifecycle Management

The backend supports a poll lifecycle consisting of:

1. Poll creation.
2. Poll retrieval.
3. Poll updating.
4. Voting.
5. Result retrieval.
6. Poll closing.
7. Poll reopening.
8. Poll deletion.

These operations were included in the backend lifecycle verification.

# 9. APPLICATION WORKFLOW

## 9.1 General Workflow

The general application workflow is:

1. The user opens the Quorum web application.
2. The frontend displays the available application interface.
3. The user performs an application action.
4. The frontend sends the required request to the backend.
5. The backend validates and processes the request.
6. The backend communicates with MongoDB or supporting services when required.
7. The backend returns a response.
8. The frontend processes the response.
9. Updated information is displayed to the user.

## 9.2 Authentication Workflow

```text
User
 |
 v
Open Login Page
 |
 v
Enter Credentials
 |
 v
Frontend Sends Login Request
 |
 v
Go Backend Validates Request
 |
 v
Authentication Response
 |
 v
Frontend Handles Response
```

## 9.3 Voting Workflow

```text
Participant
 |
 v
Open Poll
 |
 v
Retrieve Poll Information
 |
 v
Select Voting Option
 |
 v
Submit Vote
 |
 v
Backend Validates Vote
 |
 v
Check Duplicate Voting
 |
 v
Record Valid Vote
 |
 v
Return Response
 |
 v
Update Poll Results
 |
 v
Notify Connected Clients
```

**Figure 7: Quorum Voting Workflow**

[Insert a professionally prepared workflow diagram.]

## 9.4 Real-Time Update Workflow

```text
Participant Submits Vote
          |
          v
     Go Backend
          |
          v
     Vote Recorded
          |
          v
    WebSocket Hub
          |
          v
Connected Clients Receive Event
          |
          v
    Frontend Updates
```

# 10. BACKEND AND FRONTEND COMMUNICATION

## 10.1 REST API Communication

The frontend communicates with the backend through HTTP requests.

The frontend API service uses the configured API base URL:

```text
http://localhost:8080/api
```

The backend listens on port `8080`.

The frontend development server listens on port `3000`.

## 10.2 Authentication Headers

Authenticated API requests use Bearer token authorization.

Example header format:

```http
Authorization: Bearer <JWT_TOKEN>
```

The actual token must remain private and must not be included in screenshots or documentation.

## 10.3 API Operation Categories

The verified backend supports these API operation categories:

| Category | Operations |
|---|---|
| Authentication | Register and login |
| Poll management | Create, retrieve, update and delete |
| Poll lifecycle | Close and reopen |
| Voting | Submit vote and prevent duplicates |
| Results | Retrieve poll results |
| Real-time | WebSocket connection and events |
| Health | Backend service health check |

Actual endpoint paths and request/response schemas should be copied from the project's API implementation before adding a complete API reference.

# 11. DATABASE AND REAL-TIME FUNCTIONALITY

## 11.1 MongoDB Database

MongoDB is used for persistent application data.

Verified local configuration:

| Configuration | Value |
|---|---|
| Database | quorum |
| MongoDB URI | mongodb://127.0.0.1:27017 |
| Service | MongoDB |
| Service Status | Running |

## 11.2 Memurai Service

Memurai is used as a Redis-compatible supporting service.

Verified configuration:

| Configuration | Value |
|---|---|
| Service Name | Memurai |
| Version | 4.3.2 |
| Port | 6379 |
| Service Status | Running |

## 11.3 Backend Health Check

The backend health endpoint was tested successfully.

Verified result:

- HTTP status: 200
- Overall status: `ok`
- MongoDB status: `up`
- Redis status: `up`

This confirms that both supporting services were available to the backend during the health check.

## 11.4 WebSocket Communication

The backend WebSocket endpoint follows this structure:

```text
ws://localhost:8080/api/ws/polls/<POLL_ID>
```

A successful test connection returned an initial snapshot and a `vote.recorded` event.

This demonstrates that the backend WebSocket communication was functioning during the test.

# 12. WORKING DEMONSTRATION

This chapter provides a demonstration sequence for presenting the Quorum application.

Use the actual running application and replace the screenshot placeholders with genuine screenshots.

## 12.1 Starting the Backend

Open PowerShell or the VS Code integrated terminal.

Navigate to the backend folder:

```powershell
cd "C:\Users\devan\polling system\backend"
```

Start the Go backend using the project's configured startup command.

The backend should listen on:

```text
http://localhost:8080
```

**Figure 8: Go Backend Running**

[Insert screenshot showing the backend startup output.]

## 12.2 Starting the Frontend

Open another terminal.

Navigate to the project root:

```powershell
cd "C:\Users\devan\polling system"
```

Start the frontend development server:

```powershell
npm run dev
```

The frontend server listens on:

```text
http://localhost:3000
```

**Figure 9: Frontend Development Server Running**

[Insert screenshot showing the frontend startup output.]

## 12.3 Opening the Application

1. Open Google Chrome.
2. Enter `http://localhost:3000`.
3. Wait for the Quorum application to load.
4. Capture the application's initial page.

**Figure 10: Quorum Application Home Page**

[Insert actual application screenshot.]

## 12.4 Demonstrating Authentication

1. Open the registration or login interface.
2. Enter the required test credentials.
3. Submit the form.
4. Observe the application's response.
5. Capture the successful result only after it has been verified.

**Figure 11: Authentication Demonstration**

[Insert actual screenshot.]

## 12.5 Demonstrating Poll Management

1. Open the poll management interface.
2. Create a test poll if the interface supports it.
3. Enter the required poll information.
4. Submit the poll.
5. Verify that the poll is created.
6. Capture the resulting poll display.

**Figure 12: Poll Creation Demonstration**

[Insert actual screenshot.]

## 12.6 Demonstrating Voting

1. Open an available test poll.
2. Select a voting option.
3. Submit the vote.
4. Observe the backend response.
5. Verify that the vote is recorded.
6. Attempt another vote using the same participant identity to demonstrate duplicate-vote prevention, where supported by the interface.

**Figure 13: Voting Demonstration**

[Insert actual screenshot.]

## 12.7 Demonstrating Poll Results

1. Open the results interface.
2. Retrieve the poll results.
3. Observe the recorded voting information.
4. Capture the displayed results.

**Figure 14: Poll Results Demonstration**

[Insert actual screenshot.]

## 12.8 Demonstrating Real-Time Updates

1. Open the same test poll in two browser sessions.
2. Establish the required WebSocket connections.
3. Submit a vote from one session.
4. Inspect the WebSocket activity in Chrome Developer Tools.
5. Verify that the connected session receives the corresponding event.
6. Capture the actual update behavior.

**Figure 15: Real-Time WebSocket Demonstration**

[Insert actual screenshot showing the WebSocket messages.]

## 12.9 Demonstrating Poll Lifecycle Operations

Demonstrate the following operations where the application interface provides them:

- Update a poll.
- Close a poll.
- Reopen a poll.
- Delete a poll.

Capture the actual result of each operation.

**Figure 16: Poll Lifecycle Demonstration**

[Insert actual screenshots.]

# 13. TESTING AND VERIFICATION

## 13.1 Backend Health Verification

The backend health endpoint returned HTTP 200.

Verified service information:

| Component | Result |
|---|---|
| Backend | Running |
| MongoDB | up |
| Redis/Memurai | up |
| Overall Health | ok |

## 13.2 Backend Functional Verification

The following backend operations were tested:

| Test Area | Verification |
|---|---|
| Registration | Successful |
| Login | Successful |
| Poll creation | Successful |
| Poll update | Successful |
| Public poll retrieval | Successful |
| Vote submission | Successful |
| Duplicate-vote prevention | Successful |
| Results retrieval | Successful |
| Poll closing | Successful |
| Poll reopening | Successful |
| Re-voting after reopening | Successful |
| Poll deletion | Successful |

The poll lifecycle test suite completed with **12 out of 12 tests passing**.

The deleted poll was also checked afterward and returned HTTP 404.

## 13.3 WebSocket Verification

The WebSocket test confirmed:

- Connection to the poll WebSocket endpoint.
- Initial snapshot received.
- `vote.recorded` event received.

## 13.4 Important Verification Distinction

The above results describe verified backend tests and service checks.

They should not be interpreted as proof that every frontend screen or every complete browser workflow has passed end-to-end testing.

Frontend login and complete browser-based demonstration should be captured separately when verified.

# 14. SCREENSHOTS AND EVIDENCE

The following screenshots should be collected from the actual application:

| Figure | Screenshot Description |
|---|---|
| 1 | System Architecture |
| 2 | Login or Registration Page |
| 3 | Poll Management Interface |
| 4 | Poll Voting Interface |
| 5 | Poll Results Page |
| 6 | WebSocket Real-Time Updates |
| 7 | Voting Workflow Diagram |
| 8 | Go Backend Running |
| 9 | Frontend Development Server |
| 10 | Quorum Home Page |
| 11 | Authentication Demonstration |
| 12 | Poll Creation |
| 13 | Vote Submission |
| 14 | Poll Results |
| 15 | WebSocket Messages |
| 16 | Poll Lifecycle Operations |
| 17 | Backend Health Verification |

**Important:** All screenshot placeholders must be replaced with actual screenshots. Do not use fabricated application screens, test results or terminal outputs.

# 15. ADVANTAGES AND APPLICATIONS

## 15.1 Advantages

1. Provides a centralized polling application.
2. Supports browser-based access.
3. Separates frontend and backend responsibilities.
4. Supports user authentication.
5. Provides poll management operations.
6. Supports vote submission and duplicate-vote prevention.
7. Provides poll result retrieval.
8. Supports poll closing and reopening.
9. Uses WebSocket for real-time communication.
10. Uses MongoDB for persistent data storage.
11. Provides backend health monitoring.

## 15.2 Potential Applications

The system's polling functionality can be applied to:

- Classroom opinion polls.
- Student feedback collection.
- Team decision-making.
- Event audience polls.
- Online surveys.
- Group discussions.
- General-purpose voting activities.

These are potential use cases, not claims of existing deployments.

# 16. LIMITATIONS AND FUTURE ENHANCEMENTS

The following are possible future enhancements and should not be treated as completed features unless implemented and verified.

## 16.1 Future Enhancements

- More detailed poll analytics.
- Additional result visualization options.
- Exporting poll results.
- Improved accessibility.
- Enhanced administrative reporting.
- More comprehensive automated frontend testing.
- Production deployment and monitoring.
- Additional security and performance testing.

## 16.2 Limitations

The exact limitations of the current frontend and application should be determined through a complete end-to-end review.

Do not list unverified limitations as confirmed project defects.

# 17. CONCLUSION

Quorum is a web-based Live Polling System developed using modern frontend and backend technologies.

The React and TypeScript frontend provides the application interface, while the Go backend manages authentication, poll operations, voting and results. MongoDB provides persistent storage, Memurai supplies Redis-compatible supporting functionality, and WebSocket communication enables real-time poll events.

Backend testing verified the major authentication, poll lifecycle, voting, results and real-time communication operations. The backend health check also confirmed that MongoDB and Redis-compatible services were available.

The project demonstrates the integration of frontend development, backend API processing, database connectivity and real-time communication in a single polling application.

---

# 18. REFERENCES

1. React Documentation – https://react.dev/
2. TypeScript Documentation – https://www.typescriptlang.org/docs/
3. Vite Documentation – https://vite.dev/guide/
4. Tailwind CSS Documentation – https://tailwindcss.com/docs
5. React Router Documentation – https://reactrouter.com/
6. Go Documentation – https://go.dev/doc/
7. MongoDB Documentation – https://www.mongodb.com/docs/
8. WebSocket API – https://developer.mozilla.org/en-US/docs/Web/API/WebSocket
9. Node.js Documentation – https://nodejs.org/docs/
10. Express Documentation – https://expressjs.com/

---

**END OF DOCUMENT 3**

**Project:** Quorum – Live Polling System  
**Document:** Project Overview & Working Demonstration