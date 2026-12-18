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
const use=(id,x,y,scale=1,rot=0,op)=>`<use href='#${id}' transform='translate(${x} ${y})${rot?` rotate(${r1(rot)})`:''}${scale!==1?` scale(${r1(scale*100)/100})`:''}'${op!=null?` opacity='${op}'`:''}/>`;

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
 // Hexagonal aperture bokeh.
 hex:`<path id='h' d='M10 0L5 8.7H-5L-10 0L-5-8.7H5Z' fill='#fff' fill-opacity='.16' stroke='#fff' stroke-opacity='.35' stroke-width='.6'/>`,
 // Rising ember: hot core with a short tail.
 ember:`<radialGradient id='eg'><stop offset='0' stop-color='#fff' stop-opacity='.95'/><stop offset='.35' stop-color='#fff' stop-opacity='.45'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><g id='e'><ellipse rx='2' ry='7' cy='4' fill='#fff' fill-opacity='.22'/><circle r='5' fill='url(#eg)'/></g>`,
 // Soft cloud.
 cloud:`<g id='c' fill='#fff' fill-opacity='.18'><ellipse cx='0' cy='3' rx='21' ry='6'/><circle cx='-11' cy='0' r='6.5'/><circle cx='-3' cy='-5' r='9'/><circle cx='9' cy='-2' r='7.5'/><path d='M-9-9a9 9 0 0 1 12-5' stroke='#fff' stroke-opacity='.55' stroke-width='1.2' fill='none' stroke-linecap='round'/></g>`,
 // Dandelion seed: a stalk with a soft parachute.
 seed:`<g id='sd' stroke='#fff' fill='none' stroke-linecap='round'><path d='M0 0V12' stroke-opacity='.45' stroke-width='.7'/>${Array.from({length:11},(_,i)=>{const a=(-160+i*14)*Math.PI/180;return `<path d='M0 0L${r1(Math.cos(a)*8)} ${r1(Math.sin(a)*8)}' stroke-opacity='.6' stroke-width='.6'/>`}).join('')}<circle r='1.2' fill='#fff' fill-opacity='.8' stroke='none'/><circle cy='12' r='1' fill='#fff' fill-opacity='.6' stroke='none'/></g>`,
};
const defs=(...keys)=>`<defs>${keys.map(k=>DEF[k]).join('')}</defs>`;
const svg=(W,H,body)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>${body}</svg>`;

/* Generic scatter of one <use> shape. */
function field(rand,W,H,{id,n,gap,size:[lo,hi],rot=[0,0],op=[1,1],taken}){
 const pts=scatter(rand,W,H,n,gap,taken);let s='';
 for(const p of pts){const k=lo+rand()*(hi-lo),a=rot[0]+rand()*(rot[1]-rot[0]),o=r1(op[0]+rand()*(op[1]-op[0]));s+=wrap(W,H,p.x,p.y,k*10+2,(x,y)=>use(id,x,y,k/1,a,o===1?null:o))}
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
M['emerald-sky']=r=>{const W=300,H=230;const c=field(r,W,H,{id:'c',n:4,gap:90,size:[1.1,1.8]}),l=field(r,W,H,{id:'l',n:5,gap:50,size:[.8,1.3],rot:[-180,180],taken:c.pts});
 return svg(W,H,defs('cloud','bubble','leaf','spark')+c.s+l.s+field(r,W,H,{id:'b',n:6,gap:40,size:[.5,1.3],taken:[...c.pts,...l.pts]}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.3,.6]}).s)};
// Evening sky: soft cloud streaks, a few gulls and warm glow.
M['sunset']=r=>{const W=320,H=220;let haze=`<defs><radialGradient id='hz'><stop offset='0' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs><g fill='url(#hz)'>`;
 for(let i=0;i<5;i++){const y=r1(20+i*44+r()*12),x=r1(r()*W),rx=r1(60+r()*60),ry=r1(5+r()*5);haze+=wrap(W,H,x,y,rx,(a,b)=>`<ellipse cx='${a}' cy='${b}' rx='${rx}' ry='${ry}'/>`)}
 haze+='</g>';const gull=`<path id='gu' d='M-11-1Q-5-7 0 0Q5-7 11-1Q5-4.4 0 1.6Q-5-4.4-11-1Z' fill='#fff' fill-opacity='.55'/>`;
 const o=field(r,W,H,{id:'o',n:3,gap:100,size:[2.6,4]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${gull}</defs>`+haze+o.s+field(r,W,H,{id:'gu',n:5,gap:55,size:[.5,1],rot:[-12,12],taken:o.pts}).s+field(r,W,H,{id:'s',n:3,gap:80,size:[.35,.7]}).s)};
