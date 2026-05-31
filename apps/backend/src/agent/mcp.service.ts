import * as fs from 'fs';
import * as path from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { GitService } from '../git/git.service';

@Injectable()
export class McpService {
  private readonly logger = new Logger(McpService.name);

  constructor(private gitService: GitService) {}

  async readFile(
    repoPath: string,
    branch: string,
    filePath: string,
  ): Promise<string> {
    return this.gitService
      .getFileContentAtBranch(repoPath, branch, filePath)
      .catch(() => '');
  }

  async writeFile(
    repoPath: string,
    branch: string,
    filePath: string,
    content: string,
  ): Promise<void> {
    const fullPath = path.join(repoPath, filePath);
    const useBranch = branch !== 'main';
    if (useBranch) {
      await this.gitService
        .checkoutBranch(repoPath, branch)
        .catch((err: Error) => {
          this.logger.error(
            `Failed to checkout ${branch} before writing ${filePath}: ${err.message}`,
          );
        });
    }
    try {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content, 'utf-8');
      await this.gitService.commit(repoPath, `agent: edit ${filePath}`, true);
    } finally {
      if (useBranch) {
        await this.gitService
          .checkoutBranch(repoPath, 'main')
          .catch((err: Error) => {
            this.logger.error(
              `Failed to checkout main after writing ${filePath}: ${err.message}`,
            );
          });
      }
    }
  }

  async createBranch(repoPath: string, branchName: string): Promise<void> {
    await this.gitService.createBranch(repoPath, branchName, 'main');
    await this.gitService
      .checkoutBranch(repoPath, 'main')
      .catch((err: Error) => {
        this.logger.error(
          `Failed to return to main after creating branch ${branchName}: ${err.message}`,
        );
      });
  }
}
