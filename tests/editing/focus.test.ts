import { afterEach, describe, expect, it } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { mountPoint, settle } from '../helpers';

type Row = { id: number; code: string; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Code', prop: 'code', editor: { type: 'text', readOnly: true } },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: [
      { id: 1, code: 'A1', name: 'Amina' },
      { id: 2, code: 'B2', name: 'Salma' },
    ],
    rowId: 'id',
    columns,
    onDelete: () => {},
    ...options,
  });

  const firstRow = () => container.querySelector('tbody tr') as HTMLTableRowElement;
  const button = (action: string) =>
    firstRow().querySelector(`[data-tdb-action="${action}"]`) as HTMLButtonElement;
  const nameInput = () => firstRow().querySelector('td:nth-child(3) input') as HTMLInputElement;
  const outside = document.createElement('input');
  document.body.appendChild(outside);

  return { container, table, firstRow, button, nameInput, outside };
}

/** Drops the focus, like a browser does when the row becomes inert while it saves. */
function dropFocus(): void {
  (document.activeElement as HTMLElement | null)?.blur();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the focus', () => {
  it('goes to the first field that is not read-only when a row opens', () => {
    const { button, nameInput } = setup();

    button('edit').focus();
    button('edit').click();

    expect(document.activeElement).toBe(nameInput());
  });

  it('goes there with edit() from code too', () => {
    const { table, nameInput } = setup();

    table.edit(1);

    expect(document.activeElement).toBe(nameInput());
  });

  it('goes back to Edit after Cancel', () => {
    const { button } = setup();

    button('edit').click();
    button('cancel').click();

    expect(document.activeElement).toBe(button('edit'));
  });

  it('goes back to Edit after a save', async () => {
    const { table, button } = setup({ onSave: async () => dropFocus() });

    table.edit(1);
    expect(await table.save(1)).toBe(true);

    expect(document.activeElement).toBe(button('edit'));
  });

  it('is left alone when it is somewhere else', async () => {
    const { table, outside } = setup();

    table.edit(1);
    outside.focus();
    table.cancel(1);
    table.edit(1);
    outside.focus();
    await table.save(1);

    expect(document.activeElement).toBe(outside);
  });

  it('goes back where it was after a failed save', async () => {
    const { table, button } = setup({
      onSave: async () => {
        dropFocus();
        throw new Error('Server says no');
      },
    });

    table.edit(1);
    button('save').focus();
    expect(await table.save(1)).toBe(false);

    expect(document.activeElement).toBe(button('save'));
  });

  it('goes back where it was after a failed add', async () => {
    const { table, container } = setup({
      onAdd: async () => {
        dropFocus();
        throw new Error('Server says no');
      },
    });
    table.add({ name: 'Zed' });
    const input = container.querySelector('.tdb-row-new td:nth-child(3) input') as HTMLInputElement;

    expect(document.activeElement).toBe(input);
    expect(await table.saveNew()).toBe(false);

    expect(document.activeElement).toBe(input);
  });

  it('goes to Delete after No', () => {
    const { button } = setup();

    button('delete').click();
    button('keep').click();

    expect(document.activeElement).toBe(button('delete'));
  });

  it('goes to Delete after a failed delete', async () => {
    const { button } = setup({
      onDelete: async () => {
        dropFocus();
        throw new Error('In use');
      },
    });

    button('delete').click();
    button('confirm').click();
    await settle();

    expect(document.activeElement).toBe(button('delete'));
  });
});
