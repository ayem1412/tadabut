import { describe, expect, it, vi } from 'vitest';

import { createEditor } from '../../src/editors/create';

describe('createEditor', () => {
  it('creates a text editor', () => {
    const editor = createEditor({ type: 'text' }, { value: 'Amina', onChange: vi.fn() });

    expect((editor.element as HTMLInputElement).type).toBe('text');
    expect(editor.getValue()).toBe('Amina');
  });

  it('creates a number editor', () => {
    const editor = createEditor({ type: 'number' }, { value: 42, onChange: vi.fn() });

    expect((editor.element as HTMLInputElement).type).toBe('number');
    expect(editor.getValue()).toBe(42);
  });

  it('creates a date editor', () => {
    const editor = createEditor({ type: 'date' }, { value: '2024-01-05', onChange: vi.fn() });

    expect((editor.element as HTMLInputElement).type).toBe('date');
    expect(editor.getValue()).toBe('2024-01-05');
  });

  it('creates a checkbox editor', () => {
    const editor = createEditor({ type: 'checkbox' }, { value: true, onChange: vi.fn() });

    expect((editor.element as HTMLInputElement).type).toBe('checkbox');
    expect(editor.getValue()).toBe(true);
  });

  it('creates a money editor', () => {
    const editor = createEditor({ type: 'money' }, { value: 1234.5, onChange: vi.fn() });
    const input = editor.element as HTMLInputElement;

    expect(input.type).toBe('text');
    expect(input.inputMode).toBe('decimal');
    expect(input.classList.contains('tdb-input-money')).toBe(true);
    expect(editor.getValue()).toBe(1234.5);
  });

  it('creates a time editor', () => {
    const editor = createEditor({ type: 'time' }, { value: '13:30', onChange: vi.fn() });

    expect((editor.element as HTMLInputElement).type).toBe('time');
    expect(editor.getValue()).toBe('13:30');
  });

  it('creates a datetime editor', () => {
    const editor = createEditor(
      { type: 'datetime' },
      { value: '2024-01-05T13:30', onChange: vi.fn() },
    );

    expect((editor.element as HTMLInputElement).type).toBe('datetime-local');
    expect(editor.getValue()).toBe('2024-01-05T13:30');
  });

  it('creates a select editor', () => {
    const editor = createEditor(
      {
        type: 'select',
        options: [
          { value: 1, label: 'Morocco' },
          { value: 2, label: 'France' },
        ],
      },
      { value: 2, onChange: vi.fn() },
    );

    expect(editor.element.tagName).toBe('SELECT');
    expect(editor.getValue()).toBe(2);
  });
});
