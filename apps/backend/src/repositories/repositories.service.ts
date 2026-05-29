import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { GitService } from '../git/git.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { CreateBranchDto } from './dto/create-branch.dto';

const ownerSelect = {
  select: {
    id: true,
    username: true,
    email: true,
    avatarUrl: true,
    createdAt: true,
  },
};

@Injectable()
export class RepositoriesService {
  private readonly reposPath: string;

  constructor(
    private prisma: PrismaService,
    private gitService: GitService,
    private configService: ConfigService,
  ) {
    this.reposPath = this.configService.getOrThrow<string>('REPOS_PATH');
  }

  getRepoPath(repoId: string): string {
    return path.join(this.reposPath, repoId);
  }

  async create(userId: string, dto: CreateRepositoryDto) {
    const existing = await this.prisma.repository.findUnique({
      where: { ownerId_name: { ownerId: userId, name: dto.name } },
    });

    if (existing) {
      throw new ConflictException(`Repository "${dto.name}" already exists`);
    }

    const repo = await this.prisma.repository.create({
      data: { ...dto, ownerId: userId },
      include: { owner: ownerSelect },
    });

    const repoPath = this.getRepoPath(repo.id);
    fs.mkdirSync(repoPath, { recursive: true });

    // Initialize as a git repository
    await this.gitService.init(repoPath);
    fs.writeFileSync(
      path.join(repoPath, 'README.md'),
      `# ${dto.name}\n\n${dto.description || 'A new repository on AgentHub.'}\n`,
    );
    await this.gitService.commit(repoPath, 'Initial commit', true);

    return repo;
  }

  findAll(userId: string) {
    return this.prisma.repository.findMany({
      where: { ownerId: userId },
      include: { owner: ownerSelect },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, name: string) {
    const repo = await this.prisma.repository.findUnique({
      where: { ownerId_name: { ownerId: userId, name } },
      include: { owner: ownerSelect },
    });

    if (!repo) {
      throw new NotFoundException(`Repository "${name}" not found`);
    }

    return repo;
  }

  async remove(userId: string, name: string) {
    const repo = await this.findOne(userId, name);
    const repoPath = this.getRepoPath(repo.id);
    if (fs.existsSync(repoPath)) {
      fs.rmSync(repoPath, { recursive: true, force: true });
    }
    return this.prisma.repository.delete({
      where: { ownerId_name: { ownerId: userId, name } },
    });
  }

  async getBranches(userId: string, name: string) {
    const repo = await this.findOne(userId, name);
    const repoPath = this.getRepoPath(repo.id);
    const result = await this.gitService.getBranches(repoPath);
    return {
      current: result.current,
      branches: Object.values(result.branches).map((b) => ({
        name: b.name,
        current: b.current,
        commit: b.commit,
        label: b.label,
      })),
    };
  }

  async createBranch(userId: string, repoName: string, dto: CreateBranchDto) {
    const repo = await this.findOne(userId, repoName);
    const repoPath = this.getRepoPath(repo.id);
    await this.gitService.createBranch(repoPath, dto.name, dto.from ?? 'main');
    // Switch back to main after creating
    await this.gitService.checkoutBranch(repoPath, 'main');
    return { name: dto.name, from: dto.from ?? 'main', created: true };
  }

  async getCommits(userId: string, name: string, limit = 30, branch?: string) {
    const repo = await this.findOne(userId, name);
    const repoPath = this.getRepoPath(repo.id);
    try {
      const log = await this.gitService.getLog(repoPath, limit, branch);
      return log.all.map((c) => ({
        hash: c.hash.slice(0, 7),
        fullHash: c.hash,
        message: c.message,
        author: c.author_name,
        email: c.author_email,
        date: c.date,
      }));
    } catch {
      return [];
    }
  }
}
