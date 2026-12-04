import { describe, expect, it } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, search, settle, type } from '../helpers';

type Row = { id: number; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

function rows(): Row[] {
  return [
    { id: 1, name: 'Amina' },
    { id: 2, name: 'Omar' },
    { id: 3, name: 'Salma' },
  ];
}

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    onDelete: () => {},
    onSave: (row) => row,
    dataTables: { order: [[1, 'asc']] },
    ...options,
  });

  const names = () =>
    [...container.querySelectorAll<HTMLTableRowElement>('tbody tr')].map(
      (tr) => tr.cells[1]?.textContent,
    );

  /** Counts the times DataTables sorts or searches all the rows again. */
  const watch = () => {
    const counts = { order: 0, search: 0 };
    table.getApi().on('order.test', () => {
      counts.order += 1;
    });
    table.getApi().on('search.test', () => {
      counts.search += 1;
    });

    return counts;
  };

  return { container, table, names, watch };
}

describe('closing a row without a change', () => {
  it('does not sort or search again on Cancel', async () => {
    const { table, names, watch } = setup();
    table.edit(2);
    await settle();
    const counts = watch();

    table.cancel(2);

    expect(counts).toEqual({ order: 0, search: 0 });
    expect(names()).toEqual(['Amina', 'Omar', 'Salma']);
  });

  it('brings the old text back on Cancel, with a search and a sort on', async () => {
    const { container, table, names } = setup();
    search(container, 'ma');
    table.edit(2);
    await settle();
    type(container.querySelector('tbody input') as HTMLInputElement, 'Zed');

    table.cancel(2);

    expect(names()).toEqual(['Omar', 'Salma']);
    expect(container.querySelector('tbody input')).toBeNull();
  });

  it('does not sort or search again when the delete question is answered No', async () => {
    const { container, names, watch } = setup({ confirmDelete: undefined });
    const watching = watch();
    (container.querySelector('[data-tdb-action="delete"]') as HTMLElement).click();
    const asked = { ...watching };

    (container.querySelector('[data-tdb-action="keep"]') as HTMLElement).click();

    expect(watching).toEqual(asked);
    expect(names()).toEqual(['Amina', 'Omar', 'Salma']);
  });

  it('does not sort or search again when editing is turned off with rows open', async () => {
    const { table, names, watch } = setup();
    table.edit(1);
    table.edit(2);
    await settle();
    const counts = watch();

    table.setEditable(false);

    expect(counts).toEqual({ order: 0, search: 0 });
    expect(names()).toEqual(['Amina', 'Omar', 'Salma']);
  });
});

describe('showing new data', () => {
  it('still sorts again after a save, so the row moves', async () => {
    const { container, table, names, watch } = setup();
    table.edit(1);
    await settle();
    type(container.querySelector('tbody input') as HTMLInputElement, 'Zed');
    const counts = watch();

    await table.save(1);

    expect(counts.order).toBeGreaterThan(0);
    expect(names()).toEqual(['Omar', 'Salma', 'Zed']);
  });

  it('still sorts again after updateRow', () => {
    const { table, names, watch } = setup();
    const counts = watch();

    table.updateRow({ id: 1, name: 'Zed' });

    expect(counts.order).toBeGreaterThan(0);
    expect(names()).toEqual(['Omar', 'Salma', 'Zed']);
  });
});
