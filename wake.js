// Keeps the screen awake in cook mode, where the browser can.
import { $, status } from './ui.js';

// --- Keep the screen awake while cooking (only where the browser supports it) ----------------

let wakeLock = null;
if ('wakeLock' in navigator) {
  const wake = $('#wake');
  $('#wake-field').hidden = false;
  const request = async () => {
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch { wake.checked = false; status('This browser wouldn’t keep the screen awake.'); }
  };
  wake.addEventListener('change', async () => {
    if (wake.checked) await request();
    else { await wakeLock?.release(); wakeLock = null; }
  });
  // The browser releases the lock when the tab is hidden; take it again on return.
  document.addEventListener('visibilitychange', () => { if (wake.checked && !wakeLock && document.visibilityState === 'visible') request(); });
}
