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
}
