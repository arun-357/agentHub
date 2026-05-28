import { IsString, IsOptional, IsUrl, Matches } from 'class-validator';

export class ConnectRepositoryDto {
  @IsUrl()
  @Matches(/^https:\/\/github\.com\//, {
    message: 'githubUrl must be a valid GitHub repository URL',
  })
  githubUrl!: string;

  @IsOptional()
  @IsString()
  githubToken?: string;
}
