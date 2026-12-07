import { describe, expect, it, vi } from 'vitest';

import { EditSession } from '../../src/editing/session';
import type { Column, EditorInstance } from '../../src/index';
import type { AnyValidatedEditor } from '../../src/validation/validate';

type Row = { id: number; name: string; note: string; createdAt: string };

const row: Row = { id: 1, name: 'Amina', note: 'old', createdAt: '2024-01-05' };

function setup() {
  const destroy = vi.fn();
  const noteEditor: EditorInstance<string> = {
    element: document.createElement('span'),
    getValue: () => 'new',
    setValue: vi.fn(),
    focus: vi.fn(),
    destroy,
  };

  const columns: Column<Row>[] = [
    { title: 'ID', prop: 'id' },
    { title: 'Name', prop: 'name', editor: { type: 'text' } },
    {
      title: 'Note',
      prop: 'note',
      editor: { type: 'custom', create: () => noteEditor },
    },
  ];

  const cells = columns.map((column) => {
    const cell = document.createElement('td');
    cell.textContent = 'text';
    return { column, cell };
  });

  const session = new EditSession(row, cells);
  const [idCell, nameCell, noteCell] = cells.map(({ cell }) => cell);

  return { session, idCell, nameCell, noteCell, destroy };
}

describe('EditSession', () => {
  it('puts an editor in each editable cell and skips the others', () => {
    const { idCell, nameCell, noteCell } = setup();

    expect(idCell?.textContent).toBe('text');
    expect(nameCell?.querySelector('input')?.value).toBe('Amina');
    expect(noteCell?.querySelector('span')).not.toBeNull();
  });

  it('returns the edited row, and keeps fields that are not edited', () => {
    const { session, nameCell } = setup();
    const input = nameCell?.querySelector('input');
    if (input) input.value = 'Salma';

    expect(session.getRow()).toEqual({
      id: 1,
      name: 'Salma',
      note: 'new',
      createdAt: '2024-01-05',
    });
  });

  it('never changes the original data', () => {
    const { session, nameCell } = setup();
    const input = nameCell?.querySelector('input');
    if (input) input.value = 'Salma';

    session.getRow();

    expect(session.originalData).toEqual(row);
    expect(session.originalData).not.toBe(row);
  });

  it('destroys every editor once, even when called twice', () => {
    const { session, nameCell, destroy } = setup();

    session.destroy();
    session.destroy();

    expect(destroy).toHaveBeenCalledOnce();
    expect(nameCell?.childElementCount).toBe(0);
  });
});

describe('EditSession labelProp', () => {
  type Place = { id: number; cityId: number | null; cityName: string | null };

  const cities = [
    { value: 1, label: 'Rabat' },
    { value: 2, label: 'Fès' },
  ];

  function setupPlace(column: Column<Place>) {
    const columns: Column<Place>[] = [column];
    const cells = columns.map((column) => ({ column, cell: document.createElement('td') }));
    const session = new EditSession<Place>({ id: 1, cityId: 1, cityName: 'Rabat' }, cells);
    const select = cells[0]?.cell.querySelector('select') as HTMLSelectElement;

    return { session, select };
  }

  it('saves the picked label in the row', () => {
    const { session, select } = setupPlace({
      title: 'City',
      prop: 'cityId',
      editor: { type: 'select', options: cities, labelProp: 'cityName' },
    });

    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));

    expect(session.getRow()).toEqual({ id: 1, cityId: 2, cityName: 'Fès' });
  });

  it('saves null when nothing is picked', () => {
    const { session, select } = setupPlace({
      title: 'City',
      prop: 'cityId',
      editor: { type: 'select', options: cities, labelProp: 'cityName' },
    });

    select.selectedIndex = -1;
    select.dispatchEvent(new Event('change'));

    expect(session.getRow()).toEqual({ id: 1, cityId: null, cityName: null });
  });

  it('keeps the old label while the options load', () => {
    const { session } = setupPlace({
      title: 'City',
      prop: 'cityId',
      editor: { type: 'select', options: () => new Promise(() => {}), labelProp: 'cityName' },
    });

    expect(session.getRow()).toEqual({ id: 1, cityId: 1, cityName: 'Rabat' });
  });

  it('leaves the row alone without labelProp', () => {
    const { session, select } = setupPlace({
      title: 'City',
      prop: 'cityId',
      editor: { type: 'select', options: cities },
    });

    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));

    expect(session.getRow()).toEqual({ id: 1, cityId: 2, cityName: 'Rabat' });
  });
});

