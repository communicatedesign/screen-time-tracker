import * as model from './model.js';
import { load, save, onOtherTab } from './store.js';
import { plainBulb, fillingBulb, characterBulb, MOODS, LINES, VERDICTS, VERDICT_MOODS, SNEAKY } from './bulbs.js';
import { drawTrends, chooseTrend, chooseSpan } from './trends.js';
import { drawScene } from './scenes.js';
import { esc, pick, replay } from './util.js';

const { DAYS, LEVELS, LONGEST, LIMITS, WEEKS } = model;
const $ = q => document.querySelector(q);
const dlg = $('#dlg'), phone = matchMedia('(max-width:700px)');

let today = model.toIso(new Date());
let state = load(today);
let week, day;           // what's on screen
let speech = null;       // what the bulb filled in last is saying: { id, text }
let showVerdict = true;  // off for a moment after each change
let saved = true;
let timer;
let typing = null, pause; // the box being typed in, and the wait for a pause in the typing
let leaving = false;      // true while a time is being saved because its box was left

const date = () => model.dateAt(state, week, day);
const levelOf = mins => model.levelFor(mins, model.limitFor(state, date())); // by the limit for the day on screen
const rows = () => model.rowsFor(state, date());
function goToToday() { week = Math.max(0, model.weekIndex(state, today)); day = model.weekday(today); }
function keep() {
  const ok = save(state);
  if (ok !== saved) { saved = ok; drawWarning(); }
}

/* ---- Main screen ---- */
// Share cards into even rows, so none is left on its own
function evenRows(list) {
  const count = Math.ceil(list.length / (phone.matches ? 3 : 5)), out = [];
  for (let i = 0, at = 0; i < count; i++) { const size = Math.ceil((list.length - at) / (count - i)); out.push(list.slice(at, at + size)); at += size; }
  return out;
}

