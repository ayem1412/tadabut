import { describe, it } from 'vitest';

import { type Column, Tadabut } from '../../src/index';
import { goToPage, mountPoint } from '../helpers';

type Row = { id: number; name: string; city: string; salary: number };

/** `count` rows: ids 1 to `count`, salaries 1 000 and up. */
function rows(count: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `N${i}`,
    city: i % 3 === 0 ? 'Rabat' : 'Casablanca',
    salary: 1000 + (i % 500),
  }));
}

const columns: Column<Row>[] = [
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
  { title: 'City', prop: 'city' },
  { title: 'Salary', prop: 'salary', editor: { type: 'money' }, total: 'sum' },
];

/** A table with `count` rows, selection and totals over every row, in the page. */
function build(count: number): { table: Tadabut<Row>; container: HTMLElement } {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(count),
    rowId: 'id',
    columns,
    selection: true,
    totalRows: 'all',
    dataTables: { order: [] },
  });

  return { table, container };
}

describe('setData', () => {
  it('10 000 rows', async ({ bench }) => {
    const { table } = build(10_000);
    const data = rows(10_000);

    await bench('setData, 10 000 rows', () => {
      table.setData(data);
    }).run();
  });

  it('100 000 rows', async ({ bench }) => {
    const { table } = build(100_000);
    const data = rows(100_000);

    await bench('setData, 100 000 rows', () => {
      table.setData(data);
    }).run();
  });
});

describe('a page change with totals and selection on', () => {
  it('10 000 rows', async ({ bench }) => {
    const { container } = build(10_000);
    let next = 1;

    await bench('page change, 10 000 rows', () => {
      goToPage(container, next);
      next = next === 1 ? 2 : 1;
    }).run();
  });
});

describe('select all', () => {
  it('10 000 rows', async ({ bench }) => {
    const { table, container } = build(10_000);
    const header = container.querySelector<HTMLInputElement>('thead .tdb-select-all');

    await bench('select all, 10 000 rows', () => {
      header?.click();
      table.clearSelection();
    }).run();
  });
});

describe('getRow in a loop', () => {
  it('10 000 rows', async ({ bench }) => {
    const { table } = build(10_000);

    await bench('getRow, 1 000 lookups in 10 000 rows', () => {
      for (let id = 1; id <= 10_000; id += 10) {
        table.getRow(id);
      }
    }).run();
  });
});

describe('one row at a time', () => {
  it('select and unselect, 10 000 rows', async ({ bench }) => {
    const { table } = build(10_000);

    await bench('select and unselect one row, 10 000 rows', () => {
      table.select(5000);
      table.deselect(5000);
    }).run();
  });

  it('setCurrent, 10 000 rows', async ({ bench }) => {
    const container = mountPoint();
    const table = new Tadabut(container, {
      data: rows(10_000),
      rowId: 'id',
      columns,
      currentRow: true,
      dataTables: { order: [] },
    });
    let id = 5000;

    await bench('setCurrent, 10 000 rows', () => {
      id = id === 5000 ? 5001 : 5000;
      table.setCurrent(id);
    }).run();
  });
});

describe('opening the editor', () => {
  it('10 000 rows', async ({ bench }) => {
    const { table } = build(10_000);

    await bench('edit and cancel, 10 000 rows', () => {
      table.edit(5);
      table.cancel(5);
    }).run();
  });
});
