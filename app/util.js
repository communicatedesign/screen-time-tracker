export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pick = list => list[Math.floor(Math.random() * list.length)];
export function replay(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
