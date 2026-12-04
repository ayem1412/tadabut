import { describe, expect, it } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, search } from '../helpers';

type Row = { id: number; name: string; salary: number | null };

const rows: Row[] = [
  { id: 1, name: 'Amina', salary: 12500 },
  { id: 2, name: 'Youness', salary: 9000.5 },
  { id: 3, name: 'Salma', salary: null },
];

const salary: Column<Row> = {
  title: 'Salary',
  prop: 'salary',
  editor: { type: 'money', min: 1000 },
};

function setup(column: Column<Row> = salary, options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  new Tadabut(container, {
    data: rows,
    rowId: 'id',
    columns: [{ title: 'Name', prop: 'name' }, column],
    // Keep the rows in data order.
    dataTables: { order: [] },
    ...options,
  });

  const cells = () =>
    [...container.querySelectorAll('tbody tr')].map(
      (tr) => tr.querySelectorAll('td')[1]?.textContent,
    );
  const names = () =>
    [...container.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent);

  return {
    container,
    cells,
    names,
    search: (text: string) => search(container, text),
  };
}

describe('money cells', () => {
  it('show the money format', () => {
    const { cells } = setup();

    expect(cells()).toEqual(['12 500.00', '9 000.50', '']);
  });

  it('follow the editor format', () => {
    const { cells } = setup({
      ...salary,
      editor: { type: 'money', separator: '.', point: ',', decimals: 0 },
    } as Column<Row>);

    expect(cells()).toEqual(['12.500', '9.001', '']);
  });

  it('show NaN and Infinity as they are, and a tiny negative as zero', () => {
    const { cells } = setup(salary, {
      data: [
        { id: 1, name: 'A', salary: Number.NaN },
        { id: 2, name: 'B', salary: Number.POSITIVE_INFINITY },
        { id: 3, name: 'C', salary: -0.001 },
        { id: 4, name: 'D', salary: 1e21 },
      ],
    });

    expect(cells()).toEqual(['NaN', 'Infinity', '0.00', '1e+21']);
  });

  it('use render instead when there is one', () => {
    const { cells } = setup({
      ...salary,
      render: (value: number | null) => (value === null ? '-' : `${value} MAD`),
    } as Column<Row>);

    expect(cells()).toEqual(['12500 MAD', '9000.5 MAD', '-']);
  });

  it('can be found by the shown text and by the plain number', () => {
    const { names, search } = setup();

    search('12 500');
    expect(names()).toEqual(['Amina']);

    search('12500');
    expect(names()).toEqual(['Amina']);
  });

  it('sort by number, not by text', () => {
    const { container, names } = setup(salary, { dataTables: { order: [[1, 'asc']] } });

    expect(names()).toEqual(['Salma', 'Youness', 'Amina']);
    expect(container.querySelector('tbody td')).not.toBeNull();
  });
});
