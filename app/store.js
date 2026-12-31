// Keeps the tracker on this device. Nothing is ever sent anywhere.
import { fresh, parse } from './model.js';
const KEY = 'screen-time-tracker';

export function load(today) {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { return fresh(today); }
  if (text == null) return fresh(today);
  try { return parse(text); } catch {
    // Unreadable: start again, but keep the old copy in case it can be rescued
    try { localStorage.setItem(`${KEY}-unreadable`, text); } catch {}
    return fresh(today);
  }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
// Calls back when another tab saves a change
export const onOtherTab = fn => addEventListener('storage', e => { if (e.key === KEY && e.newValue) fn(); });
