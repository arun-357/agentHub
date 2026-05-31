import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PullRequestsService } from './pull-requests.service';
import { RepositoriesService } from '../repositories/repositories.service';
import { CreatePRDto } from './dto/create-pr.dto';
import { UpdatePRDto } from './dto/update-pr.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestUser } from '../auth/strategies/jwt.strategy';

@UseGuards(JwtAuthGuard)
@Controller('repositories/:repoName/pulls')
export class PullRequestsController {
  constructor(
    private pullRequestsService: PullRequestsService,
    private repositoriesService: RepositoriesService,
  ) {}

  @Post()
  async create(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Body() dto: CreatePRDto,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.pullRequestsService.create(repo.id, req.user.id, dto);
  }

  @Get()
  async findAll(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.pullRequestsService.findAll(repo.id);
  }

  @Get(':prId')
  async findOne(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.pullRequestsService.findOne(repo.id, prId);
  }

  @Patch(':prId')
  async update(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
    @Body() dto: UpdatePRDto,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.pullRequestsService.update(repo.id, prId, dto);
  }

  @Get(':prId/diff')
  getDiff(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
  ) {
    return this.pullRequestsService.getDiff(req.user.id, repoName, prId);
  }

  @Post(':prId/merge')
  merge(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
  ) {
    return this.pullRequestsService.merge(req.user.id, repoName, prId);
  }

  @Post(':prId/close')
  close(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
  ) {
    return this.pullRequestsService.close(req.user.id, repoName, prId);
  }

  @Delete(':prId')
  delete(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('prId') prId: string,
  ) {
    return this.pullRequestsService.delete(req.user.id, repoName, prId);
  }
}
