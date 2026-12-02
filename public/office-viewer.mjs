// Shows PowerPoint (.pptx) and Word (.docx) files inside the document panel (owner, 2026-12-02).
// Word files use docx-preview (Apache-2.0, vendored). PowerPoint files are drawn here from the slide XML:
// pictures (with cropping), text boxes, simple shapes and lines, tables, groups and backgrounds, with
// layout and master inheritance. Charts, SmartArt, video and EMF/WMF pictures are left out.
// The file is fetched with the student's own session and never leaves the browser.

const EMU_PX=96/914400;
const NS={a:'http://schemas.openxmlformats.org/drawingml/2006/main',p:'http://schemas.openxmlformats.org/presentationml/2006/main',r:'http://schemas.openxmlformats.org/officeDocument/2006/relationships'};
const RELS='http://schemas.openxmlformats.org/package/2006/relationships';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let scripts=null;
function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=resolve;s.onerror=()=>reject(new Error('Could not load '+src));document.head.append(s)})}
function libraries(word){
 scripts??={};
 scripts.zip??=globalThis.JSZip?Promise.resolve():loadScript('/vendor/jszip.min.js');
 if(word)scripts.docx??=scripts.zip.then(()=>globalThis.docx?.renderAsync?null:loadScript('/vendor/docx-preview-0.4.1.min.js'));
 return word?scripts.docx:scripts.zip;
}

export const officeKind=url=>{const e=(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url)||[])[1]?.toLowerCase();return e==='pptx'?'pptx':e==='docx'?'docx':null};

export async function renderOffice(host,{url,kind,onProgress}){
 const state={dead:false,urls:[],ro:null};
 const destroy=()=>{state.dead=true;state.ro?.disconnect();state.urls.forEach(u=>URL.revokeObjectURL(u));state.urls=[]};
 const type=kind||officeKind(url);
 if(type!=='pptx'&&type!=='docx')throw new Error('Unsupported file');
 const [response]=await Promise.all([fetch(url,{credentials:'same-origin'}),libraries(type==='docx')]);
 if(!response.ok)throw new Error('Could not load the file ('+response.status+')');
 const data=await response.arrayBuffer();
 if(state.dead)return {destroy};
 if(type==='docx'){
  host.innerHTML='<div class="office-docx"></div>';
  await globalThis.docx.renderAsync(data,host.firstChild,null,{className:'office-docx-page',inWrapper:true,ignoreLastRenderedPageBreak:true,experimental:false,useBase64URL:false,renderHeaders:true,renderFooters:true});
  // Word pages keep their printed width; narrower panels shrink them to fit.
  const wrap=host.querySelector('.office-docx-page-wrapper'),page=wrap?.querySelector('section');
  if(wrap&&page){const pageW=page.offsetWidth;const fitDoc=()=>{const w=host.clientWidth-24;wrap.style.zoom=String(pageW>w&&w>0?w/pageW:1)};fitDoc();state.ro=new ResizeObserver(fitDoc);state.ro.observe(host)}
  return {destroy,count:0};
 }
 const zip=await globalThis.JSZip.loadAsync(data);
 const deck=await readDeck(zip,state);
 if(state.dead)return {destroy};
 host.innerHTML=deck.slides.map((_,i)=>`<figure class="office-slide" data-page="${i+1}" style="aspect-ratio:${deck.w}/${deck.h}"><div class="office-slide-inner" style="width:${deck.w}px;height:${deck.h}px"></div></figure>`).join('');
 const figs=[...host.querySelectorAll('.office-slide')];
 const fit=()=>{for(const f of figs){const w=f.clientWidth;if(w)f.firstChild.style.transform=`scale(${w/deck.w})`}};
 fit();state.ro=new ResizeObserver(fit);state.ro.observe(host);
 // Slides are built as they come near the screen.
 const built=new Set(),io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const n=Number(e.target.dataset.page);if(built.has(n))continue;built.add(n);
  deck.slides[n-1]().then(html=>{if(!state.dead)e.target.firstChild.innerHTML=html}).catch(err=>{console.warn('Slide '+n+' could not be drawn',err);if(!state.dead)e.target.firstChild.innerHTML='<p class="office-slide-error">This slide could not be drawn.</p>'})}},{root:host,rootMargin:'150% 0px'});
 figs.forEach(f=>io.observe(f));
 const stop=destroy;
 onProgress?.(figs);
 return {destroy(){io.disconnect();stop()},count:figs.length,figures:figs};
}

