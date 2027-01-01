// Session, specimen type, related lecture, original lab materials and transcript.
const sessions=[
 [1,'dry','A1',215,240],[1,'wet','A5',242],[1,'histology','A2',216,241],
 [2,'dry','A8',217,243],[2,'wet','A12',245],[2,'histology','A11',218,244],
 [3,'dry','A17',219,246],[3,'wet','A7',248],[3,'histology','A13',221,247],
 [4,'dry','A23',222,249],[4,'wet','A26',251],[4,'histology','A18',223,250],
 [5,'dry','A24',224,252],[5,'wet','A28',226,254],[5,'histology','A34',225,253],
 [3,'physiology','P4',220,214,238]
];
export function mskLabs(pack){
 return sessions.map(([week,category,code,doc,...files])=>{
  const lecture='MSK-'+code,id='MSK-LAB-'+category+'-'+week;
  const item=pack.items.find(l=>l.id===lecture),guide=pack.guides[lecture];
  const source='msk-18-s'+doc,references=[{source,page:1}];
  const topics=guide.sections.map((s,i)=>{
   const topic=id+':'+i;
   const questions=pack.questions.filter(q=>q.lectureIds.includes(lecture)&&!q.figures.length)
    .slice(i*2,i*2+2).map(q=>({...q,id:topic+':'+q.id}));
   return {id:topic,title:s.title,references,body:[s.walkthrough.text],keyPoints:s.concepts.map(c=>c.text),
    questions,activities:[]};
  });
  return {id,course:'MSK',title:'Lab '+week+' · '+item.title,summary:guide.overview,category,related:[lecture],
   source,sources:[...files,...(category==='physiology'?[]:[208+week])].map(i=>'msk-18-s'+i),topics};
 });
}
