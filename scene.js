/* The 3D village: Kenney CC0 kit pieces assembled into five halls around a cobbled courtyard.
   World units: 1 = one kit tile (a wall is 1 wide, 1 tall). Ground plane is x/z, y is up. */
import * as THREE from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';

const loader=new GLTFLoader();
const cache=new Map();
const load=url=>{if(!cache.has(url))cache.set(url,new Promise((res,rej)=>loader.load(url,g=>res(g.scene),undefined,rej)));return cache.get(url)};
const town=n=>load(`models/town/${n}.glb`);
const nature=n=>load(`models/nature/${n}.glb`);

/* roof colours per hall, applied by tinting the kit's roof material */
const TEX={};
const texLoader=new THREE.TextureLoader();
export const roofTex=name=>TEX[name]||(TEX[name]=new Promise(r=>texLoader.load(`models/town/Textures/roof-${name}.png`,t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;r(t)},undefined,e=>{console.error("texture",name,e);r(null)})));

/* warm light behind window glass: a small glowing panel set inside each window's frame.
   (The kit's glass shares its texture strip with the plaster walls, so it can't be lit through the texture.)
   Openings measured from the models: [y bottom, y top, half width]. */
const WINDOW_LIGHT={'wall-window-glass':[.3,.7,.12],'wall-window-shutters':[.32,.68,.1],'wall-wood-window-shutters':[.32,.68,.1],'wall-window-round':[.3,.72,.09],'wall-window-stone':[.32,.68,.05]};
export const GLOW={intensity:2.6,color:new THREE.Color('#ffb25c')};
const glowMat=new THREE.MeshBasicMaterial({color:GLOW.color.clone().multiplyScalar(GLOW.intensity),side:THREE.DoubleSide});
const glowGeo=new THREE.PlaneGeometry(1,1);
function windowLight(parent,piece,x,y,z,r){
 const L=WINDOW_LIGHT[piece];if(!L)return;
 const m=new THREE.Mesh(glowGeo,glowMat);m.scale.set(L[2]*2,L[1]-L[0],1);
 m.position.set(x+Math.cos(r)*.45,y+(L[0]+L[1])/2,z-Math.sin(r)*.45);m.rotation.y=r+Math.PI/2;parent.add(m);
}
const place=async(parent,get,name,x,y,z,rot=0,s=1,opts={})=>{
 const src=await get(name);const o=src.clone(true);
 o.position.set(x,y,z);o.rotation.y=rot;o.scale.setScalar(s);if(opts.flipZ)o.scale.z*=-1;
 o.traverse(m=>{if(m.isMesh){m.castShadow=opts.cast!==false;m.receiveShadow=true;
  /* the nature kit leaves glTF's default metalness of 1, which renders black without reflections */
  for(const mt of [].concat(m.material)){if(mt.metalness)mt.metalness=0;
   /* nature-kit leaves are mint; tint them to the town kit's greens */
   if(!mt.userData.tinted&&/^(grass|leafs)/.test(mt.name)){mt.color.set(mt.name==='grass'?'#4f9e47':'#3f9a5c');mt.userData.tinted=1}}
  if(opts.tex){m.material=m.material.clone();m.material.map=opts.tex;m.material.needsUpdate=true}}});
 parent.add(o);return o};

/* a rectangular hall: w x d tiles, f floors, door centred on side `face`, pitched roof with closed gable ends */
/* halls are always built with the ridge running east-west (the tested orientation);
   a hall that is deeper than wide is built turned and rotated a quarter turn */
