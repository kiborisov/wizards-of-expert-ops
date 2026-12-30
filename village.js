/* The village layout: where every hall, path, tree and lantern stands, plus the land around it.
   x runs east, z runs south (toward the camera). The courtyard fountain is at (0,0). */
import * as THREE from 'three';
import {place,town,nature} from './scene.js';
import {mkHall,mkTower} from './mk.js';
import {mergeGeometries} from './lib/utils/BufferGeometryUtils.js';

/* seeded random, so the village looks the same on every visit */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* halls are Quaternius MegaKit buildings: W x D metres (D is the roof span), F floors, scaled by K into world units.
   hx/hz: half the footprint in world units, after turning to face the courtyard. */
export const K=.52;
export const YARD=3.6;
/* bush positions near the centre, filled by buildVillage: fireflies gather here */
export const PLANTS=[];
export const HALLS=[
 {id:'source', name:'Outreach Post', x:-8,  z:-5.6,W:10,D:6,F:2,face:'s',roof:null,     tower:{dx:-3.2,dz:-.5,F:4,roof:null}},
 {id:'vet',    name:'Registry Hall', x:8.6, z:-6,  W:14,D:6,F:2,face:'s',roof:'slate',  tower:{dx:4.5,dz:-.5,F:5,roof:'slate'}},
 {id:'onboard',name:'Contract House',x:9.4, z:4,   W:10,D:6,F:2,face:'w',roof:'gold'},
 {id:'review', name:'Review Lab',    x:-9.4,z:4,   W:10,D:6,F:2,face:'e',roof:'purple', tower:{dx:-2.2,dz:-2.2,F:4,roof:'purple'}},
 {id:'boss',   name:'Observatory',   x:0,   z:-7,  W:6, D:4,F:1,face:'s',roof:'copper', chimney:false}
].map(h=>{const ns=h.face==='s'||h.face==='n';return {...h,hx:(ns?h.W:h.D)*K/2,hz:(ns?h.D:h.W)*K/2}});
export const TOWER={x:0,z:-9.2,F:5,roof:'copper'};
const LAKE={x:-22,z:-21,r:9};

/* ---------- the land: flat where the village stands, rolling hills and a lake around it ---------- */
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
const vnoise=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 return (hash(xi,zi)*(1-u)+hash(xi+1,zi)*u)*(1-v)+(hash(xi,zi+1)*(1-u)+hash(xi+1,zi+1)*u)*v};
const fbm=(x,z)=>vnoise(x,z)*.55+vnoise(x*2.1,z*2.1)*.3+vnoise(x*4.3,z*4.3)*.15;
const sstep=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};
export function height(x,z){
 const r=Math.hypot(x/1.15,z+1);
 const north=z<0?1:.35+.65*sstep(30,10,z);           /* lower hills in the foreground, so they never block the view */
 let h=sstep(15,30,r)*(1.2+4.2*fbm(x*.05+3,z*.05+7))*north;
 const dl=Math.hypot(x-LAKE.x,z-LAKE.z);
 h=h*sstep(LAKE.r-1,LAKE.r+7,dl)-1.6*sstep(LAKE.r+1.5,LAKE.r-3,dl);
 return h;
}

function groundTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 g.fillStyle='#6a9e46';g.fillRect(0,0,512,512);
 for(let i=0;i<1400;i++){
  const x=rnd()*512,y=rnd()*512,r=4+rnd()*26;
  g.fillStyle=rnd()<.45?'rgba(70,130,52,.28)':rnd()<.5?'rgba(150,196,92,.22)':'rgba(52,108,48,.22)';
  g.beginPath();g.ellipse(x,y,r,r*.7,rnd()*3,0,7);g.fill();
 }
 /* tiny blade strokes for close-up texture */
 for(let i=0;i<5000;i++){const x=rnd()*512,y=rnd()*512;g.strokeStyle=rnd()<.5?'rgba(70,140,60,.25)':'rgba(190,230,140,.25)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*3,y-3-rnd()*4);g.stroke()}
 /* Christmas: a light, uneven snow cover with grass showing through */
 for(let i=0;i<900;i++){const x=rnd()*512,y=rnd()*512,r=6+rnd()*30;g.fillStyle=`rgba(${240+rnd()*12|0},${244+rnd()*10|0},255,${.25+rnd()*.35})`;
  for(const [ox,oy] of [[0,0],[512,0],[-512,0],[0,512],[0,-512]]){g.beginPath();g.ellipse(x+ox,y+oy,r,r*.65,rnd()*3,0,7);g.fill()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(26,26);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}

function buildGround(scene){
 const N=180,SZ=200,geo=new THREE.PlaneGeometry(SZ,SZ,N,N);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,col=new Float32Array(pos.count*3),c=new THREE.Color();
 const sand=new THREE.Color('#e8d0a0'),low=new THREE.Color('#ffffff'),high=new THREE.Color('#e6d9a0');
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),h=height(x,z);pos.setY(i,h);
  c.copy(low).lerp(high,Math.min(1,Math.max(0,h/5)));
  if(h<.05&&Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+3)c.lerp(sand,sstep(.05,-.45,h));
  col.set([c.r,c.g,c.b],i*3);
 }
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:groundTexture(),vertexColors:true,roughness:1}));
 m.receiveShadow=true;scene.add(m);

 /* the lake */
 const water=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r+2,64),new THREE.MeshStandardMaterial({color:'#4fa9d2',roughness:.08,metalness:0,transparent:true,opacity:.88,envMapIntensity:1.6}));
 water.rotation.x=-Math.PI/2;water.position.set(LAKE.x,-.45,LAKE.z);water.receiveShadow=true;scene.add(water);
 water.name='water';

 /* far mountains: soft low-poly peaks that fade into the haze */
 const mm=new THREE.MeshStandardMaterial({color:'#9db3c4',roughness:1,flatShading:true});
 const snow=new THREE.MeshStandardMaterial({color:'#f4f1ea',roughness:1,flatShading:true});
 for(let k=0;k<16;k++){
  const a=Math.PI*(1.08+k/15*.84)+(rnd()-.5)*.12,r=82+rnd()*22,hgt=16+rnd()*20,wid=16+rnd()*14;
  const geo=new THREE.ConeGeometry(wid,hgt,7,3);const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<hgt/2-.01){p.setX(i,p.getX(i)*(.85+rnd()*.3));p.setZ(i,p.getZ(i)*(.85+rnd()*.3));p.setY(i,y+(rnd()-.5)*2)}}
  geo.computeVertexNormals();
  const pk=new THREE.Mesh(geo,mm);pk.position.set(Math.cos(a)*r*1.3,hgt/2-3,Math.sin(a)*r);pk.rotation.y=rnd()*6;scene.add(pk);
  if(hgt>26){const cap=new THREE.Mesh(new THREE.ConeGeometry(wid*.28,hgt*.26,7),snow);cap.position.set(0,hgt*.38,0);pk.add(cap)}
 }
}

/* ---------- sky: a gradient dome, warm at the horizon, glowing toward the sun ---------- */
export function buildSky(scene,sunDir){
 const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{sun:{value:sunDir.clone().normalize()}},
  vertexShader:'varying vec3 vd;void main(){vd=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vd;uniform vec3 sun;
   void main(){float h=max(vd.y,0.);
    vec3 top=vec3(.42,.66,.90),mid=vec3(.80,.86,.92),hor=vec3(1.,.86,.66);
    vec3 c=mix(hor,mid,smoothstep(0.,.18,h));c=mix(c,top,smoothstep(.18,.7,h));
    float s=max(dot(vd,sun),0.);c+=vec3(1.,.72,.42)*pow(s,8.)*.45+vec3(1.,.9,.7)*pow(s,200.)*.8;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),mat);sky.renderOrder=-1;scene.add(sky);return sky;
}

