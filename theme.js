// Light and dark theme. The saved choice is applied before first paint by the small script in index.html.
import { store } from './store.js';
import { $ } from './ui.js';

// --- Theme: the button shows the current theme; pressed means dark ------------------------------

const themeButton = $('#theme-toggle');
const isDark = () => document.documentElement.dataset.theme === 'dark'
  || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
export const syncTheme = () => {
  const dark = isDark();
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.title = dark ? 'Dark mode is on' : 'Dark mode is off';
};
themeButton.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store.set('theme', next);
  syncTheme();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', syncTheme);
