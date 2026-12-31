// The bulb drawings, and everything Bulby says.
const GLASS = 'M30 4C15 4 5 15 5 29c0 10 6 15 10 22 2 4 3 8 3 11h24c0-3 1-7 3-11 4-7 10-12 10-22C55 15 45 4 30 4Z';
const BASE = '<path class="wire" d="M19 67h22M20 72h20M24 77h12"/>';
const FRAME = 'viewBox="-8 0 76 100" aria-hidden="true"'; // shared, so swapping drawings never shifts the page

export const plainBulb = colour => `<svg ${FRAME}><path class="glass" style="fill:${colour}" d="${GLASS}"/><path class="wire" d="M25 61 22 38c-10-2-7-14 0-10 4 3 3 10 0 10 8 2 16 2 16 0-3 0-4-7 0-10 7-4 10 8 0 10l-3 23"/>${BASE}</svg>`;
export const fillingBulb = `<svg class="tank" ${FRAME}><clipPath id="inside"><path d="${GLASS}"/></clipPath><path d="${GLASS}" fill="#fff2"/><g clip-path="url(#inside)"><rect class="liquid" x="0" y="4" width="60" height="70"/></g><path class="glass" style="fill:none" d="${GLASS}"/>${BASE}</svg>`;
export function characterBulb(mood, colour) {
  const big = mood === 'happy' || mood === 'dance';
  const mouth = mood === 'cross' ? 'M22 44q8-8 16 0' : mood === 'worried' ? 'M23 42q4-4 7 0t7 0' : big ? 'M20 37q10 15 20 0Z' : 'M23 39q7 6 14 0';
  const brows = mood === 'cross' ? 'M16 18l10 5M44 18l-10 5' : mood === 'worried' ? 'M16 21l8-4M44 21l-8-4' : '';
  const arms = big ? 'M7 38-6 22M53 38l13-16' : mood === 'cross' ? 'M7 40l-10 6 10 8M53 40l10 6-10 8' : 'M7 40l-9 12M53 40l9 12';
  return `<svg ${FRAME}><path class="wire" style="stroke-width:3" d="${arms}M25 78v16h-7M35 78v16h7"/><path class="glass" style="fill:${colour}" d="${GLASS}"/>${BASE}
  <circle cx="21" cy="28" r="6" fill="#fff"/><circle cx="39" cy="28" r="6" fill="#fff"/><circle cx="22" cy="29" r="3" fill="#23252e"/><circle cx="38" cy="29" r="3" fill="#23252e"/>
  <path d="${mouth}" fill="${big ? '#23252e' : 'none'}" stroke="#23252e" stroke-width="2.5" stroke-linecap="round"/><path d="${brows}" stroke="#23252e" stroke-width="3" stroke-linecap="round"/></svg>`;
}

// One entry per level, from no screen time to over the limit
export const MOODS = ['happy', 'happy', 'idle', 'worried', 'cross'];
export const LINES = [
  ["Zero screens? I'm glowing!", 'A big fat zero! My favourite. Obviously.', 'Look at you, out in the real world!'],
  ['Just a nibble of screen. Nice.', 'Quick in, quick out. Smooth.', 'Hardly anything! Easy peasy.'],
  ['Hmm, not bad. Not bad.', "Not even half your limit. I'll allow it.", 'Bulb alert! Only a tiny one.'],
  ['Ooh, getting warm in here…', "That's a big bite of your limit, you know.", 'My eyebrows are going up.'],
  ['OI! OVER THE LIMIT?! My filament hurts!', 'WHAT?! Put it down and go and lick a tree!', 'Excuse me! Your thumbs need a holiday!', "Over the limit? I'm telling the toaster."],
];
export const VERDICT_MOODS = ['dance', 'dance', 'happy', 'worried', 'cross'];
export const VERDICTS = [
  ['ZERO? All day? You absolute legend!', "No screens at all! I'm framing this day."],
  ['Only a tiny bit all day! Top marks from me.', 'Barely a flicker. Lovely work!'],
  ['Not even half your limit. Nicely balanced!', "A sensible day. I'm a proud bulb."],
  ["Phew, inside your limit! Outside is nice too, you know.", "Within your limit, but I've got one eyebrow on you."],
  ['GUILTY! Over your limit! Go and look at a real tree!', 'Over your limit?! I nearly blew a fuse!'],
];
export const SNEAKY = 'Each bulb looks fine, but add them up and you’re OVER! Sneaky!';
