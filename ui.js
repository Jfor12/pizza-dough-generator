// Small page helpers shared by app.js and the modules beside it: finding an element, the status line, and the
// sheets (timer, saved recipes) that open from the header.
export const $ = sel => document.querySelector(sel);

// A short message under the recipe's buttons, cleared after four seconds.
export const status = msg => { $('#status').textContent = msg; setTimeout(() => { if ($('#status').textContent === msg) $('#status').textContent = ''; }, 4000); };

// --- Timer and saved recipes open as sheets from the header --------------------------------------

export function openSheet(id) {
  const sheet = $(id);
  if (!sheet.open) sheet.showModal();
}
for (const sheet of document.querySelectorAll('dialog.sheet')) {
  // A tap on the dimmed backdrop closes the sheet.
  sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
}
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$('#open-timer').addEventListener('click', () => openSheet('#timer-sheet'));
$('#open-saved').addEventListener('click', () => openSheet('#saved-sheet'));
$('#save-open').addEventListener('click', () => { openSheet('#saved-sheet'); $('#save-name').focus(); });
