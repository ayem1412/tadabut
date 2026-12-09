import { act, createRef, StrictMode, useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut as Core, fr, type ServerRequest } from '../../src/index';
import {
  Tadabut,
  TadabutDefaults,
  type TadabutDefaultsProps,
  type TadabutHandle,
  type TadabutProps,
} from '../../src/react/index';
import { mountPoint, type } from '../helpers';

type Row = { id: number; name: string; city: string };

const rows: Row[] = [
  { id: 1, name: 'Amina', city: 'Rabat' },
  { id: 2, name: 'Youness', city: 'Casablanca' },
  { id: 3, name: 'Salma', city: 'Agadir' },
];

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

const columnsWithCity: Column<Row>[] = [...columns, { title: 'City', prop: 'city' }];

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

async function render(data: readonly Row[], tableColumns: Column<Row>[] = columns): Promise<void> {
  await act(async () => {
    root.render(
      <StrictMode>
        <Tadabut data={data} columns={tableColumns} rowId='id' />
      </StrictMode>,
    );
  });
}

function namesShown(): string[] {
  return [...container.querySelectorAll('tbody tr td:nth-child(2)')].map(
    (td) => td.textContent ?? '',
  );
}

describe('React Tadabut', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('leaves exactly one table under StrictMode', async () => {
    await render(rows);

    expect(container.querySelectorAll('table')).toHaveLength(1);
  });

  it('updates the rows without rebuilding the table', async () => {
    await render(rows);
    const table = container.querySelector('table');

    await render([
      { id: 4, name: 'Karim', city: 'Fès' },
      { id: 5, name: 'Nadia', city: 'Tanger' },
    ]);

    expect(namesShown()).toEqual(['Karim', 'Nadia']);
    expect(container.querySelector('table')).toBe(table);
  });

  it('rebuilds with the latest data when columns change', async () => {
    const karim: Row[] = [{ id: 4, name: 'Karim', city: 'Fès' }];
    await render(rows);
    await render(karim);

    await render(karim, columnsWithCity);

    expect(container.querySelectorAll('thead th')).toHaveLength(3);
    expect(namesShown()).toEqual(['Karim']);
  });

  it('keeps an open row open when the data only changes another row', async () => {
    const editable: Column<Row>[] = [
      { title: 'ID', prop: 'id' },
      { title: 'Name', prop: 'name', editor: { type: 'text' } },
    ];
    const handle = createRef<TadabutHandle<Row>>();
    const show = async (data: readonly Row[]) => {
      await act(async () => {
        root.render(<Tadabut ref={handle} data={data} columns={editable} rowId='id' />);
      });
    };

    await show(rows);
    await act(async () => {
      handle.current?.edit(1);
    });
    type(container.querySelector('tbody tr input') as HTMLInputElement, 'Typed');

    await show(rows.map((row) => (row.id === 2 ? { ...row, name: 'Nadia' } : row)));

    expect(handle.current?.isEditing(1)).toBe(true);
    expect((container.querySelector('tbody tr input') as HTMLInputElement).value).toBe('Typed');
    expect(namesShown()[1]).toBe('Nadia');
  });

  it('passes className, style and id to the wrapper', async () => {
    await act(async () => {
      root.render(
        <Tadabut
          data={rows}
          columns={columns}
          rowId='id'
          className='grid'
          style={{ maxWidth: '40rem' }}
          id='people'
        />,
      );
    });

    const wrapper = container.querySelector('#people') as HTMLElement;

    expect(wrapper.parentElement).toBe(container);
    expect(wrapper.className).toBe('grid');
    expect(wrapper.style.maxWidth).toBe('40rem');
    expect(wrapper.querySelector('table')).not.toBeNull();
  });

  it('does not rebuild the table when className, style or id change', async () => {
    const show = async (className: string, maxWidth: string, id: string) => {
      await act(async () => {
        root.render(
          <Tadabut
            data={rows}
            columns={columns}
            rowId='id'
            className={className}
            style={{ maxWidth }}
            id={id}
          />,
        );
      });
    };

    await show('a', '10rem', 'one');
    const table = container.querySelector('table');
    const wrapper = container.firstElementChild;

    await show('b', '20rem', 'two');

    expect(container.querySelector('table')).toBe(table);
    expect(container.firstElementChild).toBe(wrapper);
    expect(wrapper?.className).toBe('b');
    expect((wrapper as HTMLElement).style.maxWidth).toBe('20rem');
    expect(wrapper?.id).toBe('two');
  });

  it('does not load the rows again right after the first build', async () => {
    const setData = vi.spyOn(Core.prototype, 'setData');

    await render(rows);

    expect(setData).not.toHaveBeenCalled();
    expect(namesShown()).toEqual(['Amina', 'Youness', 'Salma']);
  });

  it('loads the rows when data is a new array', async () => {
    await render(rows);
    const setData = vi.spyOn(Core.prototype, 'setData');

    await render([{ id: 4, name: 'Karim', city: 'Fès' }]);

    expect(setData).toHaveBeenCalledTimes(1);
    expect(namesShown()).toEqual(['Karim']);
  });

  it('does not load the rows again after a rebuild', async () => {
    await render(rows);
    const setData = vi.spyOn(Core.prototype, 'setData');

    await render(rows, columnsWithCity);

    expect(setData).not.toHaveBeenCalled();
    expect(namesShown()).toEqual(['Amina', 'Youness', 'Salma']);
  });

  it('leaves the container empty after unmount', async () => {
    await render(rows);

    await act(async () => {
      root.unmount();
    });

    expect(container.childElementCount).toBe(0);
  });
});

