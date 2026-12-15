# QUORUM
## DOCUMENT 4 — PROBLEM STATEMENT & SOLUTION DESIGN

**Project Name:** Quorum – Live Polling System  
**Document Type:** Problem Statement and System Design Report  
**Application Type:** Web-Based Live Polling System

---

# TABLE OF CONTENTS

1. Introduction
2. Background of the Project
3. Problem Statement
4. Existing System
5. Limitations of the Existing System
6. Proposed System
7. Project Objectives
8. Scope of the Project
9. System Requirements
10. Functional Requirements
11. Non-Functional Requirements
12. System Architecture
13. Module Description
14. Data Flow and Application Workflow
15. Database and Data Management Design
16. Real-Time Communication Design
17. Security Considerations
18. Advantages of the Proposed System
19. Feasibility Study
20. Future Enhancements
21. Conclusion

---

# 1. INTRODUCTION

In modern organizations, educational institutions and online communities, collecting opinions and making group decisions are common activities.

Traditional polling methods may require manual response collection, separate communication channels and additional effort to calculate results. These processes can become difficult to manage when multiple participants are involved.

Quorum – Live Polling System is proposed as a web-based application to simplify the process of creating polls, collecting votes and displaying results.

The system uses a frontend application connected to a backend service. It supports authentication, poll management, vote processing, result retrieval and real-time communication.

This document explains the problem addressed by Quorum and describes the proposed system design, requirements, modules, architecture and operational workflow.

# 2. BACKGROUND OF THE PROJECT

Polling is a method of collecting opinions or choices from a group of participants.

It can be used in classrooms, organizations, meetings, events and online communities.

As digital communication becomes more common, web-based polling applications provide a convenient way to collect responses without relying entirely on manual processes.

The Quorum project focuses on developing a centralized polling platform with backend validation and real-time communication.

The system combines frontend interaction, backend processing, database storage and WebSocket communication to support polling operations.

# 3. PROBLEM STATEMENT

Traditional polling methods can involve manual collection of responses, separate communication channels and delayed result preparation.

When polling activities are managed manually or through disconnected tools, it may become difficult to organize poll information, track submitted votes, prevent repeated submissions and communicate updated results.

There is a need for a centralized web-based system that allows users to participate in polls and enables the application to process and retrieve voting information efficiently.

**Problem Statement:**

To design and develop a web-based Live Polling System that provides user authentication, poll creation and management, vote submission, duplicate-vote prevention, result retrieval and real-time communication through a centralized application.

# 4. EXISTING SYSTEM

In a traditional polling process, organizers may collect responses through paper forms, messages, spreadsheets or separate online tools.

The collected information may then need to be organized and calculated manually or through separate applications.

The existing approach varies depending on the organization and tools being used. Therefore, the following describes common limitations of manual or disconnected polling workflows rather than a claim about every existing polling product.

## 4.1 Common Existing Approaches

1. Paper-based voting.
2. Manual response collection.
3. Polling through messaging applications.
4. Spreadsheet-based response management.
5. Separate tools for collecting and calculating results.

## 4.2 Limitations of Traditional Approaches

- Responses may be distributed across multiple locations.
- Manual result calculation may require additional time.
- Duplicate submissions can be difficult to identify.
- Poll information may not be centrally managed.
- Participants may not receive updated results immediately.
- Poll status management may require manual coordination.

# 5. LIMITATIONS OF THE EXISTING SYSTEM

The common limitations that motivate the development of Quorum include:

## 5.1 Manual Processing

Manual response collection and result preparation can require additional effort.

## 5.2 Delayed Results

Participants may need to wait until responses are collected and processed before results become available.

## 5.3 Duplicate Responses

Without appropriate validation, a participant may submit more than one response.

## 5.4 Disconnected Information

Poll details, participant responses and results may be maintained in different locations.

## 5.5 Limited Real-Time Communication

