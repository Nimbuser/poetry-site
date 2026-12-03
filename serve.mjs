import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT || 4321);

let basePath = '';
try {
  const site = JSON.parse(
    await readFile(new URL('./content/site.json', import.meta.url), 'utf8'),
  );
  if (site.basePath && site.basePath !== '/') {
    basePath = `/${String(site.basePath).replace(/^\/+|\/+$/g, '')}`;
  }
} catch {
  basePath = '';
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);

    if (basePath) {
      if (pathname === basePath) pathname = '/';
      else if (pathname.startsWith(`${basePath}/`)) pathname = pathname.slice(basePath.length);
    }

    if (pathname.endsWith('/')) pathname += 'index.html';

    let file = path.join(ROOT, pathname);
    if (!file.startsWith(ROOT)) {
      response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('403 Forbidden');
      return;
    }

    let found = await findFile(file);
    if (!found && !path.extname(pathname)) {
      found =
        (await findFile(path.join(ROOT, pathname, 'index.html'))) ||
        (await findFile(`${file}.html`));
    }

    if (!found) {
      found = path.join(ROOT, '404.html');
      if (!(await findFile(found))) {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end('404 Not Found');
        return;
      }
      response.statusCode = 404;
    }

    const content = await readFile(found);
    response.setHeader('Content-Type', MIME[path.extname(found)] || 'application/octet-stream');
    response.setHeader('Cache-Control', 'no-store');
    response.end(content);
  } catch (error) {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(`500 Server Error\n${error.message}`);
  }
});

server.listen(PORT, () => {
  console.log(`\n  诗词站点已启动：http://localhost:${PORT}${basePath ? `${basePath}/` : '/'}`);
  console.log('  按 Ctrl+C 停止。\n');
});

async function findFile(file) {
  try {
    const info = await stat(file);
    return info.isFile() ? file : null;
  } catch {
    return null;
  }
}