const editable: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

async function renderWith(props: Partial<TadabutProps<Row>>): Promise<void> {
  await act(async () => {
    root.render(
      <StrictMode>
        <Tadabut data={rows} columns={editable} rowId='id' {...props} />
      </StrictMode>,
    );
  });
}

function nameInput(): HTMLInputElement {
  return container.querySelector('tbody input') as HTMLInputElement;
}

describe('React Tadabut editing', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('gives the ref the editing methods', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });

    let started = false;
    act(() => {
      started = ref.current?.edit(1) ?? false;
    });

    expect(started).toBe(true);
    expect(ref.current?.isEditing(1)).toBe(true);
    expect(nameInput().value).toBe('Amina');

    act(() => ref.current?.cancel(1));

    expect(ref.current?.isEditing(1)).toBe(false);
  });

  it('saves through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });
    act(() => {
      ref.current?.edit(1);
    });
    type(nameInput(), 'Nadia');

    let saved = false;
    await act(async () => {
      saved = (await ref.current?.save(1)) ?? false;
    });

    expect(saved).toBe(true);
    expect(namesShown()[0]).toBe('Nadia');
  });

  it('returns false from the ref once the table is gone', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });
    const handle = ref.current as TadabutHandle<Row>;

    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);

    expect(handle.edit(1)).toBe(false);
    expect(handle.isEditing(1)).toBe(false);
    expect(await handle.save(1)).toBe(false);
    expect(await handle.delete(1)).toBe(false);
    expect(handle.add()).toBe(false);
    expect(handle.isAdding()).toBe(false);
    expect(await handle.saveNew()).toBe(false);
    handle.cancelNew();
    expect(() => handle.cancel(1)).not.toThrow();
  });

  it('calls the latest onSave without rebuilding the table', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, onSave: (row) => first(row) });
    const table = container.querySelector('table');

    await renderWith({ ref, onSave: (row) => second(row) });
    act(() => {
      ref.current?.edit(1);
    });
    await act(async () => {
      await ref.current?.save(1);
    });

    expect(container.querySelector('table')).toBe(table);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(rows[0]);
  });

  it('keeps the table and the open row when editing has the same values', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, editing: { mode: 'multiple' } });
    const table = container.querySelector('table');
    act(() => {
      ref.current?.edit(1);
    });

    await renderWith({ ref, editing: { mode: 'multiple' } });

    expect(container.querySelector('table')).toBe(table);
    expect(ref.current?.isEditing(1)).toBe(true);
  });

  it('rebuilds the table when the editing mode changes', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });
    const table = container.querySelector('table');

    await renderWith({ ref, editing: { mode: 'multiple' } });

    expect(container.querySelector('table')).not.toBe(table);
    act(() => {
      ref.current?.edit(1);
      ref.current?.edit(2);
    });
    expect(ref.current?.isEditing(2)).toBe(true);
  });

  it('passes button: false to the table', async () => {
    await renderWith({ editing: { button: false } });

    expect(container.querySelectorAll('tbody button')).toHaveLength(0);
  });

  it('passes classNames to the table', async () => {
    await renderWith({ classNames: { table: 'table', save: 'btn-primary' } });

    expect(container.querySelector('table')?.classList.contains('table')).toBe(true);
  });

  it('keeps the table when classNames is a new object with the same values', async () => {
    await renderWith({ classNames: { table: 'table' } });
    const table = container.querySelector('table');

    await renderWith({ classNames: { table: 'table' } });

    expect(container.querySelector('table')).toBe(table);
  });

  it('rebuilds the table when a classNames value changes', async () => {
    await renderWith({ classNames: { table: 'table' } });
    const table = container.querySelector('table');

    await renderWith({ classNames: { table: 'table table-dark' } });

    const rebuilt = container.querySelector('table');
    expect(rebuilt).not.toBe(table);
    expect(rebuilt?.classList.contains('table-dark')).toBe(true);
  });

  it('passes the button classes too', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, classNames: { button: 'btn', save: 'btn-primary' } });

    act(() => {
      ref.current?.edit(1);
    });

    const save = container.querySelector('[data-tdb-action="save"]');
    expect(save?.className).toBe('tdb-button tdb-button-save btn btn-primary');
  });

  it('passes dataTables to the table', async () => {
    await renderWith({ dataTables: { pageLength: 2 } });

    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('keeps the table when dataTables is the same object', async () => {
    const settings = { pageLength: 2 };
    await renderWith({ dataTables: settings });
    const table = container.querySelector('table');

    await renderWith({ dataTables: settings });

    expect(container.querySelector('table')).toBe(table);
  });

  it('rebuilds the table when dataTables is a new object', async () => {
    await renderWith({ dataTables: { pageLength: 2 } });
    const table = container.querySelector('table');

    await renderWith({ dataTables: { pageLength: 2 } });

    expect(container.querySelector('table')).not.toBe(table);
  });

  it('passes texts to the table', async () => {
    await renderWith({ texts: fr });

    expect(container.querySelector('[data-tdb-action="edit"]')?.textContent).toBe('Modifier');
  });

  it('shows totals, and counts other rows when totalRows changes', async () => {
    const counted: Column<Row>[] = [
      { title: 'Name', prop: 'name', total: 'count' },
      { title: 'ID', prop: 'id', total: 'sum' },
    ];
    const twoPerPage = { pageLength: 2 };
    const footer = () =>
      [...container.querySelectorAll('tfoot th')].map((th) => th.textContent).join(' | ');

    await renderWith({ columns: counted, dataTables: twoPerPage });
    expect(footer()).toBe('3 | 6');

    await renderWith({ columns: counted, dataTables: twoPerPage, totalRows: 'page' });
    expect(footer()).toBe('2 | 4');
  });
});

