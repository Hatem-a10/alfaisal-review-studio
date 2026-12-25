/* Accent gradients. Students pick a whole gradient rather than a single colour, so buttons,
   rings, icon tiles and progress all come from one set of three stops:
   a = deep start, b = main colour (also the derived accent), c = the colour it turns into.
   Every b reads at least 4.5:1 and every c at least 3:1 against white text. */

export const GRADIENTS=[
 {id:'atlas',name:'Atlas',a:'#101d2e',b:'#2f5878',c:'#4b8b94'},
 {id:'violet-dusk',name:'Violet dusk',a:'#24135e',b:'#5a3bd6',c:'#c42f8f'},
 {id:'lavender',name:'Lavender',a:'#1b1a4e',b:'#5b52b8',c:'#5b93d2'},
 {id:'twilight',name:'Twilight',a:'#0f1838',b:'#3b3f8f',c:'#a0507f'},
 {id:'indigo-fire',name:'Indigo fire',a:'#140f4a',b:'#3f37c9',c:'#e0425a'},
 {id:'nebula',name:'Nebula',a:'#0a0a3a',b:'#4a2fe0',c:'#1d96d3'},
 {id:'ocean',name:'Ocean',a:'#071f4a',b:'#1859c4',c:'#0b8aa6'},
 {id:'amalfi',name:'Amalfi',a:'#06283f',b:'#0a6a9c',c:'#dd5f36'},
 {id:'cobalt-mint',name:'Cobalt mint',a:'#0a1a4a',b:'#2f4fe0',c:'#0f9a5f'},
 {id:'slate-azure',name:'Slate azure',a:'#0f1a2a',b:'#36507a',c:'#1f86c9'},
 {id:'royal-gold',name:'Royal gold',a:'#0b1640',b:'#263f8f',c:'#a8770f'},
 {id:'emerald-sky',name:'Emerald',a:'#02180f',b:'#04694a',c:'#12a06a'},
 {id:'aurora',name:'Aurora',a:'#062a3a',b:'#0e8173',c:'#7a3fe0'},
 {id:'lagoon',name:'Lagoon',a:'#032b33',b:'#0d7a8a',c:'#2e9b64'},
 {id:'tropical',name:'Tropical',a:'#05303a',b:'#0a7e8d',c:'#e04a6a'},
 {id:'frutiger-aero',name:'Frutiger Aero',a:'#063a6e',b:'#1a6fd0',c:'#1f8f3a'},
 {id:'forest',name:'Forest',a:'#0b2a1a',b:'#1f7a4a',c:'#5f8f1f'},
 {id:'spruce',name:'Spruce',a:'#06231f',b:'#1a5c55',c:'#3f6f9f'},
 {id:'pine-amber',name:'Pine amber',a:'#08261c',b:'#16704f',c:'#c9741a'},
 {id:'gold-card',name:'Gold card',a:'#1f1705',b:'#6e5614',c:'#ad8a2c'},
 {id:'honey',name:'Honey',a:'#2b1503',b:'#8f5208',c:'#c4820e'},
 {id:'copper',name:'Copper patina',a:'#2e1306',b:'#a3461a',c:'#138a7a'},
 {id:'mocha',name:'Mocha',a:'#1e120c',b:'#6e4430',c:'#a8662e'},
 {id:'eclipse',name:'Eclipse',a:'#050203',b:'#7d0d18',c:'#c21a22'},
 {id:'ember',name:'Ember',a:'#2e0606',b:'#a8201a',c:'#b8800f'},
 {id:'sunset',name:'Sunset',a:'#4a0f2b',b:'#c2245a',c:'#e0631b'},
 {id:'rose-gold',name:'Rose gold',a:'#2c0f18',b:'#a3485a',c:'#c97a70'},
 {id:'onyx',name:'Onyx',a:'#07080b',b:'#2f343f',c:'#67738a'},
 {id:'graphite-rose',name:'Graphite rose',a:'#16161c',b:'#4a4a5e',c:'#c23a6a'},
 {id:'sweetheart',name:'Sweetheart',a:'#4d0719',b:'#c9193f',c:'#ec5f86'},
 {id:'cherry',name:'Cherry',a:'#3a0614',b:'#b0103a',c:'#e03a8a'},
 {id:'flamingo',name:'Flamingo',a:'#560f47',b:'#c2267f',c:'#e8629c'},
];

