#!/usr/bin/env node
/* Builds public/hero-patterns.css: one Frutiger Aero style motif per accent gradient for the Home
   "Next assessment" card and the Learn band. Every motif is a small seamless SVG tile drawn in white
   (glossy bubbles, leaves, droplets, petals, flares...) so it sits on whatever gradient the card shows.
   Ocean keeps the original wave tile. Run: node scripts/build-hero-patterns.mjs */
import {readFileSync,writeFileSync} from 'node:fs';
import {GRADIENTS} from '../public/accent-gradients.mjs';

const root=new URL('..',import.meta.url);
const r1=n=>Math.round(n*10)/10;

/* Seeded random so the file is stable between runs. */
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

/* Spread n points over a W×H torus with a minimum gap, so tiles join without seams or clumps. */
function scatter(rand,W,H,n,gap,taken=[]){
 const out=[];let tries=0;
 while(out.length<n&&tries++<4000){
  const p={x:rand()*W,y:rand()*H};
  const ok=[...taken,...out].every(q=>{const dx=Math.min(Math.abs(p.x-q.x),W-Math.abs(p.x-q.x)),dy=Math.min(Math.abs(p.y-q.y),H-Math.abs(p.y-q.y));return Math.hypot(dx,dy)>=gap});
  if(ok)out.push(p);
 }
 return out;
}

/* Place a shape and its copies across the tile edges it overlaps. */
function wrap(W,H,x,y,reach,draw){
 let s='';
 for(const ox of [-W,0,W])for(const oy of [-H,0,H]){
  const cx=x+ox,cy=y+oy;
  if(cx+reach<0||cx-reach>W||cy+reach<0||cy-reach>H)continue;
  s+=draw(r1(cx),r1(cy));
 }
 return s;
}
const put=(id,x,y,scale=1,rot=0,op)=>`<use href='#${id}' transform='translate(${x} ${y})${rot?` rotate(${r1(rot)})`:''}${scale!==1?` scale(${Math.round(scale*1e3)/1e3})`:''}'${op!=null?` opacity='${op}'`:''}/>`;

/* ---- Shared glossy pieces (defined at unit size, placed with <use>) ---- */
const DEF={
 // Glass bubble: clear centre, bright rim, specular highlight top-left, small glint bottom-right.
 bubble:`<radialGradient id='bg' cx='.5' cy='.5' r='.5'><stop offset='.55' stop-color='#fff' stop-opacity='.02'/><stop offset='.9' stop-color='#fff' stop-opacity='.28'/><stop offset='1' stop-color='#fff' stop-opacity='.55'/></radialGradient><g id='b'><circle r='10' fill='url(#bg)'/><ellipse cx='-4' cy='-4.6' rx='4.2' ry='2.3' transform='rotate(-38 -4 -4.6)' fill='#fff' fill-opacity='.75'/><circle cx='4.6' cy='4.4' r='1.1' fill='#fff' fill-opacity='.5'/></g>`,
 // Soft bokeh light.
 orb:`<radialGradient id='og'><stop offset='0' stop-color='#fff' stop-opacity='.55'/><stop offset='.5' stop-color='#fff' stop-opacity='.18'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><circle id='o' r='10' fill='url(#og)'/>`,
 // Four point glint.
 spark:`<path id='s' d='M0-10Q.9-.9 10 0Q.9.9 0 10Q-.9.9-10 0Q-.9-.9 0-10Z' fill='#fff' fill-opacity='.85'/>`,
 // Glossy leaf with midrib and veins.
 leaf:`<linearGradient id='lg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.5'/><stop offset='1' stop-color='#fff' stop-opacity='.12'/></linearGradient><g id='l'><path d='M-10 0C-5-6 4-6.4 10 0C4 6.4-5 6-10 0Z' fill='url(#lg)'/><path d='M-10 0H8M-4 0l3-3M1 0l3-2.8M-4 0l3 3M1 0l3 2.8' stroke='#fff' stroke-opacity='.4' stroke-width='.5' fill='none'/><path d='M-6-2.6C-2-4.6 3-4.6 6.5-2' stroke='#fff' stroke-opacity='.7' stroke-width='.8' fill='none' stroke-linecap='round'/></g>`,
 // Water droplet with highlight.
 drop:`<linearGradient id='dg' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.55'/><stop offset='1' stop-color='#fff' stop-opacity='.1'/></linearGradient><g id='d'><path d='M0-10C3-5 6-1.5 6 2.5A6 6 0 0 1-6 2.5C-6-1.5-3-5 0-10Z' fill='url(#dg)' stroke='#fff' stroke-opacity='.45' stroke-width='.5'/><ellipse cx='-2.4' cy='1' rx='1.2' ry='2.6' transform='rotate(18 -2.4 1)' fill='#fff' fill-opacity='.8'/></g>`,
 // Cherry/peach blossom petal (notched tip).
 petal:`<linearGradient id='pg' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#fff' stop-opacity='.25'/><stop offset='1' stop-color='#fff' stop-opacity='.6'/></linearGradient><path id='p' d='M0 6C-5 3-6-4-3.2-8.5L0-6.6L3.2-8.5C6-4 5 3 0 6Z' fill='url(#pg)'/>`,
 // Rising ember: hot core with a short tail.
 ember:`<radialGradient id='eg'><stop offset='0' stop-color='#fff' stop-opacity='.95'/><stop offset='.35' stop-color='#fff' stop-opacity='.45'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><g id='e'><ellipse rx='2' ry='7' cy='4' fill='#fff' fill-opacity='.22'/><circle r='5' fill='url(#eg)'/></g>`,
 // Soft cloud.
 cloud:`<g id='c' fill='#fff' fill-opacity='.18'><ellipse cx='0' cy='3' rx='21' ry='6'/><circle cx='-11' cy='0' r='6.5'/><circle cx='-3' cy='-5' r='9'/><circle cx='9' cy='-2' r='7.5'/><path d='M-9-9a9 9 0 0 1 12-5' stroke='#fff' stroke-opacity='.55' stroke-width='1.2' fill='none' stroke-linecap='round'/></g>`,
};
const defs=(...keys)=>`<defs>${keys.map(k=>DEF[k]).join('')}</defs>`;
const svg=(W,H,body)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>${body}</svg>`;

/* Generic scatter of one <use> shape. */
function field(rand,W,H,{id,n,gap,size:[lo,hi],rot=[0,0],op=[1,1],taken}){
 const pts=scatter(rand,W,H,n,gap,taken);let s='';
 for(const p of pts){const k=lo+rand()*(hi-lo),a=rot[0]+rand()*(rot[1]-rot[0]),o=r1(op[0]+rand()*(op[1]-op[0]));s+=wrap(W,H,p.x,p.y,k*10+2,(x,y)=>put(id,x,y,k/1,a,o===1?null:o))}
 return {s,pts};
}
const stars=(rand,W,H,n)=>{let s=`<g fill='#fff'>`;for(let i=0;i<n;i++){const x=r1(rand()*W),y=r1(rand()*H);s+=`<circle cx='${x}' cy='${y}' r='${r1(.5+rand()*1.1)}' fill-opacity='${r1(.25+rand()*.5)}'/>`}return s+'</g>'};

/* ---- Motifs ---- */
const M={};
// Ocean keeps the existing wave texture from redesign.css (the exams stain), per the owner.
M['violet-dusk']=r=>{const W=280,H=220;return svg(W,H,defs('orb','spark','bubble')+stars(r,W,H,26)+field(r,W,H,{id:'o',n:5,gap:60,size:[1.6,3]}).s+field(r,W,H,{id:'s',n:7,gap:45,size:[.35,.8],op:[.6,1]}).s+field(r,W,H,{id:'b',n:4,gap:70,size:[.8,1.5]}).s)};
M['lagoon']=r=>{const W=260,H=220;let caustic=`<g fill='none' stroke='#fff' stroke-opacity='.16' stroke-width='1.3' stroke-linecap='round'>`;
 for(let y=-10;y<H+20;y+=44)for(let x=-20;x<W+20;x+=52){const j=(r()-.5)*14;caustic+=`<path d='M${x} ${y+j}q13-${r1(8+r()*6)} 26 0t26 0'/><path d='M${x+26} ${y+j}q4 11-2 22'/>`}
 caustic+='</g>';return svg(W,H,defs('bubble','orb')+caustic+field(r,W,H,{id:'b',n:9,gap:40,size:[.35,1.4]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[2,3]}).s)};
M['forest']=r=>{const W=280,H=230,a=field(r,W,H,{id:'l',n:9,gap:46,size:[1.1,2],rot:[-180,180]});return svg(W,H,defs('leaf','drop','orb')+a.s+field(r,W,H,{id:'d',n:6,gap:34,size:[.45,.8],taken:a.pts}).s+field(r,W,H,{id:'o',n:3,gap:90,size:[2,3]}).s)};
// Emerald: step-cut emeralds with bright facets, and glints.
M['emerald-sky']=r=>{const W=320,H=250;const oct=k=>{const w=11*k,h=15*k,c=5*k;return [[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]]},P=q=>'M'+q.map(p=>p.map(r1).join(' ')).join('L')+'Z';
 const steps=[1,.76,.52],light=[.75,.95,.5,.3,.16,.22,.42,.7];let cut='';
 for(let s=0;s<2;s++){const o=oct(steps[s]),n=oct(steps[s+1]);for(let i=0;i<8;i++){const j=(i+1)%8;cut+=`<path d='${P([o[i],o[j],n[j],n[i]])}' fill='#9dffd6' fill-opacity='${r1(light[(i+s*3)%8]*8)/10}'/>`}}
 const gem=`<linearGradient id='emt' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#d9fff0' stop-opacity='.85'/><stop offset='.5' stop-color='#3fe0a0' stop-opacity='.4'/><stop offset='1' stop-color='#0b7a52' stop-opacity='.5'/></linearGradient><g id='em'><path d='${P(oct(1))}' fill='#0a7a54' fill-opacity='.75'/>${cut}<path d='${P(oct(.52))}' fill='url(#emt)'/><path d='${P(oct(1))}${P(oct(.76))}${P(oct(.52))}' fill='none' stroke='#e6fff5' stroke-opacity='.55' stroke-width='.45' stroke-linejoin='round'/><path d='M-4-6L2-7L-4 3Z' fill='#fff' fill-opacity='.5'/></g>`;
 const place=(n,gap,lo,hi,taken)=>{const pts=scatter(r,W,H,n,gap,taken);let s='';for(const p of pts){const k=lo+r()*(hi-lo),a=r1(r()*70-35);s+=wrap(W,H,p.x,p.y,19*k,(x,y)=>put('em',x,y,k,a))}return {s,pts}};
 const big=place(3,110,1.7,2.4,[]),small=place(5,56,.5,.95,big.pts),all=[...big.pts,...small.pts];
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${gem}</defs>`+field(r,W,H,{id:'o',n:3,gap:90,size:[2,3.2]}).s+small.s+big.s+field(r,W,H,{id:'s',n:7,gap:44,size:[.35,.9],op:[.7,1],taken:all}).s)};
// Evening sky: soft cloud streaks, a few gulls and warm glow.
M['sunset']=r=>{const W=320,H=220;let haze=`<defs><radialGradient id='hz'><stop offset='0' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs><g fill='url(#hz)'>`;
 for(let i=0;i<5;i++){const y=r1(20+i*44+r()*12),x=r1(r()*W),rx=r1(60+r()*60),ry=r1(5+r()*5);haze+=wrap(W,H,x,y,rx,(a,b)=>`<ellipse cx='${a}' cy='${b}' rx='${rx}' ry='${ry}'/>`)}
 haze+='</g>';const gull=`<path id='gu' d='M-11-1Q-5-7 0 0Q5-7 11-1Q5-4.4 0 1.6Q-5-4.4-11-1Z' fill='#fff' fill-opacity='.55'/>`;
 const o=field(r,W,H,{id:'o',n:3,gap:100,size:[2.6,4]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${gull}</defs>`+haze+o.s+field(r,W,H,{id:'gu',n:5,gap:55,size:[.5,1],rot:[-12,12],taken:o.pts}).s+field(r,W,H,{id:'s',n:3,gap:80,size:[.35,.7]}).s)};
