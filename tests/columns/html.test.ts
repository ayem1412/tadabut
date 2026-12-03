import { describe, expect, it } from 'vitest';

import { html } from '../../src/index';

describe('html', () => {
  it('keeps the HTML you wrote, and escapes the values', () => {
    const node = html`<span class="badge">${'<b>hi</b>'}</span>` as HTMLElement;

    expect(node.outerHTML).toBe('<span class="badge">&lt;b&gt;hi&lt;/b&gt;</span>');
  });

  it("doesn't let a value add an attribute inside quotes", () => {
    const node = html`<span class="bg-${'x" onclick="alert(1)'}">A</span>` as HTMLElement;

    expect(node.getAttribute('onclick')).toBeNull();
    expect(node.className).toBe('bg-x" onclick="alert(1)');
  });

  it('gives the element when there is one, and a fragment for many', () => {
    expect(html`  <i>A</i>  `).toBeInstanceOf(HTMLElement);

    const many = html`<i>A</i> <b>B</b>`;

    expect(many).toBeInstanceOf(DocumentFragment);
    expect(many.textContent).toBe('A B');
  });

  it('shows null and undefined as nothing, and other values as text', () => {
    expect(html`<i>${null}${undefined}${0}${false}</i>`.textContent).toBe('0false');
  });

  it("doesn't run what it builds", () => {
    const node = html`<img src="x" onerror="window.ranIt = true">`;

    expect((window as { ranIt?: boolean }).ranIt).toBeUndefined();
    expect(node).toBeInstanceOf(HTMLImageElement);
  });

  it('puts a nested html`` element in, not its text', () => {
    const node = html`<span>A ${html`<i class="icon"></i>`}</span>` as HTMLElement;

    expect(node.outerHTML).toBe('<span>A <i class="icon"></i></span>');
  });

  it('puts a list of elements in, in order', () => {
    const items = ['a', 'b'].map((text) => html`<li>${text}</li>`);
    const node = html`<ul>${items}</ul>` as HTMLElement;

    expect(node.outerHTML).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  it('takes a plain element, and a fragment with many', () => {
    const icon = document.createElement('b');
    icon.textContent = 'B';

    const node = html`<span>${icon} ${html`<i>A</i> <i>C</i>`}</span>` as HTMLElement;

    expect(node.outerHTML).toBe('<span><b>B</b> <i>A</i> <i>C</i></span>');
  });

  it('escapes text in a list, and keeps the elements', () => {
    const node = html`<p>${['<b>x</b>', html`<i>y</i>`]}</p>` as HTMLElement;

    expect(node.outerHTML).toBe('<p>&lt;b&gt;x&lt;/b&gt;<i>y</i></p>');
  });

  it('gives the nested element itself when it is the only child', () => {
    const inner = html`<i>A</i>`;

    expect(html`${inner}`).toBe(inner);
  });

  it("keeps a comment of yours that looks like Tadabut's own marker", () => {
    const node = html`<span><!--tdb-node-0-0-->${html`<i>A</i>`}</span>` as HTMLElement;

    expect(node.outerHTML).toBe('<span><!--tdb-node-0-0--><i>A</i></span>');
  });
});
