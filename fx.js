/* Visual effects for the 3D village: particles, the objective beacon, the Murk, the spirit-animal charms,
   fireflies and flickering lanterns. Everything glowing uses colours above 1 so the bloom pass makes it shine. */
import * as THREE from 'three';

const rand=(a,b)=>a+Math.random()*(b-a);
const PAL=['#ffc94a','#ff7f61','#4aa3ff','#0f9d8a','#9a8cf0','#ff9ec7'];

/* ---------- particles: one pooled Points cloud per blend mode ---------- */
class Particles{
 constructor(scene,{max=900,additive=true,square=false}={}){
  this.max=max;this.n=0;this.items=[];
  const g=new THREE.BufferGeometry();
  this.pos=new Float32Array(max*3);this.col=new Float32Array(max*3);this.size=new Float32Array(max);this.alpha=new Float32Array(max);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color',new THREE.BufferAttribute(this.col,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('size',new THREE.BufferAttribute(this.size,1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('alpha',new THREE.BufferAttribute(this.alpha,1).setUsage(THREE.DynamicDrawUsage));
  this.geo=g;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
   uniforms:{scale:{value:600}},
   vertexShader:`attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vC;varying float vA;uniform float scale;
    void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying vec3 vC;varying float vA;
    void main(){vec2 p=gl_PointCoord-.5;float d=length(p);
     ${square?'float a=step(max(abs(p.x),abs(p.y)),.36);':'float a=smoothstep(.5,0.,d);a*=a;'}
     if(a<.01)discard;gl_FragColor=vec4(vC,a*vA);}`});
  this.mat=m;
  this.points=new THREE.Points(g,m);this.points.frustumCulled=false;this.points.renderOrder=5;scene.add(this.points);
 }
 add(p){if(this.items.length>=this.max)this.items.shift();this.items.push(p)}
 update(dt){
  const it=this.items;
  for(let i=it.length-1;i>=0;i--){const p=it[i];p.life+=dt;if(p.life>=p.max){it.splice(i,1);continue}
   p.vy+=p.g*dt;p.vx*=p.drag;p.vz*=p.drag;p.vy*=p.drag;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   if(p.floor!=null&&p.y<p.floor){p.y=p.floor;p.vy*=-.3;p.vx*=.6;p.vz*=.6}}
  for(let i=0;i<this.max;i++){
   const p=it[i];if(!p){this.alpha[i]=0;this.size[i]=0;continue}
   const k=p.life/p.max;
   this.pos.set([p.x,p.y,p.z],i*3);this.col.set([p.c.r,p.c.g,p.c.b],i*3);
   this.size[i]=p.s*(p.grow?1+k*p.grow:1);this.alpha[i]=(k<.15?k/.15:1)*(1-k)**(p.fade||1);
  }
  for(const a of ['position','color','size','alpha'])this.geo.attributes[a].needsUpdate=true;
 }
}

