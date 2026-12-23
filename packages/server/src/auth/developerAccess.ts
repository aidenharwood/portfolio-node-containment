import { readFileSync } from 'node:fs';

const NOBODY: ReadonlySet<string> = new Set();

export const listedUsernames = (text: string): ReadonlySet<string> =>
  new Set(
    text
      .split('\n')
      .flatMap((line) => line.replace(/#.*/, '').split(/[\s,]+/))
      .filter((username) => username.length > 0)
      .map((username) => username.toLowerCase()),
  );

const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === 'ENOENT';

export class DeveloperAccess {
  private readonly path: string;
  private warned = false;

  constructor(path: string) {
    this.path = path;
  }

  allows(username: string): boolean {
    return this.listed().has(username.toLowerCase());
  }

  private listed(): ReadonlySet<string> {
    try {
      return listedUsernames(readFileSync(this.path, 'utf8'));
    } catch (error) {
      if (!isMissing(error) && !this.warned) console.warn(`Nobody has the developer tools, because ${this.path} could not be read.`, error);
      this.warned ||= !isMissing(error);
      return NOBODY;
    }
  }
}
