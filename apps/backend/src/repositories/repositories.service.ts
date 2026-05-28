import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import { PrismaService } from '../database/prisma.service';
import { GitService } from '../git/git.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { ConnectRepositoryDto } from './dto/connect-repository.dto';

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
  private readonly logger = new Logger(RepositoriesService.name);
  private readonly reposPath: string;

  constructor(
    private prisma: PrismaService,
    private gitService: GitService,
    private configService: ConfigService,
  ) {
    this.reposPath = this.configService.getOrThrow<string>('REPOS_PATH');
  }

  async create(userId: string, dto: CreateRepositoryDto) {
    const existing = await this.prisma.repository.findUnique({
      where: { ownerId_name: { ownerId: userId, name: dto.name } },
    });

    if (existing) {
      throw new ConflictException(`Repository "${dto.name}" already exists`);
    }

    return this.prisma.repository.create({
      data: { ...dto, ownerId: userId },
      include: { owner: ownerSelect },
    });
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
    await this.findOne(userId, name);
    return this.prisma.repository.delete({
      where: { ownerId_name: { ownerId: userId, name } },
    });
  }

  async connect(userId: string, repoName: string, dto: ConnectRepositoryDto) {
    const repo = await this.findOne(userId, repoName);
    const clonePath = path.join(this.reposPath, repo.id);

    await this.prisma.repository.update({
      where: { id: repo.id },
      data: {
        githubUrl: dto.githubUrl,
        githubToken: dto.githubToken ?? null,
        cloneStatus: 'CLONING',
        clonePath,
      },
    });

    try {
      await this.gitService.clone(dto.githubUrl, clonePath, dto.githubToken);

      return this.prisma.repository.update({
        where: { id: repo.id },
        data: { cloneStatus: 'READY' },
        include: { owner: ownerSelect },
      });
    } catch (error) {
      await this.prisma.repository.update({
        where: { id: repo.id },
        data: { cloneStatus: 'FAILED' },
      });

      const message = error instanceof Error ? error.message : 'Clone failed';
      this.logger.error(`Clone failed for ${dto.githubUrl}: ${message}`);
      throw new UnprocessableEntityException(
        `Failed to clone repository: ${message}`,
      );
    }
  }
}