/** Clicks an action button in the first row. */
function clickAction(action: string): void {
  act(() => {
    container
      .querySelector<HTMLElement>(`tbody tr:first-child [data-tdb-action="${action}"]`)
      ?.click();
  });
}

describe('React Tadabut deleting', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('shows the Delete button with onDelete, and deletes on Yes', async () => {
    const onDelete = vi.fn();
    await renderWith({ onDelete });

    clickAction('delete');
    await act(async () => {
      clickAction('confirm');
    });

    expect(onDelete).toHaveBeenCalledWith(rows[0]);
    expect(namesShown()).toEqual(['Youness', 'Salma']);
  });

  it('adds the Delete button when onDelete is added later', async () => {
    await renderWith({});
    expect(container.querySelector('[data-tdb-action="delete"]')).toBeNull();

    await renderWith({ onDelete: () => {} });

    expect(container.querySelector('[data-tdb-action="delete"]')).not.toBeNull();
  });

  it('keeps the question open when onDelete is a new function', async () => {
    await renderWith({ onDelete: () => {} });
    const table = container.querySelector('table');
    clickAction('delete');

    await renderWith({ onDelete: () => {} });

    expect(container.querySelector('table')).toBe(table);
    expect(container.querySelector('.tdb-delete-question')).not.toBeNull();
  });

  it('calls the latest onDelete and confirmDelete', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await renderWith({ onDelete: first, confirmDelete: () => false });
    await renderWith({ onDelete: second, confirmDelete: () => true });

    await act(async () => {
      clickAction('delete');
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(rows[0]);
  });

  it('deletes right away with confirmDelete: false', async () => {
    await renderWith({ onDelete: () => {}, confirmDelete: false });

    await act(async () => {
      clickAction('delete');
    });

    expect(namesShown()).toEqual(['Youness', 'Salma']);
  });

  it('deletes through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });

    let deleted = false;
    await act(async () => {
      deleted = (await ref.current?.delete(2)) ?? false;
    });

    expect(deleted).toBe(true);
    expect(namesShown()).toEqual(['Amina', 'Salma']);
  });

  it('passes the delete classes to the table', async () => {
    await renderWith({
      onDelete: () => {},
      classNames: { delete: 'btn-outline-danger', confirm: 'btn-danger', keep: 'btn-light' },
    });

    expect(
      container.querySelector('.tdb-button-delete')?.classList.contains('btn-outline-danger'),
    ).toBe(true);

    clickAction('delete');

    expect(container.querySelector('.tdb-button-confirm')?.classList.contains('btn-danger')).toBe(
      true,
    );
    expect(container.querySelector('.tdb-button-keep')?.classList.contains('btn-light')).toBe(true);
  });
});

