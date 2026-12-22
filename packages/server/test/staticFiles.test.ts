import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createStaticFileHandler } from '../src/net/staticFiles.ts';

test('built files are kept by the browser, and the page itself is checked every time', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'client-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), '<!doctype html>');
  writeFileSync(join(root, 'assets', 'content-1a2b.cache'), Buffer.from([1, 2, 3]));
  const server = createServer(createStaticFileHandler(root));
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  t.after(() => {
    server.close();
    rmSync(root, { recursive: true, force: true });
  });
  const ask = (path: string) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`);
  const kept = await ask('/assets/content-1a2b.cache');
  assert.equal(kept.headers.get('content-type'), 'application/octet-stream');
  assert.match(kept.headers.get('cache-control') ?? '', /immutable/);
  assert.deepEqual([...new Uint8Array(await kept.arrayBuffer())], [1, 2, 3]);
  for (const path of ['/', '/index.html', '/assets/content-gone.cache']) {
    const page = await ask(path);
    assert.equal(page.headers.get('cache-control'), 'no-cache', path);
    assert.match(page.headers.get('content-type') ?? '', /html/, path);
  }
});
