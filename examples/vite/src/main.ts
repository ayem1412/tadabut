import 'datatables.net-dt';
import 'datatables.net-dt/css';
import { type Column, Tadabut } from 'tadabut';
import './style.css';

type Employee = {
  id: number;
  name: string;
  age: number;
  salary: number;
  hiredAt: string;
  active: boolean;
};

const employees: Employee[] = [
  { id: 1, name: 'Amina', age: 29, salary: 12000, hiredAt: '2024-01-05', active: true },
  { id: 2, name: 'Omar', age: 41, salary: 18500, hiredAt: '2021-09-20', active: false },
  { id: 3, name: 'Youssef', age: 35, salary: 15750, hiredAt: '2023-03-14', active: true },
];

const columns: Column<Employee>[] = [
  { prop: 'name', title: 'Name', editor: { type: 'text', required: true } },
  { prop: 'age', title: 'Age', editor: { type: 'number', min: 18, max: 70 } },
  {
    prop: 'salary',
    title: 'Salary',
    className: 'dt-right',
    editor: { type: 'money', min: 0 },
    total: 'sum',
  },
  { prop: 'hiredAt', title: 'Hired', editor: { type: 'date', display: 'dd/mm/yyyy' } },
  {
    prop: 'active',
    title: 'Active',
    render: (value) => (value ? 'Yes' : 'No'),
    editor: { type: 'checkbox' },
  },
];

const container = document.querySelector<HTMLElement>('#employees');
const log = document.querySelector<HTMLElement>('#log');

if (container === null || log === null) {
  throw new Error('The page is missing #employees or #log.');
}

/** Pretends to save to a server, so the example needs no backend. */
async function saveEmployee(row: Employee): Promise<Employee> {
  await new Promise((done) => setTimeout(done, 400));

  return row;
}

const table = new Tadabut<Employee>(container, {
  data: employees,
  rowId: 'id',
  columns,
  onSave: saveEmployee,
  onSaved: (row) => {
    log.textContent = `Saved ${row.name}.`;
  },
  onDelete: async () => undefined,
  onDeleted: (row) => {
    log.textContent = `Deleted ${row.name}.`;
  },
});

document.querySelector('#add')?.addEventListener('click', () => table.add());
