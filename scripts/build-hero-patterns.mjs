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
 // Small glossy fish facing left.
 fish:`<linearGradient id='fg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.7'/><stop offset='1' stop-color='#fff' stop-opacity='.18'/></linearGradient><g id='fi'><path d='M-10 0C-6-6 4-6.5 8-1L14-6C13-2 13 2 14 6L8 1C4 6.5-6 6-10 0Z' fill='url(#fg)' stroke='#fff' stroke-opacity='.5' stroke-width='.5'/><path d='M-2-5Q0 0-2 5' stroke='#fff' stroke-opacity='.55' stroke-width='1.2' fill='none'/><circle cx='-6' cy='-1.2' r='1.1' fill='#fff'/><path d='M-7-3.6C-3-5.6 2-5.4 5-3' stroke='#fff' stroke-opacity='.85' stroke-width='.8' fill='none' stroke-linecap='round'/></g>`,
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
M['sunset']=r=>{const W=320,H=220;let haze=`<g fill='none' stroke='#fff' stroke-linecap='round'>`;
 for(let i=0;i<7;i++){const y=r1(15+i*30+r()*10),x=r1(r()*W),l=r1(70+r()*120);haze+=wrap(W,H,x,y,l,(a,b)=>`<path d='M${a} ${b}h${l}' stroke-opacity='${r1(.08+r()*.14)}' stroke-width='${r1(1+r()*3)}'/>`)}
 haze+='</g>';return svg(W,H,defs('orb','spark','hex')+haze+field(r,W,H,{id:'o',n:4,gap:90,size:[2.4,4]}).s+field(r,W,H,{id:'h',n:4,gap:60,size:[.6,1.3]}).s+field(r,W,H,{id:'s',n:4,gap:70,size:[.4,.9]}).s)};
M['ember']=r=>{const W=240,H=240;return svg(W,H,defs('ember','orb')+field(r,W,H,{id:'e',n:16,gap:30,size:[.4,1.2],rot:[-20,20],op:[.5,1]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[2,3]}).s)};
M['rose-gold']=r=>{const W=260,H=220;return svg(W,H,defs('hex','spark','orb')+field(r,W,H,{id:'h',n:9,gap:44,size:[.6,1.6],rot:[0,30]}).s+field(r,W,H,{id:'s',n:6,gap:40,size:[.3,.7]}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.5,2.6]}).s)};
M['berry']=r=>{const W=260,H=230;const pts=scatter(r,W,H,6,70);let s='';
 for(const p of pts){const k=.6+r()*.5;s+=wrap(W,H,p.x,p.y,30*k,(x,y)=>`<g transform='translate(${x} ${y}) scale(${r1(k*100)/100})'>${[[0,0],[13,-4],[6,10],[-11,8],[-8,-9]].map(([a,b])=>use('b',a,b,.75)).join('')}${use('l',2,-20,1.1,-30)}</g>`)}
 return svg(W,H,defs('bubble','leaf','spark')+s+field(r,W,H,{id:'s',n:5,gap:50,size:[.3,.6],taken:pts}).s)};
const flower=(id,petals)=>`<g id='${id}'>${Array.from({length:petals},(_,i)=>`<use href='#p' transform='rotate(${i*360/petals}) translate(0 -7)'/>`).join('')}<circle r='2.6' fill='#fff' fill-opacity='.7'/></g>`;
M['orchid']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:6,gap:64,size:[1,1.7],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.bubble}</defs>`+f.s+field(r,W,H,{id:'b',n:6,gap:38,size:[.4,1],taken:f.pts}).s)};
M['indigo-fire']=r=>{const W=300,H=230;let streak=`<defs><linearGradient id='fl' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.5' stop-color='#fff' stop-opacity='.55'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs><g fill='url(#fl)'>`;
 for(let i=0;i<4;i++){const x=r1(r()*W),y=r1(r()*H),l=r1(90+r()*90);streak+=wrap(W,H,x,y,l,(a,b)=>`<rect x='${r1(a-l/2)}' y='${b}' width='${l}' height='${r1(.8+r()*1.4)}' transform='rotate(-24 ${a} ${b})'/>`)}
 streak+='</g>';return svg(W,H,defs('hex','orb','spark')+streak+field(r,W,H,{id:'h',n:6,gap:50,size:[.5,1.4]}).s+field(r,W,H,{id:'o',n:4,gap:70,size:[1.4,2.6]}).s+field(r,W,H,{id:'s',n:3,gap:80,size:[.6,1]}).s)};
