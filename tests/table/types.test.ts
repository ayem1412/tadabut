import { describe, expect, it } from 'vitest';

import {
  type DefaultOptions,
  type DetailContent,
  type ServerFunction,
  type ServerRequest,
  type ServerResponse,
  Tadabut,
  type TadabutListener,
  type TadabutOptions,
} from '../../src/index';

type Row = {
  id: number;
  name: string;
  salary: number;
  hiredAt: string;
};

const row: Row = { id: 1, name: 'Amina', salary: 1200, hiredAt: '2026-01-01' };

declare const table: Tadabut<Row>;

describe('event types', () => {
  it('accepts the event names, and nothing else', () => {
    const check = () => {
      const stop = table.on('saved', () => {});
      stop();
      table.off('saved', () => {});
      // @ts-expect-error 'saevd' is not an event
      table.on('saevd', () => {});
      // @ts-expect-error 'saevd' is not an event
      table.off('saevd', () => {});
    };

    expect(check).toBeTypeOf('function');
  });

  it('gives each listener the arguments of its event', () => {
    const check = () => {
      table.on('saved', (saved, context) => {
        saved.name.toUpperCase();
        context.previous.salary.toFixed();
        // @ts-expect-error Row has no field 'nope'
        saved.nope;
      });
      table.on('select', (rows) => rows.map((each) => each.name));
      table.on('currentChange', (current) => current?.name);
      table.on('rowClick', (clicked, event) => `${clicked.name}${event.clientX}`);
      table.on('rowDoubleClick', (clicked, event) => `${clicked.name}${event.detail}`);
      table.on('added', (added) => added.name);
      table.on('deleted', (deleted) => deleted.name);
    };

    expect(check).toBeTypeOf('function');
  });

  it('rejects a listener whose arguments do not fit the event', () => {
    const check = () => {
      // @ts-expect-error 'select' gives the rows as a list
      table.on('select', (single: Row) => single.name);
      // @ts-expect-error 'saved' gives the save context, not an event
      table.on('saved', (saved: Row, event: MouseEvent) => `${saved.name}${event.clientX}`);
      // @ts-expect-error 'currentChange' can give null
      table.on('currentChange', (current: Row) => current.name);
    };

    expect(check).toBeTypeOf('function');
  });

  it('types a listener written on its own', () => {
    const saved: TadabutListener<Row, 'saved'> = (changed, context) => {
      expect(changed.name).toBe(context.previous.name);
    };
    const check = () => {
      // @ts-expect-error 'saved' gives two arguments, not three
      const extra: TadabutListener<Row, 'saved'> = (one, two, three) => [one, two, three];

      return extra;
    };

    expect([saved, check]).toHaveLength(2);
  });
});

describe('server types', () => {
  it('gives the request the row fields, and takes rows of the row type', () => {
    const server: ServerFunction<Row> = async (request, { signal }) => {
      const params = new URLSearchParams({
        start: String(request.start),
        length: String(request.length),
        search: request.search,
        stopped: String(signal.aborted),
      });
      const sort = request.order[0];

      if (sort !== undefined) {
        params.set(sort.prop, sort.dir);
      }

      return { rows: [row], count: 1, countAll: 1, totals: { salary: 1200 } };
    };

    expect(server).toBeTypeOf('function');
  });

  it('types order[].prop as a field of the row', () => {
    const request: ServerRequest<Row> = {
      start: 0,
      length: 10,
      // @ts-expect-error 'nmae' is not a field of Row
      order: [{ prop: 'nmae', dir: 'asc' }],
      search: '',
    };
    const wrongDir: ServerRequest<Row> = {
      start: 0,
      length: 10,
      // @ts-expect-error 'up' is not a direction
      order: [{ prop: 'name', dir: 'up' }],
      search: '',
    };

    expect([request.order, wrongDir.order]).toHaveLength(2);
  });

  it('rejects a reply whose rows are not full rows', () => {
    const reply: ServerResponse<Row> = {
      // @ts-expect-error a reply holds full rows
      rows: [{ id: 1 }],
      count: 1,
    };
    const wrongTotals: ServerResponse<Row> = {
      rows: [row],
      count: 1,
      // @ts-expect-error 'nmae' is not a field of Row
      totals: { nmae: 1 },
    };

    expect([reply.rows, wrongTotals.rows]).toHaveLength(2);
  });

  it('rejects a server function that returns the wrong rows', () => {
    // @ts-expect-error the rows must be rows of the table
    const server: ServerFunction<Row> = async () => ({ rows: [{ id: 1 }], count: 1 });

    expect(server).toBeTypeOf('function');
  });
});

