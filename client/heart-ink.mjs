import * as THREE from 'three';
// The look of the 3D models (jude, 2026-12-31). Organs, vessels and nerves look like a classroom model: smooth, clear
// colour, a soft highlight and no lines. Muscles and bones keep fine surface detail and thin ink lines. Every mesh is
// drawn once into a picture plus an "info" image (surface direction and structure number); a second step finds the
// lines and the soft contact shading from it.
const INFO='layout(location = 1) out highp vec4 gInfo;\n';
const detail={value:null},scaleOf={value:1};
export function setDetail(texture,modelSize){detail.value=texture;scaleOf.value=modelSize}
// Long muscles whose fibres run along the muscle itself. Others keep the fibres modelled in their own surface:
// a wrong fibre direction would teach the wrong anatomy.
const FIBRES=/psoas|iliacus|quadratus-lumborum|geniohyoid|stylopharyngeus|palatopharyngeus|salpingopharyngeus/;
// Iliopsoas narrows into its tendon at the lesser trochanter: the lowest part of these muscles fades to tendon.
const TENDON=/psoas-major|iliacus/;
function longAxis(geometry){
 const p=geometry.attributes.position,c=new THREE.Vector3(),v=new THREE.Vector3(),m=[0,0,0,0,0,0],step=Math.max(1,Math.floor(p.count/2000));let n=0;
 for(let i=0;i<p.count;i+=step){c.add(v.fromBufferAttribute(p,i));n++}c.divideScalar(n);
 for(let i=0;i<p.count;i+=step){v.fromBufferAttribute(p,i).sub(c);m[0]+=v.x*v.x;m[1]+=v.x*v.y;m[2]+=v.x*v.z;m[3]+=v.y*v.y;m[4]+=v.y*v.z;m[5]+=v.z*v.z}
 const a=new THREE.Vector3(.3,1,.2);for(let i=0;i<30;i++)a.set(m[0]*a.x+m[1]*a.y+m[2]*a.z,m[1]*a.x+m[3]*a.y+m[4]*a.z,m[2]*a.x+m[4]*a.y+m[5]*a.z).normalize();
 return a;
}
export function inkMaterial(mesh,id,index,kind){
 // Numbers above .5 are drawn with ink lines, below .5 without. A repeat after 120 structures only drops a line where two such structures touch.
 const inked=kind==='muscle'||kind==='bone',number=(index%120+(inked?135:1))/255;
 const material=mesh.material,fibre=kind==='muscle'&&FIBRES.test(id),box=mesh.geometry.boundingBox||(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox);
 const turn=new THREE.Matrix3();
 if(fibre){const y=longAxis(mesh.geometry),x=new THREE.Vector3(0,0,1).cross(y).normalize(),z=x.clone().cross(y);turn.set(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z)}
 const low=box.min.y,span=box.max.y-low;
 const uniforms={
  detailMap:detail,modelSize:scaleOf,meshScale:{value:mesh.getWorldScale(new THREE.Vector3()).x},turn:{value:turn},number:{value:number},
  // which channel of the detail image: fibres, soft organ tissue, bone
  channel:{value:fibre?new THREE.Vector3(1,0,0):kind==='bone'?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0)},
  depthOf:{value:fibre?.55:kind==='bone'?.3:kind==='muscle'?.16:0},soft:{value:kind==='muscle'?1:0},clay:{value:inked?0:1},
  tendon:{value:TENDON.test(id)&&kind==='muscle'?new THREE.Vector2(low+span*.02,low+span*.2):new THREE.Vector2(-1e9,-1e9+1)},
 };
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 vPos;varying vec3 vNor;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPos=position;vNor=normal;');
  shader.fragmentShader=INFO+`varying vec3 vPos;varying vec3 vNor;uniform sampler2D detailMap;uniform float modelSize,meshScale,number,depthOf,soft,clay;uniform mat3 turn;uniform vec3 channel;uniform vec2 tendon;
float tissue(vec3 q,vec3 w){return dot(channel,texture2D(detailMap,q.zy).rgb*w.x+texture2D(detailMap,q.xz).rgb*w.y+texture2D(detailMap,q.xy).rgb*w.z);}
`+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=turn*vPos*meshScale/modelSize,w=pow(abs(turn*normalize(vNor)),vec3(4.));w/=w.x+w.y+w.z;
   float fine=tissue(q*7.,w),broad=tissue(q*1.9+.37,w),grain=(fine-.5)+(broad-.5)*.7;
   float sinew=1.-smoothstep(tendon.x,tendon.y,vPos.y+(fine-.5)*(tendon.y-tendon.x)*.9);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.69,.61),sinew*.85);
   diffuseColor.rgb*=1.+grain*depthOf*1.9;
   if(depthOf>0.)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.97,.9),clamp(broad,0.,1.)*.6);
   // Tissue deepens in colour as it turns away, like an illustrator's shading.
   {float turnAway=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb=mix(diffuseColor.rgb*1.06,diffuseColor.rgb*vec3(.74,.56,.56),soft*turnAway*turnAway);}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float h=grain*depthOf*modelSize*.0045;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
   vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-g);}`)
   .replace('#include <colorspace_fragment>',`
   if(clay>.5){vec3 toEye=normalize(vViewPosition);float lit=dot(normal,normalize(vec3(-.35,.6,.75)))*.5+.5;
    gl_FragColor.rgb=diffuseColor.rgb*mix(vec3(.42,.3,.36),vec3(1.12,1.1,1.08),smoothstep(.05,.95,lit))+emissive*.5+.11*pow(max(dot(normal,normalize(normalize(vec3(-.45,.65,.7))+toEye)),0.),22.);}
   gl_FragColor.rgb=max(gl_FragColor.rgb,0.);gl_FragColor.rgb=gl_FragColor.rgb/(1.+max(vec3(0.),gl_FragColor.rgb-.75)*.75);
   gl_FragColor=sRGBTransferOETF(gl_FragColor);
   vec3 smooth_=normalize(vNormal);if(!gl_FrontFacing)smooth_=-smooth_;
   gInfo=vec4(smooth_.xy*.5+.5,number,gl_FragColor.a);`);
 };
 material.customProgramCacheKey=()=>'review-ink';
}
export const flatInfo=shader=>{shader.fragmentShader=INFO+shader.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);gInfo=vec4(.5,.5,0.,gl_FragColor.a);')};
export function inkPass(renderer,constrained){
 const target=new THREE.WebGLRenderTarget(4,4,{count:2,samples:constrained?2:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
 const shade=new THREE.WebGLRenderTarget(2,2,{depthBuffer:false});
 for(const t of target.textures){t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false}
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad);
 const common={picture:{value:target.textures[0]},info:{value:target.textures[1]},depth:{value:target.depthTexture},shade:{value:shade.texture},px:{value:new THREE.Vector2()},proj:{value:new THREE.Vector4()},size:{value:1},line:{value:1},ink:{value:new THREE.Color()},night:{value:0}};
 const head=`precision highp float;varying vec2 vUv;uniform sampler2D picture,info,shade;uniform highp sampler2D depth;uniform vec2 px;uniform vec4 proj;uniform float size,line,night;uniform vec3 ink;
