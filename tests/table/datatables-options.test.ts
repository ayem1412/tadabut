import DataTable from 'datatables.net';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type Column, type DataTablesSettings, Tadabut } from '../../src/index';
import { mountPoint } from '../helpers';

type Row = { id: number; name: string; code: string };

const rows: Row[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: `Name ${String(i + 1).padStart(2, '0')}`,
  code: `C${i + 1}`,
}));

const basic: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

function setup(columns: Column<Row>[] = basic, dataTables?: DataTablesSettings) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const table = new Tadabut(container, { data: rows, rowId: 'id', columns, dataTables });

  const ids = () =>
    [...container.querySelectorAll('tbody tr td:first-child')].map((td) => td.textContent);
  const headers = () => [...container.querySelectorAll<HTMLElement>('thead th')];
  const search = (text: string) => {
    const input = container.querySelector('.dt-search input') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
  };

  return { container, table, ids, headers, search };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('dataTables settings', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('uses the given order', () => {
    const { ids } = setup(basic, { order: [[1, 'desc']] });

    expect(ids()[0]).toBe('12');
  });

  it('uses the given page length', () => {
    const { ids } = setup(basic, { pageLength: 5 });

    expect(ids()).toHaveLength(5);
  });

  it('can turn paging off', () => {
    const { ids, container } = setup(basic, { paging: false });

    expect(ids()).toHaveLength(12);
    expect(container.querySelector('.dt-paging')).toBeNull();
  });

  it('can turn the search box off', () => {
    const { container } = setup(basic, { searching: false });

    expect(container.querySelector('.dt-search')).toBeNull();
  });

  it('uses the given texts', () => {
    const { container } = setup(basic, { language: { search: 'Rechercher :' } });

    expect(container.querySelector('.dt-search label')?.textContent).toBe('Rechercher :');
  });

  it('always uses its own data and columns', () => {
    const { ids, headers } = setup(basic, {
      data: [],
      columns: [{ title: 'Wrong' }],
    } as never);

    expect(ids()).toHaveLength(10);
    expect(headers().map((th) => th.textContent)).toEqual(['ID', 'Name']);
  });
});

describe('column options', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('hides a column with visible: false, and onSave still gets its value', async () => {
    const onSave = vi.fn((_row: Row) => {});
    const container = document.createElement('div');
    document.body.appendChild(container);
    const table = new Tadabut(container, {
      data: rows,
      rowId: 'id',
      onSave,
      columns: [
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name', editor: { type: 'text' } },
        { title: 'Code', prop: 'code', visible: false },
      ],
    });

    const titles = [...container.querySelectorAll('thead th')].map((th) => th.textContent);
    expect(titles).not.toContain('Code');

    table.edit(1);
    await table.save(1);

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ code: 'C1' }), expect.anything());
  });

  it('does not sort when orderable is false', async () => {
    const { ids, headers } = setup([
      { title: 'ID', prop: 'id' },
      { title: 'Name', prop: 'name', orderable: false },
    ]);
    const before = ids();

    headers()[1]?.click();
    await flush();

    expect(ids()).toEqual(before);
  });

  it('leaves a column out of the search when searchable is false', () => {
    const { container, search } = setup([
      { title: 'ID', prop: 'id' },
      { title: 'Name', prop: 'name', searchable: false },
    ]);

    search('Name 05');

    expect(container.querySelector('tbody td.dt-empty')).not.toBeNull();
  });

  it('adds className to the cells and the header', () => {
    const { container, headers } = setup([
      { title: 'ID', prop: 'id', className: 'text-end' },
      { title: 'Name', prop: 'name' },
    ]);

    expect(headers()[0]?.classList.contains('text-end')).toBe(true);
    expect(container.querySelector('tbody td')?.classList.contains('text-end')).toBe(true);
    expect(container.querySelector('tbody td:nth-child(2)')?.classList.contains('text-end')).toBe(
      false,
    );
  });

  it('gives the width to DataTables', () => {
    const { container } = setup([
      { title: 'ID', prop: 'id', width: '60px' },
      { title: 'Name', prop: 'name' },
    ]);
    const api = new DataTable(container.querySelector('table') as HTMLTableElement);
    const settings = api.settings()[0] as unknown as {
      columns: { widthOrig: string | null }[];
    };

    expect(settings.columns[0]?.widthOrig).toBe('60px');
    expect(settings.columns[1]?.widthOrig).toBeFalsy();
  });

  it('refuses a hidden column with an editor', () => {
    expect(() =>
      setup([
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name', editor: { type: 'text' }, visible: false },
      ]),
    ).toThrow('Tadabut: the "name" column can\'t have both an editor and visible: false.');
  });

  it('accepts an editable column without visible', () => {
    expect(() =>
      setup([
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name', editor: { type: 'text' } },
      ]),
    ).not.toThrow();
  });
});

