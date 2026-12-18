// Keep only normalized device labels and bounded usage totals in the existing account JSON.
export const activityFeatures = new Set([
 'Home','Learn','Bite-sized lessons','Lecture questions','Presentations','Videos',
 'Practice','Booklet','Extra Questions','Previous exams & TBLs','Timed mocks','Wrong answers',
 'Attempts','Schedule','Labs','3D Anatomy Lab','Microscope Lab','OSPE','Library','Statistics',
 'Flashcards','Grades','Documents','Other',
]);

const slotMs=5000;
const slotsRetained=18;
const version=value=>typeof value==='string'&&/^\d{1,3}(?:[._]\d{1,3}){0,2}$/.test(value)?value.replaceAll('_','.'):'';
const modelName=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9 .,+()-]{0,39}$/.test(value)?value:'';

export function activityDevice(userAgent='',hints={}){
 const ua=String(userAgent||'').slice(0,700);
 const iPhone=/\biPhone\b/i.test(ua);
 const iPad=/\biPad\b/i.test(ua)||hints.touchMac===true&&/Macintosh/.test(ua);
 const android=/\bAndroid\b/i.test(ua);
 const os=iPhone?'iOS':iPad?'iPadOS':android?'Android':/CrOS/.test(ua)?'ChromeOS':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Unknown OS';
 const family=iPhone?'iPhone':iPad?'iPad':android?(/Mobile/.test(ua)||hints.mobile===true?'Android phone':'Android tablet'):
  os==='macOS'?'Mac':os==='Unknown OS'?'Unknown device':os+' computer';
 const browser=/Edg(?:A|iOS)?\//.test(ua)?'Edge':/SamsungBrowser\//.test(ua)?'Samsung Internet':
  /(?:OPR|OPiOS)\//.test(ua)?'Opera':/(?:Firefox|FxiOS)\//.test(ua)?'Firefox':
  /(?:Chrome|CriOS)\//.test(ua)?'Chrome':/Version\/[\d.]+.*Safari\//.test(ua)?'Safari':'Other browser';
 let reportedVersion='',versionSource='';
 const appleMobile=iPhone||iPad;
 const hintVersion=version(hints.platformVersion);
 if(appleMobile||android){
  const uaVersion=version(ua.match(appleMobile?/\b(?:CPU(?: iPhone)? )?OS ([\d_]+) like Mac OS X/:/Android ([\d.]+)/)?.[1]);
  const safariVersion=browser==='Safari'?version(ua.match(/Version\/([\d.]+)/)?.[1]):'';
  const frozenApple=appleMobile&&/^18\.6(?:\.2)?$/.test(uaVersion);
  if(hintVersion){reportedVersion=hintVersion;versionSource='browser';}
  else if(appleMobile&&Number(safariVersion.split('.')[0])>=26){
   reportedVersion=safariVersion.split('.').slice(0,2).join('.');
   versionSource='Safari version estimate';
  }else if(frozenApple){
   if(browser==='Safari'&&safariVersion.startsWith('18.')){reportedVersion=uaVersion;versionSource='browser';}
  }else if(uaVersion&&!(android&&uaVersion==='10'&&/Android 10; K\)/.test(ua))){
   reportedVersion=uaVersion;versionSource='browser';
  }
 }
 const hintModel=modelName(hints.model);
 const appleModel=appleMobile&&new RegExp('^'+family+' (?:[0-9]|SE|Air|Pro|mini)', 'i').test(hintModel);
 const model=appleModel||android&&hintModel!=='K'&&hintModel!=='Android'?hintModel:'';
 return {family,os,browser,version:reportedVersion,versionSource,model};
}

export function activityReport(body,ua,now=Date.now()){
 if(!body||typeof body!=='object'||!Array.isArray(body.slots)||body.slots.length>slotsRetained||
    body.slots.some(slot=>!Array.isArray(slot)||slot.length!==2||!Number.isSafeInteger(slot[0])||!activityFeatures.has(slot[1]))||
    (body.seen!==undefined&&!Number.isSafeInteger(body.seen)))return null;
 const currentSlot=Math.floor(now/slotMs);
 const slots=[...new Map(body.slots.filter(([slot])=>slot>=currentSlot-slotsRetained&&slot<currentSlot)).entries()];
 const latestSlotEnd=slots.reduce((at,[slot])=>Math.max(at,(slot+1)*slotMs),0);
 const recentSeen=body.seen>=now-slotsRetained*slotMs&&body.seen<=now+slotMs?Math.min(now,body.seen):0;
 const last=Math.max(recentSeen,latestSlotEnd);
 const device=activityDevice(ua,body.device&&typeof body.device==='object'?body.device:{});
 return {slots,currentSlot,lastActive:last?new Date(last).toISOString():null,device};
}

