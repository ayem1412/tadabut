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
  const tableReads = vi.spyOn(dataTable, 'rows');

  const scanCount = (): number =>
    scans.mock.calls.filter(([selector]) => typeof selector === 'function').length;

  const readCount = (): number =>
    tableReads.mock.calls.filter(([selector]) => selector === undefined).length;

  return { dataTable, finder: new RowFinder(dataTable, 'id'), scanCount, readCount };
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

  it('never tests the rows one by one, not even for an id it has not seen', () => {
    const { finder, scanCount } = build();

    finder.find(1);
    finder.find(2);
    finder.find(3);
    finder.find(99);

    expect(scanCount()).toBe(0);
  });

  it('reads the whole table once, for every id', () => {
    const { finder, readCount } = build();

    finder.find(1);
    finder.find(2);
    finder.find(3);
    finder.find(99);
    finder.find(99);

    expect(readCount()).toBe(1);
  });

  it('knows a row it was told about, without reading the table again', () => {
    const { dataTable, finder, readCount } = build();
    finder.find(1);
    const reads = readCount();

    const added = dataTable.row.add({ id: 4, name: 'Karim' });
    finder.remember(4, added.index());

    expect(finder.find(4)?.data().name).toBe('Karim');
    expect(readCount()).toBe(reads);
  });

  it('forgets a row it was told about, without reading the table again', () => {
    const { dataTable, finder, readCount } = build();
    finder.find(1);
    const reads = readCount();

    dataTable.row(finder.find(2)?.index() as number).remove();
    finder.forget(2);

    expect(finder.find(2)).toBeUndefined();
    expect(readCount()).toBe(reads);
  });

  it('finds a row that was added without telling it', () => {
    const { dataTable, finder } = build();
    finder.find(1);

    dataTable.row.add({ id: 4, name: 'Karim' });

    expect(finder.find(4)?.data().name).toBe('Karim');
  });

  it('finds a few rows with one ask to DataTables, skipping ids that are not there', () => {
    const element = document.createElement('table');
    document.body.append(element);
    const dataTable = new DataTable<Row>(element, {
      data: Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: `N${i + 1}` })),
      columns: [{ data: 'id' }, { data: 'name' }],
    });
    const finder = new RowFinder(dataTable, 'id');

    const found = finder.findMany([50, 7, 999]);

    expect(found.map(({ data }) => data.id)).toEqual([50, 7]);
    expect(found.map(({ index }) => index)).toEqual([49, 6]);
  });

  it('finds many rows in one pass, skipping ids that are not there', () => {
    const { finder } = build();

    const found = finder.findMany([3, 1, 99]);

    expect(found.map(({ data }) => data.id).sort()).toEqual([1, 3]);
  });

  it('finds the right rows again after a row it knew was changed behind its back', () => {
    const element = document.createElement('table');
    document.body.append(element);
    const dataTable = new DataTable<Row>(element, {
      data: Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: `N${i + 1}` })),
      columns: [{ data: 'id' }, { data: 'name' }],
    });
    const finder = new RowFinder(dataTable, 'id');
    finder.findMany([50]);

    dataTable.row(49).data({ id: 500, name: 'Moved' });

    expect(finder.findMany([50, 500]).map(({ data }) => data.id)).toEqual([500]);
  });

  it('does not find a row that was removed without telling it', () => {
    const { dataTable, finder } = build();
    finder.find(1);

    dataTable.row(finder.find(2)?.index() as number).remove();

    expect(finder.find(2)).toBeUndefined();
    expect(finder.find(3)?.data().name).toBe('Salma');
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

  it('reads the table again after clear', () => {
    const { finder, readCount } = build();

    finder.find(1);
    const reads = readCount();
    finder.clear();
    finder.find(1);

    expect(readCount()).toBe(reads * 2);
  });
});

describe('Tadabut looking rows up', () => {
  const columns: Column<Row>[] = [
    { title: 'ID', prop: 'id' },
    { title: 'Name', prop: 'name', editor: { type: 'text' } },
  ];

  it('never tests the rows one by one for an edit and its save', async () => {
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

    expect(functionScans).toHaveLength(0);
  });

  it('does not read the table for the selection, the current row, or the rows it adds', () => {
    const container = mountPoint();
    const table = new Tadabut(container, {
      data: Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: `N${i}` })),
      rowId: 'id',
      columns,
      selection: true,
      currentRow: true,
      dataTables: { order: [] },
    });
    const api = table.getApi();

    table.getRow(1);

    const row = vi.spyOn(api, 'row');
    const read = vi.spyOn(api, 'rows');

    table.select(2);
    table.setCurrent(3);
    table.insertRow({ id: 101, name: 'Karim' });
    table.updateRow({ id: 101, name: 'Karima' });

    const scans = row.mock.calls.filter(([selector]) => typeof selector === 'function');
    const reads = read.mock.calls.filter(([selector]) => selector === undefined);

    expect(scans).toHaveLength(0);
    expect(reads).toHaveLength(0);
    expect(table.getRow(101)?.name).toBe('Karima');
    expect(table.getSelected().map((r) => r.id)).toEqual([2]);
    expect(table.getCurrent()?.id).toBe(3);
  });
});
