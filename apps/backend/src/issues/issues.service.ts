import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateIssueDto } from './dto/create-issue.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';

const authorSelect = {
  select: {
    id: true,
    username: true,
    email: true,
    avatarUrl: true,
    createdAt: true,
  },
};

@Injectable()
export class IssuesService {
  constructor(private prisma: PrismaService) {}

  create(repositoryId: string, authorId: string, dto: CreateIssueDto) {
    return this.prisma.issue.create({
      data: { ...dto, repositoryId, authorId },
      include: { author: authorSelect },
    });
  }

  findAll(repositoryId: string) {
    return this.prisma.issue.findMany({
      where: { repositoryId },
      include: { author: authorSelect },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(repositoryId: string, issueId: string) {
    const issue = await this.prisma.issue.findFirst({
      where: { id: issueId, repositoryId },
      include: { author: authorSelect, agentJobs: true },
    });

    if (!issue) {
      throw new NotFoundException('Issue not found');
    }

    return issue;
  }

  async update(repositoryId: string, issueId: string, dto: UpdateIssueDto) {
    await this.findOne(repositoryId, issueId);
    return this.prisma.issue.update({
      where: { id: issueId },
      data: dto,
      include: { author: authorSelect },
    });
  }

  async delete(repositoryId: string, issueId: string) {
    await this.findOne(repositoryId, issueId);

    // Find PR ids from PR_CREATED events so we can close open PRs before deleting
    const jobs = await this.prisma.agentJob.findMany({
      where: { issueId },
      include: { events: { where: { type: 'PR_CREATED' } } },
    });

    const prIds = jobs
      .flatMap((j) => j.events.map((e) => (e.payload as Record<string, unknown>)?.prId))
      .filter((id): id is string => typeof id === 'string');

    if (prIds.length) {
      await this.prisma.pullRequest.updateMany({
        where: { id: { in: prIds }, status: 'OPEN' },
        data: { status: 'CLOSED' },
      });
    }

    // Cascade in schema handles AgentJob → AgentEvent deletion automatically
    await this.prisma.issue.delete({ where: { id: issueId } });
    return { deleted: true, closedPrCount: prIds.length, deletedJobCount: jobs.length };
  }
}