/* ---------- cobbles ---------- */
function cobble(g,x,y,w,h,rot){
 const v=196+rnd()*36|0;
 g.save();g.translate(x,y);g.rotate(rot);
 g.fillStyle=`rgb(${v},${v-26},${v-62})`;g.beginPath();g.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.35);g.fill();
 g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(-w/2+2,-h/2+2,w*.6,h*.32,4);g.fill();
 g.fillStyle='rgba(60,40,20,.10)';g.beginPath();g.roundRect(-w/2+2,h/2-h*.28,w-4,h*.24,4);g.fill();
 g.restore();
}
/* the courtyard: rings of cobbles, a kerb, and an eight-point star inlaid around the fountain */
function yardTexture(){
 const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),C=S/2;
 g.fillStyle='#8f7656';g.fillRect(0,0,S,S);
 const R=C*YARD/(YARD+.3);
 for(let r=60;r<R-8;r+=19){const n=Math.round(2*Math.PI*r/22);const off=rnd()*6;
  for(let k=0;k<n;k++){const a=(k+off)/n*Math.PI*2;cobble(g,C+Math.cos(a)*r,C+Math.sin(a)*r,19,16,a+Math.PI/2)}}
 /* kerb: long dressed stones */
 for(let k=0;k<72;k++){const a=k/72*Math.PI*2;g.save();g.translate(C+Math.cos(a)*(R+18),C+Math.sin(a)*(R+18));g.rotate(a+Math.PI/2);
  const v=176+rnd()*22|0;g.fillStyle=`rgb(${v},${v-30},${v-70})`;g.beginPath();g.roundRect(-21,-12,42,24,5);g.fill();g.restore()}
 /* brass rings around the medallion dais */
 g.strokeStyle='rgba(214,170,88,.95)';g.lineWidth=7;g.beginPath();g.arc(C,C,R*.62,0,7);g.stroke();
 g.lineWidth=3;g.beginPath();g.arc(C,C,R*.67,0,7);g.stroke();
 /* keep the outside transparent so the disc has a round edge */
 g.globalCompositeOperation='destination-in';g.beginPath();g.arc(C,C,R+31,0,7);g.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
/* the compass rose: navy enamel, brass rings and points, faint blue light in the grooves */
function medallionTexture(glow=false){
 const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),C=S/2;
 const fillRing=(r,col)=>{g.fillStyle=col;g.beginPath();g.arc(C,C,r,0,7);g.fill()};
 if(glow){g.fillStyle='#000';g.fillRect(0,0,S,S)}
 else{fillRing(C,'#c9a06a');fillRing(C*.93,'#b88b52');fillRing(C*.88,'#1d2f57');
  const gr=g.createRadialGradient(C,C,0,C,C,C*.88);gr.addColorStop(0,'#2d4d86');gr.addColorStop(1,'#16264a');fillRing(C*.86,gr)}
 const ring=(r,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(C,C,r,0,7);g.stroke()};
 const brass=glow?'#000':'#d9ad5c';
 ring(C*.84,10,brass);ring(C*.62,6,brass);ring(C*.3,8,brass);
 if(glow){ring(C*.73,14,'#5aa8ff');ring(C*.46,10,'#5aa8ff')}
 else{for(let k=0;k<48;k++){const a=k/48*Math.PI*2;g.strokeStyle=brass;g.lineWidth=k%4?3:6;g.beginPath();g.moveTo(C+Math.cos(a)*C*.76,C+Math.sin(a)*C*.76);g.lineTo(C+Math.cos(a)*C*.84,C+Math.sin(a)*C*.84);g.stroke()}}
 const point=(a,len,wid,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(C+Math.cos(a)*len,C+Math.sin(a)*len);g.lineTo(C+Math.cos(a+Math.PI/2)*wid,C+Math.sin(a+Math.PI/2)*wid);g.lineTo(C+Math.cos(a+Math.PI)*wid*.2,C+Math.sin(a+Math.PI)*wid*.2);g.lineTo(C+Math.cos(a-Math.PI/2)*wid,C+Math.sin(a-Math.PI/2)*wid);g.closePath();g.fill()};
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2-Math.PI/2;point(a,C*(k%2?.55:.8),C*(k%2?.07:.1),glow?'#000':(k%2?'#a8854a':'#e8bf6a'))}
 if(!glow){fillRing(C*.1,'#e8bf6a');fillRing(C*.05,'#1d2f57')}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