/** Types into the new row's Name input. */
function typeNewName(value: string): void {
  type(container.querySelector('tr.tdb-row-new input') as HTMLInputElement, value);
}

describe('React Tadabut adding', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('adds a row through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    const onAdd = vi.fn((row: Partial<Row>) => ({ ...row, id: 4, city: '' }) as Row);
    await renderWith({ ref, onAdd });

    act(() => {
      ref.current?.add();
    });
    expect(ref.current?.isAdding()).toBe(true);
    typeNewName('Nadia');

    let added = false;
    await act(async () => {
      added = (await ref.current?.saveNew()) ?? false;
    });

    expect(added).toBe(true);
    expect(onAdd).toHaveBeenCalledWith({ name: 'Nadia' });
    expect(namesShown()).toContain('Nadia');
    expect(ref.current?.isAdding()).toBe(false);
  });

  it('cancels the new row through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });

    act(() => {
      ref.current?.add();
      ref.current?.cancelNew();
    });

    expect(container.querySelector('.tdb-new-rows')).toBeNull();
  });

  it('keeps the new row open when onAdd is a new function', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, onAdd: () => {} });
    act(() => {
      ref.current?.add();
    });

    await renderWith({ ref, onAdd: () => {} });

    expect(ref.current?.isAdding()).toBe(true);
  });

  it('calls the latest onAdd', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    const first = vi.fn();
    const second = vi.fn((row: Partial<Row>) => ({ ...row, id: 4, city: '' }) as Row);
    await renderWith({ ref, onAdd: first });
    await renderWith({ ref, onAdd: second });

    act(() => {
      ref.current?.add();
    });
    typeNewName('Nadia');
    await act(async () => {
      await ref.current?.saveNew();
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalled();
  });
});

describe('React Tadabut selecting', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  /** The row checkboxes. */
  const boxes = () => [...container.querySelectorAll<HTMLInputElement>('tbody .tdb-select-row')];

  it('shows the checkboxes with selection, and calls onSelect', async () => {
    const onSelect = vi.fn();
    await renderWith({ selection: true, onSelect });

    act(() => {
      boxes()[0]?.click();
    });

    expect(boxes()).toHaveLength(3);
    expect(onSelect).toHaveBeenLastCalledWith([rows[0]]);
  });

  it('keeps the table and the ticks when selection is a new object with the same values', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, selection: { checkAll: 'all' } });
    const table = container.querySelector('table');

    act(() => {
      ref.current?.select([2]);
    });
    await renderWith({ ref, selection: { checkAll: 'all' } });

    expect(container.querySelector('table')).toBe(table);
    expect(ref.current?.isSelected(2)).toBe(true);
  });

  it('rebuilds the table when checkAll changes', async () => {
    await renderWith({ selection: { checkAll: 'all' } });
    const table = container.querySelector('table');

    await renderWith({ selection: { checkAll: 'page' } });

    expect(container.querySelector('table')).not.toBe(table);
  });

  it('removes the checkboxes when selection is turned off', async () => {
    await renderWith({ selection: true });
    await renderWith({ selection: false });

    expect(boxes()).toHaveLength(0);
  });

  it('calls the latest onSelect without a rebuild', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await renderWith({ selection: true, onSelect: first });
    const table = container.querySelector('table');
    await renderWith({ selection: true, onSelect: second });

    act(() => {
      boxes()[0]?.click();
    });

    expect(container.querySelector('table')).toBe(table);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalled();
  });

  it('selects through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, selection: true });

    act(() => {
      ref.current?.select([1, 3]);
    });

    expect(ref.current?.getSelected().map((row) => row.id)).toEqual([1, 3]);

    act(() => {
      ref.current?.deselect([1]);
    });

    expect(ref.current?.isSelected(1)).toBe(false);

    act(() => {
      ref.current?.clearSelection();
    });

    expect(ref.current?.getSelected()).toEqual([]);
  });

  it('forgets rows that leave data', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, selection: true });

    act(() => {
      ref.current?.select([1, 2]);
    });
    await renderWith({ ref, selection: true, data: rows.slice(1) });

    expect(ref.current?.getSelected().map((row) => row.id)).toEqual([2]);
  });

  it('passes the select class', async () => {
    await renderWith({ selection: true, classNames: { select: 'form-check-input' } });

    expect(container.querySelectorAll('input.form-check-input')).toHaveLength(4);
  });
});

