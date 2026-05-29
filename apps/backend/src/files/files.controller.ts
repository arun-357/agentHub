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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { RepositoriesService } from '../repositories/repositories.service';
import { CreateFileDto } from './dto/create-file.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestUser } from '../auth/strategies/jwt.strategy';

@UseGuards(JwtAuthGuard)
@Controller('repositories/:repoName/files')
export class FilesController {
  constructor(
    private filesService: FilesService,
    private repositoriesService: RepositoriesService,
  ) {}

  private async getRepoPath(userId: string, repoName: string): Promise<string> {
    const repo = await this.repositoriesService.findOne(userId, repoName);
    return this.repositoriesService.getRepoPath(repo.id);
  }

  @Get()
  async listFiles(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Query('path') subPath?: string,
    @Query('branch') branch?: string,
  ) {
    const repoPath = await this.getRepoPath(req.user.id, repoName);
    if (branch) {
      return this.filesService.listFilesForBranch(repoPath, branch, subPath);
    }
    return this.filesService.listFiles(repoPath, subPath);
  }

  @Get('content')
  async getContent(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Query('path') filePath: string,
    @Query('branch') branch?: string,
  ) {
    const repoPath = await this.getRepoPath(req.user.id, repoName);
    if (branch) {
      const content = await this.filesService.getContentForBranch(
        repoPath,
        branch,
        filePath,
      );
      return { path: filePath, content };
    }
    const content = this.filesService.getContent(repoPath, filePath);
    return { path: filePath, content };
  }

  @Post()
  async createFile(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Body() dto: CreateFileDto,
  ) {
    const repoPath = await this.getRepoPath(req.user.id, repoName);
    await this.filesService.createFile(
      repoPath,
      dto.path,
      dto.content,
      dto.branch,
    );
    return { path: dto.path, created: true };
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Query('path') filePath: string,
    @Query('branch') branch: string | undefined,
    @UploadedFile() file: any,
  ) {
    const repoPath = await this.getRepoPath(req.user.id, repoName);
    const targetPath = filePath || file.originalname;
    await this.filesService.uploadFile(
      repoPath,
      targetPath,
      file.buffer,
      branch,
    );
    return { path: targetPath, uploaded: true, size: file.size };
  }

  @Delete()
  async deleteFile(
    @Request() req: { user: RequestUser },
    @Param('repoName') repoName: string,
    @Query('path') filePath: string,
    @Query('branch') branch?: string,
  ) {
    const repoPath = await this.getRepoPath(req.user.id, repoName);
    await this.filesService.deleteFile(repoPath, filePath, branch);
    return { path: filePath, deleted: true };
  }
}
