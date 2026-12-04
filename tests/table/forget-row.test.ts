import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, settle } from '../helpers';

type Row = { id: number; name: string };

function rows(): Row[] {
  return Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
}

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    selection: true,
    currentRow: true,
    detail: () => 'detail',
    onDelete: () => {},
    confirmDelete: false,
    dataTables: { order: [] },
    ...options,
  });

  const copies = () => {
    const calls = vi.spyOn(table.getApi(), 'rows');

    return () => calls.mock.calls.filter((args) => args.length === 0).length;
  };

  return { table, copies };
}

describe('a row that leaves the table', () => {
  it('is forgotten without copying the table, with removeRow', async () => {
    const { table, copies } = setup();
    table.select([2, 3]);
    table.setCurrent(1);
    table.openDetail(1);
    await settle();
    const count = copies();

    expect(table.removeRow(1)).toBe(true);

    expect(count()).toBe(0);
    expect(table.getSelected().map((row) => row.id)).toEqual([2, 3]);
    expect(table.getCurrent()).toBeUndefined();
    expect(table.isDetailOpen(1)).toBe(false);
  });

  it('is forgotten without copying the table, with delete', async () => {
    const { table, copies } = setup();
    table.select([2, 3]);
    table.setCurrent(1);
    table.openDetail(1);
    await settle();
    const count = copies();

    expect(await table.delete(1)).toBe(true);

    expect(count()).toBe(0);
    expect(table.getSelected().map((row) => row.id)).toEqual([2, 3]);
    expect(table.getCurrent()).toBeUndefined();
    expect(table.isDetailOpen(1)).toBe(false);
  });

  it('tells onCurrentChange and onSelect once', async () => {
    const onCurrentChange = vi.fn();
    const onSelect = vi.fn();
    const { table } = setup({ onCurrentChange, onSelect });
    table.select([1, 2]);
    table.setCurrent(1);
    onCurrentChange.mockClear();
    onSelect.mockClear();

    table.removeRow(1);

    expect(onCurrentChange).toHaveBeenCalledTimes(1);
    expect(onCurrentChange).toHaveBeenCalledWith(null);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('leaves the other rows alone', async () => {
    const onCurrentChange = vi.fn();
    const onSelect = vi.fn();
    const { table } = setup({ onCurrentChange, onSelect });
    table.select([2, 3]);
    table.setCurrent(3);
    table.openDetail(2);
    await settle();
    onCurrentChange.mockClear();
    onSelect.mockClear();

    table.removeRow(1);
    await table.delete(4);

    expect(table.getSelected().map((row) => row.id)).toEqual([2, 3]);
    expect(table.getCurrent()?.id).toBe(3);
    expect(table.isDetailOpen(2)).toBe(true);
    expect(onCurrentChange).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('stops the detail load that was still running', async () => {
    let signal: AbortSignal | undefined;
    const { table } = setup({
      detail: (_row, context) => {
        signal = context.signal;

        return new Promise<string>(() => {});
      },
    });
    table.openDetail(1);

    table.removeRow(1);

    expect(signal?.aborted).toBe(true);
  });
});
