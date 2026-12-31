// Background pictures for the themes, drawn in code to fit any screen size.
// drawScene(theme) fills #scene; themes without a picture leave it empty.

// Repeatable random numbers, so the picture doesn't change every time the window is resized
function seeded(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const at=(x,y,size,turn,art)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;

/* ---- Jungle pieces: each one grows from 0,0 towards the right ---- */
function frond(colour,rib){ // palm leaf
  let out='';
  for(let i=0;i<15;i++){
    const t=(i+1)/16, x=250*t, y=-46*Math.sin(t*2.4), len=92*Math.sin(Math.PI*(.16+t*.8))+16;
    for(const side of [-1,1]) out+=`<path transform="translate(${x} ${y}) rotate(${side*(66-34*t)+8*t})" d="M0 0Q${len*.45} ${-8} ${len} 0Q${len*.45} 8 0 0Z"/>`;
  }
  return `<g fill="${colour}">${out}</g><path d="M0 0Q120 -66 262 -30" fill="none" stroke="${rib}" stroke-width="5" stroke-linecap="round"/>`;
}
function banana(colour,rib){ // big paddle leaf
  let veins='';
  for(let x=40;x<215;x+=22) veins+=`M${x} 0q14 -14 18 -${34-Math.abs(x-110)*.16}M${x} 0q14 14 18 ${34-Math.abs(x-110)*.16}`;
  return `<path d="M0 0C50 -66 160 -62 250 0C160 62 50 66 0 0Z" fill="${colour}"/><path d="M-20 0H240${veins}" fill="none" stroke="${rib}" stroke-width="4" stroke-linecap="round"/>`;
}
function monstera(colour,rib){ // swiss cheese plant; uses the #holes mask to cut the slots
  return `<g transform="rotate(-90) translate(-100 -30)"><path mask="url(#holes)" fill="${colour}" d="M100 215C40 190 4 130 10 74C14 34 50 12 78 20C90 24 97 34 100 46C103 34 110 24 122 20C150 12 186 34 190 74C196 130 160 190 100 215Z"/><path d="M100 30V200M100 80L52 58M100 80L148 58M100 112L46 104M100 112L154 104M100 144L58 148M100 144L142 148" fill="none" stroke="${rib}" stroke-width="4.5" stroke-linecap="round"/></g>`;
}
const HOLES=`<mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="220"><rect width="200" height="220" fill="#fff"/>${['','transform="translate(200) scale(-1 1)"'].map(t=>`<path ${t} d="M-4 72Q44 72 74 92Q42 88 -4 94ZM-4 118Q46 114 78 126Q46 130 2 142ZM18 172Q54 148 84 152Q62 162 40 192Z"/>`).join('')}</mask>`;
function vine(length,colour,rib){ // hangs downwards
  let d='M0 0',leaves='';
  for(let y=0,s=1;y<length;y+=34,s=-s){d+=`q${10*s} 17 0 34`;leaves+=`<path transform="translate(${4*s} ${y+18}) rotate(${s>0?28:152})" d="M0 0Q12 -15 32 0Q12 15 0 0Z"/>`}
  return `<path d="${d}" fill="none" stroke="${rib}" stroke-width="4"/><g fill="${colour}">${leaves}</g>`;
}
const flower=colour=>[0,72,144,216,288].map(a=>`<ellipse transform="rotate(${a})" cx="0" cy="-17" rx="12" ry="18" fill="${colour}"/>`).join('')+'<circle r="8" fill="#ffd84a"/>';
const TOUCAN=`<g stroke="#14392b" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M22 -26L50 44L32 48L6 -14Z" fill="#1f2a3d"/>
  <path d="M-2 -8v10M14 -8v10" stroke="#f0862b" stroke-width="6"/>
  <path d="M-28 -84C-34 -112 6 -122 18 -94C40 -72 46 -30 24 -10C4 4 -20 -8 -26 -34C-30 -54 -22 -66 -28 -84Z" fill="#1f2a3d"/>
  <path d="M-27 -80C-16 -66 2 -72 6 -84C8 -54 -6 -38 -25 -40C-29 -56 -22 -66 -27 -80Z" fill="#fff3c4"/>
  <path d="M14 -66C36 -50 36 -26 20 -14C6 -26 4 -48 14 -66Z" fill="#33425c"/>
  <path d="M-27 -104C-56 -116 -86 -98 -88 -66C-72 -80 -50 -78 -27 -78Z" fill="#ff9d2e"/>
  <path d="M-88 -66C-87 -80 -82 -91 -74 -99L-68 -78C-76 -76 -82 -72 -88 -66Z" fill="#d5233e"/>
  <path d="M-27 -90C-46 -94 -62 -90 -72 -86" fill="none"/></g>
  <circle cx="-9" cy="-94" r="9.5" fill="#67d3ee"/><circle cx="-10" cy="-94" r="5.5" fill="#14202b"/><circle cx="-12" cy="-96" r="2" fill="#fff"/>`;

function jungle(W,H){
  const side=Math.max(16,(W-860)/2), wide=side>110, s=Math.max(.6,Math.min(1.25,Math.min(W,H)/850));
  const pale='#a5d58c',paleRib='#bfe3a8',mid='#58ab5f',midRib='#8bcb83',deep='#2f8052',deepRib='#5fae74',dark='#1d5a3d',darkRib='#3b8a5c';
  let g=HOLES;
  // misty trees far away
  g+=`<path fill="#b9dfa0" d="M0 ${H*.5}Q${W*.12} ${H*.4} ${W*.25} ${H*.5}T${W*.5} ${H*.48}T${W*.75} ${H*.5}T${W} ${H*.46}V${H}H0Z"/><path fill="#97cd86" d="M0 ${H*.68}Q${W*.15} ${H*.58} ${W*.3} ${H*.68}T${W*.62} ${H*.66}T${W} ${H*.62}V${H}H0Z"/>`;
  // pale leaves at the back
  g+=at(-20,H*.34,s,24,banana(pale,paleRib))+at(W+20,H*.3,s,200,banana(pale,paleRib))+at(-10,H*.62,s*1.1,-28,frond(pale,paleRib))+at(W+10,H*.7,s*1.1,212,frond(pale,paleRib));
  // canopy: the top right on every screen, and the top left where there's a margin to hold it
  g+=at(W+16,-14,s,118,frond(mid,midRib))+at(W+20,-10,s*.95,152,frond(deep,deepRib));
  if(wide) g+=at(-16,-14,s,58,frond(mid,midRib))+at(-20,-10,s*.95,24,frond(deep,deepRib));
  // hanging vines
  const vines=wide?[[.16,.44],[.5,.3],[.8,.18]]:[[.35,.34]];
  for(const [x,l] of vines) g+=at(side*x,-6,wide?1:.6,0,vine(H*l/(wide?1:.6),deep,dark))+at(W-side*x,-6,wide?1:.6,0,vine(H*(l*.7)/(wide?1:.6),mid,deep));
  // leaves at the sides
  g+=at(-14,H*.6,s*.95,-22,monstera(mid,midRib))+at(-14,H*.76,s,-6,banana(deep,deepRib))+at(W+14,H*.8,s,190,monstera(mid,midRib));
  // a toucan on a branch, in the gap at the right
  const ty=H*(wide?.5:.62), tx=wide?W-side*.42:W-26, ts=wide?Math.min(1.25,side/125):.62;
  g+=`<path d="M${W+10} ${ty+16}Q${tx} ${ty-4} ${tx-(wide?side*.42:62)} ${ty+12}" fill="none" stroke="#7a5236" stroke-width="${13*ts}" stroke-linecap="round"/>`+at(tx,ty,ts,0,TOUCAN);
  // thick undergrowth along the bottom
  const step=150*s, n=Math.ceil(W/step)+1, r=seeded(7);
  for(let i=0;i<n;i++) g+=at(i*step-step*.3,H+24,s*(.75+r()*.3),-90+(r()-.5)*70,[frond(deep,deepRib),banana(mid,midRib),monstera(deep,deepRib)][i%3]);
  for(let i=0;i<n;i++) g+=at(i*step+step*.2,H+36,s*(.6+r()*.25),-90+(r()-.5)*80,[monstera(dark,darkRib),frond(dark,darkRib)][i%2]);
  const f=[[.05,.93,'#ff5d8f'],[.13,.975,'#ff9d2e'],[.88,.965,'#ff9d2e'],[.955,.92,'#ff5d8f']];
  for(const [x,y,c] of f) g+=at(W*x,H*y,s*.95,x*300,flower(c));
  return g;
}

function space(W,H){
  const r=seeded(2027), bell=()=>(r()+r()+r()+r()-2)/2, n=Math.round(W*H/2600);
  const tint=['#fff','#fff','#fff','#cdd6ff','#ffe9c4','#ffd3dc'];
  let g='';
  for(let i=0;i<n;i++){
    // Most stars land anywhere; a third gather in a loose, slanting milky way
    let x=r()*W,y=r()*H;
    if(i%3===0){const t=r();x=t*W+bell()*W*.12;y=H*(.95-t*.9)+bell()*H*.3}
    const size=.45+Math.pow(r(),6)*2.4; // lots of tiny ones, very few big ones
    g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(2)}" fill="${tint[Math.floor(r()*tint.length)]}" opacity="${(.3+r()*.7).toFixed(2)}"/>`;
  }
  for(let i=0;i<Math.max(5,W/130);i++) g+=at((r()*W).toFixed(1),(r()*H).toFixed(1),(.5+r()*.8).toFixed(2),0,'<path fill="#fff" d="M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z"/>');
  const m=Math.min(W,H)*.055;
  return g+at(W-Math.max(14,(W-860)/4),H*.3,m/20,0,'<circle r="20" fill="#e9e4ff"/><g fill="#cfc8f0"><circle cx="-7" cy="-6" r="4.5"/><circle cx="6" cy="4" r="6"/><circle cx="-5" cy="10" r="2.6"/><circle cx="8" cy="-10" r="2.2"/></g>');
}

