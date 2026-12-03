/**
 * Every text Tadabut shows by itself. DataTables' own texts (search, paging…)
 * go in `dataTables.language` instead.
 *
 * The ones that include a number or a date are functions, so each language
 * can put it where its grammar wants.
 */
export type Texts = {
  /** The Edit button. */
  readonly edit: string;
  /** The Save button. */
  readonly save: string;
  /** The Cancel button. */
  readonly cancel: string;
  /** The Delete button. */
  readonly delete: string;
  /** Asked in the row before deleting it. */
  readonly deleteQuestion: string;
  /** The button that confirms a delete. */
  readonly confirm: string;
  /** The button that keeps the row instead. */
  readonly keep: string;
  /** Under a row when `onDelete` throws something that isn't an `Error`. */
  readonly deleteFailed: string;
  /** In the footer's first visible cell, when that column has no total of its own. */
  readonly total: string;
  /** The label of each row's checkbox, for screen readers. */
  readonly selectRow: string;
  /** The label of the header checkbox. */
  readonly selectAll: string;
  /** Shown in a select while its options load. */
  readonly loading: string;
  /** Under a row when `onSave` throws something that isn't an `Error`. */
  readonly saveFailed: string;
  /** Under a new row when `onAdd` throws something that isn't an `Error`. */
  readonly addFailed: string;
  /** Under a select whose options failed to load. */
  readonly loadFailed: string;
  /** Above the table when `server` throws something that isn't an `Error`. */
  readonly rowsFailed: string;
  /** An empty field with `required`. */
  readonly required: string;
  /** A text that doesn't match `pattern`. */
  readonly patternMismatch: string;
  /** Under a field whose own `validate` threw. */
  readonly validateFailed: string;
  /** The label of the ▸ button, for screen readers. */
  readonly showDetail: string;
  /** Its label while the detail is open. */
  readonly hideDetail: string;
  /** Shown while an async `detail` loads. */
  readonly detailLoading: string;
  /** Shown when `detail` throws something that isn't an `Error`. */
  readonly detailFailed: string;
  /** Text in a number input that the browser can't read as a number, like `12,5` in Firefox. */
  readonly NaN: string;
  /** A text shorter than `minLength`. */
  readonly tooShort: (min: number) => string;
  /** A text longer than `maxLength`. */
  readonly tooLong: (max: number) => string;
  /** A number below `min`. `text` is `min` written like the input shows it, in the money format on a money column. */
  readonly tooSmall: (min: number, text: string) => string;
  /** A number above `max`. `text` is `max` written like the input shows it, in the money format on a money column. */
  readonly tooLarge: (max: number, text: string) => string;
  /** A number between two steps of `step`. */
  readonly stepMismatch: (step: number) => string;
  /** A date before `min`, given as the column shows dates (its `display`). */
  readonly tooEarly: (min: string) => string;
  /** A date after `max`, given as the column shows dates (its `display`). */
  readonly tooLate: (max: string) => string;
  /** A time before `min`, like `'08:00'`. */
  readonly timeTooEarly: (min: string) => string;
  /** A time after `max`, like `'18:00'`. */
  readonly timeTooLate: (max: string) => string;
};
