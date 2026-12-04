import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut } from '../../src/index';
import { mountPoint } from '../helpers';

type Row = { id: number | string; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

function make(from: number, count: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({ id: from + i, name: `Row ${from + i}` }));
}

function setup(data: Row[]) {
  const table = new Tadabut(mountPoint(), {
    data,
    rowId: 'id',
    columns,
    dataTables: { order: [] },
  });

  return table;
}

describe('insertRow with many rows', () => {
  it('tests the table once, not once for each row', () => {
    const table = setup(make(1, 100));
    const row = vi.spyOn(table.getApi(), 'row');

    table.insertRow(make(101, 50));

    const scans = row.mock.calls.filter(([selector]) => typeof selector === 'function');

    expect(scans).toHaveLength(0);
    expect(table.getData()).toHaveLength(150);
  });

  it('refuses an id that is already in the table, and inserts none', () => {
    const table = setup(make(1, 5));

    expect(() => table.insertRow([...make(6, 3), { id: 3, name: 'Again' }])).toThrow(
      'insertRow got the id 3, which is already in the table',
    );

    expect(table.getData()).toHaveLength(5);
  });

  it('refuses an id that is twice in the rows, and inserts none', () => {
    const table = setup(make(1, 5));

    expect(() => table.insertRow([...make(6, 2), { id: 6, name: 'Twice' }])).toThrow('the id 6');

    expect(table.getData()).toHaveLength(5);
  });

  it('counts 3 and "3" as different ids, like one row does', () => {
    const table = setup(make(1, 5));

    table.insertRow([{ id: '3', name: 'Text three' }, ...make(6, 1)]);

    expect(table.getRow('3')?.name).toBe('Text three');
    expect(table.getRow(3)?.name).toBe('Row 3');
    expect(table.getData()).toHaveLength(7);
  });

  it('still refuses an id already in the table for a single row', () => {
    const table = setup(make(1, 5));

    expect(() => table.insertRow({ id: 2, name: 'Again' })).toThrow('the id 2');
  });
});
