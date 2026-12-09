import DataTable, { type Api, type ApiRowMethods, type ApiRowsMethods } from 'datatables.net';
import type { Column } from '../columns/column';
import { toDataTables } from '../columns/to-datatables';
import { type EditableCell, EditSession } from '../editing/session';
import { addClasses, splitClasses } from '../editors/classes';
import type { SelectOption } from '../editors/select';
import { errorText } from '../error-text';
import { report } from '../report';
import { en } from '../texts/en';
import type { Texts } from '../texts/texts';
import { checkOptions, checkUniqueIds } from './check-options';
import { CurrentRow } from './current-row';
import { type DefaultOptions, mergeOptions } from './defaults';
import {
  type Action,
  deleteQuestion,
  isButtonAction,
  nameRowControls,
  saveCancelButtons,
} from './elements';
import { Listeners, type TadabutEventName, type TadabutListener } from './events';
import { NewRow } from './new-row';
import type {
  ButtonIcons,
  DataTablesSettings,
  EditingOptions,
  TableClassNames,
  TadabutOptions,
} from './options';
import { RowFinder } from './row-finder';
import { RowLines } from './row-lines';
import type { RowScope, TotalScope } from './scope';
import { Selection } from './selection';
import { ServerSource } from './server';
import { footerFor, formatTotal, rowsFor, totalText, totalValue } from './totals';

/**
 * A DataTables table with row editing.
 *
 * @typeParam Row - Usually inferred from `data`.
 *
 * @example
 * const table = new Tadabut(container, {
 *   data: [{ id: 1, name: 'Amina' }],
 *   rowId: 'id',
 *   columns: [
 *     { title: 'ID', prop: 'id' },
 *     { title: 'Name', prop: 'name' },
 *   ],
 * });
 */
export class Tadabut<Row extends object> {
  /** The options every table of this class starts with. Set with `extend`, never changed after. */
  public static readonly defaults: DefaultOptions = /* @__PURE__ */ Object.freeze({});

  /**
   * A new table class that starts with these options. Pages can override any
   * of them, and `AppTable.extend({…})` builds on `AppTable`'s.
   *
   * @example
   * export const AppTable = Tadabut.extend({ texts: fr, classNames: bootstrapClasses });
   *
   * const table = new AppTable(container, { data, columns, rowId: 'id' });
   */
  public static extend(defaults: DefaultOptions): TadabutClass {
    // biome-ignore lint/complexity/noThisInStatic: `this` is the class extend is called on, so AppTable.extend builds on AppTable's defaults. Tadabut.defaults would forget them.
    const merged = Object.freeze(mergeOptions(this.defaults, defaults));

    return class<Row extends object> extends Tadabut<Row> {
      public static override readonly defaults: DefaultOptions = merged;
    };
  }

  /** The DataTables instance. */
  private readonly dataTable: Api<Row>;
  /** The `<table>` Tadabut created. */
  private readonly tableEl: HTMLTableElement;
  /** The field that identifies a row. */
  private readonly rowId?: keyof Row & string;
  /** The user's columns, without the actions column. */
  private readonly columns: readonly Column<Row>[];
  /** `editing` with its defaults filled in. */
  private readonly editing: Required<EditingOptions>;
  /** Whether rows can be edited, added and deleted right now. */
  private editable: boolean;
  /** The user's classes, or `{}`. */
  private readonly classNames: TableClassNames;
  /** The user's button icons, or `{}`. */
  private readonly icons: ButtonIcons;
  /** The user's texts over English. */
  private readonly texts: Texts;
  /** The user's save callback. */
  private readonly onSave: TadabutOptions<Row>['onSave'];
  /** The user's add callback. */
  private readonly onAdd: TadabutOptions<Row>['onAdd'];
  /** The user's delete callback. */
  private readonly onDelete: TadabutOptions<Row>['onDelete'];
  /** What the Delete button does before deleting. */
  private readonly confirmDelete: TadabutOptions<Row>['confirmDelete'];
  /** Whether the actions column exists. */
  private readonly hasActions: boolean;
  /** Whether any column has an editor. */
  private readonly hasEditor: boolean;
  /** Open rows, by row id. */
  private readonly sessions: Map<string | number, EditSession<Row>> = new Map();
  /** Rows waiting for `onDelete`, by row id. The value is a token for the call that started it. */
  private readonly deleting: Map<string | number, object> = new Map();
  /** The row `add()` opened, if any. */
  private newRow?: NewRow<Row>;
  /** Whether any column has a `total`, so the table has a footer. */
  private readonly hasTotals: boolean;
  /** Whether the rows the totals count may have changed since they were last counted. */
  private totalsStale = true;
  /** Which rows the totals count, with its default filled in. */
  private readonly totalRows: TotalScope;
  /** How many columns Tadabut adds before yours: the checkboxes and the ▸ button. */
  private readonly offset: number;
  /** The ticked rows. Only with `selection`. */
  private readonly selection?: Selection<Row>;
  /** The highlighted row. Only with `currentRow`. */
  private readonly currentRow?: CurrentRow<Row>;
  /** Asked before a row opens. */
  private readonly onEditStart: TadabutOptions<Row>['onEditStart'];
  /** The lines under each row: details and errors. */
  private readonly rowLines: RowLines<Row>;
  /** Finds rows by id without testing every row each time. */
  private readonly rowFinder: RowFinder<Row>;
  /** The last options each select loaded, by field. */
  private readonly loadedOptions = new Map<string, readonly SelectOption<unknown>[]>();
  /** The new row's starting values with `autoAdd`, or `undefined` without it. */
  private readonly autoAdd?: Partial<Row>;
  /** Who listens to what: the `on…` options first, then `on()`. */
  private readonly listeners = new Listeners<Row>();
  /** Loads the rows a page at a time. Only with the `server` option. */
  private readonly server?: ServerSource<Row>;
  /** After an add with `server`: the next new row takes the cursor once the page reloads. */
  private focusNewRow = false;
  /** The line above the table when loading the rows failed. */
  private loadError?: HTMLDivElement;
  /** Fields the server sent no total for, so the console only warns once each. */
  private readonly warnedTotals = new Set<string>();
  /** Whether `autoAdd` opened the new row, rather than `add()`. */
  private newRowIsAuto = false;
  /** Whether Edit closed the auto row in `'single'` mode, so it comes back once that row closes. */
  private autoMadeWay = false;
  /** Whether `destroy()` ran, so nothing changes the table any more. */
  private destroyed = false;

