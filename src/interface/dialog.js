import { html } from './html.js';
import { icon } from './icons.js';

/**
 * Opens a native modal <dialog> (focus trap and Esc for free) and resolves with
 * the button pressed and the form data. `validate` may keep it open with a message.
 */
export function openDialog({ title, content, actions, validate = () => null, className = '' }) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = `dialog ${className}`;
    dialog.setAttribute('aria-labelledby', 'dialog-title');
    dialog.innerHTML = String(html`<form method="dialog" class="dialog-form" novalidate>
      <header class="dialog-head">
        <h2 id="dialog-title">${title}</h2>
        <button type="submit" value="cancel" class="icon-button" aria-label="Fechar" formnovalidate>${icon('close')}</button>
      </header>
      <div class="dialog-body">${content}</div>
      <p class="dialog-error" role="alert" hidden></p>
      <footer class="dialog-actions">
        ${actions.map(
          (action) =>
            html`<button type="submit" value="${action.value}" class="button ${action.variant ?? ''}">${action.label}</button>`,
        )}
      </footer>
    </form>`);

    const form = dialog.querySelector('form');
    const error = dialog.querySelector('.dialog-error');
    form.addEventListener('submit', (event) => {
      if (event.submitter?.value === 'cancel') return;
      const message = validate(new FormData(form), event.submitter?.value);
      if (!message) return;
      event.preventDefault();
      error.textContent = message;
      error.hidden = false;
    });
    dialog.addEventListener('close', () => {
      resolve({ value: dialog.returnValue || 'cancel', data: new FormData(form) });
      dialog.remove();
    });

    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('[autofocus]')?.focus();
  });
}
