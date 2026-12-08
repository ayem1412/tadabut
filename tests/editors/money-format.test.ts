import { describe, expect, it } from 'vitest';

import {
  caretAt,
  countKept,
  formatMoney,
  formatTyping,
  parseMoney,
  defaultMoneyFormat as plain,
  ungroup,
} from '../../src/editors/money-format';

/** `12.500,00` */
const german = { decimals: 2, separator: '.', point: ',' };

describe('formatMoney', () => {
  it('groups thousands and fills in the decimals', () => {
    expect(formatMoney(1234567.5, plain)).toBe('1 234 567.50');
    expect(formatMoney(0, plain)).toBe('0.00');
    expect(formatMoney(999, plain)).toBe('999.00');
  });

  it('keeps the minus in front of the groups', () => {
    expect(formatMoney(-1234.5, plain)).toBe('-1 234.50');
  });

  it('shows null as nothing', () => {
    expect(formatMoney(null, plain)).toBe('');
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 1e21, -1e21])(
    'shows %s as it is, without a point or decimals after it',
    (value) => {
      expect(formatMoney(value, plain)).toBe(String(value));
    },
  );

  it.each([-0.001, -0.004, -0, -1e-9])('never shows a minus on zero: %s', (value) => {
    expect(formatMoney(value, plain)).toBe('0.00');
    expect(formatMoney(value, { ...plain, decimals: 0 })).toBe('0');
  });

  it('keeps the minus once the rounded value is not zero', () => {
    expect(formatMoney(-0.005, plain)).toBe('-0.01');
    expect(formatMoney(-0.01, plain)).toBe('-0.01');
  });

  it('follows decimals, separator and point', () => {
    expect(formatMoney(12500, { ...plain, decimals: 0 })).toBe('12 500');
    expect(formatMoney(12500.5, german)).toBe('12.500,50');
  });
});

describe('parseMoney', () => {
  it('reads text the way JavaScript reads a number, so 1e3 and 0x1A are numbers', () => {
    expect(parseMoney('1e3', plain)).toBe(1000);
    expect(parseMoney('0x1A', plain)).toBe(26);
  });

  it('reads separators and either decimal point', () => {
    expect(parseMoney('1 234 567.50', plain)).toBe(1234567.5);
    expect(parseMoney('1 234,5', plain)).toBe(1234.5);
    expect(parseMoney('-12 500', plain)).toBe(-12500);
  });

  it('rounds to the decimals, 1.005 included', () => {
    expect(parseMoney('1 234,567', plain)).toBe(1234.57);
    expect(parseMoney('1.005', plain)).toBe(1.01);
    expect(parseMoney('12.66', { ...plain, decimals: 1 })).toBe(12.7);
  });

  it('rounds a half away from zero, for negative amounts too', () => {
    expect(parseMoney('-1.005', plain)).toBe(-1.01);
    expect(parseMoney('-0.125', plain)).toBe(-0.13);
    expect(parseMoney('0.125', plain)).toBe(0.13);
  });

  it('gives null for nothing or junk', () => {
    expect(parseMoney('', plain)).toBeNull();
    expect(parseMoney('  ', plain)).toBeNull();
    expect(parseMoney('abc', plain)).toBeNull();
    expect(parseMoney('-', plain)).toBeNull();
  });

  it('only takes a comma as the point when the separator is a dot', () => {
    expect(parseMoney('12.500,5', german)).toBe(12500.5);
  });

  it('reads group marks', () => {
    expect(parseMoney('1,234.56', plain)).toBe(1234.56);
    expect(parseMoney('1.234,56', plain)).toBe(1234.56);
    expect(parseMoney('1,234,567', plain)).toBe(1234567);
    expect(parseMoney('1,000', { ...plain, decimals: 0 })).toBe(1000);
  });
});

describe('ungroup', () => {
  it('turns group marks into spaces and keeps the last different mark as the point', () => {
    expect(ungroup('1,234.56', plain)).toBe('1 234.56');
    expect(ungroup('1.234,56', plain)).toBe('1 234,56');
    expect(ungroup('1,234,567.8', plain)).toBe('1 234 567.8');
  });

  it('reads the same mark more than once as group marks', () => {
    expect(ungroup('1,234,567', plain)).toBe('1 234 567');
    expect(ungroup('1.234.567', plain)).toBe('1 234 567');
  });

  it('keeps a single mark as the point', () => {
    expect(ungroup('1,234', plain)).toBe('1,234');
    expect(ungroup('12.5', plain)).toBe('12.5');
    expect(ungroup('125', plain)).toBe('125');
  });

  it('reads every mark as a group mark with no decimals', () => {
    expect(ungroup('1,000', { ...plain, decimals: 0 })).toBe('1 000');
    expect(ungroup('12.5', { ...plain, decimals: 0 })).toBe('12 5');
  });

  it('leaves the separator alone', () => {
    expect(ungroup('1.234,56', german)).toBe('1.234,56');
  });
});

describe('formatTyping', () => {
  it('regroups without filling in the decimals', () => {
    expect(formatTyping('12500', plain)).toBe('12 500');
    expect(formatTyping('12500,5', plain)).toBe('12 500.5');
  });

  it('keeps a point that was just typed', () => {
    expect(formatTyping('12 500.', plain)).toBe('12 500.');
  });

  it('refuses one decimal too many', () => {
    expect(formatTyping('12.345', plain)).toBe('12.34');
  });

  it('drops letters and leading zeros', () => {
    expect(formatTyping('1a2', plain)).toBe('12');
    expect(formatTyping('0012', plain)).toBe('12');
    expect(formatTyping('0', plain)).toBe('0');
  });

  it('adds a 0 before a lone point', () => {
    expect(formatTyping('.5', plain)).toBe('0.5');
  });

  it('keeps the minus', () => {
    expect(formatTyping('-1234', plain)).toBe('-1 234');
    expect(formatTyping('-', plain)).toBe('-');
  });

  it('drops the point when there are no decimals', () => {
    expect(formatTyping('12.', { ...plain, decimals: 0 })).toBe('12');
  });

  it('follows the separator and point', () => {
    expect(formatTyping('12500,5', german)).toBe('12.500,5');
  });
});

describe('the cursor helpers', () => {
  it('count only what survives formatting', () => {
    expect(countKept('12 500', 4, plain)).toBe(3);
    expect(countKept('1a2', 3, plain)).toBe(2);
    expect(countKept('12 500.5', 8, plain)).toBe(7);
  });

  it('do not count what formatting drops', () => {
    expect(countKept('1-2', 2, plain)).toBe(1);
    expect(countKept('.', 1, plain)).toBe(2);
    expect(countKept('-.', 2, plain)).toBe(3);
    expect(countKept(',', 1, plain)).toBe(2);
    expect(countKept('.', 1, { ...plain, decimals: 0 })).toBe(0);
    expect(countKept(' -12', 3, plain)).toBe(2);
    expect(countKept('1.5.', 4, plain)).toBe(3);
    expect(countKept('1..5', 3, plain)).toBe(2);
    expect(countKept('12.345', 6, plain)).toBe(5);
    expect(countKept('12.5', 4, { ...plain, decimals: 0 })).toBe(2);
  });

  it('put the cursor after the same number of kept characters', () => {
    expect(caretAt('125 500', 3, plain)).toBe(3);
    expect(caretAt('1 234', 2, plain)).toBe(3);
    expect(caretAt('1 234', 0, plain)).toBe(0);
    expect(caretAt('12', 5, plain)).toBe(2);
  });
});
