/* Quaternius Medieval Village MegaKit (CC0): shared materials and piece placement.
   Kit units are metres: walls are 2 m wide and 3 m tall per floor. */
import * as THREE from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';

const loader=new GLTFLoader(),tl=new THREE.TextureLoader();
const T=new Map();
const tex=(name,srgb)=>{if(!name)return null;const k=name+srgb;if(!T.has(k)){const t=tl.load('models/mk/tex/'+name);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;T.set(k,t)}return T.get(k)};

let MATS=null;
const matsReady=fetch('models/mk/materials.json').then(r=>r.json()).then(j=>{MATS=j});
const lib=new Map();
/* one shared material per kit material (and per roof colour) */
/* every roof-tile material made, so the Christmas snow can settle on them */
export const ROOF_MATS=[];
function material(name,variant){
 const key=name+(variant||'');if(lib.has(key))return lib.get(key);
 const d=MATS[name]||{};let m;
 if(name==='MI_WindowGlass')m=new THREE.MeshStandardMaterial({color:'#2a1a0c',emissive:'#ff9440',emissiveIntensity:1.35,roughness:.3});   /* warm lit windows */
 else{
  m=new THREE.MeshStandardMaterial({map:tex(name==='MI_RoundTiles'&&variant?`T_RoundTiles_${variant}.jpg`:d.map,true),normalMap:tex(d.normalMap,false),roughnessMap:tex(d.roughnessMap,false),roughness:1,metalness:name==='MI_MetalOrnaments'?.6:0});
  if(d.alphaMode==='MASK'){m.alphaTest=.5;m.side=THREE.DoubleSide;m.color.setRGB(d.color[0],d.color[1],d.color[2]);m.color.convertSRGBToLinear?.();}
  if(!d.map&&d.color)m.color.setRGB(d.color[0],d.color[1],d.color[2]);
 }
 if(name==='MI_RoundTiles')ROOF_MATS.push(m);
 m.name=key;lib.set(key,m);return m;
}

const cache=new Map();
const load=n=>{if(!cache.has(n))cache.set(n,matsReady.then(()=>new Promise((res,rej)=>loader.load(`models/mk/${n}.gltf`,g=>res(g.scene),undefined,rej))));return cache.get(n)};

/* place a kit piece: position in kit metres inside `parent`, rotation about y */
export async function mk(parent,name,x=0,y=0,z=0,rot=0,{roof=null,shadow=true,sx=1}={}){
 const src=await load(name),o=src.clone(true);
 o.position.set(x,y,z);o.rotation.y=rot;if(sx!==1)o.scale.x=sx;
 o.traverse(m=>{if(!m.isMesh)return;m.castShadow=shadow;m.receiveShadow=true;
  m.material=Array.isArray(m.material)?m.material.map(mt=>material(mt.name,mt.name==='MI_RoundTiles'?roof:null)):material(m.material.name,m.material.name==='MI_RoundTiles'?roof:null)});
 parent.add(o);return o;
}

