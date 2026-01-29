import { Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private readonly storeDir: string;
  private readonly contentsDir: string;
  private readonly contentsRelDir = 'template_contents';

  constructor() {
    this.storeDir = process.env.TEMPLATE_STORE_DIR || 'template_store';
    this.contentsDir = path.resolve(this.storeDir, this.contentsRelDir);
  }

  async ensureDirs() {
    await fs.mkdir(this.contentsDir, { recursive: true });
  }

  /**
   * Writes JSON content to template_store/template_contents/<uuid>.json
   * Returns relative content_path: template_contents/<uuid>.json
   */
  async writeContent(content: unknown): Promise<string> {
    await this.ensureDirs();

    const filename = `${uuidv4()}.json`;
    const relPath = path.posix.join(this.contentsRelDir, filename);
    const absPath = this.absPath(relPath);

    const tmpPath = absPath + '.tmp';
    const json = JSON.stringify(content ?? null);

    await fs.writeFile(tmpPath, json, { encoding: 'utf-8' });
    await fs.rename(tmpPath, absPath);

    return relPath;
  }

  async readContent(relPath: string): Promise<unknown> {
    this.assertSafe(relPath);
    const absPath = this.absPath(relPath);
    const data = await fs.readFile(absPath, { encoding: 'utf-8' });
    return JSON.parse(data);
  }

  async deleteContent(relPath: string): Promise<void> {
    this.assertSafe(relPath);
    const absPath = this.absPath(relPath);
    await fs.unlink(absPath);
  }

  async exists(relPath: string): Promise<boolean> {
    if (!this.isSafeContentPath(relPath)) return false;
    try {
      await fs.stat(this.absPath(relPath));
      return true;
    } catch {
      return false;
    }
  }

  isSafeContentPath(relPath: string): boolean {
    if (!relPath) return false;

    // Disallow absolute paths
    if (path.isAbsolute(relPath)) return false;

    // Must end with .json
    if (!relPath.endsWith('.json')) return false;

    // Resolve and ensure it stays inside contentsDir
    const abs = this.absPath(relPath);
    const inside = abs.startsWith(this.contentsDir + path.sep) || abs === this.contentsDir;
    const inSubdir = abs.startsWith(this.contentsDir + path.sep);

    // Must be inside template_contents/
    return inside && inSubdir;
  }

  absPath(relPath: string): string {
    // Use OS path join for actual FS
    return path.resolve(this.storeDir, relPath);
  }

  assertSafe(relPath: string) {
    if (!this.isSafeContentPath(relPath)) {
      throw new Error('Unsafe content_path');
    }
  }
}