  /**
   * Builds the table inside `container`, which should be empty.
   *
   * @throws If a column has an `editor` and there's no `rowId`.
   * @throws If `onDelete` is set and there's no `rowId`.
   * @throws If `selection` is on and there's no `rowId`.
   * @throws If `currentRow` is on and there's no `rowId`.
   * @throws If `detail` is set and there's no `rowId`.
   * @throws If `autoAdd` is on and no column has an `editor`.
   * @throws If `totalRows` is `'selected'` without `selection`.
   * @throws If a hidden column (`visible: false`) has an `editor`.
   * @throws If a select's `labelProp` is its own column.
   * @throws If a money editor's `separator` and `point` are the same.
   * @throws If a money editor's `decimals` isn't a whole number from 0 to 20.
   * @throws If a date editor's `min` or `max` isn't a real date in its `format`.
   * @throws If a time editor's `min` or `max` isn't a real time.
   * @throws If a datetime editor's `min` or `max` isn't a real date and time in its `format`.
   * @throws If both `data` and `server` are given.
   * @throws If `data` has the same `rowId` value twice.
   */
  public constructor(container: HTMLElement, given: TadabutOptions<Row>) {
    const options = mergeOptions((new.target as typeof Tadabut).defaults, given);

    checkOptions(options);

    this.hasEditor = options.columns.some((column) => column.editor !== undefined);
    this.rowId = options.rowId;
    this.columns = options.columns;
    this.editing = {
      mode: options.editing?.mode ?? 'single',
      button: options.editing?.button ?? true,
      doubleClick: options.editing?.doubleClick ?? false,
    };

    this.editable = options.editable ?? true;

    const actions: Action[] = [];

    if (this.hasEditor && this.editing.button) {
      actions.push('edit');
    }

    if (options.onDelete !== undefined) {
      actions.push('delete');
    }

    this.hasActions = actions.length > 0;
    this.onSave = options.onSave;
    this.onAdd = options.onAdd;
    this.onDelete = options.onDelete;
    this.onEditStart = options.onEditStart;

    if (options.onSaved !== undefined) {
      this.listeners.on('saved', options.onSaved);
    }

    if (options.onAdded !== undefined) {
      this.listeners.on('added', options.onAdded);
    }

    if (options.onDeleted !== undefined) {
      this.listeners.on('deleted', options.onDeleted);
    }

    if (options.onSelect !== undefined) {
      this.listeners.on('select', options.onSelect);
    }

    if (options.onCurrentChange !== undefined) {
      this.listeners.on('currentChange', options.onCurrentChange);
    }

    if (options.onRowClick !== undefined) {
      this.listeners.on('rowClick', options.onRowClick);
    }

    if (options.onRowDoubleClick !== undefined) {
      this.listeners.on('rowDoubleClick', options.onRowDoubleClick);
    }

    this.confirmDelete = options.confirmDelete;
    this.classNames = options.classNames ?? {};
    this.icons = options.icons ?? {};
    this.texts = { ...en, ...options.texts };
    this.hasTotals = options.columns.some((column) => column.total !== undefined);
    this.totalRows = options.totalRows ?? 'searched';
    this.offset = (options.selection ? 1 : 0) + (options.detail !== undefined ? 1 : 0);
    this.autoAdd =
      options.autoAdd === true
        ? {}
        : typeof options.autoAdd === 'object'
          ? options.autoAdd
          : undefined;

    this.tableEl = document.createElement('table');
    addClasses(this.tableEl, [], this.classNames.table);
    container.appendChild(this.tableEl);

    if (this.hasTotals) {
      this.tableEl.append(footerFor(this.offset + this.columns.length + (this.hasActions ? 1 : 0)));
    }

    if (options.server !== undefined) {
      this.server = new ServerSource({
        server: options.server,
        columns: this.columns,
        offset: this.offset,
        onRows: () => this.forgetPage(),
        onError: (message) => this.showLoadError(message ?? this.texts.rowsFailed),
        onLoaded: () => this.hideLoadError(),
        onPastEnd: () => this.dataTable.page('last').draw('page'),
        shownRows: () => this.dataTable.rows().data().toArray(),
      });
    }

    this.dataTable = new DataTable(this.tableEl, {
      ...(this.server !== undefined && { processing: true }),
      ...options.dataTables,
      ...(this.offset > 0 && { order: shiftOrder(options.dataTables?.order, this.offset) }),
      ...(this.offset > 0 &&
        options.dataTables?.searchCols !== undefined && {
          searchCols: shiftSearchCols(options.dataTables.searchCols, this.offset),
        }),
      ...(this.offset > 0 &&
        options.dataTables?.orderFixed !== undefined && {
          orderFixed: shiftOrderFixed(options.dataTables.orderFixed, this.offset),
        }),
      ...(this.server === undefined
        ? { data: (options.data ?? []).map((row) => ({ ...row })) }
        : { serverSide: true, ajax: this.server.ajax }),
      columns: toDataTables(options.columns, actions, this.classNames, this.texts, this.icons, {
        selection: Boolean(options.selection),
        detail: options.detail !== undefined,
      }),
    });

    if (!this.editable) {
      this.applyEditable();
    }

    this.rowFinder = new RowFinder(this.dataTable, this.rowId);

    this.rowLines = new RowLines({
      dataTable: this.dataTable,
      rowFinder: this.rowFinder,
      rowId: this.rowId,
      detail: options.detail,
      texts: this.texts,
      icons: this.icons,
    });

    if (options.detail !== undefined) {
      this.dataTable.on('draw', () => this.rowLines.sync());
    }

    if (options.selection) {
      this.selection = new Selection({
        dataTable: this.dataTable,
        rowFinder: this.rowFinder,
        rowId: this.rowId as keyof Row & string,
        server: this.server !== undefined,
        scope:
          this.server !== undefined
            ? 'page'
            : typeof options.selection === 'object'
              ? (options.selection.checkAll ?? 'searched')
              : 'searched',
        onSelect: (rows) => {
          if (this.hasTotals && this.totalRows === 'selected') {
            this.totalsStale = true;
            this.updateTotals();
          }

          this.listeners.emit(
            'select',
            rows.map((row) => ({ ...row })),
          );
        },
      });
      this.dataTable.on('draw', () => this.selection?.sync());
      this.selection.sync();
    }

    if (options.currentRow) {
      this.currentRow = new CurrentRow({
        dataTable: this.dataTable,
        rowFinder: this.rowFinder,
        rowId: this.rowId as keyof Row & string,
        classes: splitClasses(this.classNames.current),
        onChange: (row) => this.listeners.emit('currentChange', row === null ? null : { ...row }),
      });
      this.dataTable.on('draw', () => this.currentRow?.sync());
    }

    if (this.hasActions || options.selection || options.detail !== undefined) {
      this.dataTable.on('draw', this.nameRows);
      this.dataTable.on('column-visibility', this.nameRows);
      this.nameRows();
    }

    if (this.hasTotals || options.selection) {
      this.dataTable.on('search', this.rowsMayHaveChanged);
    }

    if (this.hasTotals) {
      this.dataTable.on('draw', this.updateTotals);
      this.dataTable.on('column-visibility', () => {
        this.totalsStale = true;
        this.updateTotals();
      });

      if (this.server === undefined) {
        this.updateTotals();
      }
    }

    if (this.hasActions || options.detail !== undefined) {
      this.tableEl.addEventListener('click', this.onClick);
    }

    if (this.hasEditor) {
      this.tableEl.addEventListener('keydown', this.onKeyDown);
    }

    this.tableEl.addEventListener('click', this.onRowEvent);
    this.tableEl.addEventListener('dblclick', this.onRowEvent);

    if (this.server !== undefined) {
      this.dataTable.on('draw', this.afterServerDraw);
    } else {
      this.dataTable.on('draw', this.lockDeleting);
      this.autoOpen();
    }
  }

  /**
   * Replaces all rows. Sorting, search and the page are kept. The table
   * keeps copies of the rows, so changing them later changes nothing.
   *
   * Without `rowId`, open rows, and the new row, are closed first, and their
   * unsaved changes are lost. Open details close too.
   *
   * With `rowId`, rows are matched by id. A row that has the same values is
   * left alone, so an open row, its unsaved changes and its detail stay. A row
   * with other values is updated, and an open row with other values closes.
   * Rows that are new are added, and rows that are missing are removed. If
   * the rows would not end up in the order you gave, everything is replaced
   * as without `rowId`.
   *
   * @throws With `server`: use `reload()`.
   * @throws If two rows have the same `rowId` value. Nothing changes then.
   */
  public setData(rows: readonly Row[]): void {
    if (this.destroyed) {
      return;
    }

    this.assertClientMode('setData');
    this.rowsMayHaveChanged();

    if (this.rowId !== undefined) {
      checkUniqueIds(rows, this.rowId, 'setData');
    }

    if (this.rowId === undefined || !this.mergeRows(rows, this.rowId)) {
      this.forgetRows();

      this.dataTable
        .clear()
        .rows.add(rows.map((row) => ({ ...row })))
        .draw(false);
    }

    this.selection?.prune();
    this.currentRow?.prune();

    this.autoOpen();
  }

  /**
   * Gives `setData` the new rows by changing only what is different, so open
   * rows and details of rows that did not change stay.
   *
   * @returns `false`, having changed nothing, if some row has no id, or if
   *   the rows would not end up in the order given.
   */
  private mergeRows(rows: readonly Row[], rowId: keyof Row & string): boolean {
    const current = this.dataTable.rows().data().toArray();
    const next = new Map<unknown, Row>();

    for (const row of rows) {
      next.set(row[rowId], row);
    }

    const kept = current.map((row) => row[rowId]).filter((id) => next.has(id));
    const keptIds = new Set(kept);
    const added = rows.filter((row) => !keptIds.has(row[rowId]));
    const order = [...kept, ...added.map((row) => row[rowId])];

    const usable = (id: unknown) => typeof id === 'string' || typeof id === 'number';

    if (
      !current.every((row) => usable(row[rowId])) ||
      !order.every(usable) ||
      order.some((id, index) => id !== rows[index]?.[rowId])
    ) {
      return false;
    }

    const same = (a: Row, b: Row) => {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);

      return [...keys].every((key) =>
        Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
      );
    };

