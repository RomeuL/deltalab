import { html } from './html.js';
import { icon } from './icons.js';

const DURATION = 5000;
const MAX_VISIBLE = 3;
const TONE_ICONS = { info: 'info', success: 'check', error: 'alert' };

/** Short, plain-language feedback; errors are announced assertively. */
export function createToaster(region) {
  function show(message, { tone = 'info', action = null } = {}) {
    const toast = region.ownerDocument.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    toast.innerHTML = String(html`${icon(TONE_ICONS[tone])}
      <p>${message}</p>
      ${action ? html`<button type="button" class="toast-action">${action.label}</button>` : ''}
      <button type="button" class="toast-close" aria-label="Fechar aviso">${icon('close')}</button>`);

    let timer = setTimeout(dismiss, DURATION);
    function dismiss() {
      clearTimeout(timer);
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 180);
    }

    toast.querySelector('.toast-close').addEventListener('click', dismiss);
    toast.querySelector('.toast-action')?.addEventListener('click', () => {
      action.run();
      dismiss();
    });
    toast.addEventListener('pointerenter', () => clearTimeout(timer));
    toast.addEventListener('pointerleave', () => {
      timer = setTimeout(dismiss, DURATION / 2);
    });

    region.append(toast);
    while (region.children.length > MAX_VISIBLE) region.firstElementChild.remove();
  }

  return {
    info: (message, options) => show(message, { ...options, tone: 'info' }),
    success: (message, options) => show(message, { ...options, tone: 'success' }),
    error: (message, options) => show(message, { ...options, tone: 'error' }),
  };
}
