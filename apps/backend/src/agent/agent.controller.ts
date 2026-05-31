import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  UnprocessableEntityException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AgentService } from './agent.service';
import { CreateJobDto } from './dto/create-job.dto';

@Controller('agent-jobs')
@UseGuards(JwtAuthGuard)
export class AgentController {
  constructor(private agentService: AgentService) {}

  @Post()
  create(@Body() dto: CreateJobDto) {
    return this.agentService.createJob(dto.issueId);
  }

  @Get(':jobId')
  findOne(@Param('jobId') jobId: string) {
    return this.agentService.getJob(jobId);
  }

  @Post(':jobId/approve')
  approve(@Param('jobId') jobId: string) {
    return this.agentService.approveJob(jobId).catch((err) => {
      throw new UnprocessableEntityException(err.message);
    });
  }

  @Post(':jobId/reject')
  reject(@Param('jobId') jobId: string) {
    return this.agentService.rejectJob(jobId);
  }
}
