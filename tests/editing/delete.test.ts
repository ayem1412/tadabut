import { describe, expect, it, vi } from 'vitest';

import { type Column, fr, Tadabut, type TadabutOptions } from '../../src/index';
import { goToPage, mountPoint, settle, waiting } from '../helpers';

type Row = { id: number; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

const readOnly: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

function rows(): Row[] {
  return [
    { id: 1, name: 'Amina' },
    { id: 2, name: 'Salma' },
    { id: 3, name: 'Karim' },
  ];
}

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: rows(),
    rowId: 'id',
    columns,
    onDelete: () => {},
    ...options,
  });

  /** The data rows, without the error rows under them. */
  const dataRows = () =>
    [...container.querySelectorAll<HTMLTableRowElement>('tbody tr')].filter(
      (tr) => !tr.classList.contains('tdb-row-error'),
    );
  const firstRow = () => dataRows()[0] as HTMLTableRowElement;
  const ids = () => dataRows().map((tr) => tr.cells[0]?.textContent);
  /** What the first row's actions cell shows, one entry per element. */
  const actions = () =>
    [...(firstRow().querySelector('td.tdb-actions')?.children ?? [])].map((el) => el.textContent);
  const click = (action: string) =>
    (firstRow().querySelector(`[data-tdb-action="${action}"]`) as HTMLElement).click();
  const rowError = () => container.querySelector('.tdb-row-error-message')?.textContent;

  return { container, table, dataRows, firstRow, ids, actions, click, rowError };
}

describe('the Delete button', () => {
  it('only shows with onDelete', () => {
    const { actions } = setup({ onDelete: undefined });

    expect(actions()).toEqual(['Edit']);
  });

  it('shows after Edit', () => {
    const { actions } = setup();

    expect(actions()).toEqual(['Edit', 'Delete']);
  });

  it('shows alone when no column has an editor', () => {
    const { actions } = setup({ columns: readOnly });

    expect(actions()).toEqual(['Delete']);
  });

  it('shows alone with editing.button off', () => {
    const { actions } = setup({ editing: { button: false } });

    expect(actions()).toEqual(['Delete']);
  });

  it('needs a rowId', () => {
    const container = document.createElement('div');

    expect(
      () => new Tadabut(container, { data: rows(), columns: readOnly, onDelete: () => {} }),
    ).toThrow('Tadabut: rowId is required with onDelete.');
  });

  it('is replaced by Save and Cancel while the row is edited, and comes back after', () => {
    const { table, actions } = setup();

    table.edit(1);
    expect(actions()).toEqual(['Save', 'Cancel']);

    table.cancel(1);
    expect(actions()).toEqual(['Edit', 'Delete']);
  });

  it('escapes its label', () => {
    const { firstRow } = setup({ texts: { delete: '<b>Bye</b>' } });
    const button = firstRow().querySelector('[data-tdb-action="delete"]') as HTMLElement;

    expect(button.querySelector('b')).toBeNull();
    expect(button.textContent).toBe('<b>Bye</b>');
  });
});

