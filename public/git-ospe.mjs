// Past GIT OSPE stations with their pictures live in a private pack (signed-in students only).
const source={
 id:'git113-ospe-booklet',title:'GIT 113 OSPE Booklet, past stations collected by students',pages:75,
 url:'/api/site-assets/materials/git113/18/l015.pdf',
};
const categories=[
 {id:'histology',title:'Histology',description:'Tongue, glands, gut wall, liver and pancreas slides'},
 {id:'dry',title:'Dry lab',description:'Models, drawings, X-rays, ultrasound and cross-sections'},
 {id:'wet',title:'Wet lab',description:'Specimens: tongue, mesentery, inguinal region and liver'},
];

export async function loadGitOspe(){
 const response=await fetch('/api/site-assets/materials/git113/18/ospe.json',{credentials:'same-origin'});
 if(!response.ok)throw Error('GIT stations could not load. Please retry.');
 const pack=await response.json();
 const known=new Set(categories.map(c=>c.id));
 if(pack?.version!==1||!Array.isArray(pack.stations)||!pack.stations.length||pack.stations.some(s=>
  !known.has(s.category)||!s.parts?.length||(s.image&&!(s.imageTask?.width>0&&s.imageTask.height>0&&/^data:image\/webp;base64,/.test(s.image)))))throw Error('Invalid GIT OSPE stations.');
 return {version:1,categories,sources:[source],corrections:[],noteLabel:'Note written with AI, not from the booklet',
  stations:pack.stations.map(({image,note,hold,parts,...s})=>({...s,source:source.id,figure:image,correction:note,practiceOnly:hold,
   parts:parts.map(p=>({...p,marks:1}))}))};
}
