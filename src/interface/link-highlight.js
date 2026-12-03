import { attributeSelectorValue } from './html.js';

/**
 * Cross-highlighting between views (cap. 3.1): hovering or focusing anything
 * tagged with data-link="pair:… state:…" lights up every element sharing a key —
 * the edge in the diagram, the cell of the table, the pair in Q × Σ and δ.
 */
export function createLinkHighlighter(root) {
  let keys = [];
  let marked = [];

  function clear() {
    for (const element of marked) element.classList.remove('is-linked');
    marked = [];
  }

  function apply() {
    clear();
    if (keys.length === 0) return;
    const selector = keys.map((key) => `[data-link~="${attributeSelectorValue(key)}"]`).join(',');
    marked = [...root.querySelectorAll(selector)];
    for (const element of marked) element.classList.add('is-linked');
  }

  function follow(event) {
    const source = event.target.closest?.('[data-link]');
    const next = source ? source.dataset.link.split(' ').filter(Boolean) : [];
    if (next.join(' ') === keys.join(' ')) return;
    keys = next;
    apply();
  }

  function reset() {
    keys = [];
    clear();
  }

  root.addEventListener('pointerover', follow);
  root.addEventListener('focusin', follow);
  root.addEventListener('pointerleave', reset);

  return {
    /** Re-applies the current keys after a panel re-rendered. */
    refresh: apply,
    destroy() {
      root.removeEventListener('pointerover', follow);
      root.removeEventListener('focusin', follow);
      root.removeEventListener('pointerleave', reset);
    },
  };
}