export class FX{
 constructor(scene,camera){
  this.scene=scene;this.camera=camera;this.t=0;
  this.light=new Particles(scene,{max:1400,additive:true});
  this.dark=new Particles(scene,{max:400,additive:false});
  this.confetti=new Particles(scene,{max:500,additive:false,square:true});
  this.shake=0;
 }
 setPixelScale(h){for(const p of [this.light,this.dark,this.confetti])p.mat.uniforms.scale.value=h*.9}
 /* a burst of light: gold and white sparks */
 sparks(at,n=40,{color=null,speed=3,up=2.5,size=.16,life=1,dim=1}={}){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,e=rand(-.3,1),v=speed*rand(.3,1);
   const c=new THREE.Color(color||(Math.random()<.5?'#ffd77a':'#fff6dd')).multiplyScalar(rand(1.3,2.2)*dim);
   this.light.add({x:at.x,y:at.y,z:at.z,vx:Math.cos(a)*v*Math.cos(e),vy:Math.sin(e)*v+up*rand(.4,1),vz:Math.sin(a)*v*Math.cos(e),g:-3.2,drag:.985,life:0,max:life*rand(.6,1.2),s:size*rand(.6,1.3),c})}
 }
 /* a puff of murk: dark violet smoke that drifts up and spreads */
 gloom(at,n=24,spread=.6){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=rand(.3,1.2);
   this.dark.add({x:at.x+Math.cos(a)*spread*.3,y:at.y+rand(-.2,.3),z:at.z+Math.sin(a)*spread*.3,vx:Math.cos(a)*v,vy:rand(.4,1.4),vz:Math.sin(a)*v,g:-.2,drag:.97,life:0,max:rand(.9,1.6),
    s:rand(.35,.7),grow:1.4,fade:1.5,c:new THREE.Color(Math.random()<.5?'#3a3170':'#2a2458')})}
 }
 /* a small kick of snow where a foot lands */
 snowPuff(at,n=7){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=rand(.2,.6);
   this.dark.add({x:at.x,y:at.y+.03,z:at.z,vx:Math.cos(a)*v,vy:rand(.3,.8),vz:Math.sin(a)*v,g:-2.5,drag:.95,life:0,max:rand(.35,.6),s:rand(.06,.11),grow:.6,fade:1,c:new THREE.Color('#f4f7ff')})}
 }
 confettiBurst(at,n=120){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=rand(2,6.5);
   this.confetti.add({x:at.x,y:at.y,z:at.z,vx:Math.cos(a)*v,vy:rand(3,8),vz:Math.sin(a)*v,g:-6,drag:.98,life:0,max:rand(2.2,3.4),s:rand(.12,.2),floor:.03,c:new THREE.Color(PAL[i%PAL.length])})}
 }
 mote(at,{color='#ffe3a0',rise=1,size=.09,life=1.2,jitter=.2,v=null}={}){
  this.light.add({x:at.x+rand(-jitter,jitter),y:at.y,z:at.z+rand(-jitter,jitter),vx:v?v.x:rand(-.15,.15),vy:v?v.y:rise*rand(.6,1.2),vz:v?v.z:rand(-.15,.15),g:0,drag:.99,life:0,max:life*rand(.7,1.2),s:size*rand(.7,1.3),c:new THREE.Color(color).multiplyScalar(rand(1.1,1.8))})
 }
 update(dt){this.t+=dt;this.light.update(dt);this.dark.update(dt);this.confetti.update(dt);this.shake=Math.max(0,this.shake-dt*1.8)}
}

/* ---------- the objective beacon: a soft column of light and a turning ring at the next door ---------- */
export function makeBeacon(scene){
 const g=new THREE.Group();
 const beamMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  uniforms:{t:{value:0},col:{value:new THREE.Color('#ffcf6a').multiplyScalar(1.6)},on:{value:1}},
  vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:`uniform float t,on;uniform vec3 col;varying vec2 vUv;varying vec3 vN;varying vec3 vV;
   void main(){float edge=pow(1.-abs(dot(vN,vV)),1.5);float fade=pow(1.-vUv.y,1.6);
    float bands=.75+.25*sin(vUv.y*22.-t*3.);gl_FragColor=vec4(col*(.25+edge*.9)*fade*bands*on,1.);}`});
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.42,.55,7,32,1,true),beamMat);beam.position.y=3.5;g.add(beam);
 const ringMat=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd27a').multiplyScalar(2.2),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
 const ringShape=new THREE.Shape();ringShape.absarc(0,0,.75,0,Math.PI*2);const hole=new THREE.Path();hole.absarc(0,0,.66,0,Math.PI*2,true);ringShape.holes.push(hole);
 const ring=new THREE.Mesh(new THREE.ShapeGeometry(ringShape,48),ringMat);ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
 /* four small runes (diamonds) riding the ring */
 const runes=new THREE.Group();ring.add(runes);
 for(let k=0;k<4;k++){const d=new THREE.Mesh(new THREE.CircleGeometry(.09,4),ringMat);const a=k/4*Math.PI*2;d.position.set(Math.cos(a)*.95,Math.sin(a)*.95,0);runes.add(d)}
 g.visible=false;scene.add(g);
 let target=null,fadeIn=0;
 return {group:g,
  moveTo(p){target=p;g.position.set(p.x,0,p.z);g.visible=!!p;fadeIn=0},
  hide(){target=null;g.visible=false},
  update(dt,fx){if(!g.visible)return;fadeIn=Math.min(1,fadeIn+dt*1.5);beamMat.uniforms.t.value+=dt;beamMat.uniforms.on.value=fadeIn*(.85+.15*Math.sin(beamMat.uniforms.t.value*2.4));
   ring.rotation.z+=dt*.8;ring.scale.setScalar(1+.06*Math.sin(beamMat.uniforms.t.value*2.4));
   if(Math.random()<dt*14)fx.mote({x:g.position.x+rand(-.45,.45),y:.1,z:g.position.z+rand(-.45,.45)},{rise:1.6,life:1.6,jitter:0})}};
}