describe('React Tadabut events', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  /** The first cell of a row, from 0. */
  const cell = (index: number) =>
    container.querySelectorAll('tbody tr')[index]?.querySelector('td') as HTMLElement;

  it('calls the latest row callbacks without a rebuild', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const double = vi.fn();
    await renderWith({ onRowClick: first });
    const table = container.querySelector('table');
    await renderWith({ onRowClick: second, onRowDoubleClick: double });

    act(() => {
      cell(0).click();
      cell(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    });

    expect(container.querySelector('table')).toBe(table);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), expect.any(MouseEvent));
    expect(double).toHaveBeenCalledTimes(1);
  });

  it('passes what onEditStart returns', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, onEditStart: (row) => row.id !== 1 });

    let started = true;
    act(() => {
      started = ref.current?.edit(1) ?? true;
    });

    expect(started).toBe(false);
  });

  it('calls the latest onSaved, onAdded and onDeleted', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    const onSaved = vi.fn();
    const onAdded = vi.fn();
    const onDeleted = vi.fn();
    await renderWith({ ref, onSaved: () => {}, onAdded: () => {}, onDeleted: () => {} });
    await renderWith({
      ref,
      onAdd: (row) => ({ ...row, id: 4, city: '' }) as Row,
      onDelete: () => {},
      onSaved,
      onAdded,
      onDeleted,
    });

    act(() => {
      ref.current?.edit(1);
    });
    await act(async () => {
      await ref.current?.save(1);
    });
    act(() => {
      ref.current?.add();
    });
    typeNewName('Nadia');
    await act(async () => {
      await ref.current?.saveNew();
      await ref.current?.delete(2);
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onAdded).toHaveBeenCalledWith(expect.objectContaining({ id: 4 }));
    expect(onDeleted).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
  });

  it('keeps the table when editing is a new object with the same doubleClick', async () => {
    await renderWith({ editing: { doubleClick: true } });
    const table = container.querySelector('table');

    await renderWith({ editing: { doubleClick: true } });

    expect(container.querySelector('table')).toBe(table);
  });

  it('opens a row on double click with doubleClick', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, editing: { doubleClick: true } });

    act(() => {
      cell(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    });

    expect(ref.current?.isEditing(1)).toBe(true);
  });
});

/** A component with its own state, to check hooks work inside a detail. */
function Counter({ name }: { readonly name: string }) {
  const [count, setCount] = useState(0);

  return (
    <button type='button' className='counter' onClick={() => setCount(count + 1)}>
      {name}: {count}
    </button>
  );
}

/** Calls `onMount` when it mounts, to catch JSX drawn for a closed detail. */
function Watched({ onMount }: { readonly onMount: () => void }) {
  useEffect(onMount, [onMount]);

  return <span className='watched'>Lines</span>;
}

