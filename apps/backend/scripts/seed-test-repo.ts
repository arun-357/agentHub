import * as path from 'path';
import * as fs from 'fs';
import { execSync } from 'child_process';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '../../../.env') });

import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL as string });
const prisma = new PrismaClient({ adapter });
const REPOS_PATH = process.env.REPOS_PATH as string;

// ─── Test app file contents ───────────────────────────────────────────────────

const README = `# Task Manager API

A simple REST API for managing tasks, built with Express and TypeScript.

## Endpoints
- \`GET    /tasks\`      — List all tasks
- \`GET    /tasks/:id\`  — Get a task by ID
- \`POST   /tasks\`      — Create a new task
- \`PATCH  /tasks/:id\`  — Update a task
- \`DELETE /tasks/:id\`  — Delete a task

## Known Limitations
- No pagination on GET /tasks (returns all tasks)
- Data stored in memory only (restarts clear all tasks)
- No input length validation on title/description
- No sorting or filtering by completion status

## Running
\`\`\`bash
npm install
npx ts-node src/index.ts
\`\`\`
`;

const TYPES_TS = `export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
}

export type CreateTaskDto = Pick<Task, 'title' | 'description'>;
export type UpdateTaskDto = Partial<Pick<Task, 'title' | 'description' | 'completed'>>;
`;

const TASK_SERVICE_TS = `import { Task, CreateTaskDto, UpdateTaskDto } from '../types';

// In-memory store — data does not persist across restarts
const tasks: Task[] = [];
let nextId = 1;

export function getAllTasks(): Task[] {
  return tasks;
}

export function getTaskById(id: string): Task | undefined {
  return tasks.find(t => t.id === id);
}

export function createTask(dto: CreateTaskDto): Task {
  const task: Task = {
    id: String(nextId++),
    title: dto.title,
    description: dto.description,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  return task;
}

export function updateTask(id: string, dto: UpdateTaskDto): Task | null {
  const task = getTaskById(id);
  if (!task) return null;
  if (dto.title !== undefined) task.title = dto.title;
  if (dto.description !== undefined) task.description = dto.description;
  if (dto.completed !== undefined) task.completed = dto.completed;
  return task;
}

export function deleteTask(id: string): boolean {
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return false;
  tasks.splice(index, 1);
  return true;
}
`;

const TASKS_ROUTE_TS = `import { Router, Request, Response } from 'express';
import * as taskService from '../services/taskService';

const router = Router();

// GET /tasks — returns all tasks (no pagination)
router.get('/', (_req: Request, res: Response) => {
  res.json(taskService.getAllTasks());
});

// GET /tasks/:id
router.get('/:id', (req: Request, res: Response) => {
  const task = taskService.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// POST /tasks
router.post('/', (req: Request, res: Response) => {
  const { title, description } = req.body as { title?: string; description?: string };
  if (!title) return res.status(400).json({ error: 'title is required' });
  const task = taskService.createTask({ title, description: description ?? '' });
  res.status(201).json(task);
});

// PATCH /tasks/:id
router.patch('/:id', (req: Request, res: Response) => {
  const task = taskService.updateTask(req.params.id, req.body);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// DELETE /tasks/:id
router.delete('/:id', (req: Request, res: Response) => {
  const deleted = taskService.deleteTask(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Task not found' });
  res.status(204).send();
});

export default router;
`;

const INDEX_TS = `import express from 'express';
import tasksRouter from './routes/tasks';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());
app.use('/tasks', tasksRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(\`Task Manager API running on http://localhost:\${PORT}\`);
});
`;

const FILES: Record<string, string> = {
  'README.md': README,
  'src/types.ts': TYPES_TS,
  'src/services/taskService.ts': TASK_SERVICE_TS,
  'src/routes/tasks.ts': TASKS_ROUTE_TS,
  'src/index.ts': INDEX_TS,
};

// ─── Seed ─────────────────────────────────────────────────────────────────────

async function main() {
  if (!REPOS_PATH) {
    throw new Error('REPOS_PATH not set in .env');
  }

  // Accept optional username via: npm run seed:test -- arun
  const targetUsername = process.argv[2];

  let user;
  if (targetUsername) {
    user = await prisma.user.findUnique({ where: { username: targetUsername } });
    if (!user) throw new Error(`User "${targetUsername}" not found in database.`);
  } else {
    // Default: pick user with the most repositories (most likely the real user)
    const users = await prisma.user.findMany({
      include: { _count: { select: { repositories: true } } },
      orderBy: { createdAt: 'desc' },
    });
    if (!users.length) throw new Error('No users found. Register first at /register.');
    user = users[0];
    console.log(`Seeding for user: ${user.username} (pass a username as arg to choose a different one)`);
  }

  // Idempotent: skip if DB record AND disk files both exist
  const existing = await prisma.repository.findUnique({
    where: { ownerId_name: { ownerId: user.id, name: 'task-manager-api' } },
  });
  if (existing) {
    const existingRepoPath = path.join(REPOS_PATH, existing.id);
    const hasFiles = Object.keys(FILES).every(f =>
      fs.existsSync(path.join(existingRepoPath, f)),
    );
    if (hasFiles) {
      console.log('✓ task-manager-api already exists (id:', existing.id + ')');
      return;
    }
    // DB record exists but files are missing — re-write them
    console.log('Re-writing missing files for existing repo:', existing.id);
    for (const [filePath, content] of Object.entries(FILES)) {
      const full = path.join(existingRepoPath, filePath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf-8');
      console.log('  wrote:', filePath);
    }
    const git = (cmd: string) => execSync(cmd, { cwd: existingRepoPath, stdio: 'inherit' });
    try { git('git add .'); git('git commit -m "Restore seed files"'); } catch { /* nothing to commit */ }
    console.log('✓ Files restored for task-manager-api');
    return;
  }

  // Create DB record
  const repo = await prisma.repository.create({
    data: {
      name: 'task-manager-api',
      description: 'A simple in-memory task REST API — use this to test the LLM agent',
      visibility: 'PUBLIC',
      ownerId: user.id,
    },
  });
  console.log('Created repository record:', repo.id);

  // Create directory + write files
  const repoPath = path.join(REPOS_PATH, repo.id);
  fs.mkdirSync(repoPath, { recursive: true });

  for (const [filePath, content] of Object.entries(FILES)) {
    const full = path.join(repoPath, filePath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }

  // Git init + commit
  const git = (cmd: string) => execSync(cmd, { cwd: repoPath, stdio: 'ignore' });
  git('git init -b main');
  git('git config user.name "AgentHub"');
  git('git config user.email "agent@agenthub.local"');
  git('git add .');
  git('git commit -m "Initial commit: Task Manager API"');

  console.log('\n✓ Seeded task-manager-api successfully');
  console.log('  Owner   :', user.username, `(${user.email})`);
  console.log('  Path    :', repoPath);
  console.log('  Files   :', Object.keys(FILES).join(', '));
  console.log('\nOpen AgentHub → dashboard → task-manager-api to explore it.');
}

main()
  .catch(e => { console.error('Seed failed:', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
