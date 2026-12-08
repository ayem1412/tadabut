import type { SelectorModifier } from 'datatables.net';

import type { Column } from '../columns/column';
import type { NumberTotal, TotalFunction } from '../columns/total';
import type { AnyEditor } from '../editors/editor';
import { moneyFormat } from '../editors/money';
import { formatMoney } from '../editors/money-format';
import { report } from '../report';
import { roundHalfAway } from '../round';
import type { RowScope } from './scope';

/**
 * What the footer shows for a total: text and counts as they are, numbers
 * formatted like the cells, or what `render` returns, element or text. A
 * `render` that throws is reported, and its cell stays empty, so the other
 * totals and later draws keep working.
 */
export function formatTotal<Row extends object>(
  column: Column<Row>,
  value: number | string,
): string | Node {
  const { total, render, editor } = column as LooseColumn<Row>;

  if (typeof value === 'string' || total === 'count') {
    return String(value);
  }

  if (editor?.type === 'money' && render === undefined) {
    return formatMoney(value, moneyFormat(editor));
  }

  if (render === undefined) {
    return String(value);
  }

  try {
    return render(value, {} as Row);
  } catch (error) {
    report(error);

    return '';
  }
}

/**
 * An empty footer, one cell per column. It must be in the table before
 * DataTables starts, or DataTables won't manage it.
 */
export function footerFor(cellCount: number): HTMLTableSectionElement {
  const tfoot = document.createElement('tfoot');
  tfoot.classList.add('tdb-totals');

  const tr = document.createElement('tr');

  for (let index = 0; index < cellCount; index++) {
    tr.append(document.createElement('th'));
  }

  tfoot.append(tr);

  return tfoot;
}

/** The DataTables filter for each `RowScope`. */
export function rowsFor(scope: RowScope): SelectorModifier {
  switch (scope) {
    case 'searched':
      return { search: 'applied' };

    case 'all':
      return { search: 'none' };

    case 'page':
      return { page: 'current' };
  }
}

/** `Column<Row>` is a union per field, which makes `render` uncallable here. */
type LooseColumn<Row extends object> = {
  /** The field the column shows. */
  readonly prop: string;
  /** The column's total, with its value type erased. */
  readonly total?: NumberTotal | 'count' | TotalFunction<Row>;
  /** The column's `render`, with its value type erased. */
  readonly render?: (value: unknown, row: Row) => string | Node;
  /** The column's editor config. */
  readonly editor?: AnyEditor;
};

/**
 * The total of a column, before it's written: a number for built-in totals,
 * rounded like the footer, or your function's text. `undefined` when there's
 * nothing to show.
 */
export function totalValue<Row extends object>(
  column: Column<Row>,
  rows: readonly Row[],
): number | string | undefined {
  const { prop, total, editor } = column as LooseColumn<Row>;

  if (total === undefined) {
    return undefined;
  }

  if (typeof total === 'function') {
    return total(rows);
  }

  if (total === 'count') {
    return rows.length;
  }

  const values = rows
    .map((row) => (row as Record<string, unknown>)[prop])
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));

  const result = compute(total, values);

  if (result === undefined) {
    return undefined;
  }

  return roundHalfAway(result, editor?.type === 'money' ? moneyFormat(editor).decimals : 2);
}

/** What goes under a column, counted from these rows. */
export function totalText<Row extends object>(
  column: Column<Row>,
  rows: readonly Row[],
): string | Node {
  const value = totalValue(column, rows);

  if (value === undefined) {
    return '';
  }

  return formatTotal(column, value);
}

/**
 * `undefined` when there's nothing to average, or no smallest or biggest.
 * The smallest and biggest are found one value at a time: `Math.min(...values)`
 * passes every value as an argument, which fails on a big table.
 */
function compute(total: NumberTotal, values: readonly number[]): number | undefined {
  const sum = values.reduce((a, b) => a + b, 0);

  if (total === 'sum') {
    return sum;
  }

  if (values.length === 0) {
    return undefined;
  }

  switch (total) {
    case 'avg':
      return sum / values.length;

    case 'min':
      return values.reduce((a, b) => Math.min(b, a));

    case 'max':
      return values.reduce((a, b) => Math.max(b, a));
  }
}
