import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { GitService } from '../git/git.service';
import { RepositoriesService } from '../repositories/repositories.service';
import { CreatePRDto } from './dto/create-pr.dto';
import { UpdatePRDto } from './dto/update-pr.dto';

const authorSelect = {
  select: {
    id: true,
    username: true,
    email: true,
    avatarUrl: true,
    createdAt: true,
  },
};

export interface DiffLine {
  type: 'add' | 'del' | 'ctx' | 'hunk' | 'header';
  content: string;
}

export interface DiffFile {
  filename: string;
  oldFilename?: string;
  additions: number;
  deletions: number;
  hunks: { header: string; lines: DiffLine[] }[];
}

export interface ParsedDiff {
  files: DiffFile[];
  totalAdditions: number;
  totalDeletions: number;
  raw: string;
}

function parseDiff(raw: string): ParsedDiff {
  const files: DiffFile[] = [];
  let totalAdditions = 0;
  let totalDeletions = 0;

  const fileChunks = raw.split(/^diff --git /m).filter(Boolean);

  for (const chunk of fileChunks) {
    const lines = chunk.split('\n');
    const headerLine = lines[0];
    const match = headerLine.match(/a\/(.+?) b\/(.+)/);
    if (!match) continue;

    const filename = match[2];
    const file: DiffFile = {
      filename,
      additions: 0,
      deletions: 0,
      hunks: [],
    };

    let currentHunk: { header: string; lines: DiffLine[] } | null = null;

    for (const line of lines.slice(1)) {
      if (line.startsWith('@@')) {
        if (currentHunk) file.hunks.push(currentHunk);
        currentHunk = { header: line, lines: [] };
      } else if (currentHunk) {
        if (line.startsWith('+') && !line.startsWith('+++')) {
          currentHunk.lines.push({ type: 'add', content: line.slice(1) });
          file.additions++;
          totalAdditions++;
        } else if (line.startsWith('-') && !line.startsWith('---')) {
          currentHunk.lines.push({ type: 'del', content: line.slice(1) });
          file.deletions++;
          totalDeletions++;
        } else if (!line.startsWith('---') && !line.startsWith('+++')) {
          currentHunk.lines.push({ type: 'ctx', content: line.slice(1) });
        }
      }
    }

    if (currentHunk) file.hunks.push(currentHunk);
    if (file.hunks.length > 0 || file.additions > 0 || file.deletions > 0) {
      files.push(file);
    }
  }

  return { files, totalAdditions, totalDeletions, raw };
}

@Injectable()
export class PullRequestsService {
  constructor(
    private prisma: PrismaService,
    private gitService: GitService,
    private repositoriesService: RepositoriesService,
  ) {}

  create(repositoryId: string, authorId: string, dto: CreatePRDto) {
    return this.prisma.pullRequest.create({
      data: { ...dto, repositoryId, authorId },
      include: { author: authorSelect },
    });
  }

  findAll(repositoryId: string) {
    return this.prisma.pullRequest.findMany({
      where: { repositoryId },
      include: { author: authorSelect },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(repositoryId: string, prId: string) {
    const pr = await this.prisma.pullRequest.findFirst({
      where: { id: prId, repositoryId },
      include: { author: authorSelect },
    });

    if (!pr) throw new NotFoundException('Pull request not found');
    return pr;
  }

  async update(repositoryId: string, prId: string, dto: UpdatePRDto) {
    await this.findOne(repositoryId, prId);
    return this.prisma.pullRequest.update({
      where: { id: prId },
      data: dto,
      include: { author: authorSelect },
    });
  }

  async getDiff(
    userId: string,
    repoName: string,
    prId: string,
  ): Promise<ParsedDiff> {
    const repo = await this.repositoriesService.findOne(userId, repoName);
    const pr = await this.findOne(repo.id, prId);
    const repoPath = this.repositoriesService.getRepoPath(repo.id);
    const raw = await this.gitService.getDiffBetween(
      repoPath,
      pr.baseBranch,
      pr.branchName,
    );
    return parseDiff(raw);
  }

  async close(userId: string, repoName: string, prId: string) {
    const repo = await this.repositoriesService.findOne(userId, repoName);
    const pr = await this.findOne(repo.id, prId);

    if (pr.status !== 'OPEN') {
      throw new UnprocessableEntityException('Pull request is not open');
    }

    return this.prisma.pullRequest.update({
      where: { id: prId },
      data: { status: 'CLOSED' },
      include: { author: authorSelect },
    });
  }

  async delete(userId: string, repoName: string, prId: string) {
    const repo = await this.repositoriesService.findOne(userId, repoName);
    await this.findOne(repo.id, prId);
    await this.prisma.pullRequest.delete({ where: { id: prId } });
    return { deleted: true };
  }

  async merge(userId: string, repoName: string, prId: string) {
    const repo = await this.repositoriesService.findOne(userId, repoName);
    const pr = await this.findOne(repo.id, prId);

    if (pr.status !== 'OPEN') {
      throw new UnprocessableEntityException('Pull request is not open');
    }

    const repoPath = this.repositoriesService.getRepoPath(repo.id);

    // Checkout base branch and merge
    await this.gitService.checkoutBranch(repoPath, pr.baseBranch);
    await this.gitService.merge(repoPath, pr.branchName);

    return this.prisma.pullRequest.update({
      where: { id: prId },
      data: { status: 'MERGED' },
      include: { author: authorSelect },
    });
  }
}
