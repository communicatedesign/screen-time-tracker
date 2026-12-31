// The trends graph, drawn from the days that have been filled in.
import { dailySeries, weeklySeries, coloursOf, longTime, rowsFor } from './model.js';
import { esc } from './util.js';

let trend = 'overall', span = null, picked = null; // span: 'days' or 'weeks'; null picks for you

export function chooseTrend(id) { trend = id; picked = null; }
export function chooseSpan(s) { span = s; picked = null; }

export function drawTrends(box, state, week, date) {
  const rows = [{ id: 'overall', name: 'Overall' }, ...rowsFor(state, date)];
  const now = rows.find(r => r.id === trend) ?? rows[0];
  const weeks = weeklySeries(state, now.id);
  // One or two weeks make a dull line, so show days until there are three
  const view = span ?? (weeks.filter(p => p.mins != null).length >= 3 ? 'weeks' : 'days');
  const points = view === 'weeks' ? weeks : dailySeries(state, week, now.id);
  const known = points.map((p, i) => ({ ...p, i })).filter(p => p.mins != null);
  const button = (attr, value, on, text) => `<button data-${attr}="${value}" aria-pressed="${on}">${text}</button>`;
  box.innerHTML = `<div class="head"><h2>Trends</h2><div class="spans">${button('span', 'days', view === 'days', `Week ${week + 1}`)}${button('span', 'weeks', view === 'weeks', 'All weeks')}</div></div>
    <div class="chips">${rows.map(r => button('trend', r.id, r === now, esc(r.name))).join('')}</div>`;
  if (!known.length) {
    box.insertAdjacentHTML('beforeend', `<p class="none">${now.id === 'overall' ? 'Fill in every bulb for a day and your graph starts here!' : `Type your minutes for ${esc(now.name)} and your graph starts here!`}</p>`);
    return;
  }
  const first = known[0], last = known.at(-1), diff = last.mins - first.mins;
  let story = 'One down! Fill in more to see your line grow.';
  if (known.length > 1 && view === 'weeks') story = diff ? `${diff < 0 ? 'Down' : 'Up'} ${longTime(Math.abs(diff))} a day since ${first.name.toLowerCase()}` : `Just the same as ${first.name.toLowerCase()}`;
  else if (known.length > 1) { const most = known.reduce((a, b) => b.mins > a.mins ? b : a); story = most.mins ? `Biggest day: ${most.name}, ${longTime(most.mins)}` : 'Zero all the way. Wow!'; }

  const cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = 230, L = 44, R = 18, T = 16, B = 30, n = points.length;
  const top = Math.max(...known.map(p => p.mins)), step = [15, 30, 60, 120, 240, 480].find(s => top / s <= 4) ?? 600;
  const max = Math.max(2, Math.ceil(top / step)) * step;
  const x = i => n === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1), y = m => T + (1 - m / max) * (H - T - B);
  const half = n === 1 ? (W - L - R) / 2 : (W - L - R) / (n - 1) / 2, dot = Math.max(3.5, Math.min(7, half * .6));
  const every = Math.ceil(n / Math.floor((W - L - R) / 32));
  const tick = m => m === 0 ? 0 : m < 60 ? `${m}m` : `${m / 60}h`;
  let g = '';
  for (let m = 0; m <= max; m += step) g += `<path d="M${L} ${y(m)}H${W - R}" stroke="currentColor" opacity=".16" stroke-width="1.5"/><text x="${L - 8}" y="${y(m) + 4}" text-anchor="end">${tick(m)}</text>`;
  points.forEach((p, i) => { if (i % every === 0) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${p.label}</text>`; });
  // The line breaks where nothing was filled in
  let d = '';
  points.forEach((p, i) => { if (p.mins != null) d += `${points[i - 1]?.mins == null ? 'M' : 'L'}${x(i)} ${y(p.mins)}`; });
  g += `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  g += known.map(p => `<circle data-dot="${p.i}" cx="${x(p.i)}" cy="${y(p.mins)}" r="${dot}" fill="${coloursOf(state)[p.level]}" stroke="currentColor" stroke-width="2.5"/>`).join('');
  g += known.map(p => `<rect data-point="${p.i}" x="${x(p.i) - half}" y="0" width="${half * 2}" height="${H}" fill="transparent"/>`).join('');
  const describe = p => view === 'weeks' ? `${p.name}: about ${longTime(p.mins)} a day, from ${p.days} day${p.days > 1 ? 's' : ''}` : `${p.name}: ${longTime(p.mins)}`;
  box.insertAdjacentHTML('beforeend', `<p>${story}</p><svg width="${W}" height="${H}" role="img" aria-label="${esc(now.name)}. ${known.map(describe).join('. ')}">${g}</svg><p class="read"></p>`);
  const read = i => {
    picked = i;
    box.querySelectorAll('[data-dot]').forEach(c => c.setAttribute('r', +c.dataset.dot === i ? dot + 4 : dot));
    box.querySelector('.read').textContent = describe(points[i]);
  };
  box.querySelectorAll('[data-point]').forEach(p => { p.onpointerenter = p.onclick = () => read(+p.dataset.point); });
  read(points[picked]?.mins != null ? picked : last.i);
}