describe('React Tadabut details', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  /** The ▸ button of the first row. */
  const button = () => container.querySelector('tbody .tdb-detail-toggle') as HTMLButtonElement;
  /** Waits for the async detail, and for React to draw it. */
  const settled = () => act(async () => {});

  it('draws JSX under the row', async () => {
    await renderWith({ detail: (row) => <strong className='who'>{row.name}</strong> });

    act(() => {
      button().click();
    });
    await settled();

    expect(container.querySelector('tr.tdb-row-detail strong.who')?.textContent).toBe('Amina');
  });

  it('runs hooks and state inside it', async () => {
    await renderWith({ detail: (row) => <Counter name={row.name} /> });

    act(() => {
      button().click();
    });
    await settled();
    act(() => {
      container.querySelector<HTMLElement>('.counter')?.click();
    });

    expect(container.querySelector('.counter')?.textContent).toBe('Amina: 1');
  });

  it('waits for an async detail', async () => {
    await renderWith({ detail: async (row) => <em>{row.city}</em> });

    act(() => {
      button().click();
    });
    await settled();

    expect(container.querySelector('tr.tdb-row-detail em')?.textContent).toBe('Rabat');
  });

  it('removes what it drew when the detail closes', async () => {
    await renderWith({ detail: (row) => <Counter name={row.name} /> });

    act(() => {
      button().click();
    });
    await settled();

    expect(container.querySelector('.counter')).not.toBeNull();

    act(() => {
      button().click();
    });

    expect(container.querySelector('.counter')).toBeNull();
  });

  it("doesn't draw JSX for a detail that was closed while it loaded", async () => {
    let mounts = 0;
    const onMount = () => {
      mounts++;
    };
    let answer: () => void = () => {};
    await renderWith({
      detail: async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });

        return <Watched onMount={onMount} />;
      },
    });

    act(() => {
      button().click();
    });
    act(() => {
      button().click();
    });
    await act(async () => {
      answer();
    });

    expect(mounts).toBe(0);
    expect(container.querySelector('.watched')).toBeNull();
  });

  it('opens through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, detail: (row) => <b>{row.name}</b> });

    act(() => {
      ref.current?.openDetail(2);
    });
    await settled();

    expect(ref.current?.isDetailOpen(2)).toBe(true);
    expect(container.querySelector('tr.tdb-row-detail b')?.textContent).toBe('Youness');

    act(() => {
      ref.current?.toggleDetail(2);
    });

    expect(ref.current?.isDetailOpen(2)).toBe(false);
  });

  it('uses the latest detail without a rebuild', async () => {
    await renderWith({ detail: () => <i>first</i> });
    const table = container.querySelector('table');
    await renderWith({ detail: () => <i>second</i> });

    act(() => {
      button().click();
    });
    await settled();

    expect(container.querySelector('table')).toBe(table);
    expect(container.querySelector('tr.tdb-row-detail i')?.textContent).toBe('second');
  });

  it('adds and removes the ▸ column when detail is turned on and off', async () => {
    await renderWith({});

    expect(button()).toBeNull();

    await renderWith({ detail: () => 'x' });

    expect(button()).not.toBeNull();

    await renderWith({});

    expect(button()).toBeNull();
  });

  it('closes the detail of a row that changed in the data', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, detail: (row) => <b className='open'>{row.name}</b> });

    act(() => {
      ref.current?.openDetail(1);
    });
    await settled();
    await renderWith({
      ref,
      detail: (row) => <b className='open'>{row.name}</b>,
      data: rows.map((row) => (row.id === 1 ? { ...row, name: 'Other' } : row)),
    });

    expect(ref.current?.isDetailOpen(1)).toBe(false);
    expect(container.querySelector('.open')).toBeNull();
  });

  it('keeps the detail of a row that did not change in the data', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, detail: (row) => <b className='open'>{row.name}</b> });

    act(() => {
      ref.current?.openDetail(1);
    });
    await settled();
    await renderWith({
      ref,
      detail: (row) => <b className='open'>{row.name}</b>,
      data: rows.map((row) => (row.id === 2 ? { ...row, name: 'Other' } : row)),
    });

    expect(ref.current?.isDetailOpen(1)).toBe(true);
    expect(container.querySelector('.open')).not.toBeNull();
  });
});

describe('React Tadabut reading and changing rows', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('reads rows through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });

    expect(ref.current?.getData()).toHaveLength(rows.length);
    expect(ref.current?.getRow(1)).toEqual(rows[0]);
    expect(ref.current?.getApi()?.rows().count()).toBe(rows.length);
  });

  it('changes rows through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });

    act(() => {
      ref.current?.insertRow({ ...(rows[0] as Row), id: 99 });
    });

    expect(ref.current?.getRow(99)).toBeDefined();

    act(() => {
      ref.current?.updateRow({ ...(rows[0] as Row), name: 'Nadia' });
      ref.current?.removeRow(99);
    });

    expect(ref.current?.getRow(1)?.name).toBe('Nadia');
    expect(ref.current?.getRow(99)).toBeUndefined();
  });

  it('gives the totals and options through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, columns: [{ title: 'Name', prop: 'name', total: 'count' }] });

    expect(ref.current?.getTotals()).toEqual({ name: rows.length });
    expect(ref.current?.getOptions('name')).toBeUndefined();
  });

  it('gives empty answers once the table is gone', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref });
    const handle = ref.current;

    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);

    expect(handle?.getData()).toEqual([]);
    expect(handle?.getApi()).toBeUndefined();
    expect(handle?.updateRow(rows[0] as Row)).toBe(false);
    expect(handle?.getTotals()).toEqual({});
  });
});

