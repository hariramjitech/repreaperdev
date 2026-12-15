import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');
const publicDir = path.join(frontendRoot, 'public');

test('PWA manifest and social metadata are complete and point to existing assets', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8')
  );

  const has192Any = manifest.icons.some(
    (icon) => icon.sizes === '192x192' && icon.purpose === 'any' && fs.existsSync(path.join(publicDir, icon.src.replace(/^\//, '')))
  );
  const has512Any = manifest.icons.some(
    (icon) => icon.sizes === '512x512' && icon.purpose === 'any' && fs.existsSync(path.join(publicDir, icon.src.replace(/^\//, '')))
  );
  const has512Maskable = manifest.icons.some(
    (icon) => icon.sizes === '512x512' && icon.purpose === 'maskable' && fs.existsSync(path.join(publicDir, icon.src.replace(/^\//, '')))
  );

  assert.equal(has192Any, true, 'manifest must include an existing 192x192 any icon');
  assert.equal(has512Any, true, 'manifest must include an existing 512x512 any icon');
  assert.equal(has512Maskable, true, 'manifest must include an existing 512x512 maskable icon');

  const html = fs.readFileSync(path.join(frontendRoot, 'index.html'), 'utf8');
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/repreaper\.vercel\.app\/"\s*\/>/);
  assert.match(html, /<meta\s+property="og:url"\s+content="https:\/\/repreaper\.vercel\.app\/"\s*\/>/);
  assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/repreaper\.vercel\.app\/og-image\.png"\s*\/>/);
  assert.match(html, /<meta\s+name="twitter:image"\s+content="https:\/\/repreaper\.vercel\.app\/og-image\.png"\s*\/>/);
  assert.equal(fs.existsSync(path.join(publicDir, 'og-image.png')), true);
});
