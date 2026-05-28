import { Injectable, Logger } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';
import * as fs from 'fs';

@Injectable()
export class GitService {
  private readonly logger = new Logger(GitService.name);

  private getGit(repoPath: string): SimpleGit {
    return simpleGit(repoPath);
  }

  private buildAuthUrl(githubUrl: string, token?: string): string {
    if (!token) return githubUrl;
    // Inject token: https://token@github.com/user/repo
    return githubUrl.replace('https://', `https://${token}@`);
  }

  async clone(githubUrl: string, clonePath: string, token?: string): Promise<void> {
    const authUrl = this.buildAuthUrl(githubUrl, token);

    if (fs.existsSync(clonePath)) {
      fs.rmSync(clonePath, { recursive: true, force: true });
    }

    fs.mkdirSync(clonePath, { recursive: true });

    this.logger.log(`Cloning ${githubUrl} → ${clonePath}`);
    await simpleGit().clone(authUrl, clonePath);
    this.logger.log(`Clone complete: ${clonePath}`);
  }

  async pull(clonePath: string): Promise<void> {
    await this.getGit(clonePath).pull();
  }

  async createBranch(clonePath: string, branchName: string): Promise<void> {
    await this.getGit(clonePath).checkoutLocalBranch(branchName);
    this.logger.log(`Branch created: ${branchName}`);
  }

  async commit(clonePath: string, message: string): Promise<void> {
    const git = this.getGit(clonePath);
    await git.add('.');
    await git.commit(message);
  }

  async push(clonePath: string, branchName: string, token?: string): Promise<void> {
    const git = this.getGit(clonePath);
    // Set remote URL with token for auth
    if (token) {
      const remoteUrl = await git.remote(['get-url', 'origin']);
      const authUrl = this.buildAuthUrl((remoteUrl ?? '').trim(), token);
      await git.remote(['set-url', 'origin', authUrl]);
    }
    await git.push('origin', branchName, ['--set-upstream']);
  }

  async getStatus(clonePath: string) {
    return this.getGit(clonePath).status();
  }

  async getDiff(clonePath: string): Promise<string> {
    return this.getGit(clonePath).diff();
  }
}
