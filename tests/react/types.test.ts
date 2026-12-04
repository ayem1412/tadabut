import { createElement, createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { Column } from '../../src/index';
import {
  Tadabut,
  TadabutDefaults,
  type TadabutHandle,
  type TadabutProps,
} from '../../src/react/index';

type Row = { id: number; name: string; city: string };

const rows: Row[] = [{ id: 1, name: 'Amina', city: 'Rabat' }];

const columns: Column<Row>[] = [
  { title: 'ID', prop: 'id' },
  { title: 'Name', prop: 'name' },
];

describe('React Tadabut types', () => {
  it('knows the row type, in props and events', () => {
    const check = () => {
      const typo: TadabutProps<Row> = {
        data: rows,
        // @ts-expect-error 'nope' is not a field of Row
        columns: [{ title: 'X', prop: 'nope' }],
        rowId: 'id',
      };
      createElement(Tadabut<Row>, typo);
      // @ts-expect-error rowId must be a field of Row
      createElement(Tadabut<Row>, { data: rows, columns, rowId: 'nope' });
      createElement(Tadabut<Row>, {
        data: rows,
        columns,
        onSaved: (row) => {
          // @ts-expect-error Row has no field 'age'
          row.age;
        },
      });
    };

    expect(check).toBeTypeOf('function');
  });

  it('gives the detail prop the row and the signal, and takes JSX', () => {
    const check = () => {
      createElement(Tadabut<Row>, {
        data: rows,
        columns,
        rowId: 'id',
        detail: async (row, { signal }) => {
          signal.addEventListener('abort', () => {});

          return createElement('p', undefined, row.city);
        },
      });
      createElement(Tadabut<Row>, {
        data: rows,
        columns,
        // @ts-expect-error the detail gets the row, which has no 'age'
        detail: (row) => createElement('p', undefined, row.age),
      });
    };

    expect(check).toBeTypeOf('function');
  });

  it('gives the handle the table methods, and only those', () => {
    const ref = createRef<TadabutHandle<Row>>();
    const check = () => {
      ref.current?.edit(1);
      ref.current?.updateRow({ id: 1, name: 'Amina', city: 'Rabat' });
      ref.current?.getApi()?.draw();
      // @ts-expect-error the data prop replaces setData
      ref.current?.setData(rows);
      // @ts-expect-error the editable prop replaces setEditable
      ref.current?.setEditable(false);
      // @ts-expect-error updateRow needs a full row
      ref.current?.updateRow({ id: 1 });
    };

    expect([ref, check]).toHaveLength(2);
  });

  it('takes only shared options in the defaults', () => {
    const check = () => {
      createElement(TadabutDefaults, { value: { editing: { mode: 'multiple' } } });
      // @ts-expect-error the columns belong to one table
      createElement(TadabutDefaults, { value: { columns: [] } });
    };

    expect(check).toBeTypeOf('function');
  });
});
