import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, settle } from '../helpers';

type Row = { id: number; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut<Row>(container, {
    data: [
      { id: 1, name: 'Amina' },
      { id: 2, name: 'Salma' },
    ],
    rowId: 'id',
    columns,
    ...options,
  });

  const click = (action: string, root: ParentNode = container) =>
    (root.querySelector(`[data-tdb-action="${action}"]`) as HTMLElement).click();
  const press = (target: Element, key: string) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  const rowError = () => container.querySelector('.tdb-row-error-message')?.textContent;

  return { container, table, click, press, rowError };
}

let reportError: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reportError = vi.fn();
  vi.stubGlobal('reportError', reportError);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('errors from the Save button and the Enter key', () => {
  const changesId = () => ({ id: 99, name: 'Changed' });

  it('reports the error when onSave changes the id and Save is clicked', async () => {
    const { table, click } = setup({ onSave: changesId });
    table.edit(1);

    click('save');
    await settle();

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(String(reportError.mock.calls[0]?.[0])).toContain('different "id"');
  });

  it('reports the error when onSave changes the id and Enter is pressed', async () => {
    const { table, container, press } = setup({ onSave: changesId });
    table.edit(1);

    press(container.querySelector('tbody tr .tdb-input') as HTMLInputElement, 'Enter');
    await settle();

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(String(reportError.mock.calls[0]?.[0])).toContain('different "id"');
  });

  it('reports the error when onAdd forgets the id and Save is clicked in the new row', async () => {
    const { table, container, click } = setup({ onAdd: () => ({ name: 'New' }) as Row });
    table.add();

    click('save', container.querySelector('.tdb-row-new') as HTMLElement);
    await settle();

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(String(reportError.mock.calls[0]?.[0])).toContain('has no "id"');
  });

  it('reports the error when onAdd reuses an id and Enter is pressed in the new row', async () => {
    const { table, container, press } = setup({ onAdd: () => ({ id: 1, name: 'New' }) });
    table.add();

    press(container.querySelector('.tdb-row-new .tdb-input') as HTMLInputElement, 'Enter');
    await settle();

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(String(reportError.mock.calls[0]?.[0])).toContain('already in the table');
  });

  it("doesn't report a save that works", async () => {
    const { table, click } = setup({ onSave: (row) => row });
    table.edit(1);

    click('save');
    await settle();

    expect(reportError).not.toHaveBeenCalled();
  });
});

describe('a confirmDelete that rejects', () => {
  it("shows the error's message under the row", async () => {
    const { click, rowError } = setup({
      onDelete: () => {},
      confirmDelete: () => Promise.reject(new Error('Check failed')),
    });

    click('delete');
    await settle();

    expect(rowError()).toBe('Check failed');
  });

  it('shows the delete failed text when what was thrown is not an Error', async () => {
    const { click, rowError } = setup({
      onDelete: () => {},
      confirmDelete: () => Promise.reject('no'),
    });

    click('delete');
    await settle();

    expect(rowError()).toBe('Could not delete.');
  });

  it('leaves the row and its buttons in place, and sends nothing to reportError', async () => {
    const onDelete = vi.fn();
    const { container, click } = setup({
      onDelete,
      confirmDelete: () => Promise.reject(new Error('Check failed')),
    });

    click('delete');
    await settle();

    expect(onDelete).not.toHaveBeenCalled();
    expect(container.querySelectorAll('tbody tr:not(.tdb-row-error)')).toHaveLength(2);
    expect(container.querySelector('[data-tdb-action="delete"]')).not.toBeNull();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('clears the error when Delete is clicked again and the user says yes', async () => {
    let answer: () => Promise<boolean> = () => Promise.reject(new Error('Check failed'));
    const { container, click, rowError } = setup({
      onDelete: () => {},
      confirmDelete: () => answer(),
    });

    click('delete');
    await settle();
    expect(rowError()).toBe('Check failed');

    answer = async () => true;
    click('delete');
    await settle();

    expect(container.querySelector('.tdb-row-error')).toBeNull();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
  });
});
