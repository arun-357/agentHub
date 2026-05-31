# AgentHub

A GitHub-style platform where local LLM agents can read issues, plan solutions, write code, and open pull requests — with human-in-the-loop approval at every step.

---

## Demo

<video src="agentHub.MP4" controls width="100%"></video>

---

## What is AgentHub?

Software development tools increasingly automate repetitive tasks, but fully autonomous AI coding agents are risky: they can make wrong decisions, break things silently, and are hard to audit. AgentHub takes a different approach — **AI-assisted, human-controlled**.

You file an issue. You click "Assign to agent." The local LLM reads your codebase, proposes a plan, and waits. You review the plan, approve or reject it. Only after approval does the agent write files, commit to a branch, and open a PR. Every step is visible in a live event timeline.

The result: the speed of AI with the oversight of a senior engineer.

---

## Key Features

- **GitHub-style UI** — repositories, issues, pull requests, file browser, commit history
- **Local LLM integration** — runs entirely on your machine via [Ollama](https://ollama.com); no data sent to the cloud
- **Human-in-the-loop** — agent proposes a plan, you approve or reject before any code is written
- **Real git operations** — branches, commits, diffs, and merges on real on-disk git repositories
- **Real-time event streaming** — live activity timeline via Socket.IO as the agent works
- **MCP tool layer** — agent uses structured tools (`readFile`, `writeFile`, `createBranch`) rather than free-form shell access
- **Syntax-highlighted file browser** — VS Code–quality highlighting via Shiki (`github-light` theme), language detected from extension
- **Full issue and PR lifecycle** — close, delete, and automatic cleanup of linked agent jobs and open PRs

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Browser (port 3000)                  │
│   Next.js 16 App Router  ·  Emotion CSS  ·  Socket.IO   │
└────────────────────────┬────────────────────────────────┘
                         │ REST + WebSocket
┌────────────────────────▼────────────────────────────────┐
│                   Backend (port 3001)                    │
│   NestJS 11  ·  Prisma 7  ·  PostgreSQL  ·  simple-git  │
│                                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │   Auth   │ │  Repos   │ │  Issues  │ │    PRs    │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
│  ┌─────────────────────────────────────────────────┐    │
│  │               AgentModule                       │    │
│  │  AgentService → LlmService → McpService         │    │
│  │  AgentGateway (Socket.IO /agent namespace)      │    │
│  └─────────────────────────────────────────────────┘    │
└──────────┬─────────────────────────┬────────────────────┘
           │ Prisma                  │ simple-git
┌──────────▼──────────┐  ┌──────────▼──────────────────┐
│     PostgreSQL       │  │  Git repos on disk           │
│  (users, repos,      │  │  REPOS_PATH/{repo.id}/       │
│   issues, jobs,      │  │  real branches + commits     │
│   events, PRs)       │  └──────────────────────────────┘
└─────────────────────┘
           │ HTTP
┌──────────▼──────────┐
│   Ollama (local)     │
│   /api/generate      │
│   llama3.2 (default) │
└─────────────────────┘
```

### How layers interact

1. **Frontend** talks to the backend exclusively via REST (`/api/...`) and one Socket.IO namespace (`/agent`).
2. **Backend** stores all state in PostgreSQL via Prisma, and manipulates git repos on disk via `simple-git`.
3. **AgentModule** is the brain: it calls Ollama over HTTP, uses `McpService` to read/write git files, and pushes every event to the frontend via the Socket.IO gateway.
4. **Ollama** runs locally — the backend calls `POST /api/generate` with `stream: false`.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router), TypeScript, Emotion CSS-in-JS, Socket.IO client |
| Backend | NestJS 11, TypeScript, class-validator, `@nestjs/platform-socket.io` |
| Database | PostgreSQL, Prisma v7 (`@prisma/adapter-pg`) |
| Git operations | simple-git (Node.js wrapper around git CLI) |
| Auth | JWT (RS256), bcrypt password hashing |
| Local LLM | Ollama (`/api/generate`), model-agnostic via env config |
| Monorepo | Turborepo |

---

## Data Model

```
User ──< Repository ──< Issue ──< AgentJob ──< AgentEvent
                    ──< PullRequest
                    ──< File (via git)
```

| Entity | Key fields |
|--------|-----------|
| **User** | id, username, email, passwordHash |
| **Repository** | id, name, description, ownerId → User |
| **Issue** | id, title, body, status (open/closed), repositoryId, authorId |
| **AgentJob** | id, status, plan (JSON), issueId |
| **AgentEvent** | id, type, payload (JSON), jobId, createdAt |
| **PullRequest** | id, title, body, branchName, baseBranch, status, repositoryId, authorId |

### AgentJob status machine

```
PENDING → PLANNING → AWAITING_APPROVAL ─→ APPROVED → EXECUTING → COMPLETED
                                        ↘ REJECTED              ↘ FAILED
```

---

## Agent Flow

```
1. User opens an issue and clicks "Assign to agent"
   └─ POST /api/agent-jobs { issueId }
      └─ AgentJob created (PENDING), HTTP returns immediately

2. Background: runPlanningAgent()
   ├─ Status → PLANNING
   ├─ Lists repo files via git ls-tree
   ├─ Calls Ollama: "here is the issue + file list, give me a JSON plan"
   ├─ Parses plan: { summary, steps: [create_branch, edit_file, ..., create_pr] }
   └─ Status → AWAITING_APPROVAL  →  live event pushed to browser

3. User reviews the plan in the UI → clicks "Approve"
   └─ POST /api/agent-jobs/:id/approve

4. Background: executeJob()
   ├─ Status → EXECUTING
   ├─ McpService.createBranch() → git branch
   ├─ For each edit_file / create_file step:
   │   ├─ McpService.readFile() → current content
   │   ├─ LlmService.generateFileContent() → Ollama generates new content
   │   └─ McpService.writeFile() → disk write + git commit  →  live event
   ├─ PullRequest created in DB  →  live event
   └─ Status → COMPLETED  →  live event  →  UI shows "View PR" button
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **PostgreSQL** 14+ running locally (or via Docker)
- **Ollama** — local LLM runtime ([install instructions](https://ollama.com))

### 1. Clone and install

```bash
git clone <repo-url> agentHub
cd agentHub
npm install
```

### 2. Start Ollama and pull a model

```bash
# Start Ollama server (keep running in a separate terminal)
ollama serve

# Pull the default model (~2 GB)
ollama pull llama3.2

# Verify it works
ollama run llama3.2 "say hello"
```

> For better JSON reliability on larger codebases, use `llama3.1:8b` — set `OLLAMA_MODEL=llama3.1:8b` in `.env`.

### 3. Configure environment

Create `.env` at the **repo root**:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/agenthub
JWT_SECRET=your-secret-key-here
REPOS_PATH=/Users/you/.agenthub/repos

OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

### 4. Set up the database

```bash
cd apps/backend
npm run db:migrate     # apply Prisma migrations
npm run db:generate    # generate the Prisma client
```

Or with Docker:

```bash
docker-compose up -d   # starts PostgreSQL on port 5432
```

### 5. Seed test data (optional)

```bash
cd apps/backend
npm run seed:test               # seeds for the most recently created user
npm run seed:test -- myusername # seeds for a specific username
```

Creates a `task-manager-api` repository with 5 source files and sample issues. Idempotent.

### 6. Run

```bash
# From repo root — starts both frontend (3000) and backend (3001)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → register an account → explore.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret used to sign JWT tokens |
| `REPOS_PATH` | Yes | Absolute path where git repositories are stored on disk |
| `OLLAMA_URL` | No | Ollama API base URL (default: `http://localhost:11434`) |
| `OLLAMA_MODEL` | No | Ollama model name (default: `llama3.2`) |
| `PORT` | No | Backend port (default: `3001`) |

---

## API Reference

All routes are prefixed `/api` and require `Authorization: Bearer <token>` (except auth endpoints).

### Auth

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/auth/register` | `{ username, email, password }` | `{ token, user }` |
| POST | `/auth/login` | `{ username, password }` | `{ token, user }` |

### Repositories

| Method | Path | Description |
|--------|------|-------------|
| GET | `/repositories` | List all repos for authenticated user |
| POST | `/repositories` | Create a new repo (also initialises git on disk) |
| GET | `/repositories/:name` | Get repo by name |
| PATCH | `/repositories/:name` | Update repo metadata |
| DELETE | `/repositories/:name` | Delete repo |

### Issues

| Method | Path | Description |
|--------|------|-------------|
| GET | `/repositories/:name/issues` | List issues for a repo |
| POST | `/repositories/:name/issues` | Create issue |
| GET | `/repositories/:name/issues/:id` | Get single issue (includes agentJobs) |
| PATCH | `/repositories/:name/issues/:id` | Update issue |
| DELETE | `/repositories/:name/issues/:id` | Delete issue (closes linked open PRs, cascades AgentJob/Events) |

### Agent Jobs

| Method | Path | Body | Description |
|--------|------|------|-------------|
| GET | `/agent-jobs` | — | List all jobs for authenticated user (Agent Activity feed) |
| POST | `/agent-jobs` | `{ issueId }` | Create job + start planning in background |
| GET | `/agent-jobs/:jobId` | — | Get job with all events |
| POST | `/agent-jobs/:jobId/approve` | — | Approve plan → triggers execution |
| POST | `/agent-jobs/:jobId/reject` | — | Reject plan |

### Pull Requests

| Method | Path | Description |
|--------|------|-------------|
| GET | `/repositories/:name/pulls` | List PRs |
| POST | `/repositories/:name/pulls` | Create PR |
| GET | `/repositories/:name/pulls/:id` | Get PR with diff |
| POST | `/repositories/:name/pulls/:id/merge` | Merge PR (fast-forward into base branch) |
| POST | `/repositories/:name/pulls/:id/close` | Close PR (sets status CLOSED) |
| DELETE | `/repositories/:name/pulls/:id` | Delete PR |

### Files

| Method | Path | Description |
|--------|------|-------------|
| GET | `/repositories/:name/files` | List files at a branch |
| GET | `/repositories/:name/files/:path` | Get file content |
| POST | `/repositories/:name/files` | Create/upload file |
| PATCH | `/repositories/:name/files/:path` | Edit file |
| DELETE | `/repositories/:name/files/:path` | Delete file |

---

## Project Structure

```
agentHub/
├── .env                          # Environment variables (not committed)
├── CLAUDE.md                     # AI assistant guide for this repo
├── README.md                     # This file
├── docker-compose.yml            # PostgreSQL for local dev
├── package.json                  # Root workspace + turbo scripts
├── turbo.json                    # Turborepo pipeline config
│
├── apps/
│   ├── backend/                  # NestJS API (port 3001)
│   │   ├── CLAUDE.md             # Backend-specific patterns & gotchas
│   │   ├── prisma/
│   │   │   └── schema.prisma     # Database schema
│   │   └── src/
│   │       ├── agent/            # AgentModule (Phases 13-15)
│   │       │   ├── agent.controller.ts
│   │       │   ├── agent.service.ts   # Orchestrates planning + execution
│   │       │   ├── agent.gateway.ts   # Socket.IO /agent namespace
│   │       │   ├── llm.service.ts     # Ollama HTTP client
│   │       │   ├── mcp.service.ts     # Git tool layer
│   │       │   └── dto/
│   │       ├── auth/             # JWT registration + login
│   │       ├── database/         # PrismaService
│   │       ├── files/            # File CRUD with branch awareness
│   │       ├── git/              # GitService (global module, wraps simple-git)
│   │       ├── issues/           # Issue CRUD
│   │       ├── pull-requests/    # PR CRUD, diff, merge
│   │       └── repositories/     # Repo CRUD + git init
│   │
│   └── frontend/                 # Next.js app (port 3000)
│       ├── CLAUDE.md             # Frontend-specific patterns & gotchas
│       └── src/
│           ├── app/              # App Router pages
│           │   ├── [username]/[repoName]/
│           │   │   ├── issues/[issueId]/  # Issue detail + agent UI
│           │   │   ├── pulls/[prId]/      # PR detail + diff
│           │   │   └── files/             # File browser
│           │   ├── dashboard/    # Repo list + create
│           │   └── inbox/        # Notifications
│           ├── components/       # Shared UI components
│           ├── context/          # AuthContext
│           ├── hooks/
│           │   └── useAgentEvents.ts  # Socket.IO hook for live agent timeline
│           ├── lib/
│           │   └── api.ts        # Typed fetch wrapper (auto-attaches JWT)
│           └── styles/
│               └── theme.ts      # Design tokens (colors, breakpoints, fonts)
│
└── packages/
    └── types/                    # Shared TypeScript types
```

---

## Design Decisions

**Why local LLM only?** Privacy. Your code never leaves your machine. Ollama makes this practical — you get good models with one `ollama pull` command.

**Why human-in-the-loop?** Fully autonomous agents make irreversible mistakes. The plan approval step costs ~5 seconds and catches 90% of bad decisions before any code is touched.

**Why real git instead of a database diff?** AgentHub is meant to integrate with real development workflows. If the agent writes a file and commits it, you can `git log`, `git diff`, cherry-pick, or revert it just like any other commit. No proprietary lock-in.

**Why MCP-style tools instead of shell access?** Giving an LLM raw shell access is a security risk. Structured tools (`readFile`, `writeFile`, `createBranch`) constrain what the agent can do to a well-defined, auditable surface.
