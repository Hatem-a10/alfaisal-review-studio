/* Spaced review scheduling (owner, 2026-12-02), like Anki but simpler:
   - a wrong answer comes back in 1–40 minutes and resets the run of correct answers;
   - a first correct answer comes back in 3–7 days, a second in a row in 7–14 days,
     a third in a row in 30–45 days, a fourth in 60–90 days (owner, 2026-12-23), then each interval grows about 2.5× (at most a year).
   Each range is spread at random, and the spread widens as the interval grows, so reviews don't pile up on one day
   (owner, 2026-12-03: no session cap; spread the load instead). */
export const MINUTE=60000,DAY=86400000;
export function schedule(card,correct,now=Date.now(),rand=Math.random){
 const c={streak:0,ivl:0,lapses:0,reps:0,...(card||{})};
 c.reps+=1;c.last=now;
 if(c.guess)c.guess=null;
 if(!correct){c.streak=0;c.lapses+=1;c.ivl=0;c.due=now+Math.round((1+rand()*39)*MINUTE);return c}
 c.streak+=1;
 const days=c.streak===1?3+rand()*4:c.streak===2?7+rand()*7:c.streak===3?30+rand()*15:c.streak===4?60+rand()*30:Math.min(365,Math.max(30,c.ivl||30)*(2+rand()*1.2));
 c.ivl=Math.round(days*100)/100;c.due=now+Math.round(days*DAY);
 return c;
}
// Use Riyadh time, not the device timezone. An unknown start time defaults to the start of exam day.
export function examStart(event){
 const date=event?.date;
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NaN;
 const clock=String(event.detail||'').match(/^\s*(\d{1,2}):(\d{2})\s*(am|pm)?/i);
 const h=Number(clock?.[1]),m=Number(clock?.[2]),period=clock?.[3]?.toLowerCase();
 const minutes=m<60&&(period?h>=1&&h<=12:h<24)?(period?h%12+(period==='pm'?12:0):h)*60+m:0;
 return Date.parse(date+'T00:00:00+03:00')+minutes*MINUTE;
}
function cardJitter(id){
 let n=2166136261;
 for(const ch of String(id))n=Math.imul(n^ch.codePointAt(0),16777619);
 return (n>>>0)/4294967296;
}
// Derive the exam due date from the saved card. No migration, no moving deadline on refresh,
// and if the exam moves or passes, the regular schedule is still intact.
export function examReviewDue(card,exam,id,now=Date.now()){
 if(!card)return undefined;
 const {due,last,streak}=card,window=exam-last;
 if(!Number.isFinite(exam)||exam<=now||!Number.isFinite(window)||window<2*60*MINUTE||!(streak>0))return due;
 const rand=cardJitter(id);
 if(streak<=2){
  const share=streak===1?.14+rand*.10:.38+rand*.17;
  return Math.min(due,last+Math.max(60*MINUTE,Math.round(window*share)));
 }
 // One last refresher for well-known questions if their next regular review is after the final.
 if(due>=exam&&window>=2*DAY)return exam-Math.round(DAY*(1+rand));
 return due;
}
// A question enters review only once it has been answered in its lecture (owner, 2026-12-03): no card, not due.
export const isDue=(card,now=Date.now())=>!!card&&!(card.due>now);
// Due first: questions answered wrongly, then reviews oldest-due first.
export function dueOrder(ids,cards,now=Date.now()){
 const due=ids.filter(id=>isDue(cards[id],now));
 due.sort((a,b)=>(cards[a].streak===0?0:1)-(cards[b].streak===0?0:1)||cards[a].due-cards[b].due);
 return due;
}
export function nextDue(ids,cards,now=Date.now()){let next=Infinity;for(const id of ids){const c=cards[id];if(c&&c.due>now&&c.due<next)next=c.due}return next===Infinity?null:next}
export function untilText(ms){
 const m=Math.max(1,Math.round(ms/MINUTE));
 if(m<60)return m+' min';const h=Math.round(m/60);if(h<36)return h+' h';const d=Math.round(m/1440);return d<60?d+' days':Math.round(d/30)+' months';
}
// One card per question (owner, 2026-12-06). Given groups of question ids that are copies of one question, keep the
// card reviewed most recently (then the one reviewed most), and return the ids of the extra cards to drop.
export function duplicateCards(groups,cards){
 const drop=[],keep=new Map();
 for(const ids of groups){
  const carded=[...new Set(ids)].filter(id=>cards[id]);
  if(!carded.length)continue;
  const best=carded.reduce((a,b)=>{const x=cards[a],y=cards[b];return (y.last||0)>(x.last||0)||(y.last||0)===(x.last||0)&&(y.reps||0)>(x.reps||0)?b:a});
  for(const id of ids)keep.set(id,best);
  for(const id of carded)if(id!==best)drop.push(id);
 }
 return {drop,keep};
}
