/**
 * The message of an `Error`, or `fallback` when what was thrown isn't an
 * `Error`, or has a message with no text in it.
 *
 * @example
 * errorText(new Error('Server is down'), 'Could not save.'); // 'Server is down'
 * errorText(new Error(), 'Could not save.'); // 'Could not save.'
 */
export function errorText(error: unknown, fallback: string): string;
export function errorText(error: unknown, fallback?: undefined): string | undefined;
export function errorText(error: unknown, fallback?: string): string | undefined {
  return error instanceof Error && error.message.trim() !== '' ? error.message : fallback;
}
