'use strict';
// Settings menu: sorts the panels other scripts add to #siteAdmin into a few sections with a
// side list (a section picker on phones), so only one section shows at a time. Panels are moved,
// never rebuilt, so their controls, listeners and saved preferences stay exactly as they were.
(()=>{
 const dialog=document.getElementById('siteAdmin'),frame=dialog?.querySelector('.admin-frame');
 if(!frame||frame.querySelector('.sm-body'))return;
 const STORE='review-settings-pane';
 const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
 const PANES=[
  {id:'appearance',label:'Appearance',hint:'Theme, accent and Home',icon:'M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.9 1.2-1.8-.5-1.1.2-2.2 1.4-2.2H17a4 4 0 0 0 4-4c0-5-4-10-9-10z M7.5 11.5h.01 M10 7.5h.01 M15 7.5h.01'},
  {id:'reading',label:'Reading',hint:'Text size, spacing and motion',icon:'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z M20 5h-5a2 2 0 0 0-2 2 M13 20a2 2 0 0 1 2-2h5V5'},
  {id:'study',label:'Profile & schedule',hint:'Group, lab and English classes',icon:'M4 6h16v14H4z M8 3v5 M16 3v5 M4 11h16'},
  {id:'sync',label:'Sync & storage',hint:'Cloud backup and downloads',icon:'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z M12 12v6 M9.5 15.5 12 18l2.5-2.5'},
  {id:'account',label:'Account & help',hint:'Sign out and report a problem',icon:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0'},
  {id:'advanced',label:'Advanced',hint:'Repair tools',icon:'M4 7h10 M18 7h2 M4 17h4 M12 17h8 M16 5v4 M10 15v4'},
  {id:'admin',label:'Admin',hint:'Control Center',icon:'M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10z M9 12l2 2 4-4'},
 ];
 const ids=new Set(PANES.map(p=>p.id));
 const canSeeAdmin=()=>window.reviewAdminRole==='owner'||window.reviewAdminRole==='admin'||
  window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true&&window.reviewAdmin===true;
 const isAdminPanel=el=>el.matches('.admin-tools,[data-study-readiness]');
 // Where each panel belongs. Anything not listed lands in Advanced.
 const paneOf=el=>{
  if(isAdminPanel(el))return canSeeAdmin()?'admin':'advanced';
  if(el.matches('.hub-appearance,.sm-theme')||el.querySelector('#dashboardContinueStudying'))return 'appearance';
  if(el.matches('.reading-settings'))return 'reading';
  if(el.matches('#studentGroupSettings,.sm-planning'))return 'study';
  if(el.matches('.settings-sync,#offlineCourseManager'))return 'sync';
  if(el.matches('#managedAccountPrivacy,[data-rs-technical],[data-rs-report-history]'))return 'account';
  if(/cloud storage/i.test(el.querySelector('h2,h3')?.textContent||''))return 'sync';
  return 'advanced';
 };
 // Panels are ordered inside a pane by this list, then by arrival.
 const ORDER=['.sm-theme','.hub-appearance','#dashboardContinueStudying','#studentGroupSettings','.sm-planning','.settings-sync','#offlineCourseManager','#managedAccountPrivacy','[data-rs-technical]'];
 const rank=el=>{const i=ORDER.findIndex(s=>el.matches(s)||el.querySelector(s));return i<0?ORDER.length:i};

 const head=frame.querySelector(':scope>.section-head');
 const title=head?.querySelector('h2');if(title)title.textContent='Settings';
 dialog.setAttribute('aria-label','Settings');
 const close=document.getElementById('closeSiteAdmin');if(close)close.setAttribute('aria-label','Close settings');

 const body=document.createElement('div');body.className='sm-body';
 const nav=document.createElement('div');nav.className='sm-nav';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Settings sections');nav.setAttribute('aria-orientation','vertical');
 const panes=document.createElement('div');panes.className='sm-panes';
 const tabs={},bodies={};
 for(const p of PANES){
  const tab=document.createElement('button');tab.type='button';tab.className='sm-tab';tab.id='smTab-'+p.id;tab.dataset.pane=p.id;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls','smPane-'+p.id);
  tab.innerHTML=icon(p.icon)+'<span class="sm-tab-text"><span class="sm-tab-label">'+p.label+'</span><small>'+p.hint+'</small></span>';
  nav.append(tab);tabs[p.id]=tab;
  const pane=document.createElement('div');pane.className='sm-pane';pane.id='smPane-'+p.id;pane.dataset.pane=p.id;
  pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',tab.id);pane.tabIndex=-1;
  pane.innerHTML='<h3 class="sm-pane-title">'+p.label+'</h3>';
  panes.append(pane);bodies[p.id]=pane;
 }
 const picker=document.createElement('select');
 picker.className='sm-picker';picker.setAttribute('aria-label','Settings section');
 picker.addEventListener('change',()=>show(picker.value,false));
 body.append(nav,picker,panes);
 if(head)head.after(body);else frame.prepend(body);

 // Theme: a two-way switch for the existing header toggle, so the saved theme logic is reused.
 const theme=document.createElement('div');theme.className='sm-group sm-theme';
 theme.innerHTML='<h3>Theme</h3><div class="sm-segment" role="radiogroup" aria-label="Theme"><button type="button" role="radio" data-theme-pick="light">Light</button><button type="button" role="radio" data-theme-pick="amoled">Dark</button></div>';
 const paintTheme=()=>{const now=document.documentElement.dataset.theme==='light'?'light':'amoled';for(const b of theme.querySelectorAll('[data-theme-pick]')){const on=b.dataset.themePick===now;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}};
 theme.addEventListener('click',e=>{const b=e.target.closest('[data-theme-pick]');if(!b)return;const now=document.documentElement.dataset.theme==='light'?'light':'amoled';if(b.dataset.themePick!==now)document.getElementById('themeToggle')?.click();paintTheme()});
 theme.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const next=theme.querySelector('[aria-checked=false]');next?.focus();next?.click()});
 new MutationObserver(paintTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 paintTheme();
 bodies.appearance.append(theme);

 // Sidebar: on by default; per device. sidebar-autofold.js reads the same key.
 const side=document.createElement('div');side.className='sm-group sm-sidebar';
 side.innerHTML='<h3>Sidebar</h3><label><span><strong>Automatically fold the sidebar</strong><small>Move to the left edge to preview it. Pin it to keep it open.</small></span><input type="checkbox" id="sidebarAutofold"></label>';
 const fold=side.querySelector('input');
 fold.checked=localStorage.getItem('review-sidebar-autofold')!=='off';
 fold.addEventListener('change',()=>{try{localStorage.setItem('review-sidebar-autofold',fold.checked?'on':'off')}catch{}dispatchEvent(new Event('sidebar-autofold-change'))});
 bodies.appearance.append(side);
 if(window.REVIEW_STUDIO_FRESH_ACCOUNTS){
  const info=document.createElement('div');info.className='sm-group sm-reporting';
  info.innerHTML='<h3>Study activity</h3><p>All accounts automatically share study counts and active time with the site owner. The owner can see attempted and solved totals for each synced booklet. Individual answers and notes are excluded. <a href="/auth/privacy" target="_blank" rel="noopener">Privacy details</a></p>';
  bodies.sync.append(info);
 }

 // The "study during breaks" switch is about planning, not looks: give it its own group.
 const planning=document.createElement('div');planning.className='sm-group sm-planning';planning.innerHTML='<h3>Study planning</h3>';

 const shell=new Set([head,body,close]);
 let sorting=false;
 function sort(){
  if(sorting)return;sorting=true;
  try{
   const brk=frame.querySelector('.hub-appearance .hub-break-control');
   if(brk){planning.append(brk);if(!planning.isConnected)bodies.study.append(planning)}
   for(const el of [...frame.children]){if(shell.has(el)||el===dialog)continue;bodies[paneOf(el)].append(el)}
   for(const el of [...bodies.admin.children,...bodies.advanced.children].filter(isAdminPanel)){
    const pane=bodies[paneOf(el)];
    if(el.parentElement!==pane)pane.append(el);
   }
   // Plain names: the section already says Appearance, and Home is what the sidebar calls the dashboard.
   const accentTitle=bodies.appearance.querySelector('.hub-appearance>h3');if(accentTitle&&accentTitle.textContent!=='Accent colour')accentTitle.textContent='Accent colour';
   const homeTitle=bodies.appearance.querySelector('#dashboardContinueStudying')?.closest('section')?.querySelector('h2');if(homeTitle&&homeTitle.textContent!=='Home')homeTitle.textContent='Home';
   for(const pane of Object.values(bodies)){
    const items=[...pane.children].filter(el=>!el.matches('.sm-pane-title'));
    const sorted=[...items].sort((a,b)=>rank(a)-rank(b));
    if(sorted.some((el,i)=>el!==items[i]))pane.append(...sorted);
   }
   for(const [id,pane] of Object.entries(bodies)){
    const empty=![...pane.children].some(el=>!el.matches('.sm-pane-title')&&!el.hidden);
    tabs[id].hidden=id==='admin'&&!canSeeAdmin()||empty&&id!=='appearance';
   }
   const available=PANES.filter(p=>!tabs[p.id].hidden);
   if(available.map(p=>p.id).join()!==Array.from(picker.options,o=>o.value).join()){
    picker.replaceChildren(...available.map(p=>new Option(p.label,p.id)));picker.value=current;
   }
   if(tabs[current]?.hidden)show('appearance',false);
  }finally{sorting=false}
 }

 let current='appearance';
 try{const saved=localStorage.getItem(STORE);if(ids.has(saved))current=saved}catch{}
 function show(id,focus){
  if(!ids.has(id)||tabs[id].hidden)id='appearance';
  current=id;picker.value=id;
  for(const p of PANES){const on=p.id===id;tabs[p.id].setAttribute('aria-selected',String(on));tabs[p.id].tabIndex=on?0:-1;bodies[p.id].hidden=!on}
  try{localStorage.setItem(STORE,id)}catch{}
  panes.scrollTop=0;
  if(focus)tabs[id].focus();
  tabs[id].scrollIntoView?.({block:'nearest',inline:'nearest'});
 }
 nav.addEventListener('click',e=>{const t=e.target.closest('.sm-tab');if(t)show(t.dataset.pane,false)});
 nav.addEventListener('keydown',e=>{
  const list=[...nav.querySelectorAll('.sm-tab:not([hidden])')],at=list.indexOf(document.activeElement);if(at<0)return;
  const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
  let next=null;if(step)next=list[(at+step+list.length)%list.length];else if(e.key==='Home')next=list[0];else if(e.key==='End')next=list.at(-1);
  if(next){e.preventDefault();show(next.dataset.pane,true)}
 });

 window.addEventListener('review-admin-role',sort);
 new MutationObserver(()=>queueMicrotask(sort)).observe(frame,{childList:true});
 // Panels appear and disappear as admin access or sync state changes.
 new MutationObserver(()=>{if(dialog.open)queueMicrotask(sort)}).observe(panes,{subtree:true,attributes:true,attributeFilter:['hidden']});
 const onOpen=()=>{if(!dialog.open)return;sort();paintTheme();show(current,false)};
 new MutationObserver(onOpen).observe(dialog,{attributes:true,attributeFilter:['open']});
 sort();show(current,false);

 // Lets other parts of the site open Settings on a given section, e.g. reviewOpenSettings('sync').
 window.reviewOpenSettings=id=>{
  if(ids.has(id))current=id;
  if(!dialog.open){const opener=document.getElementById('openSiteAdmin');if(opener)opener.click();else dialog.showModal()}
  sort();show(current,false);
 };
})();
