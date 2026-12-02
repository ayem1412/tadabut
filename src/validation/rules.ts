/**
 * Works on every editor. An empty value fails `required` and skips every
 * other check. Otherwise the editor's own rules (`min`, `maxLength`…) run,
 * then `validate`. The first error wins.
 *
 * @example
 * {
 *   type: 'number',
 *   required: true,
 *   min: 18,
 *   validate: (value, row) =>
 *     row.active && value > 65
 *       ? 'Active employees must be 65 or younger'
 *       : undefined,
 * }
 */
export type ValidationOptions<Row, Value> = {
  /** Does nothing on a checkbox, which is never empty. */
  readonly required?: boolean;
  /**
   * Return an error message, or `undefined` if the value is fine. Only runs
   * on a value that isn't empty, and after the built-in rules passed, so
   * `value` is never `null`. Use `required` for empty values.
   */
  readonly validate?: (value: NonNullable<Value>, row: Row) => string | undefined;
};