M['ember']=r=>{const W=240,H=240;return svg(W,H,defs('ember','orb')+field(r,W,H,{id:'e',n:16,gap:30,size:[.4,1.2],rot:[-20,20],op:[.5,1]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[2,3]}).s)};
const flower=(id,petals)=>`<g id='${id}'>${Array.from({length:petals},(_,i)=>`<use href='#p' transform='rotate(${i*360/petals}) translate(0 -7)'/>`).join('')}<circle r='2.6' fill='#fff' fill-opacity='.7'/></g>`;
// Sweetheart: little hearts floating up past a bunch of glossy heart balloons (HEART_ART).
const HEART='M0 34C-10 24-50 2-50-24C-50-44-35-53-23-53C-11-53-3-45 0-37C3-45 11-53 23-53C35-53 50-44 50-24C50 2 10 24 0 34Z';
M['sweetheart']=r=>{const W=340,H=300,kinds=[['ha','#ff5c7e','#c4122f'],['hb','#ffc2d4','#f0709a'],['hc','#ff8fae','#e0315c']];
 const defs=kinds.map(([id,a,b])=>`<linearGradient id='${id}g' x1='0' y1='0' x2='.4' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient><g id='${id}'><path transform='scale(.2)' d='${HEART}' fill='url(#${id}g)'/><path d='M-7.500-4.500C-7.500-7.500-5.500-8.600-3.800-8.700' fill='none' stroke='#fff' stroke-opacity='.8' stroke-width='1.200' stroke-linecap='round'/></g>`.replace(/(\.\d)00/g,'$1')).join('');
 const a=field(r,W,H,{id:'ha',n:6,gap:80,size:[.7,1.7],rot:[-22,22]}),b=field(r,W,H,{id:'hb',n:7,gap:56,size:[.5,1.2],rot:[-22,22],taken:a.pts}),c=field(r,W,H,{id:'hc',n:7,gap:44,size:[.35,.9],rot:[-22,22],taken:[...a.pts,...b.pts]});
 return svg(W,H,`<defs>${defs}${DEF.orb}${DEF.spark}</defs>`+field(r,W,H,{id:'o',n:4,gap:80,size:[1.6,3]}).s+a.s+b.s+c.s+field(r,W,H,{id:'s',n:6,gap:60,size:[.35,.8]}).s)};
function heartArt(){const W=460,H=470,tie=[236,408];
 const tones={r:['#ff8a9c','#e0183c','#8a0620'],p:['#ffd0de','#f7769e','#c43a6c'],c:['#ff9db4','#ee3f68','#a5153c'],b:['#fff0f4','#ffb3c9','#e67a9c']};
 let g='';for(const [k,[a,b,c]] of Object.entries(tones))g+=`<radialGradient id='${k}' cx='.34' cy='.26' r='.85'><stop offset='0' stop-color='${a}'/><stop offset='.42' stop-color='${b}'/><stop offset='1' stop-color='${c}'/></radialGradient>`;
 const balloon=(k,x,y,z,rot)=>`<g transform='translate(${x} ${y}) rotate(${rot}) scale(${z})'><path d='M-5 42L0 33L5 42Z' fill='${tones[k][2]}'/><path d='${HEART}' fill='url(#${k})'/><path transform='translate(0 -1) scale(.9)' d='${HEART}' fill='none' stroke='#fff' stroke-opacity='.28' stroke-width='2'/><path d='M-39-23C-39-37-30-43-21-43' fill='none' stroke='#fff' stroke-opacity='.92' stroke-width='6' stroke-linecap='round'/><circle cx='-37' cy='-11' r='3' fill='#fff' fill-opacity='.85'/><path d='M38-22C36-6 22 8 8 20' fill='none' stroke='#fff' stroke-opacity='.3' stroke-width='4' stroke-linecap='round'/></g>`;
 const all=[['b',150,84,.78,-14],['p',318,82,.84,13],['c',234,62,.86,-2],['r',88,164,.92,-20],['c',384,168,.9,20],['b',302,184,.86,9],['p',168,182,.92,-9],['r',238,150,1.25,2]];
 let str='',bal='';for(const [k,x,y,z,rot] of all){const t=rot*Math.PI/180,kx=x-42*z*Math.sin(t),ky=y+42*z*Math.cos(t);str+=`M${r1(kx)} ${r1(ky)}Q${r1(kx+(tie[0]-kx)*.35)} ${r1(ky+(tie[1]-ky)*.6)} ${tie.join(' ')}`;bal+=balloon(k,x,y,z,rot)}
 return svg(W,H,`<defs>${g}</defs><path d='${str}M236 408q-10 26-4 56M236 408q12 24 6 50' fill='none' stroke='#ffe3ea' stroke-width='1.6' stroke-opacity='.85'/>${bal}<g fill='url(#r)'><path d='M236 408C218 388 196 392 200 406C202 420 222 418 236 408Z'/><path d='M236 408C254 388 276 392 272 406C270 420 250 418 236 408Z'/></g><circle cx='236' cy='408' r='6' fill='#ff8a9c'/>`);
}
M['indigo-fire']=r=>{const W=300,H=230;const comet=`<linearGradient id='ct' x1='1' x2='0'><stop offset='0' stop-color='#fff' stop-opacity='.75'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><g id='cm'><path d='M0-1.6L-64 0L0 1.6Z' fill='url(#ct)'/><circle r='4' fill='url(#og)'/><circle r='1.4' fill='#fff'/></g>`;
 const c=field(r,W,H,{id:'cm',n:5,gap:70,size:[1,1.6],rot:[26,34]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${comet}</defs>`+stars(r,W,H,30)+c.s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.4,2.4],taken:c.pts}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.35,.7],taken:c.pts}).s)};
M['cobalt-mint']=r=>{const W=220,H=240;return svg(W,H,defs('bubble')+field(r,W,H,{id:'b',n:22,gap:20,size:[.18,.6]}).s+field(r,W,H,{id:'b',n:4,gap:50,size:[1,1.7]}).s)};
const ribbons=(r,W,H,n,width)=>{let s=`<defs><linearGradient id='rb' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.45' stop-color='#fff' stop-opacity='.38'/><stop offset='1' stop-color='#fff' stop-opacity='.04'/></linearGradient></defs><g fill='none' stroke='url(#rb)' stroke-linecap='round'>`;
 for(let i=0;i<n;i++){const y=r1(H*(i+.5)/n+(r()-.5)*20),a=r1(20+r()*30);for(const oy of [-H,0,H])s+=`<path d='M-20 ${y+oy}C${r1(W*.3)} ${r1(y+oy-a)} ${r1(W*.6)} ${r1(y+oy+a)} ${W+20} ${y+oy}' stroke-width='${r1(width*(.5+r()))}'/><path d='M-20 ${r1(y+oy+5)}C${r1(W*.3)} ${r1(y+oy-a+5)} ${r1(W*.6)} ${r1(y+oy+a+5)} ${W+20} ${r1(y+oy+5)}' stroke-width='.8' stroke-opacity='.8'/>`}
 return s+'</g>'};
// Copper patina: ripples spreading on still water, with a few glossy bubbles.
M['copper']=r=>{const W=260,H=220;const pts=scatter(r,W,H,4,90);let s=`<g fill='none' stroke='#fff'>`;
 for(const p of pts){const k=16+r()*12;s+=wrap(W,H,p.x,p.y,k*3,(x,y)=>[1,1.8,2.7].map((m,i)=>`<ellipse cx='${x}' cy='${y}' rx='${r1(k*m)}' ry='${r1(k*m*.4)}' stroke-opacity='${[.4,.24,.12][i]}' stroke-width='${[1.4,1.1,.9][i]}'/>`).join(''))}
 s+='</g>';return svg(W,H,defs('bubble','spark')+s+field(r,W,H,{id:'b',n:6,gap:44,size:[.35,.9],taken:pts}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.3,.6],taken:pts}).s)};
// Gold card: glints passing over a metal credit card, which is CARD_ART. No bank or network marks.
M['gold-card']=r=>{const W=300,H=240;return svg(W,H,defs('orb','spark')+field(r,W,H,{id:'o',n:3,gap:100,size:[1.6,2.8],op:[.5,.8]}).s+field(r,W,H,{id:'s',n:7,gap:60,size:[.35,.9],op:[.7,1]}).s)};
function cardArt(){
 let lines='';for(let i=0;i<26;i++){const p=i*.24;let d='';for(let x=250;x<=660;x+=10)d+=`${d?'L':'M'}${x} ${r1(150+(58+i*2.4)*Math.sin(x/62+p)*Math.sin((x-250)/410*Math.PI))}`;lines+=`<path d='${d}'/>`}
 // Raised lettering: a dark copy below, a bright copy above.
 const emboss=(x,y,size,space,text,anchor='start')=>[['#3d2c04',1.4,.75],['#fff7d6',-.8,.9],['#e2c25e',0,1]].map(([c,o,a])=>`<text x='${x+o}' y='${y+o}' font-family='ui-monospace,Menlo,Consolas,monospace' font-weight='700' font-size='${size}' letter-spacing='${space}' text-anchor='${anchor}' fill='${c}' fill-opacity='${a}'>${text}</text>`).join('');
 const waves=[8,15,22,29].map(q=>`<path d='M${r1(q*.72)} ${r1(-q*.72)}A${q} ${q} 0 0 1 ${r1(q*.72)} ${r1(q*.72)}'/>`).join('');
 return svg(640,290,`<defs><linearGradient id='cg' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff6d2'/><stop offset='.45' stop-color='#dcb74a'/><stop offset='1' stop-color='#a37a14'/></linearGradient><linearGradient id='ho' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ffd1ec'/><stop offset='.25' stop-color='#b9d8ff'/><stop offset='.5' stop-color='#c8ffe2'/><stop offset='.75' stop-color='#fff3b0'/><stop offset='1' stop-color='#ffc2d4'/></linearGradient></defs><g fill='none' stroke='#fff3c2' stroke-opacity='.16' stroke-width='.8'>${lines}</g>
<g transform='translate(392 82)'><rect x='1.5' y='2.5' width='66' height='50' rx='9' fill='#2b1f04' fill-opacity='.45'/><rect width='66' height='50' rx='9' fill='url(#cg)' stroke='#7a5a10' stroke-width='1'/><path d='M0 17H22M0 33H22M44 17H66M44 33H66M22 0V12Q22 17 26 17H40Q44 17 44 12V0M22 50V38Q22 33 26 33H40Q44 33 44 38V50M22 17V33M44 17V33' fill='none' stroke='#6d4f0c' stroke-width='1.3'/></g>
<g transform='translate(474 107)' fill='none' stroke='#fff6d2' stroke-width='3.2' stroke-linecap='round'>${waves}</g>
<g transform='translate(548 82)'><rect width='58' height='42' rx='6' fill='url(#ho)' fill-opacity='.85'/><path d='M29 7L33 17L44 17.5L35.500 24L38.500 34.500L29 28.500L19.500 34.500L22.500 24L14 17.500L25 17Z' fill='#fff' fill-opacity='.75'/><path d='M0 30L30 0H44L2 42Z' fill='#fff' fill-opacity='.35'/></g>
${emboss(606,52,19,3,'ATLAS GOLD','end')}${emboss(606,188,23,1.500,'•••• •••• •••• 2026','end')}${emboss(606,230,13,2,'STUDENT MEMBER','end')}`.replace(/\n/g,'').replace(/(\d\.\d)00/g,'$1'));
}
// Slate azure: falling rain. The tile holds straight streaks; the CSS tilts the whole layer, so they fall along their own slant.
// The clouds they fall from are STORM_ART, and the splashes on the water are SPLASH_ART.
M['slate-azure']=r=>{const W=360,H=300;let far='',near='';
 for(let i=0;i<104;i++){const x=r1(r()*W),y=r1(r()*H),big=i%4===0,l=r1(big?34+r()*30:14+r()*16),w=big?1.7:1;
  for(const oy of [0,-H])if(y+l+oy>0){const d=`M${x} ${r1(y+oy)}h${w}v${l}h-${w}Z`;if(big)near+=`<path d='${d}'/>`;else far+=d}}
 return svg(W,H,`<defs><linearGradient id='rn' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#eaf6ff' stop-opacity='0'/><stop offset='1' stop-color='#eaf6ff' stop-opacity='.9'/></linearGradient></defs><path d='${far}' fill='#d8eeff' fill-opacity='.42'/><g fill='url(#rn)'>${near}</g>`)};
// One cloud: lit puffs stacked back to front, cut flat along the base and shaded towards it.
const puffCloud=(id,puffs,fill,shade)=>{const ends=puffs.map(q=>q[0]),l=Math.min(...ends),c=`<rect x='${l}' y='-34' width='${Math.max(...ends)-l}' height='34' rx='10'/>`+puffs.map(([x,y,q])=>`<circle cx='${x}' cy='${y}' r='${q}'/>`).join(''),x0=Math.min(...puffs.map(q=>q[0]-q[2])),x1=Math.max(...puffs.map(q=>q[0]+q[2])),top=Math.min(...puffs.map(q=>q[1]-q[2]));
 return `<clipPath id='${id}f'><path d='M${x0} ${top}H${x1}V0H${x0}Z'/></clipPath><clipPath id='${id}p'>${c}</clipPath><linearGradient id='${id}s' x1='0' y1='0' x2='0' y2='1'><stop offset='.3' stop-color='${shade}' stop-opacity='0'/><stop offset='1' stop-color='${shade}' stop-opacity='.92'/></linearGradient><g id='${id}' clip-path='url(#${id}f)'><g fill='url(#${fill})'>${c}</g><path clip-path='url(#${id}p)' d='M${x0} ${top}H${x1}V0H${x0}Z' fill='url(#${id}s)'/></g>`};
