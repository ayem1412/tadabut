---
title: 'Roadmap'
description: "What's done, and what comes next."
---

What's done, and what comes next.

Done:

- [x] Project setup
- [x] Thin wrapper: typed columns, data loading, cleanup
- [x] React adapter
- [x] Inputs: text, number, date, checkbox, select
- [x] Custom editors (Select2, date pickers, …)
- [x] Row editing: save, cancel, validation errors
- [x] Chained selects
- [x] Show labels instead of raw values in cells
- [x] First release (0.1.0)
- [x] Your own classes on the table and buttons (`classNames`), and a Bootstrap 5 recipe
- [x] API reference site
- [x] Pass DataTables settings through (paging, page sizes, default order, language, extensions like Buttons), and column `width`, `visible`, `orderable`, `searchable` and `className`
- [x] Selects that also save their label in the row (`labelProp`), so the cell shows the new label after a save
- [x] Translations for Tadabut's own texts (buttons and error messages), French built in
- [x] Deleting rows, with a question first that you can replace (`confirmDelete`)
- [x] Adding new rows, at the top of the table (`add()` and `onAdd`)
- [x] Checkboxes with your own values, like `'O'` and `'N'` instead of `true` and `false`
- [x] Money inputs, formatted while typing (`12 500.00`)
- [x] Totals in the footer: sum, average, min, max, count or your own
- [x] A checkbox column to select rows, with "check all"
- [x] More events: when editing starts (and stopping it), after saving, adding and deleting, row click and double click, and double click to edit
- [x] Dates in any format (`dd/mm/yyyy`…), in the data and the cells, and sorting by the real date
- [x] Detail rows that open under a row, async and with JSX in React
- [x] Read-only, time and date-with-time inputs
- [x] Reading and changing rows from code: `getData`, `getRow`, `insertRow`, `updateRow`, `removeRow`, `getTotals`, `getOptions` and the DataTables API
- [x] Totals of the ticked rows only (`totalRows: 'selected'`)
- [x] A current row: clicking a row highlights it, one at a time, apart from the checkboxes
- [x] Turning editing on and off while the table is shown (`editable`, `setEditable`)
- [x] A new row that's always open (`autoAdd`)
- [x] Badges, links and icons in cells: `render` can return an element, built safely with `html`
- [x] Icons instead of text on the buttons (`icons`)
- [x] Shared settings for many tables (`Tadabut.extend`, `<TadabutDefaults>`)
- [x] Listening to events from anywhere (`table.on`, `table.off`)
- [x] Big tables: loading one page at a time from the server (`server`, `reload`)
- [x] A Vue component (`tadabut/vue`)

Next, roughly in this order:

- [ ] Choosing what turning editing off does: hide the buttons column or grey the buttons out, and cancel open rows or leave them open
- [ ] Choosing what clicking the current row again does: remove the highlight or keep it
- [ ] Keyboard navigation and theming
- [ ] A message under the new row when the id the user typed is already in the table, instead of only an error in the console
- [ ] Custom editors that can report their own error before saving (a `getError` method), like the number input does for text it can't read
- [ ] `required` on a checkbox meaning "must be ticked", like in HTML (for "I accept the terms"). Today it does nothing on a checkbox.
- [ ] Clearing an optional select back to empty (an empty choice at the top of the list)
- [ ] Reading 12-hour times like `1:30 PM` in time and date-with-time columns. Today they are refused: the cell shows them as they are, and the input stays empty, instead of guessing.
- [ ] Custom editors whose element is a wrapper, like Select2: a way to put `aria-invalid` and the error's `aria-describedby` on the real input inside, instead of on the wrapper
- [ ] Choosing which column names a row for screen readers (a column option like `rowName: true`). Today it is always the first visible column.
- [ ] Using Tadabut without a bundler: a guide with an import map and a CDN
- [ ] Next major version: `tooSmall` and `tooLarge` get only the limit as text, written like the input shows it, instead of the number and the text
- [ ] Next major version: `save` and `saveNew` tell why they didn't save, with a result like `'saved'`, `'invalid'`, `'failed'` or `'closed'`, instead of one `false`. Today a caller can't tell "show a toast, the server failed" from "the fields are invalid, and already shown".
- [ ] Next major version: a column option like `renderTotal`, to show a total in its own way. It gets only the total, with no row, since a total isn't a row. Today a totals `render` gets an empty object as its row.
- [ ] Next major version: check a number's `step` even when it isn't set, with `1` as the default, like the browser. Today only a `step` you set is checked.

Later: popup editing, changing many rows in one go, a jQuery adapter, Solid.js and Svelte adapters, and writing a row's name for screen readers yourself (`rowLabel: (row) => string`).
