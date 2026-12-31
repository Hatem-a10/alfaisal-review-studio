import * as THREE from 'three';
// Atlas labels (jude, 2026-12-30): each visible structure is named beside the model, with a thin line to a dot on it.
// A small picture of structure numbers shows what can be seen from this angle, so a hidden structure is never labelled.
const NS='http://www.w3.org/2000/svg',ROW=21;
export function atlasLabels(stage,{renderer,scene,camera,meshes,nameOf,onPick,isGhost}){
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('class','lab3d-labels');svg.setAttribute('aria-hidden','true');stage.append(svg);
 const map=new THREE.WebGLRenderTarget(4,4,{samples:0}),paint=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{n:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float n;void main(){gl_FragColor=vec4(n,0.,0.,1.);}'}),ray=new THREE.Raycaster(),v=new THREE.Vector3();
 // Twelve pyramids need not all be named at once: a long numbered set shows every third name, and a chosen one always shows its own.
 const stem=id=>/^(.*-)(\d+)$/.exec(id),sets=new Map();for(const m of meshes){const [,name]=stem(m.userData.structure)||[];if(name)sets.set(name,(sets.get(name)||0)+1)}
 let marked=new Set();const spare=id=>{const [,name,n]=stem(id)||[];return sets.get(name)>7&&n%3!==1&&!marked.has(id)};
 const rows=new Map();let on=false,frame=0,timer=0,edges=null,width=1,height=1,seenAt=0;
 function row(id){
  let item=rows.get(id);if(item)return item;
  const line=document.createElementNS(NS,'line'),dot=document.createElementNS(NS,'circle'),text=document.createElementNS(NS,'text');
  dot.setAttribute('r','2.4');text.addEventListener('click',()=>onPick?.(id));svg.append(line,dot,text);
  item={id,line,dot,text,anchor:new THREE.Vector3(),name:'',w:0,x:null,y:null,seen:false,area:0};rows.set(id,item);return item;
 }
 // Find what is visible now and the best spot on each structure: the visible point farthest from its edges.
 function look(){
  timer=0;if(!on)return;seenAt=performance.now();
  width=stage.clientWidth;height=stage.clientHeight;const W=240,H=Math.max(40,Math.round(W*height/width));map.setSize(W,H);
  const shown=meshes.filter(m=>m.visible&&!isGhost(m)),others=meshes.filter(m=>m.visible&&isGhost(m)),kept=shown.map(m=>m.material);
  const outlines=meshes.map(m=>m.userData.outline).filter(o=>o?.visible);
  for(const m of others)m.visible=false;for(const o of outlines)o.visible=false;
  const colour=new THREE.Color(),before=new Map();
  shown.forEach((m,i)=>{before.set(m,m.onBeforeRender);m.material=paint;m.onBeforeRender=()=>{paint.uniforms.n.value=(i+1)/255;paint.uniformsNeedUpdate=true}});
  const old=renderer.getClearColor(colour).clone(),alpha=renderer.getClearAlpha();renderer.setClearColor(0,0);renderer.setRenderTarget(map);renderer.clear();renderer.render(scene,camera);
  const data=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(map,0,0,W,H,data);renderer.setRenderTarget(null);renderer.setClearColor(old,alpha);
  shown.forEach((m,i)=>{m.material=kept[i];m.onBeforeRender=before.get(m)});for(const m of others)m.visible=true;for(const o of outlines)o.visible=true;
  const ids=new Uint8Array(W*H),deep=new Uint8Array(W*H),left=new Float32Array(H).fill(Infinity),right=new Float32Array(H).fill(-Infinity);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,n=data[((H-1-y)*W+x)*4];ids[i]=n;if(!n)continue;if(x<left[y])left[y]=x;if(x>right[y])right[y]=x;
   deep[i]=1+(x&&y?Math.min(ids[i-1]===n?deep[i-1]:0,ids[i-W]===n?deep[i-W]:0,ids[i-W-1]===n?deep[i-W-1]:0):0)}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x,n=ids[i];if(!n)continue;const other=x<W-1&&y<H-1?Math.min(ids[i+1]===n?deep[i+1]:0,ids[i+W]===n?deep[i+W]:0,ids[i+W+1]===n?deep[i+W+1]:0):0;if(other+1<deep[i])deep[i]=other+1}
  const best=new Map();for(let i=0;i<ids.length;i++){const n=ids[i];if(!n)continue;const b=best.get(n)||best.set(n,{i,d:0,area:0,x:0,y:0,score:-1e9}).get(n);b.area++;b.x+=i%W;b.y+=Math.floor(i/W);if(deep[i]>b.d)b.d=deep[i]}
  // Of the well-inside points, take the one nearest the middle, so a long vessel is not labelled at its cut end.
  for(let i=0;i<ids.length;i++){const b=best.get(ids[i]);if(!b||deep[i]<b.d*.7)continue;const score=-Math.hypot(i%W-b.x/b.area,Math.floor(i/W)-b.y/b.area);if(score>b.score){b.score=score;b.i=i}}
  edges={W,H,left,right};for(const item of rows.values())item.seen=false;
  for(const [n,{i,area}] of best){
   const mesh=shown[n-1];if(!mesh||area<5||spare(mesh.userData.structure))continue;const name=nameOf?.(mesh.userData.structure);if(!name)continue;
   v.set((i%W+.5)/W*2-1,1-(Math.floor(i/W)+.5)/H*2,0);ray.setFromCamera(v,camera);const hit=ray.intersectObject(mesh,false)[0];if(!hit)continue;
   const item=row(mesh.userData.structure);item.anchor.copy(hit.point);item.area=area;item.seen=true;
   if(item.name!==name){item.name=item.text.textContent=name;item.w=item.text.getComputedTextLength()}
  }
  place();
 }
 function place(){
  if(!on||!edges)return;
  const {W,H,left,right}=edges,items=[],zoom=stage.querySelector('.atlas-camera'),lift=zoom&&getComputedStyle(zoom).transform!=='none'?.5:0;let sum=0;
  for(const item of rows.values()){if(!item.seen)continue;v.copy(item.anchor).project(camera);item.ax=(v.x+1)/2*width;item.ay=(1-v.y)/2*height;if(item.ax<0||item.ay<0||item.ax>width||item.ay>height)continue;items.push(item);sum+=item.ax}
  // A Left or Right name never moves to the other column, where it would sit beside its twin.
  const small=width<560,kept=new Set(),middle=items.length?sum/items.length:0,room=Math.min(small?4:99,Math.max(1,Math.floor((height-24)/ROW)-1));
  const sides=[[],[]];for(const item of items.sort((a,b)=>b.area-a.area)){let side=item.ax<middle?0:1;if(!small&&!/^(left|right) /i.test(item.name)&&(sides[side].length>=room||sides[side].length>sides[1-side].length+3))side=1-side;if(sides[side].length<room){sides[side].push(item);kept.add(item)}}
  sides.forEach((list,side)=>{
   list.sort((a,b)=>a.ay-b.ay);const centre=height/2;
   list.forEach(item=>{item.ty=Math.max(14,Math.min(height-14,centre+(item.ay-centre)*1.18))});
   for(let i=1;i<list.length;i++)list[i].ty=Math.max(list[i].ty,list[i-1].ty+ROW);
   for(let i=list.length-1,limit=height-14;i>=0;i--){list[i].ty=Math.min(list[i].ty,limit);limit=list[i].ty-ROW}
   for(const item of list){
    const a=Math.max(0,Math.floor((item.ty-16)/height*H)),b=Math.min(H-1,Math.ceil((item.ty+16)/height*H));let rim=side?-Infinity:Infinity;
    for(let y=a;y<=b;y++)rim=side?Math.max(rim,right[y]):Math.min(rim,left[y]);
    const body=rim/W*width;rim=Number.isFinite(rim)?body:item.ax;rim=side?Math.max(rim,item.ax)+34:Math.min(rim,item.ax)-34;
    const end=zoom&&item.ty>zoom.offsetTop-zoom.offsetHeight*lift-12&&item.ty<zoom.offsetTop+zoom.offsetHeight*(1-lift)+12?zoom.offsetLeft-6:width-10;item.tx=side?Math.min(rim,end-item.w):Math.max(rim,item.w+10);item.side=side;
    // On a phone a long name can reach far over the model: leave it out rather than cover other structures.
    if(small&&Number.isFinite(body)&&(side?body-item.tx:item.tx-body)>item.w*.35)kept.delete(item);
   }
  });
  for(const item of rows.values()){const show=kept.has(item);for(const el of [item.line,item.dot,item.text])el.style.display=show?'':'none';if(!show)item.x=null;else if(item.x===null){item.x=item.tx;item.y=item.ty}}
  draw(kept);
 }
 function draw(kept){
  cancelAnimationFrame(frame);let moving=false;
  for(const item of kept){
   const dx=item.tx-item.x,dy=item.ty-item.y;if(Math.abs(dx)+Math.abs(dy)>.6){item.x+=dx*.3;item.y+=dy*.3;moving=true}else{item.x=item.tx;item.y=item.ty}
   const at=item.x+(item.side?-6:6);
   item.text.setAttribute('x',item.x);item.text.setAttribute('y',item.y+4);item.text.setAttribute('text-anchor',item.side?'start':'end');
   for(const [k,value] of [['x1',at],['y1',item.y],['x2',item.ax],['y2',item.ay]])item.line.setAttribute(k,value);item.dot.setAttribute('cx',item.ax);item.dot.setAttribute('cy',item.ay);
  }
  if(moving)frame=requestAnimationFrame(()=>draw(kept));
 }
 return {
  // Called after every drawn frame: the lines follow the model at once, and what is visible is worked out again shortly.
  follow(){if(!on)return;place();if(!timer)timer=setTimeout(look,Math.max(60,220-(performance.now()-seenAt)))},
  set(value){on=value;svg.style.display=on?'':'none';if(on)look();else{clearTimeout(timer);timer=0}},
  get on(){return on},
  mark(ids){marked=ids;for(const item of rows.values())item.text.classList.toggle('on',ids.has(item.id))},
  dispose(){on=false;clearTimeout(timer);cancelAnimationFrame(frame);map.dispose();paint.dispose();svg.remove()}
 };
}