/* ---------- the Murk: a hooded wraith of tattered shadow that drinks the light. Cold eyes in an empty hood,
   a ragged cloak that ripples as it floats, sleeves reaching out, and dark wisps trailing from its hem. ---------- */
export function makeMurk(scene){
 const g=new THREE.Group(),body=new THREE.Group();g.add(body);
 const time={value:0},fade={value:1};
 const cloakMat=new THREE.MeshStandardMaterial({color:'#0f0d1c',roughness:.95,metalness:0,emissive:'#040309',side:THREE.DoubleSide,transparent:true});
 cloakMat.onBeforeCompile=sh=>{
  sh.uniforms.uT=time;sh.uniforms.uFade=fade;
  sh.vertexShader='uniform float uT;varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float low=clamp(1.-position.y/2.,0.,1.);float ang=atan(position.z,position.x);
   transformed.x+=sin(uT*2.1+ang*5.+position.y*3.)*.09*low*low;
   transformed.z+=cos(uT*1.7+ang*4.+position.y*2.5)*.09*low*low;
   transformed.y+=sin(uT*2.6+ang*7.)*.05*low;
   vP=position;`);
  sh.fragmentShader='uniform float uT;uniform float uFade;varying vec3 vP;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
   float ang=atan(vP.z,vP.x);float strip=floor((ang+3.1416)/6.2832*34.);
   float h=fract(sin(strip*91.7)*4375.5);float tear=.08+.5*h*h+.06*sin(uT*1.5+strip);
   if(vP.y<tear)discard;
   float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);
   gl_FragColor.rgb+=vec3(.22,.2,.5)*rim*.3;
   gl_FragColor.a*=uFade*smoothstep(tear,tear+.35,vP.y)*.4+uFade*.6*step(tear,vP.y);`);
 };
 /* the cloak: narrow at the neck, broad shoulders, flaring to a ragged hem */
 const prof=[[.02,2.32],[.3,2.24],[.36,1.95],[.33,1.72],[.62,1.55],[.72,1.25],[.78,.9],[.92,.45],[1.08,0]].map(([r,y])=>new THREE.Vector2(r,y)).reverse();
 const cloak=new THREE.Mesh(new THREE.LatheGeometry(prof,56),cloakMat);cloak.castShadow=true;body.add(cloak);
 /* the hood: a deep cowl open at the front, with darkness inside */
 const hood=new THREE.Mesh(new THREE.SphereGeometry(.46,32,20,Math.PI*.62,Math.PI*1.76,0,Math.PI*.78),cloakMat);hood.position.set(0,2.02,.02);hood.scale.set(1,1.18,1.12);hood.rotation.y=Math.PI;body.add(hood);
 const voidM=new THREE.Mesh(new THREE.CircleGeometry(.32,24),new THREE.MeshBasicMaterial({color:'#05040b'}));voidM.position.set(0,1.98,.3);body.add(voidM);
 /* two cold points of light in the hood */
 const eyeMat=new THREE.MeshBasicMaterial({color:new THREE.Color('#9fe4ff').multiplyScalar(3),toneMapped:false,transparent:true});
 const eyes=[-.1,.1].map(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),eyeMat);e.position.set(x,2.0,.33);e.scale.set(1.3,.7,1);body.add(e);return e});
 /* sleeves reaching forward, ending in thin pale fingers */
 const sleeveProf=[[.05,0],[.15,.1],[.2,.55],[.26,.95],[.34,1.05]].map(([r,y])=>new THREE.Vector2(r,y));
 const handMat=new THREE.MeshStandardMaterial({color:'#8d8aa0',roughness:.8});
 const arms=[-1,1].map(sd=>{const a=new THREE.Group();a.position.set(sd*.58,1.5,.08);body.add(a);
  const sl=new THREE.Mesh(new THREE.LatheGeometry(sleeveProf,20),cloakMat);sl.rotation.x=Math.PI*.62;sl.rotation.z=-sd*.25;sl.position.set(0,0,0);a.add(sl);
  const hand=new THREE.Group();hand.position.set(sd*.12,-.45,.6);a.add(hand);
  for(let f=0;f<4;f++){const fg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.02,.2,5),handMat);fg.position.set((f-1.5)*.035,-.06,.05);fg.rotation.x=.9+f*.06;hand.add(fg)}
  return a});
 /* a cold glow beneath it */
 const glow=new THREE.PointLight('#6f7dff',2.5,6,1.8);glow.position.set(0,.2,1.4);g.add(glow);
 /* its shadow on the ground */
 const sc=document.createElement('canvas');sc.width=sc.height=128;const sg=sc.getContext('2d');const gr=sg.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(20,14,50,.6)');gr.addColorStop(1,'rgba(20,14,50,0)');sg.fillStyle=gr;sg.fillRect(0,0,128,128);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 scene.add(g);
 let t=0,level=.3,shown=.3,gone=0,scale=1;
 const api={group:g,
  setLevel(m){level=m},
  dissolve(k){gone=k},
  reset(){gone=0;fade.value=1;g.visible=shadow.visible=true},
  /* the middle of its chest, where charms strike */
  center:()=>g.position.clone().add(new THREE.Vector3(0,1.6*scale,0)),
  update(dt,lookAt,fx){
   t+=dt;time.value=t;shown+=(level-shown)*Math.min(1,dt*2.5);
   scale=(.9+shown*1.2)*(1-gone*.5);
   const vis=gone<.999;g.visible=shadow.visible=vis;if(!vis)return;
   fade.value=1-gone;eyeMat.opacity=1-gone;glow.intensity=2.5*(1-gone);
   body.scale.setScalar(scale);body.position.y=Math.sin(t*1.3)*.18;
   /* it turns to watch Kirill, leaning a little toward him */
   if(lookAt){const want=Math.atan2(lookAt.x-g.position.x,lookAt.z-g.position.z);body.rotation.y+=(want-body.rotation.y)*Math.min(1,dt*1.5)}
   body.rotation.z=Math.sin(t*.9)*.05;
   arms.forEach((a,i)=>{a.rotation.x=-.15+Math.sin(t*1.4+i*1.3)*.12;a.rotation.z=(i?-1:1)*(.08+Math.sin(t*1.1+i)*.05)});
   for(const e of eyes)e.scale.y=.7*(Math.sin(t*.7)>.97?.15:1);
   /* dark wisps peel off the hem */
   if(fx&&Math.random()<dt*(10+shown*20)*(1-gone)){const a=Math.random()*6.28,r=scale*rand(.6,1);
    fx.dark.add({x:g.position.x+Math.cos(a)*r,y:g.position.y+body.position.y+rand(0,.3)*scale,z:g.position.z+Math.sin(a)*r,vx:Math.cos(a)*.3,vy:rand(-.25,.2),vz:Math.sin(a)*.3,g:0,drag:.97,life:0,max:rand(1.2,2),s:rand(.3,.6)*scale,grow:1.2,fade:1.6,c:new THREE.Color(Math.random()<.5?'#1e1a3a':'#2c2650')})}
   shadow.position.set(g.position.x,.035,g.position.z);shadow.scale.set(3.4*scale,2.4*scale,1);shadow.material.opacity=1-gone;
  }};
 return api;
}

