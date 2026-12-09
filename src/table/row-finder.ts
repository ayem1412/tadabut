import type { Api, ApiRowMethods } from 'datatables.net';

/** Asking for at least 1 row in this many counts as many, see `findMany`. */
const BULK = 20;

/**
 * Finds a row by its id. The first lookup reads the table once and remembers
 * where every row is, so each lookup after that costs the same however big
 * the table is. Rows that come and go through Tadabut are kept in the map
 * with `remember` and `forget`.
 */
export class RowFinder<Row extends object> {
  /** Where each id is, as a DataTables row index. */
  private readonly indexes = new Map<string | number, number>();
  /** Whether `indexes` was read from the table, and is still believed. */
  private built = false;
  /** The table. */
  private readonly dataTable: Api<Row>;
  /** The field that identifies a row. Without it, nothing is found. */
  private readonly rowId: (keyof Row & string) | undefined;

  /** Starts with nothing remembered. */
  public constructor(dataTable: Api<Row>, rowId: (keyof Row & string) | undefined) {
    this.dataTable = dataTable;
    this.rowId = rowId;
  }

  /**
   * The row with this id, or `undefined`. A remembered place is only used if
   * the row there still has this id. If the rows changed without telling the
   * finder (through `getApi()`), it reads the table again.
   */
  public find(id: string | number): ApiRowMethods<Row> | undefined {
    if (this.rowId === undefined) {
      return undefined;
    }

    const known = this.known(this.rowId, id);

    if (known !== undefined || this.upToDate()) {
      return known;
    }

    this.build(this.rowId);

    return this.known(this.rowId, id);
  }

  /**
   * Several rows at once, with where each is, skipping ids that aren't in the
   * table, in no set order. For a few rows it asks DataTables for just those.
   * For many, one pass over the table is cheaper than asking row by row.
   * `retry` is for itself: it reads the table again once if a place was wrong.
   */
  public findMany(ids: readonly (string | number)[], retry = true): { index: number; data: Row }[] {
    const rowId = this.rowId;

    if (rowId === undefined) {
      return [];
    }

    let all = this.upToDate() ? undefined : this.build(rowId);

    const wanted = ids.flatMap((id) => {
      const index = this.indexes.get(id);

      return index === undefined ? [] : [{ id, index }];
    });

    if (wanted.length === 0) {
      return [];
    }

    if (wanted.length * BULK >= this.indexes.size) {
      all ??= this.build(rowId);
      const asked = new Set(ids);

      return all.filter(({ data }) => asked.has(data[rowId] as string | number));
    }

    const byId = new Map<unknown, Row>();

    for (const data of this.dataTable
      .rows(wanted.map((row) => row.index))
      .data()
      .toArray()) {
      byId.set(data[rowId], data);
    }

    const found = wanted.flatMap(({ id, index }) => {
      const data = byId.get(id);

      return data === undefined ? [] : [{ index, data }];
    });

    if (found.length !== wanted.length && retry) {
      this.built = false;

      return this.findMany(ids, false);
    }

    return found;
  }

  /** Remembers where a row that was just added is. */
  public remember(id: string | number, index: number): void {
    if (this.built) {
      this.indexes.set(id, index);
    }
  }

  /** Forgets a row that was just removed. */
  public forget(id: string | number): void {
    this.indexes.delete(id);
  }

  /** Forgets every place, for when all the rows are replaced. */
  public clear(): void {
    this.indexes.clear();
    this.built = false;
  }

  /** The row remembered for this id, if it still has this id. */
  private known(rowId: keyof Row & string, id: string | number): ApiRowMethods<Row> | undefined {
    const index = this.indexes.get(id);

    if (index === undefined) {
      return undefined;
    }

    const row = this.dataTable.row(index);

    if (row.any() && row.data()[rowId] === id) {
      return row;
    }

    this.built = false;

    return undefined;
  }

  /**
   * Whether the places can be trusted: they were read, no remembered row was
   * wrong, and there are as many as DataTables has rows. With `server`, the
   * page is read again on every reply, so only the first two count.
   */
  private upToDate(): boolean {
    if (!this.built) {
      return false;
    }

    const info = this.dataTable.page.info();

    return info.serverSide || info.recordsTotal === this.indexes.size;
  }

  /** Reads where every row is, and gives every row back with its place. */
  private build(rowId: keyof Row & string): { index: number; data: Row }[] {
    const rows = this.dataTable.rows();
    const indexes = rows.indexes().toArray();

    const all: { index: number; data: Row }[] = [];

    this.indexes.clear();

    rows
      .data()
      .toArray()
      .forEach((data, position) => {
        const id = data[rowId];
        const index = indexes[position];

        if (index === undefined) {
          return;
        }

        all.push({ index, data });

        if (typeof id === 'string' || typeof id === 'number') {
          this.indexes.set(id, index);
        }
      });

    this.built = true;

    return all;
  }
}
