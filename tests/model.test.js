import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../app/model.js';

const WED = '2026-12-30';
const fill = (s, date, times) => m.rowsFor(s, date).forEach((r, i) => m.setTime(s, date, r.id, times[i] ?? 0));

test('weeks start on Monday and survive new year and clock changes', () => {
  const s = m.fresh(WED);
  assert.equal(s.start, '2026-12-28');
  assert.equal(m.weekIndex(s, '2027-01-03'), 0);
  assert.equal(m.weekIndex(s, '2027-01-04'), 1);
  for (let w = 0; w < 60; w++) for (const d of [0, 6]) assert.equal(m.weekIndex(s, m.dateAt(s, w, d)), w);
});
test('a 2-hour limit changes colour at the edges on the paper key', () => {
  assert.deepEqual([0, 15, 30, 45, 60, 120, 135].map(n => m.levelFor(n, 120)), [0, 1, 2, 2, 3, 3, 4]);
});
test('overall adds up and is only done when every row is filled in', () => {
  const s = m.fresh(WED);
  m.setTime(s, WED, 'r1', 30); m.setTime(s, WED, 'r2', 45);
  assert.deepEqual(m.overall(s, WED), { mins: 75, limit: 20, total: 5, filled: 2, done: false, level: 4 });
  fill(s, WED, [30, 45]);
  assert.equal(m.overall(s, WED).done, true);
});
test('adding or removing a row leaves earlier finished days alone', () => {
  const s = m.fresh(WED);
  fill(s, '2026-12-29', [15, 15, 15, 15, 15]);
  const id = m.addRow(s, WED);
  assert.equal(m.overall(s, '2026-12-29').done, true);
  assert.ok(m.rowsFor(s, WED).some(r => r.id === id));
  m.removeRow(s, 'r1', WED);
  assert.equal(m.overall(s, '2026-12-29').mins, 75);
  assert.ok(!m.rowsFor(s, WED).some(r => r.id === 'r1'));
  m.removeRow(s, id, WED); // never used, so it goes completely
  assert.ok(!s.rows.some(r => r.id === id));
});
test('weekly averages use only the days that were filled in', () => {
  const s = m.fresh(WED);
  fill(s, '2026-12-28', [60]); fill(s, '2026-12-29', [120]);
  m.setTime(s, WED, 'r1', 480); // unfinished day
  fill(s, '2027-01-11', [30]);
  assert.deepEqual(m.weeklySeries(s, 'overall').map(p => p.mins), [90, null, 30]);
  assert.equal(m.weeklySeries(s, 'r1')[0].mins, 220);
  assert.deepEqual(m.dailySeries(s, 0, 'overall').map(p => p.mins), [60, 120, null, null, null, null, null]);
});
test('saving and loading gives the same thing back, and drops nonsense', () => {
  const s = m.fresh(WED); s.theme = 'jungle'; fill(s, WED, [15, 30]);
  assert.deepEqual(m.parse(JSON.stringify(s)), s);
  const bad = structuredClone(s);
  bad.days[WED].r1 = 7.5; bad.days[WED].r2 = 9999; bad.days[WED].zz = 15; bad.days.nope = { r1: 15 }; bad.theme = 'x'; bad.colours = { jungle: ['red;', '#123456'], zz: [] };
  const fixed = m.parse(JSON.stringify(bad));
  assert.deepEqual(fixed.days, { [WED]: { r3: 0, r4: 0, r5: 0 } });
  assert.equal(fixed.theme, 'sky'); assert.deepEqual(fixed.colours, { jungle: [m.PALETTES.jungle[0], '#123456', ...m.PALETTES.jungle.slice(2)] });
  for (const t of ['', 'null', '{}', '[]']) assert.throws(() => m.parse(t));
});
test('times saved when the app allowed more are kept', () => {
  const s = m.fresh(WED); m.setTime(s, WED, 'r1', 300);
  assert.ok(300 > m.LONGEST);
  assert.equal(m.getTime(m.parse(JSON.stringify(s)), WED, 'r1'), 300);
});
test('weekdays and weekends have their own limits', () => {
  const s = m.fresh(WED), FRI = '2027-01-01', SAT = '2027-01-02', SUN = '2027-01-03';
  s.limits = { weekday: 60, weekend: 240 };
  for (const d of [FRI, SAT, SUN]) fill(s, d, [150]);
  assert.deepEqual([FRI, SAT, SUN].map(d => m.overall(s, d).level), [4, 3, 3]);
  assert.deepEqual([FRI, SAT, SUN].map(d => m.overall(s, d).limit), [60, 240, 240]);
  assert.deepEqual(m.dailySeries(s, 0, 'overall').slice(4).map(p => p.level), [4, 3, 3]);
  assert.deepEqual(m.dailySeries(s, 0, 'r1').slice(4).map(p => p.level), [4, 3, 3]); // single categories follow it too
  assert.equal(m.weeklySeries(s, 'overall')[0].level, 3); // 150 against an average limit of 180
  assert.deepEqual(m.parse(JSON.stringify(s)).limits, s.limits);
});
test('trackers saved before there were limits get the starting ones, and silly limits are ignored', () => {
  const old = m.fresh(WED); delete old.limits;
  assert.deepEqual(m.parse(JSON.stringify(old)).limits, { weekday: 20, weekend: 60 });
  assert.deepEqual(m.parse(JSON.stringify({ ...old, limits: { weekday: 0, weekend: 'x' } })).limits, { weekday: 20, weekend: 60 });
});
test('each theme has its own colours and remembers changes to them', () => {
  const s = m.fresh(WED);
  assert.deepEqual(m.coloursOf(s), m.PALETTES.sky);
  m.setColour(s, 2, '#123456'); s.theme = 'space';
  assert.deepEqual(m.coloursOf(s), m.PALETTES.space);
  const back = m.parse(JSON.stringify(s)); back.theme = 'sky';
  assert.equal(m.coloursOf(back)[2], '#123456');
  assert.notEqual(m.PALETTES.sky[2], '#123456');
});
test('colours from older trackers are kept only if they had been changed', () => {
  const paper = ['#f9d72f', '#f0522b', '#d5233e', '#a31c5b', '#5d35c9'], old = { ...m.fresh(WED), theme: 'sunset' };
  assert.deepEqual(m.parse(JSON.stringify({ ...old, colours: paper })).colours, {});
  const mine = ['#000000', ...paper.slice(1)];
  assert.deepEqual(m.parse(JSON.stringify({ ...old, colours: mine })).colours, { sunset: mine });
});
test('clearing a week leaves the others', () => {
  const s = m.fresh(WED); fill(s, WED, []); fill(s, '2027-01-04', []);
  m.clearWeek(s, 0);
  assert.deepEqual(Object.keys(s.days), ['2027-01-04']);
});
test('times read nicely', () => {
  assert.deepEqual([0, 45, 60, 135, 61].map(m.longTime), ['0 mins', '45 mins', '1 hr', '2 hrs 15 mins', '1 hr 1 min']);
});
test('typed minutes become whole numbers from 0 to 180', () => {
  assert.deepEqual(['', ' ', 'abc', '0', '7', '050', '12.6', '-5', '180', '999'].map(t => m.readMins(t)), [null, null, null, 0, 7, 50, 13, 0, 180, 180]);
});
