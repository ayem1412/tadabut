import { defaultDateFormat, formatDate, hasLongYear, parseDate } from '../editors/date-format';
import { formatDateTime, parseDateTime } from '../editors/datetime-format';
import type { AnyEditor } from '../editors/editor';
import { moneyFormat } from '../editors/money';
import { formatMoney } from '../editors/money-format';
import { formatTime, parseTime } from '../editors/time-format';
import { report } from '../report';
import { en } from '../texts/en';
import type { Texts } from '../texts/texts';
import type { ValidationOptions } from './rules';

/** An editor config with its rules, type erased. */
export type AnyValidatedEditor = AnyEditor & ValidationOptions<unknown, unknown>;

/** Returns the first error message, or `undefined`. */
export function validateValue(
  config: AnyValidatedEditor,
  value: unknown,
  row: unknown,
  texts: Texts = en,
): string | undefined {
  if (value === null || value === undefined || value === '') {
    return config.required && config.type !== 'checkbox' ? texts.required : undefined;
  }

  return builtInError(config, value, texts) ?? customError(config, value, row, texts);
}

/**
 * Your own `validate`. An error it throws is reported like an uncaught one,
 * and the field is invalid with a general message, so Save still answers.
 */
function customError(
  config: AnyValidatedEditor,
  value: NonNullable<unknown>,
  row: unknown,
  texts: Texts,
): string | undefined {
  try {
    return config.validate?.(value, row);
  } catch (error) {
    report(error);

    return texts.validateFailed;
  }
}

/** The rules each built-in editor brings. */
function builtInError(config: AnyEditor, value: unknown, texts: Texts): string | undefined {
  switch (config.type) {
    case 'text':
      return typeof value === 'string' ? textError(config, value, texts) : undefined;

    case 'number':
    case 'money':
      return typeof value === 'number' ? rangeError(config, value, texts) : undefined;

    case 'date':
      return typeof value === 'string' ? dateError(config, value, texts) : undefined;

    case 'time':
      return typeof value === 'string' ? timeError(config, value, texts) : undefined;

    case 'datetime':
      return typeof value === 'string' ? dateTimeError(config, value, texts) : undefined;

    case 'checkbox':
    case 'select':
    case 'custom':
      return undefined;

    default: {
      const missing: never = config;
      throw new Error(`Unknown editor: ${JSON.stringify(missing)}`);
    }
  }
}

/** `minLength`, `maxLength` and `pattern`. */
function textError(
  config: Extract<AnyEditor, { type: 'text' }>,
  value: string,
  texts: Texts,
): string | undefined {
  if (config.minLength !== undefined && value.length < config.minLength) {
    return texts.tooShort(config.minLength);
  }

  if (config.maxLength !== undefined && value.length > config.maxLength) {
    return texts.tooLong(config.maxLength);
  }

  if (config.pattern !== undefined && !matchesWhole(config.pattern, value)) {
    return texts.patternMismatch;
  }

  return undefined;
}

/**
 * `min`, `max` and a `step` that was set, for numbers, and `NaN` for text the
 * number input couldn't read.
 */
function rangeError(
  config: Extract<AnyEditor, { type: 'number' | 'money' }>,
  value: number,
  texts: Texts,
): string | undefined {
  if (Number.isNaN(value)) {
    return texts.NaN;
  }

  if (config.min !== undefined && value < config.min) {
    return texts.tooSmall(config.min, limitText(config, config.min));
  }

  if (config.max !== undefined && value > config.max) {
    return texts.tooLarge(config.max, limitText(config, config.max));
  }

  if (
    config.type === 'number' &&
    typeof config.step === 'number' &&
    config.step > 0 &&
    !isOnStep(value, config.step, config.min ?? 0)
  ) {
    return texts.stepMismatch(config.step);
  }

  return undefined;
}

/** A `min` or `max` written like the input shows it: in the money format on a money column. */
function limitText(
  config: Extract<AnyEditor, { type: 'number' | 'money' }>,
  limit: number,
): string {
  return config.type === 'money' ? formatMoney(limit, moneyFormat(config)) : String(limit);
}

/**
 * Whether `value` is `base` plus a whole number of steps, like HTML counts
 * them. Close enough counts, since `0.3 / 0.1` is `2.9999999999999996`.
 */
function isOnStep(value: number, step: number, base: number): boolean {
  const steps = (value - base) / step;

  return Math.abs(steps - Math.round(steps)) < 1e-9;
}

/**
 * `min` and `max` for dates. Compared as `'yyyy-mm-dd'`, since `'15/03/1999'`
 * comes after `'01/01/2000'` as text. The message shows the limit as the
 * cells show dates. A year past 9999, which a browser may let the user type,
 * is refused as later than `9999-12-31`.
 */