M['ember']=r=>{const W=240,H=240;return svg(W,H,defs('ember','orb')+field(r,W,H,{id:'e',n:16,gap:30,size:[.4,1.2],rot:[-20,20],op:[.5,1]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[2,3]}).s)};
M['rose-gold']=r=>{const W=260,H=220;return svg(W,H,defs('hex','spark','orb')+field(r,W,H,{id:'h',n:9,gap:44,size:[.6,1.6],rot:[0,30]}).s+field(r,W,H,{id:'s',n:6,gap:40,size:[.3,.7]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.5,2.6]}).s)};
// Glossy berry clusters on thin stems with a leaf.
M['berry']=r=>{const W=260,H=230;const pts=scatter(r,W,H,5,80);let s='';
 const berry=`<radialGradient id='brg' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#fff' stop-opacity='.75'/><stop offset='.35' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='.12'/></radialGradient><g id='br'><circle r='6' fill='url(#brg)' stroke='#fff' stroke-opacity='.4' stroke-width='.5'/><ellipse cx='-2.1' cy='-2.5' rx='1.9' ry='1' transform='rotate(-35 -2.1 -2.5)' fill='#fff' fill-opacity='.9'/></g>`;
 for(const p of pts){const k=.8+r()*.5,a=r()*50-25;s+=wrap(W,H,p.x,p.y,30*k,(x,y)=>`<g transform='translate(${x} ${y}) rotate(${r1(a)}) scale(${r1(k*100)/100})'><path d='M0-20Q-1-10-7 0M0-20Q2-9 7 2M0-20Q0-6 0 10' stroke='#fff' stroke-opacity='.4' stroke-width='.7' fill='none'/>${use('br',-7,0)}${use('br',7,2)}${use('br',0,10)}${use('l',8,-20,.9,-25)}</g>`)}
 return svg(W,H,`<defs>${berry}${DEF.leaf}${DEF.spark}${DEF.orb}</defs>`+s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.4,2.4],taken:pts}).s+field(r,W,H,{id:'s',n:5,gap:50,size:[.3,.6],taken:pts}).s)};
const flower=(id,petals)=>`<g id='${id}'>${Array.from({length:petals},(_,i)=>`<use href='#p' transform='rotate(${i*360/petals}) translate(0 -7)'/>`).join('')}<circle r='2.6' fill='#fff' fill-opacity='.7'/></g>`;
M['orchid']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:6,gap:64,size:[1,1.7],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.bubble}</defs>`+f.s+field(r,W,H,{id:'b',n:6,gap:38,size:[.4,1],taken:f.pts}).s)};
// Shooting stars falling at one angle, with faint stars behind.
M['indigo-fire']=r=>{const W=300,H=230;const comet=`<linearGradient id='ct' x1='1' x2='0'><stop offset='0' stop-color='#fff' stop-opacity='.75'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><g id='cm'><path d='M0-1.6L-64 0L0 1.6Z' fill='url(#ct)'/><circle r='4' fill='url(#og)'/><circle r='1.4' fill='#fff'/></g>`;
 const c=field(r,W,H,{id:'cm',n:5,gap:70,size:[1,1.6],rot:[26,34]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${comet}</defs>`+stars(r,W,H,30)+c.s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.4,2.4],taken:c.pts}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.35,.7],taken:c.pts}).s)};