Traditional polling workflows may not automatically communicate changes to all connected participants.

# 6. PROPOSED SYSTEM

Quorum is proposed as a centralized web-based Live Polling System.

It provides an application interface through which users can access polling functionality. The backend processes requests, validates voting operations and communicates with the database.

The system uses WebSocket communication to support real-time poll updates for connected clients.

## 6.1 Proposed Solution

The proposed system includes:

- User registration and authentication.
- Poll creation.
- Poll retrieval.
- Poll updating.
- Vote submission.
- Duplicate-vote prevention.
- Poll result retrieval.
- Poll closing and reopening.
- Poll deletion.
- Real-time WebSocket communication.
- Backend health monitoring.

These operations were verified in backend testing.

## 6.2 How the Proposed System Solves the Problem

| Common Problem | Quorum Solution |
|---|---|
| Manual poll management | Backend-supported poll management |
| Disconnected poll information | Centralized application and database |
| Repeated voting | Duplicate-vote validation |
| Delayed result retrieval | Backend result retrieval |
| Manual poll status handling | Poll closing and reopening operations |
| Delayed update communication | WebSocket-based real-time events |

## 6.3 Proposed System Workflow

1. The user opens the Quorum application.
2. The user accesses the available authentication interface.
3. The frontend communicates with the backend.
4. The backend processes the requested operation.
5. Poll information is retrieved or updated.
6. Participants submit their votes.
7. The backend validates voting requests.
8. Valid votes are recorded.
9. Results can be retrieved.
10. Connected clients can receive poll-related WebSocket events.

# 7. PROJECT OBJECTIVES

The main objectives are:

1. To develop a centralized web-based polling application.
2. To provide a user-friendly frontend.
3. To implement user registration and login.
4. To provide poll management operations.
5. To support participant voting.
6. To prevent duplicate voting.
7. To retrieve and display poll results.
8. To support poll closing and reopening.
9. To provide real-time communication.
10. To store application information in MongoDB.
11. To separate frontend and backend responsibilities.
12. To verify backend connectivity and application operations.

# 8. SCOPE OF THE PROJECT

## 8.1 Included Scope

The verified backend implementation includes:

- User registration.
- User login.
- Poll creation.
- Poll updating.
- Public poll retrieval.
- Vote submission.
- Duplicate-vote prevention.
- Results retrieval.
- Poll closing.
- Poll reopening.
- Poll deletion.
- WebSocket snapshots and voting events.
- Backend health checks.

## 8.2 Intended Users

The system is designed for people who need to participate in or manage polling activities.

Potential user groups include:

- Students.
- Teachers.
- Meeting participants.
- Team members.
- Event organizers.
- Online communities.

These are intended application audiences, not confirmed registered user categories or implemented role types.

## 8.3 Scope Boundaries

This document does not claim that features such as advanced analytics, downloadable reports, administrator role hierarchies or third-party integrations have been implemented.

Such features can be considered future enhancements.

# 9. SYSTEM REQUIREMENTS

## 9.1 Hardware Requirements

The application can be developed and tested on a computer that meets the following general requirements.

| Component | Requirement |
|---|---|
| Processor | Modern 64-bit processor |
| RAM | 8 GB or more recommended |
| Storage | Sufficient free storage for application files and database |
| Network | Internet or local network access as required |
| Display | Standard desktop or laptop display |

These are general recommended requirements, not measured minimum requirements.

## 9.2 Software Requirements

| Software | Role |
|---|---|
| Windows | Development operating system |
| Visual Studio Code | Source-code editor |
| Google Chrome | Browser and testing |
| Go | Backend development |
| Node.js | JavaScript runtime |
| React | Frontend development |
| TypeScript | Type-safe development |
| Vite | Frontend development tooling |
| MongoDB | Database |
| Memurai | Redis-compatible supporting service |

Detailed installation information is provided in Document 1.

# 10. FUNCTIONAL REQUIREMENTS

