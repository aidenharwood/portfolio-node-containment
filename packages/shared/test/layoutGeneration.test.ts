import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(import.meta.dirname, '../../..');
const LAYOUTS = join(ROOT, 'packages/shared/src/content/districts/layouts');

test('the map scripts write every committed layout and the index byte for byte', { timeout: 120_000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'meridian-layouts-'));
  try {
    execFileSync(process.execPath, ['--no-warnings=ExperimentalWarning', join(ROOT, 'scripts/meridian/write.ts')], { cwd: ROOT, env: { ...process.env, LAYOUT_OUT: dir }, stdio: 'pipe' });
    const written = readdirSync(dir).sort();
    assert.deepEqual(written, readdirSync(LAYOUTS).sort());
    assert.deepEqual(written.filter((name) => !readFileSync(join(dir, name)).equals(readFileSync(join(LAYOUTS, name)))), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
