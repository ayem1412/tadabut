import { defaultDateFormat, parseDate } from '../editors/date-format';
import { parseDateTime } from '../editors/datetime-format';
import { moneyFormat } from '../editors/money';
import { parseTime } from '../editors/time-format';
import type { TadabutOptions } from './options';

/**
 * Throws on options that can't work together, before anything is built.
 *
 * @throws If both `data` and `server` are given.
 * @throws If a column has an `editor` and there's no `rowId`.
 * @throws If `onDelete` is set and there's no `rowId`.
 * @throws If `selection` is on and there's no `rowId`.
 * @throws If `currentRow` is on and there's no `rowId`.
 * @throws If `detail` is set and there's no `rowId`.
 * @throws If `autoAdd` is on and no column has an `editor`.
 * @throws If `totalRows` is `'selected'` without `selection`.
 * @throws If a hidden column (`visible: false`) has an `editor`.
 * @throws If a select's `labelProp` is its own column.
 * @throws If a money editor's `separator` and `point` are the same.
 * @throws If a money editor's `decimals` isn't a whole number from 0 to 20.
 * @throws If a date editor's `min` or `max` isn't a real date in its `format`.
 * @throws If a time editor's `min` or `max` isn't a real time.
 * @throws If a datetime editor's `min` or `max` isn't a real date and time in its `format`.
 * @throws If `data` has the same `rowId` value twice.
 */
export function checkOptions<Row extends object>(options: TadabutOptions<Row>): void {
  if (options.data !== undefined && options.server !== undefined) {
    throw new Error('Tadabut: use data or server, not both.');
  }

  if (options.rowId !== undefined) {
    checkUniqueIds(options.data ?? [], options.rowId, 'data');
  }

  if (options.rowId === undefined) {
    if (options.columns.some((column) => column.editor !== undefined)) {
      throw new Error('Tadabut: rowId is required when a column has an editor.');
    }

    if (options.onDelete !== undefined) {
      throw new Error('Tadabut: rowId is required with onDelete.');
    }

    if (options.selection) {
      throw new Error('Tadabut: rowId is required with selection.');
    }

    if (options.currentRow) {
      throw new Error('Tadabut: rowId is required with currentRow.');
    }

    if (options.detail !== undefined) {
      throw new Error('Tadabut: rowId is required with detail.');
    }
  }

  if (options.autoAdd && !options.columns.some((column) => column.editor !== undefined)) {
    throw new Error('Tadabut: autoAdd needs a column with an editor.');
  }

  if (options.totalRows === 'selected' && !options.selection) {
    throw new Error("Tadabut: totalRows: 'selected' needs selection.");
  }

  const hiddenEditable = options.columns.find(
    (column) => column.editor !== undefined && column.visible === false,
  );

  if (hiddenEditable !== undefined) {
    throw new Error(
      `Tadabut: the "${hiddenEditable.prop}" column can't have both an editor and visible: false.`,
    );
  }

  const selfLabeled = options.columns.find(
    (column) => column.editor?.type === 'select' && column.editor.labelProp === column.prop,
  );

  if (selfLabeled !== undefined) {
    throw new Error(
      `Tadabut: the "${selfLabeled.prop}" column's labelProp can't be "${selfLabeled.prop}" itself.`,
    );
  }

  for (const column of options.columns) {
    if (column.editor?.type !== 'money') {
      continue;
    }

    const { separator, point, decimals } = moneyFormat(column.editor);

    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 20) {
      throw new Error(
        `Tadabut: the "${column.prop}" column's money decimals must be a whole number from 0 to 20, not ${decimals}.`,
      );
    }

    if (separator === point) {
      throw new Error(
        `Tadabut: the "${column.prop}" column's money separator and point can't both be "${point}".`,
      );
    }
  }

  for (const column of options.columns) {
    if (column.editor?.type !== 'date') {
      continue;
    }

    const format = column.editor.format ?? defaultDateFormat;

    for (const limit of [column.editor.min, column.editor.max]) {
      if (limit !== undefined && parseDate(limit, format) === null) {
        throw new Error(
          `Tadabut: the "${column.prop}" column's date "${limit}" isn't a real date written as ${format}.`,
        );
      }
    }
  }

  for (const column of options.columns) {
    if (column.editor?.type !== 'time') {
      continue;
    }

    for (const limit of [column.editor.min, column.editor.max]) {
      if (limit !== undefined && parseTime(limit) === null) {
        throw new Error(
          `Tadabut: the "${column.prop}" column's time "${limit}" isn't a real time.`,
        );
      }
    }
  }

  for (const column of options.columns) {
    if (column.editor?.type !== 'datetime') {
      continue;
    }

    const format = column.editor.format ?? defaultDateFormat;

    for (const limit of [column.editor.min, column.editor.max]) {
      if (limit !== undefined && parseDateTime(limit, format) === null) {
        throw new Error(
          `Tadabut: the "${column.prop}" column's date and time "${limit}" isn't real, or isn't written as ${format} hh:mm.`,
        );
      }
    }
  }
}

/**
 * Throws if two rows have the same `rowId` value. DataTables finds a row by
 * the first one that matches, so the second would never be reachable.
 *
 * @param where What to call the rows in the message: `'data'` or `'setData'`.
 * @throws If a value of `rowId` is there more than once.
 */
export function checkUniqueIds<Row extends object>(
  rows: readonly Row[],
  rowId: keyof Row & string,
  where: 'data' | 'setData',
): void {
  const seen = new Set<unknown>();

  for (const row of rows) {
    const id = row[rowId];

    if (typeof id !== 'string' && typeof id !== 'number') {
      continue;
    }

    if (seen.has(id)) {
      const subject = where === 'data' ? 'data has' : 'setData got';

      throw new Error(
        `Tadabut: ${subject} the id ${id} more than once. With rowId, every id must be unique.`,
      );
    }

    seen.add(id);
  }
}
