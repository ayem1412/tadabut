import type { Api, ApiRowMethods } from 'datatables.net';

/**
 * Finds a row by its id. DataTables can only do that by testing every row, so
 * the place each row was found is remembered. The next lookup of the same id
 * checks that place first, which costs the same however big the table is.
 */
export class RowFinder<Row extends object> {
  /** Where each id was last found, as a DataTables row index. */
  private readonly indexes = new Map<string | number, number>();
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
   * the row there still has this id, so a removed row, a reloaded page or a
   * changed id can't give the wrong row.
   */
  public find(id: string | number): ApiRowMethods<Row> | undefined {
    const rowId = this.rowId;

    if (rowId === undefined) {
      return undefined;
    }

    const known = this.indexes.get(id);

    if (known !== undefined) {
      const remembered = this.dataTable.row(known);

      if (remembered.any() && remembered.data()[rowId] === id) {
        return remembered;
      }

      this.indexes.delete(id);
    }

    const row = this.dataTable.row((_index, data) => data[rowId] === id);

    if (!row.any()) {
      return undefined;
    }

    this.indexes.set(id, row.index());

    return row;
  }

  /** Forgets every place, for when all the rows are replaced. */
  public clear(): void {
    this.indexes.clear();
  }
}
