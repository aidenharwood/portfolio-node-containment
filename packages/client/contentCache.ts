import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

const WRITER = here('./models/write.ts');
const SOURCES = [here('./models'), here('./src/lowpoly'), here('./src/cache'), here('../shared/src')];
const SHELF = here('../../node_modules/.cache/containment');
const KEPT = 4;
const ROUTE = '/content.cache';
const VIRTUAL = 'virtual:content-cache';
const RESOLVED = `\0${VIRTUAL}`;

const filesIn = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && /\.(ts|json)$/.test(entry.name)).map((entry) => join(entry.parentPath, entry.name)).sort();

function digestOf(folders: readonly string[]): string {
  const hash = createHash('sha256');
  for (const folder of folders) for (const file of filesIn(folder)) hash.update(relative(folder, file)).update(readFileSync(file));
  return hash.digest('hex').slice(0, 16);
}

function tidy(): void {
  const files = readdirSync(SHELF).filter((name) => name.endsWith('.cache')).map((name) => join(SHELF, name));
  const byAge = files.map((file) => ({ file, at: statSync(file).mtimeMs })).sort((left, right) => right.at - left.at);
  for (const { file } of byAge.slice(KEPT)) rmSync(file, { force: true });
}

export interface BakedCache {
  readonly file: string;
  readonly digest: string;
}

export function bakedCache(): BakedCache {
  const digest = digestOf(SOURCES);
  const file = join(SHELF, `${digest}.cache`);
  if (existsSync(file)) return { file, digest };
  mkdirSync(SHELF, { recursive: true });
  const draft = join(SHELF, `${digest}.${process.pid}.draft`);
  execFileSync(process.execPath, ['--no-warnings=ExperimentalWarning', WRITER, draft], { stdio: ['ignore', 'inherit', 'inherit'] });
  renameSync(draft, file);
  tidy();
  return { file, digest };
}

export function contentCachePlugin(): Plugin {
  let building = false;
  return {
    name: 'containment-content-cache',
    configResolved(config) {
      building = config.command === 'build';
    },
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return undefined;
      const { file, digest } = bakedCache();
      if (!building) return `export default ${JSON.stringify(`${ROUTE}?${digest}`)};`;
      const asset = this.emitFile({ type: 'asset', name: 'content.cache', source: readFileSync(file) });
      return `export default import.meta.ROLLUP_FILE_URL_${asset};`;
    },
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) => {
        const file = Object.keys(bundle ?? {}).find((name) => name.endsWith('.cache'));
        return file ? [{ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: true, href: `./${file}` }, injectTo: 'head' }] : [];
      },
    },
    configureServer(server) {
      server.watcher.add(SOURCES);
      server.watcher.on('change', (path) => {
        const outside = SOURCES.every((folder) => !path.startsWith(folder + sep));
        if (outside) return;
        const known = server.moduleGraph.getModuleById(RESOLVED);
        if (!known) return;
        server.moduleGraph.invalidateModule(known);
        server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(ROUTE, (_request, response) => {
        response.setHeader('Content-Type', 'application/octet-stream');
        response.end(readFileSync(bakedCache().file));
      });
    },
  };
}
