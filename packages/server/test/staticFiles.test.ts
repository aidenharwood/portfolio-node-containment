import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { createStaticFileHandler } from '../src/net/staticFiles.ts';

type Ask = (path: string, headers?: Record<string, string>) => Promise<Response>;

async function serving(t: TestContext, files: Readonly<Record<string, string | Buffer>>): Promise<Ask> {
  const root = mkdtempSync(join(tmpdir(), 'client-'));
  mkdirSync(join(root, 'assets'));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(root, name), body);
  const server = createServer(createStaticFileHandler(root));
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  t.after(() => {
    server.close();
    rmSync(root, { recursive: true, force: true });
  });
  return (path, headers = {}) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, { headers });
}

test('built files are kept by the browser, and the page itself is checked every time', async (t) => {
  const ask = await serving(t, { 'index.html': '<!doctype html>', 'assets/content-1a2b.cache': Buffer.from([1, 2, 3]) });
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

test('scripts are compressed for browsers that accept it, and files that already are stay as they were', async (t) => {
  const script = 'export const city = "New Meridian";\n'.repeat(400);
  const ask = await serving(t, { 'index.html': '<!doctype html>', 'assets/index-1a2b.js': script, 'assets/content-1a2b.cache': Buffer.alloc(4000) });
  for (const [accepted, encoding] of [['gzip, deflate, br', 'br'], ['gzip', 'gzip'], ['br;q=0, gzip', 'gzip'], ['identity', null]] as const) {
    const answer = await ask('/assets/index-1a2b.js', { 'accept-encoding': accepted });
    assert.equal(answer.headers.get('content-encoding'), encoding, accepted);
    assert.equal(answer.headers.get('vary'), 'accept-encoding');
    if (encoding) assert.ok(Number(answer.headers.get('content-length')) < script.length / 10);
    assert.equal(await answer.text(), script);
  }
  const cache = await ask('/assets/content-1a2b.cache', { 'accept-encoding': 'br' });
  assert.equal(cache.headers.get('content-encoding'), null);
  assert.equal((await cache.arrayBuffer()).byteLength, 4000);
});
