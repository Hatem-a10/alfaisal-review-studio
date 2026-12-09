import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const panel=readFileSync('public/admin-panel.js','utf8');
const css=readFileSync('public/redesign.css','utf8');

// Pull the student-view block out of announce() and run it with a fake page.
function harness({role,unlocked=false,managed=true,stored=null}){
 const start=panel.indexOf(' function announce(){'),end=panel.indexOf(' function expandAdmin(){');
 assert.ok(start>0&&end>start,'announce() block found');
 const events=[],store=new Map(stored?[['review-student-view',stored]]:[]);
 const classes=new Set();
 const search={id:'phase1SearchButton',before(node){node.nextElementSibling=search;search.parent=node}};
 const ctx={
  window:{dispatchEvent:e=>events.push(e)},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},
  MutationObserver:class{observe(){}disconnect(){}},
  localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
  document:{
   documentElement:{classList:{toggle:(c,on)=>on?classes.add(c):classes.delete(c)}},
   getElementById:id=>id==='phase1SearchButton'?search:null,
   querySelector:()=>null,
   createElement:()=>{const attrs={};const listeners={};return {attrs,listeners,setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k],addEventListener:(t,f)=>listeners[t]=f}},
  },
  storeOptions:()=>({}),
  changeLogToggle:{},weakToggle:{},megaToggle:{},
  managedRole:role,unlocked,managed,
 };
 vm.createContext(ctx);
 vm.runInContext('var render;'+panel.slice(start,end)+';this.announce=announce;this.crown=()=>crownButton;',ctx);
 ctx.announce();
 return {ctx,events,store,classes,search};
}

test('owner sees a gold (admin view) crown left of search by default',()=>{
 const {ctx,events,classes,search}=harness({role:'owner'});
 const crown=ctx.crown();
 assert.equal(crown.hidden,false);
 assert.equal(crown.id,'studentViewToggle');
 assert.equal(crown.attrs['aria-pressed'],'false');
 assert.equal(crown.nextElementSibling,search,'crown sits right before the search button');
 assert.equal(ctx.window.reviewAdminRole,'owner');
 assert.equal(classes.has('review-student-view'),false);
 assert.equal(events.at(-1).detail.role,'owner');
});

test('clicking the crown switches to student view, persists it, and back again',()=>{
 const {ctx,events,store,classes}=harness({role:'admin'});
 ctx.crown().listeners.click();
 assert.equal(store.get('review-student-view'),'1');
 assert.equal(ctx.window.reviewAdminRole,'student');
 assert.equal(ctx.window.reviewAdmin,false);
 assert.equal(ctx.window.reviewStaffRole,'admin','real role is kept for the crown');
 assert.equal(ctx.crown().hidden,false,'crown stays visible so they can switch back');
 assert.equal(ctx.crown().attrs['aria-pressed'],'true');
 assert.ok(classes.has('review-student-view'));
 assert.deepEqual({...events.at(-1).detail},{admin:false,role:'student',studentView:true});
 ctx.crown().listeners.click();
 assert.equal(store.has('review-student-view'),false);
 assert.equal(ctx.window.reviewAdminRole,'admin');
});

test('a saved student view applies on load; students and editors never get a crown',()=>{
 const owner=harness({role:'owner',unlocked:true,stored:'1'});
 assert.equal(owner.ctx.window.reviewAdmin,false);
 assert.equal(owner.ctx.window.reviewAdminRole,'student');
 for(const role of ['student','editor','moderator']){
  const {ctx}=harness({role,stored:'1'});
  assert.equal(ctx.crown(),null,role+' has no crown');
  assert.equal(ctx.window.reviewAdminRole,role,'a stray saved flag changes nothing for '+role);
 }
});

test('student view hides admin controls that are not driven by the role event',()=>{
 assert.match(css,/html\.review-student-view body:not\(\.xp-exam-active\) :is\(#siteAdmin \.admin-tools,\.qe-edit-chip/);
 assert.match(css,/#studentViewToggle\[aria-pressed=false\]\{color:#bd8420/);
});

test('hidden Practice tiles: hidden for students and in student view, marked for staff',async()=>{
 const practice=readFileSync('public/phase2-practice.mjs','utf8');
 assert.match(practice,/if\(practiceTileHidden\(id\)&&!staffView\(\)\)return false;/);
 assert.match(practice,/Hidden from students/);
 assert.match(practice,/addEventListener\('review-practice-tiles'/);
 const tiles=[...practice.matchAll(/^ \['(\w+)','[^']+','\w+'/gm)].map(m=>m[1]);
 const {practiceTileIds}=await import('../lib/admin-control.mjs');
 assert.deepEqual(tiles,practiceTileIds,'server tile ids match the Practice hub cards');
 assert.match(readFileSync('public/managed-auth-client.js','utf8'),/new Event\('review-practice-tiles'\)/);
 // The hub row is a centred flex wrap, so hiding a tile closes the gap and centres the last row.
 assert.match(css,/\.practice-start-actions\{[^}]*flex-wrap:wrap;justify-content:center/);
});
