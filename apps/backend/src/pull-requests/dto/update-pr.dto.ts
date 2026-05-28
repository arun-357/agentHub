import { IsEnum, IsOptional } from 'class-validator';

export enum PRStatus {
  OPEN = 'OPEN',
  MERGED = 'MERGED',
  CLOSED = 'CLOSED',
}

export class UpdatePRDto {
  @IsOptional()
  @IsEnum(PRStatus)
  status?: PRStatus;
}
