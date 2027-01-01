// Study stats (owner, 2026-12-04: "humans consume data better as visual representation … graphs, tables, pie charts").
// Replaces the Study activity page with a dashboard drawn from data the site already records, nothing estimated:
//  - lecture records (state[id]): review passes (done), answered questions (learning.attempts, mcqs), timed sessions;
//  - Booklet page answers and the daily required-study snapshots (storeOptions());
//  - spaced review cards (storeOptions().spacedReview), with their due times.
// Charts are plain SVG with the site's own surfaces. Every chart has a hover/focus tooltip, and every value is also in
// the lecture table, so nothing is readable by colour or hover alone.
import {questionHistory} from './activity-metrics.mjs';
import {dayCompletion} from './phase2-daily.mjs';

const DAY=86400000;
const PERIODS=[['7','7 days'],['30','30 days'],['90','90 days'],['all','All time']];
const MEASURES=[['questions','Questions answered'],['completion','Required daily study'],['reviews','Review passes']];
let period='30',course=null,measure='questions',sort={key:'code',dir:1},picked=null,activePanel='overview';
const PANELS=[['overview','Overview'],['performance','Performance'],['calendar','Activity'],['lectures','Lectures']];

const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const riyadh=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'});
const dayOf=at=>{const t=typeof at==='number'?at:Date.parse(at);return Number.isFinite(t)?riyadh.format(new Date(t)):null};
const addDays=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
// Each calendar renders hundreds of days. Share the formatters across cells.
const shortDate=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const shortWeekday=new Intl.DateTimeFormat('en-GB',{weekday:'short',timeZone:'UTC'});
const short=d=>shortDate.format(new Date(d+'T12:00:00Z'));
const weekday=d=>shortWeekday.format(new Date(d+'T12:00:00Z'));
const pct=(a,b)=>b?Math.round(a/b*100):null;
const plural=(n,one,many=one+'s')=>n.toLocaleString('en-GB')+' '+(n===1?one:many);
// Steps up when the tallest bar would touch the top, so its number stays inside the chart.
const niceMax=v=>{if(v<4)return 4;const p=10**Math.floor(Math.log10(v)),n=v/p;return (n<2?2:n<2.5?2.5:n<5?5:10)*p};

// Opens on the course the student is studying; a course that is no longer offered falls back to it too.
let courseChosen=false;
function resolveCourse(){
 const list=courseList();
 if(!courseChosen||course&&!list.includes(course)){const c=window.reviewLearnCourse?.();course=list.includes(c)?c:null}
}
function scopeItems(){
 const all=(window.reviewHistoryItems?.()||window.reviewLearnItems?.()||DATA.items||[]).filter(x=>x&&x.id&&!x.placeholder);
 return course?all.filter(x=>x.course===course):all;
}
function courseList(){
 const history=window.reviewHistoryItems?.();
 if(history)return [...new Set(history.filter(item=>!window.reviewCourseConfig?.(item.course)?.archived||window.reviewArchiveScope?.()===item.course).map(item=>item.course))];
 return window.reviewLearnCourses?.()||[...new Set((DATA.items||[]).map(x=>x.course).filter(Boolean))]}
const subjectOf=x=>window.reviewSubjectOf?.(x)||String(x.group||'Lectures');

// Booklet answers and mock attempts of the selected course only (questions are matched by lecture ids, else their own id).
function scopedPractice(practice){
 if(!course||!practice)return practice;
 const mine=q=>(q?.lectureIds?.length?q.lectureIds:[q?.id]).some(id=>String(id||'').toUpperCase().startsWith(course+'-'));
 const cut=a=>{
  const keep=(a?.questions||[]).map((q,i)=>mine(q)?i:-1).filter(i=>i>=0);
  return {...a,questions:keep.map(i=>a.questions[i]),answers:keep.map(i=>a.answers?.[i]),xp:{...a.xp,answeredAt:keep.map(i=>a.xp?.answeredAt?.[i])}};
 };
 return {...practice,
  booklet:Object.fromEntries(Object.entries(practice.booklet||{}).filter(([id])=>String(id).toUpperCase().startsWith(course+'-'))),
  mocks:(practice.mocks||[]).filter(Boolean).map(m=>Array.isArray(m.attempts)?{...m,attempts:m.attempts.map(cut)}:{...m,snapshot:cut(m.snapshot)})};
}

