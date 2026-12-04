import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EditSession } from '../../src/editing/session';
import type { Column, SelectOption } from '../../src/index';
import { type } from '../helpers';

type Row = { id: number; postalCode: string; cityId: number | null };

const row: Row = { id: 1, postalCode: '20250', cityId: 100 };

const cities: SelectOption<number>[] = [
  { value: 100, label: 'Casablanca' },
  { value: 101, label: 'Mohammedia' },
];

function setup() {
  const loads: Row[] = [];

  const columns: Column<Row>[] = [
    { title: 'ID', prop: 'id' },
    { title: 'Postal code', prop: 'postalCode', editor: { type: 'text' } },
    {
      title: 'City',
      prop: 'cityId',
      editor: {
        type: 'select',
        dependsOn: 'postalCode',
        options: (loadRow) => {
          loads.push(loadRow);
          return cities;
        },
      },
    },
  ];

  const cells = columns.map((column) => ({ column, cell: document.createElement('td') }));

  for (const { cell } of cells) {
    document.body.appendChild(cell);
  }

  const session = new EditSession(row, cells);
  const postalCode = cells[1]?.cell.querySelector('input') as HTMLInputElement;
  const city = cells[2]?.cell.querySelector('select') as HTMLSelectElement;

  return { session, loads, postalCode, city };
}

async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(300);
}

describe('a select under a text field', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits for the typing to stop, then clears and reloads once', async () => {
    const { loads, postalCode, city } = setup();
    await vi.advanceTimersByTimeAsync(0);
    expect(loads).toHaveLength(1);

    for (const text of ['2', '20', '202', '2025', '20251']) {
      type(postalCode, text);
      await vi.advanceTimersByTimeAsync(50);
    }

    expect(loads).toHaveLength(1);
    expect(city.selectedOptions[0]?.textContent).toBe('Casablanca');

    await settle();

    expect(loads).toHaveLength(2);
    expect(loads[1]?.cityId).toBeNull();
    expect(loads[1]?.postalCode).toBe('20251');
  });

  it('keeps the picked city when the typing ends where it started', async () => {
    const { loads, postalCode, session } = setup();
    await vi.advanceTimersByTimeAsync(0);

    type(postalCode, '2025');
    type(postalCode, '20250');
    await settle();

    expect(loads).toHaveLength(1);
    expect(session.getRow().cityId).toBe(100);
  });

  it('reloads again for the next change after the first one', async () => {
    const { loads, postalCode } = setup();
    await vi.advanceTimersByTimeAsync(0);

    type(postalCode, '20251');
    await settle();
    type(postalCode, '20250');
    await settle();

    expect(loads).toHaveLength(3);
  });

  it('does not wait when the row is read, so a save sees the cleared city', async () => {
    const { session, loads, postalCode } = setup();
    await vi.advanceTimersByTimeAsync(0);

    type(postalCode, '20251');
    const saved = session.getRow();

    expect(saved.postalCode).toBe('20251');
    expect(saved.cityId).toBeNull();
    expect(loads).toHaveLength(2);

    await settle();

    expect(loads).toHaveLength(2);
  });

  it('does not wait when the row is validated', async () => {
    const { session, loads, postalCode } = setup();
    await vi.advanceTimersByTimeAsync(0);

    type(postalCode, '20251');
    session.validate();

    expect(loads).toHaveLength(2);
  });

  it('stops waiting when the session is destroyed', async () => {
    const { session, loads, postalCode } = setup();
    await vi.advanceTimersByTimeAsync(0);

    type(postalCode, '20251');
    session.destroy();
    await settle();

    expect(loads).toHaveLength(1);
  });
});
