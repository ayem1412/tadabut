# Security

## Supported versions

Only the latest minor version of Tadabut gets security fixes.

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately on GitHub instead:
[Report a vulnerability](https://github.com/ayem1412/tadabut/security/advisories/new).

Say what the problem is, how to reproduce it, and which version you used. You'll get an answer
within a week. Once a fix is released, the advisory is published with credit to you, unless you
prefer not to be named.

## What counts

Tadabut puts data in the page, so the most likely problem is text from a user or a server ending
up as HTML (cross-site scripting). Tadabut never does that by itself: cells, errors and labels are
set as text, and the `html` tag escapes every value. A way around that is a security problem.

Not a security problem in Tadabut:

- HTML you build yourself with `innerHTML` in a `render`, a `detail` or a custom editor.
- A `javascript:` URL you put in an `href` with `html` (the [docs](https://ayem1412.github.io/tadabut/columns/) say to check URLs yourself).
- Problems in DataTables itself. Report those to the DataTables team.
