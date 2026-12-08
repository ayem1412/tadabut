import { roundHalfAway } from '../round';

/** How a money input and its cells look. */
export type MoneyFormat = {
  /** Digits after the point. */
  readonly decimals: number;
  /** Between groups of thousands. */
  readonly separator: string;
  /** The decimal point that's shown. */
  readonly point: string;
};

/** `12 500.00`. */
export const defaultMoneyFormat: MoneyFormat = {
  decimals: 2,
  separator: ' ',
  point: '.',
};

/**
 * `12500` → `'12 500.00'`, `null` → `''`. A number that has no decimals to
 * show, like `NaN`, `Infinity` or `1e21`, comes out as `String(value)`. A
 * negative that rounds to zero has no minus: `-0.001` gives `'0.00'`.
 */
export function formatMoney(value: number | null, format: MoneyFormat): string {
  if (value === null) {
    return '';
  }

  if (!Number.isFinite(value) || Math.abs(value) >= 1e21) {
    return String(value);
  }

  const fixed = value.toFixed(format.decimals);
  const negative = fixed.startsWith('-');
  const sign = negative && /[1-9]/.test(fixed) ? '-' : '';
  const [whole = '', decimals = ''] = fixed.slice(negative ? 1 : 0).split('.');
  const grouped = sign + groupThousands(whole, format.separator);

  return format.decimals > 0 ? grouped + format.point + decimals : grouped;
}

/**
 * `'12 500,5'` → `12500.5`, rounded to `decimals`. Empty or not a number →
 * `null`. What is left after cleaning is read by `Number`, so `'1e3'` is 1000
 * and `'0x1A'` is 26. Typed text never gets that far: it is cleaned to digits first.
 */
export function parseMoney(text: string, format: MoneyFormat): number | null {
  let cleaned = ungroup(text, format).replaceAll(format.separator, '').replace(/\s/g, '');

  for (const mark of decimalMarks(format)) {
    cleaned = cleaned.replaceAll(mark, '.');
  }

  if (cleaned === '') {
    return null;
  }

  const value = Number(cleaned);

  if (Number.isNaN(value)) {
    return null;
  }

  return roundHalfAway(value, format.decimals);
}

/**
 * Cleans and regroups what's being typed, without filling in the decimals.
 * `'12500,5'` → `'12 500.5'`, `'12 500.'` stays, `'12.345'` → `'12.34'`.
 */
export function formatTyping(text: string, format: MoneyFormat): string {
  const trimmed = text.trim();
  const sign = trimmed.startsWith('-') ? '-' : '';
  const marks = decimalMarks(format);
  const markAt = [...trimmed].findIndex((char) => marks.includes(char));
  const hasMark = markAt !== -1;

  const before = hasMark ? trimmed.slice(0, markAt) : trimmed;
  const after = hasMark ? trimmed.slice(markAt + 1) : '';

  let whole = before.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const decimals = after.replace(/\D/g, '').slice(0, format.decimals);
  const hasPoint = hasMark && format.decimals > 0;

  if (whole === '' && hasPoint) {
    whole = '0';
  }

  const grouped = sign + groupThousands(whole, format.separator);

  return hasPoint ? grouped + format.point + decimals : grouped;
}

/**
 * Pasted text with group marks, like `'1,234.56'`, with those marks turned into
 * spaces: `'1 234.56'`. With two different marks, the last one is the point.
 * The same mark more than once, or any mark with no decimals, is only group
 * marks. A single mark stays the point.
 */
export function ungroup(text: string, format: MoneyFormat): string {
  const marks = decimalMarks(format);
  const chars = [...text];
  const found = chars.filter((char) => marks.includes(char));
  const point = found.at(-1);

  if (point === undefined || (format.decimals > 0 && found.length === 1)) {
    return text;
  }

  const keepAt = format.decimals > 0 && new Set(found).size > 1 ? chars.lastIndexOf(point) : -1;

  return chars
    .map((char, index) => (marks.includes(char) && index !== keepAt ? ' ' : char))
    .join('');
}

/**
 * Counts the characters before `end` that survive `formatTyping`: the digits,
 * the first decimal mark, a minus at the start, and no more decimals than
 * `decimals`. Formatting adds and removes characters, which would move the
 * cursor. Counting only what stays, before and after, puts it back in the
 * same place. A point with no digit before it counts one more, for the `0`
 * that `formatTyping` adds in front.
 */
export function countKept(text: string, end: number, format: MoneyFormat): number {
  const marks = decimalMarks(format);
  const chars = [...text];
  const signAt = chars.findIndex((char) => !/\s/.test(char));
  const markAt = chars.findIndex((char) => marks.includes(char));
  const addsZero = markAt !== -1 && !chars.slice(0, markAt).some((char) => /\d/.test(char));
  let kept = 0;
  let decimals = 0;

  for (const [index, char] of chars.slice(0, end).entries()) {
    if (/\d/.test(char)) {
      const isDecimal = markAt !== -1 && index > markAt;
      decimals += isDecimal ? 1 : 0;
      kept += isDecimal && decimals > format.decimals ? 0 : 1;
    } else if (char === '-' && index === signAt) {
      kept += 1;
    } else if (index === markAt && format.decimals > 0) {
      kept += addsZero ? 2 : 1;
    }
  }

  return kept;
}

/** The position right after the `kept`-th kept character. See `countKept`. */
export function caretAt(formatted: string, kept: number, format: MoneyFormat): number {
  if (kept <= 0) {
    return 0;
  }

  let seen = 0;

  for (const [index, char] of [...formatted].entries()) {
    if (isKept(char, format)) {
      seen += 1;
    }

    if (seen === kept) {
      return index + 1;
    }
  }

  return formatted.length;
}

/** A digit, a decimal mark or the minus. */
function isKept(char: string, format: MoneyFormat): boolean {
  return /\d/.test(char) || char === '-' || decimalMarks(format).includes(char);
}

/**
 * The keys accepted as a decimal point: the shown one, `.` and `,`, except
 * the separator. With `separator: '.'`, only `,` is a point.
 */
function decimalMarks(format: MoneyFormat): string[] {
  return [...new Set([format.point, '.', ','])].filter((mark) => mark !== format.separator);
}

/** `'12500'` → `'12 500'`. */
function groupThousands(digits: string, separator: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
