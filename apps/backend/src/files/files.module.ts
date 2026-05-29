import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { RepositoriesModule } from '../repositories/repositories.module';
import { GitModule } from '../git/git.module';

@Module({
  imports: [RepositoriesModule, GitModule],
  controllers: [FilesController],
  providers: [FilesService],
  exports: [FilesService],
})
export class FilesModule {}
