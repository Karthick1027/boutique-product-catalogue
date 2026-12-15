#!/usr/bin/env node
/**
 * Post-build step for the static export (runs as part of `npm run build`).
 *
 * Next.js writes the per-page data used for link prefetching in nested folders,
 * e.g. collections/__next.!KHN0b3JlKQ/collections/__PAGE__.txt, while the browser requests
 * the dot-joined name collections/__next.!KHN0b3JlKQ.collections.__PAGE__.txt. A static host
 * (Firebase Hosting, Vercel, nginx) would answer those requests with the 404
 * page. This writes a copy of each file under the name the browser asks for;
 * the originals stay in place.
 */
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.argv[2] ?? process.env.NEXT_DIST_DIR ?? "out";
if (!existsSync(join(root, "index.html"))) {
  console.error(`flatten-segment-files: no static export in ${root}`);
  process.exit(1);
}

function* filesIn(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* filesIn(path);
    else yield path;
  }
}

let copied = 0;
function visit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const path = join(dir, entry.name);
    if (entry.name.startsWith("__next.")) {
      for (const file of filesIn(path)) {
        const flat = join(dir, `${entry.name}.${relative(path, file).split(sep).join(".")}`);
        if (!existsSync(flat)) {
          copyFileSync(file, flat);
          copied++;
        }
      }
    } else {
      visit(path);
    }
  }
}

visit(root);
console.log(`flatten-segment-files: ${copied} prefetch file(s) added in ${root}`);