Functional requirements describe the operations that the system must perform.

## 10.1 Authentication Requirements

- The system must support user registration.
- The system must support user login.
- The backend must process authentication requests.
- Authenticated requests must support Bearer token authorization.

## 10.2 Poll Management Requirements

- The system must support poll creation.
- The system must support poll retrieval.
- The system must support poll updates.
- The system must support poll deletion.
- The system must support poll closing.
- The system must support poll reopening.

## 10.3 Voting Requirements

- Participants must be able to submit votes through the supported voting operation.
- The backend must validate voting requests.
- The system must prevent duplicate voting according to its implemented participant validation.
- The system must return the result of the voting operation.

## 10.4 Results Requirements

- The system must support poll result retrieval.
- The backend must provide result information.
- The frontend must be able to display the returned result data.

## 10.5 Real-Time Requirements

- The backend must support WebSocket connections for polls.
- The system must provide an initial snapshot to connected clients.
- The system must support voting-related events.
- Connected clients must be able to receive supported real-time updates.

# 11. NON-FUNCTIONAL REQUIREMENTS

Non-functional requirements describe the quality characteristics expected from the system.

## 11.1 Performance

The system should process user requests efficiently and return responses within a reasonable time under normal operating conditions.

## 11.2 Reliability

The backend should handle supported operations consistently and provide appropriate responses when requests fail.

## 11.3 Security

Authentication information and protected operations should be handled securely.

## 11.4 Usability

The frontend should provide a clear interface that allows users to understand and perform polling operations.

## 11.5 Maintainability

The frontend, backend and database responsibilities should be organized to support future maintenance.

## 11.6 Scalability

The application architecture should allow future improvements to support additional users and polling activities.

## 11.7 Availability

The application should provide access when its frontend, backend and required supporting services are operating correctly.

These are design expectations. They should not be interpreted as results of formal load, security or availability testing.

# 12. SYSTEM ARCHITECTURE

## 12.1 Architecture Description

Quorum follows a client-server architecture.

The React frontend runs in a browser and communicates with the Go backend through HTTP APIs.

The backend processes requests and communicates with MongoDB and the Redis-compatible Memurai service.

WebSocket connections provide a separate communication channel for real-time poll events.

## 12.2 Architecture Diagram

```text
                 USERS / PARTICIPANTS
                          |
                          v
                    WEB BROWSER
                    GOOGLE CHROME
                          |
                          v
                REACT + TYPESCRIPT UI
                          |
              +-----------+-----------+
              |                       |
              v                       v
          REST API              WEBSOCKET
              |                       |
              +-----------+-----------+
                          |
                          v
                   GO BACKEND
                   PORT 8080
                          |
              +-----------+-----------+
              |                       |
              v                       v
           MONGODB                 MEMURAI
           DATABASE             REDIS-COMPATIBLE
            quorum                 PORT 6379
```

**Figure 1: Proposed Quorum System Architecture**

## 12.3 Frontend Design

The frontend is developed using React and TypeScript.

Its responsibilities include:

- Displaying application pages.
- Collecting user input.
- Sending API requests.
- Displaying poll information.
- Displaying operation responses.
- Handling real-time updates.

## 12.4 Backend Design

The Go backend manages the main application operations.

Its responsibilities include:

- Authentication processing.
- Poll management.
- Vote validation.
- Results retrieval.
- Database communication.
- WebSocket event handling.
- Health-check operations.

## 12.5 Database Design

MongoDB provides persistent data storage.

The local project configuration uses the database name `quorum`.

Memurai provides Redis-compatible supporting functionality.

# 13. MODULE DESCRIPTION

The Quorum application is organized around the following functional modules.

## 13.1 Authentication Module

The authentication module manages registration and login requests.

### Operations

1. Receive authentication information.
2. Process the request.
3. Validate the required information.
4. Return an appropriate response.
5. Support token-based authorization for authenticated requests.

