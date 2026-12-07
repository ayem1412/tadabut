import { describe, expect, it } from 'vitest';

import { type Column, type EditingOptions, Tadabut } from '../../src/index';
import { mountPoint } from '../helpers';

type Row = { id: number; name: string };

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name', editor: { type: 'text' } },
];

function setup(editing?: EditingOptions) {
  const container = mountPoint();
  const table = new Tadabut(container, {
    data: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Name ${i + 1}` })),
    rowId: 'id',
    columns,
    editing,
    onAdd: (row) => ({ ...row, id: 99 }) as Row,
  });

  const nameInput = () => container.querySelector<HTMLInputElement>('tbody input');
  const outside = document.createElement('input');
  document.body.appendChild(outside);

  return { container, table, nameInput, outside };
}

describe("Edit on a second row in 'single' mode", () => {
  it('stays refused and puts the cursor back in the open row', () => {
    const { table, nameInput, outside } = setup();
    table.edit(1);
    outside.focus();

    expect(table.edit(2)).toBe(false);

    expect(table.isEditing(2)).toBe(false);
    expect(document.activeElement).toBe(nameInput());
  });

  it('goes back to the page of the open row', () => {
    const { container, table, nameInput } = setup();
    table.edit(1);
    container.querySelector<HTMLButtonElement>('button[data-dt-idx="next"]')?.click();
    expect(nameInput()).toBeNull();

    expect(table.edit(15)).toBe(false);

    expect(document.activeElement).toBe(nameInput());
    expect(container.querySelector('tbody tr td')?.textContent).toBe('1');
  });

  it('puts the cursor in the new row when that is the open one', () => {
    const { container, table, outside } = setup();
    table.add();
    outside.focus();

    expect(table.edit(1)).toBe(false);

    expect(document.activeElement).toBe(container.querySelector('.tdb-row-new input'));
  });

  it("doesn't move the cursor when the row asked for is the open one", () => {
    const { table, outside } = setup();
    table.edit(1);
    outside.focus();

    expect(table.edit(1)).toBe(false);

    expect(document.activeElement).toBe(outside);
  });

  it("doesn't move the cursor when editing is off", () => {
    const { table, outside } = setup();
    table.edit(1);
    table.setEditable(false);
    outside.focus();

    expect(table.edit(2)).toBe(false);

    expect(document.activeElement).toBe(outside);
  });

  it("opens the second row in 'multiple' mode without moving the cursor away", () => {
    const { table, outside } = setup({ mode: 'multiple' });
    table.edit(1);
    outside.focus();

    expect(table.edit(2)).toBe(true);
    expect(document.activeElement).not.toBe(outside);
  });
});
