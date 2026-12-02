import type { Column } from '../columns/column';
import { type AnyEditorInstance, createEditor } from '../editors/create';
import type { SelectOption } from '../editors/select';
import { en } from '../texts/en';
import type { Texts } from '../texts/texts';
import { type AnyValidatedEditor, validateValue } from '../validation/validate';

/** A column with an editor, and its cell in the open row. */
export type EditableCell<Row extends object> = {
  /** The column the cell belongs to. */
  readonly column: Column<Row>;
  /** Where the editor goes. */
  readonly cell: HTMLTableCellElement;
};

/** For unique error ids (`aria-describedby` needs one). */
let errorCount = 0;

/** Called with a select's field and its options, once they loaded. */
export type OptionsListener<Row extends object> = (
  prop: keyof Row & string,
  options: readonly SelectOption<unknown>[],
) => void;

/** A live editor and the config it came from. */
type Field = {
  /** The input in the cell. */
  readonly editor: AnyEditorInstance;
  /** Used for validation and `dependsOn`. */
  readonly config: AnyValidatedEditor;
};

/**
 * One open row. Doesn't know about DataTables: `Tadabut` hands it the cells
 * and restores them afterwards.
 */
export class EditSession<Row extends object> {
  /** A copy of the row from before editing. `onSave` gets it as `previous`. */
  public readonly originalData: Row;
  /** Open fields, by row field. */
  private readonly fields: Map<keyof Row & string, Field> = new Map();
  /** Error messages on screen, by row field. */
  private readonly errors: Map<keyof Row & string, HTMLElement> = new Map();
  /** For each field, the selects that depend on it. */
  private readonly dependents: Map<string, (keyof Row & string)[]> = new Map();
  /** Selects whose last options load failed. */
  private readonly loadErrors: Set<keyof Row & string> = new Set();
  /** Set by `Tadabut` while `onSave` runs. */
  public saving = false;
  /** Whether `destroy` ran, so its inputs are gone. */
  public closed = false;
  /** Error messages and the "Loading…" text. */
  private readonly texts: Texts;
  /** Told each time a select's options load, so the table can remember them. */
  private readonly onOptions: OptionsListener<Row> | undefined;

  /**
   * Puts an editor in each cell and starts loading select options. If an
   * editor throws, the cells are left as they were.
   */
  public constructor(
    row: Row,
    cells: readonly EditableCell<Row>[],
    texts: Texts = en,
    onOptions?: OptionsListener<Row>,
  ) {
    this.originalData = { ...row };
    this.texts = texts;
    this.onOptions = onOptions;

    const created: { cell: HTMLTableCellElement; prop: keyof Row & string; field: Field }[] = [];

    try {
      for (const { column, cell } of cells) {
        if (column.editor === undefined) {
          continue;
        }

        const config = column.editor as AnyValidatedEditor;

        if (config.type === 'select' && config.dependsOn !== undefined) {
          const list = this.dependents.get(config.dependsOn) ?? [];
          list.push(column.prop);
          this.dependents.set(config.dependsOn, list);
        }

        const label = column.title.trim() === '' ? undefined : column.title;
        const editor = createEditor(
          config,
          {
            value: this.originalData[column.prop],
            label,
            onChange: () => this.changed(column.prop),
          },
          texts,
        );
        nameField(editor.element, label);

        created.push({ cell, prop: column.prop, field: { editor, config } });
      }
    } catch (error) {
      for (const { field } of created) {
        field.editor.destroy();
      }

      throw error;
    }

    for (const { cell, prop, field } of created) {
      cell.replaceChildren(field.editor.element);
      this.fields.set(prop, field);
    }

    for (const prop of this.fields.keys()) {
      void this.loadField(prop);
    }
  }

  /**
   * The row with the current editor values. It can hold `null` where `Row`
   * doesn't allow it (an empty number input), so validate before trusting it.
   */
  public getRow(): Row {
    const row = { ...this.originalData } as Record<string, unknown>;

    for (const [prop, { editor, config }] of this.fields) {
      if (config.readOnly) {
        continue;
      }

      row[prop] = editor.getValue();

      if (config.type === 'select' && config.labelProp !== undefined) {
        const label = editor.getLabel?.();

        if (label !== undefined) {
          row[config.labelProp] = label;
        }
      }
    }

    return row as Row;
  }

  /** Every rule gets the whole edited row, so fields can be compared. */
  public validate(): Map<keyof Row & string, string> {
    const row = this.getRow();
    const errors = new Map<keyof Row & string, string>();

    for (const [prop, { editor, config }] of this.fields) {
      if (config.readOnly) {
        continue;
      }

      const message = this.loadErrors.has(prop)
        ? this.texts.loadFailed
        : validateValue(config, editor.getValue(), row, this.texts);

      if (message !== undefined) {
        errors.set(prop, message);
      }
    }

    return errors;
  }

