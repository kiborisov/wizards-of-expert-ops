/* Christmas in the village: a lit tree on the courtyard dais, string lights along each hall's front eave,
   a wreath over every door, snow on the roofs and gently falling snow. The Murk has dimmed the lights;
   they come up brighter as the charm light grows, and blaze after the finale. */
import * as THREE from 'three';

const rand=(a,b)=>a+Math.random()*(b-a);
const BULBS=['#ffcf6a','#ff5a4a','#7bd96a','#ffe9b8','#6ab8ff'];

/* one shared set of bulbs (instanced), so a few hundred lights cost one draw call */
function bulbs(scene,points,size=.055){
 const geo=new THREE.SphereGeometry(size,8,6),mat=new THREE.MeshBasicMaterial({toneMapped:false});
 const m=new THREE.InstancedMesh(geo,mat,points.length);const M=new THREE.Matrix4(),c=new THREE.Color();
 const base=[];
 points.forEach(([p,col],i)=>{M.makeTranslation(p.x,p.y,p.z);m.setMatrixAt(i,M);c.set(col);base.push(c.clone());m.setColorAt(i,c)});
 scene.add(m);
 const ph=points.map(()=>Math.random()*6.3);
 const rb=new THREE.Color();
 return {mesh:m,update(t,glow,magic=0){for(let i=0;i<base.length;i++){const k=glow*(.75+.25*Math.sin(t*2.2+ph[i]));c.copy(base[i]).multiplyScalar(k);
   /* magic: a rainbow that chases along the string */
   if(magic>0){rb.setHSL(((i/base.length)*3-t*1.5)%1+1,1,.55).multiplyScalar(1.8);c.lerp(rb,magic)}
   m.setColorAt(i,c)}m.instanceColor.needsUpdate=true}};
}

/* a sagging wire of lights between two points */
function garland(a,b,sag,step,out){
 const n=Math.max(2,Math.round(a.distanceTo(b)/step));
 for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=Math.sin(t*Math.PI)*sag;out.push([p,BULBS[i%BULBS.length]])}
}

