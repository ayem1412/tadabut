import { describe, expect, it, vi } from 'vitest';

import { type Column, Tadabut, type TadabutOptions } from '../../src/index';
import { goToPage, mountPoint, settle } from '../helpers';

type Row = { id: number; name: string; city: string };

const people: Row[] = [
  { id: 1, name: 'Amina', city: 'Rabat' },
  { id: 2, name: 'Karim', city: 'Fès' },
];

const columns: Column<Row>[] = [
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
  { title: 'City', prop: 'city', editor: { type: 'text' } },
];

function setup(options: Partial<TadabutOptions<Row>> = {}) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: people.map((row) => ({ ...row })),
    rowId: 'id',
    columns,
    onSave: (row) => row,
    onDelete: () => {},
    dataTables: { order: [] },
    ...options,
  });

  /** Every element in the table that matches `selector`. */
  const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];

  return { container, table, all };
}

/**
 * The name a screen reader gives `element`, worked out like a browser does
 * for these controls: each id in `aria-labelledby` is read, the element
 * itself by its `aria-label` or its text, any other element by its text.
 */
function nameOf(element: HTMLElement): string {
  const ids = element.getAttribute('aria-labelledby');

  if (ids === null) {
    return element.getAttribute('aria-label') ?? element.textContent ?? '';
  }

  return ids
    .split(' ')
    .map((id) => {
      const part = document.getElementById(id);

      if (part === element) {
        return element.getAttribute('aria-label') ?? element.textContent ?? '';
      }

      return part?.textContent ?? '';
    })
    .join(' ');
}

describe('each row names its controls after itself', () => {
  it('names Edit and Delete after the row', () => {
    const { all } = setup();

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual(['Edit Amina', 'Edit Karim']);
    expect(all('[data-tdb-action="delete"]').map(nameOf)).toEqual(['Delete Amina', 'Delete Karim']);
  });

  it('keeps the icon buttons label and adds the row to it', () => {
    const { all } = setup({ icons: { edit: 'fa fa-pencil', delete: 'fa fa-trash' } });

    expect(all('[data-tdb-action="delete"]').map(nameOf)).toEqual(['Delete Amina', 'Delete Karim']);
    expect(all('[data-tdb-action="delete"]')[0]?.getAttribute('aria-label')).toBe('Delete');
  });

  it("names each row's checkbox, and leaves the header checkbox alone", () => {
    const { all, container } = setup({ selection: true });

    expect(all('.tdb-select-row').map(nameOf)).toEqual(['Select row Amina', 'Select row Karim']);

    const selectAll = container.querySelector<HTMLElement>('.tdb-select-all');
    expect(selectAll?.hasAttribute('aria-labelledby')).toBe(false);
    expect(selectAll?.getAttribute('aria-label')).toBe('Select all');
  });

  it('names the ▸ button, also once its detail is open', () => {
    const { all } = setup({ detail: (row) => `About ${row.name}` });

    expect(all('.tdb-detail-toggle').map(nameOf)).toEqual([
      'Show details Amina',
      'Show details Karim',
    ]);

    all('.tdb-detail-toggle')[0]?.click();

    expect(nameOf(all('.tdb-detail-toggle')[0] as HTMLElement)).toBe('Hide details Amina');
  });

  it('uses the first visible column when the first one is hidden', () => {
    const { all } = setup({
      columns: [{ title: 'Name', prop: 'name', visible: false }, ...columns.slice(1)],
    });

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual(['Edit Rabat', 'Edit Fès']);
  });

  it('points Save and Cancel at the open row', () => {
    const { all, table } = setup();
    table.edit(1);

    const cell = all('tbody tr')[0]?.querySelector('td') as HTMLElement;
    const save = all('[data-tdb-action="save"]')[0] as HTMLElement;
    const cancel = all('[data-tdb-action="cancel"]')[0] as HTMLElement;

    expect(save.getAttribute('aria-labelledby')).toBe(`${save.id} ${cell.id}`);
    expect(cancel.getAttribute('aria-labelledby')).toBe(`${cancel.id} ${cell.id}`);
  });

  it('names Yes and No of the delete question', () => {
    const { all } = setup();
    all('[data-tdb-action="delete"]')[1]?.click();

    expect(nameOf(all('[data-tdb-action="confirm"]')[0] as HTMLElement)).toBe('Yes, delete Karim');
    expect(nameOf(all('[data-tdb-action="keep"]')[0] as HTMLElement)).toBe('No Karim');
  });

  it('names Edit and Delete again after No', () => {
    const { all } = setup();
    all('[data-tdb-action="delete"]')[0]?.click();
    all('[data-tdb-action="keep"]')[0]?.click();

    expect(all('[data-tdb-action="delete"]').map(nameOf)).toEqual(['Delete Amina', 'Delete Karim']);
  });

  it('follows the new text after a save', async () => {
    const { all, table } = setup();
    table.edit(1);

    const input = all('tbody tr')[0]?.querySelector('input') as HTMLInputElement;
    input.value = 'Amira';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    all('[data-tdb-action="save"]')[0]?.click();
    await settle();

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual(['Edit Amira', 'Edit Karim']);
  });

  it('names the rows of the next page', () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      name: `Person ${index + 1}`,
      city: 'Rabat',
    }));
    const { all, container } = setup({ data: many, dataTables: { order: [], pageLength: 10 } });

    goToPage(container, 1);

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual([
      'Edit Person 11',
      'Edit Person 12',
    ]);
  });

  it('gives every control and cell its own id, across tables', () => {
    const first = setup({ selection: true });
    const second = setup({ selection: true });
    const ids = [
      ...first.all('[id]').map((element) => element.id),
      ...second.all('[id]').map((element) => element.id),
    ].filter((id) => id.startsWith('tdb-'));

    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('names the rows of a server table, also after Cancel', async () => {
    const { all, table } = setup({
      data: undefined,
      server: async () => ({ rows: people, count: 2, countAll: 2 }),
    });
    await settle();

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual(['Edit Amina', 'Edit Karim']);

    table.edit(1);
    table.cancel(1);

    expect(all('[data-tdb-action="edit"]').map(nameOf)).toEqual(['Edit Amina', 'Edit Karim']);
  });
});

describe('naming the rows of a page', () => {
  it('looks for the first visible column once, not once per row', () => {
    const { container, table, all } = setup({
      data: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `P${i}`, city: 'Rabat' })),
      selection: true,
    });
    const column = vi.spyOn(table.getApi(), 'column');

    goToPage(container, 1);

    expect(all('tbody tr').length).toBe(10);
    expect(column.mock.calls.length).toBeLessThan(5);
    expect(all('.tdb-select-row').map((box) => box.getAttribute('aria-labelledby'))).toHaveLength(
      10,
    );
  });
});
