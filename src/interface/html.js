/**
 * A tiny safe templating layer: interpolated values are escaped unless they were
 * produced by `html` or `raw`, so user-provided names never become markup.
 */
class SafeHtml {
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

export function raw(value) {
  return new SafeHtml(String(value));
}

export function html(strings, ...values) {
  let output = strings[0];
  values.forEach((value, index) => {
    output += serialize(value) + strings[index + 1];
  });
  return new SafeHtml(output);
}

export function join(items, separator) {
  return new SafeHtml(items.map(serialize).join(serialize(separator)));
}

function serialize(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join('');
  return escapeHtml(value);
}

/** Escapes a value for use inside a double-quoted CSS attribute selector. */
export function attributeSelectorValue(value) {
  return String(value).replace(/["\\]/g, '\\$&');
}

/**
 * Replaces the content of a panel while keeping keyboard focus, caret position
 * and the open/closed state of <details>, so re-rendering after every change
 * never interrupts the student.
 */
export function render(container, view) {
  const active = container.ownerDocument.activeElement;
  const focusKey = active && container.contains(active) ? active.dataset.focusKey : undefined;
  const caret = focusKey ? readCaret(active) : null;
  const openSections = new Map(
    [...container.querySelectorAll('details[data-persist]')].map((details) => [
      details.dataset.persist,
      details.open,
    ]),
  );

  container.innerHTML = String(view);

  for (const details of container.querySelectorAll('details[data-persist]')) {
    const open = openSections.get(details.dataset.persist);
    if (open !== undefined) details.open = open;
  }
  if (!focusKey) return;
  const target = container.querySelector(`[data-focus-key="${attributeSelectorValue(focusKey)}"]`);
  if (!target) return;
  target.focus({ preventScroll: true });
  if (caret && typeof target.setSelectionRange === 'function') {
    target.setSelectionRange(caret.start, caret.end);
  }
}

function readCaret(element) {
  if (!(element instanceof HTMLInputElement) || element.type !== 'text') return null;
  return { start: element.selectionStart, end: element.selectionEnd };
}
