import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? resolve(import.meta.dirname, '..'));

/**
 * The files the package exports to users, read from `exports` in package.json.
 * @returns {Promise<string[]>} Paths relative to the package folder.
 */
async function exportedFiles() {
  const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  return Object.values(pkg.exports ?? {}).filter(
    (file) => typeof file === 'string' && file.endsWith('.js'),
  );
}

const files = await exportedFiles();
let failed = false;

if (files.length === 0) {
  console.error('package.json exports no .js file.');
  failed = true;
}

for (const file of files) {
  try {
    const exported = await import(pathToFileURL(resolve(root, file)).href);
    if (Object.keys(exported).length === 0) {
      throw new Error('it exports nothing');
    }
    console.log(`ok   ${file}`);
  } catch (error) {
    failed = true;
    console.error(`FAIL ${file}: ${error instanceof Error ? error.message : error}`);
  }
}

process.exit(failed ? 1 : 0);
