import { describe, expect, it } from 'vitest';

import { roundHalfAway } from '../src/round';

describe('roundHalfAway', () => {
  it('rounds a half away from zero, the same for + and -', () => {
    expect(roundHalfAway(0.125, 2)).toBe(0.13);
    expect(roundHalfAway(-0.125, 2)).toBe(-0.13);
    expect(roundHalfAway(2.5, 0)).toBe(3);
    expect(roundHalfAway(-2.5, 0)).toBe(-3);
  });

  it('rounds the usual values as a person would', () => {
    expect(roundHalfAway(1.005, 2)).toBe(1.01);
    expect(roundHalfAway(-1.005, 2)).toBe(-1.01);
    expect(roundHalfAway(2.675, 2)).toBe(2.68);
    expect(roundHalfAway(10.005, 2)).toBe(10.01);
    expect(roundHalfAway(1234.565, 2)).toBe(1234.57);
  });

  it('rounds every x.xx5 right, small and big', () => {
    for (let whole = 0; whole < 3000; whole += 7) {
      for (let cents = 0; cents < 99; cents += 3) {
        const value = Number(`${whole}.${String(cents).padStart(2, '0')}5`);
        const expected = Number(`${whole}.${String(cents + 1).padStart(2, '0')}`);

        expect(roundHalfAway(value, 2)).toBe(expected);
        expect(roundHalfAway(-value, 2)).toBe(-expected);
      }
    }
  });

  it('keeps what is already round, and what does not need rounding', () => {
    expect(roundHalfAway(12.5, 2)).toBe(12.5);
    expect(roundHalfAway(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundHalfAway(31.666666666666668, 2)).toBe(31.67);
    expect(roundHalfAway(0, 2)).toBe(0);
  });

  it('never gives -0', () => {
    expect(Object.is(roundHalfAway(-0.001, 2), 0)).toBe(true);
    expect(Object.is(roundHalfAway(-0, 2), 0)).toBe(true);
  });

  it('leaves NaN and Infinity alone', () => {
    expect(roundHalfAway(Number.NaN, 2)).toBeNaN();
    expect(roundHalfAway(Number.POSITIVE_INFINITY, 2)).toBe(Number.POSITIVE_INFINITY);
  });
});