/* ---------- spirit animals: glowing silhouettes (octopus, fox, heron) cast as charms ---------- */
const AN={
 octopus:'M50 8 C74 8 84 28 80 48 C78 58 72 62 70 64 C74 74 86 78 92 92 C82 90 74 82 66 74 C66 84 70 92 66 100 C60 92 58 82 56 74 C54 84 52 92 46 100 C42 92 44 82 44 74 C38 84 30 92 22 96 C26 86 32 78 34 70 C26 76 16 80 8 78 C16 70 26 64 30 60 C22 52 18 40 22 30 C28 14 40 8 50 8Z',
 fox:'M30 100 C24 84 26 66 34 56 L30 40 C28 30 30 22 32 12 L42 28 C46 27 50 27 54 28 L64 12 C66 22 68 30 66 40 L70 46 L84 50 L68 56 C74 66 74 84 68 100 Z M66 98 C82 100 98 92 96 74 C92 86 82 90 70 88Z',
 heron:'M46 100 L48 70 L44 70 L42 100 Z M58 100 L56 70 L52 70 L54 100Z M30 66 C30 52 44 44 60 46 C66 40 62 30 54 26 C48 22 50 10 60 8 C66 6 70 10 70 14 L92 18 L70 20 C66 22 60 24 62 30 C68 38 74 44 72 54 C70 66 58 72 44 72 C36 72 30 70 30 66Z'
};
/* a tiny parser for the absolute M, L, C, Z commands these paths use; y is flipped so up is up */
function shapes(d){
 const out=[];let sh=null;const tok=d.match(/[MLCZ]|-?\d*\.?\d+/g);let i=0;const n=()=>+tok[i++];const P=(x,y)=>[(x-50)/50,(50-y)/50];
 while(i<tok.length){const c=tok[i++];
  if(c==='M'){sh=new THREE.Shape();out.push(sh);sh.moveTo(...P(n(),n()))}
  else if(c==='L')sh.lineTo(...P(n(),n()));
  else if(c==='C'){const a=P(n(),n()),b=P(n(),n()),e=P(n(),n());sh.bezierCurveTo(a[0],a[1],b[0],b[1],e[0],e[1])}
  else if(c==='Z')sh.closePath();}
 return out;
}
const spiritGeo={};
for(const k in AN){const g=new THREE.ShapeGeometry(shapes(AN[k]),24);g.center();spiritGeo[k]=g}

