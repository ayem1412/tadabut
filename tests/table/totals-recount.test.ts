import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { goToPage, mountPoint, search, settle, type } from '../helpers';

type Row = { id: number; name: string; salary: number };

/** 25 rows: ids 1 to 25, salaries 1 000 to 25 000, which add up to 325 000. */
function rows(): Row[] {
  return Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    name: `N${String(i).padStart(2, '0')}`,
    salary: 1000 * (i + 1),
  }));
}

const columns: Column<Row>[] = [
  { title: 'Name', prop: 'name' },
  { title: 'Salary', prop: 'salary', editor: { type: 'number' }, total: 'sum' },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    dataTables: { order: [] },
    onSave: (row) => row,
    ...options,
  });
  const reads = vi.spyOn(table.getApi(), 'rows');

  /** How many times the rows a total counts were read, `'searched'` or `'all'`. */
  const counts = () =>
    reads.mock.calls.filter(([selector]) => {
      const modifier = selector as { search?: string; order?: string } | undefined;

      return modifier?.order === undefined && modifier?.search !== undefined;
    }).length;

  return {
    container,
    table,
    counts,
    footer: () =>
      [...container.querySelectorAll('tfoot th')].map((th) => th.textContent).filter(Boolean),
    sortByName: () => container.querySelector<HTMLElement>('thead th')?.click(),
  };
}

describe.each(['searched', 'all'] as const)('totals with totalRows: %s', (totalRows) => {
  it('do not count the rows again for a page or a sort', () => {
    const { container, counts, footer, sortByName } = setup({ totalRows });
    const before = counts();

    goToPage(container, 1);
    sortByName();
    goToPage(container, 0);

    expect(counts()).toBe(before);
    expect(footer()).toEqual(['Total', '325000']);
  });

  it('follow insertRow, updateRow, removeRow and setData', () => {
    const { table, footer } = setup({ totalRows });

    table.insertRow({ id: 26, name: 'Z', salary: 100 });
    expect(footer()).toEqual(['Total', '325100']);

    table.updateRow({ id: 26, name: 'Z', salary: 400 });
    expect(footer()).toEqual(['Total', '325400']);

    table.removeRow(1);
    expect(footer()).toEqual(['Total', '324400']);

    table.setData([{ id: 1, name: 'A', salary: 50 }]);
    expect(footer()).toEqual(['Total', '50']);
  });

  it('follow a save and a delete', async () => {
    const { container, table, footer } = setup({ totalRows, onDelete: () => {} });

    table.edit(1);
    type(container.querySelector('tbody tr input') as HTMLInputElement, '5000');
    await table.save(1);
    expect(footer()).toEqual(['Total', '329000']);

    await table.delete(1);
    await settle();
    expect(footer()).toEqual(['Total', '324000']);
  });
});

describe('totals with totalRows: searched', () => {
  it('count again after a search', () => {
    const { container, counts, footer } = setup({ totalRows: 'searched' });
    const before = counts();

    search(container, 'N0');

    expect(counts()).toBeGreaterThan(before);
    expect(footer()).toEqual(['Total', '55000']);
  });
});

describe('totals with totalRows: page', () => {
  it('count every page as it is shown', () => {
    const { container, footer } = setup({ totalRows: 'page' });

    expect(footer()).toEqual(['Total', '55000']);

    goToPage(container, 1);

    expect(footer()).toEqual(['Total', '155000']);
  });
});

describe('totals with totalRows: selected', () => {
  it('follow the ticks, and stay when the page changes', () => {
    const { container, table, footer } = setup({ totalRows: 'selected', selection: true });

    table.select([1, 2]);
    expect(footer()).toEqual(['Total', '3000']);

    goToPage(container, 1);
    expect(footer()).toEqual(['Total', '3000']);

    table.deselect(1);
    expect(footer()).toEqual(['Total', '2000']);
  });
});
