<!--
The title of this pull request becomes the commit on master, and release-please reads it
to pick the next version. Write it as a Conventional Commit:

  fix: keep the cursor after the point in the money input      -> patch
  feat: add an empty choice to optional selects                -> minor
  feat!: make save() return why it didn't save                 -> major
  docs: … / test: … / refactor: … / perf: … / chore: … / ci: … -> no release
-->

## What and why

<!-- What changes for someone using Tadabut, and why. A few sentences. -->

Closes #<!-- issue number, or write "no issue" -->

## Type of change

- [ ] `fix`: a bug fix (patch)
- [ ] `feat`: a new feature (minor)
- [ ] `feat!`: a breaking change (major). Say below what users must change.
- [ ] `docs`, `test`, `refactor`, `perf`, `chore` or `ci`: no release

## Breaking changes

<!-- Only for feat!. What users must change, with a before and after. Delete otherwise. -->

## How I tested it

<!--
The tests you added, and how you tried it by hand. For example:
"tests/editors/money.test.ts: typing '.' then '5' gives 0.5. Fails on master, passes here.
Tried on the Bootstrap page of the playground, in Firefox and Chrome."
-->

## Checklist

Tests

- [ ] I wrote the tests first, in the `tests/` folder that matches `src/`, and they test like a user (type, click, check the page).
- [ ] I checked that the new tests fail without my change.
- [ ] New public types have type tests with `// @ts-expect-error`.

Code

- [ ] Every property and function I added has a short JSDoc, private ones too.
- [ ] New visible text is in `src/texts/texts.ts` and in every language file.
- [ ] No user or server text goes into the page as HTML.
- [ ] No `any`, no enums, and each `as` has a reason.
- [ ] Nothing here comes from DataTables Editor.

Docs and release

- [ ] The guide in `docs/src/content/docs/` is updated, if users will notice the change.
- [ ] The README is only changed for installation, the quick start, or a new guide.
- [ ] I didn't change `version` in `package.json` or `CHANGELOG.md`.

If you can see it

- [ ] I tried it in the playground (`pnpm dev`).
- [ ] Screenshots or a short video are below.

## Screenshots

<!-- Before and after, for anything you can see. Delete otherwise. -->