// ---------- PPTX ----------
const parse=text=>new DOMParser().parseFromString(text,'application/xml');
const kids=(el,ns,name)=>el?[...el.children].filter(c=>c.localName===name&&(!ns||c.namespaceURI===NS[ns])):[];
const kid=(el,ns,name)=>kids(el,ns,name)[0]||null;
const path=(el,...steps)=>{let n=el;for(const s of steps){const [ns,name]=s.split(':');n=kid(n,ns,name);if(!n)return null}return n};
const num=(v,d=0)=>{const n=Number(v);return Number.isFinite(n)?n:d};
const dir=p=>p.slice(0,p.lastIndexOf('/')+1);
function resolve(base,target){if(target.startsWith('/'))return target.slice(1);const parts=(dir(base)+target).split('/'),out=[];for(const p of parts){if(p==='..')out.pop();else if(p!=='.')out.push(p)}return out.join('/')}

async function readDeck(zip,state){
 const xml=async p=>{const f=zip.file(p);return f?parse(await f.async('text')):null};
 const relsCache=new Map();
 const rels=async part=>{if(relsCache.has(part))return relsCache.get(part);const doc=await xml(dir(part)+'_rels/'+part.slice(dir(part).length)+'.rels');const map=new Map();
  if(doc)for(const r of doc.getElementsByTagNameNS(RELS,'Relationship'))map.set(r.getAttribute('Id'),{type:r.getAttribute('Type')||'',target:r.getAttribute('TargetMode')==='External'?null:resolve(part,r.getAttribute('Target')||'')});
  relsCache.set(part,map);return map};
 const pres=await xml('ppt/presentation.xml');
 const size=path(pres.documentElement,'p:sldSz');
 const w=num(size?.getAttribute('cx'),9144000)*EMU_PX,h=num(size?.getAttribute('cy'),6858000)*EMU_PX;
 const presRels=await rels('ppt/presentation.xml');
 const slideParts=kids(path(pres.documentElement,'p:sldIdLst'),'p','sldId').map(s=>presRels.get(s.getAttributeNS(NS.r,'id'))?.target).filter(Boolean);
 const themeCache=new Map(),partCache=new Map();
 const part=async p=>{if(!partCache.has(p))partCache.set(p,xml(p));return partCache.get(p)};
 const media=new Map();
 const image=async target=>{
  if(!target||!/\.(png|jpe?g|gif|bmp|svg|webp)$/i.test(target))return null;
  if(!media.has(target))media.set(target,(async()=>{const f=zip.file(target);if(!f)return null;const blob=await f.async('blob');
   const typed=/\.svg$/i.test(target)?new Blob([blob],{type:'image/svg+xml'}):blob;const u=URL.createObjectURL(typed);state.urls.push(u);return u})());
  return media.get(target);
 };
 async function theme(masterPart){
  if(themeCache.has(masterPart))return themeCache.get(masterPart);
  const mr=await rels(masterPart),t=[...mr.values()].find(r=>r.type.endsWith('/theme'));
  const doc=t?await part(t.target):null,colors={},fonts={};
  const scheme=doc&&doc.getElementsByTagNameNS(NS.a,'clrScheme')[0];
  if(scheme)for(const c of scheme.children){const v=c.firstElementChild;colors[c.localName]=v?.getAttribute('val')&&v.localName==='srgbClr'?v.getAttribute('val'):v?.getAttribute('lastClr')||null}
  const major=doc?.getElementsByTagNameNS(NS.a,'majorFont')[0],minor=doc?.getElementsByTagNameNS(NS.a,'minorFont')[0];
  fonts.major=path(major,'a:latin')?.getAttribute('typeface')||'';fonts.minor=path(minor,'a:latin')?.getAttribute('typeface')||'';
  const out={colors,fonts};themeCache.set(masterPart,out);return out;
 }
 const slides=slideParts.map(sp=>async()=>{
  const slide=await part(sp),sr=await rels(sp);
  const layoutPart=[...sr.values()].find(r=>r.type.endsWith('/slideLayout'))?.target;
  const layout=layoutPart?await part(layoutPart):null,lr=layoutPart?await rels(layoutPart):new Map();
  const masterPart=[...lr.values()].find(r=>r.type.endsWith('/slideMaster'))?.target;
  const master=masterPart?await part(masterPart):null,mr=masterPart?await rels(masterPart):new Map();
  const th=masterPart?await theme(masterPart):{colors:{},fonts:{}};
  const ctx={th,master,layout,slide,image,rels:{[sp]:sr,[layoutPart]:lr,[masterPart]:mr},w,h};
  const layers=[];
  const bg=await background(ctx,[[slide,sp,sr],[layout,layoutPart,lr],[master,masterPart,mr]]);
  layers.push(`<div class="office-bg" style="${bg}"></div>`);
  const showMaster=n=>n?.documentElement.getAttribute('showMasterSp')!=='0';
  if(master&&showMaster(layout)&&showMaster(slide))layers.push(await tree(ctx,path(master.documentElement,'p:cSld','p:spTree'),{part:masterPart,rels:mr,decor:true}));
  if(layout&&showMaster(slide))layers.push(await tree(ctx,path(layout.documentElement,'p:cSld','p:spTree'),{part:layoutPart,rels:lr,decor:true}));
  layers.push(await tree(ctx,path(slide.documentElement,'p:cSld','p:spTree'),{part:sp,rels:sr}));
  return layers.join('');
 });
 return {w,h,slides};
}

