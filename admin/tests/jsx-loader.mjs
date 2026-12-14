import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';

export async function resolve(specifier, context, nextResolve) {
  if (
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    !/\.[a-z0-9]+$/i.test(specifier)
  ) {
    for (const ext of ['.js', '.jsx', '/index.js', '/index.jsx']) {
      try {
        return await nextResolve(specifier + ext, context);
      } catch {
        // Try next extension
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.jsx')) {
    const filePath = fileURLToPath(url);
    const source = await readFile(filePath, 'utf8');
    const result = await transformWithOxc(source, filePath, {
      lang: 'jsx',
      jsx: { runtime: 'automatic' },
    });
    return {
      format: 'module',
      source: result.code,
      shortCircuit: true,
    };
  }
  return nextLoad(url, context);
}
