import { describe, expect, it, vi } from 'vitest';

import { type Column, type SelectOption, Tadabut } from '../../src/index';
import { mountPoint, search } from '../helpers';

type Row = { id: number; countryId: number | null };

function setup(options: SelectOption<number>[], data: Row[]) {
  const container = mountPoint();
  const columns: Column<Row>[] = [
    { title: 'ID', prop: 'id' },
    { title: 'Country', prop: 'countryId', editor: { type: 'select', options } },
  ];
  new Tadabut(container, { data, rowId: 'id', columns, dataTables: { order: [] } });

  const cells = () =>
    [...container.querySelectorAll('tbody tr td:nth-child(2)')].map((td) => td.textContent);

  return { container, cells };
}

describe('the label of a fixed select list', () => {
  it('is shown for a known value, the value itself for an unknown one, empty for null', () => {
    const { cells } = setup(
      [
        { value: 1, label: 'Morocco' },
        { value: 2, label: 'France' },
      ],
      [
        { id: 1, countryId: 1 },
        { id: 2, countryId: 99 },
        { id: 3, countryId: null },
      ],
    );

    expect(cells()).toEqual(['Morocco', '99', '']);
  });

  it('is the first one when two options have the same value', () => {
    const { cells } = setup(
      [
        { value: 1, label: 'First' },
        { value: 1, label: 'Second' },
      ],
      [{ id: 1, countryId: 1 }],
    );

    expect(cells()).toEqual(['First']);
  });

  it('is found by the search box', () => {
    const { container, cells } = setup(
      [
        { value: 1, label: 'Morocco' },
        { value: 2, label: 'France' },
      ],
      [
        { id: 1, countryId: 1 },
        { id: 2, countryId: 2 },
      ],
    );

    search(container, 'franc');

    expect(cells()).toEqual(['France']);
  });

  it('is looked up without searching the list for every cell', () => {
    const options = Array.from({ length: 50 }, (_, i) => ({ value: i, label: `Country ${i}` }));
    const find = vi.spyOn(options, 'find');
    const data = Array.from({ length: 100 }, (_, i) => ({ id: i, countryId: i % 50 }));

    const { cells } = setup(options, data);

    expect(find).not.toHaveBeenCalled();
    expect(cells()).toHaveLength(10);
    expect(cells()[3]).toBe('Country 3');
  });
});