M['cobalt-mint']=r=>{const W=220,H=240;return svg(W,H,defs('bubble')+field(r,W,H,{id:'b',n:22,gap:20,size:[.18,.6]}).s+field(r,W,H,{id:'b',n:4,gap:50,size:[1,1.7]}).s)};
M['plum-peach']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:4,gap:80,size:[1.2,1.8],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.orb}</defs>`+f.s+field(r,W,H,{id:'p',n:9,gap:30,size:[.7,1.3],rot:[-180,180],taken:f.pts}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.6,2.6]}).s)};
const ribbons=(r,W,H,n,width)=>{let s=`<defs><linearGradient id='rb' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.45' stop-color='#fff' stop-opacity='.38'/><stop offset='1' stop-color='#fff' stop-opacity='.04'/></linearGradient></defs><g fill='none' stroke='url(#rb)' stroke-linecap='round'>`;
 for(let i=0;i<n;i++){const y=r1(H*(i+.5)/n+(r()-.5)*20),a=r1(20+r()*30);for(const oy of [-H,0,H])s+=`<path d='M-20 ${y+oy}C${r1(W*.3)} ${r1(y+oy-a)} ${r1(W*.6)} ${r1(y+oy+a)} ${W+20} ${y+oy}' stroke-width='${r1(width*(.5+r()))}'/><path d='M-20 ${r1(y+oy+5)}C${r1(W*.3)} ${r1(y+oy-a+5)} ${r1(W*.6)} ${r1(y+oy+a+5)} ${W+20} ${r1(y+oy+5)}' stroke-width='.8' stroke-opacity='.8'/>`}
 return s+'</g>'};
M['crimson-violet']=r=>{const W=320,H=220;return svg(W,H,defs('spark','orb')+ribbons(r,W,H,3,10)+field(r,W,H,{id:'o',n:3,gap:90,size:[1.6,2.6]}).s+field(r,W,H,{id:'s',n:4,gap:70,size:[.35,.7]}).s)};
// Copper patina: ripples spreading on still water, with a few glossy bubbles.
M['copper']=r=>{const W=260,H=220;const pts=scatter(r,W,H,4,90);let s=`<g fill='none' stroke='#fff'>`;
 for(const p of pts){const k=16+r()*12;s+=wrap(W,H,p.x,p.y,k*3,(x,y)=>[1,1.8,2.7].map((m,i)=>`<ellipse cx='${x}' cy='${y}' rx='${r1(k*m)}' ry='${r1(k*m*.4)}' stroke-opacity='${[.4,.24,.12][i]}' stroke-width='${[1.4,1.1,.9][i]}'/>`).join(''))}
 s+='</g>';return svg(W,H,defs('bubble','spark')+s+field(r,W,H,{id:'b',n:6,gap:44,size:[.35,.9],taken:pts}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.3,.6],taken:pts}).s)};
M['olive-gold']=r=>{const W=280,H=230;const d=field(r,W,H,{id:'sd',n:7,gap:56,size:[1.4,2.2],rot:[-35,35]}),l=field(r,W,H,{id:'l',n:4,gap:60,size:[1,1.6],rot:[-180,180],taken:d.pts});
 return svg(W,H,defs('seed','leaf','spark','orb')+d.s+l.s+field(r,W,H,{id:'o',n:4,gap:80,size:[1.8,3]}).s+field(r,W,H,{id:'s',n:5,gap:50,size:[.35,.75]}).s)};
M['slate-azure']=r=>{const W=280,H=230;const c=field(r,W,H,{id:'c',n:4,gap:80,size:[1.2,2]});let rain=`<g stroke='#fff' stroke-opacity='.2' stroke-width='1' stroke-linecap='round'>`;
 for(let i=0;i<22;i++){const x=r1(r()*W),y=r1(r()*H),l=r1(6+r()*8);rain+=wrap(W,H,x,y,l,(a,b)=>`<path d='M${a} ${b}l-2 ${l}'/>`)}
 return svg(W,H,defs('cloud','drop')+rain+'</g>'+c.s+field(r,W,H,{id:'d',n:6,gap:40,size:[.4,.8],taken:c.pts}).s)};
