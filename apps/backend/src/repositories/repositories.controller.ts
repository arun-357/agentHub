import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RepositoriesService } from './repositories.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { ConnectRepositoryDto } from './dto/connect-repository.dto';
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

  @Post(':name/connect')
  connect(
    @Request() req: { user: RequestUser },
    @Param('name') name: string,
    @Body() dto: ConnectRepositoryDto,
  ) {
    return this.repositoriesService.connect(req.user.id, name, dto);
  }
}