    let changed = false;

    for (const old of current) {
      const id = old[rowId] as string | number;
      const fresh = next.get(id);

      if (fresh !== undefined && same(old, fresh)) {
        continue;
      }

      changed = true;
      this.closeSession(id);
      this.rowLines.close(id);
      this.deleting.delete(id);

      const found = this.findRow(id);

      if (fresh === undefined) {
        found?.remove();
        this.forgetRow(id);
        continue;
      }

      found?.data({ ...fresh });
      this.selection?.update(fresh);
    }

    if (added.length > 0) {
      changed = true;
      this.rememberRows(this.dataTable.rows.add(added.map((row) => ({ ...row }))), rowId);
    }

    if (changed) {
      this.autoMadeWay = this.autoMadeWay && this.sessions.size > 0;
      this.dataTable.draw(false);
    }

    return true;
  }

  /**
   * Closes a row's session without restoring its cells, for when its row is
   * about to get new data or go away. Does nothing if the row isn't open.
   */
  private closeSession(id: string | number): void {
    const session = this.sessions.get(id);

    if (session === undefined) {
      return;
    }

    session.destroy();
    this.sessions.delete(id);
    this.findRow(id)?.node()?.classList.remove('tdb-row-editing');
    this.setSaving(id, false);
  }

  /**
   * Asks the server for the page again, keeping the page, sorting and
   * search. For when something outside the table changed, like a filter.
   * Open rows close, like when the page changes.
   *
   * @throws Without `server`: use `setData()`.
   *
   * @example
   * yearSelect.addEventListener('change', () => table.reload());
   */
  public reload(): void {
    if (this.destroyed) {
      return;
    }

    if (this.server === undefined) {
      throw new Error('Tadabut: reload() is for server. Use setData() to change the rows.');
    }

    this.dataTable.draw(false);
  }

  /**
   * Every row, in the order shown. `scope` works like `totalRows`: `'all'`
   * (default), `'searched'` or `'page'`. They're copies, so changing them
   * changes nothing: use `updateRow` for that.
   *
   * With `server`, only the rows of the page, whatever the `scope`.
   *
   * @example
   * table.getData('searched'); // the rows that match the search
   */
  public getData(scope: RowScope = 'all'): Row[] {
    return this.dataTable
      .rows(rowsFor(scope))
      .data()
      .toArray()
      .map((row) => ({ ...row }));
  }

  /**
   * The row with this id, as a copy, or `undefined`. It's the saved row:
   * while a row is edited, what's typed isn't in it until Save. With
   * `server`, only rows on the page are found.
   */
  public getRow(id: string | number): Row | undefined {
    const row = this.findRow(id);

    return row === undefined ? undefined : { ...row.data() };
  }

  /**
   * The DataTables API, for anything Tadabut doesn't do itself.
   *
   * Careful: rows added or removed through it skip Tadabut, so the
   * selection, details and open rows won't know. Use `insertRow`,
   * `updateRow`, `removeRow` and `setData` for that. Its column numbers are
   * DataTables' own, so with `selection` or `detail` they count those
   * columns too, unlike the `order`, `orderFixed` and `searchCols` you give in `dataTables`.
   *
   * Its type is DataTables' own, so it follows the DataTables version you
   * have installed. A change in DataTables' types can break your build
   * without a new Tadabut version: this method is outside Tadabut's semver
   * promise.
   *
   * @example
   * table.getApi().order([2, 'desc']).draw();
   */
  public getApi(): Api<Row> {
    return this.dataTable;
  }

  /**
   * Puts one row or many in the table, without `onAdd` or the new-row form,
   * and `onAdded` doesn't fire. They go where the sorting puts them, and the
   * table stays on the page it's on. Either every row goes in, or none.
   *
   * @throws If there's no `rowId`, a row has no `rowId` value, or its id is
   *   already in the table (or twice in `rows`).
   * @throws With `server`: use `reload()`.
   *
   * @example
   * table.insertRow(rowFromServer);
   */
  public insertRow(rows: Row | readonly Row[]): void {
    if (this.destroyed) {
      return;
    }

    this.assertClientMode('insertRow');

    const rowId = this.requireRowId('insertRow');
    const list = (Array.isArray(rows) ? rows : [rows]) as readonly Row[];
    const seen = new Set<string | number>();
    const existing =
      list.length > 1
        ? new Set<unknown>(
            this.dataTable
              .rows()
              .data()
              .toArray()
              .map((row) => row[rowId]),
          )
        : undefined;

    for (const row of list) {
      const id = row[rowId];

      if (typeof id !== 'string' && typeof id !== 'number') {
        throw new Error(`Tadabut: a row given to insertRow has no "${rowId}".`);
      }

      const taken = existing === undefined ? this.findRow(id) !== undefined : existing.has(id);

      if (seen.has(id) || taken) {
        throw new Error(`Tadabut: insertRow got the id ${id}, which is already in the table.`);
      }

      seen.add(id);
    }

    this.rowsMayHaveChanged();
    this.rememberRows(this.dataTable.rows.add(list.map((row) => ({ ...row }))), rowId).draw(false);
  }

  /**
   * Replaces the row with the same id, without `onSave`, and `onSaved` doesn't
   * fire. An open detail reloads.
   *
   * @returns `false` if no row has this id, or it's being edited or deleted.
   * @throws If there's no `rowId`.
   *
   * @example
   * table.updateRow({ ...table.getRow(1), name: 'Nadia' });
   */
  public updateRow(row: Row): boolean {
    if (this.destroyed) {
      return false;
    }

    const rowId = this.requireRowId('updateRow');
    const id = row[rowId] as string | number;
    const found = this.findRow(id);

    if (found === undefined || this.sessions.has(id) || this.deleting.has(id)) {
      return false;
    }

    this.redrawRow(id, row);
    this.rowLines.reload(id);

    return true;
  }

  /**
   * Takes a row out of the table, without `onDelete` and without asking, and
   * `onDeleted` doesn't fire. Its detail closes, and it leaves the selection.
   *
   * @returns `false` if no row has this id, or it's being edited or deleted.
   * @throws If there's no `rowId`.
   * @throws With `server`: use `reload()`.
   */
  public removeRow(id: string | number): boolean {
    if (this.destroyed) {
      return false;
    }

    this.assertClientMode('removeRow');
    this.requireRowId('removeRow');

    const found = this.findRow(id);

    if (found === undefined || this.sessions.has(id) || this.deleting.has(id)) {
      return false;
    }

    this.rowsMayHaveChanged();
    found.remove().draw(false);
    this.forgetRow(id);

    return true;
  }

  /**
   * The footer's totals, by field: numbers for built-in totals (not
   * formatted, rounded like the footer), or your function's text. They count
   * the same rows as the footer. If two columns show the same field with a
   * total each, the last one wins.
   *
   * With `server`, the totals it sent, except with `totalRows: 'selected'`.
   *
   * @example
   * table.getTotals().salary; // 176651.5
   */
  public getTotals(): Partial<Record<keyof Row & string, number | string>> {
    if (this.server !== undefined && this.totalRows !== 'selected') {
      const totals: Partial<Record<keyof Row & string, number | string>> = {};

      for (const column of this.columns) {
        const value = this.server.totals[column.prop];

        if (column.total !== undefined && value !== undefined) {
          totals[column.prop] = value;
        }
      }

      return totals;
    }

    const rows = this.countedRows();
    const totals: Partial<Record<keyof Row & string, number | string>> = {};

    for (const column of this.columns) {
      const value = totalValue(column, rows);

      if (value !== undefined) {
        totals[column.prop] = value;
      }
    }

    return totals;
  }

  /**
   * A select's options. With a fixed list, that list. With an `options`
   * function, the list it last loaded in an open row, or `undefined` before
   * any row was opened. `undefined` for a column that isn't a select.
   *
   * @example
   * table.getOptions('countryId'); // [{ value: 1, label: 'Morocco' }, …]
   */
  public getOptions<Key extends keyof Row & string>(
    prop: Key,
  ): readonly SelectOption<NonNullable<Row[Key]>>[] | undefined {
    const editor = this.columns.find((column) => column.prop === prop)?.editor;

    if (editor?.type !== 'select') {
      return undefined;
    }

    const options =
      typeof editor.options === 'function' ? this.loadedOptions.get(prop) : editor.options;

    return options as readonly SelectOption<NonNullable<Row[Key]>>[] | undefined;
  }

  /**
   * Answers a refused Edit in `'single'` mode: goes to the row that is open,
   * on its page if needed, and puts the cursor in its first field.
   */
  private showOpenRow(): void {
    const [id, session] = this.sessions.entries().next().value ?? [];

    if (id === undefined || session === undefined) {
      this.newRow?.focus();
      return;
    }

    const row = this.findRow(id);
    const first = this.columns.find(
      (column) => column.editor !== undefined && !column.editor.readOnly,
    );

    if (row === undefined || first === undefined) {
      return;
    }

    if (row.node()?.isConnected !== true && this.server === undefined) {
      const position = this.dataTable
        .rows({ order: 'applied', search: 'applied' })
        .indexes()
        .toArray()
        .indexOf(row.index());
      const length = this.dataTable.page.len();

      if (position >= 0 && length > 0) {
        this.dataTable.page(Math.floor(position / length)).draw(false);
      }
    }

    session.focus(first.prop);
  }

  /**
   * Opens a row for editing.
   *
   * @param id The value of the row's `rowId` field.
   * @returns `false` if editing is off, the row doesn't exist, is already
   *   open, another row or the new row from `add()` is open in `'single'`
   *   mode, nothing is editable, the row is being deleted, it's on a page that
   *   hasn't been displayed yet, or `onEditStart` returned `false`. When
   *   `'single'` mode refuses because a row is open, the cursor goes to that
   *   row, on its page if needed.
   */
  public edit(id: string | number): boolean {
    if (this.destroyed) {
      return false;
    }

    const autoMakesWay =
      this.editing.mode === 'single' &&
      this.sessions.size === 0 &&
      this.newRowIsAuto &&
      this.newRow?.saving === false;

    const otherRowIsOpen =
      this.editing.mode === 'single' &&
      (this.sessions.size > 0 || (this.newRow !== undefined && !autoMakesWay));

    if (
      !this.editable ||
      !this.hasEditor ||
      this.sessions.has(id) ||
      otherRowIsOpen ||
      this.deleting.has(id)
    ) {
      if (
        otherRowIsOpen &&
        this.editable &&
        this.hasEditor &&
        !this.sessions.has(id) &&
        !this.deleting.has(id)
      ) {
        this.showOpenRow();
      }

      return false;
    }

    const row = this.findRow(id);

    if (row === undefined || row.node() === null) {
      return false;
    }

    if (this.onEditStart?.({ ...row.data() }) === false) {
      return false;
    }

    if (autoMakesWay) {
      this.cancelNew();
      this.autoMadeWay = true;
    }

    const rowIndex = row.index();
    const cells: EditableCell<Row>[] = [];

    this.columns.forEach((column, columnIndex) => {
      if (column.editor !== undefined) {
        const cell = this.dataTable.cell(rowIndex, this.dtIndex(columnIndex)).node();
        cells.push({ column, cell: cell as HTMLTableCellElement });
      }
    });

    const session = new EditSession(row.data(), cells, this.texts, this.rememberOptions);
    this.sessions.set(id, session);
    row.node()?.classList.add('tdb-row-editing');

    if (this.hasActions) {
      this.actionsCell(row).replaceChildren(
        ...saveCancelButtons(this.texts, this.classNames, this.icons),
      );
      this.nameRow(rowIndex);
    }

    const first = cells.find(({ column }) => !column.editor?.readOnly);

    if (first !== undefined) {
      session.focus(first.column.prop);
    }

    return true;
  }

  /**
   * Opens an empty row at the top of the table, for a new row. `defaults` are
   * its starting values. The row is only added once Save works.
   *
   * @returns `false` if editing is off, no column has an editor, a new row is
   *   already open, or a row is being edited in `'single'` mode.
   *
   * @example
   * table.add({ country: 'MA' });
   */
  public add(defaults: Partial<Row> = {}): boolean {
    return this.openNew(defaults, true);
  }

  /** Opens the new row for `autoAdd`. Does nothing without it, or when `add()` would refuse. */
  private autoOpen(focus = false): void {
    if (this.autoAdd === undefined) {
      return;
    }

    if (this.openNew({ ...this.autoAdd }, focus)) {
      this.newRowIsAuto = true;
    }
  }

  /** What `add` does, with the cursor moving only when `focus` is on. */
  private openNew(defaults: Partial<Row>, focus: boolean): boolean {
    if (
      this.destroyed ||
      !this.editable ||
      !this.hasEditor ||
      this.newRow !== undefined ||
      (this.editing.mode === 'single' && this.sessions.size > 0)
    ) {
      return false;
    }

    const newRow = new NewRow(defaults, {
      columns: this.columns,
      isVisible: (index) => this.dataTable.column(this.dtIndex(index)).visible(),
      withButtons: this.hasActions,
      texts: this.texts,
      classNames: this.classNames,
      icons: this.icons,
      leadingCells: this.offset,
      onOptions: this.rememberOptions,
    });

    this.tableEl.insertBefore(newRow.body, this.dataTable.table().body());

    if (focus) {
      newRow.focus();
    }

    this.newRow = newRow;
    this.newRowIsAuto = false;

    return true;
  }

  /** Whether a new row is open. */
  public isAdding(): boolean {
    return this.newRow !== undefined;
  }

  /**
   * The selected rows, as copies, in the order they were added. Rows the
   * search hides, or on other pages, are in it too. Always `[]` without `selection`.
   */
  public getSelected(): Row[] {
    return this.selection?.selected().map((row) => ({ ...row })) ?? [];
  }

  /** Whether a row is selected. Always `false` without `selection`. */
  public isSelected(id: string | number): boolean {
    return this.selection?.has(id) ?? false;
  }

  /**
   * Selects one row or many by id. Ids not in the table are skipped. Does
   * nothing without `selection`.
   *
   * @example
   * table.select(1);
   * table.select([1, 2]);
   */
  public select(ids: string | number | readonly (string | number)[]): void {
    if (this.destroyed) {
      return;
    }

    this.selection?.set(typeof ids === 'object' ? ids : [ids], true);
  }

  /** Unselects one row or many by id. Does nothing without `selection`. */
  public deselect(ids: string | number | readonly (string | number)[]): void {
    if (this.destroyed) {
      return;
    }

    this.selection?.set(typeof ids === 'object' ? ids : [ids], false);
  }

  /** Unselects every row. Does nothing without `selection`. */
  public clearSelection(): void {
    if (this.destroyed) {
      return;
    }

    this.selection?.clear();
  }

  /**
   * Highlights a row, like clicking it, or removes the highlight with `null`.
   * Unlike a click, it never takes the highlight off the row it's given.
   *
   * @returns `false` if no row has this id, or without `currentRow`.
   */
  public setCurrent(id: string | number | null): boolean {
    return this.destroyed ? false : (this.currentRow?.set(id) ?? false);
  }

  /** The highlighted row, as a copy, or `undefined`. Always `undefined` without `currentRow`. */
  public getCurrent(): Row | undefined {
    const row = this.currentRow?.get();

    return row === undefined ? undefined : { ...row };
  }

  /** Whether a row is the highlighted one. Always `false` without `currentRow`. */
  public isCurrent(id: string | number): boolean {
    return this.currentRow?.has(id) ?? false;
  }

  /**
   * Opens a row's detail under it. "Loading…" shows until `detail` returns.
   *
   * @returns `true` if the detail opened. `false` without `detail`, if it's
   *   open already, or if the row isn't in the table.
   *
   * @example
   * onRowClick: (row) => table.toggleDetail(row.id)
   */
  public openDetail(id: string | number): boolean {
    return this.destroyed ? false : this.rowLines.open(id);
  }

  /**
   * Closes a row's detail, and stops its load if it's still running.
   *
   * @returns `true` if the detail closed. `false` without `detail`, or if
   *   it wasn't open.
   */
  public closeDetail(id: string | number): boolean {
    return this.rowLines.close(id);
  }

  /**
   * Opens a closed detail, closes an open one, like the ▸ button.
   *
   * @returns `true` if the detail opened or closed. `false` without `detail`,
   *   or if the row isn't in the table.
   */
  public toggleDetail(id: string | number): boolean {
    return this.destroyed ? false : this.rowLines.toggle(id);
  }

  /** Whether a row's detail is open, or loading. Always `false` without `detail`. */
  public isDetailOpen(id: string | number): boolean {
    return this.rowLines.isOpen(id);
  }

  /**
   * Closes the new row and throws it away. Does nothing if there's none, or
   * while it's saving.
   */
  public cancelNew(): void {
    const newRow = this.newRow;

    if (newRow === undefined || newRow.saving) {
      return;
    }

    newRow.destroy();
    this.newRow = undefined;
  }

  /** Whether rows can be edited, added and deleted right now. */
  public isEditable(): boolean {
    return this.editable;
  }

  /**
   * Validates the new row, then calls `onAdd`. On success the row joins the
   * table, and the table shows the page it landed on. With `server`, the
   * page reloads instead, since the server decides where the row goes.
   *
   * While `onAdd` runs the row is locked. If it throws, the row stays open
   * and the error message is shown under it.
   *
   * @returns `true` once the row is added. `false` if there's no new row, a
   *   field is invalid (its error is already shown), it's already saving, or
   *   `onAdd` threw (its message is shown under the row). `false` doesn't say
   *   which: a result that does is planned for the next major version.
   * @throws If the saved row has no `rowId` value.
   * @throws If the saved row's id is already in the table. Not with `server`.
   */
  public async saveNew(): Promise<boolean> {
    const newRow = this.newRow;

    if (newRow === undefined || newRow.saving) {
      return false;
    }

    if (!newRow.validate()) {
      return false;
    }

    const row = newRow.getRow();
    const focused = document.activeElement;
    newRow.setSaving(true);

    let saved = row;

    try {
      const result = await this.onAdd?.(row);

      if (result !== undefined) {
        saved = result;
      }
    } catch (error) {
      if (this.newRow !== newRow) {
        return false;
      }

      newRow.setSaving(false);

      if (!this.editable) {
        this.cancelNew();
        return false;
      }

      newRow.showError(errorText(error, this.texts.addFailed));
      this.focusBack(focused);
      return false;
    }

    if (this.newRow !== newRow) {
      return false;
    }

    const id = this.rowId === undefined ? undefined : saved[this.rowId];

    if (typeof id !== 'string' && typeof id !== 'number') {
      newRow.setSaving(false);

      throw new Error(
        `Tadabut: the added row has no "${String(this.rowId)}". Return it from onAdd.`,
      );
    }

    if (this.server === undefined && this.findRow(id) !== undefined) {
      newRow.setSaving(false);

      throw new Error(`Tadabut: the added row has the id ${id}, which is already in the table.`);
    }

    newRow.destroy();
    this.newRow = undefined;

    if (this.server !== undefined) {
      this.focusNewRow = true;
      this.dataTable.draw(false);
      this.listeners.emit('added', { ...saved });

      return true;
    }

    this.rowsMayHaveChanged();

    const added = this.dataTable.row.add({ ...saved });
    this.rowFinder.remember(id, added.index());
    this.dataTable.draw(false);

    const position = this.dataTable
      .rows({ order: 'applied', search: 'applied' })
      .indexes()
      .toArray()
      .indexOf(added.index());

    const length = this.dataTable.page.len();

    if (position >= 0 && length > 0) {
      this.dataTable.page(Math.floor(position / length)).draw(false);
    }

    this.autoOpen(true);
    this.listeners.emit('added', { ...added.data() });

    return true;
  }

  /**
   * Closes a row and throws away its changes. Does nothing if the row isn't
   * open, or while it's saving.
   */
  public cancel(id: string | number): void {
    const session = this.sessions.get(id);

    if (session === undefined) {
      return;
    }

    if (session.saving) {
      return;
    }

    const regain = this.focusIsIn(this.findRow(id)?.node());
    session.destroy();
    this.sessions.delete(id);

    this.rowLines.clearError(id);
    this.findRow(id)?.node()?.classList.remove('tdb-row-editing');

    this.redrawRow(id);

    if (regain) {
      this.focusAction(id, 'edit');
    }

    this.giveBackAutoRow();
  }

  /** Whether a row is open for editing. */
  public isEditing(id: string | number): boolean {
    return this.sessions.has(id);
  }

  /**
   * Validates the open row, then calls `onSave`.
   *
   * Invalid fields show their errors and `onSave` isn't called. While
   * `onSave` runs the row is locked. If it throws, the row stays open and
   * the error message is shown under it. The table only changes on success.
   *
   * @returns `true` once the row is saved and closed. `false` if the row isn't
   *   open or is already saving, a field is invalid (its error is already
   *   shown), `onSave` threw (its message is shown under the row), or the row
   *   was closed while `onSave` ran. `false` doesn't say which: a result that
   *   does is planned for the next major version.
   * @throws If `onSave` returns a row with a different `rowId` value.
   */
  public async save(id: string | number): Promise<boolean> {
    const session = this.sessions.get(id);

    if (session === undefined || session.saving) {
      return false;
    }

    session.clearErrors();
    this.rowLines.clearError(id);

    const errors = session.validate();
    const [firstInvalid] = errors.keys();

    if (firstInvalid !== undefined) {
      session.showErrors(errors);
      session.focus(firstInvalid);
      return false;
    }

    const row = session.getRow();
    const focused = document.activeElement;
    this.setSaving(id, true);

    let saved = row;

    try {
      const result = await this.onSave?.(row, {
        previous: session.originalData,
      });

      if (result !== undefined) {
        saved = result;
      }
    } catch (error) {
      if (this.sessions.get(id) !== session) {
        return false;
      }

      this.setSaving(id, false);

      if (!this.editable || session.closed) {
        this.cancel(id);
      }

      this.rowLines.showError(id, errorText(error, this.texts.saveFailed));
      this.focusBack(focused);
      return false;
    }

    if (this.sessions.get(id) !== session) {
      return false;
    }

    if (this.rowId !== undefined && saved[this.rowId] !== id) {
      this.setSaving(id, false);

      throw new Error(
        `Tadabut: onSave returned a row with a different "${this.rowId}". Keep the same id.`,
      );
    }

    const regain = this.focusIsIn(this.findRow(id)?.node());
    session.destroy();
    this.sessions.delete(id);

    this.redrawRow(id, saved);
    this.findRow(id)?.node()?.classList.remove('tdb-row-editing');
    this.setSaving(id, false);

    if (regain) {
      this.focusAction(id, 'edit');
    }

    this.rowLines.reload(id);
    this.giveBackAutoRow();
    this.listeners.emit('saved', saved, { previous: session.originalData });

    return true;
  }

  /**
   * Calls `onDelete`, then removes the row. Never asks first: only the
   * Delete button does. With `server`, the page reloads instead.
   *
   * While `onDelete` runs the row is locked, even one on a page that isn't
   * shown yet: it's locked when its page is. If it throws, the row stays and
   * the error message is shown under it.
   *
   * @returns `true` once the row is removed. `false` if editing is off, the
   *   row doesn't exist, is open for editing, is already being deleted, or
   *   `onDelete` threw.
   */
  public async delete(id: string | number): Promise<boolean> {
    const row = this.findRow(id);

    if (
      this.destroyed ||
      !this.editable ||
      row === undefined ||
      this.sessions.has(id) ||
      this.deleting.has(id)
    ) {
      return false;
    }

    const data = { ...row.data() };

    this.rowLines.clearError(id);

    const token = {};
    this.deleting.set(id, token);

    this.setSaving(id, true);

    try {
      await this.onDelete?.(data);
    } catch (error) {
      if (this.deleting.get(id) !== token) {
        return false;
      }

      this.deleting.delete(id);
      this.setSaving(id, false);
      this.answerNo(id);
      this.rowLines.showError(id, errorText(error, this.texts.deleteFailed));

      return false;
    }

    if (this.deleting.get(id) !== token) {
      return false;
    }

    this.deleting.delete(id);

    if (this.server !== undefined) {
      this.selection?.forget(id);
      this.dataTable.draw(false);
      this.listeners.emit('deleted', data);

      return true;
    }

    this.rowsMayHaveChanged();
    this.findRow(id)?.remove().draw(false);
    this.forgetRow(id);

    this.listeners.emit('deleted', data);

    return true;
  }

  /**
   * Turns editing on or off. Off cancels open rows and the new row, and their
   * unsaved changes are lost. A row that is saving finishes first, and is
   * cancelled if its save fails. The buttons column hides while off.
   *
   * @example
   * table.setEditable(user.canEdit);
   */
  public setEditable(editable: boolean): void {
    if (this.destroyed || editable === this.editable) {
      return;
    }

    this.editable = editable;

    if (!editable) {
      for (const id of [...this.sessions.keys()]) {
        this.cancel(id);
      }

      this.cancelNew();
      this.forgetDeleteQuestions();
    }

    this.applyEditable();

    if (editable) {
      this.autoOpen();
    }
  }

  /**
   * Listens to an event, after the matching `on…` option and the listeners
   * added before. A listener that throws doesn't stop the others: its error
   * shows in the console.
   *
   * @returns A function that stops listening.
   *
   * @example
   * const stop = table.on('saved', (row, { previous }) => console.log(previous.name, '→', row.name));
   * stop();
   */
  public on<Name extends TadabutEventName>(
    name: Name,
    listener: TadabutListener<Row, Name>,
  ): () => void {
    return this.listeners.on(name, listener);
  }

  /** Stops a listener added with `on`. It must be the same function. */
  public off<Name extends TadabutEventName>(
    name: Name,
    listener: TadabutListener<Row, Name>,
  ): void {
    this.listeners.off(name, listener);
  }

  /** Reopens the auto row once the row that Edit opened in its place closed. */
  private giveBackAutoRow(): void {
    if (this.autoMadeWay && this.sessions.size === 0) {
      this.autoMadeWay = false;
      this.autoOpen();
    }
  }

  /**
   * Removes the table. Open rows are closed without saving. Afterwards the
   * methods that change the table do nothing, and those that answer with a
   * boolean give `false`. The ones that only read keep answering.
   */
  public destroy(): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.server?.abort();
    this.tableEl.removeEventListener('click', this.onClick);
    this.tableEl.removeEventListener('keydown', this.onKeyDown);
    this.tableEl.removeEventListener('click', this.onRowEvent);
    this.tableEl.removeEventListener('dblclick', this.onRowEvent);

    this.destroySessions();
    this.deleting.clear();
    this.selection?.destroy();
    this.rowLines.destroy();
    this.dataTable.destroy();
    this.hideLoadError();
    this.tableEl.remove();

    this.listeners.clear();
  }

  /** The `rowId`, or a thrown error naming the method that can't work without it. */
  private requireRowId(method: string): keyof Row & string {
    if (this.rowId === undefined) {
      throw new Error(`Tadabut: rowId is required with ${method}.`);
    }

    return this.rowId;
  }

  /** Tells the finder where rows that were just added are, and gives the rows back. */
  private rememberRows(added: ApiRowsMethods<Row>, rowId: keyof Row & string): ApiRowsMethods<Row> {
    const indexes = added.indexes().toArray();

    added.data().each((row, position) => {
      this.rowFinder.remember(row[rowId] as string | number, indexes[position] as number);
    });

    return added;
  }

  /** The row with this id, or `undefined`. */
  private findRow(id: string | number): ApiRowMethods<Row> | undefined {
    return this.rowFinder.find(id);
  }

  /**
   * Closes everything tied to the rows on screen, before they're replaced:
   * open rows, the new row, deletes in progress, details.
   */
  private forgetRows(): void {
    this.destroySessions();
    this.autoMadeWay = false;
    this.deleting.clear();
    this.rowLines.destroy();
    this.rowFinder.clear();
  }

  /** Forgets what was tied to one row that left the table: its detail, error, tick and highlight. */
  private forgetRow(id: string | number): void {
    this.rowFinder.forget(id);
    this.rowLines.forget(id);
    this.selection?.forget(id);
    this.currentRow?.forget(id);
  }

  /**
   * Before a server reply replaces the page. Like `forgetRows`, but a save, an
   * add or a delete that is running carries on, since the server is still
   * doing it. A saving row's inputs go away with the old cells, but its
   * session stays until `onSave` is done.
   */
  private forgetPage(): void {
    for (const [id, session] of this.sessions) {
      session.destroy();

      if (!session.saving) {
        this.sessions.delete(id);
      }
    }

    if (this.newRow?.saving === false) {
      this.newRow.destroy();
      this.newRow = undefined;
    }

    this.autoMadeWay = this.autoMadeWay && this.sessions.size > 0;
    this.rowsMayHaveChanged();
    this.rowLines.destroy();
    this.rowFinder.clear();
  }

  /**
   * Shows a row's new data, or its saved data again. With `server` only that
   * row is redrawn: a full draw would ask the server.
   */
  private redrawRow(id: string | number, data?: Row): void {
    const row = this.findRow(id);

    if (row === undefined) {
      return;
    }

    if (data === undefined) {
      row.invalidate('data');
    } else {
      this.rowsMayHaveChanged();
      row.data({ ...data });
      this.selection?.update(data);
    }

    if (this.server === undefined) {
      row.draw(data === undefined ? 'page' : false);
      return;
    }

    this.nameRow(row.index());
    this.rowLines.sync();
    this.selection?.sync();
    this.currentRow?.sync();

    if (this.hasTotals && this.totalRows === 'selected') {
      this.updateTotals();
    }
  }

  /** Puts the error line above the table, or changes its text. */
  private showLoadError(message: string): void {
    if (this.loadError === undefined) {
      this.loadError = document.createElement('div');
      this.loadError.className = 'tdb-load-error';
      this.loadError.setAttribute('role', 'alert');
      this.tableEl.before(this.loadError);
    }

    this.loadError.textContent = message;
  }

  /** Removes the error line, if any. */
  private hideLoadError(): void {
    this.loadError?.remove();
    this.loadError = undefined;
  }

  /** For the methods that change rows by hand, which can't work when the server owns them. */
  private assertClientMode(method: string): void {
    if (this.server !== undefined) {
      throw new Error(`Tadabut: ${method} doesn't work with server. Use reload().`);
    }
  }

  /** The developer's mistake, so it goes to the console, once per field. */
  private warnMissingTotal(prop: string): void {
    if (!this.warnedTotals.has(prop)) {
      this.warnedTotals.add(prop);
      console.warn(`Tadabut: the server sent no total for "${prop}".`);
    }
  }

  /**
   * Closes every open row, the new one too. Only for when the rows are about
   * to go away: cells aren't restored.
   */
  private destroySessions(): void {
    for (const session of this.sessions.values()) {
      session.destroy();
    }

    this.sessions.clear();
    this.newRow?.destroy();
    this.newRow = undefined;
  }

  /** Also works after the session is gone, so a row can always be unlocked. */
  private setSaving(id: string | number, saving: boolean): void {
    const session = this.sessions.get(id);

    if (session !== undefined) {
      session.saving = saving;
    }

    const tr = this.findRow(id)?.node();

    if (tr) {
      tr.inert = saving;
      tr.classList.toggle('tdb-row-saving', saving);
    }
  }

  /** The last cell of a row, the one with the buttons. */
  private actionsCell(row: ApiRowMethods<Row>): HTMLTableCellElement {
    return this.dataTable
      .cell(row.index(), this.dtIndex(this.columns.length))
      .node() as HTMLTableCellElement;
  }

  /**
   * What the Delete button does: asks inline, asks with the user's function,
   * or deletes right away.
   */
  private async askDelete(id: string | number): Promise<void> {
    const row = this.findRow(id);

    if (row === undefined) {
      return;
    }

    if (this.confirmDelete === false) {
      await this.delete(id);
      return;
    }

    if (this.confirmDelete !== undefined) {
      let confirmed: boolean;

      try {
        confirmed = await this.confirmDelete({ ...row.data() });
      } catch (error) {
        this.rowLines.showError(id, errorText(error, this.texts.deleteFailed));

        return;
      }

      if (confirmed) {
        await this.delete(id);
      }

      return;
    }

    const { parts, keep } = deleteQuestion(this.texts, this.classNames, this.icons);
    this.actionsCell(row).replaceChildren(...parts);
    this.nameRow(row.index());

    keep.focus();
  }

  /** Names the controls of every shown row after the row. See `nameRow`. */
  private readonly nameRows = (): void => {
    const column = this.firstVisibleColumn();

    for (const index of this.dataTable.rows({ page: 'current' }).indexes().toArray()) {
      this.nameRow(index, column);
    }
  };

  /** The position among your columns of the first one that is visible, or `-1` if none is. */
  private firstVisibleColumn(): number {
    return this.columns.findIndex((_, i) => this.dataTable.column(this.dtIndex(i)).visible());
  }

  /**
   * Names a row's checkbox and buttons after its first visible column, for
   * screen readers. Does nothing when no column of yours is visible. A
   * caller naming many rows passes the column, so it is found once.
   */
  private nameRow(index: number, column = this.firstVisibleColumn()): void {
    const row = this.dataTable.row(index).node();

    if (column === -1 || row === null) {
      return;
    }

    nameRowControls(
      row as HTMLTableRowElement,
      this.dataTable.cell(index, this.dtIndex(column)).node() as HTMLTableCellElement,
    );
  }

  /** Puts Edit and Delete back after No. */
  private keepRow(id: string | number): void {
    this.redrawRow(id);
  }

  /** No, Escape or a failed delete: Edit and Delete come back, with the focus on Delete. */
  private answerNo(id: string | number): void {
    const regain = this.focusIsIn(this.findRow(id)?.node());
    this.keepRow(id);

    if (regain) {
      this.focusAction(id, 'delete');
    }
  }

  /**
   * Whether the focus is in `element`, or was lost to the page. Only then
   * Tadabut moves it, so it never takes the focus from somewhere else.
   */
  private focusIsIn(element: Element | null | undefined): boolean {
    const active = document.activeElement;

    return active === null || active === document.body || (element?.contains(active) ?? false);
  }

  /** Puts the focus on a row's button, like its Edit button after Save. */
  private focusAction(id: string | number, action: 'edit' | 'delete'): void {
    this.findRow(id)?.node()?.querySelector<HTMLElement>(`[data-tdb-action="${action}"]`)?.focus();
  }

  /**
   * After a failed save, puts the focus back where it was before the save,
   * if that element is still there and the focus wasn't moved elsewhere.
   */
  private focusBack(focused: Element | null): void {
    if (focused instanceof HTMLElement && focused.isConnected && this.focusIsIn(null)) {
      focused.focus();
    }
  }

  /** Whether an element is the Yes or No of a "Delete this row?" that is still waiting for an answer. */
  private isInDeleteQuestion(element: Element, id: string | number): boolean {
    return (
      !this.deleting.has(id) &&
      element.closest('[data-tdb-action="confirm"], [data-tdb-action="keep"]') !== null
    );
  }

  /** Whether an element is inside the new row, or its error. */
  private isInNewRow(element: Element): boolean {
    return this.newRow?.contains(element) ?? false;
  }

  /**
   * `undefined` for rows DataTables doesn't know, like a table inside a custom
   * editor, and for the lines under a row (detail and error), which DataTables
   * maps back to their row.
   */
  private rowIdOf(element: Element): string | number | undefined {
    const tr = element.closest('tr');

    if (tr === null || this.rowId === undefined) {
      return undefined;
    }

    const row = this.dataTable.row(tr);

    return row.any() && row.node() === tr ? (row.data()[this.rowId] as string | number) : undefined;
  }

  /**
   * Handles the action buttons, the new row's too. One listener on the
   * table, because DataTables keeps replacing rows. An arrow function, so
   * `this` stays bound and `destroy` can remove it.
   */
  private readonly onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest<HTMLElement>('[data-tdb-action]');

    if (button === null) {
      return;
    }

    const action = button.dataset.tdbAction;

    if (!isButtonAction(action)) {
      return;
    }

    if (this.isInNewRow(button)) {
      if (action === 'save') {
        this.saveNew().catch(report);
      } else if (action === 'cancel') {
        this.cancelNew();
      }

      return;
    }

    const id = this.rowIdOf(button);

    if (id === undefined) {
      return;
    }

    switch (action) {
      case 'edit':
        this.edit(id);
        break;
      case 'save':
        this.save(id).catch(report);
        break;
      case 'cancel':
        this.cancel(id);
        break;
      case 'delete':
        this.askDelete(id).catch(report);
        break;
      case 'keep':
        this.answerNo(id);
        break;
      case 'confirm':
        void this.delete(id);
        break;
      case 'detail':
        this.toggleDetail(id);
        break;
    }
  };

  /**
   * Enter saves, Escape cancels, in edited rows and the new row, even on a
   * button. Escape on the "Delete this row?" buttons answers No. In a textarea
   * or an editable element, Enter types a new line, and Ctrl+Enter or
   * Cmd+Enter saves.
   */
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented) {
      return;
    }

    // NOTE: `keyCode` Safari just being a pain in the ass as always
    if (event.isComposing || event.keyCode === 229) {
      return;
    }

    if (!(event.target instanceof Element)) {
      return;
    }

    if (event.key === 'Enter' && event.target.closest('button')) {
      return;
    }

    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && typesNewLines(event.target)) {
      return;
    }

    if (this.isInNewRow(event.target)) {
      if (event.key === 'Enter') {
        event.preventDefault();

        if (!event.repeat) {
          this.saveNew().catch(report);
        }
      } else if (event.key === 'Escape') {
        event.preventDefault();
        this.cancelNew();
      }

      return;
    }

    const id = this.rowIdOf(event.target);

    if (id === undefined) {
      return;
    }

    if (!this.sessions.has(id)) {
      if (event.key === 'Escape' && this.isInDeleteQuestion(event.target, id)) {
        event.preventDefault();
        this.answerNo(id);
      }

      return;
    }

    switch (event.key) {
      case 'Enter':
        event.preventDefault();

        if (!event.repeat) {
          this.save(id).catch(report);
        }
        break;
      case 'Escape':
        event.preventDefault();
        this.cancel(id);
        break;
    }
  };

  /**
   * Says the rows, or which of them the search shows, may have changed, so the
   * next redraw counts the totals and the header's checkbox again. An arrow
   * function, so it can be passed as is.
   */
  private readonly rowsMayHaveChanged = (): void => {
    this.totalsStale = true;
    this.selection?.markHeader();
  };

  /**
   * Writes every total. Runs after each redraw, but counts the rows again
   * only if they may have changed: a search, a save, an add, a delete,
   * `setData`, a server reply or, with `'selected'`, a tick. A page or a sort
   * leaves them alone, except with `totalRows: 'page'`. Also runs when a
   * column is hidden or shown, since `Total` goes in the first column shown.
   */
  private readonly updateTotals = (): void => {
    if (!this.totalsStale && this.totalRows !== 'page') {
      return;
    }

    this.totalsStale = false;

    const fromServer = this.server !== undefined && this.totalRows !== 'selected';
    const rows = fromServer ? [] : this.countedRows();
    const labelIndex = this.firstVisibleColumn();

    this.columns.forEach((column, index) => {
      const cell = this.dataTable.column(this.dtIndex(index)).footer();

      if (column.total !== undefined && fromServer) {
        const value = this.server?.totals[column.prop];

        if (value === undefined) {
          cell.replaceChildren();
          this.warnMissingTotal(column.prop);
        } else {
          cell.replaceChildren(formatTotal(column, value));
        }
      } else if (column.total !== undefined) {
        cell.replaceChildren(totalText(column, rows));
      } else {
        cell.textContent = index === labelIndex ? this.texts.total : '';
      }
    });
  };

  /** Keeps the options a select loaded, for `getOptions`. An arrow function, so it can be passed as is. */
  private readonly rememberOptions = (
    prop: string,
    options: readonly SelectOption<unknown>[],
  ): void => {
    this.loadedOptions.set(prop, options);
  };

  /** Your column's index as DataTables counts it. */
  private dtIndex(index: number): number {
    return index + this.offset;
  }

  /** Shows or hides what editing needs, to match `editable`. */
  private applyEditable(): void {
    this.tableEl.classList.toggle('tdb-readonly', !this.editable);

    if (this.hasActions) {
      this.dataTable.column(this.dtIndex(this.columns.length)).visible(this.editable);
    }
  }

  /**
   * Puts Edit and Delete back on rows that were asking "Delete this row?", so
   * the question isn't still there when editing comes back on.
   */
  private forgetDeleteQuestions(): void {
    if (!this.hasActions) {
      return;
    }

    for (const node of this.dataTable.rows().nodes().toArray()) {
      const id = node === null ? undefined : this.rowIdOf(node);

      if (
        id !== undefined &&
        !this.deleting.has(id) &&
        node?.querySelector('.tdb-delete-question')
      ) {
        this.keepRow(id);
      }
    }
  }

  /**
   * The row a click landed on, or `undefined` if it doesn't count: buttons,
   * inputs, links, the checkbox, ▸ and buttons cells, the new row, a row
   * being edited, the header, the footer, and the lines under a row.
   */
  private clickedRow(event: MouseEvent): ApiRowMethods<Row> | undefined {
    const target = event.target;

    if (!(target instanceof Element)) {
      return undefined;
    }

    if (target.closest('button, input, select, textarea, label, a') !== null) {
      return undefined;
    }

    if (target.closest('td.tdb-select, td.tdb-detail, td.tdb-actions') !== null) {
      return undefined;
    }

    if (this.isInNewRow(target)) {
      return undefined;
    }

    const tr = target.closest('tr');

    if (tr === null || tr.classList.contains('tdb-row-editing')) {
      return undefined;
    }

    const row = this.dataTable.row(tr);

    return row.any() && row.node() === tr ? row : undefined;
  }

  /** The rows the totals count: the ticked ones with `'selected'`, otherwise the ones `totalRows` picks. */
  private countedRows(): Row[] {
    if (this.totalRows === 'selected') {
      return this.selection?.selected() ?? [];
    }

    return this.dataTable.rows(rowsFor(this.totalRows)).data().toArray();
  }

  /**
   * Row clicks and double clicks. A click also moves the highlight with
   * `currentRow`, and a double click opens the row with `editing.doubleClick`. An arrow function, so `destroy` can remove it.
   */
  private readonly onRowEvent = (event: MouseEvent): void => {
    const row = this.clickedRow(event);

    if (row === undefined) {
      return;
    }

    if (event.type === 'click') {
      if (this.currentRow !== undefined && event.detail < 2) {
        this.currentRow.toggle(row.data()[this.rowId as keyof Row] as string | number);
      }

      this.listeners.emit('rowClick', { ...row.data() }, event);
      return;
    }

    if (this.editing.doubleClick && this.rowId !== undefined) {
      this.edit(row.data()[this.rowId] as string | number);
    }

    this.listeners.emit('rowDoubleClick', { ...row.data() }, event);
  };

  /**
   * After a page is drawn without `server`: a row whose `onDelete` is still
   * running gets its lock again. DataTables builds the row of a page only when
   * it's first shown, so a row deleted from code before that had no element
   * to lock. An arrow function, so it can be passed as is.
   */
  private readonly lockDeleting = (): void => {
    for (const id of this.deleting.keys()) {
      this.setSaving(id, true);
    }
  };

  /**
   * After each reply with `server`: locks again the rows still saving or
   * being deleted, forgets the highlight if its row left, and opens the auto
   * row. An arrow function, so it can be passed as is.
   */
  private readonly afterServerDraw = (): void => {
    for (const id of [...this.sessions.keys(), ...this.deleting.keys()]) {
      this.setSaving(id, true);
    }

    this.currentRow?.prune();
    this.autoOpen(this.focusNewRow);
    this.focusNewRow = false;
  };
}