export async function hall(scene,o){
 if(o.w>=o.d)return hallEW(scene,o,0);
 const local={e:'s',w:'n',n:'e',s:'w'}[o.face];
 return hallEW(scene,{...o,w:o.d,d:o.w,face:local},Math.PI/2);
}
/* wall styles: what each floor is made of. k counts tiles along a side, so patterns alternate */
const STYLES={
 timber:{ground:k=>k%2?'wall-window-shutters':'wall',upper:k=>k%2?'wall-wood-window-shutters':'wall-wood-detail-cross'},
 stone: {ground:k=>k%2?'wall-window-stone':'wall-detail-cross',upper:k=>k%2?'wall-window-glass':'wall'},
 plaster:{ground:k=>k%2?'wall-window-shutters':'wall-detail-cross',upper:k=>k%2?'wall-window-round':'wall-detail-diagonal'}
};
async function hallEW(scene,{x,z,w,d,f=2,face='s',roof='terracotta',high=false,door='wall-door',spire=false,s=1,style='timber',chimney=true,banner=true,turrets=false,slopeFlip=-1},turn){
 /* the roof needs an even number of tiles across the ridge */
 if((w>=d?d:w)%2)console.warn('hall: odd roof span',w,d);
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=turn;scene.add(g);
 const T=await roofTex(roof);
 const x0=-w/2+.5,z0=-d/2+.5,mid=Math.floor(w/2),midd=Math.floor(d/2);
 const jobs=[];
 for(let fl=0;fl<f;fl++)for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  const cx=x0+i,cz=z0+j,edges=[];
  if(j===0)edges.push(['n',Math.PI/2]);if(j===d-1)edges.push(['s',-Math.PI/2]);
  if(i===0)edges.push(['w',Math.PI]);if(i===w-1)edges.push(['e',0]);
  for(const [side,r] of edges){
   const ns=side==='s'||side==='n';
   const isDoor=fl===0&&side===face&&(ns?i===mid:j===midd);
   const k=ns?i:j,ST=STYLES[style];
   const piece=isDoor?door:fl===0?ST.ground(k):ST.upper(k);
   jobs.push(place(g,town,piece,cx,fl,cz,r,1));
   windowLight(g,piece,cx,fl,cz,r);
   /* an awning over the door and banners either side of it, in the hall's roof colour */
   /* the kit hangs decorations on a wall's inner face: turn them round and push them out past the wall */
   const out=(name,y,opts)=>jobs.push(place(g,town,name,cx+Math.cos(r)*.92,y,cz-Math.sin(r)*.92,r+Math.PI,1,opts));
   if(isDoor&&f>1)out('overhang',.12);
   const nextToDoor=fl===1&&side===face&&Math.abs((ns?i-mid:j-midd))===1;
   if(banner&&nextToDoor)out('banner-red',.95,{tex:T});
  }
 }
 /* steep roofs leave the gable open: close it with sloped wall pieces rising to the ridge */
 if(high)for(const [side,r,i] of [['e',0,w-1],['w',Math.PI,0]])for(let j=0;j<d;j++){
  const north=j<d/2;const flip=(north!==(side==='w'))!==(slopeFlip<0);
  jobs.push(place(g,town,style==='timber'?'wall-wood-slope':'wall-slope',x0+i,f,z0+j,r,1,{flipZ:flip}));
 }
 /* roof: ridge along the longer side; the end tiles carry the gable walls */
 const along=w>=d,n=along?w:d,m=along?d:w,R=high?'roof-high':'roof';
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const half=j<m/2,end=i===0?'start':i===n-1?'end':null;
  const cx=along?x0+i:-w/2+.5+j,cz=along?-d/2+.5+j:z0+i;
  const r=along?(half?-Math.PI/2:Math.PI/2):(half?0:Math.PI);
  let piece=R;
  if(end){const leftSide=(end==='start')!==half;piece=R+(leftSide?'-left':'-right')}
  jobs.push(place(g,town,piece,cx,f,cz,r,1,{tex:T}));
 }
 if(spire)jobs.push(place(g,town,'roof-high-point',x0+w-1,f+(high?1.14:.62),z0,0,1,{tex:T}));
 /* a chimney on the back slope, near one end */
 if(chimney)jobs.push(place(g,town,'chimney',x0+(w>3?w-2:0),f-.1,-d/2+.6,0,1));
 /* round turrets with pointed caps at the two front corners */
 if(turrets){const zf=face==='n'?-d/2:d/2;
  for(const sx of [-1,1])jobs.push(tower(g,{x:sx*w/2,z:zf,f:f+2,s:.44,roof,high:true}));}
 await Promise.all(jobs);
 const dl={s:[x0+mid,d/2+.55],n:[x0+mid,-d/2-.55],e:[w/2+.55,z0+midd],w:[-w/2-.55,z0+midd]}[face];
 const c=Math.cos(turn),sn=Math.sin(turn);
 g.userData.door=new THREE.Vector3(x+(dl[0]*c+dl[1]*sn)*s,0,z+(-dl[0]*sn+dl[1]*c)*s);
 g.userData.top=new THREE.Vector3(x,(f+(high?1.25:.75))*s,z);
 return g;
}

/* a round tower (the observatory): curved walls make a circle of radius 1 around (x,z), a cone roof on top.
   wall-curved is a quarter arc centred on its tile's (-x,-z) corner; roof-*-corner-round slopes up to its (+x,-z) corner. */
export async function tower(scene,{x,z,f=3,roof='copper',high=true,s=1}){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
 const T=await roofTex(roof);
 const rot=(v,t)=>[v[0]*Math.cos(t)+v[1]*Math.sin(t),-v[0]*Math.sin(t)+v[1]*Math.cos(t)];
 const R=[0,Math.PI/2,Math.PI,-Math.PI/2],jobs=[];
 for(const t of R){
  const [wx,wz]=rot([.5,.5],t);
  for(let fl=0;fl<f;fl++)jobs.push(place(g,town,'wall-curved',wx,fl,wz,t));
  const [rx,rz]=rot([-.5,.5],t);
  jobs.push(place(g,town,high?'roof-high-corner-round':'roof-corner-round',rx,f,rz,t,1,{tex:T}));
 }
 await Promise.all(jobs);
 return g;
}

export {place,town,nature};
