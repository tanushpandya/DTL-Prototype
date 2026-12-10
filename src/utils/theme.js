/**
 * ToiletSure — Central Theme Management (Light / Dark Mode)
 * Persists preference in localStorage while respecting system preference on first visit.
 */

const THEME_STORAGE_KEY = 'toiletsure_theme';

export function getPreferredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyTheme(theme, persist = false) {
  const valid = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', valid);
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {}
  }
  updateThemeMetaColor(valid);
  return valid;
}

function updateThemeMetaColor(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#111A17' : '#193D35');
  }
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  return applyTheme(next, true);
}

export function initSystemThemeWatcher(onChange) {
  if (!window.matchMedia) return;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = e => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return; // manual choice takes priority
    } catch {}
    const next = applyTheme(e.matches ? 'dark' : 'light', false);
    if (typeof onChange === 'function') onChange(next);
  };
  if (mq.addEventListener) mq.addEventListener('change', handler);
}