// Older booklet results contain only the question ID. Resolve their lecture
// references on demand, once per course, without storing question content.
const bookletIndexes=new Map();
function bookletIndex(code){
 if(bookletIndexes.has(code))return bookletIndexes.get(code);
 const index=new Map();
 const add=questions=>{
  for(const q of questions||[])index.set(q.id,q.lectureIds?.length?q.lectureIds:[q.lectureId]);
 };
 const archive=['REN','MOL','CVP'].includes(code);
 const load=archive?window.reviewLoadMockBooklet:window.reviewStatsBooklet;
 if(!load)return index;
 bookletIndexes.set(code,index);
 Promise.resolve().then(()=>load(code)).then(data=>{
  add(archive?data?.questions:data);
  if(typeof view!=='undefined'&&view==='activity')render();
 }).catch(()=>bookletIndexes.delete(code));
 return index;
}
export function accuracyGroups(lectures,entries){
 const subjects=new Map(),byId=new Map(lectures.map(r=>[r.x.id,r.subject]));
 const add=(name,n,c)=>{
  const row=subjects.get(name)||{name,n:0,c:0};
  row.n+=n;row.c+=c;subjects.set(name,row);
 };
 for(const r of lectures)if(r.answered)add(r.subject,r.answered,r.correct);
 let unresolved=0;
 const courses=new Set(lectures.map(r=>r.x.course));
 for(const [id,a] of entries){
  const code=id.split('-')[0].toUpperCase();
  const refs=a.lectureIds?.length?a.lectureIds:courses.has(code)?bookletIndex(code).get(id):null;
  const names=new Set(refs?.map(key=>byId.get(key)).filter(Boolean));
  // A cross-subject question cannot be attributed to one subject reliably.
  if(names.size===1)add([...names][0],1,Number(a.correct));
  else unresolved++;
 }
 return {subjects,unresolved};
}

// ---- Gather ----
export function gather(){
 resolveCourse();
 const options=storeOptions(),date=today(),items=scopeItems(),ids=new Set(items.map(x=>x.id));
 const n=period==='all'?null:Number(period),start=n?addDays(date,-(n-1)):null,prevStart=n?addDays(date,-(2*n-1)):null;
 const inP=d=>d&&d<=date&&(!start||d>=start),inPrev=d=>prevStart&&d&&d>=prevStart&&d<start;
 // Day totals: questions per day exactly as the old activity page counted them (unique questions), reviews and minutes.
 const scoped=Object.fromEntries(Object.entries(state||{}).filter(([id])=>ids.has(id)));
 const days=HubDomain.activity(scoped),questions=questionHistory(scoped,scopedPractice(options.phase2Practice));
 for(const[d,q]of Object.entries(questions)){days[d]??={reviews:0,practice:0,minutes:0};days[d].practice=q}
 // Per lecture: answers (attempts, plus aggregate quiz results not already counted), passes, minutes, last studied.
 const lectures=items.map(x=>{
  const r=state?.[x.id]||{},attempts=(r.learning?.attempts||[]).filter(a=>a&&dayOf(a.at)),stamps=new Set(attempts.map(a=>a.at));
  let answered=0,correct=0,prevAnswered=0,prevCorrect=0,last=0,minutes=0;
  const count=(d,n,c)=>{if(inP(d)){answered+=n;correct+=c}else if(inPrev(d)){prevAnswered+=n;prevCorrect+=c}};
  for(const a of attempts){count(dayOf(a.at),1,a.ok?1:0);last=Math.max(last,Date.parse(a.at)||0)}
  for(const m of r.mcqs||[]){
   if(!m||stamps.has(m.createdAt))continue;const t=Number(m.total??1),c=Number(m.correct??0);
   if(!Number.isFinite(t)||t<1||t>10000||!Number.isFinite(c)||c<0||c>t)continue;
   count(dayOf(m.createdAt||m.date),t,c);last=Math.max(last,Date.parse(m.createdAt)||0);
  }
  for(const s of r.sessions||[]){const d=dayOf(s?.endedAt),m=Number(s?.seconds)/60;if(Number.isFinite(m)&&m>0&&inP(d))minutes+=m;last=Math.max(last,Date.parse(s?.endedAt)||0)}
  const passes=[0,1,2].filter(p=>r.done?.[p]).length;
  for(const at of Object.values(r.done||{}))last=Math.max(last,Date.parse(at)||0);
  return {x,subject:subjectOf(x),answered,correct,prevAnswered,prevCorrect,passes,minutes,last};
 });
 // Booklet page answers (not tied to a lecture), counted in the totals when no course filter applies or the ID matches.
 const entries=[];
 let bookAnswered=0,bookCorrect=0,prevBookAnswered=0,prevBookCorrect=0;
 for(const[id,a]of Object.entries(options.phase2Practice?.booklet||{})){
  if(!a||typeof a.correct!=='boolean'||course&&!String(id).toUpperCase().startsWith(course+'-'))continue;
  const d=dayOf(a.at);if(inP(d)){entries.push([id,a]);bookAnswered++;bookCorrect+=a.correct?1:0}else if(inPrev(d)){prevBookAnswered++;prevBookCorrect+=a.correct?1:0}
 }
 // Spaced review cards for these lectures, with their due times.
 const now=Date.now(),cards=window.reviewSpaced?.scheduled?.(items)||Object.fromEntries(Object.entries(options.spacedReview?.cards||{}).filter(([,c])=>ids.has(c?.l)));
 return {options,date,start,n,days,lectures,book:{entries,answered:bookAnswered,correct:bookCorrect,prevAnswered:prevBookAnswered,prevCorrect:prevBookCorrect},cards:Object.values(cards).filter(Boolean),now};
}

