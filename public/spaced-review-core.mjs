/* Spaced review scheduling (owner, 2026-12-02), like Anki but simpler:
   - a wrong answer comes back in 1–40 minutes and resets the run of correct answers;
   - a first correct answer comes back in 3–8 days, a second in a row in 9–20 days,
     a third in a row in 22–42 days (about a month), then each interval grows about 2.5× (at most a year).
   Each range is spread at random, and the spread widens as the interval grows, so reviews don't pile up on one day
   (owner, 2026-12-03: no session cap; spread the load instead). */
export const MINUTE=60000,DAY=86400000;
export function schedule(card,correct,now=Date.now(),rand=Math.random){
 const c={streak:0,ivl:0,lapses:0,reps:0,...(card||{})};
 c.reps+=1;c.last=now;
 if(!correct){c.streak=0;c.lapses+=1;c.ivl=0;c.due=now+Math.round((1+rand()*39)*MINUTE);return c}
 c.streak+=1;
 const days=c.streak===1?3+rand()*5:c.streak===2?9+rand()*11:c.streak===3?22+rand()*20:Math.min(365,Math.max(30,c.ivl||30)*(2+rand()*1.2));
 c.ivl=Math.round(days*100)/100;c.due=now+Math.round(days*DAY);
 return c;
}
export const isDue=(card,now=Date.now())=>!card||!(card.due>now);
// Due first: questions answered wrongly, then reviews oldest-due first, then questions never seen (in lecture order).
export function dueOrder(ids,cards,now=Date.now()){
 const seen=[],fresh=[];
 for(const id of ids){const c=cards[id];if(!c)fresh.push(id);else if(c.due<=now)seen.push(id)}
 seen.sort((a,b)=>(cards[a].streak===0?0:1)-(cards[b].streak===0?0:1)||cards[a].due-cards[b].due);
 return [...seen,...fresh];
}
export function nextDue(ids,cards,now=Date.now()){let next=Infinity;for(const id of ids){const c=cards[id];if(c&&c.due>now&&c.due<next)next=c.due}return next===Infinity?null:next}
export function untilText(ms){
 const m=Math.max(1,Math.round(ms/MINUTE));
 if(m<60)return m+' min';const h=Math.round(m/60);if(h<36)return h+' h';const d=Math.round(m/1440);return d<60?d+' days':Math.round(d/30)+' months';
}