float far(vec2 u){float z=texture2D(depth,u).r;return z>=1.?1e4:proj.x/(z*2.-1.+proj.y);}
vec3 at(vec2 u,float d){return vec3((u*2.-1.)*proj.zw*d,-d);}`;
 const make=fragmentShader=>new THREE.ShaderMaterial({uniforms:common,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:head+fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
 // Contact shading: how much nearby surface rises above each point.
 const contact=make(`void main(){float d=far(vUv);if(d>999.){gl_FragColor=vec4(1.);return;}vec3 p=at(vUv,d);vec4 i=texture2D(info,vUv);vec2 nxy=i.xy*2.-1.;vec3 n=vec3(nxy,sqrt(max(0.,1.-dot(nxy,nxy))));
 float R=size*.06,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,sum=0.;
 for(int k=0;k<14;k++){float t=(float(k)+.5)/14.,s=R*t;a+=2.4;vec2 u=vUv+vec2(cos(a),sin(a))*s/(proj.zw*d*2.);float e=far(u);if(e>999.)continue;vec3 v=at(u,e)-p;float l=dot(v,v);sum+=max(0.,dot(v,n)-R*.02)/(l+R*R*.02)*R*max(0.,1.-l/(R*R*2.));}
 gl_FragColor=vec4(clamp(1.-sum/14.*.95,0.,1.));}`);
 const compose=make(`void main(){vec4 c=texture2D(picture,vUv),i=texture2D(info,vUv);float d=far(vUv),edge=0.,fold=0.,inked=i.a>.5?step(.5,i.b/i.a):0.;vec2 r=px*line;
 // A step in depth only counts when the far side stays far, so a hairline gap between two pieces of one organ is not inked.
 for(int k=0;k<8;k++){float t=float(k)*.7854;vec2 o=vec2(cos(t),sin(t))*r;vec4 a=texture2D(info,vUv+o);if(i.a<=.5&&a.a>.1)inked=max(inked,step(.5,a.b/a.a));
  if(k<4){vec4 b=texture2D(info,vUv-o);vec4 a2=texture2D(info,vUv+o*3.4),b2=texture2D(info,vUv-o*3.4);
   // Two structures meet: inked only where both carry on past the line, so specks where surfaces graze each other stay clean.
   float meet=smoothstep(.0015,.003,abs(a.b-b.b))*(1.-smoothstep(.0015,.003,abs(a.b-a2.b)))*(1.-smoothstep(.0015,.003,abs(b.b-b2.b)));
   edge=max(edge,max(abs(a.a-b.a),meet*min(a.a,b.a)*.9));fold=max(fold,min(length(a.xy-b.xy),length(a2.xy-b2.xy)*1.2)*min(a.a,b.a));}
  if(d<999.){float da=far(vUv+o),e=far(vUv+o*5.),db=far(vUv-o);if(db<999.){float rise=min(da+db-2.*d,(e-d-(d-db)*5.)*.7);edge=max(edge,smoothstep(.007,.022,rise/size)*.95);}}}
 float k=max(edge,smoothstep(.34,.95,fold)*.55);
 float ao=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)ao+=texture2D(shade,vUv+(vec2(float(x),float(y))-1.5)*px*2.).r;ao/=16.;
 vec3 rgb=c.rgb*mix(vec3(1.),mix(vec3(.42,.3,.3),vec3(1.),ao),c.a);
 float l=clamp(k,0.,1.)*inked*mix(.86,.8,night);gl_FragColor=vec4(mix(rgb,ink*max(c.a,l),l),max(c.a,l));}`);
 return {
  render(world,eye,modelSize,night){
   const w=renderer.getDrawingBufferSize(new THREE.Vector2());
   if(target.width!==w.x||target.height!==w.y){target.setSize(w.x,w.y);shade.setSize(Math.ceil(w.x/2),Math.ceil(w.y/2))}
   const t=Math.tan(eye.fov*Math.PI/360),n=eye.near,f=eye.far;
   common.px.value.set(1/w.x,1/w.y);common.proj.value.set(-2*f*n/(f-n)*1,-(f+n)/(f-n),t*eye.aspect,t);common.size.value=modelSize;common.line.value=1.05*renderer.getPixelRatio();common.night.value=night?1:0;common.ink.value.setHex(night?0x07090f:0x2a2430,THREE.LinearSRGBColorSpace);
   renderer.setRenderTarget(target);renderer.clear();renderer.render(world,eye);
   quad.material=contact;renderer.setRenderTarget(shade);renderer.render(scene,camera);
   quad.material=compose;renderer.setRenderTarget(null);renderer.render(scene,camera);
  },
  dispose(){target.depthTexture.dispose();target.dispose();shade.dispose();contact.dispose();compose.dispose();quad.geometry.dispose()}
 };
}
