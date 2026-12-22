// Builds the forwarding site for the old address, thedutchmanjames.github.io.
// Every page of dist/ gets a page that sends the visitor (and Google) to the same page on slotforge.github.io.
// Usage: npm run build, then node scripts/old-address.mjs <folder>   (the folder is published by the old repository)
import fs from 'node:fs/promises';
import path from 'node:path';
const NEW = 'https://slotforge.github.io/';
const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist');
const out = path.resolve(process.argv[2] ?? path.join(root, '.cache/old-address-site'));
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const page = url => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SlotForge has moved</title><link rel="canonical" href="${esc(url)}"><meta http-equiv="refresh" content="0; url=${esc(url)}"><script>location.replace(${JSON.stringify(url)}+location.search+location.hash)</script><style>body{font:16px/1.5 system-ui,sans-serif;background:#18181b;color:#e4e4e7;display:grid;place-items:center;min-height:90vh;margin:0}a{color:#ff6369}</style></head><body><p>SlotForge has moved to <a href="${esc(url)}">${esc(url.replace(/^https:\/\//, ''))}</a>.</p></body></html>\n`;
// Any other address: keep the path and forward it, so links to old files still land on the new site.
const fallback = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SlotForge has moved</title><script>location.replace(${JSON.stringify(NEW.slice(0, -1))}+location.pathname+location.search+location.hash)</script></head><body><p>SlotForge has moved to <a href="${NEW}">slotforge.github.io</a>.</p></body></html>\n`;
async function* pages(dir) {
  for (const e of await fs.readdir(dir, {withFileTypes: true})) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) yield* pages(f);
    else if (e.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(e.name) && e.name !== '404.html') yield path.relative(dist, f).split(path.sep).join('/');
  }
}
await fs.rm(out, {recursive: true, force: true});
let count = 0;
for await (const rel of pages(dist)) {
  const url = NEW + rel.replace(/(^|\/)index\.html$/, '$1');
  await fs.mkdir(path.dirname(path.join(out, rel)), {recursive: true});
  await fs.writeFile(path.join(out, rel), page(url));
  count++;
}
// Pages that no longer exist go to the homepage.
for (const rel of ['library/index.html']) { await fs.mkdir(path.dirname(path.join(out, rel)), {recursive: true}); await fs.writeFile(path.join(out, rel), page(NEW)); count++; }
await fs.writeFile(path.join(out, '404.html'), fallback);
// Search Console keeps its verification for the old property.
for (const f of (await fs.readdir(dist)).filter(f => /^google[0-9a-f]+\.html$/.test(f))) await fs.copyFile(path.join(dist, f), path.join(out, f));
await fs.writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
await fs.writeFile(path.join(out, 'llms.txt'), `# SlotForge has moved\n\nSlotForge now lives at ${NEW}\nThe current index is ${NEW}llms.txt\n`);
console.log(`Wrote ${count} forwarding pages to ${out}.`);
