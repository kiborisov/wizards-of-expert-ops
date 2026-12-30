/* Kirill as a 3D character: Quaternius's Wizard (CC0) without the hat and beard, given short black hair
   (borrowed from the Casual_Male model, which shares the same skeleton), rectangular glasses and a blue scarf. */
import * as THREE from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';

const L=new GLTFLoader();
const files=new Map();
const gltf=n=>{if(!files.has(n))files.set(n,L.loadAsync(`models/chars/${n}.gltf`));return files.get(n)};

export const LOOK={legs:'#24232c',boots:'#3b2a1f',skin:'#e9c39c',hair:'#16161c',robe:'#2b3049',trim:'#d1a64e',belt:'#4a3020',eyes:'#1c1c26',scarf:'#2f74d6',scarfStripe:'#9cc4ff',frames:'#1a1a1f'};

const meshesOf=root=>{const a=[];root.traverse(o=>{if(o.isSkinnedMesh)a.push(o)});return a};

export async function makeKirill({height=1.05}={}){
 /* each character gets its own copy of the Wizard (a skinned model needs its own skeleton); the hair source is shared */
 const [fresh,cas]=await Promise.all([L.loadAsync('models/chars/Wizard.gltf'),gltf('Casual_Male')]);
 const body=fresh.scene;
 const parts=meshesOf(body);
 const byMat=n=>parts.find(m=>m.material.name===n);
 const recolor=(n,c)=>{const m=byMat(n);if(m){m.material=m.material.clone();m.material.color.set(c);m.material.roughness=.85;m.material.metalness=0}};
 recolor('Skin',LOOK.skin);recolor('Clothes',LOOK.robe);recolor('Gold',LOOK.trim);recolor('Belt',LOOK.belt);recolor('Face',LOOK.eyes);
 for(const n of ['Hat','Hair'])byMat(n).visible=false;     /* the wizard's hat and white beard */
 /* paint by position in the bind (T-) pose: trousers and boots on the legs, long robe sleeves to the wrists,
    and the hat band (part of the belt mesh) turned the colour of the hair */
 const paint=(mesh,fn)=>{const g=mesh.geometry,p=g.attributes.position,c=new Float32Array(p.count*3),col=new THREE.Color();
  for(let i=0;i<p.count;i++){col.set(fn(p.getX(i),p.getY(i),p.getZ(i)));c.set([col.r,col.g,col.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));mesh.material.vertexColors=true;mesh.material.color.set('#ffffff');mesh.material.needsUpdate=true};
 paint(byMat('Skin'),(x,y)=>y<.2?LOOK.boots:y<.72?LOOK.legs:(Math.abs(x)>.7&&Math.abs(x)<1.3&&y>1.55&&y<2.1)?LOOK.robe:LOOK.skin);
 paint(byMat('Belt'),(x,y)=>y>2.4?LOOK.hair:LOOK.belt);

 /* short black hair from Casual_Male, bound to this wizard's skeleton */
 const ch=meshesOf(cas.scene).find(m=>m.material.name==='Hair');
 const skin=byMat('Skin');
 const hair=new THREE.SkinnedMesh(ch.geometry,new THREE.MeshStandardMaterial({color:LOOK.hair,roughness:.7}));
 skin.parent.add(hair);hair.bind(skin.skeleton,skin.bindMatrix);

 /* pose once so the add-ons can be measured against the face and neck */
 body.updateMatrixWorld(true);
 const bone=n=>skin.skeleton.bones.find(b=>b.name===n);
 const head=bone('Head'),neck=bone('Neck');
 const face=byMat('Face');face.computeBoundingBox();
 const fb=face.boundingBox.clone().applyMatrix4(face.matrixWorld);
 const sb=new THREE.Box3();skin.computeBoundingBox();sb.copy(skin.boundingBox).applyMatrix4(skin.matrixWorld);

 /* glasses: two rectangular frames and a bridge, sat just in front of the eyes */
 const eyeC=fb.getCenter(new THREE.Vector3()),eyeW=fb.max.x-fb.min.x,eyeH=fb.max.y-fb.min.y;
 const frameMat=new THREE.MeshStandardMaterial({color:LOOK.frames,roughness:.4,metalness:.2});
 const lensMat=new THREE.MeshStandardMaterial({color:'#cfe6ff',transparent:true,opacity:.18,roughness:.05});
 const glasses=new THREE.Group();
 const lw=eyeW*.52,lh=Math.max(eyeH*.95,lw*.62),th=lw*.12;
 const rim=()=>{const s=new THREE.Shape();s.moveTo(-lw/2,-lh/2);s.lineTo(lw/2,-lh/2);s.lineTo(lw/2,lh/2);s.lineTo(-lw/2,lh/2);s.closePath();
  const h=new THREE.Path();h.moveTo(-lw/2+th,-lh/2+th);h.lineTo(-lw/2+th,lh/2-th);h.lineTo(lw/2-th,lh/2-th);h.lineTo(lw/2-th,-lh/2+th);h.closePath();s.holes.push(h);
  return new THREE.ExtrudeGeometry(s,{depth:th*.6,bevelEnabled:false})};
 for(const sx of [-1,1]){
  const r=new THREE.Mesh(rim(),frameMat);r.position.set(sx*eyeW*.34,0,0);glasses.add(r);
  const lens=new THREE.Mesh(new THREE.PlaneGeometry(lw-th,lh-th),lensMat);lens.position.set(sx*eyeW*.34,0,th*.3);glasses.add(lens);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(th*.7,th*.7,eyeW*.9),frameMat);arm.position.set(sx*(eyeW*.34+lw/2),lh*.25,-eyeW*.45);glasses.add(arm);
 }
 const bridge=new THREE.Mesh(new THREE.BoxGeometry(eyeW*.68-lw,th*.8,th*.6),frameMat);bridge.position.set(0,lh*.22,th*.3);glasses.add(bridge);
 glasses.position.set(eyeC.x,eyeC.y,fb.max.z+th*.6);
 head.attach(glasses);

 /* scarf: a soft blue roll round the neck with one end hanging at the front */
 const scarfMat=new THREE.MeshStandardMaterial({color:LOOK.scarf,roughness:.9});
 const stripeMat=new THREE.MeshStandardMaterial({color:LOOK.scarfStripe,roughness:.9});
 const np=neck.getWorldPosition(new THREE.Vector3());
 const bodyW=sb.max.x-sb.min.x;
 const scarf=new THREE.Group();
 const roll=new THREE.Mesh(new THREE.TorusGeometry(bodyW*.2,bodyW*.075,10,24),scarfMat);roll.rotation.x=Math.PI/2;scarf.add(roll);
 const tail=new THREE.Mesh(new THREE.BoxGeometry(bodyW*.13,bodyW*.36,bodyW*.05),scarfMat);tail.position.set(bodyW*.08,-bodyW*.2,bodyW*.2);tail.rotation.z=.12;scarf.add(tail);
 for(const k of [0,1]){const st=new THREE.Mesh(new THREE.BoxGeometry(bodyW*.135,bodyW*.03,bodyW*.055),stripeMat);st.position.set(bodyW*.08+(-.0)*k,-bodyW*(.28+k*.07),bodyW*.2);st.rotation.z=.12;scarf.add(st)}
 scarf.position.copy(np).add(new THREE.Vector3(0,bodyW*.02,0));
 neck.attach(scarf);

 for(const m of [...meshesOf(body),glasses,scarf])m.traverse?.(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});

 /* scale to game height: the doorways are about 1.2 units tall */
 const k=height/(sb.max.y-sb.min.y);
 const group=new THREE.Group();body.scale.setScalar(k);group.add(body);
 const mixer=new THREE.AnimationMixer(body);
 const actions={};for(const clip of fresh.animations)actions[clip.name]=mixer.clipAction(clip);
 actions.Idle?.play();
 return {group,mixer,actions,body};
}