export function makeChristmas(scene,{halls,HALLS}){
 const lights=[];
 /* ---- the tree, on the dais in the middle of the courtyard ---- */
 const tree=new THREE.Group();tree.position.set(0,.16,0);scene.add(tree);
 const needle=new THREE.MeshStandardMaterial({color:'#2f6a3a',roughness:.9,flatShading:true});
 const tiers=[[1.25,1.1,0.35],[1.02,1.0,1.05],[.8,.9,1.7],[.56,.8,2.3],[.32,.65,2.85]];
 for(const [r,h,y] of tiers){
  const cone=new THREE.Mesh(new THREE.ConeGeometry(r,h,14,2),needle);cone.position.y=y+h/2;cone.castShadow=true;cone.receiveShadow=true;
  /* snow on the tips: lighten the upper faces */
  const pos=cone.geometry.attributes.position,col=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const yy=pos.getY(i)/h+.5,k=yy>.15&&yy<.6&&i%3===0?.55:0;col.set([1-k*.2+k,1-k*.1+k*.9,1+k],i*3)}
  needle.vertexColors=true;cone.geometry.setAttribute('color',new THREE.BufferAttribute(col.map(v=>Math.min(1,v)),3));tree.add(cone)}
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,.45,10),new THREE.MeshStandardMaterial({color:'#6b4226',roughness:1}));trunk.position.y=.2;tree.add(trunk);
 /* baubles */
 const baubleCols=['#d8342c','#e8b84a','#c7cbd6','#2e6bd1'];
 for(let i=0;i<34;i++){const a=i*2.39,ty=.45+i/34*2.55,r=1.18*(1-(ty-.3)/2.9)+.04;
  const b=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),new THREE.MeshStandardMaterial({color:baubleCols[i%4],metalness:.6,roughness:.25}));
  b.position.set(Math.cos(a)*r,ty+.16,Math.sin(a)*r);b.castShadow=true;tree.add(b)}
 /* a spiral of lights */
 const treeLights=[];
 for(let i=0;i<120;i++){const k=i/120,a=k*Math.PI*2*6.5,ty=.4+k*2.75,r=1.22*(1-(ty-.3)/2.95)+.06;treeLights.push([new THREE.Vector3(Math.cos(a)*r,ty+.16,Math.sin(a)*r),BULBS[i%BULBS.length]])}
 const tl=bulbs(tree,treeLights,.045);lights.push(tl);const treeBulbs=tl;
 /* the star */
 const starShape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.11:.27;starShape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}starShape.closePath();
 const starMat=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd76a').multiplyScalar(2),toneMapped:false});
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}),starMat);star.position.y=3.72;tree.add(star);
 const starLight=new THREE.PointLight('#ffd38a',4,9,1.6);starLight.position.y=3.6;tree.add(starLight);
 /* presents */
 const giftCols=[['#c8322c','#f2d27a'],['#2e7d4f','#f4efe4'],['#3a5fc8','#f2d27a'],['#f2efe6','#c8322c'],['#8a3ac8','#f2d27a']];
 const gifts=[];
 for(let i=0;i<7;i++){const [bc,rc]=giftCols[i%5],w=rand(.22,.36),h=rand(.18,.3),a=i/7*Math.PI*2+.3,r=rand(1.05,1.35);
  const gg=new THREE.Group();gg.position.set(Math.cos(a)*r,.16+h/2,Math.sin(a)*r);gg.rotation.y=rand(0,3);
  const box=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshStandardMaterial({color:bc,roughness:.7}));box.castShadow=true;gg.add(box);
  const rib=new THREE.MeshStandardMaterial({color:rc,roughness:.5});
  gg.add(new THREE.Mesh(new THREE.BoxGeometry(w+.01,h+.01,.05),rib),new THREE.Mesh(new THREE.BoxGeometry(.05,h+.01,w+.01),rib));
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.05,.018,6,12),rib);bow.position.y=h/2+.03;gg.add(bow);
  gg.userData.y=gg.position.y;gifts.push(gg);scene.add(gg)}

 /* ---- string lights along each hall's front eave, and a wreath over the door ---- */
 const eave=[];
 const wreathMat=new THREE.MeshStandardMaterial({color:'#2f6a3a',roughness:.9,flatShading:true}),bowMat=new THREE.MeshStandardMaterial({color:'#c8322c',roughness:.6});
 for(const h of HALLS){const g=halls[h.id];if(!g)continue;
  const W=h.W,D=h.D,F=h.F,y=3*F-.1,z=D/2+.22;
  /* points in the hall's own metres, then into the world */
  const L=(x,yy,zz)=>g.localToWorld(new THREE.Vector3(x,yy,zz));
  g.updateMatrixWorld(true);
  const segs=Math.max(2,Math.round(W/2));
  for(let s=0;s<segs;s++){const x0=-W/2+.1+s*(W-.2)/segs,x1=x0+(W-.2)/segs;garland(L(x0,y,z),L(x1,y,z),.12,.3,eave)}
  /* the wreath: a ring of greenery with a red bow and a few berries */
  const wr=new THREE.Group();const wp=L(0,2.62,D/2+.16);wr.position.copy(wp);wr.rotation.y=g.rotation.y;scene.add(wr);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.07,8,18),wreathMat);ring.castShadow=true;wr.add(ring);
  const bow=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),bowMat);bow.position.set(0,-.17,.06);wr.add(bow);
  for(const sd of [-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.09,.06,.02),bowMat);l.position.set(sd*.07,-.17,.06);l.rotation.z=sd*.4;wr.add(l)}
  for(let k=0;k<6;k++){const a=k/6*6.28+.4,b=new THREE.Mesh(new THREE.SphereGeometry(.022,6,5),new THREE.MeshBasicMaterial({color:new THREE.Color('#ff3a2a').multiplyScalar(1.4)}));b.position.set(Math.cos(a)*.17,Math.sin(a)*.17,.07);wr.add(b)}
 }
 const el=bulbs(scene,eave,.05);lights.push(el);

 /* ---- falling snow, in a box that travels with the camera's focus ---- */
 const N=700,BOX=new THREE.Vector3(34,14,34);
 const sp=new Float32Array(N*3),flakes=[];
 for(let i=0;i<N;i++)flakes.push({x:rand(-.5,.5)*BOX.x,y:rand(0,BOX.y),z:rand(-.5,.5)*BOX.z,v:rand(.5,1),ph:rand(0,6.3)});
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
 const snowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600}},
  vertexShader:'uniform float scale;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,.07*scale/-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d);if(a<.02)discard;gl_FragColor=vec4(1.,.99,.97,a*.9);}'});
 const snow=new THREE.Points(sg,snowMat);snow.frustumCulled=false;scene.add(snow);

 let t=0,magicT=-1;
 return {tree,
  /* tap the tree: the star flares and spins, the lights run a rainbow, the presents hop */
  magic(){magicT=0},
  starPos:()=>star.getWorldPosition(new THREE.Vector3()),
  setPixelScale(h){snowMat.uniforms.scale.value=h*.9},
  /* glow: 0..1, how lit the village is (the charm light); dawn: the finale's afterglow */
  update(dt,focus,glow=.5,dawn=0){t+=dt;
   let mg=0;if(magicT>=0){magicT+=dt;mg=magicT<.3?magicT/.3:Math.max(0,1-(magicT-3.2)/1.2);if(magicT>4.4)magicT=-1}
   const k=.55+glow*.9+dawn*.8;for(const l of lights)l.update(t,k*2.2,l===treeBulbs?mg:mg*.6);
   starMat.color.set('#ffd76a').multiplyScalar(1.2+glow*1.4+dawn*2+.3*Math.sin(t*3)+mg*1.2);starLight.intensity=2+glow*4+dawn*6+mg*3;
   star.rotation.y=t*.6+(magicT>=0?magicT*magicT*3:0);star.scale.setScalar(1+mg*.6*(1+.15*Math.sin(t*14)));
   gifts.forEach((g,i)=>{g.position.y=g.userData.y+(mg>0?Math.max(0,Math.sin(magicT*9-i*.9))*.22*mg:0)});
   for(let i=0;i<N;i++){const f=flakes[i];f.y-=dt*f.v*.9;if(f.y<0)f.y+=BOX.y;
    const x=f.x+Math.sin(t*.8+f.ph)*.35,z=f.z+Math.cos(t*.6+f.ph)*.35;
    /* wrap around the focus point so the snow always surrounds the view */
    const wx=((x-focus.x)%BOX.x+BOX.x*1.5)%BOX.x-BOX.x/2+focus.x,wz=((z-focus.z)%BOX.z+BOX.z*1.5)%BOX.z-BOX.z/2+focus.z;
    sp[i*3]=wx;sp[i*3+1]=f.y;sp[i*3+2]=wz}
   sg.attributes.position.needsUpdate=true}
 };
}

/* snow lying on the roofs: whiten the upward-facing parts of the tile material */
export function snowOnRoofs(material){
 if(material.userData.snowy)return;material.userData.snowy=true;
 material.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWN;').replace('#include <map_fragment>',`#include <map_fragment>
   {float up=smoothstep(.35,.75,vWN.y);float l=dot(diffuseColor.rgb,vec3(.333));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.)*(.8+l*.4),up*.82);}`);
 };
 material.needsUpdate=true;
}
