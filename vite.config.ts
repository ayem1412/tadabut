import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { dirname, extname, join, posix, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { defineConfig, type Plugin } from 'vite';

/** What to send for the files the no-bundler page asks for. */
const mediaTypes: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
};

/** Sends a file, or a 404 that says which one is missing and how to make it. */
async function sendFile(response: ServerResponse, file: string, missing: string): Promise<void> {
  try {
    await stat(file);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end(`${file} is missing. ${missing}`);

    return;
  }

  response.writeHead(200, {
    'Content-Type': mediaTypes[extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(response);
}

/**
 * Serves the no-bundler page as it is, plus the built package and DataTables
 * under `/lib/`. It runs before Vite's own middlewares, so the page keeps its
 * import map and bare names instead of being rewritten, which is the whole
 * point of it. It reads the whole URL itself, and the folders come from
 * Vite's own root, so it works on every system and wherever the command was
 * run from.
 */
function noBundlerPage(): Plugin {
  let repository = process.cwd();

  return {
    name: 'playground-no-bundler',
    configResolved(config) {
      repository = dirname(config.root);
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const [url] = (request.url ?? '/').split('?');
        const path = posix.normalize(url ?? '/');

        if (path === '/no-bundler/' || path === '/no-bundler/index.html') {
          void sendFile(
            response,
            resolve(repository, 'playground/no-bundler/index.html'),
            'Is the playground folder complete?',
          );

          return;
        }

        const [, lib, name, ...rest] = path.split('/');
        const folders: Record<string, string> = {
          tadabut: resolve(repository, 'dist'),
          'datatables.net': resolve(repository, 'node_modules/datatables.net'),
          'datatables.net-dt': resolve(repository, 'node_modules/datatables.net-dt'),
        };
        const folder = name === undefined ? undefined : folders[name];

        if (lib !== 'lib' || folder === undefined || rest.length === 0 || rest.includes('..')) {
          next();

          return;
        }

        void sendFile(
          response,
          join(folder, ...rest),
          name === 'tadabut' ? 'Run "pnpm build" to make dist/.' : 'Run "pnpm install".',
        );
      });
    },
  };
}

export default defineConfig({
  root: 'playground',
  plugins: [react(), vue(), noBundlerPage()],
  server: {
    open: '/',
  },
});