/**
 * What `extend` returns: a table class like `Tadabut`, with its own defaults.
 * Written out because TypeScript can't describe the class `extend` builds.
 */
export type TadabutClass = {
  /** Builds a table with the class's defaults under `options`. */
  new <Row extends object>(container: HTMLElement, options: TadabutOptions<Row>): Tadabut<Row>;
  /** The options every table of this class starts with. */
  readonly defaults: DefaultOptions;
  /** A new class that builds on this one's defaults. */
  extend(defaults: DefaultOptions): TadabutClass;
};

/** One `order` value, or one entry of it: both shapes fit this type. */
type OrderValue = NonNullable<DataTablesSettings['order']>;

/**
 * DataTables counts the checkbox and ▸ columns too, so column 1 from you is
 * its column 2. Moves every shape DataTables takes along: `[[index, dir]]`,
 * `[index, dir]`, `{ idx, dir }`, and lists of those. `{ name, dir }` needs
 * no change. The default sorts by your first column, as without them.
 */
function shiftOrder(
  order: DataTablesSettings['order'],
  offset: number,
): DataTablesSettings['order'] {
  if (order === undefined) {
    return [[offset, 'asc']];
  }

  if (!Array.isArray(order) || typeof order[0] === 'number') {
    return shiftOrderEntry(order, offset);
  }

  return order.map((entry) =>
    typeof entry === 'object' ? shiftOrderEntry(entry, offset) : entry,
  ) as OrderValue;
}