function stormArt(){const W=760,H=220;
 const puff=(id,...c)=>`<radialGradient id='${id}' cx='.62' cy='.2' r='.85'>${c.map(([o,k])=>`<stop offset='${o}' stop-color='${k}'/>`).join('')}</radialGradient>`;
 const big=puffCloud('A',[[-70,-104,56],[96,-100,54],[14,-128,70],[-134,-62,46],[156,-60,46],[-178,-28,31],[196,-26,29],[-104,-44,48],[118,-46,50],[-40,-60,58],[48,-64,62],[4,-36,46]],'pw','#3f6796');
 const small=puffCloud('B',[[-40,-52,38],[38,-48,34],[2,-66,42],[-78,-26,28],[78,-24,26],[-30,-28,34],[34,-28,34]],'pw','#456d9c');
 const dark=puffCloud('C',[[-80,-86,54],[70,-92,56],[-6,-112,62],[-150,-46,44],[146,-48,46],[-200,-22,25],[200,-22,25],[-70,-42,50],[74,-44,50],[0,-46,54]],'pd','#1d3557');
 return svg(W,H,`<defs>${puff('pw',[0,'#fff'],[.5,'#eef6fe'],[.82,'#c9def3'],[1,'#a3c1e2'])}${puff('pd',[0,'#9dbcdf'],[.5,'#7697c1'],[1,'#50729f'])}${big}${small}${dark}<radialGradient id='sun'><stop offset='0' stop-color='#dff4ff' stop-opacity='.85'/><stop offset='.4' stop-color='#8fd2ff' stop-opacity='.4'/><stop offset='1' stop-color='#6cc0ff' stop-opacity='0'/></radialGradient></defs><circle cx='640' cy='100' r='100' fill='url(#sun)'/>`+put('C',318,162,.88)+put('C',545,172,.94)+put('B',196,164,1.02)+put('A',446,212));
}
// Splashes on the water. Six animated splashes on different clocks are reused across the strip, and each one
// jumps to a new spot after every splash so the rain never lands in a visible rhythm.
function splashArt(){const W=720,H=90;let k='',s='';
 [1.1,1.35,1.6,1.25,1.5,1.75].forEach((T,i)=>{const b=`begin='-${r1(i*.7)}s' repeatCount='indefinite'`,an=(at,v,t)=>`<animate attributeName='${at}' values='${v}'${t?` keyTimes='${t}'`:''} dur='${T}s' ${b}/>`;
  k+=`<g id='k${i}'><animateTransform attributeName='transform' type='translate' calcMode='discrete' values='0 0;44 -9;-37 7;15 12;-52 -6' dur='${r1(T*50)/10}s' ${b}/>`+
   `<ellipse rx='26' ry='6'>${an('rx','2;28')}${an('ry','.5;6.5')}${an('stroke-opacity','.95;0')}</ellipse><ellipse rx='13' ry='3'>${an('rx','0;0;17','0;.18;1')}${an('ry','0;0;4','0;.18;1')}${an('stroke-opacity','0;.9;0','0;.2;1')}</ellipse>`+
   `<path d='M0 0V-13M-3-1L-9-9M3-1L9-9' stroke-opacity='0'>${an('stroke-opacity','1;1;0;0','0;.2;.36;1')}</path><g fill='#eaf6ff' stroke='none' fill-opacity='0'>${an('fill-opacity','1;1;0;0','0;.3;.42;1')}${[-9,1,8].map((x,n)=>`<circle r='1.3'>${an('cx',`0;${x};${x}`,'0;.42;1')}${an('cy',`0;-${13+n*3%5};0;0`,'0;.2;.42;1')}</circle>`).join('')}</g></g>`});
 for(let i=0;i<26;i++){const y=14+(i*.5698%1)*68,x=40+(i*.7549%1)*640;s+=put('k'+i%6,r1(x),r1(y),(.4+y/95)*(.8+i%5*.09))}
 return svg(W,H,`<defs>${k}</defs><g fill='none' stroke='#d8eeff' stroke-width='1.6' stroke-linecap='round'>${s}</g>`).replace('viewBox',"preserveAspectRatio='none' viewBox");
}
// Chrome orbs: glossy metal spheres with a horizon reflection.
M['graphite-rose']=r=>{const W=280,H=230;const chrome=`<linearGradient id='chg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.7'/><stop offset='.46' stop-color='#fff' stop-opacity='.14'/><stop offset='.54' stop-color='#fff' stop-opacity='.04'/><stop offset='1' stop-color='#fff' stop-opacity='.42'/></linearGradient><g id='ch'><circle r='10' fill='url(#chg)' stroke='#fff' stroke-opacity='.5' stroke-width='.5'/><ellipse cy='-5.4' rx='5.6' ry='2.8' fill='#fff' fill-opacity='.55'/><path d='M-9 1.4Q0 4.4 9 1.4' stroke='#fff' stroke-opacity='.45' stroke-width='.6' fill='none'/></g>`;
 const big=field(r,W,H,{id:'ch',n:3,gap:100,size:[1.6,2.4]}),small=field(r,W,H,{id:'ch',n:6,gap:44,size:[.5,1.2],taken:big.pts});
 return svg(W,H,`<defs>${chrome}${DEF.spark}</defs>`+big.s+small.s+field(r,W,H,{id:'s',n:6,gap:40,size:[.3,.7],taken:[...big.pts,...small.pts]}).s)};
M['aurora']=r=>{const W=320,H=240;let s=`<defs><linearGradient id='au' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.55' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs><g fill='url(#au)'>`;
 for(let i=0;i<3;i++){const y=r1(20+i*70),a=r1(20+r()*20);for(const oy of [-H,0,H]){const Y=y+oy;s+=`<path d='M-10 ${Y+20}C${W*.25} ${r1(Y-a)} ${W*.5} ${r1(Y+a+20)} ${W+10} ${Y+20}V${Y+90}C${W*.5} ${r1(Y+a+70)} ${W*.25} ${r1(Y-a+80)} -10 ${Y+90}Z'/>`}}
 s+='</g><g stroke=\'#fff\' stroke-opacity=\'.1\' stroke-width=\'1\'>';for(let x=4;x<W;x+=9)s+=`<path d='M${x} 0V${H}'/>`;
 return svg(W,H,s+'</g>'+defs('spark')+stars(r,W,H,30)+field(r,W,H,{id:'s',n:4,gap:70,size:[.35,.7]}).s)};
// Tropical: whole and sliced fruit in their own colours, over a sea and sand card (TROPIC_ART).
M['tropical']=r=>{const W=360,H=270,seg=(n,R,c)=>Array.from({length:n},(_,i)=>`<path transform='rotate(${r1(i*360/n)})' d='M0-2.2L${r1(R*.62*Math.sin(Math.PI/n)*1.25)} ${r1(-R*.86)}Q0 ${r1(-R*1.02)} ${r1(-R*.62*Math.sin(Math.PI/n)*1.25)} ${r1(-R*.86)}Z' fill='${c}'/>`).join('');
 const leaf=(a,l,c)=>`<path transform='rotate(${a})' d='M0 0C${-l*.2} ${-l*.4} ${-l*.12} ${-l*.8} 0 ${-l}C${l*.12} ${-l*.8} ${l*.2} ${-l*.4} 0 0Z' fill='${c}'/>`;
 const fruit={
  or:`<circle r='22' fill='#f58a12'/><circle r='19.6' fill='#ffe9bd'/>${seg(9,20,'#ff9f22')}<path d='M-15-12A19.5 19.5 0 0 1-3-19' stroke='#fff' stroke-opacity='.75' stroke-width='2' fill='none' stroke-linecap='round'/>`,
  ki:`<circle r='17' fill='#7a5228'/><circle r='15.4' fill='#8ecb3a'/><circle r='11' fill='#a9dc55'/><ellipse rx='4.6' ry='3.8' fill='#f4f8d8'/>${Array.from({length:14},(_,i)=>`<ellipse transform='rotate(${r1(i*25.7)})' cy='-7.4' rx='.9' ry='1.8' fill='#1d1a10'/>`).join('')}`,
  wm:`<path d='M-27-8A27 27 0 0 0 27-8Z' fill='#1f8a3d'/><path d='M-24-8A24 24 0 0 0 24-8Z' fill='#e9f7cf'/><path d='M-21.5-8A21.5 21.5 0 0 0 21.5-8Z' fill='#ff4660'/>${[[-13,-3],[-5,-2],[4,-3],[12,-2],[-8,5],[1,5],[8,4]].map(([x,y])=>`<ellipse cx='${x}' cy='${y}' rx='1.2' ry='2' fill='#2a0c10'/>`).join('')}`,
  pi:`${leaf(-38,20,'#23803a')}${leaf(38,20,'#23803a')}${leaf(-18,26,'#2f9c48')}${leaf(18,26,'#2f9c48')}${leaf(0,29,'#45b75c')}<ellipse cy='19' rx='15' ry='21' fill='#f6b21e'/><g stroke='#b9700a' stroke-opacity='.75' stroke-width='1.1' fill='none'><path d='M-14 12L6 38M-9 3L13 30M0-1L15 18M14 12L-6 38M9 3L-13 30M0-1L-15 18'/></g><path d='M-9 8Q-12 17-9 26' stroke='#fff' stroke-opacity='.6' stroke-width='2.2' fill='none' stroke-linecap='round'/>`,
  co:`<circle r='20' fill='#5b3417'/><circle r='17' fill='#fffaf0'/><circle cx='1' cy='1' r='12' fill='#dfe9e6'/><path d='M-10-4A12 12 0 0 1 1-11' stroke='#a9bdb8' stroke-width='2' fill='none' stroke-linecap='round'/>`,
  dr:`<path d='M-17 0Q-22-12-13-15Q-13-22-3-19Q4-25 9-17Q19-17 17-6Q24 2 16 9Q14 19 4 17Q-4 23-10 15Q-20 12-17 0Z' fill='#e8307f'/><circle r='12.8' fill='#fff7fb'/>${Array.from({length:20},()=>{const a=r()*6.283,q=Math.sqrt(r())*10.5;return `<circle cx='${r1(Math.cos(a)*q)}' cy='${r1(Math.sin(a)*q)}' r='.9' fill='#241018'/>`}).join('')}`};
 const at=[['pi',62,62,1.15,-14],['or',158,44,1.05,20],['wm',262,70,1.1,-18],['ki',330,140,1,0],['co',122,152,1.05,10],['dr',222,168,1.1,0],['or',30,216,.75,60],['ki',172,232,.75,40],['wm',300,232,.85,24]];
 let s='';for(const [id,x,y,k,a] of at)s+=wrap(W,H,x,y,46*k,(X,Y)=>put(id,X,Y,k,a));
 return svg(W,H,`<defs>${Object.entries(fruit).map(([id,d])=>`<g id='${id}'>${d}</g>`).join('')}${DEF.bubble}</defs>`+field(r,W,H,{id:'b',n:7,gap:46,size:[.3,.8]}).s+s)};
// A turquoise sea with foam lines meeting coral sand on a crisp edge, stretched to fill the card.
const tropicArt=()=>{const edge=o=>`M${620+o} 0C${560+o} 90 ${680+o} 170 ${600+o} 270S${560+o} 370 ${590+o} 400`;
 return svg(1000,400,`<defs><linearGradient id='t'><stop offset='0' stop-color='#033640'/><stop offset='.35' stop-color='#077482'/><stop offset='.62' stop-color='#12a3a6'/></linearGradient><linearGradient id='n' x1='0' y1='0' x2='1' y2='1'><stop offset='.4' stop-color='#f0665a'/><stop offset='1' stop-color='#d93a68'/></linearGradient></defs><rect width='1000' height='400' fill='url(#n)'/><path d='${edge(40)}H0V0Z' fill='#ff9a80' fill-opacity='.7'/><path d='${edge(16)}H0V0Z' fill='#e8fbf6'/><path d='${edge(0)}H0V0Z' fill='url(#t)'/><path d='${edge(-38)}M0 0' stroke='#fff' stroke-opacity='.35' stroke-width='5' fill='none'/><path d='${edge(-90)}' stroke='#fff' stroke-opacity='.16' stroke-width='4' fill='none'/>`).replace("viewBox","preserveAspectRatio='none' viewBox")};
