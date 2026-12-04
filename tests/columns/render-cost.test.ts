import { describe, expect, it } from 'vitest';

import { html, Tadabut } from '../../src/index';
import { mountPoint } from '../helpers';

type Row = { id: number; name: string };

const rows: Row[] = Array.from({ length: 200 }, (_, i) => ({ id: i, name: `Name ${i}` }));

function renderCalls(options: { searchable?: boolean; autoWidth?: boolean }): number {
  let calls = 0;

  new Tadabut<Row>(mountPoint(), {
    data: rows,
    rowId: 'id',
    columns: [
      { title: 'ID', prop: 'id' },
      {
        title: 'Name',
        prop: 'name',
        searchable: options.searchable,
        render: (value) => {
          calls += 1;

          return html`<b>${value}</b>`;
        },
      },
    ],
    dataTables: options.autoWidth === undefined ? {} : { autoWidth: options.autoWidth },
  });

  return calls;
}

describe('a render that returns an element', () => {
  it('runs twice for every row, not only the 10 shown', () => {
    expect(renderCalls({})).toBe(400);
  });

  it('runs once for every row with autoWidth: false, for the search text', () => {
    expect(renderCalls({ autoWidth: false })).toBe(210);
  });

  it('runs once for every row with searchable: false, to measure the widths', () => {
    expect(renderCalls({ searchable: false })).toBe(200);
  });

  it('runs only for the rows shown with both', () => {
    expect(renderCalls({ searchable: false, autoWidth: false })).toBe(10);
  });
});