/**
 * `orderFixed` counted from your own columns, like `order`. It takes the same
 * shapes, or `{ pre, post }`, each holding an `order` value.
 */
function shiftOrderFixed(
  fixed: NonNullable<DataTablesSettings['orderFixed']>,
  offset: number,
): NonNullable<DataTablesSettings['orderFixed']> {
  if (!Array.isArray(fixed) && ('pre' in fixed || 'post' in fixed)) {
    return {
      ...fixed,
      ...(fixed.pre !== undefined && { pre: shiftOrder(fixed.pre, offset) as OrderValue }),
      ...(fixed.post !== undefined && { post: shiftOrder(fixed.post, offset) as OrderValue }),
    };
  }

  return shiftOrder(fixed as OrderValue, offset) as OrderValue;
}

/**
 * `searchCols` counted from your own columns: one empty entry for each column
 * Tadabut adds in front. DataTables takes `null` for "no search", though its
 * type doesn't say so.
 */
function shiftSearchCols(
  searchCols: NonNullable<DataTablesSettings['searchCols']>,
  offset: number,
): NonNullable<DataTablesSettings['searchCols']> {
  const none = Array.from({ length: offset }, () => null) as unknown as typeof searchCols;

  return [...none, ...searchCols];
}

/** Moves one entry of `order` past the checkbox and ▸ columns. */
function shiftOrderEntry(entry: OrderValue, offset: number): OrderValue {
  if (Array.isArray(entry)) {
    const [index, direction] = entry;

    return typeof index === 'number' ? ([index + offset, direction] as OrderValue) : entry;
  }

  return 'idx' in entry && entry.idx !== undefined ? { ...entry, idx: entry.idx + offset } : entry;
}

/** A textarea or an editable element, where Enter types a new line. */
function typesNewLines(target: Element): boolean {
  const field = target.closest('textarea, [contenteditable]');

  return field !== null && field.getAttribute('contenteditable') !== 'false';
}
