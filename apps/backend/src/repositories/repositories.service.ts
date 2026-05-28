import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';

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
  constructor(private prisma: PrismaService) {}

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
}
