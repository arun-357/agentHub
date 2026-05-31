# AgentHub — Frontend

Next.js 16 web app for AgentHub. Runs on **port 3000**.

For full project documentation (architecture, setup, API reference) see the [root README](../../README.md).

---

## Stack

- **Next.js 16** App Router
- **TypeScript**
- **Emotion** CSS-in-JS (no Tailwind, no CSS Modules)
- **Socket.IO client** for real-time agent event streaming

## Running

```bash
# From repo root (recommended — starts backend too)
npm run dev

# Frontend only
cd apps/frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Key Pages

| Route | Description |
|-------|-------------|
| `/login`, `/register` | Auth |
| `/dashboard` | Repository list + create new repo |
| `/[username]/[repoName]` | Repository overview |
| `/[username]/[repoName]/issues/[issueId]` | Issue detail — assign agent, review/approve plan, live event timeline, delete issue |
| `/[username]/[repoName]/pulls/[prId]` | PR detail — unified diff, syntax highlighting, merge / close / delete |
| `/[username]/[repoName]/files` | File browser with Shiki syntax highlighting |
| `/inbox` | Agent Activity — history of all agent jobs across repos with status badges |

## Patterns

See [CLAUDE.md](./CLAUDE.md) for:
- Theme tokens and Emotion styling patterns
- Shell layout components
- Auth guard pattern
- API call conventions (`api.get`, `api.post`, etc.)
- Available icon names
- UI primitives (Button, Chip, Skeleton)
