import { Injectable, Logger } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';

@Injectable()
export class GitService {
  private readonly logger = new Logger(GitService.name);

  private getGit(repoPath: string): SimpleGit {
    return simpleGit(repoPath);
  }

  async init(repoPath: string): Promise<void> {
    const git = simpleGit(repoPath);
    await git.init();
    await git.addConfig('user.name', 'AgentHub');
    await git.addConfig('user.email', 'agent@agenthub.local');
    this.logger.log(`Git initialized: ${repoPath}`);
  }

  async createBranch(
    repoPath: string,
    branchName: string,
    from = 'main',
  ): Promise<void> {
    const git = this.getGit(repoPath);
    await git.checkout(from);
    await git.checkoutLocalBranch(branchName);
    this.logger.log(`Branch created: ${branchName} from ${from}`);
  }

  async checkoutBranch(repoPath: string, branchName: string): Promise<void> {
    await this.getGit(repoPath).checkout(branchName);
  }

  async commit(
    repoPath: string,
    message: string,
    addAll = false,
  ): Promise<void> {
    const git = this.getGit(repoPath);
    try {
      if (addAll) {
        await git.add('.');
      } else {
        await git.add('-u');
      }
      await git.commit(message);
    } catch {
      // nothing to commit or repo not initialized — silently ignore
    }
  }

  async getStatus(repoPath: string) {
    return this.getGit(repoPath).status();
  }

  async getDiff(repoPath: string): Promise<string> {
    return this.getGit(repoPath).diff();
  }

  async getDiffBetween(
    repoPath: string,
    base: string,
    head: string,
  ): Promise<string> {
    try {
      return await this.getGit(repoPath).diff([`${base}...${head}`]);
    } catch {
      return '';
    }
  }

  async getBranches(repoPath: string) {
    return this.getGit(repoPath).branch();
  }

  async getLog(repoPath: string, limit = 30, branch?: string) {
    const git = this.getGit(repoPath);
    if (branch) {
      return git.log([branch, `--max-count=${limit}`]);
    }
    return git.log({ maxCount: limit });
  }

  async getCurrentBranch(repoPath: string): Promise<string> {
    const result = await this.getGit(repoPath).branch();
    return result.current;
  }

  async merge(repoPath: string, branchToMerge: string): Promise<void> {
    const git = this.getGit(repoPath);
    await git.merge([
      branchToMerge,
      '--no-ff',
      '-m',
      `Merge branch '${branchToMerge}'`,
    ]);
    this.logger.log(`Merged ${branchToMerge}`);
  }

  async listFilesAtBranch(
    repoPath: string,
    branch: string,
    subPath = '',
  ): Promise<Array<{ name: string; type: 'file' | 'dir'; size: number }>> {
    const git = this.getGit(repoPath);
    const treePath = subPath ? `${subPath}/` : '';
    try {
      const lsArgs = treePath
        ? ['ls-tree', '-l', branch, treePath]
        : ['ls-tree', '-l', branch];
      const raw = await git.raw(lsArgs);
      if (!raw.trim()) return [];
      return raw
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const tabIdx = line.indexOf('\t');
          const meta = line.slice(0, tabIdx).trim().split(/\s+/);
          // git ls-tree returns full paths from repo root even when given a subPath.
          // Strip the subPath prefix so callers always get names relative to the requested dir.
          let name = line.slice(tabIdx + 1);
          if (treePath && name.startsWith(treePath)) {
            name = name.slice(treePath.length);
          }
          const isDir = meta[1] === 'tree';
          const size = isDir ? 0 : parseInt(meta[3]) || 0;
          return {
            name,
            type: isDir ? ('dir' as const) : ('file' as const),
            size,
          };
        })
        .sort((a, b) => {
          if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
    } catch {
      return [];
    }
  }

  async listAllFiles(repoPath: string, branch: string): Promise<string[]> {
    const git = this.getGit(repoPath);
    try {
      const raw = await git.raw(['ls-tree', '-r', '--name-only', branch]);
      return raw.split('\n').filter(Boolean).sort();
    } catch {
      return [];
    }
  }

  async getFileContentAtBranch(
    repoPath: string,
    branch: string,
    filePath: string,
  ): Promise<string> {
    const git = this.getGit(repoPath);
    return git.raw(['show', `${branch}:${filePath}`]);
  }
}
