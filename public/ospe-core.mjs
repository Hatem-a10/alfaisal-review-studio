const validId=id=>typeof id==='string'&&id.length>0&&id.length<=200&&!['__proto__','constructor','prototype'].includes(id);
const validStation=s=>s&&validId(s.id);
const duration=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.max(10,Math.min(600,Math.trunc(n))):90};
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const validPart=p=>p&&Number.isSafeInteger(p.marks)&&p.marks>0&&p.marks<=100;
const stationMap=stations=>new Map((Array.isArray(stations)?stations:[]).filter(validStation).map(s=>[s.id,s]));
export const OspeCore={
 select(stations,category='all',week='all',mock=false){return (Array.isArray(stations)?stations:[]).filter(s=>validStation(s)&&(category==='all'||s.category===category)&&(week==='all'||String(s.week)===String(week))&&(!mock||s.mockNumber));},
 circuit(stations,count=20,seconds=90,random=Math.random){
  stations=(Array.isArray(stations)?stations:[]).filter(s=>validStation(s)&&!s.practiceOnly);count=Number.isFinite(Number(count))?Math.max(1,Math.min(200,Math.trunc(Number(count)))):20;const assessedLimit=count<5?count:count-2;const pools=new Map();for(const s of stations){if(!pools.has(s.category))pools.set(s.category,[]);pools.get(s.category).push(s)}
  for(const rows of pools.values())for(let i=rows.length-1;i>0;i--){const n=Number(random()),j=Number.isFinite(n)?Math.max(0,Math.min(i,Math.floor(n*(i+1)))):0;[rows[i],rows[j]]=[rows[j],rows[i]]}
  const chosen=[],seen=new Set(),ids=new Set();while(chosen.length<Math.min(stations.length,assessedLimit)){let added=false;for(const rows of pools.values())if(rows.length&&chosen.length<assessedLimit){let s;while(rows.length&&!s){const candidate=rows.pop();if(!ids.has(candidate.id)&&!seen.has(candidate.concept||candidate.id))s=candidate}if(s){ids.add(s.id);seen.add(s.concept||s.id);chosen.push({station:s.id});added=true}}if(!added)break}
  if(count>=5&&chosen.length>=3){const n=chosen.length;chosen.splice(Math.floor(n/3),0,{rest:true});chosen.splice(Math.floor(n*2/3)+1,0,{rest:true})}
  return {slots:chosen,seconds:duration(seconds)};
 },
 position(run,now=Date.now()){const length=Array.isArray(run?.slots)?run.slots.length:0;if(run?.untimed===true&&run.finished!==true){const index=Math.min(Number.isInteger(run.step)&&run.step>0?run.step:0,length);return {index,remaining:0,finished:index>=length}}const start=Date.parse(run?.startedAt);if(!length||!Number.isFinite(start)||!Number.isFinite(now)||!Number.isInteger(run.seconds)||run.seconds<10||run.seconds>600||run.finished===true)return {index:length,remaining:0,finished:true};const elapsed=Math.max(0,now-start),index=Math.floor(elapsed/(run.seconds*1000));return {index:Math.min(index,length),remaining:index>=length?0:Math.max(0,run.seconds-Math.floor(elapsed/1000)%run.seconds),finished:index>=length};},
 part(stations,id,index){if(!Number.isSafeInteger(index)||index<0||!Array.isArray(stations))return null;for(let i=stations.length-1;i>=0;i--){const s=stations[i];if(validStation(s)&&s.id===id)return Array.isArray(s.parts)&&validPart(s.parts[index])?s.parts[index]:null}return null;},
 restore(run,stations){if(!object(run)||run.discarded||!validId(run.id)||!Array.isArray(run.slots)||!run.slots.length||run.slots.length>200||!Number.isFinite(Date.parse(run.startedAt))||!Number.isInteger(run.seconds)||run.seconds<10||run.seconds>600)return null;const map=stationMap(stations),seen=new Set();for(const slot of run.slots){if(slot?.rest===true&&!slot.station)continue;const s=map.get(slot?.station);if(!s||seen.has(s.id)||!Array.isArray(s.parts)||!s.parts.length||!s.parts.every(validPart))return null;seen.add(s.id)}if(!seen.size)return null;const answers={},marks={};for(const id of seen){const s=map.get(id);for(let i=0;i<s.parts.length;i++){const a=run.answers?.[id]?.[i],m=run.marks?.[id]?.[i];if(typeof a==='string')(answers[id]??={})[i]=a.slice(0,3000);if(Number.isInteger(m)&&m>=0&&m<=s.parts[i].marks)(marks[id]??={})[i]=m}}return {...run,answers,marks,finished:run.finished===true};},
 missedParts(attempt,stations){
  if(!attempt||(!attempt.finished&&attempt.selfAssessed!==true))return [];
  const ids=Array.isArray(attempt.stationIds)?attempt.stationIds:(attempt.slots||[]).map(s=>s.station).filter(Boolean);
  const map=stationMap(stations),result=[];
  for(const id of new Set(ids)){
   const s=map.get(id);if(!s||!Array.isArray(s.parts))continue;
   for(const [index,p] of s.parts.entries()){
    const mark=attempt.marks?.[id]?.[index];if(!validPart(p)||!Number.isInteger(mark)||mark<0||mark>=p.marks)continue;
    result.push({stationId:id,index,earned:mark,possible:p.marks,response:typeof attempt.answers?.[id]?.[index]==='string'?attempt.answers[id][index].slice(0,3000):''});
   }
  }
  return result;
 },
 score(run,stations){const byId=stationMap(stations),seen=new Set();let total=0,earned=0,marked=0,parts=0,valid=true;for(const slot of Array.isArray(run?.slots)?run.slots:[]){if(slot?.rest===true&&!slot.station)continue;const s=byId.get(slot?.station);if(!s||seen.has(s.id)||!Array.isArray(s.parts)||!s.parts.length||!s.parts.every(validPart)){valid=false;continue}seen.add(s.id);s.parts.forEach((p,i)=>{parts++;total+=p.marks;const v=run.marks?.[s.id]?.[i];if(Number.isInteger(v)&&v>=0&&v<=p.marks){marked++;earned+=v}})}return {total,earned,marked,complete:valid&&total>0&&marked===parts,percent:total?earned/total*100:0};}
};
