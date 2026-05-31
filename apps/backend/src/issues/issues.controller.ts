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
import { IssuesService } from './issues.service';
import { RepositoriesService } from '../repositories/repositories.service';
import { CreateIssueDto } from './dto/create-issue.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestUser } from '../auth/strategies/jwt.strategy';

@UseGuards(JwtAuthGuard)
@Controller('repositories/:repoName/issues')
export class IssuesController {
  constructor(
    private issuesService: IssuesService,
    private repositoriesService: RepositoriesService,
  ) {}

  @Post()
  async create(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Body() dto: CreateIssueDto,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.issuesService.create(repo.id, req.user.id, dto);
  }

  @Get()
  async findAll(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.issuesService.findAll(repo.id);
  }

  @Get(':issueId')
  async findOne(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('issueId') issueId: string,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.issuesService.findOne(repo.id, issueId);
  }

  @Patch(':issueId')
  async update(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('issueId') issueId: string,
    @Body() dto: UpdateIssueDto,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.issuesService.update(repo.id, issueId, dto);
  }

  @Delete(':issueId')
  async delete(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Param('issueId') issueId: string,
  ) {
    const repo = await this.repositoriesService.findOne(req.user.id, repoName);
    return this.issuesService.delete(repo.id, issueId);
  }
}
