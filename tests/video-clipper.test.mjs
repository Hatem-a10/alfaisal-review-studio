import test from 'node:test';import assert from 'node:assert/strict';
globalThis.window??={};globalThis.addEventListener??=()=>{};
const {findMark,keptParts,pageParts,place,quietParts,time}=await import('../public/video-clipper.mjs');
test('cuts at the ends, in the middle and over each other leave the right parts',()=>{
 assert.deepEqual(keptParts([{from:0,to:0},{from:10,to:10}],10),[{from:0,to:10}]);
 assert.deepEqual(keptParts([{from:0,to:1},{from:9,to:10},{from:3,to:5},{from:4,to:6}],10),[{from:1,to:3},{from:6,to:9}]);
 assert.deepEqual(keptParts([{from:0,to:4},{from:3,to:10},{from:10,to:10}],10),[]);
});
test('frames and sound move up by exactly what was cut before them',()=>{
 const kept=[{from:1,to:3},{from:6,to:9}];
 assert.deepEqual(place(0,.5,kept),[]);
 assert.deepEqual(place(2,.5,kept),[{from:0,to:.5,at:1}]);
 assert.deepEqual(place(7,.5,kept),[{from:0,to:.5,at:3}]);
 // One long still frame over both cuts is shown in each part that stays.
 assert.deepEqual(place(0,10,kept),[{from:1,to:3,at:0},{from:6,to:9,at:2}]);
});
test('times read as minutes, seconds and tenths',()=>{assert.equal(time(65.04),'1:05.0');assert.equal(time(59.97),'1:00.0')});

function picture(colors,{size=8,x=100,y=50,width=400,height=120}={}){
 const pixels=new Uint8ClampedArray(width*height*4).fill(255);
 colors.forEach((color,i)=>{for(let py=y;py<y+size;py++)for(let px=x+i*size;px<x+(i+1)*size;px++)pixels.set(color,(py*width+px)*4)});
 return findMark(pixels,width,height);
}
// As a wide-colour screen gives them, not pure.
const MARK=[[234,51,247],[117,251,76],[0,0,245],[255,255,84],[234,51,35],[117,251,253]];
test('the recorder page is known by its row of colours, and a slide with bright colours is not',()=>{
 for(const size of [5,8,14,30])assert.equal(picture(MARK,{size}),true,'size '+size);
 assert.equal(picture([]),false);assert.equal(picture(MARK.toReversed()),false);assert.equal(picture(MARK.slice(0,5)),false);
 assert.equal(picture(MARK.map(color=>color.map(v=>200+v/5))),false);
});
test('the page is cut with a little around it, and up to an end that is close',()=>{
 assert.deepEqual(pageParts([],20),[]);
 assert.deepEqual(pageParts([.4,.6,10,10.2,10.4,19.5],20).map(({from,to})=>[from.toFixed(1),to.toFixed(1)]),[['0.0','1.0'],['9.6','10.8'],['19.1','20.0']]);
});
test('only long silences are cut, and a noisy room is left alone',()=>{
 const levels=(...parts)=>parts.flatMap(([db,seconds])=>Array(seconds*20).fill(db));
 assert.deepEqual(quietParts(levels([-20,5],[-70,1],[-20,5])),[]);
 assert.deepEqual(quietParts(levels([-20,5],[-70,6],[-20,5])).map(({from,to})=>[from.toFixed(2),to.toFixed(2)]),[['5.50','10.50']]);
 assert.deepEqual(quietParts(levels([-20,5],[-70,2],[-20,5])).map(({from,to})=>[from.toFixed(2),to.toFixed(2)]),[['5.50','6.50']]);
 assert.deepEqual(quietParts(levels([-20,5],[-42,6],[-20,5])),[]);
 assert.deepEqual(quietParts(levels([-70,20])),[]);
 assert.deepEqual(quietParts([...levels([-20,5]),...Array(200),...levels([-20,5])]),[]);
});