M['nebula']=r=>{const W=300,H=240;let swirl=`<g fill='none' stroke='#fff' stroke-linecap='round'>`;
 for(const p of scatter(r,W,H,2,120)){const k=40+r()*20;swirl+=wrap(W,H,p.x,p.y,k*1.3,(x,y)=>`<path d='M${r1(x-k)} ${y}A${k} ${r1(k*.45)} -20 1 1 ${r1(x+k*.9)} ${r1(y+k*.25)}' stroke-opacity='.18' stroke-width='5'/><path d='M${r1(x-k*.6)} ${r1(y+4)}A${r1(k*.6)} ${r1(k*.25)} -20 1 1 ${r1(x+k*.6)} ${r1(y+k*.15)}' stroke-opacity='.25' stroke-width='2'/>`)}
 return svg(W,H,defs('orb','spark')+swirl+'</g>'+stars(r,W,H,40)+field(r,W,H,{id:'o',n:5,gap:60,size:[1,2.4]}).s+field(r,W,H,{id:'s',n:6,gap:44,size:[.3,.75]}).s)};
M['cherry']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:5,gap:70,size:[1,1.6],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.spark}</defs>`+f.s+field(r,W,H,{id:'p',n:10,gap:28,size:[.6,1.1],rot:[-180,180],taken:f.pts}).s+field(r,W,H,{id:'s',n:3,gap:70,size:[.3,.6]}).s)};
// Pine amber: fireflies over a pine forest at sunset, which is PINE_ART along the bottom of the card.
M['pine-amber']=r=>{const W=300,H=240,fly=`<radialGradient id='pf'><stop offset='0' stop-color='#fff3c4'/><stop offset='.3' stop-color='#ffc65a' stop-opacity='.7'/><stop offset='1' stop-color='#ffa51e' stop-opacity='0'/></radialGradient><circle id='ff' r='10' fill='url(#pf)'/>`;
 return svg(W,H,`<defs>${fly}</defs>`+field(r,W,H,{id:'ff',n:14,gap:40,size:[.25,.75],op:[.6,1]}).s)};
// Three ridges of pines, darkest in front, against a low amber sun. Tiles sideways without a seam.
function pineArt(r){const W=720,H=300;
 const tree=(x,y,h)=>{const w=h*.24;let d='';for(let i=0;i<5;i++){const t=y-h+h*.17*i,q=w*(.34+i*.165);d+=`M${r1(x)} ${r1(t)}L${r1(x+q)} ${r1(t+h*.3)}Q${r1(x)} ${r1(t+h*.24)} ${r1(x-q)} ${r1(t+h*.3)}Z`}return d+`M${r1(x-h*.02)} ${r1(y-h*.1)}h${r1(h*.04)}V${r1(y+4)}h${r1(-h*.04)}Z`};
 const ridge=(n,base,amp,lo,hi,fill,ph)=>{const y=x=>base+amp*Math.sin(x/W*Math.PI*2+ph)+amp*.4*Math.sin(x/W*Math.PI*6+ph);let d=`M0 ${H}`;for(let x=0;x<=W;x+=24)d+=`L${x} ${r1(y(x))}`;d+=`L${W} ${H}Z`;
  for(let i=0;i<n;i++){const x=(i+r()*.7)*W/n,h=lo+r()*(hi-lo);for(const o of [-W,0,W])if(x+o>-40&&x+o<W+40)d+=tree(x+o,y(x)+12,h)}return `<path d='${d}' fill='${fill}'/>`};
 return svg(W,H,ridge(30,196,12,44,78,'#6b5a1e',0)+ridge(22,228,12,64,110,'#1f5a3c',2)+ridge(13,268,9,92,158,'#072a1e',4));
}

// Rose gold: gold leaf drifting over satin, with a metal rose (ROSE_ART).
M['rose-gold']=r=>{const W=300,H=240,foil=`<linearGradient id='fo' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff0dc'/><stop offset='.5' stop-color='#f0b08e'/><stop offset='1' stop-color='#a8583f'/></linearGradient><path id='fk' d='M-8-2L-3-7L3-5L8-6L6 1L8 5L1 6L-5 4Z' fill='url(#fo)'/>`;
 return svg(W,H,`<defs>${foil}${DEF.orb}${DEF.spark}</defs>`+field(r,W,H,{id:'o',n:3,gap:90,size:[1.6,2.8]}).s+field(r,W,H,{id:'fk',n:15,gap:32,size:[.15,.75],rot:[0,360],op:[.6,1]}).s+field(r,W,H,{id:'s',n:5,gap:60,size:[.35,.8]}).s)};
function roseArt(){
 const petal=(a,R,w,g)=>`<g transform='rotate(${r1(a)})'><path d='M0 0C${r1(-w)} ${r1(-R*.2)} ${r1(-w*1.15)} ${r1(-R*.85)} ${r1(-w*.35)} ${r1(-R)}Q0 ${r1(-R*1.09)} ${r1(w*.45)} ${r1(-R*.97)}C${r1(w*1.15)} ${r1(-R*.8)} ${r1(w)} ${r1(-R*.2)} 0 0Z' fill='url(#${g})' stroke='#5e2230' stroke-opacity='.55' stroke-width='1'/><path d='M${r1(-w*.78)} ${r1(-R*.8)}Q${r1(-w*.5)} ${r1(-R*.99)} 0 ${r1(-R*1.01)}T${r1(w*.8)} ${r1(-R*.78)}' stroke='#fff1e4' stroke-opacity='.85' stroke-width='1.6' fill='none' stroke-linecap='round'/></g>`;
 let rose='';[[7,112,56],[6,92,50],[6,73,42],[5,55,33],[5,39,24],[4,25,16]].forEach(([n,R,w],k)=>{for(let i=0;i<n;i++)rose+=petal(i*360/n+k*27,R,w,'p'+k%2)});
 const leaf=(a,l)=>`<g transform='rotate(${a})'><path d='M0-80C-34-104-30-${l-26} 0-${l}C30-${l-26} 34-104 0-80Z' fill='url(#p2)' stroke='#5e2230' stroke-opacity='.5'/><path d='M0-88V-${l-8}' stroke='#fff1e4' stroke-opacity='.5'/></g>`;
 return svg(400,400,`<defs>${[['p0','#ffe3cf','#d98a76','#8f3f48'],['p1','#fbd0bb','#c97264','#7c3040'],['p2','#f2c1a2','#b86a55','#5e2a30']].map(([id,a,b,c])=>`<linearGradient id='${id}' x1='.2' y1='0' x2='.7' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='.45' stop-color='${b}'/><stop offset='1' stop-color='${c}'/></linearGradient>`).join('')}<radialGradient id='sh'><stop offset='.45' stop-color='#1e0810' stop-opacity='.6'/><stop offset='1' stop-color='#1e0810' stop-opacity='0'/></radialGradient></defs><circle cx='206' cy='212' r='160' fill='url(#sh)'/><g transform='translate(200 200)'>${leaf(62,176)}${leaf(112,166)}${leaf(238,172)}${leaf(-68,160)}${rose}<path d='M-9 2A9 9 0 1 1 5 8A6 6 0 1 1-3-3' fill='none' stroke='#fff1e4' stroke-opacity='.9' stroke-width='2' stroke-linecap='round'/></g>`);
}
// Synthwave: stars over a striped neon sun, mountains and a glowing grid (SYNTH_ART).
M['crimson-violet']=r=>{const W=300,H=240;return svg(W,H,`<defs>${DEF.spark}</defs>`+stars(r,W,H,40)+field(r,W,H,{id:'s',n:4,gap:80,size:[.3,.7]}).s)};
function synthArt(r){const W=1200,H=360,hy=236,sx=880;
 let cuts='';for(let i=0;i<8;i++)cuts+=`<rect x='${sx-130}' y='${r1(134+i*15)}' width='260' height='${r1(1.5+i*1.25)}'/>`;
 let grid='';for(let i=-34;i<=34;i++)grid+=`M${sx+i*12} ${hy}L${sx+i*110} ${H}`;for(let i=0;i<9;i++){const y=r1(hy+(H-hy)*(i/8.5)**2);grid+=`M0 ${y}H${W}`}
 const range=(lo,hi,step)=>{let d=`M0 ${hy}`,x=0,up=0;const pts=[];while(x<W){x+=step*(.6+r()*.8);up=!up;const near=Math.min(1,Math.abs(x-sx)/260);pts.push([r1(Math.min(x,W)),r1(hy-(up?lo+r()*(hi-lo):lo*.35)*(.25+.75*near))])}return d+pts.map(p=>'L'+p.join(' ')).join('')+`L${W} ${hy}Z`};
 return svg(W,H,`<defs><linearGradient id='su' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffd84f'/><stop offset='.42' stop-color='#ff7a3c'/><stop offset='.72' stop-color='#ff2e78'/><stop offset='1' stop-color='#c81e8c'/></linearGradient><radialGradient id='gw'><stop offset='.35' stop-color='#ff3f7e' stop-opacity='.65'/><stop offset='1' stop-color='#ff2e78' stop-opacity='0'/></radialGradient><mask id='cm'><rect width='${W}' height='${H}' fill='#fff'/><g fill='#000'>${cuts}</g></mask><linearGradient id='fl' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#7a1470'/><stop offset='.25' stop-color='#2a0a52'/><stop offset='1' stop-color='#12042c'/></linearGradient><linearGradient id='mt' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#5a22b8'/><stop offset='1' stop-color='#260a56'/></linearGradient></defs><circle cx='${sx}' cy='150' r='230' fill='url(#gw)'/><circle cx='${sx}' cy='140' r='108' fill='url(#su)' mask='url(#cm)'/><path d='${range(40,96,44)}' fill='url(#mt)' stroke='#ff62c8' stroke-opacity='.75' stroke-width='1.6' stroke-linejoin='round'/><path d='${range(22,54,34)}' fill='#1a0640' stroke='#5fe0ff' stroke-opacity='.7' stroke-width='1.4' stroke-linejoin='round'/><rect y='${hy}' width='${W}' height='${H-hy}' fill='url(#fl)'/><path d='${grid}' stroke='#ff4fc0' stroke-opacity='.7' stroke-width='1.4'/><path d='M0 ${hy}H${W}' stroke='#ffd0f0' stroke-width='2.4'/>`).replace('viewBox',"preserveAspectRatio='xMaxYMid slice' viewBox");
}
// Flamingo: plain fish-scale arcs, in the same simple line style as Ocean's waves.
M['flamingo']=()=>{const R=40,W=R*2,H=R*2;let s='';
 // An inner ring runs on past the half circle until it meets the scale in front of it.
 const ring=(x,y,q,o,w)=>{const m=(q*q+R*R)/(2*R),d=Math.sqrt(2*q*q-m*m),ex=r1((m+d)/2),ey=r1((m-d)/2);return `<path d='M${r1(x-ex)} ${r1(y+ey)}A${q} ${q} 0 0 1 ${r1(x+ex)} ${r1(y+ey)}' stroke-opacity='${o}' stroke-width='${w}'/>`};
 for(const [x,y] of [[0,0],[W,0],[R,R],[0,H],[W,H],[R,R+H]])s+=ring(x,y,R,.3,2)+ring(x,y,R*.8,.16,1.2)+`<circle cx='${x}' cy='${y-10}' r='3' fill='#fff' fill-opacity='.24' stroke='none'/>`;
 return svg(W,H,`<g fill='none' stroke='#fff' stroke-linecap='round'>${s}</g>`)};
// Onyx: plain stacked cubes in thin lines, with the tops a touch lighter.
M['onyx']=()=>{const W=64,H=111,R=37,h=18.5;let s='';
 for(const [x,y] of [[0,0],[W,0],[W/2,H/2],[0,H],[W,H]])s+=`<path d='M${x} ${r1(y-R)}l32 ${h}l-32 ${h}l-32-${h}Z' fill='#fff' fill-opacity='.13'/><path d='M${x} ${y}l32-${h}v${R}l-32 ${h}Z' fill='#000' fill-opacity='.14'/><path d='M${x} ${r1(y-R)}l32 ${h}v${R}M${x} ${r1(y-R)}l-32 ${h}M${x} ${y}l32-${h}M${x} ${y}l-32-${h}M${x} ${y}v${R}' stroke='#fff' stroke-opacity='.3' stroke-width='1.3'/>`;
 return svg(W,H,`<g fill='none' stroke-linejoin='round'>${s}</g>`)};
