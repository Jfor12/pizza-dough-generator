// The dough timer: presets from the recipe's timed steps, a custom time, and an end time that survives reloads.
import { duration } from './method.js';
import { store } from './store.js';
import { $, status, openSheet } from './ui.js';

export const TIMER_NAMES = { poolish: 'Poolish', rest: 'Rest', fold: 'Stretch and fold', 'first-rise': 'First rise', 'cold-rise': 'Cold rise', proof: 'Proof', preheat: 'Preheat' };

// --- Timer (end time kept in localStorage, so it survives reloads) ------------------------

let tick = null;
const fmt = ms => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map(n => String(n).padStart(2, '0')).join(':');
};
const timerLabel = () => store.getRaw('timerLabel') || '';

function showRunning(running) {
  $('#timer-stop').hidden = !running;
  $('#timer-pill').hidden = !running;
  $('#top-timer-time').hidden = !running;
  $('#open-timer-label').className = running ? 'vh' : 'top__icon-label';
  document.documentElement.classList.toggle('timer-running', running);
}

function finishTimer(silent = false) {
  clearInterval(tick); tick = null;
  const label = timerLabel();
  store.remove('timerEndTime');
  store.remove('timerLabel');
  $('#timer-display').textContent = '00:00:00';
  showRunning(false);
  document.title = document.title.replace(/^\(\d.*?\) |^Dough ready! /, '');
  if (silent) return;
  $('#timer-status').textContent = `Time’s up${label ? ` (${label.toLowerCase()})` : ''}: your dough is ready for the next step.`;
  document.title = `Dough ready! ${document.title}`;
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('Pizza Dough Generator', { body: `${label ? `${label}: ` : ''}your dough is ready for the next step.`, icon: 'favicon.svg' }); } catch {}
  }
}

function runTimer(end) {
  clearInterval(tick);
  showRunning(true);
  const update = () => {
    const left = end - Date.now();
    if (left <= 0) return finishTimer();
    const text = fmt(left);
    $('#timer-display').textContent = text;
    $('#timer-pill-time').textContent = text;
    $('#top-timer-time').textContent = text;
    document.title = `(${text}) ${document.title.replace(/^\(\d.*?\) |^Dough ready! /, '')}`;
  };
  update();
  tick = setInterval(update, 1000);
}

const endsAt = end => new Date(end).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });

export function startTimer(minutes, label = '') {
  const end = Date.now() + minutes * 60000;
  store.set('timerEndTime', String(end));
  if (label) store.set('timerLabel', label); else store.remove('timerLabel');
  $('#timer-status').textContent = `${label ? `${label}: running` : 'Running'}. Ends at ${endsAt(end)}.`;
  runTimer(end);
  status(`${label || 'Timer'} started: ${duration(minutes)}.`);
}

function stopTimer() {
  finishTimer(true);
  $('#timer-status').textContent = 'Timer stopped.';
  status('Timer stopped.');
}

// One preset per timed step of the current recipe.
let steps = [];
export function renderPresets(recipeSteps) {
  steps = recipeSteps;
  $('#timer-presets').innerHTML = steps.filter(st => st.timer).map(st => `<button type="button" class="button" data-timer="${st.id}">${TIMER_NAMES[st.timer.name]} <span class="presets__time">${duration(st.timer.minutes)}</span></button>`).join('');
}
$('#timer-presets').addEventListener('click', event => {
  const button = event.target.closest('[data-timer]');
  if (!button) return;
  const st = steps.find(x => x.id === button.dataset.timer);
  startTimer(st.timer.minutes, TIMER_NAMES[st.timer.name]);
});
$('#timer-form').addEventListener('submit', event => {
  event.preventDefault();
  const minutes = (Number($('#timer-hours').value) || 0) * 60 + (Number($('#timer-minutes').value) || 0);
  if (minutes < 1 || minutes > 72 * 60) { $('#timer-status').textContent = 'Choose between 1 minute and 72 hours.'; return; }
  startTimer(minutes);
});
$('#timer-stop').addEventListener('click', () => { stopTimer(); $('#timer-presets button')?.focus(); });
$('#timer-pill').addEventListener('click', () => openSheet('#timer-sheet'));

if ('Notification' in window && Notification.permission === 'default') {
  const notify = $('#notify');
  notify.hidden = false;
  notify.addEventListener('click', async () => {
    const result = await Notification.requestPermission();
    notify.hidden = true;
    $('#timer-status').textContent = result === 'granted' ? 'You’ll get a notification when the timer ends.' : 'Notifications are off; the tab title will change instead.';
  });
}

// On opening the page: carry on a timer that was running, or finish one that ended while the page was closed.
export function resumeTimer() {
  const savedEnd = Number(store.getRaw('timerEndTime'));
  if (!savedEnd) return;
  if (savedEnd > Date.now()) { runTimer(savedEnd); $('#timer-status').textContent = `${timerLabel() ? `${timerLabel()}: running` : 'Running'}. It kept going while the page was closed. Ends at ${endsAt(savedEnd)}.`; }
  else { finishTimer(); }
}
