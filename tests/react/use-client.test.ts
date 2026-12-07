import { build } from 'tsdown';
import { describe, expect, it } from 'vitest';

/** The code the project's own tsdown config builds for `tadabut/react`, kept in memory. */
async function builtReact(): Promise<string> {
  const handle = await build({
    config: 'tsdown.config.ts',
    dts: false,
    exports: false,
    publint: false,
    attw: false,
    write: false,
    logLevel: 'silent',
  });

  const chunk = handle.bundles
    .flatMap((bundle) => bundle.chunks)
    .find((item) => item.type === 'chunk' && item.fileName === 'react.js');

  return chunk?.type === 'chunk' ? chunk.code : '';
}

describe('the built React entry', () => {
  it("starts with 'use client', so Next.js can import it from a Server Component", async () => {
    const code = await builtReact();

    expect(code.split('\n')[0]).toBe('"use client";');
  }, 60_000);
});