function render() {
  const lines = evenRows(rows()), across = Math.max(1, ...lines.map(l => l.length));
  const dayMonth = n => model.toDate(model.dateAt(state, week, n)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const lastWeek = Math.max(WEEKS - 1, model.weekIndex(state, today));
  const arrow = (n, label, text, off) => `<button data-week="${n}" aria-label="${label}" ${off ? 'disabled style="opacity:.3"' : ''}>${text}</button>`;
  $('#app').innerHTML = `<div id="warning" role="alert"></div>
  <div class="nav">${arrow(-1, 'Previous week', '←', week === 0)}<div>Week ${week + 1}${week < WEEKS ? ` of ${WEEKS}` : ''}<br>${dayMonth(0)} – ${dayMonth(6)}</div>${arrow(1, 'Next week', '→', week >= lastWeek)}</div>
  <div class="pills">${DAYS.map((d, i) => `<button data-day="${i}" aria-pressed="${i === day}">${d.slice(0, 3)}<small></small><i></i></button>`).join('')}</div>
  <h1>${DAYS[day]}</h1>
  <div class="cards" style="--n:${across}">${lines.map(l => `<div>${l.map(r => `<div class="card" data-card="${r.id}"><div class="stage"></div><span>${esc(r.name)}</span><label class="time"><input type="number" data-time="${r.id}" min="0" max="${LONGEST}" step="15" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="?" aria-label="${esc(r.name)}, how many minutes on ${DAYS[day]}?">mins</label></div>`).join('')}</div>`).join('')}</div>
  <div class="overall"><div class="total"><div class="icon">${fillingBulb}<div class="bulby"></div></div><div><span id="olabel"></span><strong id="otime"></strong><span id="oband"></span></div></div><p class="banner" role="status"></p></div>
  <section class="trends" aria-label="Trends"></section>
  <button class="edit" data-edit>Change my sheet</button>`;
  drawWarning(); update(); drawSpeech(); drawVerdict(); drawGraph();
}
const drawGraph = () => drawTrends($('.trends'), state, week, date());
function drawWarning() {
  const el = $('#warning');
  if (el) { el.className = saved ? '' : 'warn'; el.textContent = saved ? '' : 'Uh-oh! This browser won’t let me save, so your times will disappear when you close it.'; }
}

function limitWords(o) {
  const left = o.limit - o.mins, name = `${model.dayKind(date()) === 'weekend' ? 'Weekend' : 'Weekday'} limit: ${model.longTime(o.limit)}`;
  return o.level == null ? name : `${name}, ${left ? `${model.longTime(Math.abs(left))} ${left > 0 ? 'left' : 'over'}` : 'right on it!'}`;
}

// Refreshes values in place, so the Overall bulb can fill up smoothly
function update() {
  const tint = (el, level) => level == null ? el.style.removeProperty('--c') : el.style.setProperty('--c', model.coloursOf(state)[level]);
  for (const r of rows()) {
    const mins = model.getTime(state, date(), r.id), level = mins == null ? null : levelOf(mins);
    const card = $(`[data-card="${r.id}"]`), stage = card.querySelector('.stage'), input = card.querySelector('input');
    // Only the category filled in last is a character; the rest are standard bulbs in their status colour
    const mood = level != null && speech?.id === r.id ? MOODS[level] : 'plain', colour = level == null ? 'transparent' : model.coloursOf(state)[level], look = mood + colour;
    if (stage.dataset.look !== look) {
      stage.dataset.look = look; stage.className = `stage ${mood}`;
      stage.innerHTML = mood === 'plain' ? plainBulb(colour) : characterBulb(mood, colour);
    }
    // Leave a box alone while it's being typed in
    if (input !== typing) input.value = mins ?? '';
    input.parentElement.classList.toggle('empty', mins == null);
  }
  const words = o => o.level == null ? 'Nothing yet' : o.mins ? model.longTime(o.mins) : 'Zero!';
  document.querySelectorAll('.pills button').forEach((b, i) => {
    const o = model.overall(state, model.dateAt(state, week, i));
    tint(b, o.level); b.querySelector('small').textContent = `${o.filled}/${o.total}`;
    b.setAttribute('aria-label', `${DAYS[i]}, ${o.filled} of ${o.total} filled in, overall ${words(o)}`);
  });
  const o = model.overall(state, date());
  tint($('.overall'), o.level);
  // Full at one and a half times the limit; a small splash shows even for zero
  $('.liquid').style.transform = `translateY(${o.level == null ? 62 : 58 * (1 - Math.min(1, Math.max(.12, o.mins / (o.limit * 1.5))))}px)`;
  $('#olabel').textContent = o.done ? 'Overall' : 'Overall so far';
  $('#otime').textContent = words(o);
  $('#oband').textContent = limitWords(o);
}

// Speech bubble above the category that was changed last
function drawSpeech() {
  $('.speech')?.remove();
  const card = speech && $(`[data-card="${speech.id}"]`);
  if (!card) return;
  const cards = $('.cards'), p = document.createElement('p');
  p.className = 'say speech'; p.setAttribute('role', 'status'); p.textContent = speech.text; cards.append(p);
  const a = cards.getBoundingClientRect(), b = card.getBoundingClientRect();
  p.style.top = `${b.top - a.top - p.offsetHeight + 10}px`;
  p.style.left = `${Math.max(0, Math.min(a.width - p.offsetWidth, b.left - a.left + b.width / 2 - p.offsetWidth / 2))}px`;
}

// Once every category is filled in, the Overall bulb becomes Bulby and gives the verdict
function drawVerdict() {
  const o = model.overall(state, date()), told = o.done && showVerdict, left = o.total - o.filled;
  const sneaky = o.level === 4 && !rows().some(r => levelOf(model.getTime(state, date(), r.id) ?? 0) === 4);
  const bulby = $('.icon .bulby'), banner = $('.banner');
  $('.tank').style.display = told ? 'none' : '';
  bulby.className = `bulby${told ? ` act ${VERDICT_MOODS[o.level]}` : ''}`;
  bulby.innerHTML = told ? characterBulb(VERDICT_MOODS[o.level], model.coloursOf(state)[o.level]) : '';
  banner.classList.toggle('told', told);
  banner.textContent = told ? (sneaky ? SNEAKY : VERDICTS[o.level][(week + day) % 2])
    : o.done ? 'Hmm, let me think…' : o.total ? `${left} more bulb${left === 1 ? '' : 's'} for Bulby’s verdict` : 'Add a row to get started';
}

function calm() {
  finishTyping(); // saves a half-typed time to the right day before the screen changes
  clearTimeout(timer); speech = null; showVerdict = true;
}
function finishTyping() { if (typing) saveTyped(typing, true); }
function saveTyped(input, finished) {
  clearTimeout(pause);
  const typed = +input.value, id = input.dataset.time, old = model.getTime(state, date(), id);
  // Letters or a stray minus sign aren't a time, so put the old one back
  const mins = input.validity.badInput ? old : model.readMins(input.value);
  if (finished) { typing = null; input.value = mins ?? ''; }
  // An empty box might just be waiting for a new number
  if (mins === old || (mins == null && !finished)) return;
  chooseTime(id, mins, typed > LONGEST);
}
function chooseTime(id, mins, tooBig) {
  model.setTime(state, date(), id, mins); keep();
  clearTimeout(timer); showVerdict = false;
  speech = mins == null ? null : { id, text: tooBig ? `Whoa! ${LONGEST} minutes is the most I can count.` : pick(LINES[levelOf(mins)]) };
  update(); drawSpeech(); drawVerdict(); drawGraph();
  replay($(`[data-card="${id}"] .stage`), 'act');
  replay($('.overall'), 'up');
  // Let the category's reaction land first, then give the verdict
  timer = setTimeout(() => { showVerdict = true; drawVerdict(); }, model.overall(state, date()).done ? 1400 : 0);
}
// Moving on to another category turns the last character back into a standard bulb
function moveOn(e) {
  // A time saved by leaving its box still gets its moment as a character
  if (leaving && e.type === 'focusin') return;
  const card = e.target.closest?.('.card');
  if (!speech || !card || card.dataset.card === speech.id) return;
  speech = null; update(); drawSpeech();
}

/* ---- Themes ---- */
const LOOKS = {
  sky: ['Sky', 'radial-gradient(circle at 36% 58%,#fff 8px,transparent 9px),radial-gradient(circle at 56% 50%,#fff 11px,transparent 12px),radial-gradient(circle at 74% 60%,#fff 7px,transparent 8px),linear-gradient(#7ccaf0,#e0f5fd)'],
  sunset: ['Sunset', 'linear-gradient(#2d1650,#c43d6b 45%,#f9764a 70%,#ffdc8f)'],
  jungle: ['Jungle', 'radial-gradient(circle at 20% 105%,#1d5a3d 45%,transparent 46%),radial-gradient(circle at 85% 110%,#2f8052 55%,transparent 56%),#cdebac'],
  space: ['Space', 'radial-gradient(circle at 74% 32%,#e9e4ff 6px,transparent 7px),radial-gradient(circle at 24% 28%,#fff 1px,transparent 2px),radial-gradient(circle at 45% 66%,#fff 1.5px,transparent 2.5px),linear-gradient(#0a0d2a,#2b2266)'],
};
function showTheme() {
  document.body.dataset.theme = state.theme;
  const colour = getComputedStyle(document.body).getPropertyValue('--sky').trim();
  document.documentElement.style.background = colour;
  $('meta[name=theme-color]').content = colour;
  drawScene(state.theme);
}

/* ---- Installing ---- */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (dlg.open) drawDialog(); });
addEventListener('appinstalled', () => { installPrompt = null; if (dlg.open) drawDialog(); });
function installHelp() {
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) return '';
  const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (installPrompt) return '<h2>Get the app</h2><button data-install>Install on this device</button>';
  if (apple) return '<h2>Get the app</h2><p class="note">In Safari, tap Share, then “Add to Home Screen”. Do this before you fill in your times, because the app keeps its own copy.</p>';
  return '';
}

