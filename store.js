// Saved settings, recipes and the timer's end time, kept in this browser.
// localStorage can throw (private mode, blocked storage); never let that break the page.
// Keys start with "pizza:", since every app on jfor12.github.io shares one storage area (31 Oct 2026). A value
// saved under the old, unprefixed key is copied across the first time it's read; the old key is left as it was.
const PREFIX = 'pizza:';
const scoped = key => {
  try {
    if (localStorage.getItem(PREFIX + key) === null) {
      const old = localStorage.getItem(key);
      if (old !== null) localStorage.setItem(PREFIX + key, old);
    }
  } catch {}
  return PREFIX + key;
};
export const store = {
  get(key, fallback) { try { const v = localStorage.getItem(scoped(key)); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  getRaw(key) { try { return localStorage.getItem(scoped(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(PREFIX + key, typeof value === 'string' ? value : JSON.stringify(value)); return true; } catch { return false; } },
  remove(key) { try { localStorage.removeItem(PREFIX + key); } catch {} },
};