describe('EditSession field names', () => {
  type Person = { id: number; name: string; age: number | null; note: string };

  const person: Person = { id: 1, name: 'Amina', age: 30, note: '' };

  function open(columns: Column<Person>[]) {
    const cells = columns.map((column) => ({ column, cell: document.createElement('td') }));
    new EditSession(person, cells);

    return cells.map(({ cell }) => cell.firstElementChild);
  }

  it('names each built-in field after its column', () => {
    const [name, age] = open([
      { title: 'Name', prop: 'name', editor: { type: 'text' } },
      { title: 'Age', prop: 'age', editor: { type: 'number' } },
    ]);

    expect(name?.getAttribute('aria-label')).toBe('Name');
    expect(age?.getAttribute('aria-label')).toBe('Age');
  });

  it('puts the title in as text, not HTML', () => {
    const [name] = open([{ title: '<b>Name</b>', prop: 'name', editor: { type: 'text' } }]);

    expect(name?.getAttribute('aria-label')).toBe('<b>Name</b>');
  });

  it('gives a custom editor the title, and names its element when it is an input', () => {
    const create = vi.fn(() => {
      const element = document.createElement('input');
      return {
        element,
        getValue: () => '',
        setValue: () => {},
        focus: () => {},
        destroy: () => {},
      };
    });
    const [note] = open([{ title: 'Note', prop: 'note', editor: { type: 'custom', create } }]);

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ label: 'Note' }));
    expect(note?.getAttribute('aria-label')).toBe('Note');
  });

  it('leaves a wrapper element unnamed', () => {
    const [note] = open([
      {
        title: 'Note',
        prop: 'note',
        editor: {
          type: 'custom',
          create: () => ({
            element: document.createElement('div'),
            getValue: () => '',
            setValue: () => {},
            focus: () => {},
            destroy: () => {},
          }),
        },
      },
    ]);

    expect(note?.hasAttribute('aria-label')).toBe(false);
  });

  it.each(['aria-label', 'aria-labelledby'])('keeps the %s a custom editor set', (attribute) => {
    const [note] = open([
      {
        title: 'Note',
        prop: 'note',
        editor: {
          type: 'custom',
          create: () => {
            const element = document.createElement('input');
            element.setAttribute(attribute, 'own');
            return {
              element,
              getValue: () => '',
              setValue: () => {},
              focus: () => {},
              destroy: () => {},
            };
          },
        },
      },
    ]);

    expect(note?.getAttribute(attribute)).toBe('own');
    expect(note?.hasAttribute('aria-label')).toBe(attribute === 'aria-label');
  });

  it('sets no name when the title is empty', () => {
    const create = vi.fn(() => ({
      element: document.createElement('input'),
      getValue: () => '',
      setValue: () => {},
      focus: () => {},
      destroy: () => {},
    }));
    const [name, note] = open([
      { title: ' ', prop: 'name', editor: { type: 'text' } },
      { title: '', prop: 'note', editor: { type: 'custom', create } },
    ]);

    expect(name?.hasAttribute('aria-label')).toBe(false);
    expect(note?.hasAttribute('aria-label')).toBe(false);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ label: undefined }));
  });
});

describe('EditSession error links', () => {
  type Person = { id: number; name: string; note: string };

  function setup() {
    const input = document.createElement('input');
    input.setAttribute('aria-describedby', 'my-help  my-hint');
    const columns: Column<Person>[] = [
      { title: 'Name', prop: 'name', editor: { type: 'text' } },
      {
        title: 'Note',
        prop: 'note',
        editor: {
          type: 'custom',
          create: () => ({
            element: input,
            getValue: () => '',
            setValue: () => {},
            focus: () => {},
            destroy: () => {},
          }),
        },
      },
    ];
    const cells = columns.map((column) => ({ column, cell: document.createElement('td') }));
    const session = new EditSession({ id: 1, name: 'Amina', note: '' }, cells);
    const name = cells[0]?.cell.querySelector('input') as HTMLInputElement;

    return { session, input, name };
  }

  it('adds the error to the ids a custom editor set', () => {
    const { session, input } = setup();

    session.showErrors(new Map([['note', 'Too short']]));

    const error = input.nextElementSibling as HTMLElement;
    expect(input.getAttribute('aria-describedby')).toBe(`my-help my-hint ${error.id}`);
  });

  it('gives back only the custom ids once the error is gone', () => {
    const { session, input } = setup();

    session.showErrors(new Map([['note', 'Too short']]));
    session.showErrors(new Map([['name', 'Required']]));

    expect(input.getAttribute('aria-describedby')).toBe('my-help my-hint');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('keeps one error id when the error changes', () => {
    const { session, input } = setup();

    session.showErrors(new Map([['note', 'Too short']]));
    session.showErrors(new Map([['note', 'Too long']]));

    const error = input.nextElementSibling as HTMLElement;
    expect(input.getAttribute('aria-describedby')).toBe(`my-help my-hint ${error.id}`);
  });

  it('removes the attribute when it only held the error', () => {
    const { session, name } = setup();

    session.showErrors(new Map([['name', 'Required']]));
    session.clearErrors();

    expect(name.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('aria-required', () => {
  function fieldOf(editor: AnyValidatedEditor): HTMLElement {
    const cell = document.createElement('td');
    new EditSession<{ name: string }>({ name: 'Amina' }, [
      { column: { title: 'Name', prop: 'name', editor } as Column<{ name: string }>, cell },
    ]);
    return cell.firstElementChild as HTMLElement;
  }

  it('is set on a required field', () => {
    expect(fieldOf({ type: 'text', required: true }).getAttribute('aria-required')).toBe('true');
  });

  it('is set on a required select', () => {
    const select = fieldOf({
      type: 'select',
      required: true,
      options: [{ value: 'a', label: 'A' }],
    });

    expect(select.getAttribute('aria-required')).toBe('true');
  });

  it('is not set when the field is optional, read-only or a checkbox', () => {
    expect(fieldOf({ type: 'text' }).hasAttribute('aria-required')).toBe(false);
    expect(
      fieldOf({ type: 'text', required: true, readOnly: true }).hasAttribute('aria-required'),
    ).toBe(false);
    expect(fieldOf({ type: 'checkbox', required: true }).hasAttribute('aria-required')).toBe(false);
  });

  it('does not use the native required attribute', () => {
    expect(fieldOf({ type: 'text', required: true }).hasAttribute('required')).toBe(false);
  });
});
