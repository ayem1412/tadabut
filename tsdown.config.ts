import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    react: 'src/react/index.tsx',
    vue: 'src/vue/index.ts',
  },

  format: 'esm',
  platform: 'browser',
  target: 'es2022',

  dts: true,

  outputOptions: {
    comments: { legal: true, annotation: true, jsdoc: false },
    banner: (chunk) => (chunk.name === 'react' ? "'use client';" : ''),
  },

  exports: true,

  publint: {
    enabled: 'ci-only',
  },
  attw: {
    enabled: 'ci-only',
    profile: 'esm-only',
    level: 'error',
  },
});
