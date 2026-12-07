import { afterEach, describe, expect, it, vi } from 'vitest';

import { createMoneyEditor, type MoneyEditor } from '../../src/editors/money';
import { Tadabut } from '../../src/index';
import { mountPoint, settle } from '../helpers';

function setup(config: Omit<MoneyEditor, 'type'> = {}, value: number | null = 12500) {
  const onChange = vi.fn();
  const { className, ...options } = config;
  const editor = createMoneyEditor({ type: 'money', ...options }, { value, onChange, className });
  const input = editor.element as HTMLInputElement;
  document.body.appendChild(input);

  /** Replaces the text and puts the cursor at `caret`, like typing would. */
  const type = (text: string, caret = text.length) => {
    input.value = text;
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return { editor, input, onChange, type };
}

/** Puts `text` in the input as a paste (or a drop) would, the cursor at the end. */
function paste(input: HTMLInputElement, text: string, inputType = 'insertFromPaste') {
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
}

describe('money editor', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('is a text input with the number keyboard', () => {
    const { input } = setup();

    expect(input.type).toBe('text');
    expect(input.inputMode).toBe('decimal');
    expect([...input.classList]).toEqual(['tdb-input', 'tdb-input-money']);
  });

  it('starts fully formatted, and empty for null', () => {
    expect(setup().input.value).toBe('12 500.00');
    expect(setup({}, null).input.value).toBe('');
  });

  it('regroups while typing and reports the number', () => {
    const { input, onChange, type } = setup({}, null);

    type('12500');

    expect(input.value).toBe('12 500');
    expect(onChange).toHaveBeenLastCalledWith(12500);
  });

  it('keeps the cursor after the digit that was typed', () => {
    const { input, type } = setup({}, null);
    type('12500');

    type('129 500', 3);

    expect(input.value).toBe('129 500');
    expect(input.selectionStart).toBe(3);

    type('1429 500', 2);

    expect(input.value).toBe('1 429 500');
    expect(input.selectionStart).toBe(3);
  });

  it('keeps the cursor in place when a typed minus or point is dropped', () => {
    const { input, type } = setup({}, null);
    type('12');

    type('1-2', 2);

    expect(input.value).toBe('12');
    expect(input.selectionStart).toBe(1);

    type('1.5');
    type('1..5', 3);

    expect(input.value).toBe('1.5');
    expect(input.selectionStart).toBe(2);
  });

  it('puts the cursor after the point when the number starts with a point', () => {
    const { input, onChange, type } = setup({}, null);

    type('.');

    expect(input.value).toBe('0.');
    expect(input.selectionStart).toBe(2);

    type('0.5');

    expect(input.value).toBe('0.5');
    expect(onChange).toHaveBeenLastCalledWith(0.5);
  });

  it('reads ".5" typed in an empty field as 0.5', () => {
    const { input, onChange, type } = setup({}, null);

    type('.');
    const caret = input.selectionStart ?? 0;
    type(`${input.value.slice(0, caret)}5${input.value.slice(caret)}`, caret + 1);

    expect(input.value).toBe('0.5');
    expect(onChange).toHaveBeenLastCalledWith(0.5);
  });

  it('keeps the minus when a negative number starts with a point', () => {
    const { input, onChange, type } = setup({}, null);

    type('-');
    type('-.');

    expect(input.value).toBe('-0.');
    expect(input.selectionStart).toBe(3);

    type('-0.5', 3 + 1);

    expect(input.value).toBe('-0.5');
    expect(onChange).toHaveBeenLastCalledWith(-0.5);
  });

  it('accepts a comma as the first point', () => {
    const { input, onChange, type } = setup({}, null);

    type(',');
    const caret = input.selectionStart ?? 0;
    type(`${input.value.slice(0, caret)}5${input.value.slice(caret)}`, caret + 1);

    expect(input.value).toBe('0.5');
    expect(onChange).toHaveBeenLastCalledWith(0.5);
  });

  it('leaves the cursor alone when nothing needs regrouping', () => {
    const { input, type } = setup({}, null);

    type('125', 1);

    expect(input.selectionStart).toBe(1);
  });

  it('fills in the decimals on blur, and rounds', () => {
    const { input, editor, type } = setup({}, null);

    type('12,5');
    input.dispatchEvent(new Event('blur'));
    expect(input.value).toBe('12.50');

    input.value = '12.345';
    input.dispatchEvent(new Event('blur'));
    expect(input.value).toBe('12.35');
    expect(editor.getValue()).toBe(12.35);
  });

  it('empties the field on blur when it holds no number', () => {
    const { input, editor, type } = setup();

    type('-');
    input.dispatchEvent(new Event('blur'));

    expect(input.value).toBe('');
    expect(editor.getValue()).toBeNull();
  });

  it('follows decimals, separator and point', () => {
    const { input, type } = setup({ separator: '.', point: ',', decimals: 1 }, 12500.25);

    expect(input.value).toBe('12.500,3');

    type('1234,56');
    expect(input.value).toBe('1.234,5');
  });

  it('reads group marks in pasted text', () => {
    const { input, onChange } = setup({}, null);

    paste(input, '1,234.56');
    expect(input.value).toBe('1 234.56');
    expect(onChange).toHaveBeenLastCalledWith(1234.56);

    paste(input, '1.234,56');
    expect(input.value).toBe('1 234.56');

    paste(input, '1,234,567');
    expect(input.value).toBe('1 234 567');
    expect(onChange).toHaveBeenLastCalledWith(1234567);
  });

  it('reads group marks in dropped text', () => {
    const { input, onChange } = setup({}, null);

    paste(input, '1,234.56', 'insertFromDrop');

    expect(onChange).toHaveBeenLastCalledWith(1234.56);
  });

  it('keeps a single pasted mark as the point', () => {
    const { input, onChange } = setup({}, null);

    paste(input, '1,234');

    expect(input.value).toBe('1.23');
    expect(onChange).toHaveBeenLastCalledWith(1.23);
  });

  it('reads every pasted mark as a group mark with no decimals', () => {
    const { input, onChange } = setup({ decimals: 0 }, null);

    paste(input, '1,000');

    expect(input.value).toBe('1 000');
    expect(onChange).toHaveBeenLastCalledWith(1000);
  });

  it('keeps the cursor after the pasted text', () => {
    const { input } = setup({}, null);

    input.value = '1,234.5';
    input.setSelectionRange(5, 5);
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));

    expect(input.value).toBe('1 234.5');
    expect(input.selectionStart).toBe(5);
  });

  it('drops a second mark that is typed, rather than reading the first as a group mark', () => {
    const { input, onChange, type } = setup({}, null);

    type('12.34');
    type('12.34,');

    expect(input.value).toBe('12.34');
    expect(onChange).toHaveBeenLastCalledWith(12.34);
  });

  it('shows a value set from code', () => {
    const { input, editor, onChange } = setup();

    editor.setValue(99);

    expect(input.value).toBe('99.00');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('only listens to its own input', () => {
    const { input, onChange } = setup();
    const other = document.createElement('input');
    document.body.appendChild(other);

    other.value = '5';
    other.dispatchEvent(new Event('input', { bubbles: true }));

    expect(input.value).toBe('12 500.00');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes itself on destroy', () => {
    const { editor, input } = setup();

    editor.destroy();

    expect(document.body.contains(input)).toBe(false);
  });
});

