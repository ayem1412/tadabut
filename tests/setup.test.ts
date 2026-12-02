import DataTable from 'datatables.net';
import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut } from '../src/index';
import { mountPoint } from './helpers';

type Row = { id: number; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

describe('the test setup', () => {
  it('leaves two tables behind, without destroying them', () => {
    for (let i = 0; i < 2; i++) {
      new Tadabut(mountPoint(), { data: [{ id: 1, name: 'Amina' }], rowId: 'id', columns });
    }

    expect(DataTable.tables()).toHaveLength(2);
  });

  it('starts with no table left from the test before', () => {
    expect(DataTable.tables()).toHaveLength(0);
  });

  it('stubs a global and spies on console.error, without putting them back', () => {
    vi.stubGlobal('reportError', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(vi.isMockFunction(globalThis.reportError)).toBe(true);
    expect(vi.isMockFunction(console.error)).toBe(true);
  });

  it('gets the real global and the real console.error back', () => {
    expect(vi.isMockFunction(globalThis.reportError)).toBe(false);
    expect(vi.isMockFunction(console.error)).toBe(false);
  });
});