M['midnight-teal']=r=>{const W=280,H=230;return svg(W,H,defs('orb','spark')+stars(r,W,H,34)+field(r,W,H,{id:'o',n:9,gap:44,size:[.5,1.4],op:[.6,1]}).s+field(r,W,H,{id:'s',n:5,gap:60,size:[.3,.7]}).s)};
M['cobalt-mint']=r=>{const W=220,H=240;return svg(W,H,defs('bubble')+field(r,W,H,{id:'b',n:22,gap:20,size:[.18,.6]}).s+field(r,W,H,{id:'b',n:4,gap:50,size:[1,1.7]}).s)};
M['plum-peach']=r=>{const W=280,H=230;const f=field(r,W,H,{id:'f',n:4,gap:80,size:[1.2,1.8],rot:[0,72]});return svg(W,H,`<defs>${DEF.petal}${flower('f',5)}${DEF.orb}</defs>`+f.s+field(r,W,H,{id:'p',n:9,gap:30,size:[.7,1.3],rot:[-180,180],taken:f.pts}).s+field(r,W,H,{id:'o',n:3,gap:80,size:[1.6,2.6]}).s)};
const ribbons=(r,W,H,n,width)=>{let s=`<defs><linearGradient id='rb' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.45' stop-color='#fff' stop-opacity='.38'/><stop offset='1' stop-color='#fff' stop-opacity='.04'/></linearGradient></defs><g fill='none' stroke='url(#rb)' stroke-linecap='round'>`;
 for(let i=0;i<n;i++){const y=r1(H*(i+.5)/n+(r()-.5)*20),a=r1(20+r()*30);for(const oy of [-H,0,H])s+=`<path d='M-20 ${y+oy}C${r1(W*.3)} ${r1(y+oy-a)} ${r1(W*.6)} ${r1(y+oy+a)} ${W+20} ${y+oy}' stroke-width='${r1(width*(.5+r()))}'/><path d='M-20 ${r1(y+oy+5)}C${r1(W*.3)} ${r1(y+oy-a+5)} ${r1(W*.6)} ${r1(y+oy+a+5)} ${W+20} ${r1(y+oy+5)}' stroke-width='.8' stroke-opacity='.8'/>`}
 return s+'</g>'};
M['crimson-violet']=r=>{const W=320,H=220;return svg(W,H,defs('spark','orb')+ribbons(r,W,H,3,10)+field(r,W,H,{id:'o',n:3,gap:90,size:[1.6,2.6]}).s+field(r,W,H,{id:'s',n:4,gap:70,size:[.35,.7]}).s)};
M['copper']=r=>{const W=260,H=220;const pts=scatter(r,W,H,4,90);let s=`<g fill='none' stroke='#fff'>`;
 for(const p of pts){const k=18+r()*14;s+=wrap(W,H,p.x,p.y,k*3,(x,y)=>[1,1.9,2.8].map((m,i)=>`<circle cx='${x}' cy='${y}' r='${r1(k*m)}' stroke-opacity='${[.32,.2,.1][i]}' stroke-width='${[1.4,1,.8][i]}'/>`).join(''))}
 s+='</g>';return svg(W,H,defs('drop','spark')+s+pts.map(p=>wrap(W,H,p.x,p.y,8,(x,y)=>use('d',x,y-2,.55))).join('')+field(r,W,H,{id:'s',n:5,gap:50,size:[.3,.6],taken:pts}).s)};
M['olive-gold']=r=>{const W=280,H=230;const d=field(r,W,H,{id:'sd',n:7,gap:56,size:[1.4,2.2],rot:[-35,35]}),l=field(r,W,H,{id:'l',n:4,gap:60,size:[1,1.6],rot:[-180,180],taken:d.pts});
 return svg(W,H,defs('seed','leaf','spark','orb')+d.s+l.s+field(r,W,H,{id:'o',n:4,gap:80,size:[1.8,3]}).s+field(r,W,H,{id:'s',n:5,gap:50,size:[.35,.75]}).s)};
