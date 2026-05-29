import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { GitService } from '../git/git.service';

export interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
}

@Injectable()
export class FilesService {
  constructor(private gitService: GitService) {}

  private validatePath(repoPath: string, filePath: string): string {
    const resolved = path.resolve(repoPath, filePath);
    if (!resolved.startsWith(path.resolve(repoPath))) {
      throw new ForbiddenException('Path traversal attempt detected');
    }
    return resolved;
  }

  private async autoCommit(repoPath: string, message: string): Promise<void> {
    try {
      const gitDir = path.join(repoPath, '.git');
      if (!fs.existsSync(gitDir)) {
        await this.gitService.init(repoPath);
      }
      await this.gitService.commit(repoPath, message, true);
    } catch {
      // silently ignore
    }
  }

  listFiles(repoPath: string, subPath = ''): FileEntry[] {
    const targetPath = subPath
      ? this.validatePath(repoPath, subPath)
      : path.resolve(repoPath);

    if (!fs.existsSync(targetPath)) return [];

    const entries = fs.readdirSync(targetPath, { withFileTypes: true });

    return entries
      .filter((e) => e.name !== '.git')
      .map((entry) => {
        const entryPath = subPath ? `${subPath}/${entry.name}` : entry.name;
        const fullPath = path.join(targetPath, entry.name);
        let size = 0;
        if (entry.isFile()) {
          try {
            size = fs.statSync(fullPath).size;
          } catch {
            size = 0;
          }
        }
        const type: FileEntry['type'] = entry.isDirectory() ? 'dir' : 'file';
        return {
          name: entry.name,
          path: entryPath,
          type,
          size,
        };
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }

  getContent(repoPath: string, filePath: string): string {
    const fullPath = this.validatePath(repoPath, filePath);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException(`File not found: ${filePath}`);
    }
    return fs.readFileSync(fullPath, 'utf-8');
  }

  async createFile(
    repoPath: string,
    filePath: string,
    content: string,
    branch?: string,
  ): Promise<void> {
    if (!filePath?.trim()) {
      throw new BadRequestException('File path is required');
    }
    const fullPath = this.validatePath(repoPath, filePath);
    const useBranch = branch && branch !== 'main';
    if (useBranch) {
      await this.gitService.checkoutBranch(repoPath, branch).catch(() => {});
    }
    try {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content, 'utf-8');
      await this.autoCommit(repoPath, `Add ${filePath}`);
    } finally {
      if (useBranch) {
        await this.gitService.checkoutBranch(repoPath, 'main').catch(() => {});
      }
    }
  }

  async uploadFile(
    repoPath: string,
    filePath: string,
    buffer: Buffer,
    branch?: string,
  ): Promise<void> {
    const fullPath = this.validatePath(repoPath, filePath);
    const useBranch = branch && branch !== 'main';
    if (useBranch) {
      await this.gitService.checkoutBranch(repoPath, branch).catch(() => {});
    }
    try {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, buffer);
      await this.autoCommit(repoPath, `Upload ${filePath}`);
    } finally {
      if (useBranch) {
        await this.gitService.checkoutBranch(repoPath, 'main').catch(() => {});
      }
    }
  }

  async deleteFile(
    repoPath: string,
    filePath: string,
    branch?: string,
  ): Promise<void> {
    const fullPath = this.validatePath(repoPath, filePath);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException(`File not found: ${filePath}`);
    }
    const useBranch = branch && branch !== 'main';
    if (useBranch) {
      await this.gitService.checkoutBranch(repoPath, branch).catch(() => {});
    }
    try {
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      } else {
        fs.unlinkSync(fullPath);
      }
      await this.autoCommit(repoPath, `Delete ${filePath}`);
    } finally {
      if (useBranch) {
        await this.gitService.checkoutBranch(repoPath, 'main').catch(() => {});
      }
    }
  }

  async listFilesForBranch(
    repoPath: string,
    branch: string,
    subPath = '',
  ): Promise<FileEntry[]> {
    const entries = await this.gitService.listFilesAtBranch(
      repoPath,
      branch,
      subPath,
    );
    return entries.map((e) => ({
      name: e.name,
      path: subPath ? `${subPath}/${e.name}` : e.name,
      type: e.type,
      size: e.size,
    }));
  }

  async getContentForBranch(
    repoPath: string,
    branch: string,
    filePath: string,
  ): Promise<string> {
    try {
      return await this.gitService.getFileContentAtBranch(
        repoPath,
        branch,
        filePath,
      );
    } catch {
      throw new NotFoundException(`File not found in branch: ${filePath}`);
    }
  }

  countFiles(repoPath: string): number {
    if (!fs.existsSync(repoPath)) return 0;
    try {
      const count = (dir: string): number =>
        fs.readdirSync(dir).reduce((acc, name) => {
          if (name === '.git') return acc;
          const full = path.join(dir, name);
          return acc + (fs.statSync(full).isDirectory() ? count(full) : 1);
        }, 0);
      return count(repoPath);
    } catch {
      return 0;
    }
  }
}