// SQLite serializes account updates. Replayed or overlapping slots contribute once,
// including when two browsers submit an interval at the same time.
export async function saveStudentActivity(db,id,report){
 if(!report.lastActive)return;
 const {slots,currentSlot,lastActive,device}=report;
 await db.prepare(`
 WITH current AS MATERIALIZED (
  SELECT analytics_json AS data FROM review_accounts WHERE id=?
 ), incoming AS MATERIALIZED (
  SELECT json_extract(value,'$[0]') AS slot,json_extract(value,'$[1]') AS feature FROM json_each(?)
 ), new_slots AS MATERIALIZED (
  SELECT slot,feature,date(slot*5,'unixepoch','+3 hours') AS day FROM incoming
  WHERE NOT EXISTS(SELECT 1 FROM current,json_each(data,'$.engagement.recent') AS seen WHERE seen.value=incoming.slot)
 ), dimensions(kind,label) AS (
  VALUES ('device',?),('browser',?),('os',?),('appleVersion',?),('model',?)
 ), history AS (
  SELECT json_extract(row.value,'$[0]') AS day,json_extract(row.value,'$[1]') AS kind,
   json_extract(row.value,'$[2]') AS label,json_extract(row.value,'$[3]') AS seconds
  FROM current,json_each(data,'$.engagement.days') AS row
  WHERE json_extract(row.value,'$[0]')>=date('now','+3 hours','-29 days')
  UNION ALL SELECT day,'feature',feature,5 FROM new_slots
  UNION ALL SELECT day,kind,label,5 FROM new_slots CROSS JOIN dimensions WHERE label<>''
  UNION ALL SELECT day,'day','Active',5 FROM new_slots
 ), daily AS (
  SELECT day,kind,label,sum(seconds) AS seconds FROM history GROUP BY day,kind,label
 ), ranked_daily AS (
  SELECT day,kind,label,seconds,row_number() OVER(PARTITION BY day,kind ORDER BY seconds DESC,label) AS rank
  FROM daily
 ), recent_slots AS (
  SELECT value AS slot FROM current,json_each(data,'$.engagement.recent') WHERE value>=?
  UNION SELECT slot FROM new_slots
 ), next AS (
  SELECT json_set(data,
   '$.engagement',json_object(
    'lastActiveAt',max(coalesce(json_extract(data,'$.engagement.lastActiveAt'),''),?),
    'seconds',coalesce(json_extract(data,'$.engagement.seconds'),0)+5*(SELECT count(*) FROM new_slots),
    'recent',json((SELECT json_group_array(slot) FROM recent_slots)),
    'days',json((SELECT json_group_array(json_array(day,kind,label,seconds))
                 FROM ranked_daily WHERE kind NOT IN ('appleVersion','model') OR rank<=8)),
    'device',json(CASE WHEN coalesce(json_extract(data,'$.engagement.lastActiveAt'),'')<=? THEN ?
                      ELSE coalesce(json_extract(data,'$.engagement.device'),'{}') END)
   )
  ) AS data FROM current
 )
 UPDATE review_accounts SET analytics_json=(SELECT data FROM next) WHERE id=?
 `).bind(id,JSON.stringify(slots),device.family,device.browser,device.os,
  ['iOS','iPadOS'].includes(device.os)?device.os+' '+(device.version?(device.versionSource==='Safari version estimate'?'≈ ':'')+device.version:'version unavailable'):'',
  device.model||'',
  currentSlot-slotsRetained,lastActive,lastActive,JSON.stringify(device),id).run();
}

export async function studentTrends(db,ownerId,days){
 const rows=await db.prepare(`
 WITH usage AS (
  SELECT a.id,json_extract(row.value,'$[0]') AS day,json_extract(row.value,'$[1]') AS kind,
   json_extract(row.value,'$[2]') AS label,json_extract(row.value,'$[3]') AS seconds
  FROM review_accounts a,json_each(a.analytics_json,'$.engagement.days') AS row
  WHERE substr(a.id,1,71)=? AND a.id<>? AND json_extract(row.value,'$[0]')>=date('now','+3 hours',?)
 ), summary AS (
  SELECT kind,CASE WHEN kind='day' THEN day ELSE label END AS label,
   sum(seconds) AS seconds,count(DISTINCT id) AS accounts FROM usage GROUP BY kind,2
  UNION ALL SELECT 'total','Active',coalesce(sum(seconds),0),count(DISTINCT id) FROM usage WHERE kind='day'
 )
 SELECT * FROM summary ORDER BY kind,seconds DESC,label
 `).bind(ownerId.slice(0,71),ownerId,'-'+(days-1)+' days').all();
 return {days,groups:Object.groupBy(rows.results,row=>row.kind)};
}
