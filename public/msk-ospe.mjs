export async function loadMskOspe(){
 const folder='/api/site-assets/materials/msk112/18/';
 const response=await fetch(folder+'ospe.json');
 if(!response.ok)throw Error('MSK stations unavailable');
 const pack=await response.json();
 const categories=['dry','wet','histology','physiology'].map(id=>({id,title:id[0].toUpperCase()+id.slice(1)+' lab'}));
 if(pack.version!==1||!pack.stations?.length||pack.stations.some(s=>!s.parts?.length||!s.figures?.length||!categories.some(c=>c.id===s.category)))throw Error('Invalid MSK stations');
 return {...pack,categories,corrections:[],sources:[{id:'msk-18-s239',title:'MSK 112 OSPE booklet',pages:116,url:folder+'s239.pdf'}]};
}