// Royal gold: faceted gold gems and glints. The light beams are on the card itself, so they never cut at a tile edge.
M['royal-gold']=r=>{const W=300,H=230;const gem=`<g id='gm'><path d='M-8-3L-4-8H4L8-3L0 8Z' fill='#ffe39a' fill-opacity='.2' stroke='#ffe39a' stroke-opacity='.55' stroke-width='.6'/><path d='M-8-3H8M-4-8L-2-3L0 8L2-3L4-8' stroke='#ffe39a' stroke-opacity='.4' stroke-width='.5' fill='none'/><path d='M-5.4-6.4L-3.4-4' stroke='#ffe39a' stroke-opacity='.9' stroke-width='.9' stroke-linecap='round'/></g>`;
 const g=field(r,W,H,{id:'gm',n:6,gap:56,size:[1,2],rot:[-20,20]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${gem}</defs>`+g.s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.4,2.4],taken:g.pts}).s+field(r,W,H,{id:'s',n:8,gap:36,size:[.3,.8],op:[.6,1],taken:g.pts}).s)};
// Mocha: glossy coffee beans and curls of steam.
M['mocha']=r=>{const W=260,H=230;const bean=`<g id='cb'><ellipse rx='6' ry='8.5' fill='#fff' fill-opacity='.22' stroke='#fff' stroke-opacity='.42' stroke-width='.5'/><path d='M0-7.5C-2.6-3 2.6 3 0 7.5' stroke='#fff' stroke-opacity='.6' stroke-width='1' fill='none'/><ellipse cx='-2.7' cy='-3.6' rx='1.3' ry='2.6' transform='rotate(20 -2.7 -3.6)' fill='#fff' fill-opacity='.55'/></g>`;
 const steam=`<linearGradient id='smg' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.45' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><g id='sm' fill='none' stroke='url(#smg)' stroke-linecap='round'><path d='M0 24C-5 14 5 8 0 0S-4-14 0-24' stroke-width='5'/><path d='M9 20C5 12 13 6 9-4' stroke-width='3'/></g>`;
 const st=field(r,W,H,{id:'sm',n:3,gap:90,size:[1.4,1.9],rot:[-8,8]}),b=field(r,W,H,{id:'cb',n:7,gap:40,size:[.7,1.3],rot:[-180,180],taken:st.pts});
 return svg(W,H,`<defs>${bean}${steam}${DEF.bubble}</defs>`+st.s+b.s+field(r,W,H,{id:'b',n:6,gap:30,size:[.25,.6],taken:[...st.pts,...b.pts]}).s)};
// Twilight: crescent moons, twinkling stars and a few night clouds.
M['twilight']=r=>{const W=300,H=230;const moon=`<g id='mn'><circle r='16' fill='url(#og)'/><path d='M2-10A10 10 0 1 0 10 5A8.2 8.2 0 1 1 2-10Z' fill='#fff' fill-opacity='.5'/></g>`;
 const m=field(r,W,H,{id:'mn',n:1,gap:200,size:[2.2,2.2],rot:[-10,10]}),c=field(r,W,H,{id:'c',n:3,gap:90,size:[.9,1.4],taken:m.pts});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${DEF.cloud}${moon}</defs>`+stars(r,W,H,36)+c.s+m.s+field(r,W,H,{id:'s',n:7,gap:40,size:[.3,.75],op:[.6,1],taken:[...m.pts,...c.pts]}).s)};
// Lavender: snowflakes and soft light, over lavender fading to ice blue.
M['lavender']=r=>{const W=300,H=240,flake=`<g id='sf' fill='none' stroke='#fff' stroke-linecap='round' stroke-linejoin='round'>${[0,60,120,180,240,300].map(a=>`<g transform='rotate(${a})'><path d='M0-2V-10M0-5L-2.4-7.2M0-5L2.4-7.2M0-7.6L-1.6-9.2M0-7.6L1.6-9.2' stroke-width='.75' stroke-opacity='.8'/><path d='M0-2.9L2.5-1.45' stroke-width='.6' stroke-opacity='.6'/></g>`).join('')}<path d='M0-2.9L2.5-1.45V1.45L0 2.9L-2.5 1.45V-1.45Z' fill='#fff' fill-opacity='.25' stroke='none'/></g>`;
 const big=field(r,W,H,{id:'sf',n:4,gap:92,size:[2.2,3.3],rot:[0,60]}),sm=field(r,W,H,{id:'sf',n:8,gap:38,size:[.6,1.2],rot:[0,60],op:[.6,1],taken:big.pts});
 return svg(W,H,`<defs>${DEF.orb}${flake}</defs>`+stars(r,W,H,26)+field(r,W,H,{id:'o',n:3,gap:90,size:[2,3.2]}).s+big.s+sm.s)};
// Amalfi: seagulls gliding over an Italian cliff town (COAST_ART), with a wooden sailing boat (BOAT_ART) rocking on the sea.
M['amalfi']=()=>{const W=760,H=170,wing=(d,t)=>`<path d='${d}' fill='url(#gw)'/><path d='${t}' fill='#2b3442'/>`;
 const gull=`<g id='gl'>${wing('M3-1C0-13-9-21-23-25C-17-16-12-8-7 1Z','M-23-25L-14.5-20.5L-17-16Z')}<path d='M-13 2C-7-3.500 6-4.500 13-2C16-2 17-.5 17 .5C12 4.500-5 6-13 2Z' fill='#fff'/><path d='M-12 2l-10-1.500 3 5Z' fill='#eef3f8'/><path d='M16.500-1l6.500 1.700-6.500 1Z' fill='#f29a2e'/><circle cx='13.600' cy='-.6' r='.8' fill='#1c2430'/>${wing('M5 0C9-13 19-21 35-24C27-14 15-3-4 2.500Z','M35-24L25-19.500L29-15.800Z')}</g>`.replace(/(\.\d)00/g,'$1');
 return svg(W,H,`<defs><linearGradient id='gw' x1='0' y1='0' x2='.3' y2='1'><stop offset='0' stop-color='#a9b8c8'/><stop offset='.55' stop-color='#f3f7fb'/><stop offset='1' stop-color='#fff'/></linearGradient>${gull}</defs>`+put('gl',90,74,.8,-6)+put('gl',236,42,1.15,4)+put('gl',330,88,.55,-10)+put('gl',470,54,.9,-4)+put('gl',560,28,.5,6)+put('gl',668,80,.7,2))};
function coastArt(r){const W=1200,H=420,sea=212;
 const pick=a=>a[Math.floor(r()*a.length)],walls=['#f7d9a0','#f2b48a','#ef9f86','#fbeed6','#f6c667','#e98a6b','#fff4e2','#f4c3b4'];
 const slope=x=>x<930?sea:sea-178*Math.pow((x-930)/270,.72);
 const bush=(x,y,q,c)=>`<circle cx='${r1(x)}' cy='${r1(y)}' r='${r1(q)}' fill='${c}'/>`;
 const house=(x,y,w,h)=>{const c=pick(walls),sh=pick(['#2f6f73','#3b6ea0','#8a4a2c']),n=w>30?3:2,rows=h>34?2:1;let o=`<path d='M${x} ${y}v-${h}h${w}v${h}Z' fill='${c}'/><path d='M${x+w-6} ${y}v-${h}h6v${h}Z' fill='#7a3b2a' fill-opacity='.22'/>`;
  o+=r()<.62?`<path d='M${x-2} ${y-h}l4-7h${w-4}l4 7Z' fill='#c8573a'/><path d='M${x-2} ${y-h}h${w+4}v1.500h-${w+4}Z' fill='#8f3a26'/>`.replace('1.500','1.5'):`<path d='M${x-1} ${y-h-3}h${w+2}v3h-${w+2}Z' fill='#fff' fill-opacity='.85'/>`;
  for(let a=0;a<rows;a++)for(let b=0;b<n;b++){const wx=r1(x+3+b*(w-8)/n),wy=r1(y-h+7+a*16);o+=`<path d='M${wx} ${wy+9}v-6.500a2.500 2.500 0 0 1 5 0v6.500Z' fill='${sh}'/>`.replace(/(\.\d)00/g,'$1')}
  return o};
 let town='',green='';
 for(let row=0;row<6;row++){const y=sea-4-row*29;let x=950+row*row*7+row*14;while(x<W){const w=Math.round(23+r()*15),h=Math.round(27+r()*19);if(y-h>slope(x)-26){town=house(Math.round(x),Math.round(y),w,h)+town;if(r()<.55)green+=bush(x+w,y-1,4+r()*4,pick(['#2f7d4a','#3f9455','#24653f']))+bush(x+w+6,y+1,3+r()*3,pick(['#d23b86','#3f9455','#e0559a']))}x+=w+2+r()*7}}
 let ridge=`M905 ${sea}`;for(let x=918;x<=W;x+=14)ridge+=`L${x} ${r1(slope(x)-6-r()*9)}`;
 const cypress=(x,y,h)=>`<path d='M${x} ${y}c-${r1(h*.17)}-${r1(h*.3)}-${r1(h*.1)}-${r1(h*.75)} 0-${h}c${r1(h*.1)} ${r1(h*.25)} ${r1(h*.17)} ${r1(h*.7)} 0 ${h}Z' fill='#1f5a3a'/>`;
 const pine=(x,y,q)=>`<path d='M${x-1.2} ${y}l1-${q*1.5}h1.2l1 ${q*1.5}Z' fill='#6b4326'/><ellipse cx='${x}' cy='${y-q*1.6}' rx='${q}' ry='${r1(q*.42)}' fill='#2c7345'/><ellipse cx='${x-2}' cy='${r1(y-q*1.75)}' rx='${r1(q*.7)}' ry='${r1(q*.26)}' fill='#4c9a5c'/>`;
 const church=`<g transform='translate(1068 118)'><path d='M-30 0v-26h60v26Z' fill='#fbeed6'/><path d='M22 0v-26h8v26Z' fill='#7a3b2a' fill-opacity='.2'/><path d='M-17-26v-10h34v10Z' fill='#fff4e2'/><path d='M-19-36C-19-58-8-66 0-68C8-66 19-58 19-36Z' fill='url(#dm)'/><path d='M-10-37C-11-54-4-64 0-68C4-64 11-54 10-37M-19-44H19M-16-54H16' fill='none' stroke='#f6d36a' stroke-width='1.6'/><path d='M-3-68v-7h6v7Z' fill='#fff4e2'/><circle cy='-77' r='2.200' fill='#e0a92e'/><path d='M-6 0v-12a6 6 0 0 1 12 0v12Z' fill='#7a4a30'/><circle cy='-31' r='2.600' fill='#3b6ea0'/><path d='M36 0v-56h17v56Z' fill='#f6d9a6'/><path d='M34-56h21l-10.500-14Z' fill='#c8573a'/><path d='M41-38v-8a3.500 3.500 0 0 1 7 0v8Z' fill='#5a3a2a'/><path d='M36-30h17v2h-17Z' fill='#fff' fill-opacity='.8'/></g>`.replace(/(\.\d)00/g,'$1');
 let beach='';[[948,'#e8743b'],[970,'#2f7fb8'],[992,'#e8743b'],[1016,'#f0b93a'],[1042,'#2f7fb8'],[1070,'#e8743b'],[1100,'#f0b93a'],[1130,'#2f7fb8'],[1160,'#e8743b'],[1186,'#f0b93a']].forEach(([x,c],n)=>{const y=sea+3+n%2*3;beach+=`<path d='M${x} ${y+4}v-13' stroke='#6b4326' stroke-width='1'/><path d='M${x-9} ${y-7}a9 7 0 0 1 18 0Z' fill='${c}'/><path d='M${x-3} ${y-7}q0-6 3-7q3 1 3 7Z' fill='#fff' fill-opacity='.9'/>`});
 let waves='',glit='';for(let n=0;n<70;n++){const t=r()**1.4,y=sea+12+t*(H-sea-14),x=r()*W,l=8+t*40;waves+=`M${r1(x)} ${r1(y)}q${r1(l/4)}-${r1(1+t*4)} ${r1(l/2)} 0t${r1(l/2)} 0`}
 for(let n=0;n<46;n++){const t=r(),y=sea+2+t*t*120,x=742+(r()-.5)*(36+t*190);glit+=`<ellipse cx='${r1(x)}' cy='${r1(y)}' rx='${r1(3+t*11)}' ry='${r1(.7+t*1.2)}' fill-opacity='${r1(.9-t*.55)}'/>`}
 const cl=puffCloud('K',[[-40,-20,20],[-14,-34,26],[20,-28,24],[46,-15,16],[-62,-11,13],[4,-16,22]],'kw','#f3bf98');
 return svg(W,H,`<defs>${cl}<radialGradient id='kw' cx='.4' cy='.2' r='.9'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#ffe9d2'/></radialGradient><linearGradient id='sk' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#1767ac'/><stop offset='.5' stop-color='#56b0e0'/><stop offset='.85' stop-color='#ffe0b0'/><stop offset='1' stop-color='#ffc98c'/></linearGradient><linearGradient id='se' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6fd0de'/><stop offset='.12' stop-color='#21a5c0'/><stop offset='.5' stop-color='#0c74a6'/><stop offset='1' stop-color='#07406f'/></linearGradient><radialGradient id='sh' cx='.86' cy='0' r='.5' gradientTransform='matrix(1 0 0 .8 0 0)'><stop offset='0' stop-color='#7ff0dc' stop-opacity='.85'/><stop offset='1' stop-color='#3fd0c8' stop-opacity='0'/></radialGradient><radialGradient id='sn'><stop offset='0' stop-color='#fff7dc'/><stop offset='.13' stop-color='#fff1c0'/><stop offset='.16' stop-color='#ffe3a0' stop-opacity='.65'/><stop offset='1' stop-color='#ffd28a' stop-opacity='0'/></radialGradient><linearGradient id='rk' x1='0' y1='0' x2='.3' y2='1'><stop offset='0' stop-color='#4c8f55'/><stop offset='.35' stop-color='#8a8a62'/><stop offset='1' stop-color='#b58c68'/></linearGradient><linearGradient id='dm' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#4fb39a'/><stop offset='.45' stop-color='#2b8f7c'/><stop offset='1' stop-color='#14574f'/></linearGradient></defs>`+
  `<rect width='${W}' height='${sea}' fill='url(#sk)'/><circle cx='742' cy='172' r='170' fill='url(#sn)'/>`+put('K',946,92,.8)+put('K',700,66,.55,0,.85)+
  `<path d='M430 ${sea}L500 176L548 190L612 150L668 184L706 172L770 200L820 ${sea}Z' fill='#6f9fc4' fill-opacity='.75'/><path d='M760 ${sea}L818 178L852 190L900 142L948 168L1000 120V${sea}Z' fill='#5f93a8' fill-opacity='.85'/>`+
  `<rect y='${sea}' width='${W}' height='${H-sea}' fill='url(#se)'/><rect y='${sea}' width='${W}' height='${H-sea}' fill='url(#sh)'/><g fill='#fff3cf'>${glit}</g><path d='${waves}' fill='none' stroke='#d6f6ff' stroke-opacity='.42' stroke-width='1.5' stroke-linecap='round'/>`+
  `<path d='${ridge}V${sea+4}H905Z' fill='url(#rk)'/><path d='M925 ${sea+2}C985 ${sea-7} 1100 ${sea-4} ${W} ${sea-4}V${sea+16}C1100 ${sea+17} 985 ${sea+15} 925 ${sea+2}Z' fill='#f6dfae'/><path d='M925 ${sea+3}C985 ${sea+16} 1100 ${sea+18} ${W} ${sea+17}' fill='none' stroke='#fff' stroke-width='2.4' stroke-opacity='.85'/>`+
  town+church+green+cypress(1012,146,34)+cypress(1022,140,42)+cypress(1138,92,38)+cypress(1148,86,46)+pine(1172,56,17)+pine(1116,64,13)+pine(958,190,12)+beach).replace('viewBox',"preserveAspectRatio='xMaxYMid slice' viewBox");
}
function boatArt(){
 let st='';for(const [a,b] of [[.2,.32],[.46,.58],[.72,.84]]){const L=t=>[126,34+t*152],R=t=>[126+t*78*(1.18-.18*t),34+t*146+4*t];const [x1,y1]=L(a),[x2,y2]=R(a),[x3,y3]=R(b),[x4,y4]=L(b);st+=`M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}L${r1(x3)} ${r1(y3)}L${r1(x4)} ${r1(y4)}Z`}
 return svg(240,270,`<defs><linearGradient id='sl' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#f3dfbd'/></linearGradient><linearGradient id='jb' x1='1' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#e6edf2'/></linearGradient><linearGradient id='hl' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#cfdce6'/></linearGradient><linearGradient id='wd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#d98f4e'/><stop offset='1' stop-color='#8f4f22'/></linearGradient><clipPath id='sc'><path d='M126 32C172 74 198 128 206 184C178 191 150 192 126 190Z'/></clipPath></defs>
<ellipse cx='122' cy='246' rx='104' ry='9' fill='#053a5e' fill-opacity='.45'/>
<path d='M119 214V14h4V214Z' fill='url(#wd)'/>
<path d='M123 14c10-4 14 4 26 0v14c-12 4-16-4-26 0Z' fill='#fff'/><path d='M123 14c3-1.200 6-1.300 8.700-1v14c-2.700-.3-5.700-.2-8.700 1Z' fill='#1f8f4a'/><path d='M140.300 15.200c2.700.2 5.700-.1 8.700-1.200v14c-3 1.100-6 1.400-8.700 1.200Z' fill='#d0312d'/>
<path d='M126 32C172 74 198 128 206 184C178 191 150 192 126 190Z' fill='url(#sl)'/><path clip-path='url(#sc)' d='${st}' fill='#e0633a' fill-opacity='.9'/>
<path d='M116 40C102 92 74 142 40 186C66 192 94 193 116 190Z' fill='url(#jb)'/><path d='M116 40C102 92 74 142 40 186' fill='none' stroke='#b9c7d2' stroke-width='1.200'/>
<path d='M112 196L214 190' stroke='url(#wd)' stroke-width='4' stroke-linecap='round'/><path d='M112 197L214 191' stroke='#8f4f22' stroke-width='3' stroke-linecap='round'/>
<path d='M12 200C56 216 182 216 232 192C222 232 190 248 122 248C60 248 26 234 12 200Z' fill='url(#hl)'/>
<path d='M15 207C58 223 182 223 229 200L225.500 209C180 231 62 231 19.500 215Z' fill='#1a6fa8'/>
<path d='M12 200C56 216 182 216 232 192L231 198C182 222 58 222 14.500 206Z' fill='url(#wd)'/>
<path d='M34 233C66 248 176 249 207 231C188 243 164 248 122 248C78 248 52 243 34 233Z' fill='#c4452f'/>
<g fill='#fff' stroke='#e0633a' stroke-width='2.500'><circle cx='72' cy='226' r='6'/><circle cx='172' cy='225' r='6'/></g>
<path d='M10 246q10-6 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0' fill='none' stroke='#e9fbff' stroke-width='3' stroke-linecap='round' stroke-opacity='.9'/><path d='M34 256q9-4 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0' fill='none' stroke='#cdf2ff' stroke-width='2' stroke-linecap='round' stroke-opacity='.6'/>`.replace(/\n/g,'').replace(/(\.\d)00/g,'$1'));
}
M['spruce']=r=>{const W=280,H=230;const fir=`<g id='fi'><path d='M0-16L7-5H3.5L9 4H4.5L11 13H-11L-4.5 4H-9L-3.5-5H-7Z' fill='#fff' fill-opacity='.22'/><path d='M0-16L7-5H3.5M0-16L-7-5' stroke='#fff' stroke-opacity='.55' stroke-width='.7' fill='none' stroke-linejoin='round'/><path d='M-1.2 13h2.4v4h-2.4z' fill='#fff' fill-opacity='.3'/></g>`;
 const f=field(r,W,H,{id:'fi',n:6,gap:60,size:[1,1.8]});
 return svg(W,H,`<defs>${DEF.orb}${fir}</defs>`+f.s+stars(r,W,H,40)+field(r,W,H,{id:'o',n:3,gap:80,size:[1.6,2.6],taken:f.pts}).s)};

// Honey: a few bees and falling drops. The dripping honey itself is HONEY_ART, fixed to the top of the card.
M['honey']=r=>{const W=340,H=260;const bee=`<g id='be'><path d='M-36 10Q-28-3-20 4T-10 1' fill='none' stroke='#fff' stroke-opacity='.6' stroke-width='.8' stroke-dasharray='1.6 2.6' stroke-linecap='round'/><g fill='#fff' fill-opacity='.6' stroke='#fff' stroke-opacity='.9' stroke-width='.4'><ellipse cx='-1.5' cy='-6.6' rx='3' ry='5.8' transform='rotate(-24 -1.5 -6.6)'/><ellipse cx='3.2' cy='-6.2' rx='2.4' ry='5' transform='rotate(16 3.2 -6.2)'/></g><ellipse rx='8' ry='5' fill='#ffd45c'/><path d='M-3.6-4.4V4.4M.2-5V5M4-4.3V4.3' stroke='#3a1a00' stroke-width='1.9'/><circle cx='9' cy='-.4' r='3' fill='#3a1a00'/><circle cx='9.8' cy='-1.2' r='.8' fill='#fff'/></g>`;
 const drop=`<linearGradient id='hdg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffd45c'/><stop offset='1' stop-color='#e08a0c'/></linearGradient><g id='hd'><path d='M0-10C3-5 6-1.5 6 2.5A6 6 0 0 1-6 2.5C-6-1.5-3-5 0-10Z' fill='url(#hdg)'/><ellipse cx='-2.4' cy='1.4' rx='1.2' ry='2.8' transform='rotate(18 -2.4 1.4)' fill='#fff' fill-opacity='.8'/></g>`;
 let s='';const pts=scatter(r,W,H,3,120);for(const p of pts){const k=1.3+r()*.5,a=r1(r()*32-20);s+=wrap(W,H,p.x,p.y,40*k,(x,y)=>put('be',x,y,k,a))}
 return svg(W,H,`<defs>${bee}${drop}${DEF.orb}${DEF.spark}</defs>`+field(r,W,H,{id:'o',n:3,gap:90,size:[1.8,3],taken:pts}).s+field(r,W,H,{id:'hd',n:4,gap:70,size:[.5,1],taken:pts}).s+s+field(r,W,H,{id:'s',n:4,gap:60,size:[.35,.7],taken:pts}).s)};
// Honeycomb along the top with liquid honey running out of it. Fades out toward the text side.
function honeyArt(r){
 const W=640,H=300,w=41.6;
 const hx=`M0-22L19-11V11L0 22L-19 11V-11Z`;let cells='';
 for(let j=0;j<3;j++)for(let i=0;i<17;i++){const x=r1(i*w+(j%2?w/2:0)),y=j*36+6;if(j&&r()<[0,.22,.62][j])continue;cells+=`<use href='#${r()<.55?'hf':'he'}' x='${x}' y='${y}'/>`}
 // Each drip: centre x, half width, length below the honey line.
 const drips=[[70,8,54],[122,11,96],[178,7,40],[232,13,150],[290,8,62],[338,10,112],[392,15,190],[448,8,70],[496,12,136],[548,9,84],[600,14,168]];
 const base=x=>r1(26+7*Math.sin(x/47)+4*Math.sin(x/19));
 let d=`M-10-10V${base(0)}`,shine='';let prev=-10,py=base(0);
 for(const [x,h,L] of drips){const y=base(x),s=x-h*1.9,e=x+h*1.9,b=y+L;
  d+=`C${r1((prev+s)/2)} ${py} ${r1((prev+s)/2)} ${y} ${r1(s)} ${y}C${r1(x-h*1.1)} ${y+2} ${r1(x-h*.8)} ${r1(y+12)} ${r1(x-h*.72)} ${r1(y+L*.45)}C${r1(x-h*.66)} ${r1(y+L*.72)} ${r1(x-h*1.12)} ${r1(b-h*2.2)} ${r1(x-h*1.08)} ${r1(b-h*.9)}C${r1(x-h*1.04)} ${r1(b+h*.4)} ${r1(x+h*1.04)} ${r1(b+h*.4)} ${r1(x+h*1.08)} ${r1(b-h*.9)}C${r1(x+h*1.12)} ${r1(b-h*2.2)} ${r1(x+h*.66)} ${r1(y+L*.72)} ${r1(x+h*.72)} ${r1(y+L*.45)}C${r1(x+h*.8)} ${r1(y+12)} ${r1(x+h*1.1)} ${y+2} ${r1(e)} ${y}`;
  shine+=`<path d='M${r1(x-h*.36)} ${r1(y+10)}V${r1(b-h*2.6)}' stroke-width='${r1(h*.26)}' stroke-opacity='.5'/><path d='M${r1(x-h*.62)} ${r1(b-h*1.5)}Q${r1(x-h*.8)} ${r1(b-h*.7)} ${r1(x-h*.36)} ${r1(b-h*.3)}' stroke-width='${r1(h*.3)}' stroke-opacity='.85'/>`;prev=e;py=y}
 d+=`Q${W-10} 18 ${W+10} 26V-10Z`;
 return svg(W,H,`<defs><linearGradient id='q' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='220'><stop offset='0' stop-color='#ffcf4a'/><stop offset='.35' stop-color='#f3a51c'/><stop offset='1' stop-color='#d8800a'/></linearGradient><linearGradient id='f'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.5' stop-color='#fff'/></linearGradient><mask id='m'><rect width='${W}' height='${H}' fill='url(#f)'/></mask><path id='he' d='${hx}' fill='#3a1a00' fill-opacity='.22' stroke='#ffd98a' stroke-opacity='.5' stroke-width='2' stroke-linejoin='round'/><g id='hf'><path d='${hx}' fill='#f3a51c' fill-opacity='.7' stroke='#ffd98a' stroke-opacity='.7' stroke-width='2' stroke-linejoin='round'/><path d='M-13-7L-2-13.4' stroke='#fff' stroke-opacity='.7' stroke-width='2.4' stroke-linecap='round'/></g></defs><g mask='url(#m)'>${cells}<path d='${d}' transform='translate(4 6)' fill='#3a1a00' fill-opacity='.3'/><path d='${d}' fill='url(#q)'/><path d='M0 9Q${W/2} 17 ${W} 8' stroke='#fff' stroke-opacity='.45' stroke-width='3' fill='none' stroke-linecap='round'/><g fill='none' stroke='#fff' stroke-linecap='round'>${shine}</g></g>`);
}
// Eclipse: ash and embers rising past the black sun, which is ECLIPSE_ART on the card itself.
M['eclipse']=r=>{const W=300,H=240;const ash=`<path id='as' d='M-6 1L-1-4L5-2L6 2L0 4Z' fill='#0a0203' fill-opacity='.7'/>`;const e=field(r,W,H,{id:'e',n:9,gap:44,size:[.35,.9],rot:[150,210],op:[.5,1]});
 return svg(W,H,`<defs>${DEF.ember.replace(/#fff/g,'#ffb199')}${ash}</defs>`+e.s+field(r,W,H,{id:'as',n:10,gap:34,size:[.3,.9],rot:[0,360],taken:e.pts}).s)};
function eclipseArt(r){
 const c=200,R=66;let rays='';
 for(let i=0;i<72;i++){const a=(i+r()*.8)*Math.PI/36,l=R+14+r()*r()*110,h=.018+r()*.03,at=(t,q)=>`${r1(c+Math.cos(t)*q)} ${r1(c+Math.sin(t)*q)}`;rays+=`<path d='M${at(a-h,R-2)}L${at(a+(r()-.5)*.08,l)}L${at(a+h,R-2)}Z'/>`}
 // Thin dark cloud streaks crossing the sun.
 const cloud=(x,y,rx,ry,o)=>`<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}' fill-opacity='${o}'/>`;
 return svg(400,400,`<defs><radialGradient id='g' gradientUnits='userSpaceOnUse' cx='200' cy='200' r='200'><stop offset='.3' stop-color='#ff7a5c' stop-opacity='.95'/><stop offset='.42' stop-color='#f0302c' stop-opacity='.6'/><stop offset='.7' stop-color='#c8141c' stop-opacity='.2'/><stop offset='1' stop-color='#c8141c' stop-opacity='0'/></radialGradient><radialGradient id='y' gradientUnits='userSpaceOnUse' cx='200' cy='200' r='190'><stop offset='.32' stop-color='#ffd9c9' stop-opacity='.9'/><stop offset='.55' stop-color='#ff5a45' stop-opacity='.5'/><stop offset='1' stop-color='#ff3a30' stop-opacity='0'/></radialGradient><filter id='u' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='9 1.8'/></filter><filter id='v'><feGaussianBlur stdDeviation='.9'/></filter><radialGradient id='k'><stop offset='.7' stop-color='#050102'/><stop offset='1' stop-color='#1c0407'/></radialGradient></defs><circle cx='200' cy='200' r='200' fill='url(#g)'/><g fill='url(#y)' filter='url(#v)'>${rays}</g><circle cx='200' cy='200' r='${R}' fill='url(#k)' stroke='#ffe3d6' stroke-width='2.4'/><circle cx='200' cy='200' r='${R+3}' fill='none' stroke='#ff6a50' stroke-opacity='.6' stroke-width='4'/><g fill='#0d0204' filter='url(#u)'>${cloud(125,254,85,4,.85)}${cloud(215,263,85,3.5,.8)}${cloud(300,248,70,3.5,.7)}${cloud(270,284,95,5,.7)}${cloud(105,292,62,4,.55)}${cloud(312,140,60,3,.6)}${cloud(80,152,46,3,.5)}</g>`);
}

// All-out Aero: big glass bubbles, lens flares, clouds and aqua swooshes on a sky-to-grass card.
M['frutiger-aero']=r=>{const W=360,H=260;
 const flare=`<radialGradient id='fx'><stop offset='0' stop-color='#fff' stop-opacity='.9'/><stop offset='.25' stop-color='#fff' stop-opacity='.35'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><g id='fl'><circle r='14' fill='url(#fx)'/><path d='M-40 0H40M0-26V26' stroke='#fff' stroke-opacity='.5' stroke-width='.8'/><circle r='22' fill='none' stroke='#fff' stroke-opacity='.18' stroke-width='1.5'/><circle cx='30' cy='22' r='5' fill='#fff' fill-opacity='.14'/><circle cx='46' cy='34' r='9' fill='none' stroke='#fff' stroke-opacity='.16'/></g>`;
 const big=field(r,W,H,{id:'b',n:5,gap:90,size:[2.2,3.6]}),c=field(r,W,H,{id:'c',n:3,gap:110,size:[1.6,2.4],taken:big.pts}),f=field(r,W,H,{id:'fl',n:2,gap:150,size:[1,1.3],taken:[...big.pts,...c.pts]});
 return svg(W,H,`<defs>${DEF.bubble}${DEF.cloud}${DEF.spark}${flare}</defs>`+ribbons(r,W,H,2,14)+c.s+big.s+field(r,W,H,{id:'b',n:12,gap:26,size:[.35,1.1],taken:big.pts}).s+f.s+field(r,W,H,{id:'s',n:6,gap:44,size:[.4,.9]}).s)};

/* ---- Per-motif tile layout and drift ----
   drift is the direction the tile slides, in whole tiles, so the loop is seamless. Only vertical drift is used,
   so the text-side fade (a mostly horizontal mask) stays put while the motif moves. */
const MOTION={
 'violet-dusk':[0,-1,90],ocean:[0,-1,70],lagoon:[0,-1,60],forest:[0,1,80],'emerald-sky':[0,-1,90],sunset:[0,-1,110],ember:[0,-1,40],'rose-gold':[0,-1,90],
 flamingo:[0,-1,40],onyx:[0,-1,60],sweetheart:[0,-1,38],'indigo-fire':[0,1,80],'cobalt-mint':[0,-1,45],'crimson-violet':[0,-1,70],copper:[0,-1,120],
 'gold-card':[0,-1,100],'slate-azure':[0,1,1],'graphite-rose':[0,-1,110],aurora:[0,-1,80],tropical:[0,-1,90],nebula:[0,-1,120],cherry:[0,1,70],
 'pine-amber':[0,-1,70],'frutiger-aero':[0,-1,80],
 'royal-gold':[0,-1,100],mocha:[0,-1,70],twilight:[0,-1,120],lavender:[0,1,90],amalfi:[0,1,48],spruce:[0,1,70],honey:[0,1,100],eclipse:[0,-1,90],
};

const enc=s=>s.replace(/%/g,'%25').replace(/</g,'%3C').replace(/>/g,'%3E').replace(/#/g,'%23').replace(/"/g,"'");
const redesign=readFileSync(new URL('public/redesign.css',root),'utf8');
const oceanUrl=redesign.match(/\.assessment-theme-1,\.stain-1\)\{--st-img:(url\("[^"]+"\))/)[1];

/* Each motif keeps the random seed it had when it was first drawn, so reordering the picker
   doesn't reshuffle every layout. New motifs take the next free seeds; Ocean has no generated motif. */
const SEED_ORDER=['violet-dusk','lagoon','forest','emerald-sky','sunset','ember','rose-gold','berry','orchid','indigo-fire','midnight-teal','cobalt-mint','plum-peach','crimson-violet','copper','olive-gold','slate-azure','graphite-rose','aurora','tropical','magenta-blue','nebula','cherry','pine-amber','steel-teal','frutiger-aero','royal-gold','mocha','twilight','lavender','rosewood','spruce','honey','eclipse','gold-card','flamingo','onyx','amalfi','sweetheart'];
let rules='';
for(const g of GRADIENTS){
 if(g.id!=='ocean'&&!SEED_ORDER.includes(g.id))throw new Error('missing seed for '+g.id);
 const seed=7+101*(SEED_ORDER.indexOf(g.id)+1);
 const [,dy,sec]=MOTION[g.id];
 let url,W,H;
 if(g.id==='ocean'){url=oceanUrl;W=220;H=180}
 else{const s=M[g.id](rng(seed));[W,H]=s.match(/width='(\d+)' height='(\d+)'/).slice(1).map(Number);url=`url("data:image/svg+xml,${enc(s)}")`}
 rules+=`html[data-palette=${g.id}]{--pal-img:${url};--pal-tile:${W}px ${H}px;--pal-h:${H}px;--pal-dy:${dy*H}px;--pal-sec:${sec}s}\n`;
}
for(const g of GRADIENTS)if(!MOTION[g.id])throw new Error('missing motion for '+g.id);

const url=s=>`url("data:image/svg+xml,${enc(s)}")`;
const HONEY_ART=url(honeyArt(rng(41))),ECLIPSE_ART=url(eclipseArt(rng(77))),TROPIC_ART=url(tropicArt()),PINE_ART=url(pineArt(rng(19))),CARD_ART=url(cardArt()),ROSE_ART=url(roseArt()),SYNTH_ART=url(synthArt(rng(5))),STORM_ART=url(stormArt()),SPLASH_ART=url(splashArt()),COAST_ART=url(coastArt(rng(64))),BOAT_ART=url(boatArt()),HEART_ART=url(heartArt());

const css=`/* Accent motifs for the Home "Next assessment" card, the Learn band and the grade calculator summary (Frutiger Aero style).
   Generated by scripts/build-hero-patterns.mjs from public/accent-gradients.mjs. Do not edit by hand.
   html[data-palette] is set by applyTheme in phase1-runtime.mjs; Ocean keeps the original wave tile. */
${rules}
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){position:relative;isolation:isolate;overflow:hidden}
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{
 content:'';position:absolute;z-index:-1;pointer-events:none;opacity:.6;
 inset:calc(-1 * var(--pal-h,240px)) 0;
 background-image:var(--pal-img);background-size:var(--pal-tile);background-repeat:repeat;
 -webkit-mask-image:linear-gradient(100deg,transparent 24%,#000 68%);mask-image:linear-gradient(100deg,transparent 24%,#000 68%);
 animation:pal-drift var(--pal-sec,90s) linear infinite;will-change:transform
}
/* Glass sheen and a soft light flare over the top edge, kept off the text column. */
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{
 content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;
 background:
  radial-gradient(40% 70% at 88% 0%,rgb(255 255 255 / .22),transparent 70%),
  radial-gradient(18% 30% at 96% 8%,rgb(255 255 255 / .18),transparent 70%),
  linear-gradient(180deg,rgb(255 255 255 / .08),rgb(255 255 255 / .02) 44%,transparent 46%);
 box-shadow:inset 0 1px 0 rgb(255 255 255 / .22)
}
html:root[data-palette] body:not(.xp-exam-active) .ln-band::before{opacity:.5;-webkit-mask-image:linear-gradient(90deg,transparent 30%,#000 75%);mask-image:linear-gradient(90deg,transparent 30%,#000 75%)}
html:root[data-palette] body:not(.xp-exam-active) .ln-band>*{position:relative}
/* Frutiger Aero goes all out: its own sky-to-grass card, a glossy grass hill, a stronger glass sheen and a sun flare. */
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:
  radial-gradient(120% 55% at 70% 112%,#3fae3a 0 42%,transparent 43%),
  radial-gradient(90% 40% at 15% 106%,#2f9a3c 0 45%,transparent 46%),
  radial-gradient(60% 70% at 92% -10%,rgb(255 255 255 / .55),transparent 60%),
  linear-gradient(180deg,#0a4f9c 0%,#1a6fd0 38%,#2aa0d8 70%,#7fd0e8 100%)!important
}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .ln-band{background:radial-gradient(60% 160% at 95% -40%,rgb(255 255 255 / .5),transparent 60%),linear-gradient(100deg,#0a4f9c,#1a6fd0 45%,#22a3c8 75%,#2f9a3c)!important}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.8}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{
 background:
  radial-gradient(14% 22% at 90% 10%,rgb(255 255 255 / .55),transparent 70%),
  radial-gradient(40% 60% at 90% 6%,rgb(255 255 255 / .2),transparent 70%),
  linear-gradient(180deg,rgb(255 255 255 / .26),rgb(255 255 255 / .08) 46%,transparent 47%);
 box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),inset 0 -1px 0 rgb(255 255 255 / .2)
}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight :is(h2,.home-countdown){text-shadow:0 1px 2px rgb(0 40 90 / .45)}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight :is(.home-overline,p){color:#fff!important;text-shadow:0 1px 2px rgb(0 40 90 / .5)}
/* Honey: liquid honey running out of a honeycomb along the top edge. */
html:root[data-palette=honey] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:${HONEY_ART} right top/min(640px,84%) auto no-repeat,linear-gradient(125deg,#2b1503 0%,#6b3a06 30%,#a56408 100%)!important
}
html:root[data-palette=honey] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.85}
/* Tropical: turquoise sea against coral sand. */
html:root[data-palette=tropical] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){background:${TROPIC_ART} center/100% 100% no-repeat!important}
html:root[data-palette=tropical] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.95;-webkit-mask-image:linear-gradient(100deg,transparent 42%,#000 56%);mask-image:linear-gradient(100deg,transparent 42%,#000 56%)}
/* Pine amber: pine ridges against a low amber sun. */
html:root[data-palette=pine-amber] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:linear-gradient(90deg,#04150f 0%,rgb(4 21 15 / .72) 34%,transparent 66%),${PINE_ART} right bottom/auto min(100%,300px) repeat-x,radial-gradient(circle at 76% 46%,#fff0bd 0 26px,#ffc552 27px,rgb(255 176 50 / .55) 60px,transparent 190px),linear-gradient(180deg,#9c3f0c 0%,#d9741a 38%,#f0a234 70%)!important
}
html:root[data-palette=pine-amber] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:1}
/* Gold card: brushed gold with a band of light, like a metal credit card. */
html:root[data-palette=gold-card] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:${CARD_ART} right top/min(100%,640px) auto no-repeat,repeating-linear-gradient(90deg,rgb(255 246 210 / .045) 0 1px,transparent 1px 4px),linear-gradient(115deg,transparent 52%,rgb(255 246 205 / .34) 64%,rgb(255 246 205 / .06) 70%,transparent 78%),linear-gradient(115deg,#1f1504 0%,#543c08 26%,#99700f 56%,#cc9d2c 76%,#96690e 100%)!important
}
html:root[data-palette=gold-card] body:not(.xp-exam-active) .ln-band{background-position:right 70px center,0 0,0 0,0 0!important;background-size:auto 150%,auto,auto,auto!important}
/* Rose gold: satin folds with a metal rose. */
html:root[data-palette=rose-gold] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:${ROSE_ART} right 6% top 14%/min(50%,310px) auto no-repeat,linear-gradient(108deg,transparent 30%,rgb(255 214 196 / .2) 38%,transparent 45%,rgb(30 6 14 / .22) 52%,rgb(255 214 196 / .26) 62%,transparent 70%,rgb(30 6 14 / .22) 78%,rgb(255 226 210 / .34) 88%,transparent 97%),linear-gradient(115deg,#2c0f18 0%,#7c3040 34%,#b45f5f 68%,#d9978a 100%)!important
}
html:root[data-palette=rose-gold] body:not(.xp-exam-active) .ln-band{background-position:right 62px center,0 0,0 0!important;background-size:auto 150%,auto,auto!important}
html:root[data-palette=rose-gold] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.95}
/* Synthwave: the whole scene scales to cover the card, with a dark side for the text. */
html:root[data-palette=crimson-violet] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){background:linear-gradient(90deg,rgb(20 5 46 / .92) 0%,rgb(20 5 46 / .55) 38%,transparent 62%),${SYNTH_ART} 70% center/cover no-repeat,linear-gradient(180deg,#1a0540 0%,#4a128c 34%,#b01e7c 66%)!important}
html:root[data-palette=crimson-violet] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.8}
/* Slate azure: rain falls behind the clouds (::before) and splashes on the water. The clouds sit on ::after, above the rain. */
html:root[data-palette=slate-azure] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:linear-gradient(90deg,rgb(11 20 34 / .9) 0%,rgb(11 20 34 / .5) 34%,transparent 60%),${SPLASH_ART} right bottom/720px 24% repeat-x,linear-gradient(180deg,rgb(154 212 247 / .55),rgb(47 125 184 / .6) 8%,rgb(13 47 85 / .9)) bottom/100% 24% no-repeat,linear-gradient(168deg,#14233a 0%,#294a74 38%,#2f7fb8 74%,#66b4e2 100%)!important
}
html:root[data-palette=slate-azure] body:not(.xp-exam-active) .ln-band{background-size:auto,0 0,0 0,auto!important}
html:root[data-palette=slate-azure] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{
 inset:-420px -100px;opacity:.85;animation-name:pal-rain;
 -webkit-mask-image:linear-gradient(90deg,transparent 26%,#000 62%);mask-image:linear-gradient(90deg,transparent 26%,#000 62%)
}
html:root[data-palette=slate-azure] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{background:${STORM_ART} right 1% top/min(68%,540px) auto no-repeat}
html:root[data-palette=slate-azure] body:not(.xp-exam-active) .ln-band::after{background-position:right 62px top;background-size:auto 92%}
@keyframes pal-rain{from{transform:rotate(9deg) translate3d(0,0,0)}to{transform:rotate(9deg) translate3d(0,var(--pal-dy),0)}}
/* Amalfi: the boat is its own layer (::after) so it can rock, and the gulls (::before) glide across the sky. */
html:root[data-palette=amalfi] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){background:linear-gradient(90deg,rgb(4 28 52 / .94) 0%,rgb(4 28 52 / .74) 30%,rgb(4 28 52 / .2) 50%,transparent 62%),${COAST_ART} right center/cover no-repeat,#0c74a6!important}
html:root[data-palette=amalfi] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{
 inset:3% 0 auto 0;height:170px;opacity:1;background-repeat:repeat-x;animation-name:pal-glide;-webkit-mask-image:linear-gradient(90deg,transparent 36%,#000 48%);mask-image:linear-gradient(90deg,transparent 36%,#000 48%);will-change:auto
}
html:root[data-palette=amalfi] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{
 inset:auto 33% 33% auto;width:min(24%,205px);aspect-ratio:240/270;border-radius:0;box-shadow:none;background:${BOAT_ART} center/contain no-repeat;transform-origin:50% 88%;animation:pal-rock 5s ease-in-out infinite alternate
}
html:root[data-palette=amalfi] body:not(.xp-exam-active) .ln-band::before{inset:0 0 auto 0;height:80px;background-size:760px 80px;opacity:1}
html:root[data-palette=amalfi] body:not(.xp-exam-active) .ln-band::after{inset:auto 38% 4% auto;width:auto;height:92%}
@keyframes pal-glide{from{background-position:0 0}to{background-position:760px 0}}
@keyframes pal-rock{from{transform:rotate(-2deg) translate3d(0,1px,0)}to{transform:rotate(2deg) translate3d(4px,-3px,0)}}
/* Sweetheart: a bunch of heart balloons (::after) swaying on blush pink. */
html:root[data-palette=sweetheart] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){background:radial-gradient(52% 78% at 76% 26%,rgb(255 214 226 / .72),transparent 70%),linear-gradient(115deg,#4d0719 0%,#a5123a 30%,#dc3f68 58%,#ee7d9b 100%)!important}
html:root[data-palette=sweetheart] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.95}
html:root[data-palette=sweetheart] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{
 inset:3% 13% auto auto;height:94%;aspect-ratio:460/470;border-radius:0;box-shadow:none;background:${HEART_ART} center/contain no-repeat;transform-origin:50% 90%;animation:pal-rock 6s ease-in-out infinite alternate
}
html:root[data-palette=sweetheart] body:not(.xp-exam-active) .ln-band::after{inset:6% 80px auto auto;height:150%}
/* Illustrated cards: keep the text crisp where it crosses the art. */
html:root:is([data-palette=slate-azure],[data-palette=amalfi],[data-palette=sweetheart],[data-palette=honey],[data-palette=eclipse],[data-palette=royal-gold],[data-palette=tropical],[data-palette=pine-amber],[data-palette=gold-card],[data-palette=rose-gold],[data-palette=crimson-violet]) body:not(.xp-exam-active) .home-spotlight :is(h2,p,.home-countdown,.home-overline,summary,time,small,text,.ss-month){text-shadow:0 1px 3px rgb(0 0 0 / .55)}
html:root:is([data-palette=slate-azure],[data-palette=amalfi],[data-palette=sweetheart],[data-palette=honey],[data-palette=eclipse],[data-palette=royal-gold],[data-palette=tropical],[data-palette=pine-amber],[data-palette=gold-card],[data-palette=rose-gold],[data-palette=crimson-violet]) body:not(.xp-exam-active) .ln-band .tp-progress{background:rgb(0 0 0 / .42)!important}
/* Royal gold: navy and gold, split by a crisp gold edge so the middle never turns grey, with crisp light beams. */
html:root[data-palette=royal-gold] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:
  linear-gradient(115deg,transparent 74%,rgb(255 220 120 / .5) 74.2%,rgb(255 200 80 / .08) 81%,transparent 81.2%,transparent 85%,rgb(255 236 170 / .6) 85.2%,rgb(255 214 110 / .15) 90%,transparent 90.2%),
  linear-gradient(115deg,transparent 60%,#f0c04a 60.2%,#a8720a 60.9%,transparent 61.1%),
  linear-gradient(115deg,#050a22 0%,#1a35a0 32%,#0d1a5c 60.5%,#7a4d04 61%,#b57c0e 78%,#d9a11e 100%)!important
}
html:root[data-palette=royal-gold] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.9}
html:root[data-palette=emerald-sky] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.85}
/* Eclipse: a black sun in a blood-red sky. The art scales with the card height. */
html:root[data-palette=eclipse] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){
 background:${ECLIPSE_ART} right 4% center/min(62%,435px) auto no-repeat,radial-gradient(75% 130% at 80% 50%,#b3121c 0%,#7d0d18 38%,#33060d 72%,#0c0305 100%)!important
}
html:root[data-palette=eclipse] body:not(.xp-exam-active) .ln-band{background-position:right 90px center,0 0!important;background-size:auto 150%,auto!important}
html:root[data-palette=eclipse] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{opacity:.8}
html:root[data-palette=eclipse] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{background:linear-gradient(180deg,rgb(255 160 140 / .1),transparent 46%)}
/* Phones: move the art clear of the title, which spans most of the card. */
@media (max-width:600px){
 html:root[data-palette=sweetheart] body:not(.xp-exam-active) .home-spotlight::after{inset:auto 3% 3% auto;height:68%}
 html:root[data-palette=amalfi] body:not(.xp-exam-active) .home-spotlight::after{inset:auto 9% 4% auto;width:34%}
 html:root[data-palette=amalfi] body:not(.xp-exam-active) .home-spotlight{background-position:0 0,80% center!important}
 html:root[data-palette=amalfi] body:not(.xp-exam-active) .home-spotlight::before{height:85px;background-size:380px 85px}
 html:root[data-palette=slate-azure] body:not(.xp-exam-active) .home-spotlight::after{background-position:right 76px;background-size:66% auto}
 html:root[data-palette=honey] body:not(.xp-exam-active) .home-spotlight{background-size:60% auto,auto!important}
 html:root[data-palette=gold-card] body:not(.xp-exam-active) .home-spotlight{background-position:right bottom,0 0,0 0,0 0!important}
 html:root[data-palette=crimson-violet] body:not(.xp-exam-active) .home-spotlight{background-position:0 0,52% center,0 0!important}
 html:root[data-palette=rose-gold] body:not(.xp-exam-active) .home-spotlight{background-position:right 5% top 66%,0 0,0 0!important}
}
@keyframes pal-drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,var(--pal-dy,0),0)}}
@media (prefers-reduced-motion:reduce){html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{animation:none}html:root:is([data-palette=amalfi],[data-palette=sweetheart]) body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::after{animation:none}html:root[data-palette=slate-azure] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero){background-size:auto,0 0,100% 24%,auto!important}html:root[data-palette=slate-azure] body:not(.xp-exam-active) .ln-band{background-size:auto,0 0,0 0,auto!important}html:root[data-palette=slate-azure] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{transform:rotate(9deg)}}
`;
writeFileSync(new URL('public/hero-patterns.css',root),css);
console.log('hero-patterns.css',css.length,'bytes,',GRADIENTS.length,'motifs');
