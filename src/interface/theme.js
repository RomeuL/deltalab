import { html } from './html.js';
import { icon } from './icons.js';

const STORAGE_KEY = 'deltalab:theme';
const THEMES = ['system', 'light', 'dark'];
const THEME_INFO = {
  system: { label: 'Tema do sistema', icon: 'monitor' },
  light: { label: 'Tema claro', icon: 'sun' },
  dark: { label: 'Tema escuro', icon: 'moon' },
};

export function readTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(saved) ? saved : 'system';
  } catch (error) {
    console.warn('Preferência de tema indisponível.', error);
    return 'system';
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch (error) {
    console.warn('Não foi possível guardar a preferência de tema.', error);
  }
}

export function themeButton() {
  const theme = readTheme();
  return html`<button type="button" class="icon-button" data-theme-toggle
    aria-label="${THEME_INFO[theme].label}. Clique para alternar." title="${THEME_INFO[theme].label}">
    ${icon(THEME_INFO[theme].icon)}</button>`;
}

/** Cycles system → light → dark and updates every toggle; returns the unbind function. */
export function bindThemeToggle(root) {
  function onClick(event) {
    if (!event.target.closest('[data-theme-toggle]')) return;
    const next = THEMES[(THEMES.indexOf(readTheme()) + 1) % THEMES.length];
    saveTheme(next);
    document.documentElement.dataset.theme = next;
    for (const toggle of root.querySelectorAll('[data-theme-toggle]')) {
      toggle.outerHTML = String(themeButton());
    }
    root.querySelector('[data-theme-toggle]')?.focus();
  }
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
