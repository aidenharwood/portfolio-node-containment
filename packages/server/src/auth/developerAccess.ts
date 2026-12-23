import { createHash } from 'node:crypto';

export const developerFingerprint = (username: string): string => createHash('sha256').update(`containment-developer:${username.toLowerCase()}`).digest('hex');

export class DeveloperAccess {
  private readonly fingerprints: ReadonlySet<string>;

  constructor(fingerprints: readonly string[] = []) {
    this.fingerprints = new Set(fingerprints);
  }

  get granted(): boolean {
    return this.fingerprints.size > 0;
  }

  allows(username: string): boolean {
    return this.fingerprints.has(developerFingerprint(username));
  }
}
