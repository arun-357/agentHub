import { IsString, MinLength, IsOptional } from 'class-validator';

export class CreateFileDto {
  @IsString()
  @MinLength(1)
  path!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  branch?: string;
}
