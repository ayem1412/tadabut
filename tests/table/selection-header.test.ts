import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { goToPage, mountPoint, search } from '../helpers';

type Row = { id: number; name: string };

/** 25 rows: ids 1 to 25, named N00 to N24. */
function rows(): Row[] {
  return Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    name: `N${String(i).padStart(2, '0')}`,
  }));
}

const columns: Column<Row>[] = [{ title: 'Name', prop: 'name' }];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    selection: true,
    dataTables: { order: [] },
    ...options,
  });
  const reads = vi.spyOn(table.getApi(), 'rows');

  /** How many times the rows the header checkbox counts were read, with the given search. */
  const counts = (searchModifier: 'applied' | 'none') =>
    reads.mock.calls.filter(([selector]) => {
      const modifier = selector as { search?: string; order?: string; page?: string } | undefined;

      return (
        modifier?.search === searchModifier &&
        modifier.order === undefined &&
        modifier.page === undefined
      );
    }).length;

  const header = () =>
    container.querySelector<HTMLInputElement>('thead .tdb-select-all') as HTMLInputElement;

  return {
    container,
    table,
    counts,
    header,
    state: () => ({ checked: header().checked, indeterminate: header().indeterminate }),
    sortByName: () => container.querySelector<HTMLElement>('thead th:nth-child(2)')?.click(),
  };
}

describe.each([
  ['searched', 'applied'],
  ['all', 'none'],
] as const)('the header checkbox with checkAll: %s', (checkAll, searchModifier) => {
  it('does not count the rows again for a page or a sort', () => {
    const { container, counts, sortByName } = setup({ selection: { checkAll } });
    const before = counts(searchModifier);

    goToPage(container, 1);
    sortByName();
    goToPage(container, 0);

    expect(counts(searchModifier)).toBe(before);
  });

  it('is checked when every row is ticked, and stays so on another page', () => {
    const { container, header, state } = setup({ selection: { checkAll } });

    header().click();
    expect(state()).toEqual({ checked: true, indeterminate: false });

    goToPage(container, 1);
    expect(state()).toEqual({ checked: true, indeterminate: false });
  });

  it('turns to some when a row is added, and when one is unticked', () => {
    const { table, state } = setup({ selection: { checkAll } });

    table.select(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(state()).toEqual({ checked: true, indeterminate: false });

    table.insertRow({ id: 26, name: 'Z' });
    expect(state()).toEqual({ checked: false, indeterminate: true });

    table.select(26);
    expect(state()).toEqual({ checked: true, indeterminate: false });

    table.deselect(3);
    expect(state()).toEqual({ checked: false, indeterminate: true });

    table.clearSelection();
    expect(state()).toEqual({ checked: false, indeterminate: false });
  });

  it('follows a row that is removed, and new rows from setData', () => {
    const { table, state } = setup({ selection: { checkAll } });

    table.select([1, 2]);
    table.removeRow(1);
    expect(state()).toEqual({ checked: false, indeterminate: true });

    table.setData([{ id: 2, name: 'A' }]);
    expect(state()).toEqual({ checked: true, indeterminate: false });
  });
});

describe('the header checkbox with checkAll: searched', () => {
  it('counts again after a search', () => {
    const { container, counts, header, state } = setup();
    const before = counts('applied');

    search(container, 'N0');
    expect(counts('applied')).toBeGreaterThan(before);
    expect(state()).toEqual({ checked: false, indeterminate: false });

    header().click();
    expect(state()).toEqual({ checked: true, indeterminate: false });

    search(container, '');
    expect(state()).toEqual({ checked: false, indeterminate: true });
  });
});

describe('the header checkbox with checkAll: page', () => {
  it('counts every page as it is shown', () => {
    const { container, header, state } = setup({ selection: { checkAll: 'page' } });

    header().click();
    expect(state()).toEqual({ checked: true, indeterminate: false });

    goToPage(container, 1);
    expect(state()).toEqual({ checked: false, indeterminate: false });

    goToPage(container, 0);
    expect(state()).toEqual({ checked: true, indeterminate: false });
  });
});
