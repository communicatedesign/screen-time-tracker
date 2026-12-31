// The tracker's data and sums. No page or storage code in here, so it can be tested on its own.
//
// State: { version, start, theme, limits{weekday,weekend}, colours{ theme: [5] }, rows[{id,name,from,until}], days{ 'YYYY-MM-DD': { rowId: minutes } } }
// `colours` only holds themes whose colours have been changed; the rest use PALETTES.
// A row applies to days from `from` up to, but not including, `until`. Null means no limit, so
// adding or removing a row never changes days that are already filled in.

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const LEVELS = ['No screen time', 'Less than a quarter of the limit', 'Less than half the limit', 'Half the limit or more', 'Over the limit'];
export const THEMES = ['sky', 'sunset', 'jungle', 'space'];
export const LONGEST = 3 * 60; // the most minutes you can type for one category
const DAY = 24 * 60;            // saved times may be longer, from when the app allowed more
export const LIMITS = { least: 15, most: 12 * 60 }; // minutes
const FIRST_LIMITS = { weekday: 20, weekend: 60 }; // what a new tracker starts with
export const WEEKS = 52;
// Bulb colours for each theme, from no screen time to over the limit
export const PALETTES = {
  sky: ['#ffd84a', '#8fd3f5', '#3f97e6', '#2c5fc4', '#6a45b8'],    // sunshine, blue skies, then a storm
  sunset: ['#ffd76a', '#ff9f4a', '#f2603f', '#c9376d', '#7d2f96'], // the sun going down
  jungle: ['#f8d84a', '#a9d64b', '#46a857', '#1f7560', '#e8502c'], // banana, leaves, then a toucan's beak
  space: ['#ffe27a', '#7ee0d2', '#4c9dfa', '#9a66f5', '#ff4f9a'],  // starlight, planets, then a hot pink nebula
};
const PAPER = ['#f9d72f', '#f0522b', '#d5233e', '#a31c5b', '#5d35c9']; // what every theme used at first
const FIRST_ROWS = ['Digital art', 'YouTube', 'Chrome', 'Spotify', 'Pinterest'];

/* ---- Dates are local 'YYYY-MM-DD' strings, which also sort correctly ---- */
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return toIso(d); };
export const weekday = s => (toDate(s).getDay() + 6) % 7;
export const mondayOf = s => addDays(s, -weekday(s));
// Rounded, because a week with a clock change isn't exactly seven days long
export const weekIndex = (state, date) => Math.round((toDate(mondayOf(date)) - toDate(state.start)) / (7 * 864e5));
export const dateAt = (state, week, day) => addDays(state.start, week * 7 + day);
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && toIso(toDate(s)) === s;

/* ---- Times ---- */
// Colours change at a quarter, half and all of the day's limit. A 2-hour limit gives the paper key exactly.
export const levelFor = (m, limit) => m === 0 ? 0 : m < limit / 4 ? 1 : m < limit / 2 ? 2 : m <= limit ? 3 : 4;
export const dayKind = date => weekday(date) >= 5 ? 'weekend' : 'weekday';
export const limitFor = (state, date) => state.limits[dayKind(date)];
const isLimit = n => Number.isInteger(n) && n >= LIMITS.least && n <= LIMITS.most;
export function longTime(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return [h && `${h} hr${h > 1 ? 's' : ''}`, m && `${m} min${m > 1 ? 's' : ''}`].filter(Boolean).join(' ') || '0 mins';
}
// What was typed, as whole minutes the tracker allows. Null means the box is empty.
export const readMins = (text, least = 0, most = LONGEST) => text.trim() === '' || !Number.isFinite(+text) ? null : Math.min(most, Math.max(least, Math.round(+text)));