/* ---- Change my sheet ---- */
function drawDialog() {
  const from = model.toDate(date()).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  dlg.innerHTML = `<h2>My theme</h2><div class="looks">${Object.entries(LOOKS).map(([t, [name, swatch]]) => `<button data-theme-pick="${t}" aria-pressed="${t === state.theme}"><i style="background:${swatch}"></i>${name}</button>`).join('')}</div>
  <h2>My rows</h2>${Object.keys(state.days).length ? `<p class="note">Rows you add or remove change from ${from}. Earlier days stay as they are.</p>` : ''}
  ${rows().map(r => `<div class="line"><input data-name="${r.id}" value="${esc(r.name)}" maxlength="24" aria-label="Row name"><button data-remove="${r.id}" aria-label="Remove ${esc(r.name)}">✕</button></div>`).join('')}
  <button data-add>+ Add a row</button>
  <h2>My daily limits</h2><p class="note">For everything added together, and it sets the colour of every bulb. Go over and Bulby gets cross! A new limit counts for days you’ve already filled in too.</p>
  ${[['weekday', 'Monday to Friday'], ['weekend', 'Saturday and Sunday']].map(([kind, name]) => `<label class="line limit"><span>${name}<small data-limit-words="${kind}">${model.longTime(state.limits[kind])}</small></span><input type="number" data-limit="${kind}" value="${state.limits[kind]}" min="${LIMITS.least}" max="${LIMITS.most}" step="15" inputmode="numeric" enterkeyhint="done" autocomplete="off">mins</label>`).join('')}
  <h2>My colours</h2><p class="note">Each theme has its own five, and you can change them. Every bulb goes by the limit for that day.</p>${LEVELS.map((name, i) => `<label class="line"><input type="color" data-colour="${i}" value="${model.coloursOf(state)[i]}">${name}</label>`).join('')}
  ${installHelp()}
  <div class="line" style="margin-top:18px;justify-content:space-between"><button data-clear>Wipe week ${week + 1}</button><button class="done" data-close>Done</button></div>`;
}
// Asks for a second tap before anything is lost
function sure(button, words) {
  if (button.dataset.sure) return true;
  button.dataset.sure = 1; button.textContent = words; button.removeAttribute('aria-label');
  return false;
}
dlg.addEventListener('input', e => {
  const { name, colour, limit } = e.target.dataset;
  if (name) state.rows.find(r => r.id === name).name = e.target.value;
  if (colour) model.setColour(state, colour, e.target.value);
  if (limit) {
    state.limits[limit] = model.readMins(e.target.value, LIMITS.least, LIMITS.most) ?? state.limits[limit];
    dlg.querySelector(`[data-limit-words="${limit}"]`).textContent = model.longTime(state.limits[limit]);
  }
  keep();
});
// Show the limit that was really saved, in case the typed one was too big, too small or empty
dlg.addEventListener('change', e => { const { limit } = e.target.dataset; if (limit) e.target.value = state.limits[limit]; });
dlg.addEventListener('close', () => {
  state.rows.forEach(r => { r.name = r.name.trim() || 'Mystery row'; });
  keep(); render();
});

