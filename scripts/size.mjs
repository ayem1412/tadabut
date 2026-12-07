import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { rolldown } from 'rolldown';

/** The most gzip bytes `{ Tadabut }` may have. Raise it on purpose, in a PR that says why. */
const BUDGET = Number(process.env.SIZE_BUDGET_GZIP ?? 16_500);

const dist = resolve(process.argv[2] ?? resolve(import.meta.dirname, '..', 'dist'));
const ENTRY = '\0size-entry';

const cases = [
  { label: 'tadabut (everything)', file: 'index.js', code: (from) => `export * from '${from}';` },
  {
    label: '{ Tadabut } only',
    file: 'index.js',
    code: (from) => `export { Tadabut } from '${from}';`,
    budgeted: true,
  },
  { label: '{ html } only', file: 'index.js', code: (from) => `export { html } from '${from}';` },
  {
    label: '{ formatMoney } only',
    file: 'index.js',
    code: (from) => `export { formatMoney } from '${from}';`,
  },
  { label: 'tadabut/react', file: 'react.js', code: (from) => `export * from '${from}';` },
  { label: 'tadabut/vue', file: 'vue.js', code: (from) => `export * from '${from}';` },
];

/**
 * Writes a number with thousands separators.
 * @param {number} value The number of bytes.
 * @returns {string} For example `15,942`.
 */
function bytes(value) {
  return value.toLocaleString('en-US');
}

/**
 * Bundles one import the way a user's bundler would, and measures the result.
 * @param {string} source The code of the one-line entry module.
 * @returns {Promise<{ minified: number, gzip: number, brotli: number }>} The sizes in bytes.
 */
async function measure(source) {
  const bundle = await rolldown({
    input: ENTRY,
    external: [/^datatables\.net/, /^react/, /^vue/],
    logLevel: 'silent',
    plugins: [
      {
        name: 'size-entry',
        resolveId: (id) => (id === ENTRY ? id : null),
        load: (id) => (id === ENTRY ? source : null),
      },
    ],
  });
  const { output } = await bundle.generate({ format: 'esm', minify: true });
  await bundle.close();
  const code = Buffer.from(output[0].code);
  return {
    minified: code.length,
    gzip: gzipSync(code, { level: 9 }).length,
    brotli: brotliCompressSync(code).length,
  };
}

const results = [];
let budgeted = 0;

for (const { label, file, code, budgeted: isBudgeted } of cases) {
  const sizes = await measure(code(resolve(dist, file).replaceAll('\\', '/')));
  results.push({ label, ...sizes });
  if (isBudgeted) {
    budgeted = sizes.gzip;
  }
}

const overBudget = budgeted > BUDGET;
const verdict = `${overBudget ? 'Over' : 'Within'} the budget: { Tadabut } is ${bytes(budgeted)} of ${bytes(BUDGET)} bytes gzip.`;

const width = Math.max(...results.map((row) => row.label.length));
const lines = [
  `${'Import'.padEnd(width)}  ${'Minified'.padStart(9)}  ${'gzip'.padStart(8)}  ${'brotli'.padStart(8)}`,
];
for (const row of results) {
  lines.push(
    `${row.label.padEnd(width)}  ${bytes(row.minified).padStart(9)}  ${bytes(row.gzip).padStart(8)}  ${bytes(row.brotli).padStart(8)}`,
  );
}
console.log(`\n${lines.join('\n')}\n\n${overBudget ? '✗' : '✓'} ${verdict}\n`);

if (process.env.GITHUB_STEP_SUMMARY) {
  const markdown = [
    '### Bundle size',
    '',
    '| Import | Minified | gzip | brotli |',
    '| --- | ---: | ---: | ---: |',
    ...results.map(
      (row) =>
        `| \`${row.label}\` | ${bytes(row.minified)} | ${bytes(row.gzip)} | ${bytes(row.brotli)} |`,
    ),
    '',
    verdict,
    '',
  ];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown.join('\n'));
}

if (overBudget) {
  console.error(
    `::error::${verdict} Make it smaller, or raise BUDGET in scripts/size.mjs and say why.`,
  );
  process.exit(1);
}
