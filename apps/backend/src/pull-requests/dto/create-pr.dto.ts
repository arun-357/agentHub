import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreatePRDto {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsString()
  @MinLength(1)
  branchName!: string;

  @IsOptional()
  @IsString()
  baseBranch?: string;
}
