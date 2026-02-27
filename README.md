# Compliflow - B2B Issue Tracking Platform

Compliflow is a powerful, multi-tenant B2B Issue Tracking and Workflow automation platform. It is designed for strict compliance and SLA oversight, featuring a dynamic configuration engine, irrevocable audit trails, and integrated AI Root Cause analysis.

## 🚀 Features
- **Multi-Tenant Isolation**: Completely siloed issues and users per organization.
- **Dynamic Workflow Engine**: Admins can define custom states (e.g., "Draft", "In Review") and configure transition permission maps based on Role APIs.
- **Visual Workflow Designer**: Integrated `@xyflow/react` (React Flow) interactive canvas for visualizing states and transitions with clean, auto-routing smoothstep edges.
- **Strict Transition Enforcement**: Backend validation ensures users can only execute transitions explicitly permitted for their assigned `roleId`, rejecting invalid jumps with `400 Bad Request`.
- **SLA Tracking Engine**: Cron-based background workers monitor due dates and automatically flag overdue items based on an SLA timer logic.
- **Irrevocable Audit Logs**: Immutable MongoDB schemas track every state transition globally.
- **Real-time Synchronization (WebSockets)**: `socket.io` immediately propagates updates and SLA breaches to the frontend Dashboard across connected users.
- **AI Root Cause Summarization**: Leverages the official Google `@google/genai` library to compress long issue scopes into concise analyses.

---

## 🏗️ Architecture

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, React Router DOM, React Flow (`@xyflow/react`), TailwindCSS, Recharts, Lucide, Socket.io-client |
| **Backend** | NestJS, TypeScript, Mongoose, Passport JWT, `@nestjs/schedule`, `@google/genai` |
| **Database** | MongoDB 8.x |
| **Infrastructure** | Docker Compose (3 containers: `compliflow_ui`, `compliflow_api`, `compliflow_db`) |

### 📊 System Design Diagram

```mermaid
graph LR
    subgraph "Client Layer"
        UI["🖥️ React Portal<br/><i>Vite + TailwindCSS</i>"]
    end

    UI -->|REST API| API
    UI <-->|WebSocket| WS

    subgraph "Backend Layer — NestJS"
        direction TB
        AUTH["🔐 Auth Guard<br/><i>Passport JWT</i>"]
        API["📡 API Controllers<br/><i>Issues · Workflows · Roles · Audit · AI</i>"]
        WS["⚡ EventsGateway<br/><i>Socket.io</i>"]
        SLA["⏱️ SLA Cron Worker<br/><i>@nestjs/schedule</i>"]
        AUDIT["📜 Audit Service<br/><i>Immutable Logs</i>"]
        AI["🤖 AI Service<br/><i>Google Gemini</i>"]

        AUTH -->|Token Validation| API
        API -->|Log Transitions| AUDIT
        API -->|Generate Summary| AI
        SLA -.->|Check Overdue| API
        SLA -.->|Broadcast Breach| WS
        API -.->|Broadcast Updates| WS
    end

    subgraph "Data Layer"
        DB[("🗄️ MongoDB")]
        GEMINI["☁️ Google Gemini API"]
    end

    API --> DB
    AUDIT --> DB
    SLA --> DB
    AI --> GEMINI
```

---

## 💻 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 22+ (for local development only)

### 1. Environment Setup

Copy the sample environment files and fill in your values:

```bash
# Backend
cp backend/env.sample backend/.env

# Frontend
cp frontend/env.sample frontend/.env
```

| File | Key Variables |
|---|---|
| `backend/env.sample` | `PORT`, `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY` |
| `frontend/env.sample` | `VITE_API_URL`, `VITE_WS_URL` |

### 2. Launch with Docker Compose

```bash
docker-compose up --build
```

| Service | URL |
|---|---|
| **Frontend** | [http://localhost](http://localhost) |
| **Backend API** | [http://localhost:4000](http://localhost:4000) |
| **MongoDB** | `localhost:27017` |

### 3. Seed the Database

The seed script populates the database with a mock organization, roles, users, workflow states, transitions, and sample issues.

```bash
docker exec compliflow_api npm run seed
```

#### Seeded Roles & Users

| Email | Password | Role | Permissions |
|---|---|---|---|
| `admin@acmecorp.com` | `password123` | Admin | Full access (create, transition, manage workflows & users) |
| `manager@acmecorp.com` | `password123` | Manager | Create issues, perform transitions |
| `reviewer@acmecorp.com` | `password123` | Reviewer | Perform transitions only |
| `regular@acmecorp.com` | `password123` | User | Create issues only |

#### Seeded Workflow

```
Draft → Submitted → Under Review → Approved
```

Each transition is role-gated. For example, only **Admin** and **Manager** can approve an issue from "Under Review" to "Approved".

#### Seeded Issues

| Title | Category | Initial State |
|---|---|---|
| Safety Training Incident | Safety | Draft |
| Overdue Quality Check | Quality Assurance | Under Review (past due date) |

---

## 📬 API Collection

A ready-to-import **Postman Collection** is included at [`api_collection.json`](./api_collection.json).

Import it into Postman, set the `{{access_token}}` variable after calling the Login endpoint, and all 16 endpoints are pre-configured.

### Available Endpoints

| Module | Method | Endpoint |
|---|---|---|
| **Auth** | `POST` | `/auth/login` |
| **Auth** | `GET` | `/profile` |
| **Issues** | `GET` | `/issues` |
| **Issues** | `GET` | `/issues/:id` |
| **Issues** | `POST` | `/issues` |
| **Issues** | `PUT` | `/issues/:id` |
| **Issues** | `DELETE` | `/issues/:id` |
| **Issues** | `GET` | `/issues/sla/stats` |
| **Workflows** | `GET` | `/workflows/states` |
| **Workflows** | `POST` | `/workflows/states` |
| **Workflows** | `GET` | `/workflows/transitions` |
| **Workflows** | `POST` | `/workflows/transitions` |
| **Workflows** | `GET` | `/workflows/available/:stateId` |
| **Roles** | `GET` | `/roles` |
| **Audit** | `GET` | `/audit/issue/:issueId` |
| **AI** | `POST` | `/ai/issue/:issueId/summarize` |

---

## 🛠️ Testing Methodology
1. Open **two browser tabs** and navigate to the Dashboard.
2. In Postman, invoke `POST /auth/login` to get a JWT token, then use it to create or transition issues.
3. Watch the Dashboard charts **seamlessly re-render** across both browsers in real-time via WebSockets.
4. Examine the MongoDB audit trail: `db.auditlogs.find()` to verify complete state-change lineage.
5. Attempt an **invalid transition** (e.g., Draft → Approved) — the backend will reject it with a `400 Bad Request`.