M['slate-azure']=r=>{const W=280,H=230;const c=field(r,W,H,{id:'c',n:4,gap:80,size:[1.2,2]});let rain=`<g stroke='#fff' stroke-opacity='.2' stroke-width='1' stroke-linecap='round'>`;
 for(let i=0;i<22;i++){const x=r1(r()*W),y=r1(r()*H),l=r1(6+r()*8);rain+=wrap(W,H,x,y,l,(a,b)=>`<path d='M${a} ${b}l-2 ${l}'/>`)}
 return svg(W,H,defs('cloud','drop')+rain+'</g>'+c.s+field(r,W,H,{id:'d',n:6,gap:40,size:[.4,.8],taken:c.pts}).s)};
M['graphite-rose']=r=>{const W=280,H=230;let s=`<defs><linearGradient id='gl' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.42'/><stop offset='.5' stop-color='#fff' stop-opacity='.08'/><stop offset='1' stop-color='#fff' stop-opacity='.2'/></linearGradient></defs>`;
 for(const p of scatter(r,W,H,6,70)){const k=14+r()*20,a=r()*360;s+=wrap(W,H,p.x,p.y,k*1.6,(x,y)=>`<path transform='translate(${x} ${y}) rotate(${r1(a)})' d='M0 ${r1(-k)}L${r1(k*.9)} ${r1(k*.2)}L${r1(k*.2)} ${r1(k*.9)}L${r1(-k*.8)} ${r1(k*.3)}Z' fill='url(#gl)' stroke='#fff' stroke-opacity='.4' stroke-width='.7'/>`)}
 return svg(W,H,s+defs('spark')+field(r,W,H,{id:'s',n:6,gap:40,size:[.3,.7]}).s)};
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
M['steel-teal']=r=>{const W=240,H=240;let trails=`<g stroke='#fff' stroke-opacity='.16' stroke-linecap='round' fill='none'>`;const d=scatter(r,W,H,14,32);
 for(const p of d){const l=r1(10+r()*26);trails+=wrap(W,H,p.x,p.y,l+12,(x,y)=>`<path d='M${x} ${r1(y-l-6)}q-1 ${r1(l/2)} 0 ${l}' stroke-width='1.4'/>`)}
 return svg(W,H,defs('drop')+trails+'</g>'+d.map(p=>{const k=.3+r()*.7;return wrap(W,H,p.x,p.y,10*k+2,(x,y)=>use('d',x,y,k))}).join(''))};

// All-out Aero: big glass bubbles, lens flares, clouds and aqua swooshes on a sky-to-grass card.
M['frutiger-aero']=r=>{const W=360,H=260;
 const flare=`<radialGradient id='fx'><stop offset='0' stop-color='#fff' stop-opacity='.9'/><stop offset='.25' stop-color='#fff' stop-opacity='.35'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><g id='fl'><circle r='14' fill='url(#fx)'/><path d='M-40 0H40M0-26V26' stroke='#fff' stroke-opacity='.5' stroke-width='.8'/><circle r='22' fill='none' stroke='#fff' stroke-opacity='.18' stroke-width='1.5'/><circle cx='30' cy='22' r='5' fill='#fff' fill-opacity='.14'/><circle cx='46' cy='34' r='9' fill='none' stroke='#fff' stroke-opacity='.16'/></g>`;
 const big=field(r,W,H,{id:'b',n:5,gap:90,size:[2.2,3.6]}),c=field(r,W,H,{id:'c',n:3,gap:110,size:[1.6,2.4],taken:big.pts}),f=field(r,W,H,{id:'fl',n:2,gap:150,size:[1,1.3],taken:[...big.pts,...c.pts]});
 const fish=field(r,W,H,{id:'fi',n:4,gap:70,size:[1,1.6],rot:[-15,15],taken:[...big.pts,...c.pts]});
 return svg(W,H,`<defs>${DEF.bubble}${DEF.cloud}${DEF.spark}${DEF.fish}${flare}</defs>`+ribbons(r,W,H,2,14)+c.s+fish.s+big.s+field(r,W,H,{id:'b',n:12,gap:26,size:[.35,1.1],taken:big.pts}).s+f.s+field(r,W,H,{id:'s',n:6,gap:44,size:[.4,.9]}).s)};