// Chrome orbs: glossy metal spheres with a horizon reflection.
M['graphite-rose']=r=>{const W=280,H=230;const chrome=`<linearGradient id='chg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.7'/><stop offset='.46' stop-color='#fff' stop-opacity='.14'/><stop offset='.54' stop-color='#fff' stop-opacity='.04'/><stop offset='1' stop-color='#fff' stop-opacity='.42'/></linearGradient><g id='ch'><circle r='10' fill='url(#chg)' stroke='#fff' stroke-opacity='.5' stroke-width='.5'/><ellipse cy='-5.4' rx='5.6' ry='2.8' fill='#fff' fill-opacity='.55'/><path d='M-9 1.4Q0 4.4 9 1.4' stroke='#fff' stroke-opacity='.45' stroke-width='.6' fill='none'/></g>`;
 const big=field(r,W,H,{id:'ch',n:3,gap:100,size:[1.6,2.4]}),small=field(r,W,H,{id:'ch',n:6,gap:44,size:[.5,1.2],taken:big.pts});
 return svg(W,H,`<defs>${chrome}${DEF.spark}</defs>`+big.s+small.s+field(r,W,H,{id:'s',n:6,gap:40,size:[.3,.7],taken:[...big.pts,...small.pts]}).s)};
M['aurora']=r=>{const W=320,H=240;let s=`<defs><linearGradient id='au' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.55' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs><g fill='url(#au)'>`;
 for(let i=0;i<3;i++){const y=r1(20+i*70),a=r1(20+r()*20);for(const oy of [-H,0,H]){const Y=y+oy;s+=`<path d='M-10 ${Y+20}C${W*.25} ${r1(Y-a)} ${W*.5} ${r1(Y+a+20)} ${W+10} ${Y+20}V${Y+90}C${W*.5} ${r1(Y+a+70)} ${W*.25} ${r1(Y-a+80)} -10 ${Y+90}Z'/>`}}
 s+='</g><g stroke=\'#fff\' stroke-opacity=\'.1\' stroke-width=\'1\'>';for(let x=4;x<W;x+=9)s+=`<path d='M${x} 0V${H}'/>`;
 return svg(W,H,s+'</g>'+defs('spark')+stars(r,W,H,30)+field(r,W,H,{id:'s',n:4,gap:70,size:[.35,.7]}).s)};
const frond=`<g id='fr' fill='#fff' fill-opacity='.26'><path d='M0 0Q20-8 40-26' stroke='#fff' stroke-opacity='.4' fill='none' stroke-width='1.2'/>${Array.from({length:8},(_,i)=>{const t=(i+1)/9,x=r1(40*t-2*t),y=r1(-26*t*t-2*t);return `<path d='M${x} ${y}q${r1(-8+i*.6)} ${r1(-3)} ${r1(-14+i)} ${r1(-12+i*.4)}q${r1(9-i*.5)} 2 ${r1(14-i)} ${r1(12-i*.4)}Z'/><path d='M${x} ${y}q${r1(6-i*.3)} 5 ${r1(15-i)} ${r1(6-i*.2)}q${r1(-9+i*.5)} 1 ${r1(-15+i)} ${r1(-6+i*.2)}Z'/>`}).join('')}</g>`;
M['tropical']=r=>{const W=300,H=230;const f=field(r,W,H,{id:'fr',n:5,gap:80,size:[1.4,2],rot:[-180,180]});return svg(W,H,`<defs>${frond}${DEF.bubble}${DEF.orb}</defs>`+f.s+field(r,W,H,{id:'b',n:7,gap:34,size:[.4,1.1],taken:f.pts}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.6,2.6]}).s)};
M['magenta-blue']=r=>{const W=320,H=230;return svg(W,H,defs('bubble','spark')+ribbons(r,W,H,2,16)+field(r,W,H,{id:'b',n:8,gap:40,size:[.4,1.4]}).s+field(r,W,H,{id:'s',n:3,gap:80,size:[.4,.8]}).s)};
M['nebula']=r=>{const W=300,H=240;let swirl=`<g fill='none' stroke='#fff' stroke-linecap='round'>`;
 for(const p of scatter(r,W,H,2,120)){const k=40+r()*20;swirl+=wrap(W,H,p.x,p.y,k*1.3,(x,y)=>`<path d='M${r1(x-k)} ${y}A${k} ${r1(k*.45)} -20 1 1 ${r1(x+k*.9)} ${r1(y+k*.25)}' stroke-opacity='.18' stroke-width='5'/><path d='M${r1(x-k*.6)} ${r1(y+4)}A${r1(k*.6)} ${r1(k*.25)} -20 1 1 ${r1(x+k*.6)} ${r1(y+k*.15)}' stroke-opacity='.25' stroke-width='2'/>`)}
 return svg(W,H,defs('orb','spark')+swirl+'</g>'+stars(r,W,H,40)+field(r,W,H,{id:'o',n:5,gap:60,size:[1,2.4]}).s+field(r,W,H,{id:'s',n:6,gap:44,size:[.3,.75]}).s)};