describe('React Tadabut current row', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  /** Clicks the name cell of the nth row shown, from 0. */
  const clickRow = (index: number): void => {
    act(() => {
      container.querySelectorAll('tbody tr')[index]?.querySelectorAll('td')[1]?.click();
    });
  };

  it('highlights a clicked row with your class, and calls the latest onCurrentChange', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await renderWith({
      currentRow: true,
      classNames: { current: 'table-active' },
      onCurrentChange: first,
    });
    const table = container.querySelector('table');
    await renderWith({
      currentRow: true,
      classNames: { current: 'table-active' },
      onCurrentChange: second,
    });

    clickRow(1);

    expect(container.querySelector('table')).toBe(table);
    expect(container.querySelector('tr.tdb-row-current.table-active td')?.textContent).toBe('2');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(rows[1]);
  });

  it('highlights through the ref', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, currentRow: true });

    act(() => {
      ref.current?.setCurrent(3);
    });

    expect(ref.current?.getCurrent()).toEqual(rows[2]);
    expect(ref.current?.isCurrent(3)).toBe(true);
  });

  it('rebuilds the table when currentRow is turned off', async () => {
    await renderWith({ currentRow: true });
    await renderWith({ currentRow: false });

    clickRow(0);

    expect(container.querySelector('.tdb-row-current')).toBeNull();
  });

  it('passes the detail class too', async () => {
    await renderWith({ detail: () => 'More', classNames: { detail: 'text-muted' } });

    expect(container.querySelector('.tdb-detail-toggle.text-muted')).not.toBeNull();
  });
});

describe('React Tadabut editable', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it('switches editing without rebuilding the table', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderWith({ ref, editable: false });
    const table = container.querySelector('table');

    expect(table?.classList.contains('tdb-readonly')).toBe(true);
    expect(ref.current?.edit(1)).toBe(false);

    await renderWith({ ref, editable: true });

    expect(container.querySelector('table')).toBe(table);
    expect(table?.classList.contains('tdb-readonly')).toBe(false);
    expect(ref.current?.edit(1)).toBe(true);
  });

  it('keeps editing off after a rebuild', async () => {
    await renderWith({ editable: false });
    await renderWith({ editable: false, texts: { save: 'Valider' } });

    expect(container.querySelector('table')?.classList.contains('tdb-readonly')).toBe(true);
  });
});

describe('React Tadabut autoAdd', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it("opens the new row, and a new object with the same values doesn't rebuild", async () => {
    await renderWith({ autoAdd: { name: 'Start' } });
    const table = container.querySelector('table');

    await renderWith({ autoAdd: { name: 'Start' } });

    expect(container.querySelector('table')).toBe(table);
    expect(container.querySelector<HTMLInputElement>('.tdb-row-new input')?.value).toBe('Start');
  });

  it('rebuilds with the new values', async () => {
    await renderWith({ autoAdd: { name: 'Start' } });
    await renderWith({ autoAdd: { name: 'Other' } });

    expect(container.querySelector<HTMLInputElement>('.tdb-row-new input')?.value).toBe('Other');
  });
});

describe('React Tadabut icons', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  it("shows the icons, and the same icons inline don't rebuild", async () => {
    await renderWith({ icons: { edit: 'fa fa-pencil' } });
    const table = container.querySelector('table');

    await renderWith({ icons: { edit: 'fa fa-pencil' } });

    expect(container.querySelector('table')).toBe(table);
    expect(container.querySelector('[data-tdb-action="edit"] i')?.className).toBe('fa fa-pencil');
  });

  it('rebuilds with new icons', async () => {
    await renderWith({ icons: { edit: 'fa fa-pencil' } });
    await renderWith({ icons: { edit: 'bi bi-pencil' } });

    expect(container.querySelector('[data-tdb-action="edit"] i')?.className).toBe('bi bi-pencil');
  });
});

describe('React TadabutDefaults', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  type Defaults = TadabutDefaultsProps['value'];

  /** Renders a table inside `outer`, and inside `inner` too when given. */
  async function renderIn(
    outer: Defaults,
    props: Partial<TadabutProps<Row>> = {},
    inner?: Defaults,
  ): Promise<void> {
    const table = <Tadabut data={rows} columns={editable} rowId='id' {...props} />;

    await act(async () => {
      root.render(
        <StrictMode>
          <TadabutDefaults value={outer}>
            {inner === undefined ? table : <TadabutDefaults value={inner}>{table}</TadabutDefaults>}
          </TadabutDefaults>
        </StrictMode>,
      );
    });
  }

  const appDefaults = { texts: fr, classNames: { button: 'btn' } };

  it('gives every table inside the defaults, under its own props', async () => {
    await renderIn(appDefaults, { texts: { edit: 'Changer' } });

    const edit = container.querySelector<HTMLButtonElement>('[data-tdb-action="edit"]');

    expect(edit?.textContent).toBe('Changer');
    expect(edit?.classList.contains('btn')).toBe(true);
  });

  it('builds an inner TadabutDefaults on the outer one', async () => {
    await renderIn(appDefaults, {}, { icons: { edit: 'fa fa-pencil' } });

    const edit = container.querySelector<HTMLButtonElement>('[data-tdb-action="edit"]');

    expect(edit?.querySelector('i')?.className).toBe('fa fa-pencil');
    expect(edit?.getAttribute('aria-label')).toBe(fr.edit);
  });

  it('keeps the defaults for props left out: editable and selection', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    await renderIn({ editable: false, selection: true }, { ref });

    expect(ref.current?.edit(1)).toBe(false);
    expect(container.querySelector('.tdb-select-row')).not.toBeNull();
  });

  it("doesn't rebuild when the same defaults object renders again", async () => {
    await renderIn(appDefaults);
    const table = container.querySelector('table');

    await renderIn(appDefaults);

    expect(container.querySelector('table')).toBe(table);
  });
});