async function background(ctx,chain){
 for(const [doc,,relMap] of chain){
  const bg=doc&&path(doc.documentElement,'p:cSld','p:bg');if(!bg)continue;
  const pr=kid(bg,'p','bgPr');
  if(pr){
   const solid=kid(pr,'a','solidFill');if(solid)return 'background:'+color(ctx,solid);
   const grad=kid(pr,'a','gradFill');if(grad)return 'background:'+gradient(ctx,grad);
   const blip=path(pr,'a:blipFill','a:blip');
   if(blip){const u=await ctx.image(relMap.get(blip.getAttributeNS(NS.r,'embed'))?.target);if(u)return `background:#fff url("${u}") center/cover no-repeat`}
  }
  const ref=kid(bg,'p','bgRef');if(ref&&ref.firstElementChild)return 'background:'+color(ctx,ref);
 }
 return 'background:#fff';
}

function color(ctx,holder){
 const c=holder&&[...holder.children].find(n=>/Clr$/.test(n.localName));if(!c)return null;
 let hex=null;
 if(c.localName==='srgbClr')hex=c.getAttribute('val');
 else if(c.localName==='schemeClr'){const map={tx1:'dk1',bg1:'lt1',tx2:'dk2',bg2:'lt2'},k=c.getAttribute('val');hex=ctx.th.colors[map[k]||k]||(k==='bg1'||k==='lt1'?'FFFFFF':'000000')}
 else if(c.localName==='sysClr')hex=c.getAttribute('lastClr')||(c.getAttribute('val')==='window'?'FFFFFF':'000000');
 else if(c.localName==='prstClr')return c.getAttribute('val');
 if(!hex)return null;
 let [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));let a=1;
 for(const m of c.children){const v=num(m.getAttribute('val'))/100000;
  if(m.localName==='lumMod'){[r,g,b]=[r,g,b].map(x=>x*v)}else if(m.localName==='lumOff'){[r,g,b]=[r,g,b].map(x=>x+255*v)}
  else if(m.localName==='tint'){[r,g,b]=[r,g,b].map(x=>x+(255-x)*(1-v))}else if(m.localName==='shade'){[r,g,b]=[r,g,b].map(x=>x*v)}
  else if(m.localName==='alpha')a=v}
 [r,g,b]=[r,g,b].map(x=>Math.round(Math.max(0,Math.min(255,x))));
 return a<1?`rgba(${r},${g},${b},${a.toFixed(3)})`:`rgb(${r},${g},${b})`;
}
function gradient(ctx,grad){
 const stops=kids(path(grad,'a:gsLst'),'a','gs').map(s=>`${color(ctx,s)||'#fff'} ${num(s.getAttribute('pos'))/1000}%`);
 const ang=num(path(grad,'a:lin')?.getAttribute('ang'))/60000;
 return stops.length?`linear-gradient(${ang+90}deg,${stops.join(',')})`:'#fff';
}
function fill(ctx,spPr){
 if(!spPr)return null;
 if(kid(spPr,'a','noFill'))return 'transparent';
 const s=kid(spPr,'a','solidFill');if(s)return color(ctx,s);
 const g=kid(spPr,'a','gradFill');if(g)return gradient(ctx,g);
 return null;
}
function line(ctx,spPr){
 const ln=kid(spPr,'a','ln');if(!ln||kid(ln,'a','noFill'))return null;
 const c=color(ctx,kid(ln,'a','solidFill'));if(!c)return null;
 return {color:c,width:Math.max(1,num(ln.getAttribute('w'),9525)*EMU_PX)};
}

