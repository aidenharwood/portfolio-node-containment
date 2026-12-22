import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLIENT = fileURLToPath(new URL('..', import.meta.url));
const [SOURCE, MODELS] = [join(CLIENT, 'src'), join(CLIENT, 'models')];
const IMPORT = /(?:from|import)\s*\(?\s*'(\.[^']+)'/g;

const filesIn = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith('.ts')).map((entry) => join(entry.parentPath, entry.name));
const importsOf = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(IMPORT)].map(([, path]) => resolve(dirname(file), path!));

test('the client never reaches for the code that builds models: it draws what the content cache holds', () => {
  const files = filesIn(SOURCE);
  assert.ok(files.length > 200, `${files.length} source files`);
  const reaching = files.flatMap((file) => importsOf(file).filter((path) => path.startsWith(MODELS + sep)).map((path) => `${relative(CLIENT, file)} imports ${relative(CLIENT, path)}`));
  assert.deepEqual(reaching, []);
});

test('the code that builds models never depends on the page it is drawn on', () => {
  const allowed = ['lowpoly', 'cache'].map((folder) => join(SOURCE, folder) + sep);
  const straying = filesIn(MODELS).flatMap((file) =>
    importsOf(file).filter((path) => path.startsWith(SOURCE + sep) && !allowed.some((folder) => path.startsWith(folder))).map((path) => `${relative(CLIENT, file)} imports ${relative(CLIENT, path)}`),
  );
  assert.deepEqual(straying, []);
});
