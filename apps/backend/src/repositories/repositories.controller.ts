import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RepositoriesService } from './repositories.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestUser } from '../auth/strategies/jwt.strategy';

@UseGuards(JwtAuthGuard)
@Controller('repositories')
export class RepositoriesController {
  constructor(private repositoriesService: RepositoriesService) {}

  @Post()
  create(
    @Request() req: { user: RequestUser },
    @Body() dto: CreateRepositoryDto,
  ) {
    return this.repositoriesService.create(req.user.id, dto);
  }

  @Get()
  findAll(@Request() req: { user: RequestUser }) {
    return this.repositoriesService.findAll(req.user.id);
  }

  @Get(':name')
  findOne(@Request() req: { user: RequestUser }, @Param('name') name: string) {
    return this.repositoriesService.findOne(req.user.id, name);
  }

  @Delete(':name')
  remove(@Request() req: { user: RequestUser }, @Param('name') name: string) {
    return this.repositoriesService.remove(req.user.id, name);
  }

  @Get(':name/branches')
  getBranches(
    @Request() req: { user: RequestUser },
    @Param('name') name: string,
  ) {
    return this.repositoriesService.getBranches(req.user.id, name);
  }

  @Post(':name/branches')
  createBranch(
    @Request() req: { user: RequestUser },
    @Param('name') name: string,
    @Body() dto: CreateBranchDto,
  ) {
    return this.repositoriesService.createBranch(req.user.id, name, dto);
  }

  @Get(':name/commits')
  getCommits(
    @Request() req: { user: RequestUser },
    @Param('name') name: string,
    @Query('limit') limit?: string,
    @Query('branch') branch?: string,
  ) {
    return this.repositoriesService.getCommits(
      req.user.id,
      name,
      limit ? parseInt(limit) : 30,
      branch,
    );
  }
}
