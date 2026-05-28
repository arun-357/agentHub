import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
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

@Injectable()
export class PullRequestsService {
  constructor(private prisma: PrismaService) {}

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

    if (!pr) {
      throw new NotFoundException('Pull request not found');
    }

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
}