function placeholderOf(el){const nv=[...el.children].find(c=>/^nv/.test(c.localName));return nv&&path(nv,'p:nvPr','p:ph')}
function findPlaceholder(doc,ph){
 if(!doc||!ph)return null;
 const type=ph.getAttribute('type')||'body',idx=ph.getAttribute('idx');
 const all=[...doc.getElementsByTagNameNS(NS.p,'sp')];
 const match=el=>{const p=placeholderOf(el);return p&&((idx!=null&&p.getAttribute('idx')===idx)||(p.getAttribute('type')||'body')===type)};
 return all.find(el=>{const p=placeholderOf(el);return p&&idx!=null&&p.getAttribute('idx')===idx})||all.find(match)||null;
}
function xfrmOf(el){return path(el,'p:spPr','a:xfrm')||path(el,'p:xfrm')||path(el,'p:grpSpPr','a:xfrm')}
function box(x){if(!x)return null;const off=kid(x,'a','off'),ext=kid(x,'a','ext');if(!off||!ext)return null;
 return {x:num(off.getAttribute('x')),y:num(off.getAttribute('y')),w:num(ext.getAttribute('cx')),h:num(ext.getAttribute('cy')),rot:num(x.getAttribute('rot'))/60000,flipH:x.getAttribute('flipH')==='1',flipV:x.getAttribute('flipV')==='1'}}

async function tree(ctx,root,scope,transform=null){
 if(!root)return '';
 const out=[];
 for(const el of root.children){
  const name=el.localName;
  // Layout and master placeholders only shape the slide's own text; they are not drawn themselves.
  if(scope.decor&&name==='sp'&&placeholderOf(el))continue;
  if(name==='sp'||name==='cxnSp')out.push(await shape(ctx,el,scope,transform));
  else if(name==='pic')out.push(await picture(ctx,el,scope,transform));
  else if(name==='grpSp'){
   const x=path(el,'p:grpSpPr','a:xfrm'),b=box(x);
   if(!b){out.push(await tree(ctx,el,scope,transform));continue}
   const ch=kid(x,'a','chOff'),ce=kid(x,'a','chExt');
   const cx=num(ch?.getAttribute('x')),cy=num(ch?.getAttribute('y')),cw=num(ce?.getAttribute('cx'),b.w)||b.w,chh=num(ce?.getAttribute('cy'),b.h)||b.h;
   const outer=place(b,transform);
   const t={sx:outer.w/cw,sy:outer.h/chh,ox:outer.x-cx*outer.w/cw,oy:outer.y-cy*outer.h/chh};
   out.push(await tree(ctx,el,scope,t));
  }else if(name==='graphicFrame')out.push(table(ctx,el,transform));
  else if(name==='AlternateContent'){const fb=kid(el,null,'Fallback')||kid(el,null,'Choice');if(fb)out.push(await tree(ctx,fb,scope,transform))}
 }
 return out.join('');
}
// EMU box → px box, through any group transforms.
function place(b,t){if(!t)return {x:b.x,y:b.y,w:b.w,h:b.h};return {x:t.ox+b.x*t.sx,y:t.oy+b.y*t.sy,w:b.w*t.sx,h:b.h*t.sy}}
function css(b,t,rotation){const p=place(b,t);let s=`left:${(p.x*EMU_PX).toFixed(1)}px;top:${(p.y*EMU_PX).toFixed(1)}px;width:${(p.w*EMU_PX).toFixed(1)}px;height:${(p.h*EMU_PX).toFixed(1)}px;`;
 const tf=[];if(rotation&&b.rot)tf.push(`rotate(${b.rot}deg)`);if(b.flipH)tf.push('scaleX(-1)');if(b.flipV)tf.push('scaleY(-1)');if(tf.length)s+=`transform:${tf.join(' ')};`;return s}

