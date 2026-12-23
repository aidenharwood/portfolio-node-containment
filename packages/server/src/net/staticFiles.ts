import { existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.cache': 'application/octet-stream',
};

const COMPRESSED = new Set(['.html', '.js', '.css', '.svg', '.json']);
const KEEP = 'public, max-age=31536000, immutable';
const RECHECK = 'no-cache';
const BROTLI_QUALITY = 9;
const GZIP_LEVEL = 9;

type Encoding = 'br' | 'gzip';

const ENCODERS: Readonly<Record<Encoding, (body: Buffer) => Promise<Buffer>>> = {
  br: (body) => promisify(brotliCompress)(body, { params: { [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY, [constants.BROTLI_PARAM_SIZE_HINT]: body.length } }),
  gzip: (body) => promisify(gzip)(body, { level: GZIP_LEVEL }),
};

function encodingFor(accepted: string | undefined): Encoding | null {
  const offers = new Set(
    (accepted ?? '').split(',').flatMap((offer) => {
      const [name, ...parameters] = offer.trim().toLowerCase().split(/\s*;\s*/);
      return name && !parameters.some((parameter) => /^q=0(\.0*)?$/.test(parameter)) ? [name] : [];
    }),
  );
  if (offers.has('br')) return 'br';
  return offers.has('gzip') ? 'gzip' : null;
}

export function createStaticFileHandler(rootDirectory: string) {
  const root = normalize(rootDirectory);
  const indexPath = join(root, 'index.html');
  const hashed = join(root, 'assets') + sep;
  const encoded = new Map<string, { readonly changed: number; readonly body: Promise<Buffer> }>();

  const encodedBody = (filePath: string, encoding: Encoding): Promise<Buffer> => {
    const key = `${encoding}:${filePath}`;
    const changed = statSync(filePath).mtimeMs;
    const known = encoded.get(key);
    if (known?.changed === changed) return known.body;
    const body = ENCODERS[encoding](readFileSync(filePath));
    encoded.set(key, { changed, body });
    return body;
  };

  return (request: IncomingMessage, response: ServerResponse): void => {
    if (!existsSync(indexPath)) {
      response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Client not built. Run "npm run build" or use "npm run dev" and open http://localhost:5173.');
      return;
    }

    const requestedPath = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const candidate = normalize(join(root, requestedPath));
    const insideRoot = candidate === root || candidate.startsWith(root + sep);
    const filePath = insideRoot && existsSync(candidate) && statSync(candidate).isFile() ? candidate : indexPath;
    const extension = extname(filePath);
    const compressible = COMPRESSED.has(extension);
    const headers = {
      'content-type': CONTENT_TYPES[extension] ?? 'application/octet-stream',
      'cache-control': filePath.startsWith(hashed) ? KEEP : RECHECK,
      'x-content-type-options': 'nosniff',
      ...(compressible ? { vary: 'accept-encoding' } : {}),
    };
    const sendPlain = (): void => {
      const body = readFileSync(filePath);
      response.writeHead(200, { ...headers, 'content-length': body.length });
      response.end(body);
    };
    const encoding = compressible ? encodingFor(request.headers['accept-encoding']) : null;
    if (!encoding) {
      sendPlain();
      return;
    }
    encodedBody(filePath, encoding).then((body) => {
      response.writeHead(200, { ...headers, 'content-encoding': encoding, 'content-length': body.length });
      response.end(body);
    }, sendPlain);
  };
}
