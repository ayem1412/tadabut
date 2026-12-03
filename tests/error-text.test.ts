import { describe, expect, it } from 'vitest';

import { errorText } from '../src/error-text';

describe('errorText', () => {
  it('gives the message of an Error', () => {
    expect(errorText(new Error('Server is down'), 'Could not save.')).toBe('Server is down');
    expect(errorText(new TypeError('no items'), 'Could not save.')).toBe('no items');
  });

  it.each(['', ' ', '\n\t'])('gives the fallback for an Error with no text: %j', (text) => {
    expect(errorText(new Error(text), 'Could not save.')).toBe('Could not save.');
  });

  it.each(['nope', 42, null, undefined, { message: 'Not an Error' }])(
    'gives the fallback for what is not an Error: %j',
    (thrown) => {
      expect(errorText(thrown, 'Could not save.')).toBe('Could not save.');
    },
  );

  it('gives undefined without a fallback, so the caller can choose', () => {
    expect(errorText(new Error())).toBeUndefined();
    expect(errorText('nope')).toBeUndefined();
    expect(errorText(new Error('Down'))).toBe('Down');
  });
});
