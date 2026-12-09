import { describe, expect, it, vi } from 'vitest';

import { en } from '../../src/texts/en';
import { fr } from '../../src/texts/fr';
import { validateValue } from '../../src/validation/validate';

const row = { id: 1, active: true };

describe('validateValue', () => {
  describe('required', () => {
    it.each([null, undefined, ''])('fails on %j', (value) => {
      expect(validateValue({ type: 'text', required: true }, value, row)).toBe(
        'This field is required.',
      );
    });

    it('passes when there is a value', () => {
      expect(validateValue({ type: 'text', required: true }, 'Amina', row)).toBeUndefined();
    });

    it.each([false, null])('does nothing on a checkbox, which is never empty: %j', (value) => {
      expect(validateValue({ type: 'checkbox', required: true }, value, row)).toBeUndefined();
    });
  });

  describe('empty optional fields', () => {
    it('never fail a built-in rule', () => {
      expect(validateValue({ type: 'number', min: 18 }, null, row)).toBeUndefined();
      expect(validateValue({ type: 'text', minLength: 2 }, '', row)).toBeUndefined();
    });

    it('never reach validate', () => {
      const validate = vi.fn(() => 'Error');

      expect(validateValue({ type: 'text', validate }, '', row)).toBeUndefined();
      expect(validate).not.toHaveBeenCalled();
    });
  });

  describe('a validate that throws', () => {
    const boom = () => {
      throw new TypeError('no items');
    };

    it('shows a general message instead of letting the error out', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(validateValue({ type: 'text', validate: boom }, 'Amina', row)).toBe(
        'Could not check this value.',
      );
      expect(spy).toHaveBeenCalledWith(new TypeError('no items'));

      spy.mockRestore();
    });

    it('uses the language of the table', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(validateValue({ type: 'text', validate: boom }, 'Amina', row, fr)).toBe(
        fr.validateFailed,
      );

      spy.mockRestore();
    });

    it("doesn't run when a built-in rule already failed", () => {
      const validate = vi.fn(boom);

      expect(validateValue({ type: 'text', minLength: 9, validate }, 'Amina', row)).toBe(
        'Must be at least 9 characters.',
      );
      expect(validate).not.toHaveBeenCalled();
    });
  });

  describe('text', () => {
    it('checks minLength at its edge', () => {
      const config = { type: 'text', minLength: 3 } as const;

      expect(validateValue(config, 'ab', row)).toBe('Must be at least 3 characters.');
      expect(validateValue(config, 'abc', row)).toBeUndefined();
    });

    it('checks maxLength at its edge', () => {
      const config = { type: 'text', maxLength: 3 } as const;

      expect(validateValue(config, 'abcd', row)).toBe('Must be at most 3 characters.');
      expect(validateValue(config, 'abc', row)).toBeUndefined();
    });

    it('makes pattern match the whole value', () => {
      const config = { type: 'text', pattern: '[0-9]{4}' } as const;

      expect(validateValue(config, '2024', row)).toBeUndefined();
      expect(validateValue(config, 'x2024', row)).toBe('Wrong format.');
      expect(validateValue(config, '20245', row)).toBe('Wrong format.');
    });

    it('keeps a pattern with | in one piece', () => {
      const config = { type: 'text', pattern: 'a|b' } as const;

      expect(validateValue(config, 'a', row)).toBeUndefined();
      expect(validateValue(config, 'ab', row)).toBe('Wrong format.');
    });

    it('ignores an invalid pattern, like browsers do', () => {
      expect(validateValue({ type: 'text', pattern: '(' }, 'anything', row)).toBeUndefined();
    });

    it('builds the regex of a pattern once, however many values it checks', () => {
      const config = { type: 'text', pattern: '[a-z]{7}x' } as const;
      let built = 0;

      vi.stubGlobal(
        'RegExp',
        new Proxy(RegExp, {
          construct(target, args, newTarget) {
            if (String(args[0]).includes('[a-z]{7}x')) {
              built++;
            }

            return Reflect.construct(target, args, newTarget);
          },
        }),
      );

      for (let i = 0; i < 50; i++) {
        expect(validateValue(config, 'abcdefgx', row)).toBeUndefined();
        expect(validateValue(config, 'abc', row)).toBe('Wrong format.');
      }

      expect(built).toBe(1);
    });

    it('builds the regex of an invalid pattern once too, and still ignores it', () => {
      const config = { type: 'text', pattern: '(unclosed' } as const;
      let built = 0;

      vi.stubGlobal(
        'RegExp',
        new Proxy(RegExp, {
          construct(target, args, newTarget) {
            if (String(args[0]).includes('(unclosed')) {
              built++;
            }

            return Reflect.construct(target, args, newTarget);
          },
        }),
      );

      for (let i = 0; i < 50; i++) {
        expect(validateValue(config, 'anything', row)).toBeUndefined();
      }

      expect(built).toBe(1);
    });
  });

  describe('pattern on a browser without the v flag', () => {
    const config = { type: 'text', pattern: '[0-9]{4}' } as const;

    /** Makes `new RegExp(…, 'v')` throw, as it does in Chrome before 112. */
    function withoutVFlag(): void {
      vi.stubGlobal(
        'RegExp',
        new Proxy(RegExp, {
          construct(target, args, newTarget) {
            if (args[1] === 'v') {
              throw new SyntaxError("Invalid flags supplied to RegExp constructor 'v'");
            }

            return Reflect.construct(target, args, newTarget);
          },
        }),
      );
    }

    /** A fresh copy of `validateValue`, so its one-time warning can happen again. */
    async function freshValidate() {
      vi.resetModules();

      return (await import('../../src/validation/validate')).validateValue;
    }

    it('still checks the pattern, with the u flag', async () => {
      withoutVFlag();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const validate = await freshValidate();

      expect(validate(config, '2024', row)).toBeUndefined();
      expect(validate(config, 'x2024', row)).toBe('Wrong format.');
      expect(validate(config, '20245', row)).toBe('Wrong format.');
    });

    it('warns once in the console', async () => {
      withoutVFlag();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const validate = await freshValidate();

      validate(config, '2024', row);
      validate(config, 'x2024', row);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain('pattern');
    });

    it('still ignores an invalid pattern', async () => {
      withoutVFlag();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const validate = await freshValidate();

      expect(validate({ type: 'text', pattern: '(' }, 'anything', row)).toBeUndefined();
    });

    it("doesn't warn when the browser has the v flag", async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const validate = await freshValidate();

      validate(config, '2024', row);
      validate({ type: 'text', pattern: '(' }, 'anything', row);

      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('number', () => {
    it('checks min at its edge', () => {
      const config = { type: 'number', min: 18 } as const;

      expect(validateValue(config, 17, row)).toBe('Must be 18 or more.');
      expect(validateValue(config, 18, row)).toBeUndefined();
    });

    it('checks max at its edge', () => {
      const config = { type: 'number', max: 65 } as const;

      expect(validateValue(config, 66, row)).toBe('Must be 65 or less.');
      expect(validateValue(config, 65, row)).toBeUndefined();
    });

    it('refuses NaN, the text the browser could not read, before required and validate', () => {
      const validate = vi.fn(() => 'Too old');

      expect(validateValue({ type: 'number', required: true, validate }, Number.NaN, row)).toBe(
        'Enter a valid number.',
      );
      expect(validate).not.toHaveBeenCalled();
    });

    it('checks step when it is set', () => {
      const config = { type: 'number', step: 0.01 } as const;

      expect(validateValue(config, 1.234, row)).toBe('Must be a multiple of 0.01.');
      expect(validateValue(config, 1.23, row)).toBeUndefined();
      expect(validateValue(config, 0.3, row)).toBeUndefined();
    });

    it('counts the steps from min', () => {
      const config = { type: 'number', min: 1, step: 2 } as const;

      expect(validateValue(config, 3, row)).toBeUndefined();
      expect(validateValue(config, 4, row)).toBe('Must be a multiple of 2.');
    });

    it('checks no step without step, or with any', () => {
      expect(validateValue({ type: 'number' }, 1.5, row)).toBeUndefined();
      expect(validateValue({ type: 'number', step: 'any' }, 1.234, row)).toBeUndefined();
    });

    it('treats 0 as a value, not as empty', () => {
      expect(validateValue({ type: 'number', required: true, min: 1 }, 0, row)).toBe(
        'Must be 1 or more.',
      );
    });
  });

  describe('money', () => {
    it('writes min and max in the money format', () => {
      const config = {
        type: 'money',
        min: 0.5,
        max: 1000000,
        separator: '.',
        point: ',',
      } as const;

      expect(validateValue(config, 0.1, row, fr)).toBe('Doit être supérieur ou égal à 0,50.');
      expect(validateValue(config, 2000000, row, fr)).toBe(
        'Doit être inférieur ou égal à 1.000.000,00.',
      );
    });

    it('uses the default money format', () => {
      expect(validateValue({ type: 'money', min: 1000 }, 5, row)).toBe('Must be 1 000.00 or more.');
    });

    it('still gives the number to texts that only read it', () => {
      const texts = { ...en, tooSmall: (min: number) => `Min ${min}` };

      expect(validateValue({ type: 'money', min: 0.5, point: ',' }, 0.1, row, texts)).toBe(
        'Min 0.5',
      );
    });
  });

  describe('date', () => {
    it('checks min at its edge', () => {
      const config = { type: 'date', min: '2020-01-01' } as const;

      expect(validateValue(config, '2019-12-31', row)).toBe('Must be on or after 2020-01-01.');
      expect(validateValue(config, '2020-01-01', row)).toBeUndefined();
    });

    it('checks min and max in the years below 100', () => {
      const config = { type: 'date', min: '0050-01-01', max: '0099-12-31' } as const;

      expect(validateValue(config, '0049-12-31', row)).toBe('Must be on or after 0050-01-01.');
      expect(validateValue(config, '0050-01-01', row)).toBeUndefined();
      expect(validateValue(config, '0100-01-01', row)).toBe('Must be on or before 0099-12-31.');
    });

    it('checks max at its edge', () => {
      const config = { type: 'date', max: '2030-12-31' } as const;

      expect(validateValue(config, '2031-01-01', row)).toBe('Must be on or before 2030-12-31.');
      expect(validateValue(config, '2030-12-31', row)).toBeUndefined();
    });

    it('refuses a year past 9999, with or without max', () => {
      expect(validateValue({ type: 'date' }, '275760-09-13', row)).toBe(
        'Must be on or before 9999-12-31.',
      );
      expect(validateValue({ type: 'date', max: '2030-12-31' }, '10000-01-01', row)).toBe(
        'Must be on or before 9999-12-31.',
      );
    });

    it('shows the 9999 limit in the format of display', () => {
      const config = { type: 'date', format: 'dd/mm/yyyy', display: 'dd.mm.yyyy' } as const;

      expect(validateValue(config, '13/09/275760', row)).toBe('Must be on or before 31.12.9999.');
    });

    it('refuses a year past 9999 in French too', () => {
      expect(validateValue({ type: 'date' }, '10000-01-01', row, fr)).toBe(
        fr.tooLate('9999-12-31'),
      );
    });

    it('accepts the year 9999, and still lets text that is no date through', () => {
      expect(validateValue({ type: 'date' }, '9999-12-31', row)).toBeUndefined();
      expect(validateValue({ type: 'date' }, 'garbage', row)).toBeUndefined();
    });
  });

  describe.each<[string, 'time' | 'datetime', string, string]>([
    ['time', 'time', '08:00', '07:59'],
    ['datetime', 'datetime', '2024-01-05 08:00', '2024-01-05 07:59'],
  ])('%s min with seconds', (_name: string, type, sameMinute: string, before: string) => {
    const min = type === 'time' ? '08:00:30' : '2024-01-05 08:00:30';
    const format = 'yyyy-mm-dd' as const;

    it('accepts the minute the input allows, when seconds is off', () => {
      expect(validateValue({ type, min, format }, sameMinute, row)).toBeUndefined();
      expect(validateValue({ type, min, format }, before, row)).toMatch(/08:00\.$/);
    });

    it('still counts the seconds when seconds is on', () => {
      expect(validateValue({ type, min, format, seconds: true }, sameMinute, row)).toMatch(
        /08:00:30\.$/,
      );
    });
  });

  describe('validate', () => {
    it('gets the value and the row, and its message comes back', () => {
      const validate = vi.fn(() => 'Too old');

      expect(validateValue({ type: 'number', validate }, 70, row)).toBe('Too old');
      expect(validate).toHaveBeenCalledWith(70, row);
    });

    it('passes when it returns undefined', () => {
      expect(validateValue({ type: 'number', validate: () => undefined }, 70, row)).toBeUndefined();
    });

    it('works on editors without built-in rules', () => {
      expect(validateValue({ type: 'select', options: [], validate: () => 'No' }, 1, row)).toBe(
        'No',
      );
    });

    it('does not run when a built-in rule already failed', () => {
      const validate = vi.fn(() => 'Too old');

      expect(validateValue({ type: 'number', min: 18, validate }, 10, row)).toBe(
        'Must be 18 or more.',
      );
      expect(validate).not.toHaveBeenCalled();
    });
  });
});