/* Accents that were retired because they looked too close to another one. A student who saved one
   keeps the accent it most resembled. Synthwave (crimson-violet) made room for Atlas, the default. */
export const RETIRED_GRADIENTS={'midnight-teal':'cobalt-mint','steel-teal':'slate-azure','magenta-blue':'violet-dusk','olive-gold':'gold-card','berry':'flamingo','plum-peach':'sweetheart','orchid':'sweetheart','rosewood':'rose-gold','crimson-violet':'atlas'};

const byId=new Map(GRADIENTS.map(g=>[g.id,g]));
export const gradientById=id=>byId.get(id)||byId.get(RETIRED_GRADIENTS[id])||null;

const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
/** A colour chosen before gradients existed maps to the closest gradient by its main colour. */
export function nearestGradient(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex||''))return GRADIENTS[0];
 const [r,g,b]=channels(hex);let best=GRADIENTS[0],score=Infinity;
 for(const item of GRADIENTS){const [x,y,z]=channels(item.b),d=(r-x)**2*2+(g-y)**2*4+(b-z)**2*3;if(d<score){score=d;best=item}}
 return best;
}

const swatch=g=>`linear-gradient(125deg,${g.a} 0%,${g.b} 30%,${g.c} 78%)`;

/**
 * A radio group of gradient swatches. "Auto" follows the next assessment's colours.
 * onPick receives a gradient, or null for Auto.
 */
export function mountGradientPicker(host,{selected,onPick,auto=true,label='Accent gradient'}){
 const group=document.createElement('div');group.className='gradient-picker';group.setAttribute('role','radiogroup');group.setAttribute('aria-label',label);
 const options=[...(auto?[{id:'auto',name:'Auto · next assessment'}]:[]),...GRADIENTS];
 group.innerHTML=options.map(g=>`<button type="button" role="radio" class="gradient-swatch${g.id==='auto'?' is-auto':''}" data-gradient="${g.id}" title="${g.name}" aria-label="${g.name}"${g.id==='auto'?'':` style="--swatch:${swatch(g)}"`}><span aria-hidden="true"></span></button>`).join('');
 const paint=id=>{for(const b of group.querySelectorAll('[role=radio]')){const on=b.dataset.gradient===id;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}if(!group.querySelector('[aria-checked=true]'))group.querySelector('[role=radio]').tabIndex=0};
 paint(selected);
 group.addEventListener('click',e=>{const b=e.target.closest('[data-gradient]');if(!b)return;paint(b.dataset.gradient);onPick(b.dataset.gradient==='auto'?null:gradientById(b.dataset.gradient))});
 group.addEventListener('keydown',e=>{
  const keys={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};if(!(e.key in keys))return;e.preventDefault();
  const all=[...group.querySelectorAll('[role=radio]')],at=all.indexOf(document.activeElement),next=all[(at+keys[e.key]+all.length)%all.length];
  next.focus();next.click();
 });
 host.append(group);
 return {group,select:paint};
}

/** The gradient a student's saved settings resolve to, or null when Auto is on. */
export function chosenGradient(settings){
 if(settings?.accentAuto!==false)return null;
 return gradientById(settings.accentPalette)||nearestGradient(settings.accent);
}


// Assessment colors use the same collection as the appearance picker.
export const ASSESSMENT_GRADIENTS=['violet-dusk','ocean','sunset','lagoon','copper','emerald-sky','sweetheart','ember'];
