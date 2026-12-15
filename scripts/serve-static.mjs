#!/usr/bin/env node
/**
 * Serves the static export in `out/` the way Firebase Hosting does with
 * `cleanUrls: true`: /collections → menu.html, unknown paths → 404.html with status 404.
 * For local previews and the E2E tests only; production uses the static host.
 *
 *   npm run build && npm start            # http://localhost:3000
 *   PORT=3100 node scripts/serve-static.mjs
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "out");
const port = Number(process.env.PORT ?? 3000);

if (!existsSync(join(root, "index.html"))) {
  console.error(`No static export found in ${root}. Run "npm run build" first.`);
  process.exit(1);
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const isFile = (path) => existsSync(path) && statSync(path).isFile();

function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const candidate = resolve(root, clean);
  if (!candidate.startsWith(root)) return null; // path traversal
  for (const path of [candidate, `${candidate}.html`, join(candidate, "index.html")]) {
    if (isFile(path)) return path;
  }
  return null;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  // Firebase Hosting with cleanUrls redirects /page.html to /page.
  if (pathname.endsWith(".html") && pathname !== "/404.html") {
    response.writeHead(301, { location: pathname.replace(/(index)?\.html$/, "") || "/" }).end();
    return;
  }
  const file = resolveFile(pathname);
  const status = file ? 200 : 404;
  const path = file ?? join(root, "404.html");
  response.writeHead(status, {
    "content-type": types[extname(path)] ?? "application/octet-stream",
    "x-content-type-options": "nosniff",
  });
  createReadStream(path).pipe(response);
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
