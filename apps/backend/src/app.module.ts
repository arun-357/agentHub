import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { GitModule } from './git/git.module';
import { AuthModule } from './auth/auth.module';
import { RepositoriesModule } from './repositories/repositories.module';
import { IssuesModule } from './issues/issues.module';
import { PullRequestsModule } from './pull-requests/pull-requests.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),
    DatabaseModule,
    GitModule,
    AuthModule,
    RepositoriesModule,
    IssuesModule,
    PullRequestsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