/* ---- Starting and loading ---- */
export function fresh(today) {
  return {
    version: 1, start: mondayOf(today), theme: 'sky', limits: { ...FIRST_LIMITS }, colours: {},
    rows: FIRST_ROWS.map((name, i) => ({ id: `r${i + 1}`, name, from: null, until: null })), days: {},
  };
}
// Rebuilds the state from saved text, keeping only what makes sense. Throws if it isn't ours at all.
export function parse(text) {
  const raw = JSON.parse(text);
  if (raw?.version !== 1 || !isDate(raw.start) || !Array.isArray(raw.rows)) throw new Error('Not a saved tracker');
  const state = {
    version: 1, start: mondayOf(raw.start),
    theme: THEMES.includes(raw.theme) ? raw.theme : 'sky',
    limits: Object.fromEntries(Object.entries(FIRST_LIMITS).map(([k, first]) => [k, isLimit(raw.limits?.[k]) ? raw.limits[k] : first])),
    colours: {},
    rows: raw.rows.filter(r => /^r\d+$/.test(r?.id)).map(r => ({
      id: r.id, name: String(r.name ?? '').slice(0, 24), from: isDate(r.from) ? r.from : null, until: isDate(r.until) ? r.until : null,
    })),
    days: {},
  };
  // Older trackers had one list for every theme. Keep it for the theme in use, if it had been changed.
  const colours = !Array.isArray(raw.colours) ? raw.colours : String(raw.colours) === String(PAPER) ? {} : { [state.theme]: raw.colours };
  for (const t of THEMES) if (Array.isArray(colours?.[t])) state.colours[t] = PALETTES[t].map((c, i) => /^#[0-9a-f]{6}$/i.test(colours[t][i]) ? colours[t][i] : c);
  const ids = new Set(state.rows.map(r => r.id));
  for (const [date, cells] of Object.entries(raw.days ?? {})) {
    if (!isDate(date)) continue;
    for (const [id, mins] of Object.entries(cells ?? {})) if (ids.has(id)) setTime(state, date, id, mins);
  }
  return state;
}

/* ---- Reading ---- */
export const coloursOf = state => state.colours[state.theme] ?? PALETTES[state.theme];
export const rowsFor = (state, date) => state.rows.filter(r => (!r.from || r.from <= date) && (!r.until || date < r.until));
export const getTime = (state, date, id) => state.days[date]?.[id] ?? null;
export function overall(state, date) {
  const rows = rowsFor(state, date), times = rows.map(r => getTime(state, date, r.id)).filter(m => m != null);
  const mins = times.reduce((a, b) => a + b, 0);
  const limit = limitFor(state, date);
  return { mins, limit, total: rows.length, filled: times.length, done: rows.length > 0 && times.length === rows.length, level: times.length ? levelFor(mins, limit) : null };
}
// What a day adds to the graph. Overall only counts finished days, since a half-filled day would look too low.
function graphValue(state, date, id) {
  if (id !== 'overall') return getTime(state, date, id);
  const o = overall(state, date);
  return o.done ? o.mins : null;
}
export function dailySeries(state, week, id) {
  return DAYS.map((name, d) => {
    const date = dateAt(state, week, d), mins = graphValue(state, date, id), limit = limitFor(state, date);
    return { name, label: name.slice(0, 3), mins, limit, level: mins == null ? null : levelFor(mins, limit), days: mins == null ? 0 : 1 };
  });
}
export function weeklySeries(state, id) {
  const used = Object.keys(state.days).map(d => weekIndex(state, d)).filter(w => w >= 0);
  return Array.from({ length: used.length ? Math.max(...used) + 1 : 0 }, (_, w) => {
    const found = dailySeries(state, w, id).filter(p => p.mins != null);
    const average = key => found.reduce((n, p) => n + p[key], 0) / found.length;
    const mins = found.length ? Math.round(average('mins')) : null;
    return { name: `Week ${w + 1}`, label: String(w + 1), days: found.length, mins, level: mins == null ? null : levelFor(mins, average('limit')) };
  });
}

/* ---- Changing ---- */
export function setColour(state, level, colour) { (state.colours[state.theme] ??= [...PALETTES[state.theme]])[level] = colour; }
export function setTime(state, date, id, mins) {
  if (mins == null) {
    if (state.days[date]) delete state.days[date][id];
    if (state.days[date] && !Object.keys(state.days[date]).length) delete state.days[date];
  } else if (Number.isInteger(mins) && mins >= 0 && mins <= DAY) (state.days[date] ??= {})[id] = mins;
}
export function addRow(state, date) {
  const id = `r${Math.max(0, ...state.rows.map(r => +r.id.slice(1))) + 1}`;
  // With nothing filled in yet there is no past to protect, so the row covers every day
  state.rows.push({ id, name: '', from: Object.keys(state.days).length ? date : null, until: null });
  return id;
}
export function removeRow(state, id, date) {
  const row = state.rows.find(r => r.id === id);
  if (!row) return;
  if (Object.keys(state.days).some(d => d < date && getTime(state, d, id) != null)) { row.until = date; return; }
  state.rows = state.rows.filter(r => r !== row);
  for (const d of Object.keys(state.days)) setTime(state, d, id, null);
}
export function clearWeek(state, week) {
  for (let d = 0; d < 7; d++) delete state.days[dateAt(state, week, d)];
}