  /** Replaces whatever errors are currently shown. */
  public showErrors(errors: Map<keyof Row & string, string>): void {
    this.clearErrors();

    for (const [prop, message] of errors) {
      this.showError(prop, message);
    }
  }

  /** Removes every error message and its ARIA attributes. */
  public clearErrors(): void {
    for (const prop of [...this.errors.keys()]) {
      this.hideError(prop);
    }
  }

  /** Moves the cursor to a field. */
  public focus(prop: keyof Row & string): void {
    this.fields.get(prop)?.editor.focus();
  }

  /** Leaves the cells empty; the caller redraws them. Safe to call twice. */
  public destroy(): void {
    this.closed = true;
    this.clearErrors();

    for (const { editor } of this.fields.values()) {
      editor.destroy();
    }

    this.fields.clear();
    this.dependents.clear();
    this.loadErrors.clear();
  }

  /**
   * Shows one message under a field, linked with `aria-describedby`. With
   * `alert`, screen readers also read it out right away, for an error the user
   * didn't cause, like options that failed to load.
   */
  private showError(prop: keyof Row & string, message: string, alert = false): void {
    const field = this.fields.get(prop);

    if (field === undefined) {
      return;
    }

    this.hideError(prop);

    errorCount += 1;
    const error = document.createElement('div');
    error.id = `tdb-error-${errorCount}`;
    error.className = 'tdb-error';
    error.textContent = message;

    if (alert) {
      error.setAttribute('role', 'alert');
    }

    field.editor.element.after(error);
    field.editor.element.setAttribute('aria-invalid', 'true');
    const ids = describedBy(field.editor.element);
    field.editor.element.setAttribute('aria-describedby', [...ids, error.id].join(' '));

    this.errors.set(prop, error);
  }

  /** Removes one field's message, if there is one. */
  private hideError(prop: keyof Row & string): void {
    const error = this.errors.get(prop);

    if (error === undefined) {
      return;
    }

    error.remove();
    this.errors.delete(prop);

    const element = this.fields.get(prop)?.editor.element;

    if (element === undefined) {
      return;
    }

    element.removeAttribute('aria-invalid');
    const ids = describedBy(element).filter((id) => id !== error.id);

    if (ids.length === 0) {
      element.removeAttribute('aria-describedby');
    } else {
      element.setAttribute('aria-describedby', ids.join(' '));
    }
  }

  /** Country changed: clear region and city, then reload both. */
  private changed(prop: keyof Row & string): void {
    const cleared = new Set<keyof Row & string>([prop]);
    this.clearBelow(prop, cleared);
    cleared.delete(prop);

    for (const field of cleared) {
      void this.loadField(field);
    }
  }

  /**
   * Walks the chain by hand, since `setValue` doesn't fire `onChange`.
   * `cleared` also stops dependency loops.
   */
  private clearBelow(prop: string, cleared: Set<keyof Row & string>): void {
    for (const dependent of this.dependents.get(prop) ?? []) {
      if (cleared.has(dependent) || this.fields.get(dependent)?.config.readOnly) {
        continue;
      }

      cleared.add(dependent);
      this.fields.get(dependent)?.editor.setValue(null);
      this.clearBelow(dependent, cleared);
    }
  }

  /** Loads one select's options and shows or hides the load error. */
  private async loadField(prop: keyof Row & string): Promise<void> {
    const field = this.fields.get(prop);

    if (field?.editor.load === undefined) {
      return;
    }

    const result = await field.editor.load(this.getRow() as Record<string, unknown>);

    if (result === 'cancelled') {
      return;
    }

    if (result === 'failed') {
      this.loadErrors.add(prop);
      this.showError(prop, this.texts.loadFailed, true);
      return;
    }

    if (this.loadErrors.delete(prop)) {
      this.hideError(prop);
    }

    this.onOptions?.(prop, field.editor.getOptions?.() ?? []);

    if (result === 'dropped' && !field.config.readOnly) {
      this.changed(prop);
    }
  }
}

/** The ids in an element's `aria-describedby`, which can hold several, split by spaces. */
function describedBy(element: HTMLElement): string[] {
  return (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id !== '');
}

/**
 * Names an input, a select or a textarea after its column, for screen
 * readers. A name it already has is kept.
 */
function nameField(element: HTMLElement, label: string | undefined): void {
  if (
    label === undefined ||
    !element.matches('input, select, textarea') ||
    element.hasAttribute('aria-label') ||
    element.hasAttribute('aria-labelledby')
  ) {
    return;
  }

  element.setAttribute('aria-label', label);
}