describe('detail types', () => {
  it('gives detail the row and the signal, and takes a node or text', () => {
    const options: TadabutOptions<Row> = {
      data: [],
      columns: [],
      rowId: 'id',
      detail: async (detailRow, { signal }) => {
        signal.addEventListener('abort', () => {});

        return detailRow.name;
      },
    };
    const node: TadabutOptions<Row> = {
      data: [],
      columns: [],
      detail: () => document.createElement('ul'),
    };

    expect([options.detail, node.detail]).toHaveLength(2);
  });

  it('rejects a detail that returns something else', () => {
    const options: TadabutOptions<Row> = {
      data: [],
      columns: [],
      // @ts-expect-error a number is not a node or text
      detail: () => 42,
    };

    expect(options.detail).toBeTypeOf('function');
  });

  it('accepts a node or text as the detail content, and nothing else', () => {
    const element: DetailContent = document.createElement('div');
    const text: DetailContent = 'Loading…';
    // @ts-expect-error a number is not a node or text
    const number: DetailContent = 42;

    expect([element, text, number]).toHaveLength(3);
  });
});

describe('icon types', () => {
  it('accepts the known buttons, and nothing else', () => {
    const options: TadabutOptions<Row> = {
      data: [],
      columns: [],
      icons: { edit: '✏️', delete: '🗑️', save: '✔', cancel: '✖', showDetail: '▸' },
    };
    const typo: TadabutOptions<Row> = {
      data: [],
      columns: [],
      // @ts-expect-error 'edti' is not a button
      icons: { edti: '✏️' },
    };
    const wrongType: TadabutOptions<Row> = {
      data: [],
      columns: [],
      // @ts-expect-error an icon is a string
      icons: { edit: 1 },
    };

    expect([options.icons, typo.icons, wrongType.icons]).toHaveLength(3);
  });
});

describe('shared option types', () => {
  it('accepts the options that do not depend on the rows', () => {
    const defaults: DefaultOptions = {
      texts: { save: 'Valider' },
      editing: { mode: 'multiple' },
      confirmDelete: false,
      selection: { checkAll: 'page' },
    };
    const Shared = Tadabut.extend(defaults);

    expect(Shared.defaults.editing?.mode).toBe('multiple');
  });

  it('rejects the options that need the rows', () => {
    // @ts-expect-error the columns belong to one table
    const columns: DefaultOptions = { columns: [] };
    // @ts-expect-error a confirmDelete function would need the row
    const asked: DefaultOptions = { confirmDelete: () => true };
    // @ts-expect-error 'sve' is not a text
    const typo: DefaultOptions = { texts: { sve: 'x' } };

    expect([columns, asked, typo]).toHaveLength(3);
  });
});

describe('row method types', () => {
  it('takes full rows in insertRow and updateRow', () => {
    const check = () => {
      table.insertRow(row);
      table.insertRow([row, row]);
      table.updateRow(row);
      // @ts-expect-error insertRow needs a full row
      table.insertRow({ id: 2 });
      // @ts-expect-error updateRow needs a full row
      table.updateRow({ id: 1 });
      // @ts-expect-error an id is not a row
      table.insertRow(2);
      // @ts-expect-error removeRow takes the id, not the row
      table.removeRow(row);
    };

    expect(check).toBeTypeOf('function');
  });
});
