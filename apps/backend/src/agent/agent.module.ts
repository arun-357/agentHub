import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { LlmService } from './llm.service';
import { McpService } from './mcp.service';
import { AgentGateway } from './agent.gateway';
import { RepositoriesModule } from '../repositories/repositories.module';

@Module({
  imports: [RepositoriesModule],
  controllers: [AgentController],
  providers: [AgentService, LlmService, McpService, AgentGateway],
})
export class AgentModule {}