function dateError(
  config: Extract<AnyEditor, { type: 'date' }>,
  value: string,
  texts: Texts,
): string | undefined {
  const format = config.format ?? defaultDateFormat;
  const display = config.display ?? format;
  const date = parseDate(value, format);

  if (date === null) {
    return hasLongYear(value, format)
      ? texts.tooLate(formatDate('9999-12-31', display))
      : undefined;
  }

  const min = config.min === undefined ? null : parseDate(config.min, format);
  const max = config.max === undefined ? null : parseDate(config.max, format);

  if (min !== null && date < min) {
    return texts.tooEarly(formatDate(min, display));
  }

  if (max !== null && date > max) {
    return texts.tooLate(formatDate(max, display));
  }

  return undefined;
}

/**
 * `min` and `max` for times. Compared as `'hh:mm:ss'`, since `'9:05'` comes
 * after `'14:30'` as text.
 */
function timeError(
  config: Extract<AnyEditor, { type: 'time' }>,
  value: string,
  texts: Texts,
): string | undefined {
  const seconds = config.seconds ?? false;
  const time = parseTime(value);

  if (time === null) {
    return undefined;
  }

  const min = toMinute(config.min === undefined ? null : parseTime(config.min), seconds);
  const max = toMinute(config.max === undefined ? null : parseTime(config.max), seconds);

  if (min !== null && time < min) {
    return texts.timeTooEarly(formatTime(min, seconds));
  }

  if (max !== null && time > max) {
    return texts.timeTooLate(formatTime(max, seconds));
  }

  return undefined;
}

/**
 * `min` and `max` for dates with a time. Compared as `'yyyy-mm-ddThh:mm:ss'`.
 * The message shows the limit as the cells show it.
 */
function dateTimeError(
  config: Extract<AnyEditor, { type: 'datetime' }>,
  value: string,
  texts: Texts,
): string | undefined {
  const format = config.format ?? defaultDateFormat;
  const display = config.display ?? format;
  const seconds = config.seconds ?? false;
  const dateTime = parseDateTime(value, format);

  if (dateTime === null) {
    return undefined;
  }

  const min = toMinute(
    config.min === undefined ? null : parseDateTime(config.min, format),
    seconds,
  );
  const max = toMinute(
    config.max === undefined ? null : parseDateTime(config.max, format),
    seconds,
  );

  if (min !== null && dateTime < min) {
    return texts.tooEarly(formatDateTime(min, display, seconds, ' '));
  }

  if (max !== null && dateTime > max) {
    return texts.tooLate(formatDateTime(max, display, seconds, ' '));
  }

  return undefined;
}

/** Without `seconds`, the input works to the minute, so a limit's seconds don't count. */
function toMinute(time: string | null, seconds: boolean): string | null {
  return time === null || seconds ? time : `${time.slice(0, -2)}00`;
}

/** Whether a `pattern` has already been checked with the `u` flag, and said so. */
let warnedAboutVFlag = false;

/** Whether this browser knows the regex `v` flag: Chrome 112, Firefox 116, Safari 17. */
function hasVFlag(): boolean {
  try {
    // biome-ignore lint/complexity/useRegexLiterals: a literal with the v flag fails to parse on a browser without it, which would break the whole file.
    return new RegExp('', 'v') instanceof RegExp;
  } catch {
    return false;
  }
}

/** The regex of each `pattern` seen so far, or `null` for one that is not valid. */
const wholePatterns = new Map<string, RegExp | null>();

/**
 * Same rules as the HTML `pattern` attribute: whole value, `v` flag, and an
 * invalid pattern is ignored. The group stops `a|b` from becoming `^a|b$`.
 * A browser without the `v` flag reads the pattern with `u` instead, and warns
 * once in the console. Each pattern is turned into a regex once.
 */
function matchesWhole(pattern: string, value: string): boolean {
  let regex = wholePatterns.get(pattern);

  if (regex === undefined) {
    regex = wholeRegex(pattern);
    wholePatterns.set(pattern, regex);
  }

  return regex === null || regex.test(value);
}

/** The regex for `matchesWhole`, or `null` if the pattern is not valid. */
function wholeRegex(pattern: string): RegExp | null {
  const flag = hasVFlag() ? 'v' : 'u';

  if (flag === 'u' && !warnedAboutVFlag) {
    warnedAboutVFlag = true;
    console.warn('Tadabut: this browser has no regex "v" flag, so pattern uses the "u" flag.');
  }

  try {
    return new RegExp(`^(?:${pattern})$`, flag);
  } catch {
    return null;
  }
}