## 13.2 Poll Management Module

The poll management module manages poll information.

### Operations

- Create poll.
- Retrieve poll.
- Update poll.
- Close poll.
- Reopen poll.
- Delete poll.

## 13.3 Voting Module

The voting module processes participant votes.

### Operations

1. Receive a voting request.
2. Validate the request.
3. Check participant voting eligibility.
4. Prevent duplicate voting.
5. Record a valid vote.
6. Return the operation response.

## 13.4 Results Module

The results module retrieves information about recorded votes.

### Operations

- Receive a results request.
- Retrieve the poll result information.
- Return the result data.
- Allow the frontend to display the information.

## 13.5 Real-Time Communication Module

The real-time communication module uses WebSocket.

### Operations

- Accept supported poll WebSocket connections.
- Provide an initial snapshot.
- Support voting-related events.
- Communicate updates to connected clients.

## 13.6 Health Monitoring Module

The backend provides a health endpoint for checking the status of the application and its supporting services.

The verified health response included:

- Overall status: `ok`.
- MongoDB: `up`.
- Redis: `up`.

# 14. DATA FLOW AND APPLICATION WORKFLOW

## 14.1 General Data Flow

```text
USER
 |
 v
FRONTEND APPLICATION
 |
 v
HTTP REQUEST / WEBSOCKET
 |
 v
GO BACKEND
 |
 v
REQUEST VALIDATION
 |
 v
APPLICATION PROCESSING
 |
 v
DATABASE / SUPPORTING SERVICE
 |
 v
BACKEND RESPONSE
 |
 v
FRONTEND UPDATE
 |
 v
USER
```

**Figure 2: General Data Flow Diagram**

## 14.2 Authentication Data Flow

1. The user submits registration or login information.
2. The frontend sends the authentication request.
3. The backend processes the request.
4. The backend returns the authentication response.
5. The frontend handles the response.

## 14.3 Poll Creation Data Flow

1. A poll creation request is submitted.
2. The frontend sends the request to the backend.
3. The backend processes the poll information.
4. The poll is stored using the database layer.
5. The backend returns the result.
6. The frontend displays the response.

## 14.4 Voting Data Flow

1. A participant selects a poll option.
2. The frontend submits the voting request.
3. The backend validates the request.
4. The backend checks duplicate-voting conditions.
5. A valid vote is recorded.
6. The backend returns the result.
7. Supported real-time events are sent to connected clients.

## 14.5 Results Data Flow

1. A results request is received.
2. The backend retrieves the relevant poll information.
3. The backend returns the result data.
4. The frontend processes the response.
5. The results are displayed.

# 15. DATABASE AND DATA MANAGEMENT DESIGN

## 15.1 MongoDB

MongoDB is the primary database used in the project.

Verified local configuration:

| Property | Configuration |
|---|---|
| Database Name | quorum |
| Connection URI | mongodb://127.0.0.1:27017 |
| Service Name | MongoDB |
| Service Status | Running |

The database stores application information required by the backend.

The exact collection names, document schemas, indexes and relationships should be documented from the actual database implementation rather than assumed.

## 15.2 Memurai

Memurai provides Redis-compatible functionality.

Verified configuration:

| Property | Configuration |
|---|---|
| Service | Memurai |
| Version | 4.3.2 |
| Port | 6379 |
| Service Status | Running |

Its exact data structures and application usage should be described from the backend implementation.

## 15.3 Data Validation

The backend validates supported operations before processing them.

For voting, duplicate-vote prevention was verified during testing.

# 16. REAL-TIME COMMUNICATION DESIGN

## 16.1 Introduction

Real-time communication enables connected clients to receive information without repeatedly requesting the same data through separate HTTP requests.

Quorum uses WebSocket communication for poll-related updates.

## 16.2 WebSocket Endpoint Structure

The tested endpoint structure is:

```text
ws://localhost:8080/api/ws/polls/<POLL_ID>
```