const medallionGlow=()=>medallionTexture(true);
/* a path tile: cobbles across the width, ragged grassy edges */
function pathTexture(){
 const W=256,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.fillStyle='#927a5a';g.fillRect(14,0,W-28,H);
 for(let y=0;y<H;y+=20)for(let x=(y/20%2)*11;x<W;x+=22)if(x>18&&x<W-18)cobble(g,x,y+10,19,16,(rnd()-.5)*.2);
 /* ragged edges: erase bites out of both sides */
 g.globalCompositeOperation='destination-out';
 for(let y=0;y<H;y+=6){for(const side of [0,1]){const w=8+rnd()*20;g.beginPath();g.ellipse(side?W:0,y,w,7,0,0,7);g.fill()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}

/* ---------- painted-style foliage: soft lumpy canopies, darker underneath, lit on top ---------- */
function lump(r,cx,cy,cz,sy=1){
 const g=new THREE.SphereGeometry(r,18,12),p=g.attributes.position,v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();
  const k=1+.16*(fbm(n.x*2.3+cx*3+5,n.z*2.3+n.y*1.7+cz*3)-.5)*2;v.multiplyScalar(k);v.y*=sy;p.setXYZ(i,v.x+cx,v.y+cy,v.z+cz)}
 return g;
}
function shadeCanopy(geo,bottom,top){
 geo.computeBoundingBox();const {min,max}=geo.boundingBox,p=geo.attributes.position,c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const t=(p.getY(i)-min.y)/(max.y-min.y||1);const k=bottom+(top-bottom)*Math.pow(t,.8);c.set([k,k*.98,k*.9],i*3)}
 geo.setAttribute('color',new THREE.BufferAttribute(c,3));geo.computeVertexNormals();return geo;
}
function canopy(kind){
 const parts=[];
 if(kind==='oak'){parts.push(lump(.95,0,2.05,0),lump(.72,.62,1.8,.2),lump(.7,-.58,1.85,-.15),lump(.66,.1,2.6,-.3),lump(.6,-.2,1.75,.55))}
 else if(kind==='tall'){parts.push(lump(.7,0,2.0,0,1.35),lump(.58,.3,2.75,.1,1.2),lump(.55,-.28,2.4,-.2,1.2),lump(.45,0,3.3,0))}
 else if(kind==='round'){parts.push(lump(1.05,0,1.95,0,.92),lump(.6,.55,2.4,.3),lump(.55,-.5,2.3,-.35))}
 else{parts.push(lump(.5,0,.42,0,.85),lump(.38,.38,.36,.12),lump(.36,-.34,.38,-.1),lump(.32,.05,.66,-.2))}   /* bush */
 const g=mergeGeometries(parts.map(p=>p.toNonIndexed?p.index?p:p:p));return shadeCanopy(g,kind==='bush'?.55:.5,1.12);
}
const trunkGeo=(()=>{const g=new THREE.CylinderGeometry(.09,.16,1.7,7);g.translate(0,.85,0);return g})();
const leafMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
const barkMat=new THREE.MeshStandardMaterial({color:'#6b4329',roughness:1});
function foliage(scene,kind,items,{trunk=kind!=='bush',shadow=true}={}){
 if(!items.length)return;
 const geo=canopy(kind),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sv=new THREE.Vector3(),pv=new THREE.Vector3(),c=new THREE.Color();
 const leaves=new THREE.InstancedMesh(geo,leafMat,items.length),wood=trunk?new THREE.InstancedMesh(trunkGeo,barkMat,items.length):null;
 items.forEach(([x,z,rot,s,col],i)=>{q.setFromEuler(e.set(0,rot,0));m4.compose(pv.set(x,height(x,z)-.05,z),q,sv.set(s,s*(.9+((i*7)%5)*.05),s));leaves.setMatrixAt(i,m4);wood&&wood.setMatrixAt(i,m4);leaves.setColorAt(i,c.set(col))});
 leaves.castShadow=shadow;leaves.receiveShadow=true;scene.add(leaves);
 if(wood){wood.castShadow=shadow;wood.receiveShadow=true;scene.add(wood)}
}