// ---- Tooltip ----
let tip;
function showTip(target,clientX,clientY){
 const text=target?.dataset?.tip;if(!text)return hideTip();
 tip??=Object.assign(document.createElement('div'),{className:'ss-tip',role:'tooltip'});
 if(!tip.isConnected)document.body.append(tip);
 const [value,...rest]=text.split('\n');tip.replaceChildren(Object.assign(document.createElement('strong'),{textContent:value}),...rest.map(t=>Object.assign(document.createElement('span'),{textContent:t})));
 const z=document.body.currentCSSZoom||1,r=target.getBoundingClientRect();
 const x=(clientX??r.left+r.width/2)/z,y=(clientY??r.top)/z;
 tip.style.left=Math.min(innerWidth/z-tip.offsetWidth-8,Math.max(8,x-tip.offsetWidth/2))+'px';
 tip.style.top=Math.max(8,y-tip.offsetHeight-12)+'px';tip.dataset.show='1';
}
function hideTip(){if(tip)tip.dataset.show=''}

// ---- Pieces ----
const tile=(label,value,sub,extra='')=>'<div class="ss-tile"><small>'+e(label)+'</small><strong>'+value+'</strong>'+(sub?'<span>'+sub+'</span>':'')+extra+'</div>';
function delta(now,before,unit,label){
 if(before==null||!Number.isFinite(before))return '';
 const d=Math.round(now-before);if(!d)return '<span class="ss-delta">Same as the previous '+e(label)+'</span>';
 return '<span class="ss-delta" data-dir="'+(d>0?'up':'down')+'">'+(d>0?'▲ ':'▼ ')+Math.abs(d).toLocaleString('en-GB')+unit+' vs previous '+e(label)+'</span>';
}
function sparkline(values){
 if(values.length<2)return '';const max=Math.max(1,...values),w=120,h=28;
 const pts=values.map((v,i)=>[(i/(values.length-1))*w,h-2-(v/max)*(h-4)]);
 return '<svg class="ss-spark" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><path d="M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'"/><circle cx="'+pts.at(-1)[0].toFixed(1)+'" cy="'+pts.at(-1)[1].toFixed(1)+'" r="3"/></svg>';
}
// Columns from a shared baseline (HTML, so text never stretches): one series, the tallest column labelled,
// a tooltip on every column, ticks spaced so they never collide.
function columns(rows,{height=190,label='',unit=''}={}){
 if(!rows.length)return '';
 const max=niceMax(Math.max(0,...rows.map(r=>r.value))),peak=rows.reduce((a,r,i)=>r.value>rows[a].value?i:a,0);
 const every=Math.max(1,Math.ceil(rows.length/7)),ticks=new Set();for(let i=0;i<rows.length;i+=every)ticks.add(i);
 if(rows.length-1-[...ticks].at(-1)>=every*.6)ticks.add(rows.length-1);
 return '<div class="ss-cols" role="img" aria-label="'+e(label)+'" style="--plot:'+height+'px"><div class="ss-yaxis" aria-hidden="true">'+[1,.5,0].map(t=>'<span>'+(max*t).toLocaleString('en-GB')+'</span>').join('')+'</div>'
  +'<div class="ss-colplot">'+rows.map((r,i)=>'<span class="ss-slot ss-hit" tabindex="0" data-tip="'+e(r.value.toLocaleString('en-GB')+unit+'\n'+r.label)+'">'+(r.value?'<i style="height:'+(r.value/max*100).toFixed(2)+'%">'+(i===peak?'<b>'+r.value.toLocaleString('en-GB')+'</b>':'')+'</i>':'')+'</span>').join('')+'</div>'
  +'<div class="ss-xaxis" aria-hidden="true">'+rows.map((r,i)=>'<span>'+(ticks.has(i)?'<em>'+e(r.tick)+'</em>':'')+'</span>').join('')+'</div></div>';
}
// Horizontal bars: name and count on the left, accuracy at the bar's end.
function bars(rows){
 return '<div class="ss-bars">'+rows.map(r=>'<div class="ss-bar-row ss-hit" tabindex="0" data-tip="'+e(r.value+'% correct\n'+r.name+' · '+plural(r.n,'answer'))+'"><span class="ss-bar-name">'+e(r.name)+'<small>'+plural(r.n,'answer')+'</small></span><span class="ss-bar-track"><i style="width:'+r.value+'%"></i></span><b>'+r.value+'%</b></div>').join('')+'</div>';
}
// One whole split into parts (tall segmented bar), legend in block order.
function segments(parts,total,label){
 if(!total)return '';
 return '<div class="ss-seg" role="img" aria-label="'+e(label+': '+parts.map(p=>p.name+' '+p.value).join(', '))+'">'+parts.filter(p=>p.value).map(p=>{const share=Math.round(p.value/total*100);return '<span class="ss-hit" tabindex="0" data-tone="'+p.tone+'" style="flex:'+p.value+'" data-tip="'+e(p.value+' ('+share+'%)\n'+p.name)+'">'+(share===100&&p.value===total?share+'% '+e(p.name):share>=12?share+'%':'')+'</span>'}).join('')+'</div>'
  +'<ul class="ss-legend">'+parts.map(p=>'<li><i data-tone="'+p.tone+'"></i>'+e(p.name)+' <b>'+p.value.toLocaleString('en-GB')+'</b></li>').join('')+'</ul>';
}
function donut(parts,total,center,label){
 if(!total)return '';
 const r=42,c=2*Math.PI*r,gap=parts.filter(p=>p.value).length>1?2:0;let at=0;
 let s='<svg class="ss-donut" viewBox="0 0 120 120" role="img" aria-label="'+e(label+': '+parts.map(p=>p.name+' '+p.value).join(', '))+'"><circle class="ss-donut-track" cx="60" cy="60" r="'+r+'"/>';
 for(const p of parts){if(!p.value)continue;const len=p.value/total*c;
  s+='<circle class="ss-hit ss-arc" tabindex="0" data-tone="'+p.tone+'" cx="60" cy="60" r="'+r+'" stroke-dasharray="'+Math.max(.5,len-gap).toFixed(2)+' '+c.toFixed(2)+'" stroke-dashoffset="'+(-at).toFixed(2)+'" transform="rotate(-90 60 60)" data-tip="'+e(p.value+' ('+Math.round(p.value/total*100)+'%)\n'+p.name)+'"/>';at+=len}
 return s+'<text x="60" y="58" text-anchor="middle" class="ss-donut-value">'+e(center[0])+'</text><text x="60" y="76" text-anchor="middle" class="ss-donut-label">'+e(center[1])+'</text></svg>';
}

