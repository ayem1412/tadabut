import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, search, type } from '../helpers';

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
  const table = new Tadabut(container, {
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
  const typeSalary = (text: string) =>
    type(
      container.querySelector<HTMLInputElement>('tbody .tdb-input-money') as HTMLInputElement,
      text,
    );

  return {
    container,
    table,
    cells,
    names,
    search: (text: string) => search(container, text),
    typeSalary,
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

describe('saving a money field', () => {
  it('saves a plain number and shows it formatted', async () => {
    const onSave = vi.fn();
    const { table, cells, typeSalary } = setup(salary, { onSave });

    table.edit(1);
    typeSalary('14 250,5');
    await table.save(1);

    expect(onSave).toHaveBeenCalledWith(
      { id: 1, name: 'Amina', salary: 14250.5 },
      expect.anything(),
    );
    expect(cells()[0]).toBe('14 250.50');
  });

  it('checks min and shows it in the money format', async () => {
    const { table, container, typeSalary } = setup();

    table.edit(1);
    typeSalary('500');

    expect(await table.save(1)).toBe(false);
    expect(container.querySelector('.tdb-error')?.textContent).toBe('Must be 1 000.00 or more.');
  });

  it.each([-1, 1.5, 21, Number.NaN])('refuses decimals: %s', (decimals: number) => {
    expect(() => setup({ ...salary, editor: { type: 'money', decimals } })).toThrow(
      `Tadabut: the "salary" column's money decimals must be a whole number from 0 to 20, not ${decimals}.`,
    );
  });

  it.each([0, 20])('accepts decimals: %s', (decimals: number) => {
    expect(() => setup({ ...salary, editor: { type: 'money', decimals } })).not.toThrow();
  });

  it("refuses a separator that's also the point", () => {
    expect(() =>
      setup({ ...salary, editor: { type: 'money', separator: ',', point: ',' } } as Column<Row>),
    ).toThrow('Tadabut: the "salary" column\'s money separator and point can\'t both be ",".');
  });
});
