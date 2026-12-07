import {escapeHTML as escape} from './html-escape.mjs';
import {polishExam} from './ui-hotfix.mjs?v=2';
/* global render, view, DATA, ankiDecks, lessonId, lessonById, chooseLesson, go, etQuestionMarkup, conceptQuestionMarkup, toast */
import {matchDecks} from './phase3-crosslinks.mjs';
import {createLectureChangeDetector} from './phase3-lecture-change.mjs';
import {installOffline} from './phase3-offline.mjs';
import {mountRenalHistologyPractice} from './renal-histology-practice.mjs';
import {createNavigationMetrics} from './phase3-navigation-metrics.mjs';
import {createLongTaskMetrics} from './phase3-longtask-metrics.mjs';
import {createApiTimingMetrics} from './phase3-api-metrics.mjs';
let deckIdentity,links=new Map();
const lectureCatalogChanged=createLectureChangeDetector();
function matches(){const decks=typeof ankiDecks==='undefined'?null:ankiDecks,items=Array.isArray(DATA?.items)?DATA.items:[],changed=lectureCatalogChanged(items);if(deckIdentity!==decks||changed){deckIdentity=decks;links=matchDecks(items,decks)}return links}
function visibleLecture(id){return typeof id==='string'&&!!lessonById(id)&&window.reviewStudyItemVisible?.({id,lectureIds:[id]})!==false}
function actions(ids){const valid=[...new Set(Array.isArray(ids)?ids:[])].filter(visibleLecture);if(!valid.length)return '';return '<div class="phase3-context-links">'+valid.slice(0,2).map(id=>{const deck=matches().get(id)?.[0];return '<button type="button" data-p3-lecture="'+escape(id)+'">Open '+escape(id)+' lecture</button>'+(deck?'<button type="button" data-p3-cards="'+escape(id)+'">Practice '+deck.count+' Anki cards</button>':'')}).join('')+'</div>'}
const sourceActions=ids=>{
 const links=actions(ids);
 return links?'<details class="concept-sources"><summary>Sources &amp; slide links</summary>'+links+'</details>':'';
};
const questionBefore=etQuestionMarkup;etQuestionMarkup=function(q,i,answers,finished,...rest){const html=questionBefore(q,i,answers,finished,...rest);return finished?html.replace('</article>',sourceActions(q.lectureIds)+'</article>'):html};
// Learn checks no longer append source links or lecture shortcuts (owner request 2026-11-28).
function crown(){const name=document.querySelector('.profile-name');if(!name)return;const old=name.querySelector('.admin-crown');const role=window.reviewAdminRole==='admin'?'admin':window.reviewAdmin===true?'owner':null;if(!role){old?.remove();name.querySelector('.admin-name')?.classList.remove('admin-name');return}if(old?.dataset.staffRole===role)return;old?.remove();const node=document.createElement('span');node.className='admin-crown';node.dataset.staffRole=role;node.role='img';const label=role==='admin'?'Admin':window.reviewAdminRole==='owner'?'Owner':'Administrator';node.setAttribute('aria-label',label);node.title=label;node.innerHTML=role==='admin'?'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1z"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 6l5 4 4-7 4 7 5-4-2 13H5z M5 22h14" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>';const text=name.firstChild;if(text?.nodeType===3){const first=document.createElement('span');first.className='admin-name';first.append(node,document.createTextNode(text.textContent));name.replaceChild(first,text)}else{const first=name.querySelector('span:not(.student-number)')||name;first.classList.add('admin-name');first.prepend(node)}}