describe('React Tadabut with server', () => {
  beforeEach(() => {
    container = mountPoint();
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
  });

  /** A server that answers with `rows`, whatever the request, and keeps its signals. */
  function serverOf(list: readonly Row[]) {
    const signals: AbortSignal[] = [];
    const fn = vi.fn(async (_request: ServerRequest<Row>, { signal }: { signal: AbortSignal }) => {
      signals.push(signal);

      return { rows: list, count: list.length };
    });

    return Object.assign(fn, { signals });
  }

  /** Renders the component in StrictMode, like the rest of the suite. */
  async function renderServer(props: TadabutProps<Row>): Promise<void> {
    await act(async () => {
      root.render(
        <StrictMode>
          <Tadabut {...props} />
        </StrictMode>,
      );
    });
  }

  it('loads the rows from server', async () => {
    const server = serverOf(rows);

    await renderServer({ server, columns, rowId: 'id' });

    expect(namesShown()).toEqual(['Amina', 'Youness', 'Salma']);
  });

  it('keeps one table, and the second mount’s rows, through StrictMode’s double mount', async () => {
    const server = serverOf(rows);

    await renderServer({ server, columns, rowId: 'id' });

    expect(server.signals[0]?.aborted).toBe(true);
    expect(server.signals.at(-1)?.aborted).toBe(false);
    expect(container.querySelectorAll('table')).toHaveLength(1);
    expect(namesShown()).toEqual(['Amina', 'Youness', 'Salma']);
  });

  it('reloads through the ref, with the latest server function, without rebuilding', async () => {
    const ref = createRef<TadabutHandle<Row>>();
    const first = serverOf(rows);
    const second = serverOf([rows[2] as Row]);

    await renderServer({ ref, server: first, columns, rowId: 'id' });

    const table = container.querySelector('table');

    await renderServer({ ref, server: second, columns, rowId: 'id' });
    await act(async () => {
      ref.current?.reload();
    });

    expect(container.querySelector('table')).toBe(table);
    expect(second).toHaveBeenCalledTimes(1);
    expect(namesShown()).toEqual(['Salma']);
  });

  it('rebuilds when switching from data to server', async () => {
    await render(rows);
    const table = container.querySelector('table');

    await renderServer({ server: serverOf([rows[0] as Row]), columns, rowId: 'id' });

    expect(container.querySelector('table')).not.toBe(table);
    expect(container.querySelectorAll('table')).toHaveLength(1);
    expect(namesShown()).toEqual(['Amina']);
  });

  it('calls the new server when columns and server change in the same render', async () => {
    const first = serverOf(rows);
    const second = serverOf([rows[1] as Row]);

    await renderServer({ server: first, columns, rowId: 'id' });
    await renderServer({ server: second, columns: columnsWithCity, rowId: 'id' });

    expect(second).toHaveBeenCalledTimes(1);
    expect(namesShown()).toEqual(['Youness']);
  });

  it('loads from server after switching from data, on the same component', async () => {
    const server = serverOf([rows[0] as Row]);

    await renderServer({ data: rows, columns, rowId: 'id' });
    await renderServer({ server, columns, rowId: 'id' });

    expect(server).toHaveBeenCalledTimes(1);
    expect(namesShown()).toEqual(['Amina']);
  });

  it('builds with the new data when columns and data change in the same render', async () => {
    await renderServer({ data: rows, columns, rowId: 'id' });
    await renderServer({ data: [rows[2] as Row], columns: columnsWithCity, rowId: 'id' });

    expect(namesShown()).toEqual(['Salma']);
  });
});