## 16.3 WebSocket Events

The following events were verified during backend testing:

| Event | Description |
|---|---|
| Initial snapshot | Provides initial poll information |
| vote.recorded | Indicates a recorded voting event |

## 16.4 Real-Time Workflow

```text
PARTICIPANT
     |
     v
SUBMITS VOTE
     |
     v
GO BACKEND VALIDATES
     |
     v
VOTE IS RECORDED
     |
     v
WEBSOCKET EVENT
     |
     v
CONNECTED CLIENTS
     |
     v
FRONTEND HANDLES UPDATE
```

**Figure 3: Real-Time Communication Flow**

# 17. SECURITY CONSIDERATIONS

Security is an important consideration for applications that manage user accounts and voting operations.

The following design considerations apply to Quorum.

## 17.1 Authentication

The backend supports user registration and login.

## 17.2 Token-Based Authorization

Authenticated requests use JWT Bearer token authorization.

## 17.3 Request Validation

The backend should validate incoming requests before processing operations.

## 17.4 Duplicate-Vote Prevention

The backend includes duplicate-vote prevention, which was verified during functional testing.

## 17.5 Secret Management

Authentication secrets and tokens must not be exposed in source repositories, screenshots or public documentation.

## 17.6 Production Security

Before production deployment, the application should undergo additional security review, including HTTPS configuration, secret management, authorization testing and input validation review.

# 18. ADVANTAGES OF THE PROPOSED SYSTEM

1. Centralized poll management.
2. Browser-based access.
3. Authentication support.
4. Poll creation and updating.
5. Voting functionality.
6. Duplicate-vote prevention.
7. Poll result retrieval.
8. Poll closing and reopening.
9. Real-time WebSocket communication.
10. Database-backed information management.
11. Separate frontend and backend responsibilities.
12. Backend health monitoring.

# 19. FEASIBILITY STUDY

A feasibility study examines whether a proposed system can be developed and operated using available resources.

## 19.1 Technical Feasibility

The project uses established development technologies such as React, TypeScript, Go, MongoDB and WebSocket.

The backend services and major backend operations were successfully tested in the local development environment.

This supports the technical feasibility of the implemented solution.

## 19.2 Operational Feasibility

The application is designed to be accessed through a web browser.

Users can interact with the application without requiring a separate desktop installation.

## 19.3 Economic Feasibility

The project uses widely available development technologies and local development tools.

The actual cost of production hosting, infrastructure and maintenance would depend on the final deployment arrangement.

## 19.4 Development Feasibility

The project is divided into frontend, backend, database and real-time communication responsibilities.

This separation supports development, testing and future maintenance.

# 20. FUTURE ENHANCEMENTS

The following features can be considered for future development, depending on project requirements:

1. Advanced poll analytics.
2. Downloadable poll reports.
3. Additional result visualization.
4. More detailed administrative controls.
5. Improved accessibility.
6. Enhanced responsive layouts.
7. Automated end-to-end testing.
8. Production deployment.
9. Performance and load testing.
10. Additional monitoring and reporting capabilities.

These are proposed enhancements and should not be presented as completed features.

# 21. CONCLUSION

Quorum – Live Polling System is designed to provide a centralized web-based platform for managing polls and collecting votes.

The project addresses common difficulties associated with manual or disconnected polling workflows by introducing authentication, poll management, vote validation, result retrieval and real-time communication.

The proposed architecture separates frontend and backend responsibilities and uses MongoDB for persistent storage. WebSocket communication supports real-time poll events.

Backend testing verified the major authentication, poll management, voting, results and lifecycle operations. The system also successfully passed its backend health checks with MongoDB and Redis-compatible services available.

The project provides a foundation for a modern polling application and can be extended with additional analytics, reporting, security and deployment capabilities.

---

**END OF DOCUMENT 4**

**Project:** Quorum – Live Polling System  
**Document:** Problem Statement & Solution Design