/* ---- Per-motif tile layout and drift ----
   drift is the direction the tile slides, in whole tiles, so the loop is seamless. Only vertical drift is used,
   so the text-side fade (a mostly horizontal mask) stays put while the motif moves. */
const MOTION={
 'violet-dusk':[0,-1,90],ocean:[0,-1,70],lagoon:[0,-1,60],forest:[0,1,80],'emerald-sky':[0,-1,90],sunset:[0,-1,110],ember:[0,-1,40],'rose-gold':[0,-1,90],
 berry:[0,1,90],orchid:[0,1,80],'indigo-fire':[0,1,80],'midnight-teal':[0,-1,110],'cobalt-mint':[0,-1,45],'plum-peach':[0,1,70],'crimson-violet':[0,-1,70],copper:[0,-1,120],
 'olive-gold':[0,-1,100],'slate-azure':[0,1,60],'graphite-rose':[0,-1,110],aurora:[0,-1,80],tropical:[0,-1,90],'magenta-blue':[0,-1,70],nebula:[0,-1,120],cherry:[0,1,70],
 'pine-amber':[0,-1,70],'steel-teal':[0,1,50],'frutiger-aero':[0,-1,80],
};

const enc=s=>s.replace(/%/g,'%25').replace(/</g,'%3C').replace(/>/g,'%3E').replace(/#/g,'%23').replace(/"/g,"'");
const redesign=readFileSync(new URL('public/redesign.css',root),'utf8');
const oceanUrl=redesign.match(/\.assessment-theme-1,\.stain-1\)\{--st-img:(url\("[^"]+"\))/)[1];


/* ---- Frutiger Aero fishbowl (Home card only): the card's spare .home-orbit becomes a glass bowl
   whose fish leaps out and dives back in every few seconds. ---- */
const url=s=>`url("data:image/svg+xml,${enc(s)}")`;
const bowlSvg=`<svg xmlns='http://www.w3.org/2000/svg' width='140' height='150' viewBox='0 0 140 150'><defs><radialGradient id='g' cx='.38' cy='.35' r='.7'><stop offset='0' stop-color='#fff' stop-opacity='.05'/><stop offset='.8' stop-color='#fff' stop-opacity='.16'/><stop offset='1' stop-color='#fff' stop-opacity='.5'/></radialGradient><linearGradient id='w' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#9cf0ff' stop-opacity='.75'/><stop offset='1' stop-color='#0f7fc8' stop-opacity='.85'/></linearGradient><clipPath id='k'><circle cx='70' cy='84' r='53'/></clipPath><radialGradient id='sh'><stop offset='0' stop-color='#00304f' stop-opacity='.35'/><stop offset='1' stop-color='#00304f' stop-opacity='0'/></radialGradient></defs><ellipse cx='70' cy='140' rx='48' ry='7' fill='url(#sh)'/><g clip-path='url(#k)'><rect x='0' y='58' width='140' height='90' fill='url(#w)'/><ellipse cx='70' cy='134' rx='44' ry='12' fill='#f6dc9c'/><path d='M44 128C40 112 50 104 44 88M50 128C56 114 46 104 56 94M96 128C100 112 90 102 98 90' stroke='#3fc04a' stroke-width='4' fill='none' stroke-linecap='round'/><circle cx='88' cy='124' r='5' fill='#ff8fb0' fill-opacity='.9'/></g><ellipse cx='70' cy='58' rx='47' ry='5' fill='#fff' fill-opacity='.4'/><circle cx='70' cy='84' r='53' fill='url(#g)' stroke='#fff' stroke-opacity='.55' stroke-width='1.2' clip-path='url(#k)'/><ellipse cx='70' cy='36' rx='30' ry='5' fill='#fff' fill-opacity='.15' stroke='#fff' stroke-opacity='.85' stroke-width='2'/></svg>`;
const glintSvg=`<svg xmlns='http://www.w3.org/2000/svg' width='140' height='150' viewBox='0 0 140 150'><path d='M30 68A44 44 0 0 1 58 40' stroke='#fff' stroke-opacity='.85' stroke-width='5' fill='none' stroke-linecap='round'/><ellipse cx='36' cy='96' rx='4' ry='9' fill='#fff' fill-opacity='.35' transform='rotate(20 36 96)'/><path d='M108 116A44 44 0 0 1 92 130' stroke='#fff' stroke-opacity='.4' stroke-width='3' fill='none' stroke-linecap='round'/></svg>`;
const fishSvg=`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='26' viewBox='-14 -13 40 26'><defs><linearGradient id='b' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffb43a'/><stop offset='1' stop-color='#ff5a1f'/></linearGradient></defs><path d='M14 0L24-9C22-3 22 3 24 9Z' fill='#ff7a2a' stroke='#fff' stroke-width='.8'/><path d='M-12 0C-8-9 6-10 14 0C6 10-8 9-12 0Z' fill='url(#b)' stroke='#fff' stroke-opacity='.8' stroke-width='.8'/><path d='M-4-8Q-1 0-4 8M5-7Q8 0 5 7' stroke='#fff' stroke-width='2.4' fill='none'/><path d='M0-8L6-12L8-6Z' fill='#ff7a2a'/><circle cx='-7' cy='-1.5' r='2.2' fill='#fff'/><circle cx='-7.4' cy='-1.5' r='1.1' fill='#123'/><path d='M-8-5C-3-8 4-8 9-4' stroke='#fff' stroke-opacity='.9' stroke-width='1.4' fill='none' stroke-linecap='round'/></svg>`;
const splashSvg=`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='30' viewBox='0 0 60 30'><g fill='#fff'><path d='M14 26C12 18 16 12 18 10C18 16 20 20 18 26Z' fill-opacity='.8'/><path d='M46 26C48 18 44 12 42 10C42 16 40 20 42 26Z' fill-opacity='.8'/><circle cx='30' cy='6' r='3' fill-opacity='.9'/><circle cx='22' cy='4' r='2' fill-opacity='.7'/><circle cx='39' cy='3' r='2.2' fill-opacity='.7'/><circle cx='8' cy='14' r='1.8' fill-opacity='.6'/><circle cx='52' cy='15' r='1.8' fill-opacity='.6'/></g></svg>`;
const fizzSvg=`<svg xmlns='http://www.w3.org/2000/svg' width='16' height='60' viewBox='0 0 16 60'><g fill='none' stroke='#fff' stroke-opacity='.8' stroke-width='.8'><circle cx='8' cy='52' r='3'/><circle cx='5' cy='34' r='2.2'/><circle cx='10' cy='18' r='1.6'/><circle cx='6' cy='5' r='1.2'/></g></svg>`;

let rules='';let seed=7;
for(const g of GRADIENTS){
 const [,dy,sec]=MOTION[g.id];
 let url,W,H;
 if(g.id==='ocean'){url=oceanUrl;W=220;H=180}
 else{const s=M[g.id](rng(seed+=101));[W,H]=s.match(/width='(\d+)' height='(\d+)'/).slice(1).map(Number);url=`url("data:image/svg+xml,${enc(s)}")`}
 rules+=`html[data-palette=${g.id}]{--pal-img:${url};--pal-tile:${W}px ${H}px;--pal-h:${H}px;--pal-dy:${dy*H}px;--pal-sec:${sec}s}\n`;
}
for(const g of GRADIENTS)if(!MOTION[g.id])throw new Error('missing motion for '+g.id);

const css=`/* Accent motifs for the Home "Next assessment" card and the Learn band (Frutiger Aero style).
   Generated by scripts/build-hero-patterns.mjs from public/accent-gradients.mjs. Do not edit by hand.
   html[data-palette] is set by applyTheme in phase1-runtime.mjs; Ocean keeps the original wave tile. */
${rules}
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band){position:relative;isolation:isolate;overflow:hidden}
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band)::before{
 content:'';position:absolute;z-index:-1;pointer-events:none;opacity:.6;
 inset:calc(-1 * var(--pal-h,240px)) 0;
 background-image:var(--pal-img);background-size:var(--pal-tile);background-repeat:repeat;
 -webkit-mask-image:linear-gradient(100deg,transparent 24%,#000 68%);mask-image:linear-gradient(100deg,transparent 24%,#000 68%);
 animation:pal-drift var(--pal-sec,90s) linear infinite;will-change:transform
}
/* Glass sheen and a soft light flare over the top edge, kept off the text column. */
html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band)::after{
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
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band){
 background:
  radial-gradient(120% 55% at 70% 112%,#3fae3a 0 42%,transparent 43%),
  radial-gradient(90% 40% at 15% 106%,#2f9a3c 0 45%,transparent 46%),
  radial-gradient(60% 70% at 92% -10%,rgb(255 255 255 / .55),transparent 60%),
  linear-gradient(180deg,#0a4f9c 0%,#1a6fd0 38%,#2aa0d8 70%,#7fd0e8 100%)!important
}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .ln-band{background:radial-gradient(60% 160% at 95% -40%,rgb(255 255 255 / .5),transparent 60%),linear-gradient(100deg,#0a4f9c,#1a6fd0 45%,#22a3c8 75%,#2f9a3c)!important}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band)::before{opacity:.8}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band)::after{
 background:
  radial-gradient(14% 22% at 90% 10%,rgb(255 255 255 / .55),transparent 70%),
  radial-gradient(40% 60% at 90% 6%,rgb(255 255 255 / .2),transparent 70%),
  linear-gradient(180deg,rgb(255 255 255 / .26),rgb(255 255 255 / .08) 46%,transparent 47%);
 box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),inset 0 -1px 0 rgb(255 255 255 / .2)
}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight :is(h2,.home-countdown){text-shadow:0 1px 2px rgb(0 40 90 / .45)}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight :is(.home-overline,p){color:#fff!important;text-shadow:0 1px 2px rgb(0 40 90 / .5)}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit{
 display:block;opacity:1;width:140px;height:150px;right:28px;top:14px;left:auto;bottom:auto;z-index:0;pointer-events:none;
 background:${url(bowlSvg)} center/contain no-repeat;transform-origin:top right
}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit::after{content:'';position:absolute;inset:0;width:auto;height:auto;border-radius:0;box-shadow:none;background:${url(glintSvg)} center/contain no-repeat;z-index:2}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit span{display:none}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i{position:absolute;border:0;border-radius:0;transform:none;margin:0;background:center/contain no-repeat}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i:nth-child(1){width:40px;height:26px;left:50px;top:84px;z-index:1;background-image:${url(fishSvg)};animation:aero-fish 9s ease-in-out infinite}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i:nth-child(2){width:60px;height:30px;left:40px;top:22px;z-index:3;opacity:0;background-image:${url(splashSvg)};animation:aero-splash 9s ease-out infinite}
html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i:nth-child(3){width:16px;height:60px;left:92px;top:66px;z-index:1;background-image:${url(fizzSvg)};animation:aero-fizz 4s linear infinite}
@keyframes aero-fish{
 0%,100%{transform:translate(-12px,8px)}
 30%{transform:translate(14px,2px)}
 60%{transform:translate(-8px,10px)}
 66%{transform:translate(18px,4px) rotate(0)}
 71%{transform:translate(14px,-22px) rotate(40deg)}
 78%{transform:translate(0,-84px) rotate(0)}
 85%{transform:translate(-14px,-24px) rotate(-45deg)}
 89%{transform:translate(-16px,10px) rotate(-10deg)}
 95%{transform:translate(-6px,8px) rotate(0)}
}
@keyframes aero-splash{0%,69%,76%,84%,92%,100%{opacity:0;transform:scale(.4)}71%,87%{opacity:1;transform:scale(1)}}
@keyframes aero-fizz{from{transform:translateY(8px);opacity:0}20%{opacity:1}to{transform:translateY(-14px);opacity:0}}
@media (max-width:620px){html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit{transform:scale(.62);right:14px;top:10px}}
@media (prefers-reduced-motion:reduce){html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i{animation:none}html:root[data-palette=frutiger-aero] body:not(.xp-exam-active) .home-spotlight .home-orbit i:nth-child(2){display:none}}
@keyframes pal-drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,var(--pal-dy,0),0)}}
@media (prefers-reduced-motion:reduce){html:root[data-palette] body:not(.xp-exam-active) :is(.home-spotlight,.ln-band)::before{animation:none}}
`;
writeFileSync(new URL('public/hero-patterns.css',root),css);
console.log('hero-patterns.css',css.length,'bytes,',GRADIENTS.length,'motifs');