/* ---------- Kirill painted: the likeness sheet's four poses as lit, bulged cards ----------
   Each pose is a dense plane pushed forward by a rounded depth map, lit through a normal map, so the sunset shades one
   side, rims the edge and throws a real silhouette shadow. The card turns to face the camera, and the pose shown
   depends on which way Kirill faces relative to the camera (front-left, front-right, back-left, back-right). */
const TL=new THREE.TextureLoader();
/* drop the triangles that lie wholly outside the painted figure, so passes that ignore alpha (ambient occlusion) see his outline, not a box */
function trimToSilhouette(geo,image){
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const g=c.getContext('2d');g.drawImage(image,0,0);
 const A=g.getImageData(0,0,c.width,c.height).data,uv=geo.attributes.uv;
 const solid=i=>{const u=uv.getX(i),v=uv.getY(i);let hit=false;   /* look in a small neighbourhood so edges keep their triangles */
  for(const du of [-2,0,2])for(const dv of [-2,0,2]){const x=Math.min(c.width-1,Math.max(0,Math.round(u*(c.width-1))+du)),y=Math.min(c.height-1,Math.max(0,Math.round((1-v)*(c.height-1))+dv));if(A[(y*c.width+x)*4+3]>40)hit=true}
  return hit};
 const keep=uv.count,ok=new Uint8Array(keep);for(let i=0;i<keep;i++)ok[i]=solid(i);
 const idx=geo.index.array,out=[];for(let t=0;t<idx.length;t+=3)if(ok[idx[t]]||ok[idx[t+1]]||ok[idx[t+2]])out.push(idx[t],idx[t+1],idx[t+2]);
 geo.setIndex(out);return geo;
}
const texCache=new Map();
const tx=(f,srgb)=>{if(!texCache.has(f))texCache.set(f,TL.loadAsync('sprites/'+f).then(t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}));return texCache.get(f)};
const geoCache=new Map();
/* scarf: a colour for an expert wizard's scarf; null keeps Kirill's own blue */
/* who: 'kirill', 'morgan' or 'priya' (each cut from its painted sheet by tools/make_kirill_cards.py) */
const metaP={};
export async function makeKirillPainted({height=1.45,sun=null,scarf=null,who='kirill'}={}){
 const meta=await (metaP[who]||=fetch(`sprites/${who}3d.json`).then(r=>r.json()));
 const group=new THREE.Group(),pivot=new THREE.Group(),shadowPivot=new THREE.Group();group.add(pivot,shadowPivot);
 const time={value:0},walkU={value:0},stepU={value:0},dirU={value:0};
 const views={};
 for(const v of ['dl','dr','ul','ur']){
  const m=meta[v],[map,nrm,dep,msk]=await Promise.all([tx(`${who}3d_${v}.png`,true),tx(`${who}3d_${v}_n.png`),tx(`${who}3d_${v}_d.png`),tx(`${who}3d_${v}_m.png`)]);
  const W=height*m.w/m.h,thick=W*.2;
  const gk=who+v+height;if(!geoCache.has(gk)){const g0=trimToSilhouette(new THREE.PlaneGeometry(W,height,90,260),map.image);g0.translate((.5-m.footX)*W,height/2-m.footY*height,0);geoCache.set(gk,g0)}
  const geo=geoCache.get(gk);
  const mat=new THREE.MeshStandardMaterial({map,normalMap:nrm,normalScale:new THREE.Vector2(.8,.8),displacementMap:dep,displacementScale:thick,
   alphaTest:.5,roughness:.78,metalness:0,side:THREE.DoubleSide});
  /* the robe hem sways a little, more the lower it is; the painting's own colour is kept, with a warm sunset rim */
  const sway=`#include <displacementmap_vertex>
   float hem=clamp(1.-vMapUv.y*2.4,0.,1.);hem*=hem;
   transformed.x+=sin(uTime*(1.7+uWalk*6.)+vMapUv.y*5.)*(.018+uWalk*.03)*hem*${height.toFixed(2)};
   transformed.z+=cos(uTime*1.3+vMapUv.x*4.)*.012*hem*${height.toFixed(2)};
   /* walking legs: below the knee, the left and right halves of the figure step in turn. Each foot lifts and
      swings forward (along the screen direction he walks), blended smoothly across the middle of the robe. */
   {float H=${height.toFixed(3)};float legW=smoothstep(H*.4,0.,position.y);
    float rightSide=smoothstep(-.035*H,.035*H,position.x);
    float phL=uStep,phR=uStep+3.14159;
    float liftL=max(0.,sin(phL)),liftR=max(0.,sin(phR));
    float lift=mix(liftL,liftR,rightSide)*.15*H*legW;
    /* seen from the front the feet also part and close a little, so the steps read even walking toward the camera */
    float stride=mix(cos(phL),cos(phR),rightSide)*.13*H*legW*uDir;
    float scissor=mix(-sin(phL),sin(phR),rightSide)*.035*H*legW*(1.-abs(uDir));
    transformed.y+=lift*uWalk;transformed.x+=(scissor-stride)*uWalk;}`;
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uTime=time;sh.uniforms.uWalk=walkU;sh.uniforms.uStep=stepU;sh.uniforms.uDir=dirU;sh.uniforms.uMask={value:msk};sh.uniforms.uScarf={value:new THREE.Color(scarf||'#000')};sh.uniforms.uUseScarf={value:scarf?1:0};
   /* recolour the scarf: keep the painted light and shade, swap the hue */
   sh.fragmentShader='uniform sampler2D uMask;uniform vec3 uScarf;uniform float uUseScarf;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    {float sm=texture2D(uMask,vMapUv).r*uUseScarf;float l=dot(diffuseColor.rgb,vec3(.299,.587,.114));
     diffuseColor.rgb=mix(diffuseColor.rgb,uScarf*clamp(l*3.2,0.,1.6),sm);}`);
   sh.vertexShader='uniform float uTime;uniform float uWalk;uniform float uStep;uniform float uDir;\n'+sh.vertexShader.replace('#include <displacementmap_vertex>',sway);
   sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
    float rimF=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.6);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseColor.rgb*1.1,.45)+vec3(1.,.62,.32)*rimF*.5;`);
  };
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;mesh.castShadow=false;
  mesh.position.z=-thick*.5;mesh.visible=false;pivot.add(mesh);
  /* shadow caster: the same silhouette, invisible, always turned to face the sun so the shadow is his full outline */
  const sm=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  sm.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.5});
  sm.castShadow=true;sm.visible=false;sm.userData.shadowOnly=true;shadowPivot.add(sm);
  views[v]={mesh,sm};
 }
 /* soft contact shadow so the feet sit on the ground */
 const sc=document.createElement('canvas');sc.width=sc.height=128;const sg=sc.getContext('2d');const gr=sg.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'rgba(30,18,8,.5)');gr.addColorStop(.6,'rgba(30,18,8,.18)');gr.addColorStop(1,'rgba(30,18,8,0)');sg.fillStyle=gr;sg.fillRect(0,0,128,128);
 const blob=new THREE.Mesh(new THREE.PlaneGeometry(height*.52,height*.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));
 blob.rotation.x=-Math.PI/2;blob.position.y=.025;group.add(blob);

 let facing=0,breath=Math.random()*6,step=0,walk=0;
 /* call every frame: camPos is the camera's world position */
 const update=(dt,camPos)=>{
  time.value+=dt;
  const toCam=Math.atan2(camPos.x-group.position.x,camPos.z-group.position.z);
  pivot.rotation.y=toCam-group.rotation.y;
  if(sun){const d=sun.position.clone().sub(sun.target.position);shadowPivot.rotation.y=Math.atan2(d.x,d.z)-group.rotation.y}
  /* angle of Kirill's facing seen from the camera: 0 means looking straight at it */
  let rel=facing-toCam;rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  /* walking across the screen shows a front pose (his face), until he is clearly heading away */
  const v=Math.abs(rel)<Math.PI/2+.4?(rel>0?'dr':'dl'):(rel>0?'ur':'ul');
  for(const k in views){views[k].mesh.visible=views[k].sm.visible=k===v}
  /* lean the card back toward a high camera (pivoting at the feet), so he isn't squashed when seen from above */
  const pitch=Math.atan2(camPos.y-group.position.y-height*.5,Math.hypot(camPos.x-group.position.x,camPos.z-group.position.z));
  pivot.rotation.x=-Math.max(0,pitch)*.45;
  pivot.rotation.order='YXZ';
  breath+=dt*1.9;pivot.scale.set(1+Math.sin(breath)*.006,1+Math.sin(breath)*.012,1);
  /* walking: a step bob and a side-to-side rock, eased in and out with speed */
  walk+=((speed>0?1:0)-walk)*Math.min(1,dt*8);walkU.value=walk;
  const before=Math.sin(step);
  step+=dt*speed*2.6;stepU.value=step;
  /* which way he walks across the screen: +1 to the right, -1 to the left, 0 straight toward or away */
  dirU.value+=(Math.sin(rel)-dirU.value)*Math.min(1,dt*10);
  /* the body rises as each leg passes under it, rocks slightly, and leans into the walk */
  pivot.position.y=Math.abs(Math.cos(step))*.065*height*walk;
  pivot.rotation.z=Math.sin(step)*.045*walk-dirU.value*.08*walk;
  /* a foot lands each time the stride crosses over */
  if(walk>.5&&Math.sign(before)!==Math.sign(Math.sin(step))&&api.onStep)api.onStep(Math.sin(step)>0?-1:1);
 };
 let speed=0;
 const api={group,update,views,setFacing:a=>{facing=a},getFacing:()=>facing,setSpeed:v=>{speed=v},onStep:null};
 return api;
}
