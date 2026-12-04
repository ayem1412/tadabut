import DataTable from 'datatables.net';
import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut } from '../../src/index';
import { RowFinder } from '../../src/table/row-finder';
import { mountPoint, settle } from '../helpers';

type Row = { id: number; name: string };

function rows(): Row[] {
  return [
    { id: 1, name: 'Amina' },
    { id: 2, name: 'Omar' },
    { id: 3, name: 'Salma' },
  ];
}

function build() {
  const element = document.createElement('table');
  document.body.append(element);
  const dataTable = new DataTable<Row>(element, {
    data: rows(),
    columns: [{ data: 'id' }, { data: 'name' }],
  });
  const scans = vi.spyOn(dataTable, 'row');

  const scanCount = (): number =>
    scans.mock.calls.filter(([selector]) => typeof selector === 'function').length;

  return { dataTable, finder: new RowFinder(dataTable, 'id'), scanCount };
}

describe('RowFinder', () => {
  it('finds a row, and gives undefined for an id that is not there', () => {
    const { finder } = build();

    expect(finder.find(2)?.data().name).toBe('Omar');
    expect(finder.find(99)).toBeUndefined();
  });

  it('finds nothing without a rowId', () => {
    const { dataTable } = build();

    expect(new RowFinder(dataTable, undefined).find(1)).toBeUndefined();
  });

  it('tests every row only the first time an id is asked for', () => {
    const { finder, scanCount } = build();

    finder.find(2);
    finder.find(2);
    finder.find(2);

    expect(scanCount()).toBe(1);
  });

  it('does not find a row that was removed', () => {
    const { dataTable, finder } = build();
    finder.find(2)?.remove();
    dataTable.draw(false);

    expect(finder.find(2)).toBeUndefined();
    expect(finder.find(3)?.data().name).toBe('Salma');
  });

  it('finds the right row after all the rows were replaced', () => {
    const { dataTable, finder } = build();
    finder.find(3);

    dataTable.clear();
    dataTable.rows.add([
      { id: 3, name: 'New Salma' },
      { id: 9, name: 'Karim' },
    ]);
    dataTable.draw(false);

    expect(finder.find(3)?.data().name).toBe('New Salma');
    expect(finder.find(9)?.data().name).toBe('Karim');
    expect(finder.find(1)).toBeUndefined();
  });

  it('does not give a row that now has another id', () => {
    const { dataTable, finder } = build();
    finder.find(2);

    dataTable.row((_index, data) => data.id === 2).data({ id: 7, name: 'Omar' });

    expect(finder.find(2)).toBeUndefined();
    expect(finder.find(7)?.data().name).toBe('Omar');
  });

  it('tests every row again after clear', () => {
    const { finder, scanCount } = build();

    finder.find(1);
    finder.clear();
    finder.find(1);

    expect(scanCount()).toBe(2);
  });
});

describe('Tadabut looking rows up', () => {
  const columns: Column<Row>[] = [
    { title: 'ID', prop: 'id' },
    { title: 'Name', prop: 'name', editor: { type: 'text' } },
  ];

  it('tests every row once for an edit and its save', async () => {
    const container = mountPoint();
    const table = new Tadabut(container, {
      data: rows(),
      rowId: 'id',
      columns,
      dataTables: { order: [] },
      onSave: (row) => row,
    });
    const api = table.getApi();
    const scans = vi.spyOn(api, 'row');

    table.edit(2);
    await settle();
    await table.save(2);

    const functionScans = scans.mock.calls.filter(([selector]) => typeof selector === 'function');

    expect(functionScans).toHaveLength(1);
  });
});