/* ---- Taps ---- */
const actions = {
  week(n) { calm(); week += +n; render(); $(`[data-week="${n}"]`).focus(); },
  day(n) { calm(); day = +n; render(); $(`[data-day="${n}"]`).focus(); },
  trend(id) { chooseTrend(id); drawGraph(); $(`[data-trend="${id}"]`).focus({ preventScroll: true }); },
  span(s) { chooseSpan(s); drawGraph(); $(`[data-span="${s}"]`).focus({ preventScroll: true }); },
  edit() { calm(); drawDialog(); dlg.showModal(); },
  close() { dlg.close(); },
  themePick(t, b) { state.theme = t; keep(); showTheme(); dlg.querySelectorAll('[data-theme-pick]').forEach(x => x.setAttribute('aria-pressed', x === b)); dlg.querySelectorAll('[data-colour]').forEach(x => { x.value = model.coloursOf(state)[x.dataset.colour]; }); update(); drawVerdict(); drawGraph(); },
  add() { const id = model.addRow(state, date()); keep(); drawDialog(); dlg.querySelector(`[data-name="${id}"]`).focus(); },
  remove(id, b) { if (sure(b, 'Sure?')) { model.removeRow(state, id, date()); keep(); drawDialog(); } },
  clear(_, b) { if (sure(b, 'Sure? Tap again to wipe')) { model.clearWeek(state, week); keep(); dlg.close(); } },
  async install() { const p = installPrompt; installPrompt = null; await p?.prompt(); if (dlg.open) drawDialog(); },
};
document.addEventListener('click', e => {
  // Tapping the big bulb jumps to its box too
  const stage = e.target.closest('.stage');
  if (stage) { const input = stage.parentElement.querySelector('input'); input.focus(); input.select(); return; }
  const b = e.target.closest('button');
  for (const key of Object.keys(b?.dataset ?? {})) if (key in actions) return actions[key](b.dataset[key], b);
});
// React after a short pause, so typing 120 doesn't count as 1, then 12, then 120
document.addEventListener('input', e => {
  if (!e.target.dataset.time) return;
  typing = e.target; clearTimeout(pause);
  pause = setTimeout(() => saveTyped(e.target, false), 800);
});
document.addEventListener('focusout', e => {
  if (e.target !== typing) return;
  leaving = true; setTimeout(() => { leaving = false; });
  finishTyping();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.time) e.target.blur(); });
addEventListener('pagehide', finishTyping);
document.addEventListener('focusin', moveOn);
document.addEventListener('pointerdown', moveOn);

phone.addEventListener('change', () => { calm(); render(); });
addEventListener('resize', () => { drawScene(state.theme); drawGraph(); });
onOtherTab(() => { if (dlg.open) return; clearTimeout(pause); typing = null; calm(); state = load(today); showTheme(); render(); });
// An installed app can stay open for days, so catch up with the date when it comes back
document.addEventListener('visibilitychange', () => {
  const now = model.toIso(new Date());
  if (document.hidden) return finishTyping();
  if (now === today) return;
  today = now;
  if (!dlg.open) { calm(); goToToday(); render(); }
});

goToToday(); showTheme(); render(); keep();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear a year of bulbs