function enhance(){polishExam();crown();if(view==='learning'&&['REN-A5','REN-HISTO'].includes(lessonId)&&learnTab==='lesson'&&!document.querySelector('#xpExam'))mountRenalHistologyPractice(document.querySelector('.learning-main'));for(const nav of [document.querySelector('#mainSidebar nav'),document.querySelector('.ui-mobile-nav')]){if(!nav||nav.querySelector(':scope > [data-view=booklet]'))continue;const countdown=nav.querySelector(':scope > [data-view=countdowns]');if(!countdown)continue;const button=document.createElement('button');button.type='button';button.dataset.view='booklet';button.innerHTML='<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 3h11l3 3v15H5z M15 3v4h4 M8 11h8 M8 15h8"/></svg><span>Booklet</span>';countdown.after(button)}for(const nav of [document.querySelector('#mainSidebar nav'),document.querySelector('.ui-mobile-nav')]){if(!nav||nav.matches('.simple-desktop-nav,.simple-mobile-nav'))continue;const order=[...(nav.matches('.ui-mobile-nav')?['dashboard']:[]),'learning','calendar','practice','countdowns','booklet','anatomy','anki','other'];const buttons=order.map(id=>nav.querySelector(':scope > [data-view="'+id+'"]')).filter(Boolean);const children=[...nav.children],ids=children.slice(0,buttons.length);if(ids.some((x,i)=>x!==buttons[i])){for(const b of buttons)nav.append(b);for(const b of children.filter(x=>!buttons.includes(x)))nav.append(b)}}document.getElementById('mainSidebar')?.classList.add('phase3-sidebar');document.querySelectorAll('dialog:not(#xpCalculator):not(.phase3-modal),.et-practice-tabs:not(.phase3-tabs),.learning-area-tabs:not(.phase3-tabs),#otherToolsTabs:not(.phase3-tabs)').forEach(el=>el.classList.add(el.tagName==='DIALOG'?'phase3-modal':'phase3-tabs'));if(!document.querySelector('#xpExam'))document.querySelectorAll('.answer-feedback.correct:not(.phase3-completion),.topic-completed:not(.phase3-completion)').forEach(el=>el.classList.add('phase3-completion'));}
const navigationMetrics=createNavigationMetrics(),longTaskMetrics=createLongTaskMetrics(),apiTimingMetrics=createApiTimingMetrics({origin:location.origin});let lastMeasuredView=null;
window.reviewApiPerformance=()=>apiTimingMetrics.summary();
if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('resource')){
 try{
  const observer=new PerformanceObserver(list=>{for(const entry of list.getEntries())apiTimingMetrics.record(entry)});
  observer.observe({type:'resource',buffered:true});
  window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }catch{}
}
window.reviewNavigationPerformance=()=>navigationMetrics.summary();
window.reviewLongTaskPerformance=()=>longTaskMetrics.summary();
if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){try{const observer=new PerformanceObserver(list=>{for(const entry of list.getEntries())longTaskMetrics.record(entry)});observer.observe({entryTypes:['longtask']});window.addEventListener('pagehide',()=>observer.disconnect(),{once:true})}catch{}}
const previous=render;render=function(...args){const requested=view,started=performance.now();try{if(view==='weakness'&&!((window.reviewAdmin===true||window.reviewAdminRole==='admin')&&storeOptions()?.adminWeakAreas===true)){view='practice';history.replaceState(null,'','#practice')}if(requested!==lastMeasuredView)longTaskMetrics.enter(view,started);const value=previous.apply(this,args);enhance();return value}finally{if(requested!==lastMeasuredView){navigationMetrics.record(view,performance.now()-started);lastMeasuredView=view}}};
window.addEventListener('review-admin-role',enhance);
const label=document.querySelector('.profile-name');if(label)new MutationObserver(crown).observe(label,{childList:true});
document.addEventListener('click',async event=>{const button=event.target.closest('[data-p3-lecture],[data-p3-cards]');if(!button)return;if(button.dataset.p3Lecture){if(visibleLecture(button.dataset.p3Lecture))chooseLesson(button.dataset.p3Lecture);return}if(!visibleLecture(button.dataset.p3Cards))return;const deck=matches().get(button.dataset.p3Cards)?.[0];if(!deck)return;try{if(typeof window.Phase3Anki?.openCards!=='function'){toast('Open Anki and let your decks finish loading first.');return}go('anki');const n=await window.Phase3Anki.openCards(deck.deckId,deck.cardIds);if(!n)toast('No available cards for this lecture.')}catch(error){toast(error.message)}});
enhance();window.Phase3Ready=true;installOffline().catch(()=>{});
