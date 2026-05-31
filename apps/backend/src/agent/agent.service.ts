import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { GitService } from '../git/git.service';
import { RepositoriesService } from '../repositories/repositories.service';
import { LlmService } from './llm.service';
import { McpService } from './mcp.service';
import { AgentGateway } from './agent.gateway';
import { AgentJobStatus, AgentEventType } from '../generated/prisma/client';

interface PlanStep {
  type: string;
  name?: string;
  file?: string;
  title?: string;
  description: string;
}

interface Plan {
  summary: string;
  steps: PlanStep[];
}

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private prisma: PrismaService,
    private gitService: GitService,
    private repositoriesService: RepositoriesService,
    private llmService: LlmService,
    private mcpService: McpService,
    private gateway: AgentGateway,
  ) {}

  // ─── Public API ───────────────────────────────────────────────────────────────

  async createJob(issueId: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      include: { repository: true },
    });
    if (!issue) throw new NotFoundException('Issue not found');

    const job = await this.prisma.agentJob.create({
      data: { issueId },
      include: { events: true },
    });

    // Fire-and-forget: HTTP response returns immediately, agent works in background
    this.runPlanningAgent(job.id, issue).catch((err: Error) =>
      this.logger.error(`Planning for job ${job.id} crashed: ${err.message}`),
    );

    return job;
  }

  async approveJob(jobId: string) {
    const job = await this.getJob(jobId);
    if (job.status !== 'AWAITING_APPROVAL') {
      throw new Error(
        `Job is ${job.status} — can only approve AWAITING_APPROVAL jobs`,
      );
    }
    await this.setStatus(jobId, 'APPROVED');
    await this.addEvent(jobId, 'APPROVED', {
      message: 'Human approved the plan',
    });

    // Fire execution in background
    const plan = job.plan as unknown as Plan;
    const issue = job.issue;
    this.executeJob(jobId, plan, issue).catch((err: Error) =>
      this.logger.error(`Execution of job ${jobId} crashed: ${err.message}`),
    );

    return this.getJob(jobId);
  }

  async rejectJob(jobId: string) {
    await this.getJob(jobId);
    await this.setStatus(jobId, 'REJECTED');
    await this.addEvent(jobId, 'REJECTED', {
      message: 'Human rejected the plan',
    });
    return this.getJob(jobId);
  }

  async getJob(jobId: string) {
    const job = await this.prisma.agentJob.findUnique({
      where: { id: jobId },
      include: {
        events: { orderBy: { createdAt: 'asc' } },
        issue: true,
      },
    });
    if (!job) throw new NotFoundException('Agent job not found');
    return job;
  }

  async getJobsByIssue(issueId: string) {
    return this.prisma.agentJob.findMany({
      where: { issueId },
      include: { events: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllJobsForUser(userId: string) {
    return this.prisma.agentJob.findMany({
      where: { issue: { authorId: userId } },
      include: {
        events: { orderBy: { createdAt: 'asc' } },
        issue: {
          include: {
            repository: { include: { owner: { select: { username: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Phase 13: Planning ───────────────────────────────────────────────────────

  private async runPlanningAgent(
    jobId: string,
    issue: {
      id: string;
      title: string;
      body: string | null;
      repository: { id: string; name: string };
    },
  ) {
    await this.setStatus(jobId, 'PLANNING');
    await this.addEvent(jobId, 'STARTED', { message: 'Agent started' });
    await this.addEvent(jobId, 'READING_CONTEXT', {
      issueId: issue.id,
      title: issue.title,
    });

    try {
      const repoPath = this.repositoriesService.getRepoPath(
        issue.repository.id,
      );
      const files = await this.gitService
        .listAllFiles(repoPath, 'main')
        .catch(() => [] as string[]);
      const fileList =
        files.map((f: string) => `[file] ${f}`).join('\n') ||
        '(empty repository)';

      const prompt = `You are an AI developer agent working on a software project.

Repository: ${issue.repository.name}
Files in repo:
${fileList}

Issue to solve:
Title: ${issue.title}
Body: ${issue.body ?? '(no description)'}

Generate a concise JSON plan to solve this issue. Respond with ONLY valid JSON, no markdown:
{
  "summary": "one sentence describing the overall approach",
  "steps": [
    { "type": "create_branch", "name": "feature/...", "description": "..." },
    { "type": "read_file", "file": "path/to/file", "description": "..." },
    { "type": "edit_file", "file": "path/to/file", "description": "what to change" },
    { "type": "create_pr", "title": "PR title", "description": "..." }
  ]
}`;

      const raw = await this.llmService.generate(prompt);
      // LLMs sometimes wrap JSON in markdown fences — extract the first {...} block
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const plan = JSON.parse(jsonMatch?.[0] ?? raw) as Plan;

      await this.prisma.agentJob.update({
        where: { id: jobId },
        data: { plan: plan as any, status: 'AWAITING_APPROVAL' },
      });
      await this.addEvent(jobId, 'PLAN_GENERATED', { plan });
      await this.addEvent(jobId, 'APPROVAL_REQUESTED', {
        message: 'Waiting for human approval',
      });
    } catch (err: any) {
      await this.setStatus(jobId, 'FAILED');
      await this.addEvent(jobId, 'FAILED', { error: err.message });
    }
  }

  // ─── Phase 14: Execution ──────────────────────────────────────────────────────

  private sanitizeBranchName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9/._-]/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  private async executeJob(
    jobId: string,
    plan: Plan,
    issue: { repositoryId: string; authorId: string },
  ) {
    await this.setStatus(jobId, 'EXECUTING');

    const repoPath = this.repositoriesService.getRepoPath(issue.repositoryId);

    // Always start from main — self-heals any leftover branch state from prior jobs
    await this.gitService
      .checkoutBranch(repoPath, 'main')
      .catch((err: Error) => {
        this.logger.warn(
          `Pre-job checkout to main failed for ${repoPath}: ${err.message}`,
        );
      });

    // Create branch
    const branchStep = plan.steps.find((s) => s.type === 'create_branch');
    const branchName = this.sanitizeBranchName(
      branchStep?.name ?? `agent/job-${jobId.slice(0, 8)}`,
    );

    try {
      await this.mcpService.createBranch(repoPath, branchName);
    } catch {
      // Branch may already exist — continue
    }
    await this.addEvent(jobId, 'BRANCH_CREATED', { branch: branchName });

    // Execute file edits
    for (const step of plan.steps) {
      if (step.type !== 'edit_file' && step.type !== 'create_file') continue;
      const filePath = step.file!;
      try {
        const currentContent =
          step.type === 'edit_file'
            ? await this.mcpService.readFile(repoPath, branchName, filePath)
            : '';
        const newContent = await this.llmService.generateFileContent(
          filePath,
          currentContent,
          step.description,
        );
        await this.mcpService.writeFile(
          repoPath,
          branchName,
          filePath,
          newContent,
        );
        await this.addEvent(jobId, 'FILE_MODIFIED', {
          file: filePath,
          branch: branchName,
        });
      } catch (err: any) {
        this.logger.warn(`Step failed for ${filePath}: ${err.message}`);
      }
    }

    // Create PR
    const prStep = plan.steps.find((s) => s.type === 'create_pr');
    const prTitle =
      prStep?.title ?? `Agent: ${plan.summary ?? 'resolve issue'}`;
    try {
      const pr = await this.prisma.pullRequest.create({
        data: {
          title: prTitle,
          body: plan.summary ?? '',
          repositoryId: issue.repositoryId,
          authorId: issue.authorId,
          branchName,
          baseBranch: 'main',
        },
      });
      await this.addEvent(jobId, 'PR_CREATED', {
        title: prTitle,
        branch: branchName,
        prId: pr.id,
      });
    } catch (err: any) {
      this.logger.warn(`PR creation failed: ${err.message}`);
    }

    await this.setStatus(jobId, 'COMPLETED');
    await this.addEvent(jobId, 'COMPLETED', {
      message: 'Agent completed successfully',
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async setStatus(jobId: string, status: AgentJobStatus) {
    await this.prisma.agentJob.update({
      where: { id: jobId },
      data: { status },
    });
  }

  private async addEvent(jobId: string, type: AgentEventType, payload: object) {
    const event = await this.prisma.agentEvent.create({
      data: { jobId, type, payload },
    });
    // Phase 15: emit to any connected socket.io clients watching this job
    this.gateway.emitEvent(jobId, event);
  }
}
