/** What a custom editor's `create` receives. */
export type EditorContext<Value> = {
  /** The field's value when the row opened. */
  readonly value: Value;
  /** The `className` from the editor config. Put it on your element. */
  readonly className?: string;
  /** Whether the field is locked. With `true`, disable your input. */
  readonly readOnly?: boolean;
  /**
   * The column's title, for screen readers. Tadabut puts it in `aria-label`
   * when your element is an input, a select or a textarea. If your element
   * wraps the real input, put it there yourself. `undefined` when the title is
   * empty.
   */
  readonly label?: string;
  /** Call it when the user changes the value. */
  readonly onChange: (value: Value) => void;
};

/** What a custom editor's `create` returns. */
export type EditorInstance<Value> = {
  /** Goes into the cell. */
  readonly element: HTMLElement;
  /** What the user has entered so far. */
  readonly getValue: () => Value;
  /** Must not call `onChange`. */
  readonly setValue: (value: Value) => void;
  /** Moves the cursor into your editor. */
  readonly focus: () => void;
  /** Remove the element and tear down any widget you created. */
  readonly destroy: () => void;
};