async function picture(ctx,el,scope,t){
 const b=box(xfrmOf(el));if(!b)return '';
 const blip=path(el,'p:blipFill','a:blip');const target=scope.rels.get(blip?.getAttributeNS(NS.r,'embed'))?.target;
 const u=await ctx.image(target);if(!u)return '';
 const src=path(el,'p:blipFill','a:srcRect');
 const crop=k=>num(src?.getAttribute(k))/100000;
 const l=crop('l'),r=crop('r'),tp=crop('t'),bt=crop('b');
 const iw=100/Math.max(.01,1-l-r),ih=100/Math.max(.01,1-tp-bt);
 return `<div class="office-pic" style="${css(b,t,true)}"><img src="${u}" alt="" draggable="false" style="width:${iw.toFixed(3)}%;height:${ih.toFixed(3)}%;left:${(-l*iw).toFixed(3)}%;top:${(-tp*ih).toFixed(3)}%"></div>`;
}

const GEOMETRY={ellipse:'50%',roundRect:'12%',flowChartAlternateProcess:'12%'};
async function shape(ctx,el,scope,t){
 const ph=placeholderOf(el);
 const fromLayout=ph&&!scope.decor?findPlaceholder(ctx.layout?.documentElement,ph):null;
 const fromMaster=ph&&!scope.decor?findPlaceholder(ctx.master?.documentElement,ph):null;
 const b=box(xfrmOf(el))||box(fromLayout&&xfrmOf(fromLayout))||box(fromMaster&&xfrmOf(fromMaster));
 if(!b)return '';
 const spPr=kid(el,'p','spPr');
 const geom=path(spPr,'a:prstGeom')?.getAttribute('prst')||'rect';
 let bg=fill(ctx,spPr);
 const style=kid(el,'p','style');
 if(bg==null&&style&&!ph){const ref=kid(style,'a','fillRef');if(ref&&num(ref.getAttribute('idx'))>0)bg=color(ctx,ref)}
 const ln=line(ctx,spPr)||(style&&!ph&&kid(spPr,'a','ln')?.firstElementChild?.localName!=='noFill'&&num(kid(style,'a','lnRef')?.getAttribute('idx'))>0?{color:color(ctx,kid(style,'a','lnRef')),width:1}:null);
 let s=css(b,t,true);
 if(el.localName==='cxnSp'||geom==='line'||geom.startsWith('straightConnector')){
  if(!ln)return '';
  const p=place(b,t),w=p.w*EMU_PX,h=p.h*EMU_PX,len=Math.hypot(w,h),ang=Math.atan2(b.flipV?-h:h,b.flipH?-w:w)*180/Math.PI;
  const x0=(p.x*EMU_PX)+(b.flipH?w:0),y0=(p.y*EMU_PX)+(b.flipV?h:0);
  return `<div class="office-line" style="left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${len.toFixed(1)}px;border-top:${ln.width.toFixed(1)}px solid ${ln.color};transform:rotate(${ang.toFixed(2)}deg)"></div>`;
 }
 if(bg&&bg!=='transparent')s+=`background:${bg};`;
 if(ln)s+=`box-shadow:inset 0 0 0 ${ln.width.toFixed(1)}px ${ln.color};`;
 if(GEOMETRY[geom])s+=`border-radius:${GEOMETRY[geom]};`;
 const body=kid(el,'p','txBody');
 const text=body?paragraphs(ctx,body,{ph,fromLayout,fromMaster,style}):'';
 if(!text&&(!bg||bg==='transparent')&&!ln)return '';
 const bodyPr=kid(body,'a','bodyPr')||kid(kid(fromLayout,'p','txBody'),'a','bodyPr');
 const anchor={t:'flex-start',ctr:'center',b:'flex-end'}[bodyPr?.getAttribute('anchor')||(ph&&/title/i.test(ph.getAttribute('type')||'')?'ctr':'t')]||'flex-start';
 const ins=k=>num(bodyPr?.getAttribute(k),k==='lIns'||k==='rIns'?91440:45720)*EMU_PX;
 const vert=bodyPr?.getAttribute('vert');
 // wrap="none" text boxes grow sideways in PowerPoint instead of wrapping.
 const nowrap=bodyPr?.getAttribute('wrap')==='none'?'white-space:nowrap;':'';
 return `<div class="office-sp" style="${s}justify-content:${anchor};padding:${ins('tIns').toFixed(1)}px ${ins('rIns').toFixed(1)}px ${ins('bIns').toFixed(1)}px ${ins('lIns').toFixed(1)}px;${nowrap}${vert==='vert'?'writing-mode:vertical-rl;':vert==='vert270'?'writing-mode:vertical-rl;transform:rotate(180deg);':''}">${text}</div>`;
}