describe('asking before deleting', () => {
  it('asks in the row, with the focus on No', () => {
    const { actions, click } = setup();

    click('delete');

    expect(actions()).toEqual(['Delete this row?', 'Yes, delete', 'No']);
    expect(document.activeElement?.textContent).toBe('No');
  });

  it('puts the buttons back on No, without deleting', async () => {
    const onDelete = vi.fn();
    const { actions, click, ids } = setup({ onDelete });

    click('delete');
    click('keep');
    await settle();

    expect(actions()).toEqual(['Edit', 'Delete']);
    expect(onDelete).not.toHaveBeenCalled();
    expect(ids()).toEqual(['1', '2', '3']);
  });

  it.each(['keep', 'confirm'])('answers No to Escape on the %s button', async (action) => {
    const onDelete = vi.fn();
    const { actions, click, firstRow, ids } = setup({ onDelete });

    click('delete');
    const escapeKey = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    firstRow().querySelector(`[data-tdb-action="${action}"]`)?.dispatchEvent(escapeKey);
    await settle();

    expect(escapeKey.defaultPrevented).toBe(true);
    expect(actions()).toEqual(['Edit', 'Delete']);
    expect(onDelete).not.toHaveBeenCalled();
    expect(ids()).toEqual(['1', '2', '3']);
  });

  it('deletes on Yes', async () => {
    const onDelete = vi.fn();
    const { click, ids } = setup({ onDelete });

    click('delete');
    click('confirm');
    await settle();

    expect(onDelete).toHaveBeenCalledWith({ id: 1, name: 'Amina' });
    expect(ids()).toEqual(['2', '3']);
  });

  it('asks in French', () => {
    const { actions, click } = setup({ texts: fr });

    click('delete');

    expect(actions()).toEqual(['Supprimer cette ligne ?', 'Oui, supprimer', 'Non']);
  });

  it('deletes right away with confirmDelete: false', async () => {
    const { click, ids } = setup({ confirmDelete: false });

    click('delete');
    await settle();

    expect(ids()).toEqual(['2', '3']);
  });

  it('asks with your function instead, and keeps the row when it says no', async () => {
    const confirmDelete = vi.fn(() => false);
    const { actions, click, ids } = setup({ confirmDelete });

    click('delete');
    await settle();

    expect(confirmDelete).toHaveBeenCalledWith({ id: 1, name: 'Amina' });
    expect(actions()).toEqual(['Edit', 'Delete']);
    expect(ids()).toEqual(['1', '2', '3']);
  });

  it('waits for an async confirmDelete', async () => {
    const { click, ids } = setup({ confirmDelete: async () => true });

    click('delete');
    await settle();

    expect(ids()).toEqual(['2', '3']);
  });

  it('never asks when delete() is called from code', async () => {
    const confirmDelete = vi.fn(() => false);
    const { table, ids } = setup({ confirmDelete });

    await table.delete(1);

    expect(confirmDelete).not.toHaveBeenCalled();
    expect(ids()).toEqual(['2', '3']);
  });
});

