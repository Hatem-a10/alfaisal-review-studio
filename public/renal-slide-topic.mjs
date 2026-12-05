export const renalSlideTopic=(key,title,concepts,remember,questions)=>({
 key,title,body:[],remember,
 concepts:concepts.map(([objective,title,pages,text])=>({objective,title,pages,text})),
 pages:[...new Set(concepts.flatMap(concept=>concept[2]))].sort((a,b)=>a-b),
 checks:questions.map(([page,question,...choices])=>{
  const pairs=choices.map(choice=>choice.split('|'));
  return [question,pairs.map(pair=>pair[0]),pairs.map(pair=>pair[1]),{page}];
 }),
});
