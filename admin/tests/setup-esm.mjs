import { register } from 'node:module';

const hooksSource = `
export async function resolve(specifier, context, nextResolve) {
  if (
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    !/\\.[a-z0-9]+$/i.test(specifier)
  ) {
    try {
      return await nextResolve(specifier + '.js', context);
    } catch {
      try {
        return await nextResolve(specifier + '/index.js', context);
      } catch {
        // Fall back to standard ESM resolution error
      }
    }
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(hooksSource)}`);
