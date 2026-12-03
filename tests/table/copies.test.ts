import { describe, expect, it } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, settle, type, waiting } from '../helpers';

type Row = { id: number; name: string; salary: number };

/** 3 rows: ids 1 to 3. */
function rows(): Row[] {
  return [
    { id: 1, name: 'Amina', salary: 10 },
    { id: 2, name: 'Omar', salary: 20 },
    { id: 3, name: 'Sara', salary: 30 },
  ];
}

const columns: Column<Row>[] = [
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
  { title: 'Salary', prop: 'salary', total: 'sum' },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const data = rows();
  const table = new Tadabut(container, {
    data,
    rowId: 'id',
    columns,
    dataTables: { order: [] },
    ...options,
  });

  /** Changes a row Tadabut handed out, like careless user code would. */
  const spoil = (row: Row | undefined) => {
    if (row !== undefined) {
      row.salary = 9999;
    }
  };

  /** Row 1 must still be the one the table was given, everywhere. */
  const untouched = () => {
    expect(table.getRow(1)?.salary).toBe(10);
    expect(table.getTotals().salary).toBe(60);
    expect(data[0]?.salary).toBe(10);
  };

  const firstCell = () => container.querySelector<HTMLElement>('tbody td') as HTMLElement;
  const action = (name: string) =>
    container.querySelector<HTMLElement>(`[data-tdb-action="${name}"]`) as HTMLElement;

  return { container, table, data, spoil, untouched, firstCell, action };
}

describe('the rows the table keeps', () => {
  it('are copies of the rows given to the constructor', () => {
    const { data, table } = setup();

    (data[0] as Row).salary = 9999;

    expect(table.getRow(1)?.salary).toBe(10);
    expect(table.getTotals().salary).toBe(60);
  });

  it('are copies of the rows given to setData', () => {
    const { table } = setup();
    const data = rows();

    table.setData(data);
    (data[0] as Row).salary = 9999;

    expect(table.getRow(1)?.salary).toBe(10);
    expect(table.getTotals().salary).toBe(60);
  });
});

describe('the rows the table hands out are copies', () => {
  it('getSelected', () => {
    const { table, spoil, untouched } = setup({ selection: true });

    table.select([1]);
    spoil(table.getSelected()[0]);

    untouched();
  });

  it('getSelected with server', async () => {
    const container = mountPoint();
    const table = new Tadabut<Row>(container, {
      rowId: 'id',
      columns,
      selection: true,
      server: async () => ({ rows: rows(), count: 3, totals: { salary: 60 } }),
    });
    await settle();

    table.select([1]);
    (table.getSelected()[0] as Row).salary = 9999;

    expect(table.getSelected()[0]?.salary).toBe(10);
  });

  it('onSelect', () => {
    const { table, spoil, untouched } = setup({
      selection: true,
      onSelect: (selected) => spoil(selected[0]),
    });

    table.select([1]);

    untouched();
  });

  it('the select event', () => {
    const { table, spoil, untouched } = setup({ selection: true });

    table.on('select', (selected) => spoil(selected[0]));
    table.select([1]);

    untouched();
  });

  it('onCurrentChange', () => {
    const { table, spoil, untouched } = setup({
      currentRow: true,
      onCurrentChange: (row) => spoil(row ?? undefined),
    });

    table.setCurrent(1);

    untouched();
  });

  it('onRowClick and onRowDoubleClick', () => {
    const { firstCell, spoil, untouched } = setup({
      onRowClick: (row) => spoil(row),
      onRowDoubleClick: (row) => spoil(row),
    });

    firstCell().click();
    firstCell().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

    untouched();
  });

  it('onEditStart', () => {
    const { table, spoil, untouched } = setup({
      onSave: () => {},
      onEditStart: (row) => {
        spoil(row);
      },
    });

    table.edit(1);
    table.cancel(1);

    untouched();
  });

  it('confirmDelete', async () => {
    const { action, spoil, untouched } = setup({
      onDelete: () => {},
      confirmDelete: (row) => {
        spoil(row);
        return false;
      },
    });

    action('delete').click();
    await settle();

    untouched();
  });

  it('onDelete, while the delete runs', async () => {
    const pending = waiting<void>();
    const { table, spoil, untouched } = setup({
      onDelete: (row) => {
        spoil(row);
        return pending.fn();
      },
    });

    void table.delete(1);

    untouched();
    pending.reject(new Error('No'));
    await settle();
  });

  it('detail', async () => {
    const { table, spoil, untouched } = setup({
      detail: (row) => {
        spoil(row);
        return row.name;
      },
    });

    table.openDetail(1);
    await settle();

    untouched();
  });

  it('onAdded and the added event', async () => {
    const { container, table } = setup({
      onAdd: (row) => ({ ...row, id: 4, salary: 40 }) as Row,
      onAdded: (row) => {
        row.salary = 9999;
      },
    });

    table.on('added', (row) => {
      row.name = 'Changed';
    });
    table.add();
    type(container.querySelector('.tdb-new-rows .tdb-input') as HTMLInputElement, 'Nadia');
    await table.saveNew();

    expect(table.getRow(4)).toEqual({ id: 4, name: 'Nadia', salary: 40 });
  });
});