// Text size comes from the run, then the paragraph's own list styles, then the layout/master placeholder, then the master's text styles.
function levelProps(list,lvl){return list&&kid(list,'a','lvl'+(lvl+1)+'pPr')}
function paragraphs(ctx,body,{ph,fromLayout,fromMaster,style}){
 const type=ph?.getAttribute('type')||(ph?'body':null);
 const masterStyles=path(ctx.master?.documentElement,'p:txStyles');
 const masterList=type==='title'||type==='ctrTitle'?kid(masterStyles,'p','titleStyle'):type?kid(masterStyles,'p','bodyStyle'):kid(masterStyles,'p','otherStyle');
 const lists=[kid(body,'a','lstStyle'),path(fromLayout,'p:txBody','a:lstStyle'),path(fromMaster,'p:txBody','a:lstStyle'),masterList].filter(Boolean);
 const autofit=path(body,'a:bodyPr','a:normAutofit');const scale=autofit?num(autofit.getAttribute('fontScale'),100000)/100000:1;
 const fontRef=style&&kid(style,'a','fontRef');const shapeColor=fontRef?color(ctx,fontRef):null;
 const out=[];
 for(const p of kids(body,'a','p')){
  const pPr=kid(p,'a','pPr'),lvl=num(pPr?.getAttribute('lvl'));
  const inherit=[pPr,...lists.map(l=>levelProps(l,lvl))].filter(Boolean);
  const pick=(fn)=>{for(const n of inherit){const v=fn(n);if(v!=null)return v}return null};
  const algn=pick(n=>n.getAttribute('algn'));
  const marL=pick(n=>n.getAttribute('marL'));const indent=pick(n=>n.getAttribute('indent'));
  const bullet=pick(n=>kid(n,'a','buNone')?'':kid(n,'a','buChar')?kid(n,'a','buChar').getAttribute('char'):kid(n,'a','buAutoNum')?'•':null);
  const def=kid(pPr,'a','defRPr');
  const runs=[];
  for(const r of p.children){
   if(r.localName==='br'){runs.push('<br>');continue}
   if(r.localName!=='r'&&r.localName!=='fld')continue;
   const t=kid(r,'a','t')?.textContent||'';if(!t)continue;
   const rPr=kid(r,'a','rPr');
   const get=a=>rPr?.getAttribute(a)??def?.getAttribute(a)??pick(n=>kid(n,'a','defRPr')?.getAttribute(a));
   const sz=num(get('sz'),type==='title'||type==='ctrTitle'?4400:1800)/100*scale;
   const c=color(ctx,kid(rPr,'a','solidFill'))||color(ctx,kid(def,'a','solidFill'))||shapeColor||pick(n=>color(ctx,kid(kid(n,'a','defRPr'),'a','solidFill')));
   const latin=kid(rPr,'a','latin')?.getAttribute('typeface')||'';
   const face=latin.startsWith('+mj')?ctx.th.fonts.major:latin.startsWith('+mn')||!latin?ctx.th.fonts.minor:latin;
   let st=`font-size:${(sz*4/3).toFixed(2)}px;`;
   if(get('b')==='1')st+='font-weight:700;';if(get('i')==='1')st+='font-style:italic;';
   const u=get('u');if(u&&u!=='none')st+='text-decoration:underline;';
   const base=num(get('baseline'));if(base)st+=`vertical-align:${base>0?'super':'sub'};font-size:${(sz*4/3*.7).toFixed(2)}px;`;
   if(c)st+=`color:${c};`;if(face)st+=`font-family:'${face.replace(/'/g,'')}',var(--office-font);`;
   runs.push(`<span style="${st}">${esc(t)}</span>`);
  }
  const firstSize=(()=>{const m=/font-size:([\d.]+)px/.exec(runs.find(r=>r.startsWith('<span'))||'');return m?Number(m[1]):num(def?.getAttribute('sz'),1800)/100*scale*4/3})();
  let ps=`text-align:${{ctr:'center',r:'right',just:'justify'}[algn]||'left'};font-size:${firstSize.toFixed(2)}px;`;
  if(marL!=null)ps+=`margin-left:${(num(marL)*EMU_PX).toFixed(1)}px;`;if(indent!=null)ps+=`text-indent:${(num(indent)*EMU_PX).toFixed(1)}px;`;
  const lnSpc=pick(n=>path(n,'a:lnSpc','a:spcPct')?.getAttribute('val'));if(lnSpc)ps+=`line-height:${(num(lnSpc)/100000).toFixed(2)};`;
  const before=pick(n=>path(n,'a:spcBef','a:spcPts')?.getAttribute('val'));if(before)ps+=`margin-top:${(num(before)/100*4/3*scale).toFixed(1)}px;`;
  const hasText=runs.some(r=>r.startsWith('<span'));
  const hang=indent!=null&&num(indent)<0?(-num(indent)*EMU_PX).toFixed(1)+'px':'1.1em';
  out.push(`<p style="${ps}">${hasText&&bullet?`<span class="office-bullet" style="width:${hang}">${esc(bullet)}</span>`:''}${runs.join('')||'&nbsp;'}</p>`);
 }
 return out.some(p=>!/>&nbsp;<\/p>$/.test(p))?out.join(''):'';
}