describe('money editor with a value that is not a number', () => {
  type Row = { id: number; amount: number | null };

  /** A table with one row, which plain JavaScript or a server filled with `amount`. */
  function table(amount: unknown) {
    const container = mountPoint();
    const onSave = vi.fn((row: Row) => row);
    const data = [{ id: 1, amount } as Row];
    const table = new Tadabut(container, {
      data,
      rowId: 'id',
      columns: [{ title: 'Amount', prop: 'amount', editor: { type: 'money' } }],
      onSave,
    });

    const input = () => container.querySelector<HTMLInputElement>('.tdb-input-money');

    return { container, table, onSave, input };
  }

  it('opens empty when the row has no value, and saves null', async () => {
    const { table: t, onSave, input } = table(undefined);

    expect(t.edit(1)).toBe(true);
    expect(input()?.value).toBe('');

    await t.save(1);
    await settle();

    expect(onSave).toHaveBeenCalledWith({ id: 1, amount: null }, expect.anything());
  });

  it('reads a number written as text with group marks', async () => {
    const { table: t, input } = table('1,234.56');

    expect(t.edit(1)).toBe(true);
    expect(input()?.value).toBe('1 234.56');
  });

  it('reads a number written as text', async () => {
    const { table: t, onSave, input } = table('12500.5');

    expect(t.edit(1)).toBe(true);
    expect(input()?.value).toBe('12 500.50');

    await t.save(1);
    await settle();

    expect(onSave).toHaveBeenCalledWith({ id: 1, amount: 12500.5 }, expect.anything());
  });

  it.each<[string, unknown]>([
    ['text that is not a number', 'abc'],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['an object', { value: 5 }],
  ])('opens empty for %s', (_name: string, amount: unknown) => {
    const { table: t, input } = table(amount);

    expect(t.edit(1)).toBe(true);
    expect(input()?.value).toBe('');
  });
});