describe('order with selection or detail', () => {
  type Person = { id: number; name: string; age: number };

  const people: Person[] = [
    { id: 1, name: 'b', age: 30 },
    { id: 2, name: 'a', age: 10 },
    { id: 3, name: 'c', age: 20 },
  ];

  function sorted(order: DataTablesSettings['order'], detail = false) {
    const table = new Tadabut(mountPoint(), {
      data: people,
      rowId: 'id',
      columns: [
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name' },
        { title: 'Age', prop: 'age' },
      ],
      selection: true,
      ...(detail && { detail: (row: Person) => row.name }),
      dataTables: { order },
    });

    return {
      ids: table.getData().map((row) => row.id),
      order: table
        .getApi()
        .order()
        .map(([index, dir]) => [index, dir]),
    };
  }

  it.each<[string, DataTablesSettings['order']]>([
    ['[[index, dir]]', [[2, 'asc']]],
    ['[index, dir]', [2, 'asc']],
    ['{ idx, dir }', { idx: 2, dir: 'asc' }],
    ['[{ idx, dir }]', [{ idx: 2, dir: 'asc' }]],
  ])('counts %s from your own columns', (_, order) => {
    expect(sorted(order)).toEqual({ ids: [2, 3, 1], order: [[3, 'asc']] });
    expect(sorted(order, true)).toEqual({ ids: [2, 3, 1], order: [[4, 'asc']] });
  });

  it('moves every entry of a list', () => {
    expect(sorted([{ idx: 0, dir: 'desc' }, [2, 'asc']]).order).toEqual([
      [1, 'desc'],
      [3, 'asc'],
    ]);
  });

  it('sorts by your first column when order is left out', () => {
    expect(sorted(undefined, true)).toEqual({ ids: [1, 2, 3], order: [[2, 'asc']] });
  });

  it("doesn't sort with an empty list", () => {
    expect(sorted([]).ids).toEqual([1, 2, 3]);
  });
});

describe('orderFixed with selection or detail', () => {
  type Person = { id: number; name: string; age: number };

  const people: Person[] = [
    { id: 1, name: 'b', age: 30 },
    { id: 2, name: 'a', age: 10 },
    { id: 3, name: 'c', age: 20 },
  ];

  function idsWith(
    orderFixed: DataTablesSettings['orderFixed'],
    extras: { selection?: boolean; detail?: boolean } = {},
  ) {
    const table = new Tadabut(mountPoint(), {
      data: people,
      rowId: 'id',
      columns: [
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name' },
        { title: 'Age', prop: 'age' },
      ],
      ...(extras.selection && { selection: true }),
      ...(extras.detail && { detail: (row: Person) => row.name }),
      dataTables: { order: [], orderFixed },
    });

    return table.getData().map((row) => row.id);
  }

  const shapes: [string, DataTablesSettings['orderFixed']][] = [
    ['[[index, dir]]', [[1, 'desc']]],
    ['[index, dir]', [1, 'desc']],
    ['[{ idx, dir }]', [{ idx: 1, dir: 'desc' }]],
    ['{ pre }', { pre: [[1, 'desc']] }],
    ['{ post }', { post: [[1, 'desc']] }],
  ];

  const extras: [string, { selection?: boolean; detail?: boolean }][] = [
    ['selection', { selection: true }],
    ['detail', { detail: true }],
    ['selection and detail', { selection: true, detail: true }],
  ];

  it.each(shapes)('counts %s from your own columns', (_, orderFixed) => {
    expect(idsWith(orderFixed)).toEqual([3, 1, 2]);
  });

  it.each(
    shapes.flatMap(([shape, value]) =>
      extras.map(([name, on]) => [shape, name, value, on] as const),
    ),
  )('counts %s from your own columns with %s', (_, __, orderFixed, on) => {
    expect(idsWith(orderFixed, on)).toEqual([3, 1, 2]);
  });

  it('moves the index in pre and post together', () => {
    const table = new Tadabut(mountPoint(), {
      data: people,
      rowId: 'id',
      columns: [
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name' },
        { title: 'Age', prop: 'age' },
      ],
      selection: true,
      dataTables: { order: [[0, 'asc']], orderFixed: { pre: [[2, 'desc']], post: [[0, 'asc']] } },
    });

    expect(table.getData().map((row) => row.id)).toEqual([1, 3, 2]);
  });

  it("doesn't add an order when orderFixed is left out", () => {
    expect(idsWith(undefined, { selection: true })).toEqual([1, 2, 3]);
  });
});

describe('searchCols with selection or detail', () => {
  type Person = { id: number; name: string; age: number };

  const people: Person[] = [
    { id: 1, name: 'bob', age: 30 },
    { id: 2, name: 'ann', age: 10 },
    { id: 3, name: 'cat', age: 20 },
  ];

  function idsWith(
    searchCols: DataTablesSettings['searchCols'],
    extras: { selection?: boolean; detail?: boolean } = {},
  ) {
    const table = new Tadabut(mountPoint(), {
      data: people,
      rowId: 'id',
      columns: [
        { title: 'ID', prop: 'id' },
        { title: 'Name', prop: 'name' },
        { title: 'Age', prop: 'age' },
      ],
      ...(extras.selection && { selection: true }),
      ...(extras.detail && { detail: (row: Person) => row.name }),
      dataTables: { searchCols },
    });

    return table
      .getApi()
      .rows({ search: 'applied' })
      .data()
      .toArray()
      .map((row: Person) => row.id);
  }

  const searchName = [undefined, { search: 'an' }] as unknown as DataTablesSettings['searchCols'];

  it('counts from your own columns without them', () => {
    expect(idsWith(searchName)).toEqual([2]);
  });

  it.each<[string, { selection?: boolean; detail?: boolean }]>([
    ['selection', { selection: true }],
    ['detail', { detail: true }],
    ['selection and detail', { selection: true, detail: true }],
  ])('counts from your own columns with %s', (_, extras) => {
    expect(idsWith(searchName, extras)).toEqual([2]);
  });

  it("doesn't change anything when searchCols is left out", () => {
    expect(idsWith(undefined, { selection: true })).toEqual([1, 2, 3]);
  });
});