function table(ctx,el,t){
 const tbl=el.getElementsByTagNameNS(NS.a,'tbl')[0];const b=box(path(el,'p:xfrm'));
 if(!tbl||!b)return '';
 const cols=kids(path(tbl,'a:tblGrid'),'a','gridCol').map(c=>num(c.getAttribute('w'))*EMU_PX);
 const rows=kids(tbl,'a','tr').map(tr=>'<tr style="height:'+(num(tr.getAttribute('h'))*EMU_PX).toFixed(1)+'px">'+kids(tr,'a','tc').filter(tc=>tc.getAttribute('hMerge')!=='1'&&tc.getAttribute('vMerge')!=='1').map(tc=>{
  const span=tc.getAttribute('gridSpan'),rs=tc.getAttribute('rowSpan'),bg=fill(ctx,kid(tc,'a','tcPr'));
  const body=kid(tc,'a','txBody');
  return `<td${span?` colspan="${span}"`:''}${rs?` rowspan="${rs}"`:''}${bg&&bg!=='transparent'?` style="background:${bg}"`:''}>${body?paragraphs(ctx,body,{}):''}</td>`}).join('')+'</tr>').join('');
 return `<div class="office-table" style="${css(b,t,false)}"><table><colgroup>${cols.map(w=>`<col style="width:${w.toFixed(1)}px">`).join('')}</colgroup>${rows}</table></div>`;
}
