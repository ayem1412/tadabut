import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, settle, waiting } from '../helpers';

type Row = { id: number; name: string; countryId: number | null };

function rows(): Row[] {
  return [
    { id: 1, name: 'Amina', countryId: 1 },
    { id: 2, name: 'Omar', countryId: 1 },
  ];
}

const columns: Column<Row>[] = [
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
  { title: 'ID', prop: 'id' },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    dataTables: { order: [] },
    ...options,
  });

  return { container, table };
}

describe('after destroy', () => {
  it('refuses to open a row', () => {
    const loadOptions = vi.fn(() => [{ value: 1, label: 'Morocco' }]);
    const { table } = setup({
      columns: [
        { title: 'Name', prop: 'name', editor: { type: 'text' } },
        { title: 'Country', prop: 'countryId', editor: { type: 'select', options: loadOptions } },
      ],
    });

    table.destroy();

    expect(table.edit(1)).toBe(false);
    expect(table.isEditing(1)).toBe(false);
    expect(loadOptions).not.toHaveBeenCalled();
  });

  it('refuses to delete a row, and never calls onDelete', async () => {
    const onDelete = vi.fn();
    const { table } = setup({ onDelete });

    table.destroy();

    expect(await table.delete(2)).toBe(false);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("doesn't call onDelete when the delete question is answered later", async () => {
    const onDelete = vi.fn();
    const answer = waiting<boolean>();
    const { container, table } = setup({ onDelete, confirmDelete: answer.fn });

    container.querySelector<HTMLElement>('[data-tdb-action="delete"]')?.click();
    table.destroy();
    answer.resolve(true);
    await settle();

    expect(onDelete).not.toHaveBeenCalled();
  });

  it('refuses to change the rows', () => {
    const { table } = setup();

    table.destroy();
    table.setData([{ id: 9, name: 'Nadia', countryId: null }]);
    table.insertRow({ id: 10, name: 'Sara', countryId: null });

    expect(table.getData().map((row) => row.id)).toEqual([1, 2]);
    expect(table.updateRow({ id: 1, name: 'Changed', countryId: null })).toBe(false);
    expect(table.removeRow(1)).toBe(false);
    expect(table.getRow(1)?.name).toBe('Amina');
  });

  it('refuses to open the new row again, with autoAdd', () => {
    const { table } = setup({ autoAdd: {}, onAdd: () => {} });

    table.destroy();
    table.setEditable(false);
    table.setEditable(true);

    expect(table.isAdding()).toBe(false);
    expect(table.add()).toBe(false);
  });

  it('refuses to select, highlight or open a detail', () => {
    const { table } = setup({
      selection: true,
      currentRow: true,
      detail: () => 'About',
    });

    table.destroy();
    table.select([1]);
    table.openDetail(1);

    expect(table.getSelected()).toEqual([]);
    expect(table.setCurrent(1)).toBe(false);
    expect(table.isDetailOpen(1)).toBe(false);
  });

  it('asks the server nothing more on reload', async () => {
    const server = vi.fn(async () => ({ rows: rows(), count: 2 }));
    const container = mountPoint();
    const table = new Tadabut<Row>(container, { rowId: 'id', columns, server });
    await settle();
    const calls = server.mock.calls.length;

    table.destroy();
    table.reload();
    await settle();

    expect(server.mock.calls).toHaveLength(calls);
  });

  it('can be destroyed twice', () => {
    const { table } = setup();

    table.destroy();

    expect(() => table.destroy()).not.toThrow();
  });
});
