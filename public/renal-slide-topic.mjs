export const renalSlideTopic=(key,title,concepts,remember)=>({
 key,title,body:[],remember,
 concepts:concepts.map(([objective,title,pages,text])=>({objective,title,pages,text})),
 pages:[...new Set(concepts.flatMap(concept=>concept[2]))].sort((a,b)=>a-b),
});