/* many copies of one small model as a single draw call per mesh */
async function scatter(scene,get,name,items,{shadow=false,tint=null,colors=null,colorOn=/^(grass|leafs)/}={}){
 if(!items.length)return;
 const src=await get(name);src.updateMatrixWorld(true);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sv=new THREE.Vector3(),pv=new THREE.Vector3();
 src.traverse(mesh=>{if(!mesh.isMesh)return;
  const leafy=[].concat(mesh.material).some(mt=>colorOn.test(mt.name));
  const mats=[].concat(mesh.material).map(mt=>{const c=mt.clone();c.metalness=0;
   if(mt.name==='woodBark')c.color.set('#7a4a2c');
   if(colorOn.test(mt.name))c.color.set(colors?'#ffffff':tint||(mt.name==='grass'?'#4f9a40':'#3a8a48'));return c});
  const im=new THREE.InstancedMesh(mesh.geometry,mats.length>1?mats:mats[0],items.length);
  const col=new THREE.Color();
  items.forEach(([x,z,rot,s],i)=>{q.setFromEuler(e.set(0,rot,0));m4.compose(pv.set(x,height(x,z),z),q,sv.setScalar(s));m4.multiply(mesh.matrixWorld);im.setMatrixAt(i,m4);
   if(colors&&leafy)im.setColorAt(i,col.set(colors[(hash(x,z)*colors.length)|0]))});
  im.castShadow=shadow;im.receiveShadow=true;scene.add(im);
 });
}

const hallDoors={};
export async function buildVillage(scene){
 const halls={},jobs=[];
 buildGround(scene);

 /* courtyard */
 const yard=new THREE.Mesh(new THREE.CircleGeometry(YARD+.3,96),new THREE.MeshStandardMaterial({map:yardTexture(),transparent:true,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2}));
 yard.rotation.x=-Math.PI/2;yard.position.y=.02;yard.receiveShadow=true;scene.add(yard);
 /* the compass medallion: a low stone dais with a blue and gold compass rose on top */
 const dais=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.85,.16,64),[new THREE.MeshStandardMaterial({color:'#c9a06a',roughness:.9}),new THREE.MeshStandardMaterial({map:medallionTexture(),roughness:.55,emissive:'#3a7bd5',emissiveMap:medallionGlow(),emissiveIntensity:1.4}),new THREE.MeshStandardMaterial({color:'#c9a06a'})]);
 dais.position.y=.08;dais.castShadow=dais.receiveShadow=true;scene.add(dais);

 /* halls and the observatory tower */
 for(const h of HALLS){
  jobs.push(mkHall(scene,{...h,K}).then(g=>{halls[h.id]=g;g.userData.name=h.name;g.userData.id=h.id;hallDoors[h.id]=g.userData.door}));
  if(h.tower)jobs.push(mkTower(scene,{x:h.x+h.tower.dx,z:h.z+h.tower.dz,F:h.tower.F,roof:h.tower.roof,K}));
 }
 jobs.push(mkTower(scene,{...TOWER,K}));
 await Promise.all(jobs);jobs.length=0;

 /* paths: cobbled strips from the courtyard rim to each door, bending once */
 const pt=pathTexture();
 const onPath=[];
 let lift=0;
 const strip=(ax,az,bx,bz)=>{lift+=.0006;
  const len=Math.hypot(bx-ax,bz-az),w=1.5;if(len<.05)return;
  const t=pt.clone();t.repeat.set(1,(len+w)/1.6);t.needsUpdate=true;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len+w),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1}));
  m.rotation.x=-Math.PI/2;m.rotation.z=Math.atan2(bx-ax,bz-az);
  m.position.set((ax+bx)/2,.008+lift,(az+bz)/2);m.receiveShadow=true;scene.add(m);
  onPath.push([ax,az,bx,bz]);
 };
 for(const h of HALLS){
  const d=hallDoors[h.id],a=Math.atan2(d.z,d.x),rim={x:Math.cos(a)*(YARD-.2),z:Math.sin(a)*(YARD-.2)};
  if(h.face==='s'||h.face==='n'){strip(d.x,d.z,d.x,rim.z);strip(d.x,rim.z,rim.x,rim.z)}
  else{strip(d.x,d.z,rim.x,d.z);strip(rim.x,d.z,rim.x,rim.z)}
 }
 strip(0,YARD-.2,0,30);   /* the road out of the village, toward the camera */
 const nearPath=(x,z,m)=>onPath.some(([ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L));return Math.hypot(x-ax-t*dx,z-az-t*dz)<m});