M['cherry']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:5,gap:70,size:[1,1.6],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.spark}</defs>`+f.s+field(r,W,H,{id:'p',n:10,gap:28,size:[.6,1.1],rot:[-180,180],taken:f.pts}).s+field(r,W,H,{id:'s',n:3,gap:70,size:[.3,.6]}).s)};
const sprig=`<g id='pn' stroke='#fff' stroke-linecap='round' fill='none'><path d='M0 12V-14' stroke-opacity='.4' stroke-width='1.2'/>${Array.from({length:9},(_,i)=>{const y=10-i*2.8,l=r1(9-i*.6);return `<path d='M0 ${r1(y)}l-${l} -${r1(l*.7)}M0 ${r1(y)}l${l} -${r1(l*.7)}' stroke-opacity='.3' stroke-width='.8'/>`}).join('')}</g>`;
M['pine-amber']=r=>{const W=280,H=230;const s=field(r,W,H,{id:'pn',n:6,gap:64,size:[1.4,2.2],rot:[-40,40]});return svg(W,H,`<defs>${sprig}${DEF.ember}${DEF.orb}</defs>`+s.s+field(r,W,H,{id:'e',n:9,gap:34,size:[.4,.8],rot:[-180,180],taken:s.pts}).s+field(r,W,H,{id:'o',n:4,gap:70,size:[1.2,2.2]}).s)};

// Royal gold: faceted gems, slow light beams and glints.
M['royal-gold']=r=>{const W=300,H=230;const gem=`<g id='gm'><path d='M-8-3L-4-8H4L8-3L0 8Z' fill='#fff' fill-opacity='.2' stroke='#fff' stroke-opacity='.55' stroke-width='.6'/><path d='M-8-3H8M-4-8L-2-3L0 8L2-3L4-8' stroke='#fff' stroke-opacity='.4' stroke-width='.5' fill='none'/><path d='M-5.4-6.4L-3.4-4' stroke='#fff' stroke-opacity='.9' stroke-width='.9' stroke-linecap='round'/></g>`;
 let beams=`<defs><linearGradient id='rbm' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.5' stop-color='#fff' stop-opacity='.16'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs><g fill='url(#rbm)'>`;
 for(let i=0;i<3;i++){const x=r1(i*W/3+r()*30),w=r1(18+r()*26);beams+=`<rect x='${x}' y='-200' width='${w}' height='${H+400}' transform='rotate(28 ${x} ${H/2})'/><rect x='${r1(x+W)}' y='-200' width='${w}' height='${H+400}' transform='rotate(28 ${r1(x+W)} ${H/2})'/><rect x='${r1(x-W)}' y='-200' width='${w}' height='${H+400}' transform='rotate(28 ${r1(x-W)} ${H/2})'/>`}
 beams+='</g>';const g=field(r,W,H,{id:'gm',n:6,gap:56,size:[.8,1.6],rot:[-20,20]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${gem}</defs>`+beams+g.s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.4,2.4],taken:g.pts}).s+field(r,W,H,{id:'s',n:8,gap:36,size:[.3,.8],op:[.6,1],taken:g.pts}).s)};
// Mocha: glossy coffee beans and curls of steam.
M['mocha']=r=>{const W=260,H=230;const bean=`<g id='cb'><ellipse rx='6' ry='8.5' fill='#fff' fill-opacity='.22' stroke='#fff' stroke-opacity='.42' stroke-width='.5'/><path d='M0-7.5C-2.6-3 2.6 3 0 7.5' stroke='#fff' stroke-opacity='.6' stroke-width='1' fill='none'/><ellipse cx='-2.7' cy='-3.6' rx='1.3' ry='2.6' transform='rotate(20 -2.7 -3.6)' fill='#fff' fill-opacity='.55'/></g>`;
 const steam=`<linearGradient id='smg' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.45' stop-color='#fff' stop-opacity='.3'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><g id='sm' fill='none' stroke='url(#smg)' stroke-linecap='round'><path d='M0 24C-5 14 5 8 0 0S-4-14 0-24' stroke-width='5'/><path d='M9 20C5 12 13 6 9-4' stroke-width='3'/></g>`;
 const st=field(r,W,H,{id:'sm',n:3,gap:90,size:[1.4,1.9],rot:[-8,8]}),b=field(r,W,H,{id:'cb',n:7,gap:40,size:[.7,1.3],rot:[-180,180],taken:st.pts});
 return svg(W,H,`<defs>${bean}${steam}${DEF.bubble}</defs>`+st.s+b.s+field(r,W,H,{id:'b',n:6,gap:30,size:[.25,.6],taken:[...st.pts,...b.pts]}).s)};
// Twilight: crescent moons, twinkling stars and a few night clouds.
M['twilight']=r=>{const W=300,H=230;const moon=`<g id='mn'><circle r='16' fill='url(#og)'/><path d='M2-10A10 10 0 1 0 10 5A8.2 8.2 0 1 1 2-10Z' fill='#fff' fill-opacity='.5'/></g>`;
 const m=field(r,W,H,{id:'mn',n:1,gap:200,size:[2.2,2.2],rot:[-10,10]}),c=field(r,W,H,{id:'c',n:3,gap:90,size:[.9,1.4],taken:m.pts});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${DEF.cloud}${moon}</defs>`+stars(r,W,H,36)+c.s+m.s+field(r,W,H,{id:'s',n:7,gap:40,size:[.3,.75],op:[.6,1],taken:[...m.pts,...c.pts]}).s)};
// Lavender: sprigs of lavender with soft bokeh.
M['lavender']=r=>{const W=280,H=230;const sprig=`<g id='lv'><path d='M0 20Q1.5 4 0-16' stroke='#fff' stroke-opacity='.42' stroke-width='.9' fill='none'/>${Array.from({length:7},(_,i)=>{const y=r1(-15+i*2.8),sx=i%2?1:-1,ry=r1(2.8-i*.12);return `<ellipse cx='${sx*1.7}' cy='${y}' rx='1.5' ry='${ry}' transform='rotate(${sx*24} ${sx*1.7} ${y})' fill='#fff' fill-opacity='${r1(.62-i*.05)}'/>`}).join('')}<circle cy='-17' r='1.1' fill='#fff' fill-opacity='.6'/></g>`;
 const l=field(r,W,H,{id:'lv',n:8,gap:46,size:[1.2,1.9],rot:[-22,22]});
 return svg(W,H,`<defs>${DEF.orb}${DEF.spark}${sprig}</defs>`+l.s+field(r,W,H,{id:'o',n:4,gap:70,size:[1.4,2.6],taken:l.pts}).s+field(r,W,H,{id:'s',n:4,gap:60,size:[.3,.6],taken:l.pts}).s)};
// Rosewood: open wild roses with falling petals and leaves.
M['rosewood']=r=>{const W=280,H=230;const rose=`<g id='ro'>${[0,72,144,216,288].map(a=>`<path transform='rotate(${a})' d='M0 0C-6-2-7.5-8-4-10.5C-2-12 2-12 4-10.5C7.5-8 6-2 0 0Z' fill='url(#rpg)' stroke='#fff' stroke-opacity='.3' stroke-width='.5'/>`).join('')}${[36,108,180,252,324].map(a=>`<path transform='rotate(${a}) scale(.55)' d='M0 0C-6-2-7.5-8-4-10.5C-2-12 2-12 4-10.5C7.5-8 6-2 0 0Z' fill='#fff' fill-opacity='.3'/>`).join('')}<circle r='2' fill='#fff' fill-opacity='.75'/></g>`;
 const petal=`<linearGradient id='rpg' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#fff' stop-opacity='.2'/><stop offset='1' stop-color='#fff' stop-opacity='.55'/></linearGradient><path id='rp' d='M0 6C-5 4-6-3-2-7C0-8.6 2-8.6 3.6-6.6C6-3 4.6 3 0 6Z' fill='url(#rpg)'/>`;
 const ro=field(r,W,H,{id:'ro',n:4,gap:80,size:[1.3,1.9],rot:[0,72]}),lf=field(r,W,H,{id:'l',n:4,gap:50,size:[.8,1.1],rot:[-180,180],taken:ro.pts});
 return svg(W,H,`<defs>${petal}${rose}${DEF.leaf}</defs>`+lf.s+ro.s+field(r,W,H,{id:'rp',n:9,gap:28,size:[.6,1.1],rot:[-180,180],taken:[...ro.pts,...lf.pts]}).s)};
// Spruce: little fir trees in a snowfall.
M['spruce']=r=>{const W=280,H=230;const fir=`<g id='fi'><path d='M0-16L7-5H3.5L9 4H4.5L11 13H-11L-4.5 4H-9L-3.5-5H-7Z' fill='#fff' fill-opacity='.22'/><path d='M0-16L7-5H3.5M0-16L-7-5' stroke='#fff' stroke-opacity='.55' stroke-width='.7' fill='none' stroke-linejoin='round'/><path d='M-1.2 13h2.4v4h-2.4z' fill='#fff' fill-opacity='.3'/></g>`;
 const f=field(r,W,H,{id:'fi',n:6,gap:60,size:[1,1.8]});
 return svg(W,H,`<defs>${DEF.orb}${fir}</defs>`+f.s+stars(r,W,H,40)+field(r,W,H,{id:'o',n:3,gap:80,size:[1.6,2.6],taken:f.pts}).s)};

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
 berry:[0,1,90],orchid:[0,1,80],'indigo-fire':[0,1,80],'cobalt-mint':[0,-1,45],'plum-peach':[0,1,70],'crimson-violet':[0,-1,70],copper:[0,-1,120],
 'olive-gold':[0,-1,100],'slate-azure':[0,1,60],'graphite-rose':[0,-1,110],aurora:[0,-1,80],tropical:[0,-1,90],'magenta-blue':[0,-1,70],nebula:[0,-1,120],cherry:[0,1,70],
 'pine-amber':[0,-1,70],'frutiger-aero':[0,-1,80],
 'royal-gold':[0,-1,100],mocha:[0,-1,70],twilight:[0,-1,120],lavender:[0,1,90],rosewood:[0,1,80],spruce:[0,1,70],
};