describe('delete()', () => {
  it('removes the row and returns true', async () => {
    const { table, ids } = setup();

    expect(await table.delete(2)).toBe(true);
    expect(ids()).toEqual(['1', '3']);
  });

  it('stays on the same page', async () => {
    const { container, table } = setup({ dataTables: { pageLength: 1 } });
    const info = () => container.querySelector('.dt-info')?.textContent;
    container.querySelector<HTMLElement>('.dt-paging [data-dt-idx="1"]')?.click();
    expect(info()).toContain('2 to 2');

    await table.delete(3);

    expect(info()).toContain('2 to 2 of 2');
  });

  it('works without onDelete', async () => {
    const { table, ids } = setup({ onDelete: undefined });

    expect(await table.delete(1)).toBe(true);
    expect(ids()).toEqual(['2', '3']);
  });

  it('returns false for a row that does not exist', async () => {
    const onDelete = vi.fn();
    const { table } = setup({ onDelete });

    expect(await table.delete(99)).toBe(false);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('refuses a row that is being edited', async () => {
    const onDelete = vi.fn();
    const { table, ids } = setup({ onDelete });
    table.edit(1);

    expect(await table.delete(1)).toBe(false);
    expect(onDelete).not.toHaveBeenCalled();
    expect(ids()).toEqual(['1', '2', '3']);
  });

  it('locks the row while onDelete runs', async () => {
    const { fn: onDelete, resolve } = waiting<void>();
    const { table, firstRow } = setup({ onDelete });

    const done = table.delete(1);

    expect(firstRow().inert).toBe(true);
    expect(firstRow().classList.contains('tdb-row-saving')).toBe(true);

    resolve();
    await done;
  });

  it('calls onDelete once when deleted twice', async () => {
    const { fn: onDelete, resolve } = waiting<void>();
    const { table } = setup({ onDelete });

    const first = table.delete(1);
    const second = await table.delete(1);
    resolve();

    expect(second).toBe(false);
    expect(await first).toBe(true);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('cannot edit a row that is being deleted', async () => {
    const { fn: onDelete, resolve } = waiting<void>();
    const { table } = setup({ onDelete });

    const done = table.delete(1);

    expect(table.edit(1)).toBe(false);

    resolve();
    await done;
  });

  it('keeps the row and shows the error when onDelete throws', async () => {
    const { table, firstRow, actions, ids, rowError } = setup({
      onDelete: async () => {
        throw new Error('Server says no');
      },
    });

    expect(await table.delete(1)).toBe(false);

    expect(ids()).toEqual(['1', '2', '3']);
    expect(rowError()).toBe('Server says no');
    expect(firstRow().inert).toBe(false);
    expect(actions()).toEqual(['Edit', 'Delete']);
  });

  it('takes the question away when onDelete throws after Yes', async () => {
    const { click, actions, rowError } = setup({
      onDelete: async () => {
        throw new Error('Server says no');
      },
    });

    click('delete');
    click('confirm');
    await settle();

    expect(actions()).toEqual(['Edit', 'Delete']);
    expect(rowError()).toBe('Server says no');
  });

  it('shows deleteFailed when onDelete throws something that is not an Error', async () => {
    const { table, rowError } = setup({
      onDelete: () => {
        throw 'nope';
      },
    });

    await table.delete(1);

    expect(rowError()).toBe('Could not delete.');
  });

  it.each(['', '  '])(
    'shows deleteFailed when onDelete throws an Error with no text: %j',
    async (text) => {
      const { table, rowError } = setup({
        onDelete: () => {
          throw new Error(text);
        },
      });

      await table.delete(1);

      expect(rowError()).toBe('Could not delete.');
    },
  );

  it('clears the old error on the next try', async () => {
    let fail = true;
    const { table, container } = setup({
      onDelete: () => {
        if (fail) {
          throw new Error('Server says no');
        }
      },
    });
    await table.delete(1);
    fail = false;

    await table.delete(1);

    expect(container.querySelector('.tdb-row-error')).toBeNull();
  });

  it('can still be edited after a failed delete', async () => {
    const { table } = setup({
      onDelete: () => {
        throw new Error('Server says no');
      },
    });
    await table.delete(1);

    expect(table.edit(1)).toBe(true);
  });

  it('leaves new rows alone when setData runs while onDelete waits', async () => {
    const { fn: onDelete, resolve } = waiting<void>();
    const { table, ids } = setup({ onDelete });

    const done = table.delete(1);
    table.setData([{ id: 1, name: 'Nadia' }]);
    resolve();

    expect(await done).toBe(false);
    expect(ids()).toEqual(['1']);
  });

  it('shows no error when onDelete fails after setData', async () => {
    const { fn: onDelete, reject } = waiting<void>();
    const { table, container, ids } = setup({ onDelete });

    const done = table.delete(1);
    table.setData([{ id: 1, name: 'Nadia' }]);
    reject(new Error('Too late'));

    expect(await done).toBe(false);
    expect(container.querySelector('.tdb-row-error')).toBeNull();
    expect(ids()).toEqual(['1']);
  });

  it('returns false and fires nothing when onDelete succeeds after destroy', async () => {
    const { fn: onDelete, resolve } = waiting<void>();
    const { table } = setup({ onDelete });
    const deleted = vi.fn();
    table.on('deleted', deleted);

    const done = table.delete(1);
    table.destroy();
    resolve();

    expect(await done).toBe(false);
    expect(deleted).not.toHaveBeenCalled();
  });

  it('does not throw when the table is destroyed while onDelete waits', async () => {
    const { fn: onDelete, reject } = waiting<void>();
    const { table } = setup({ onDelete });

    const done = table.delete(1);
    table.destroy();
    reject(new Error('too late'));

    expect(await done).toBe(false);
  });
});

describe('delete() after setData, on the same row', () => {
  /** The rows with row 1 changed, so `setData` takes the row 1 that was being deleted away. */
  const changedFirst = () =>
    rows().map((row) => (row.id === 1 ? { ...row, name: 'Changed' } : row));

  /** An `onDelete` whose calls each wait until the test settles them, in order. */
  function deletes() {
    const calls: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const fn = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          calls.push({ resolve, reject });
        }),
    );

    return { fn, calls };
  }

  it('ignores the old delete failing while the new one runs', async () => {
    const { fn: onDelete, calls } = deletes();
    const { table, firstRow, rowError } = setup({ onDelete });

    const first = table.delete(1);
    table.setData(changedFirst());
    void table.delete(1);
    calls[0]?.reject(new Error('first failed'));

    expect(await first).toBe(false);
    expect(rowError()).toBeUndefined();
    expect(firstRow().inert).toBe(true);
    expect(await table.delete(1)).toBe(false);
    expect(onDelete).toHaveBeenCalledTimes(2);
  });

  it('ignores the old delete working, and shows the new one failing', async () => {
    const onDeleted = vi.fn();
    const { fn: onDelete, calls } = deletes();
    const { table, ids, rowError } = setup({ onDelete, onDeleted });

    const first = table.delete(1);
    table.setData(changedFirst());
    const second = table.delete(1);
    calls[0]?.resolve();

    expect(await first).toBe(false);
    expect(ids()).toEqual(['1', '2', '3']);

    calls[1]?.reject(new Error('second failed'));

    expect(await second).toBe(false);
    expect(ids()).toEqual(['1', '2', '3']);
    expect(rowError()).toBe('second failed');
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe('delete() on a page nobody has opened yet', () => {
  const many = (): Row[] =>
    Array.from({ length: 15 }, (_, i) => ({ id: i + 1, name: `N${i + 1}` }));

  function pages(options: Partial<TadabutOptions<Row>> = {}) {
    const pending = waiting<void>();
    const { container, table, dataRows } = setup({
      data: many(),
      onDelete: pending.fn,
      dataTables: { order: [] },
      ...options,
    });
    const rowOf = (id: number) => dataRows().find((tr) => tr.cells[0]?.textContent === String(id));

    return { container, table, pending, rowOf };
  }

  it('locks the row when its page is shown', () => {
    const { container, table, rowOf } = pages();

    void table.delete(15);
    goToPage(container, 1);

    expect(rowOf(15)?.inert).toBe(true);
    expect(rowOf(15)?.classList.contains('tdb-row-saving')).toBe(true);
    expect(rowOf(11)?.inert).toBeFalsy();
    expect(rowOf(11)?.classList.contains('tdb-row-saving')).toBe(false);
  });

  it('unlocks the row when onDelete fails, and shows the error', async () => {
    const { container, table, pending, rowOf } = pages();

    void table.delete(15);
    goToPage(container, 1);
    pending.reject(new Error('Not allowed'));
    await settle();

    expect(rowOf(15)?.inert).toBe(false);
    expect(rowOf(15)?.classList.contains('tdb-row-saving')).toBe(false);
    expect(container.querySelector('.tdb-row-error-message')?.textContent).toBe('Not allowed');
  });

  it('takes the row out when onDelete works', async () => {
    const { container, table, pending, rowOf } = pages();

    void table.delete(15);
    goToPage(container, 1);
    pending.resolve();
    await settle();

    expect(rowOf(15)).toBeUndefined();
    expect(table.getRow(15)).toBeUndefined();
  });

  it('keeps the lock when you leave the page and come back', () => {
    const { container, table, rowOf } = pages();

    void table.delete(15);
    goToPage(container, 1);
    goToPage(container, 0);
    goToPage(container, 1);

    expect(rowOf(15)?.inert).toBe(true);
  });
});