/* ---- Sky: each cloud is about 200 wide, centred on 0,0 ---- */
const CLOUDS=[
  'M-78 34a26 26 0 0 1-4-52a34 34 0 0 1 52-24a46 46 0 0 1 82 14a31 31 0 0 1 28 62Z',
  'M-84 30a22 22 0 0 1 2-44a40 40 0 0 1 72-18a30 30 0 0 1 48 10a26 26 0 0 1 42 52Z',
  'M-60 26a24 24 0 0 1 0-48a36 36 0 0 1 66-8a28 28 0 0 1 50 56Z'
];
function sky(W,H){
  const side=Math.max(16,(W-860)/2), wide=side>110, s=Math.max(.6,Math.min(1.25,Math.min(W,H)/850));
  let g='<defs><linearGradient id="fluff" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#d3ecf9"/></linearGradient></defs>';
  const cloud=(x,y,size,kind,opacity=1)=>{g+=at(x,y,size*s,0,`<path d="${CLOUDS[kind]}" fill="url(#fluff)" opacity="${opacity}"/>`)};
  // small, faint clouds far away
  for(const [x,y,z,k] of [[.3,.05,.5,2],[.68,.16,.6,1],[.08,.3,.5,0],[.95,.46,.55,2],[.42,.52,.6,1],[.06,.68,.55,2],[.6,.97,.6,0]]) cloud(W*x,H*y,z,k,.6);
  // big ones at the edges, where the panels leave room
  const l=wide?side*.42:12, rr=W-l;
  cloud(l,H*.16,wide?.95:.6,0); cloud(rr,H*.27,wide?1.1:.75,1);
  cloud(l+(wide?10:14),H*.5,wide?1.1:1,1); cloud(rr+(wide?14:-8),H*.63,wide?1:1,0);
  cloud(l-8,H*.86,1.2,0); cloud(rr-6,H*.9,1.15,2); cloud(W*.8,H*.075,.8,2);
  return g;
}

const SCENES={sky,jungle,space};
export function drawScene(theme){
  const W=innerWidth,H=innerHeight,draw=SCENES[theme];
  document.querySelector('#scene').innerHTML=draw?`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${draw(W,H)}</svg>`:'';
}