/* a warm glowing flame in a lantern's head */
 const flameGeo=new THREE.SphereGeometry(.075,10,8),flameMat=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffb45a').multiplyScalar(4)});
 /* each flame has its own material so it can flicker on its own (see fx.js) */
 const lamp=(x,z,rot,s)=>{jobs.push(place(scene,town,'lantern',x,0,z,rot,s));const f=new THREE.Mesh(flameGeo,flameMat.clone());f.position.set(x,1.36*s,z);f.scale.setScalar(s);f.userData.flame=true;scene.add(f)};
 /* lanterns: a ring round the courtyard, a pair at every door, a line down the road */
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2+Math.PI/8;lamp(Math.cos(a)*(YARD+.55),Math.sin(a)*(YARD+.55),-a,.85)}
 for(const h of HALLS){
  const d=hallDoors[h.id],ns=h.face==='s'||h.face==='n',out=h.face==='s'?1:h.face==='n'?-1:h.face==='e'?1:-1;
  for(const sd of [-1,1]){const x=d.x+(ns?sd*1.15:out*.35),z=d.z+(ns?out*.35:sd*1.15);lamp(x,z,0,.75)}
 }
 for(const z of [8,14]){lamp(-1.25,z,0,.85);lamp(1.25,z,0,.85)}

 /* market life on the courtyard rim, carts by the halls */
 jobs.push(place(scene,town,'stall-red',-3.5,0,3.5,Math.PI*0.8,1.1));
 jobs.push(place(scene,town,'stall-green',3.6,0,3.4,-Math.PI*0.8,1.1));
 jobs.push(place(scene,town,'stall-stool',-2.6,0,4.3,.4,1.1));
 jobs.push(place(scene,town,'cart',10.8,0,0,.5,1.1));
 jobs.push(place(scene,town,'cart-high',-11,0,-1.6,-.6,1.1));

 /* woods: groves of trees on the hills, a few lone trees inside the village */
 const free=(x,z,pad=0)=>{
  if(Math.hypot(x,z)<YARD+2.2+pad)return false;
  if(nearPath(x,z,1.6+pad))return false;
  for(const h of HALLS){if(Math.abs(x-h.x)<h.hx+1.5+pad&&Math.abs(z-h.z)<h.hz+1.7+pad)return false;
   if(h.tower&&Math.hypot(x-h.x-h.tower.dx,z-h.z-h.tower.dz)<2.4+pad)return false}
  if(Math.hypot(x-TOWER.x,z-TOWER.z)<2.6+pad)return false;
  if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+1.5)return false;
  return true};
 /* mostly soft round leafy trees, a few dark conifers, the odd autumn one */
 const LEAVES=['#4a7f35','#567f2f','#3d7034','#5f8f3a','#36652f','#4f8538','#466f31'],AUTUMN=['#c98a34','#b3672c','#d0a040'];
 const trees={oak:[],tall:[],round:[]},pines=[];
 const addTree=(x,z,s)=>{const p=rnd();
  if(p<.12){pines.push([x,z,rnd()*6.3,.95*s]);return}
  const kind=p<.55?'oak':p<.8?'round':'tall';
  trees[kind].push([x,z,rnd()*6.3,(.72+rnd()*.2)*s,rnd()<.07?AUTUMN[rnd()*3|0]:LEAVES[rnd()*LEAVES.length|0]])};
 const groves=[[-15,-12],[-6,-17],[6,-16],[15,-13],[20,-4],[-21,-5],[-17,8],[18,9],[-28,-14],[28,-16],[0,-22],[-11,-26],[12,-25],[24,-24],[-26,4],[26,3]];
 for(const [gx,gz] of groves){const n=5+rnd()*7|0;for(let k=0;k<n;k++){const a=rnd()*6.3,r=Math.sqrt(rnd())*5.2,x=gx+Math.cos(a)*r,z=gz+Math.sin(a)*r;if(free(x,z))addTree(x,z,.9+rnd()*.55)}}
 for(let k=0;k<110;k++){const x=(rnd()-.5)*110,z=-60+rnd()*58;if(Math.hypot(x,z)>32&&free(x,z))addTree(x,z,1+rnd()*.6)}
 for(const [x,z] of [[-4.6,-9.2],[4.6,-9.4],[-12.6,-.6],[12.6,-1],[-5.6,8.6],[5.8,8.8],[-12.6,9.5],[13,8]])addTree(x,z,1);
 for(const k in trees)foliage(scene,k,trees[k]);
 jobs.push(scatter(scene,town,'tree-high',pines,{shadow:true,colors:['#6f8f74','#7a9a7c'],colorOn:/./}));

 /* flowers and bushes in beds along each hall, grass tufts and stones in the fields */
 const FLOW=['flower_redA','flower_yellowA','flower_purpleA','flower_redB','flower_yellowB','flower_purpleB'];
 const beds={};const add=(n,x,z,s)=>(beds[n]=beds[n]||[]).push([x,z,rnd()*6.3,s]);
 const BUSH=['#3f7232','#4b7f36','#355f2e','#5a8a3c'],bushes=[];
 for(const h of HALLS){
  const hw=h.hx+.35,hd=h.hz+.35,d=hallDoors[h.id];
  for(let k=0;k<26;k++){
   const t=rnd(),side=rnd()*4|0;
   const x=h.x+(side<2?(t*2-1)*hw:(side===2?-hw:hw)),z=h.z+(side<2?(side?hd:-hd):(t*2-1)*hd);
   if(Math.hypot(x-d.x,z-d.z)<1.6)continue;
   if(rnd()<.25)bushes.push([x,z,rnd()*6,.7+rnd()*.4,BUSH[rnd()*BUSH.length|0]]);else add(FLOW[rnd()*FLOW.length|0],x,z,2+rnd()*.8);
  }
 }
 for(let k=0;k<1700;k++){
  const x=(rnd()-.5)*76,z=(rnd()-.5)*70-4;if(!free(x,z,-.8))continue;
  const p=rnd();
  if(p<.62)add(rnd()<.5?'grass':'grass_large',x,z,1.6+rnd()*1.2);
  else if(p<.82)add(FLOW[rnd()*FLOW.length|0],x,z,1.8+rnd());
  else if(p<.9)bushes.push([x,z,rnd()*6,.6+rnd()*.6,BUSH[rnd()*BUSH.length|0]]);
  else if(p<.915)add('rock_smallC',x,z,1.2+rnd()*.6);
  else add('mushroom_redGroup',x,z,1.8);
 }
 for(let k=0;k<10;k++){const a=rnd()*6.3,r=LAKE.r+.8+rnd()*1.2;add('rock_largeA',LAKE.x+Math.cos(a)*r,LAKE.z+Math.sin(a)*r,1.2+rnd()*.6)}
 for(const n in beds)jobs.push(scatter(scene,nature,n,beds[n],{shadow:/rock/.test(n)}));
 /* round bushes along the paths, as in a tended garden */
 for(let k=0;k<40;k++){const [ax,az,bx,bz]=onPath[rnd()*onPath.length|0],t=rnd(),dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1,side=rnd()<.5?-1:1;
  const x=ax+dx*t+(-dz/L)*side*(1.3+rnd()*.5),z=az+dz*t+(dx/L)*side*(1.3+rnd()*.5);if(Math.hypot(x,z)>YARD+1.3&&free(x,z,-.25))bushes.push([x,z,rnd()*6,.8+rnd()*.5,BUSH[rnd()*BUSH.length|0]])}
 foliage(scene,'bush',bushes);
 PLANTS.length=0;for(const [x,z] of bushes)if(Math.hypot(x,z)<14)PLANTS.push([x,z]);
 await Promise.all(jobs);
 return halls;
}
