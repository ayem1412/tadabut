import { escapeHtml } from './escape';

/**
 * Builds elements from HTML you write, for `render` and `detail`. Every
 * `${…}` value is escaped, so text from the server never becomes HTML.
 * Returns the element when there's one, or a fragment holding them all.
 *
 * In `render`, the element is built for every row, not only the rows on the
 * page. On a big table, set `searchable: false` on the column and
 * `autoWidth: false` in `dataTables`.
 *
 * A value can also be an element, a fragment, another `html` template, or an
 * array of those and of text. Elements go in as they are, text is escaped.
 * An element only works where an element can go, not inside an attribute.
 *
 * Escaping doesn't protect everything:
 * - Always put attributes in quotes: `class="${x}"`, never `class=${x}`.
 *   Without quotes, a value with a space can add an attribute of its own.
 * - It doesn't check URLs: `href="${url}"` with a `javascript:` URL from the
 *   server still runs when clicked. Check the URLs you put in links yourself.
 *
 * @example
 * render: (value, row) => html`<span class="badge bg-${row.color}">${value}</span>`
 *
 * @example
 * render: (value, row) => html`<span>${value} ${row.late ? html`<i class="late"></i>` : ''}</span>`
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): Node {
  const nodes: Node[] = [];
  const call = calls++;
  const markup = strings.reduce((built, part, index) => {
    const value = index < values.length ? values[index] : '';

    return built + part + partFor(value, nodes, call);
  }, '');

  const template = document.createElement('template');
  template.innerHTML = markup.trim();

  if (nodes.length > 0) {
    putNodesBack(template.content, nodes, call);
  }

  const { childNodes } = template.content;

  return childNodes.length === 1 ? (childNodes[0] as Node) : template.content;
}

/** Counts the calls, so the markers of one call never match another's. */
let calls = 0;

/**
 * The markup for one `${…}` value: escaped text, or a comment that holds
 * the place of a node until the markup is parsed.
 */
function partFor(value: unknown, nodes: Node[], call: number): string {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => partFor(item, nodes, call)).join('');
  }

  if (value instanceof Node) {
    nodes.push(value);

    return `<!--tdb-node-${call}-${nodes.length - 1}-->`;
  }

  return escapeHtml(value === null || value === undefined ? '' : String(value));
}

/** Swaps every marker of this call for the node it was holding the place of. */
function putNodesBack(root: DocumentFragment, nodes: Node[], call: number): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const markers: Comment[] = [];

  while (walker.nextNode() !== null) {
    markers.push(walker.currentNode as Comment);
  }

  const marker = new RegExp(`^tdb-node-${call}-(\\d+)$`);

  for (const comment of markers) {
    const index = marker.exec(comment.data)?.[1];
    const node = index === undefined ? undefined : nodes[Number(index)];

    if (node !== undefined) {
      comment.replaceWith(node);
    }
  }
}
