/* One primary rail; secondary tools retain their original renderers and data. */
(()=>{
 const sidebar=document.querySelector('#mainSidebar'),nav=sidebar?.querySelector('nav');if(!nav)return;const extras=sidebar.querySelector('#navExtras'),anatomy=extras?.querySelector('[data-view="anatomy"]');
 let microscopeCleanup;
 const railIcon=path=>'<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
 const homeIcon=railIcon('<path d="m3 10 9-7 9 7M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 21v-6a2 2 0 0 1 4 0v6"/>');
 const otherIcon=navGlyph('more');
 const canOpenMore=()=>!window.reviewStudentView&&(window.reviewAdminRole==='owner'||
  window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true&&window.reviewAdmin===true);
 window.reviewCanOpenStudyPlan=canOpenMore;
 const planRoute=v=>v==='planner'||v==='lectures';
 const mobileRoutes=['dashboard','learning','practice','calendar'];
 // The old Booklet tab now lives inside the practice hub (owner, 2026-12-09); the rail keeps the Practice name and icon.
 const desktopRoutes=[['learning','Learn','book'],['practice','Practice','practice'],['calendar','Schedule','calendar']];
 const nestedTools=new Set(['countdowns','studyhub','labs','ospe','library']);
 const profile=sidebar.querySelector('.brand');
 const routeButton=(root,id)=>root.querySelector('button[data-view="'+id+'"]');
 const toolFrom=b=>({id:b.dataset.view,label:b.textContent.trim(),icon:b.querySelector('svg')?.outerHTML||navGlyph('extras')});
 const microscope={id:'microscope',label:'Microscope Lab',icon:railIcon('<path d="m9 3 4 2-3 7-4-2 3-7Zm1 9a5 5 0 1 1 0 8H5m2-4h8M4 22h16"/>')};
 const labRoutes=new Set(['anatomy','microscope']);
 const labs=document.createElement('button');
 const labIcon=railIcon('<path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8m-6 3h.01m4 1h.01"/>');
 labs.type='button';labs.id='labSelectorNav';
 labs.setAttribute('aria-label','Labs');labs.dataset.view='lab-selector';labs.title='Labs';
 labs.innerHTML=labIcon+'<span>Labs</span>';
 const tools=[...(extras?.querySelectorAll('button[data-view]')||[])].map(toolFrom);
 tools.push(microscope);
 tools.sort((a,b)=>Number(b.id==='activity')-Number(a.id==='activity'));
 const ids=new Set([...tools.map(t=>t.id).filter(id=>!['methods','weakness','lectures'].includes(id)&&!nestedTools.has(id)),'lab-selector']);
 const other=document.createElement('button');other.type='button';other.id='otherToolsNav';
 other.innerHTML=otherIcon+'<span>More</span>';other.setAttribute('aria-haspopup','dialog');
 other.hidden=true;other.setAttribute('aria-label','More');other.title='More';
 const library=routeButton(nav,'library');
 library.id='sidebarLibrary';library.type='button';library.innerHTML=navGlyph('library')+'<span>Library</span>';
 library.setAttribute('aria-label','Library');library.title='Library';
 // Creator Studio exists only for owners and creators (owner, 2026-12-22).
 const creator=document.createElement('button');creator.type='button';creator.id='sidebarCreator';creator.dataset.view='creator';creator.hidden=true;
 creator.innerHTML=railIcon('<path d="M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM16 10.5l6-3v9l-6-3M9 9.5v5M6.5 12h5"/>')+'<span>Creator</span>';
 creator.title='Creator Studio';
 const canCreate=()=>['owner','creator'].includes(window.reviewAdminRole);
 const secondary=[...nav.querySelectorAll(':scope > button[data-view]')].filter(b=>!mobileRoutes.includes(b.dataset.view)&&!nestedTools.has(b.dataset.view)).map(toolFrom);
 const desktop=desktopRoutes.map(([id,label,icon])=>{
  const button=routeButton(nav,id)||document.createElement('button');
  button.type='button';button.dataset.view=id;
  button.innerHTML=navGlyph(icon)+'<span>'+label+'</span>';
  button.setAttribute('aria-label',label);button.title=label;
  return button;
 });
 const homeLink=document.createElement('button');
 homeLink.type='button';homeLink.dataset.view='dashboard';homeLink.title='Home';
 homeLink.innerHTML=homeIcon+'<span>Home</span>';desktop.unshift(homeLink);
 nav.classList.add('simple-desktop-nav');nav.replaceChildren(...desktop,labs,library,creator,other);
 let selected=ids.has('activity')?'activity':tools[0]?.id;
 try{const saved=localStorage.getItem('studio-other-tab');if(ids.has(saved))selected=saved}catch{}
 function selectOther(v){selected=v;try{localStorage.setItem('studio-other-tab',v)}catch{}}
 const previousGo=go;go=function(v){
  if(planRoute(v)&&!canOpenMore())return previousGo('dashboard');
  if(v==='lectures'){openTrackerTab();v='planner'}
  if(v==='studyhub')v='activity';
  if(v==='creator'&&!canCreate())return previousGo('dashboard');
  if(v==='other'){if(!canOpenMore()||!selected)return;v=selected}
  const result=previousGo(v);
  if(view===v&&ids.has(v)&&v!=='lab-selector'&&canOpenMore()&&!labRoutes.has(v)){
   selectOther(v);history.replaceState(null,'','#other/'+v);
  }
  return result;
 };
 window.mountOtherTools=function(){
  const staff=canOpenMore();
  const visible=(staff||labRoutes.has(view))&&ids.has(view)&&view!=='activity'&&view!=='lab-selector';
  const content=document.querySelector('#content');if(!content)return;
  let tabs=content.querySelector('#otherToolsTabs');
  if(!visible&&tabs){tabs.remove();tabs=null}
  if(visible&&!tabs){
   tabs=document.createElement('nav');tabs.id='otherToolsTabs';tabs.setAttribute('aria-label','Study tools');
   content.prepend(tabs);
  }
  if(tabs){
   const inLab=labRoutes.has(view),attribute=inLab?'data-view="lab-selector"':'data-open-more';
   if(!tabs.querySelector('['+attribute+']'))tabs.innerHTML='<button type="button" '+attribute+'>← '+(inLab?'Labs':'More tools')+'</button>';
  }
  if(profile){if(view==='dashboard')profile.setAttribute('aria-current','page');else profile.removeAttribute('aria-current');}
  const mobileNav=document.querySelector('.ui-mobile-nav');
  const primaryView=['labs','ospe'].includes(view)?'learning':view==='booklet'?'practice':view;
  function markCurrent(rail,selected){
   if(!rail)return;
   for(const button of rail.querySelectorAll(':scope > button')){
    const active=button===selected;
    button.classList.toggle('active',active);
    if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
   }
  }
  const desktopCurrent=(view==='lab-selector'||labRoutes.has(view))?labs:routeButton(nav,primaryView==='countdowns'?'calendar':primaryView)||(staff&&!mobileRoutes.includes(primaryView)?other:null);
  // The dock has no Learn or Upcoming dates tab: those pages belong to Home and Schedule.
  const mobileTarget=labRoutes.has(view)?'lab-selector':({learning:'dashboard',countdowns:'calendar'})[primaryView]||primaryView;
  const mobileCurrent=(mobileNav||document).querySelector('button[data-view="'+mobileTarget+'"]:not([hidden])');
  markCurrent(nav,desktopCurrent);
  markCurrent(mobileNav,mobileCurrent||(staff&&!mobileRoutes.includes(primaryView)?document.getElementById('mobileMoreTools'):null));
 };
 let previousScreen;
 const before=render;render=function(...args){let result;
  if(view!==previousScreen){
   previousScreen=view;
   if(['dashboard','grades','activity','planner','countdowns','calendar','lab-selector','creator'].includes(view)){
    for(const panel of Object.values(window.reviewDocPanel?.panels||{})){
     if(panel.state==='open'&&panel.current?.kind==='slides')panel.minimise();
    }
   }
  }
  if(planRoute(view)&&!canOpenMore()||view==='creator'&&!canCreate()){view='dashboard';history.replaceState(null,'','#dashboard')}
  const active=document.querySelector('#microscopeWorkspace');
  if(view==='microscope'){
   const course=window.reviewLabCourse?.('microscope')||'';
   if(!active||active.dataset.course!==course){
    try{microscopeCleanup?.()}catch(error){console.warn('Microscope Lab cleanup failed',error)}microscopeCleanup=null;
    const host=document.createElement('section');host.id='microscopeWorkspace';host.dataset.course=course;host.textContent='Opening Microscope Lab…';
    document.getElementById('content').replaceChildren(host);
    import('./microscope-lab.mjs?v=19').then(module=>{if(host.isConnected&&view==='microscope')microscopeCleanup=module.mount(host)}).catch(()=>{if(host.isConnected)host.textContent='Microscope Lab could not load. Reopen the tool to retry.'});
   }
  }else{
   // A slide viewer that fails to close must not keep the next screen (Home, from the profile) from opening.
   const cleanup=microscopeCleanup;microscopeCleanup=null;try{cleanup?.()}catch(error){console.warn('Microscope Lab cleanup failed',error)}
   if(view==='creator'){
    if(!document.querySelector('#creatorStudio')){
     const host=document.createElement('section');host.id='creatorStudio';host.textContent='Opening Creator Studio…';
     document.getElementById('content').replaceChildren(host);
     if(!document.querySelector('link[href="/creator-studio.css"]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/creator-studio.css';document.head.append(link)}
     import('./creator-studio.mjs').then(module=>{if(host.isConnected)module.mount(host)}).catch(()=>{if(host.isConnected)host.textContent='Creator Studio could not load. Reopen it to retry.'});
    }
   }else if(view==='lab-selector'){
    const content=document.getElementById('content');
    if(!content.querySelector('#labSelector')){
     content.innerHTML=labSelectorPage();
     queueMicrotask(()=>content.querySelector('#labSelectorTitle')?.focus({preventScroll:true}));
    }
   }else result=before.apply(this,args);
  }
  window.mountOtherTools();return result};
 function openTrackerTab(){planTab='tracker';if(filters.status==='weak')filters.status='all'}
 function restore(){
  const hash=location.hash.slice(1);
  const otherRoute=hash.startsWith('other/')?hash.slice(6):hash==='other'?selected:null;
  const legacy=otherRoute||hash;
  if(planRoute(legacy)&&!canOpenMore()){view='dashboard';history.replaceState(null,'','#dashboard');render();return}
  if(otherRoute==='library')return go('library');
  if(hash==='creator'&&canCreate()){if(view!=='creator'){view='creator';render()}return}
  if(otherRoute&&!canOpenMore()&&!labRoutes.has(otherRoute)&&otherRoute!=='lab-selector')return;
  if(legacy==='lectures'){openTrackerTab();selectOther('planner');view='planner';history.replaceState(null,'','#other/planner');render();return}
  const id=legacy==='studyhub'?'activity':['microscope','lab-selector'].includes(legacy)?legacy:otherRoute;
  if(!ids.has(id))return;
  if(id!=='lab-selector'&&!labRoutes.has(id))selectOther(id);
  if(view!==id){view=id;render()}
 }
 for(const e of ['popstate','hashchange'])window.addEventListener(e,restore);restore();
 function labSelectorPage(){
  const cards=[
   {id:'anatomy',label:'3D Lab',description:'Rotate and explore anatomy models',icon:anatomy?.querySelector('svg')?.outerHTML||navGlyph('bone'),image:'/lab-previews/anatomy-head.webp'},
   {...microscope,description:'Zoom in on histology slides',image:'/lab-previews/microscope-lenses.webp'},
  ];
  return '<section id="labSelector" aria-labelledby="labSelectorTitle"><h1 id="labSelectorTitle" tabindex="-1">Labs</h1>'
   +'<div class="lab-selector-grid">'+cards.map(card=>'<button type="button" class="lab-choice lab-choice-'+card.id+'" data-view="'+card.id+'">'
     +'<span class="lab-choice-preview"><img alt="" src="'+card.image+'" decoding="async"></span>'
     +'<span class="lab-choice-copy">'+card.icon+'<strong>'+card.label+'</strong><small>'+card.description+'</small></span></button>').join('')+'</div></section>';
 }
 const mobile=document.querySelector('.ui-mobile-nav');
 if(!mobile)return;
 const shortcuts=mobileRoutes.map(id=>mobile.querySelector('[data-view="'+id+'"]')).filter(Boolean);
 const home=shortcuts[0];
 if(home?.dataset.view==='dashboard'){home.querySelector('svg')?.remove();home.insertAdjacentHTML('afterbegin',homeIcon);}
 const sync=mobile.querySelector('#mobileSyncSettings');
 const more=document.createElement('button');
 more.type='button';more.id='mobileMoreTools';more.setAttribute('aria-haspopup','dialog');
 more.innerHTML=otherIcon+'<span>More</span>';more.hidden=true;
 mobile.classList.add('simple-mobile-nav');const mobileLabs=labs.cloneNode(true);mobileLabs.id='mobileLabSelectorNav';
 const mobileLibrary=library.cloneNode(true);mobileLibrary.id='mobileLibrary';
 const mobileCreator=creator.cloneNode(true);mobileCreator.id='mobileCreator';
 mobile.replaceChildren(...shortcuts,mobileLabs,mobileLibrary,more);mobileLibrary.after(mobileCreator);
 if(sync){
  sync.classList.add('sidebar-touch-settings');sync.removeAttribute('data-mobile-extra');
  sync.setAttribute('aria-label','Settings');sync.title='Settings';sync.hidden=false;
  document.getElementById('hubTopControls')?.before(sync);
 }
 const menu=document.createElement('dialog');
 menu.id='mobileToolsMenu';menu.setAttribute('aria-labelledby','mobileToolsTitle');
 menu.innerHTML='<div class="section-head"><h2 id="mobileToolsTitle">More tools</h2><button type="button" aria-label="Close more tools">✕</button></div><div class="mobile-tools-grid"></div>';
 document.body.append(menu);
 const grid=menu.querySelector('.mobile-tools-grid');
 menu.querySelector('[aria-label="Close more tools"]').onclick=()=>menu.close();
 function populate(){
  const groups=[
   ['Study',[
    {id:'anki',label:'Anki',icon:navGlyph('cards')},
   ]],
   ['Plan',[{id:'planner',label:'My Study Plan',icon:navGlyph('planner')}]],
   // The sidebar has its own Creator button; an owner's phone dock has no room for one (jude, 2026-12-23).
   ...(canCreate()&&more.offsetParent?[['Create',[{id:'creator',label:'Creator Studio',icon:creator.querySelector('svg').outerHTML}]]]:[]),
   ['Statistics',[{id:'activity',label:'Statistics',icon:navGlyph('activity')},{id:'grades',label:'Grade Calculator',icon:navGlyph('calculator')}]],
  ];
  // OSPE and Labs live in Learn; the booklet itself lives in the Booklet hub.
  const included=new Set([...nestedTools,...labRoutes,...groups.flatMap(([,entries])=>entries.map(tool=>tool.id))]);
  groups[0][1].push(...[...secondary,...tools].filter(tool=>!['sources','ospe','labs','lab-selector','countdowns','methods','booklet','lectures'].includes(tool.id)&&!included.has(tool.id)&&included.add(tool.id)));
  grid.className='more-tool-groups';
  grid.innerHTML=groups.map(([group,links])=>'<section><h3>'+group+'</h3><div class="mobile-tools-grid">'+links.map(tool=>'<button type="button" data-view="'+tool.id+'">'+tool.icon+'<span>'+esc(tool.label)+'</span></button>').join('')+'</div></section>').join('');
 }
 function openMore(){
  if(!canOpenMore()||document.getElementById('xpExam'))return;
  populate();if(!menu.open)menu.showModal();
 }
 other.onclick=more.onclick=openMore;
 document.addEventListener('click',e=>{if(e.target.closest('[data-open-more]'))openMore();});
 grid.addEventListener('click',e=>{if(e.target.closest('button'))menu.close();},true);
 function updateMore(){
  other.hidden=more.hidden=!canOpenMore();
  // An owner's phone dock already has More, which lists Creator Studio.
  creator.hidden=!canCreate();mobileCreator.hidden=!canCreate()||canOpenMore();
  if(!canCreate()&&view==='creator')go('dashboard');
  if(other.hidden&&menu.open)menu.close();
  window.mountOtherTools();
 }
 // The posts, and the number waiting: posts to review for an owner, unread replies for a creator.
 window.reviewCreatorPosts=async()=>{
  const response=await fetch('/api/control-center/student/bite-videos/posts',{cache:'no-store',credentials:'same-origin'}),value=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(value.error||'Posts could not load. Try again.');
  for(const button of [creator,mobileCreator]){
   button.querySelector('.creator-count')?.remove();
   if(value.waiting)button.insertAdjacentHTML('beforeend','<b class="creator-count">'+Number(value.waiting)+'<span class="sr-only"> waiting</span></b>');
  }
  return value;
 };
 let creatorChecked=0;
 window.addEventListener('review-admin-role',()=>{
  if(!canCreate()||Date.now()-creatorChecked<60000)return;
  creatorChecked=Date.now();window.reviewCreatorPosts().catch(()=>{});
 });
 window.addEventListener('review-admin-role',()=>{updateMore();if(canCreate()&&location.hash==='#creator')restore();if(canOpenMore())restore();if(planRoute(view)||view==='calendar'||view==='dashboard')render()});
 updateMore();
 // Tabs, history and screen readers name a page by its heading. Focus moves there only when the redraw dropped it.
 const content=document.getElementById('content');let named='';
 function namePage(){
  const heading=content.querySelector('h1'),name=heading?.textContent.trim();if(!name||name===named)return;
  document.title=name==='Home'?'Alfaisal.Review':name+' · Alfaisal.Review';
  if(named&&document.activeElement===document.body){heading.tabIndex=-1;heading.focus({preventScroll:true})}
  named=name;
 }
 new MutationObserver(namePage).observe(content,{childList:true});namePage();
})();