// ---- Sections ----
function dailyRows(g){
 const {days,date,n}=g;
 if(n){return Array.from({length:n},(_,i)=>{const d=addDays(date,i-n+1);return {value:days[d]?.practice||0,label:weekday(d)+' '+short(d),tick:n<=7?weekday(d):short(d)}})}
 const first=Object.keys(days).filter(d=>d<=date).sort()[0];if(!first)return [];
 const weeks=Math.min(52,Math.ceil((Date.parse(date)-Date.parse(first))/DAY/7)+1);
 return Array.from({length:weeks},(_,i)=>{const end=addDays(date,-(weeks-1-i)*7),from=addDays(end,-6);let v=0;for(let k=0;k<7;k++)v+=days[addDays(from,k)]?.practice||0;return {value:v,label:'Week of '+short(from),tick:short(from)}});
}
const nextMonth=m=>{const [y,mo]=m.split('-').map(Number);return mo===12?(y+1)+'-01':y+'-'+String(mo+1).padStart(2,'0')};
const lastOfMonth=m=>addDays(nextMonth(m)+'-01',-1);
const prevMonth=m=>{const [y,mo]=m.split('-').map(Number);return mo===1?(y-1)+'-12':y+'-'+String(mo-1).padStart(2,'0')};
// Consecutive days with any activity, ending today (or yesterday, while today is still open).
export function streakOf(days,date){
 const active=d=>{const a=days[d];return !!(a&&(a.practice||a.reviews||a.minutes))};
 let n=0;for(let d=active(date)?date:addDays(date,-1);d<=date&&active(d);d=addDays(d,-1))n++;return n;
}
function heat(g,weeks=26,streak=0){
 const {days,date,options}=g,end=addDays(date,6-new Date(date+'T12:00:00Z').getUTCDay()),start=addDays(end,-(weeks*7-1));
 const baseline=options.dailyBaselines||{};
 const cell=d=>{
  if(d>date)return '<i class="ss-day" data-future="1"></i>';
  const a=days[d];let level=0,text;
  if(measure==='completion'){const row=dayCompletion(d,baseline[d],a);level=row.required===null?-1:row.required===0?0:Math.min(4,Math.ceil(row.completed/row.required*4));text=row.required===null?'Schedule unknown':row.required===0?'Rest day':row.completed+' of '+row.required+' required tasks'}
  else{const v=measure==='questions'?a?.practice||0:a?.reviews||0;level=(measure==='questions'?[1,20,50,100]:[1,5,15,30]).filter(step=>v>=step).length;text=v.toLocaleString('en-GB')+' '+(measure==='questions'?'questions':'review passes')}
  // A span, not a button: the site's button styles round and resize every button.
  return '<span role="button" tabindex="'+(d===date?'0':'-1')+'" class="ss-day ss-hit" data-ss-day="'+d+'" data-level="'+level+'"'+(d===date?' aria-current="date"':'')+(d===picked?' aria-pressed="true"':'')+' data-tip="'+e(text+'\n'+weekday(d)+' '+short(d))+'" aria-label="'+e(short(d)+': '+text)+'"></span>';
 };
 // Months are drawn as separate blocks with a gap between them (owner, 2026-12-05, after Anki's calendar):
 // a week that spans two months is split, each part sitting in its own month.
 const out='<i class="ss-day" data-out="1"></i>';let cols='';
 for(let m=start.slice(0,7);m<=end.slice(0,7);m=nextMonth(m)){
  const from=m+'-01'<start?start:m+'-01',to=lastOfMonth(m)>end?end:lastOfMonth(m);
  const sunday=addDays(from,-new Date(from+'T12:00:00Z').getUTCDay());let weeksHtml='',count=0;
  for(let w=sunday;w<=to;w=addDays(w,7)){let c='';for(let k=0;k<7;k++){const d=addDays(w,k);c+=d<from||d>to?out:cell(d)}weeksHtml+='<div class="ss-week">'+c+'</div>';count++}
  const name=new Date(m+'-15T12:00:00Z').toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'})+(m.endsWith('-01')&&count>=3?" '"+m.slice(2,4):'');
  cols+='<div class="ss-month'+(count<2?' ss-month-short':'')+'" data-month="'+m+'"><em>'+(count>=2||m===end.slice(0,7)?name:'')+'</em><div class="ss-mweeks">'+weeksHtml+'</div></div>';
 }
 const legend=measure==='completion'?[['-1','Unknown'],['0','None or rest'],['1','Up to 25%'],['2','Up to 50%'],['3','Up to 75%'],['4','All done']]:[['0','None'],['1','Some'],['2','More'],['3','A lot'],['4','Most']];
 return '<div class="ss-heat-box"><div class="ss-heat" role="group" aria-label="Daily activity. Up and down move one day, left and right move one week." data-measure="'+measure+'"><div class="ss-days"><em></em>'+['Sun','','Tue','','Thu','','Sat'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="ss-weeks">'+cols+'</div></div><ul class="ss-legend ss-heat-legend">'+legend.map(([l,t])=>'<li><i class="ss-day" data-level="'+l+'"></i>'+t+'</li>').join('')+(streak>=3?'<li class="ss-streak" title="'+streak+'-day study streak" aria-label="'+streak+'-day study streak"><span aria-hidden="true">🔥</span><b>'+streak+'</b></li>':'')+'</ul></div>';
}
function dayDetail(g){
 const d=picked||g.date,a=g.days[d]||{},row=dayCompletion(d,(g.options.dailyBaselines||{})[d],g.days[d]);
 const done=t=>dayCompletion(d,{required:[t]},g.days[d]).completed===1;
 return '<div class="ss-daydetail" role="status" aria-live="polite"><h3>'+e(weekday(d)+' '+short(d))+(d===g.date?' · today':'')+'</h3><div class="ss-mini">'
  +'<span><b>'+(a.practice||0)+'</b> questions</span><span><b>'+(a.reviews||0)+'</b> review passes</span>'
  +'<span><b>'+(row.required===null?'–':row.required===0?'Rest':row.completed+'/'+row.required)+'</b> required tasks</span></div>'
  +(row.tasks?.length?'<details><summary>Daily tasks</summary><ul class="ss-tasks">'+row.tasks.map(t=>'<li data-done="'+(done(t)?1:0)+'"><span aria-hidden="true">'+(done(t)?'✓':'○')+'</span>'+e(t.title)+'<small>'+(done(t)?'Done':'Not done')+'</small></li>').join('')+'</ul></details>':'')+'</div>';
}
function table(g){
 const rows=g.lectures.filter(r=>r.answered||r.passes||r.minutes||r.last);
 if(!rows.length)return '<p class="ss-empty">Lectures you study will be listed here.</p>';
 const val={code:r=>r.x.code||r.x.id,subject:r=>r.subject,passes:r=>r.passes,answered:r=>r.answered,accuracy:r=>r.answered?r.correct/r.answered:-1,last:r=>r.last};
 const cmp=(x,y)=>typeof x==='string'?x.localeCompare(y,'en',{numeric:true}):x-y;
 rows.sort((a,b)=>cmp(val[sort.key](a),val[sort.key](b))*sort.dir||cmp(String(a.x.code||a.x.id),String(b.x.code||b.x.id)));
 const th=(k,t,cls='')=>'<th scope="col" class="'+cls+'" aria-sort="'+(sort.key===k?(sort.dir>0?'ascending':'descending'):'none')+'"><button type="button" data-ss-sort="'+k+'">'+t+(sort.key===k?(sort.dir>0?' ↑':' ↓'):'')+'</button></th>';
 return '<div class="ss-table-wrap"><table class="ss-table"><thead><tr>'+th('code','Lecture')+th('subject','Subject')+th('passes','Review passes')+th('answered','Answered','ss-num')+th('accuracy','Accuracy','ss-num')+th('last','Last studied','ss-num')+'</tr></thead><tbody>'
  +rows.map(r=>{const acc=pct(r.correct,r.answered);return '<tr><th scope="row"><b>'+e(r.x.code||'')+'</b> '+e(r.x.title||'')+'</th><td>'+e(r.subject)+'</td><td><span class="ss-passes" role="img" aria-label="'+r.passes+' of 3">'+[1,2,3].map(p=>'<i data-on="'+(p<=r.passes?1:0)+'"></i>').join('')+'</span></td><td class="ss-num">'+r.answered.toLocaleString('en-GB')+'</td><td class="ss-num">'+(acc===null?'–':'<span class="ss-acc"><i style="width:'+acc+'%"></i></span>'+acc+'%')+'</td><td class="ss-num">'+(r.last?short(dayOf(r.last)):'–')+'</td></tr>'}).join('')
  +'</tbody></table></div>';
}

export function statsView(){
 const g=gather(),{days,date,lectures,book,cards,now,n}=g,label=n?n+' days':'period';
 const inP=d=>d<=date&&(!g.start||d>=g.start);
 const periodDays=Object.keys(days).filter(inP);
 const questions=periodDays.reduce((s,d)=>s+(days[d].practice||0),0),reviews=periodDays.reduce((s,d)=>s+(days[d].reviews||0),0);
 let prevQ=null;if(n){prevQ=0;for(let i=n;i<2*n;i++)prevQ+=days[addDays(date,-i)]?.practice||0}
 const answered=lectures.reduce((s,r)=>s+r.answered,0)+book.answered,correct=lectures.reduce((s,r)=>s+r.correct,0)+book.correct;
 const prevAnswered=lectures.reduce((s,r)=>s+r.prevAnswered,0)+book.prevAnswered,prevCorrect=lectures.reduce((s,r)=>s+r.prevCorrect,0)+book.prevCorrect;
 const acc=pct(correct,answered),prevAcc=n&&prevAnswered?pct(prevCorrect,prevAnswered):null;
 // Streaks over days with any recorded activity.
 const active=new Set(Object.keys(days).filter(d=>d<=date&&(days[d].practice||days[d].reviews||days[d].minutes)));
 const streak=streakOf(days,date);
 let best=0,run=0,prev=null;for(const d of [...active].sort()){run=prev&&addDays(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d}
 const daily=dailyRows(g);
 // Accuracy by subject, in the period.
 const {subjects,unresolved}=accuracyGroups(lectures,book.entries);
 const order=window.reviewSubjectOrder||[],subjectRows=[...subjects.values()].map(s=>({name:s.name,n:s.n,value:pct(s.c,s.n)})).sort((a,b)=>(order.indexOf(a.name)+1||99)-(order.indexOf(b.name)+1||99));
 // Review passes across lectures in scope (lectures with lessons only).
 const lessons=lectures.filter(r=>!r.x.isGroup),passCounts=[0,1,2,3].map(p=>lessons.filter(r=>r.passes===p).length);
 // Spaced review cards.
 const due=cards.filter(c=>!(c.due>now)).length,learning=cards.filter(c=>!(c.streak>0)).length,young=cards.filter(c=>c.streak>0&&(c.ivl||0)<21).length,mature=cards.filter(c=>c.streak>0&&(c.ivl||0)>=21).length;
 const forecast=Array.from({length:14},(_,i)=>{const d=addDays(date,i),v=cards.filter(c=>{const cd=dayOf(c.due);return i===0?cd<=d:cd===d}).length;return {value:v,label:i===0?'Due today (including overdue)':weekday(d)+' '+short(d),tick:i===0?'Today':short(d)}});
 const empty=!active.size&&!lessons.some(r=>r.passes)&&!answered&&!questions&&!reviews&&!cards.length;
 const courses=courseList();

 return '<div class="ss-root ss-workspace" data-empty="'+empty+'" data-active-panel="'+activePanel+'"><header class="ss-head"><div><h1>Statistics</h1></div>'
  +'<div class="ss-filters" role="group" aria-label="Filters"><div class="ss-seg-control" role="radiogroup" aria-label="Period">'+PERIODS.map(([v,t])=>'<button type="button" role="radio" aria-checked="'+(period===v)+'" data-ss-period="'+v+'">'+t+'</button>').join('')+'</div>'
  +(courses.length>1?'<label class="ss-select"><span>Course</span><select id="ssCourse"><option value="">All courses</option>'+courses.map(c=>'<option value="'+e(c)+'"'+(course===c?' selected':'')+'>'+e(globalThis.reviewCourseConfig?.(c)?.label||c)+'</option>').join('')+'</select></label>':'')+'</div></header>'
  +'<div class="ss-compact-tabs" role="group" aria-label="Statistics sections">'+PANELS.map(([id,label])=>'<button type="button" data-ss-panel="'+id+'" aria-pressed="'+(activePanel===id)+'">'+label+'</button>').join('')+'</div>'
  +'<section class="ss-tiles">'
  +(empty?'<div class="ss-card ss-welcome"><h2>Nothing recorded yet</h2><p>Answer a few questions to see your accuracy and streak here.</p><button type="button" data-view="practice">Start practice</button></div>':tile('Questions answered',questions.toLocaleString('en-GB'),n?'in the last '+e(label):'all time',delta(questions,prevQ,'',label)+sparkline(daily.map(r=>r.value)))
  +tile('Accuracy',acc===null?'–':acc+'%',answered?plural(correct,'correct answer')+' of '+answered.toLocaleString('en-GB'):'No answers yet',prevAcc===null||acc===null?'':delta(acc,prevAcc,' pts',label))
  +tile('Review passes',reviews.toLocaleString('en-GB'),n?'in the last '+e(label):'all time')
  +tile('Study streak',plural(streak,'day'),'Best: '+plural(best,'day')))
  +'</section>'
  +'<section class="ss-card ss-trend"><div class="ss-card-head"><h2>Questions answered</h2><span>'+(n?'per day':'per week')+'</span></div>'+(daily.some(r=>r.value)?columns(daily,{height:94,label:'Questions answered '+(n?'per day':'per week'),unit:' questions'}):'<p class="ss-empty">'+(empty?'Your daily totals will appear after your first session.':'No questions answered in this period.')+'</p>')+'</section>'
  +'<div class="ss-grid2"><section class="ss-card"><div class="ss-card-head"><h2>Accuracy by subject</h2><span>'+(n?'last '+e(label):'all time')+'</span></div>'+(subjectRows.length?bars(subjectRows):'<p class="ss-empty">No answers linked to a subject yet.</p>')+(unresolved?'<p class="study-hint">'+plural(unresolved,'answer')+' included in overall accuracy only. No single subject could be confirmed.</p>':'')+'</section>'
  +'<section class="ss-card"><div class="ss-card-head"><h2>Review passes</h2><span>'+plural(lessons.length,'lecture')+'</span></div>'
  +(empty?'<p class="ss-empty">Finish a lecture review to track your passes.</p>':lessons.length?'<p class="ss-big">'+pct(passCounts[3],lessons.length)+'%<small>of lectures have all three passes</small></p>'+segments([{name:'All 3 passes',value:passCounts[3],tone:'3'},{name:'2 passes',value:passCounts[2],tone:'2'},{name:'1 pass',value:passCounts[1],tone:'1'},{name:'Not started',value:passCounts[0],tone:'0'}],lessons.length,'Lectures by review passes'):'<p class="ss-empty">No lectures in this course yet.</p>')+'</section>'
  +'<section class="ss-card"><div class="ss-card-head"><h2>Spaced review cards</h2><span>'+plural(cards.length,'card')+'</span></div>'
  +(cards.length?'<div class="ss-donut-wrap">'+donut([{name:'Mature (3+ weeks)',value:mature,tone:'3'},{name:'Young',value:young,tone:'2'},{name:'Learning',value:learning,tone:'1'}],cards.length,[String(due),due===1?'card due':'cards due'],'Spaced review cards')
   +'<ul class="ss-legend ss-legend-col"><li><i data-tone="3"></i>Mature (3+ weeks) <b>'+mature+'</b></li><li><i data-tone="2"></i>Young <b>'+young+'</b></li><li><i data-tone="1"></i>Learning <b>'+learning+'</b></li></ul></div>':'<p class="ss-empty">Questions join spaced review after you answer them in a lecture.</p>')+'</section>'
  +'<section class="ss-card"><div class="ss-card-head"><h2>Cards coming due</h2><span>next 14 days</span></div>'+(cards.length?columns(forecast,{height:80,label:'Spaced cards due per day',unit:' due'}):'<p class="ss-empty">Nothing scheduled yet.</p>')+'</section>'
  +'</div>'
  +'<section class="ss-card ss-calendar"><div class="ss-card-head ss-cal-head"><h2>Activity calendar</h2><span class="ss-best">Longest streak <b>'+plural(best,'day')+'</b></span><label class="ss-select"><span>Show</span><select id="ssMeasure">'+MEASURES.map(([v,t])=>'<option value="'+v+'"'+(measure===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div>'
  +'<div class="ss-heat-row">'+heat(g,26,streak)+dayDetail(g)+'</div></section>'
  +'<section class="ss-card ss-lectures"><div class="ss-card-head"><h2>Lectures</h2><span>'+(n?'answers from the last '+e(label):'all time')+'</span></div>'+table(g)+'</section>'
  +'</div>';
}

// ---- Home: the activity calendar on its own (owner, 2026-12-04: "I'd love this to be at the homepage") ----
// Only the day totals are gathered here, so Home stays light.
function homeDays(){
 resolveCourse();
 const options=storeOptions(),ids=new Set(scopeItems().map(x=>x.id));
 const scoped=Object.fromEntries(Object.entries(state||{}).filter(([id])=>ids.has(id)));
 const days=HubDomain.activity(scoped),questions=questionHistory(scoped,scopedPractice(options.phase2Practice));
 for(const[d,q]of Object.entries(questions)){days[d]??={reviews:0,practice:0,minutes:0};days[d].practice=q}
 return {options,date:today(),days};
}
// Home shows the calendar and its legend only (owner, 2026-12-04); a day opens it in Study stats.
// Given a month count, only that many recent months are drawn (owner, 2026-12-05: three months beside Next
// assessment); a current month with just one week so far is not counted, since the card leaves it out.
export function homeCalendar(months){
 const g=homeDays();
 let weeks=52;
 if(months>0){
  const end=addDays(g.date,6-new Date(g.date+'T12:00:00Z').getUTCDay()),first=g.date.slice(0,7)+'-01';
  const stub=Math.floor((Date.parse(end+'T12:00:00Z')-Date.parse(addDays(first,-new Date(first+'T12:00:00Z').getUTCDay())+'T12:00:00Z'))/DAY/7)+1<2;
  let m=g.date.slice(0,7);for(let i=stub?0:1;i<months;i++)m=prevMonth(m);
  const sunday=addDays(m+'-01',-new Date(m+'-01T12:00:00Z').getUTCDay());
  weeks=Math.round((Date.parse(end+'T12:00:00Z')-Date.parse(sunday+'T12:00:00Z')+DAY)/DAY/7);
 }
 return '<section class="ss-root ss-home" aria-label="Activity calendar"><div class="ss-card">'+heat(g,weeks,streakOf(g.days,g.date))+'</div></section>';
}

// ---- Events (installed once) ----
let installed=false;
const heatStrip=()=>document.querySelector('#content .ss-workspace .ss-heat');
const showLatest=()=>{const heat=heatStrip();if(heat)heat.scrollLeft=heat.scrollWidth};
export function install(){
 if(installed)return;installed=true;
 try{const saved=JSON.parse(localStorage.getItem('study-stats-view')||'null');if(saved){if(PERIODS.some(p=>p[0]===saved.period))period=saved.period;if(MEASURES.some(m=>m[0]===saved.measure))measure=saved.measure}}catch{}
 const save=()=>{try{localStorage.setItem('study-stats-view',JSON.stringify({period,measure}))}catch{}};
 const live=()=>(view==='activity'||view==='dashboard')&&document.querySelector('#content .ss-root');

 // One Tab stop for the calendar. Skip months hidden by compact layouts.
 document.addEventListener('keydown',ev=>{
  const cell=ev.target.closest?.('.ss-root [data-ss-day]');
  if(!cell||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.altKey)return;
  if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();cell.click();return;}
  const delta={ArrowUp:-1,ArrowDown:1,ArrowLeft:-7,ArrowRight:7}[ev.key];
  if(!delta&&ev.key!=='Home'&&ev.key!=='End')return;
  ev.preventDefault();
  const cells=[...cell.closest('.ss-heat').querySelectorAll('[data-ss-day]')].filter(day=>day.getClientRects().length);
  const at=cells.indexOf(cell);
  if(at===-1)return;
  const index=ev.key==='Home'?0:ev.key==='End'?cells.length-1:at+delta;
  const next=cells[Math.max(0,Math.min(cells.length-1,index))];
  if(next===cell)return;
  cell.tabIndex=-1;next.tabIndex=0;next.focus();
 });
 document.addEventListener('focusout',ev=>{
  const calendar=ev.target.closest?.('.ss-heat');
  if(!calendar||calendar.contains(ev.relatedTarget))return;
  const todayCell=calendar.querySelector('[aria-current="date"]');
  if(todayCell){
   const active=calendar.querySelector('[tabindex="0"]');
   if(active)active.tabIndex=-1;
   todayCell.tabIndex=0;
  }
 });
 document.addEventListener('click',ev=>{
  if(!live())return;const b=ev.target.closest('button,[data-ss-day]');if(!b)return;
  if(b.dataset.ssPanel&&PANELS.some(([id])=>id===b.dataset.ssPanel)){
   activePanel=b.dataset.ssPanel;const workspace=b.closest('.ss-workspace');if(!workspace)return;
   workspace.dataset.activePanel=activePanel;workspace.querySelectorAll('[data-ss-panel]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ssPanel===activePanel)));showLatest();
  }else if(b.dataset.ssPeriod){period=b.dataset.ssPeriod;save();render()}
  else if(b.dataset.ssSort){const k=b.dataset.ssSort;sort=sort.key===k?{key:k,dir:-sort.dir}:{key:k,dir:['code','subject'].includes(k)?1:-1};render()}
  else if(b.dataset.ssDay&&b.closest('.ss-home')){picked=b.dataset.ssDay;activePanel='calendar';go('activity')}
  else if(b.dataset.ssDay){
   const date=b.dataset.ssDay,keyboard=ev.detail===0;
   picked=date===picked?null:date;const left=heatStrip()?.scrollLeft;render();if(left!==undefined)requestAnimationFrame(()=>{const heat=heatStrip();if(heat)heat.scrollLeft=left});
   if(keyboard){
    const day=[...document.querySelectorAll('.ss-heat [data-ss-day]')].find(el=>el.dataset.ssDay===date);
    if(day){const active=day.closest('.ss-heat').querySelector('[tabindex="0"]');if(active)active.tabIndex=-1;day.tabIndex=0;day.focus({preventScroll:true});}
   }
  }
 });
 document.addEventListener('change',ev=>{
  if(!live())return;
  if(ev.target.id==='ssMeasure'){measure=ev.target.value;save();render()}
  if(ev.target.id==='ssCourse'){course=ev.target.value||null;courseChosen=true;render()}
 });
 document.addEventListener('pointermove',ev=>{const t=ev.target.closest?.('.ss-root .ss-hit');if(t)showTip(t,ev.clientX,ev.clientY);else hideTip()},{passive:true});
 document.addEventListener('focusin',ev=>{const t=ev.target.closest?.('.ss-root .ss-hit');if(t)showTip(t);else hideTip()});
 document.addEventListener('pointerleave',hideTip);
 // The calendar is wider than a phone; start it at this month, not the oldest one.
 const content=document.getElementById('content');
 if(content)new MutationObserver(showLatest).observe(content,{childList:true});
}
window.reviewStudyStats={view:statsView,install,home:homeCalendar};
// Refresh the Home calendar when the stats module arrives after the first paint.
if(typeof view!=='undefined'&&view==='dashboard'&&document.getElementById('content')&&!document.querySelector('#content .ss-home'))try{render()}catch{}