const enc=s=>s.replace(/%/g,'%25').replace(/</g,'%3C').replace(/>/g,'%3E').replace(/#/g,'%23').replace(/"/g,"'");
const redesign=readFileSync(new URL('public/redesign.css',root),'utf8');
const oceanUrl=redesign.match(/\.assessment-theme-1,\.stain-1\)\{--st-img:(url\("[^"]+"\))/)[1];

/* Each motif keeps the random seed it had when it was first drawn, so reordering the picker
   doesn't reshuffle every layout. New motifs take the next free seeds; Ocean has no generated motif. */
const SEED_ORDER=['violet-dusk','lagoon','forest','emerald-sky','sunset','ember','rose-gold','berry','orchid','indigo-fire','midnight-teal','cobalt-mint','plum-peach','crimson-violet','copper','olive-gold','slate-azure','graphite-rose','aurora','tropical','magenta-blue','nebula','cherry','pine-amber','steel-teal','frutiger-aero','royal-gold','mocha','twilight','lavender','rosewood','spruce'];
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
@keyframes pal-drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,var(--pal-dy,0),0)}}
@media (prefers-reduced-motion:reduce){html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band,.grade-hero)::before{animation:none}}
`;
writeFileSync(new URL('public/hero-patterns.css',root),css);
console.log('hero-patterns.css',css.length,'bytes,',GRADIENTS.length,'motifs');