/* ---------- buildings ---------- */
const FACE_ROT={s:0,e:Math.PI/2,n:Math.PI,w:-Math.PI/2};
/* walls of one rectangular storey: W along x, D along z (metres, multiples of 2), outside faces outward */
function storey(g,{W,D,y,kind,door=false,jobs,winEvery=2}){
 const sides=[['s',0,W,(i)=>[-W/2+1+2*i,D/2]],['n',Math.PI,W,(i)=>[W/2-1-2*i,-D/2]],['e',Math.PI/2,D,(i)=>[W/2,D/2-1-2*i]],['w',-Math.PI/2,D,(i)=>[-W/2,-D/2+1+2*i]]];
 for(const [side,rot,len,at] of sides){
  const n=len/2,mid=(n-1)/2;
  for(let i=0;i<n;i++){const [x,z]=at(i);
   const isDoor=door&&side==='s'&&i===Math.round(mid);
   const win=(i+(side==='s'?0:1))%winEvery===0;
   if(kind==='stone'){
    if(isDoor){jobs.push(mk(g,'Wall_UnevenBrick_Door_Round',x,y,z,rot));jobs.push(mk(g,'Door_1_Round',x-.53*Math.cos(rot),y,z+.53*Math.sin(rot),rot))}
    else if(win){jobs.push(mk(g,'Wall_UnevenBrick_Window_Wide_Round',x,y,z,rot));jobs.push(mk(g,'Window_Wide_Round1',x,y,z,rot))}
    else jobs.push(mk(g,'Wall_UnevenBrick_Straight',x,y,z,rot));
   }else if(kind==='tower'){
    if(isDoor){jobs.push(mk(g,'Wall_UnevenBrick_Door_Round',x,y,z,rot));jobs.push(mk(g,'Door_1_Round',x-.53*Math.cos(rot),y,z+.53*Math.sin(rot),rot))}
    else if(i%2===0){jobs.push(mk(g,'Wall_UnevenBrick_Window_Thin_Round',x,y,z,rot));jobs.push(mk(g,'Window_Thin_Round1',x,y,z,rot))}
    else jobs.push(mk(g,'Wall_UnevenBrick_Straight',x,y,z,rot));
   }else{ /* plaster upper floor with timber framing */
    if(win){jobs.push(mk(g,'Wall_Plaster_Window_Wide_Flat',x,y,z,rot));jobs.push(mk(g,'Window_Wide_Flat1',x,y,z,rot))}
    else jobs.push(mk(g,'Wall_Plaster_WoodGrid',x,y,z,rot));
   }
  }
 }
 for(const [cx,cz] of [[W/2,D/2],[-W/2,D/2],[W/2,-D/2],[-W/2,-D/2]])jobs.push(mk(g,'Corner_Exterior_Wood',cx,y,cz,0));
}

/* a hall: stone ground floor, plaster-and-timber floors above, a tiled roof with its ridge along x.
   W x D metres (D is the roof span: 4 or 6), F floors. Built facing south, then turned to `face`. */
export async function mkHall(scene,{x,z,W=6,D=4,F=2,face='s',roof=null,K=.7,chimney=true}={}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=FACE_ROT[face];g.scale.setScalar(K);scene.add(g);
 const jobs=[];
 for(let f=0;f<F;f++)storey(g,{W,D,y:3*f,kind:f===0?'stone':'plaster',door:f===0,jobs});
 jobs.push(mk(g,`Roof_RoundTiles_${D}x${W}`,0,3*F,0,Math.PI/2,{roof}));
 jobs.push(mk(g,`Roof_Front_Brick${D}`,W/2,3*F,0,Math.PI/2));
 jobs.push(mk(g,`Roof_Front_Brick${D}`,-W/2,3*F,0,-Math.PI/2));
 if(chimney)jobs.push(mk(g,'Prop_Chimney',W/2-1.4,3*F+.4,-D/4,0));
 await Promise.all(jobs);
 const door=new THREE.Vector3(0,0,D/2+.9).applyAxisAngle(new THREE.Vector3(0,1,0),FACE_ROT[face]).multiplyScalar(K).add(new THREE.Vector3(x,0,z));
 g.userData.door=door;g.userData.top=new THREE.Vector3(x,(3*F+D*.95)*K,z);
 return g;
}

/* a square stone tower with a spire roof: 4 x 4 metres, F floors */
export async function mkTower(scene,{x,z,F=4,face='s',roof=null,K=.7,door=false}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=FACE_ROT[face];g.scale.setScalar(K);scene.add(g);
 const jobs=[];
 for(let f=0;f<F;f++)storey(g,{W:4,D:4,y:3*f,kind:'tower',door:door&&f===0,jobs});
 jobs.push(mk(g,'Roof_Tower_RoundTiles',0,3*F,0,0,{roof}));
 await Promise.all(jobs);
 g.userData.top=new THREE.Vector3(x,(3*F+6.5)*K,z);
 return g;
}