/* a flat, glowing silhouette: a crisp pale body over two soft blue halos, always turned to the camera */
export function makeSpirit(scene,kind){
 const g=new THREE.Group();
 const mk=(col,op,sc,z,add)=>{const m=new THREE.Mesh(spiritGeo[kind],new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));m.scale.setScalar(sc);m.position.z=z;g.add(m);return m};
 const halo2=mk(new THREE.Color('#4f9dff').multiplyScalar(.5),.16,1.28,-.02,true);
 /* a crisp blue rim, so the shape reads even against snow */
 const halo=mk(new THREE.Color('#3f86e8'),.75,1.07,-.01,false);
 const core=mk(new THREE.Color('#dff2ff').multiplyScalar(.97),.95,1,0,false);
 g.renderOrder=6;scene.add(g);
 return {group:g,core,halo,halo2,setFade(f){core.material.opacity=.95*f;halo.material.opacity=.75*f;halo2.material.opacity=.16*f}};
}

/* ---------- fireflies by the bushes, flickering lanterns ---------- */
export function makeAmbience(scene,plants){
 const flies=[];
 const pick=plants.length?plants:[[5,5],[-5,5],[6,-3],[-6,-3]];
 for(let i=0;i<12;i++){const [x,z]=pick[(i*7)%pick.length];flies.push({home:new THREE.Vector3(x,.6,z),p:new THREE.Vector3(x,.6,z),ph:Math.random()*6,sp:rand(.4,.8)})}
 const geo=new THREE.BufferGeometry();const pos=new Float32Array(36),al=new Float32Array(12);
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('alpha',new THREE.BufferAttribute(al,1));
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{scale:{value:600},col:{value:new THREE.Color('#e9ff8a').multiplyScalar(2.4)}},
  vertexShader:'attribute float alpha;varying float vA;uniform float scale;void main(){vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=.14*scale/-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 col;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(col,a*a*vA);}'});
 const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);
 const flames=[];scene.traverse(o=>{if(o.userData.flame)flames.push({m:o,base:o.material.color.clone(),ph:Math.random()*20})});
 let t=0;
 return {setPixelScale(h){mat.uniforms.scale.value=h*.9},
  update(dt,brightness=1){t+=dt;
   flies.forEach((f,i)=>{f.p.set(f.home.x+Math.sin(t*f.sp+f.ph)*.9,f.home.y+.35*Math.sin(t*f.sp*1.7+f.ph*2),f.home.z+Math.cos(t*f.sp*.8+f.ph)*.9);
    pos.set([f.p.x,f.p.y,f.p.z],i*3);al[i]=brightness*Math.max(0,Math.sin(t*1.3+f.ph*3))**3});
   geo.attributes.position.needsUpdate=true;geo.attributes.alpha.needsUpdate=true;
   /* lanterns: two slow waves and a fast shimmer, each on its own phase */
   for(const f of flames){const k=.86+.08*Math.sin(t*2.1+f.ph)+.05*Math.sin(t*5.3+f.ph*1.7)+.03*Math.sin(t*13+f.ph*3);f.m.material.color.copy(f.base).multiplyScalar(k)}
  }};
}
