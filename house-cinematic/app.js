{
const $=i=>document.getElementById(i),V3=THREE.Vector3,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,R=Math.PI/180;
const lite=Math.min(innerWidth,innerHeight)<700,TIME={value:0},calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let rd;try{rd=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'})}catch(e){$('lt').textContent='هذا المتصفح ما يشغّل WebGL، جرّب كروم أو سفاري محدّث.';throw e}
rd.autoClear=false;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.shadowMap.autoUpdate=false;rd.toneMapping=THREE.NoToneMapping;
let scale=Math.min(devicePixelRatio,lite?1.6:1.5),W=1,H_=1;
const F={inst:1,pbr:1,refl:1,bloom:1,vol:1,grade:1},want={...F};let before=false;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.3,400),T=TEXTURES(lite,Math.min(8,rd.capabilities.getMaxAnisotropy()));

/* ---- sun over Iraq, from the date on this device ---- */
const LAT=33.3,LON=44.4,FACE=120,now=new Date(),day=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(now.getFullYear(),0,0))/864e5);
const B=2*Math.PI*(day-81)/364,EOT=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),DEC=Math.asin(Math.sin(23.44*R)*Math.sin(2*Math.PI*(day-81)/365.25)),NOON=12+(45-LON)*4/60-EOT/60;
const sunAt=h=>{const a=(h-NOON)*15*R,s=Math.sin(LAT*R)*Math.sin(DEC)+Math.cos(LAT*R)*Math.cos(DEC)*Math.cos(a),alt=Math.asin(s),e=-Math.cos(DEC)*Math.sin(a),n=Math.cos(LAT*R)*Math.sin(DEC)-Math.sin(LAT*R)*Math.cos(DEC)*Math.cos(a);let az=Math.atan2(e,n)/R;return{alt,dir:new V3(Math.cos((az-FACE+90)*R)*Math.cos(alt),s,Math.cos((az-FACE)*R)*Math.cos(alt))}};
const HALF=Math.acos((Math.sin(-.833*R)-Math.sin(LAT*R)*Math.sin(DEC))/(Math.cos(LAT*R)*Math.cos(DEC)))/R/15,SET=NOON+HALF,RISE=NOON-HALF;
const clock=h=>{const m=Math.round(h*60),q=Math.floor(m/60)%24;return((q+11)%12+1)+':'+String(m%60).padStart(2,'0')+(q<12?' ص':' م')};

/* ---- lights and sky ---- */
const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(lite?2048:4096);Object.assign(sun.shadow.camera,{left:-14,right:14,top:13,bottom:-13,near:1,far:90});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.target.position.set(3.75,1.5,-9);
const hemi=new THREE.HemisphereLight(0xffffff,0xb9a88c,0);sc.add(sun,sun.target,hemi);
const skyU={uSun:{value:new V3(0,1,0)},uT:TIME,uDim:{value:1},uDisk:{value:1}},skyM=new THREE.ShaderMaterial({vertexShader:SKYV,fragmentShader:SKYF,uniforms:skyU,side:THREE.BackSide,depthWrite:false}),sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-1;sc.add(sky);
const envS=new THREE.Scene(),envSky=new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:SKYF,uniforms:{...skyU,uDisk:{value:0}},side:THREE.BackSide}));envS.add(envSky);const pm=new THREE.PMREMGenerator(rd);let envRT=null,envH=-1;
const ground={value:null};

/* ---- shared uniforms ---- */
const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
const refl=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType}),tM=new THREE.Matrix4(),mapA={value:black},mapC={value:black};
const SU={mA:mapA,mC:mapC,uIn:{value:0},uOut:{value:0},uAO:{value:1},uLc:{value:new V3(1,.74,.46)},rT:{value:black},tM:{value:tM},uMY:{value:.005},fRefl:{value:1},uClip:{value:-99},uRoom:{value:1}},fade=[{value:0},{value:0},{value:0}];
const lift=[{value:0},{value:0},{value:0}],VTX=`uniform float uLift;varying vec3 vL;varying vec3 vGN;varying vec3 vWp;`,SETV=`vec4 rp=vec4(transformed,1.);vec3 rn=normal;
#ifdef USE_INSTANCING
rp=instanceMatrix*rp;rn=mat3(instanceMatrix)*rn;
#endif
vWp=(modelMatrix*rp).xyz;vL=vWp-vec3(0.,uLift,0.);vGN=mat3(modelMatrix)*rn;`;
const FADE=`if(vWp.y<uClip)discard;if(uFade>0.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<uFade)discard;`;
const patch=(m,l,{room=1,re=0}={})=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,SU,{uFade:fade[l],uLift:lift[l]});s.vertexShader=s.vertexShader.replace('void main() {',VTX+'void main() {').replace('#include <project_vertex>','#include <project_vertex>\n'+SETV);
 let f=s.fragmentShader;f=f.replace('void main() {',`varying vec3 vL;varying vec3 vGN;varying vec3 vWp;uniform float uFade,uClip;uniform sampler2D mA,mC;uniform float uIn,uOut,uAO,uRoom;uniform vec3 uLc;`+(re?`uniform sampler2D rT;uniform mat4 tM;uniform float uMY,fRefl;`:'')+'void main() {\n'+FADE);
 if(room)f=f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+RL_MAIN);if(re)f=f.replace('#include <opaque_fragment>',RF_MAIN+'\n#include <opaque_fragment>');s.fragmentShader=f};m.customProgramCacheKey=()=>'h'+room+re;return m};
const tx=(k,s=1)=>({map:T[k][0],normalMap:T[k][1],roughnessMap:T[k][2],roughness:1,normalScale:new THREE.Vector2(s,s)});
const DEF={plaster:tx('plaster',.22),marble:{...tx('marble',.6),re:1},ceramic:{...tx('ceramic',.7),re:1},parquet:{...tx('parquet',.7),re:1},paver:{...tx('paver',1),re:1},asphalt:{...tx('asphalt',1),re:1},concrete:tx('concrete',.8),soil:tx('concrete',1.4),wood:tx('wood',.7),fabric:tx('fabric',.8),cloth:{...tx('fabric',.5),side:2},rug:tx('rug',.8),brick:{...tx('brick',1.2),side:2},thermo:tx('thermo',1),steel:{roughness:.62,metalness:.35},metal:{roughness:.34,metalness:.85},paint:{roughness:.2,metalness:.25},gloss:{roughness:.08,metalness:.1},mirror:{roughness:.12,metalness:.15},white:{roughness:.13},lacquer:{roughness:.38},clay:{roughness:.85},rubber:{roughness:.9},leafcore:{roughness:1},leaf:{roughness:.55,side:2},grass:{roughness:.8,side:2},glass:{roughness:.03,metalness:0,transparent:true,opacity:.2,depthWrite:false,cc:'#5d7a80'},frost:{roughness:.5,transparent:true,opacity:.72,depthWrite:false,cc:'#e8f0f0'}};
const mats={},plain={},bulbs=[];
const mat=(k,l)=>{const id=k+l;if(mats[id])return mats[id];if(k==='bulb'){const m=patch(new THREE.MeshBasicMaterial({color:0xffffff}),l,{room:0});bulbs.push(m);plain[id]=m;m.onBeforeCompile=(o=>s=>{o(s);s.fragmentShader=s.fragmentShader.replace('uniform vec3 uLc;','').replace('uniform float uIn,uOut,uAO,uRoom;','')})(m.onBeforeCompile);return mats[id]=m}
 const{re=0,cc,...o}=DEF[k];const m=patch(new THREE.MeshStandardMaterial({vertexColors:!cc&&k!=='leaf'&&k!=='grass',color:cc||'#fff',shadowSide:THREE.DoubleSide,...o}),l,{re});plain[id]=patch(new THREE.MeshLambertMaterial({vertexColors:m.vertexColors,color:cc||'#fff',side:o.side??0,transparent:!!o.transparent,opacity:o.opacity??1,depthWrite:!o.transparent}),l,{room:0});return mats[id]=m};

/* ---- the world around the plot ---- */
const G=[new THREE.Group(),new THREE.Group(),new THREE.Group()],world=new THREE.Group();sc.add(world,...G);
const mesh=(p,g,k,l,o={})=>{const m=new THREE.Mesh(g,mat(k,l));m.userData={k:k+l,...o};m.castShadow=!/glass|frost|bulb|leafcore/.test(k)&&!o.ns;m.receiveShadow=k!=='bulb';p.add(m);return m};
const tint=(g,c)=>{const k=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const flat=(x0,z0,x1,z1,y,c)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2).translate((x0+x1)/2,y,(z0+z1)/2),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,p.getX(i),p.getZ(i));return tint(g,c)};
mesh(world,flat(-90,1.7,90,9,-.055,'#6d7074'),'asphalt',0,{ns:1});mesh(world,flat(-90,0,90,1.6,-.045,'#a8a096'),'paver',0,{ns:1});mesh(world,flat(-90,9.1,90,60,-.06,'#8c7a62'),'soil',0,{ns:1});mesh(world,flat(-90,-120,90,0,-.07,'#8c7a62'),'soil',0,{ns:1});
{const g=new THREE.BoxGeometry(180,.14,.14).translate(0,-.03,1.66),h=new THREE.BoxGeometry(180,.14,.14).translate(0,-.03,9.05);mesh(world,tint(g,'#c9c1b2'),'concrete',0,{ns:1});mesh(world,tint(h,'#c9c1b2'),'concrete',0,{ns:1})}
const inst=(p,g,k,l,n)=>{const m=new THREE.InstancedMesh(g,mat(k,l),n);m.userData={k:k+l,inst:1};m.receiveShadow=true;p.add(m);return m},M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new V3,Z=new V3,C=new THREE.Color();
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
{/* neighbourhood: blocks, lit windows, date palms */
 const n=45,b=inst(world,tint(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),'#fff'),'plaster',0,n),w=new THREE.InstancedMesh(new THREE.PlaneGeometry(.9,1.1),mat('bulb',0),lite?90:150);w.userData={k:'bulb0',inst:1,far:1};world.add(w);let k=0,wn=0;
 for(let i=0;i<n;i++){const s=-1,x=-54+(i%15)*7.8+rnd()*3,z=-34-Math.floor(i/15)*13-rnd()*5,W0=6+rnd()*2,H0=3.4+Math.floor(rnd()*2.4)*3.2+rnd(),D0=9;b.setMatrixAt(k,M.compose(P.set(x,-.07,z),Q.identity(),Z.set(W0,H0,D0)));b.setColorAt(k++,C.set(['#c9b89a','#b9a88c','#d2c6b0','#a99a84'][i%4]));
  for(let y=1.6;y<H0-1;y+=3.1)for(const u of[-.25,.25])if(rnd()<.5&&wn<w.count){w.setMatrixAt(wn,M.compose(P.set(x+u*W0,y,z-s*(D0/2+.02)),Q.setFromEuler(E.set(0,s<0?0:Math.PI,0)),Z.set(1,1,1)));w.setColorAt(wn++,C.setRGB(.5,.42,.3).multiplyScalar(.12+rnd()*.3))}}
 w.count=wn;const fr=[],fi=[],fu=[];for(let i=0;i<26;i++){const t=.12+i/26*.88,x=t*2.3,y=.75*Math.sin(t*2.5)-t*t*.75,L=.52*Math.sin(Math.min(1,t*1.15)*2.6)+.06;for(const s of[-1,1]){const o=fr.length/3;fr.push(x,y,0,x+.05,y,0,x+.22,y-.13,s*L);fi.push(o,o+1,o+2);fu.push(0,0,1,0,1,1)}}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fr,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fg.setIndex(fi);fg.computeVertexNormals();
 const tg=tint(new THREE.CylinderGeometry(.13,.2,1,9,6).translate(0,.5,0),'#5d4b38'),pn=lite?14:22,tr=inst(world,tg,'soil',0,pn),fro=inst(world,fg,'leaf',0,pn*26);let f=0;
 for(let i=0;i<pn;i++){const x=i<3?[-9,-13,18][i]:-46+rnd()*92,z=i<3?[-9,-17,-13][i]:-24-rnd()*26,h=4.5+rnd()*4.5;tr.setMatrixAt(i,M.compose(P.set(x,-.07,z),Q.identity(),Z.set(1,h,1)));for(let j=0;j<26;j++){E.set(0,j*2.4+rnd(),.55-(j/26)*1.15,'YXZ');fro.setMatrixAt(f,M.compose(P.set(x,h-.1,z),Q.setFromEuler(E),Z.setScalar(.85+rnd()*.35)));fro.setColorAt(f++,C.set(j>20?'#7a6f3c':'#4d6a35'))}}
 tr.castShadow=false}
{const p=(g,k,c)=>mesh(world,tint(g,c),k,0);p(new THREE.CylinderGeometry(.05,.085,5.6,14).translate(-2.6,2.75,1.35),'metal','#39423f');p(new THREE.CylinderGeometry(.035,.035,2.1,10).rotateX(Math.PI/2-.06).translate(-2.6,5.6,2.38),'metal','#39423f');p(new THREE.BoxGeometry(.22,.07,.5).translate(-2.6,5.66,3.45),'metal','#39423f');mesh(world,new THREE.BoxGeometry(.16,.02,.4).translate(-2.6,5.615,3.45),'bulb',0)}
/* the duck that welcomes you */
const duck=new THREE.Group();{const w={color:'#fbf8ee',roughness:.75},o={color:'#ee8a1e',roughness:.45},mk=(q,r,x,y,z,a,b,c,p=duck)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),patch(new THREE.MeshStandardMaterial(q),0));m.position.set(x,y,z);m.scale.set(a,b,c);m.castShadow=m.receiveShadow=true;p.add(m);return m};mk(w,.15,0,.22,0,.85,.8,1.3);mk(w,.07,0,.3,-.19,.9,.8,1.3).rotation.x=.6;const n=new THREE.Mesh(new THREE.CylinderGeometry(.045,.075,.2,18),patch(new THREE.MeshStandardMaterial(w),0));n.position.set(0,.37,.13);n.rotation.x=.2;n.castShadow=true;duck.add(n);mk(w,.075,0,.49,.15,1,1,1.05);mk(o,.045,0,.475,.24,1,.35,1.5);for(const s of[-1,1]){mk({color:'#0c0b0a',roughness:.1},.011,s*.055,.51,.195,1,1,1);mk(w,.1,s*.115,.26,-.02,.25,.65,1.35);mk(o,.05,s*.06,.012,.03,.8,.16,1.2)}world.add(duck)}

/* ---- the house itself ---- */
let hs=null,key='real';
const leafG=(()=>{const g=new THREE.PlaneGeometry(.05,.12,2,3).translate(0,.06,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/.12,w=Math.sin(Math.PI*cl(t*.93+.04,0,1));p.setX(i,p.getX(i)*w);p.setZ(i,Math.abs(p.getX(i))*.5-t*t*.03)}g.computeVertexNormals();return g})();
const bladeG=(()=>{const g=new THREE.PlaneGeometry(.014,.09,1,3).translate(0,.045,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/.09;p.setX(i,p.getX(i)*(1-t*.9));p.setZ(i,t*t*.035)}g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,.95,.3);return g})();
const cache={};
function load(k){key=k;G.forEach(g=>g.clear());hs=cache[k]||(cache[k]=HOUSE(k,lite));if(!hs.made){hs.made=[[],[],[]];hs.geo.forEach(({l,m,g})=>{const p=new THREE.Group();const o=mesh(p,g,m,l);if(m==='glass')o.renderOrder=2;hs.made[l].push(o)});
  hs.leaves.forEach((a,l)=>{if(!a.length)return;const p=new THREE.Group(),m=inst(p,leafG,'leaf',l,a.length);a.forEach(([x,y,d,u,v,s,c],i)=>{E.set(Math.PI/2-v+(rnd()-.5)*1.2,Math.PI/2-u,(rnd()-.5)*1.6,'YXZ');m.setMatrixAt(i,M.compose(P.set(x,y,-d),Q.setFromEuler(E),Z.setScalar(s*1.25)));m.setColorAt(i,C.set(c).multiplyScalar(.7+rnd()*.6))});m.castShadow=true;hs.made[l].push(m)});
  const p=new THREE.Group(),m=inst(p,bladeG,'grass',0,hs.blades.length);hs.blades.forEach(([x,d,s,r],i)=>{E.set((rnd()-.5)*.5,r,0);m.setMatrixAt(i,M.compose(P.set(x,.008,-d),Q.setFromEuler(E),Z.set(1,s,1)));m.setColorAt(i,C.setHSL(.25+rnd()*.04,.42,.17+rnd()*.12))});hs.made[0].push(m)}
 hs.made.forEach((a,l)=>a.forEach(m=>G[l].add(m)));mapA.value=hs.mA;mapC.value=hs.mC;NG.forEach((v,i)=>{const g=i?hs.glow[i-1]:[-2.6,5.5,-3.45,2.4];g?v.set(g[0],g[1],-g[2],.045*g[3]):v.set(0,-50,0,0)});
 duck.position.set(k==='real'?7.05:3.5,-.045,.75);duck.rotation.y=k==='real'?.5:.4;
 /* path: smoothed polyline */
 const pts=hs.path,seg=[0];for(let i=1;i<pts.length;i++)seg.push(seg[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));hs.len=seg.at(-1);hs.at=s=>{s=cl(s,0,hs.len);let i=1;while(i<seg.length-1&&s>seg[i])i++;const t=(s-seg[i-1])/(seg[i]-seg[i-1]||1),a=pts[i-1],b=pts[i];return[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
 hs.sm=(s,w)=>{const o=[0,0,0];for(let i=-6;i<=6;i++){const p=hs.at(s+i*w/6);for(let j=0;j<3;j++)o[j]+=p[j]/13}return o};
 dirty=1;skin()}
const NG=Array.from({length:10},()=>new THREE.Vector4(0,-50,0,0));let dirty=1;

/* ---- post ---- */
const qs=new THREE.Scene(),qc=new THREE.Camera(),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const nd={depthTest:false,depthWrite:false},px=()=>({value:new THREE.Vector2()}),sm=(f,u,o)=>new THREE.ShaderMaterial({vertexShader:QV,fragmentShader:f,uniforms:u,...nd,...o});
const uExp={value:1},cP={value:new V3()};
const dn=sm(DOWN,{t:{value:null},px:px(),first:{value:0},uEx:uExp}),up=sm(UP_,{t:{value:null},px:px()},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const vl=sm(VOL,{dT:{value:null},sM:{value:null},iV:{value:new THREE.Matrix4()},sX:{value:sun.shadow.matrix},uPM:{value:cam.projectionMatrix},iP:{value:cam.projectionMatrixInverse},uVM:{value:cam.matrixWorldInverse},cP,uSd:skyU.uSun,uSc:{value:new V3()},uLc:SU.uLc,fVol:{value:1},fAO:{value:1},uDen:{value:.02},uT:TIME,uGl:{value:0},uGlow:{value:NG},px:px()},{defines:{VN:lite?16:28,AN:lite?7:10,NG:NG.length}});
const cp=sm(COMP,{t:{value:null},b:{value:null},v:{value:null},px:px(),fBloom:{value:.13},fGrade:{value:1},uExp,uT:TIME,uAsp:{value:1},uLo:{value:new V3(.88,.98,1.13)},uHi:{value:new V3(1.05,1,.93)}});
const white=new THREE.DataTexture(new Float32Array([0,0,0,1]),1,1,THREE.RGBAFormat,THREE.FloatType);white.needsUpdate=true;
let rt,vt,mip=[];const pass=(m,t)=>{qm.material=m;rd.setRenderTarget(t);rd.render(qs,qc)};
function size(){W=innerWidth;H_=innerHeight;rd.setPixelRatio(scale);rd.setSize(W,H_,false);const w=Math.max(2,W*scale|0),h=Math.max(2,H_*scale|0),hf=THREE.HalfFloatType;rt?.dispose();vt?.dispose();mip.forEach(m=>m.dispose());
 rt=new THREE.WebGLRenderTarget(w,h,{type:hf,samples:4,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});vt=new THREE.WebGLRenderTarget(w>>1,h>>1,{type:hf,depthBuffer:false});refl.setSize(w*.5|0,h*.5|0);mip=[];let x=w,y=h;for(let i=0;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);mip.push(new THREE.WebGLRenderTarget(x,y,{type:hf,depthBuffer:false}))}cam.aspect=W/H_;lay()}
const mc=new THREE.PerspectiveCamera();
function mirror(){const y=SU.uMY.value,p=cam.position,d=new V3(0,0,-1).applyQuaternion(cam.quaternion);mc.position.set(p.x,2*y-p.y,p.z);mc.up.set(0,1,0).applyQuaternion(cam.quaternion);mc.up.y*=-1;mc.lookAt(mc.position.x+d.x,mc.position.y-d.y,mc.position.z+d.z);mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.updateMatrixWorld();
 tM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);SU.rT.value=black;SU.fRefl.value=0;SU.uClip.value=y+.02;rd.setRenderTarget(refl);rd.clear();rd.render(sc,mc);SU.uClip.value=-99;SU.rT.value=refl.texture;SU.fRefl.value=1}

/* ---- shots ---- */
const tour0=Math.max(RISE+3.3,10),S={
 time:{t:'الواجهة',tab:'الواجهة',sn:'الساعة',s:()=>key==='real'?'البيت من الشارع، من الشروق لليل':'المثالي من الشارع، من الشروق لليل',a:RISE-.4,b:SET+2.6,yaw:.50,pit:.135,c:[3.75,2.35,-3.6],hw:6.3,hh:5.6,
  label:h=>{const a=sunAt(h).alt/R;return clock(h)+' · '+(a>0?'الشمس بارتفاع '+Math.round(a)+'°':a>-6?'الغسق':'ليل')},
  facts:()=>[`<b>الشمس حقيقية:</b> مكانها محسوب للنجف بتاريخ اليوم. الشروق ${clock(RISE)} والغروب ${clock(SET)}.`,'<b>انتبه للشبابيك:</b> من تنزل الشمس، ضوه الغرف يبدي يبين من الشارع.',key==='real'?'<b>الارتفاع:</b> كل طابق 3.1 م ووياه 20 سم صبة، والسياج 2.2 م.':'<b>الخصوصية:</b> شبابيك الشارع فوگ تبدي من 1.9 م، فما ينشاف منها أحد.'],
  note:'اتجاه الشارع افتراض مني (شرقي جنوبي)، لأن ما عندي اتجاه البيت. الشارع والجيران والنخيل للديكور، ومبلل حتى يبين الانعكاس. ألوان الواجهة والسيارة والمصابيح اختيار مني.'},
 tour:{t:'الجولة',tab:'الجولة',sn:'امشي',s:()=>'',a:0,b:1,look:1,
  label:v=>{const s=v*hs.len,p=hs.at(s),r=p[1]<0?null:hs.roomAt(p[2]>2.6?1:0,p[0],p[1]);return(r?(p[2]>.4&&p[2]<3.2?'الدرج':r.name):'الشارع')+' · '+s.toFixed(1)+' م'},
  facts:()=>['<b>حرّك السلايدر</b> وامشي من باب الشارع لحد الطابق الثاني، أو دوس زر التشغيل.','<b>اسحب الشاشة</b> حتى تتلفت، وقرّب بإصبعين.','<b>ارتفاع العين 1.6 م</b>، والمسافة المكتوبة هي المشي الحقيقي بالمتر.'],
  note:'الغرف والجدران والأبواب والدرج بنفس قياسات المجسم. الأثاث والستائر والصور والألوان للديكور. ضوه الشمس يدخل من الشبابيك حسب موقعها، وضوه المصابيح محسوب لكل غرفة وحدها بدون ظل للأثاث.'},
 cut:{t:'المقطع',tab:'المقطع',sn:'شيل السقف',s:()=>'دوس على أي غرفة تعرف قياسها',a:0,b:1,yaw:.36,pit:.84,c:[3.75,1.5,-10],hw:6.6,hh:10.6,
  label:v=>v<.04?'البيت كامل':v<.45?'ينرفع السطح':v<.56?'الطابق الثاني':v<.97?'ينرفع الطابق الثاني':'الطابق الأرضي',
  facts:()=>key==='real'?['<b>القياس الكلي:</b> 7.5 × 20 م، يعني 150 م².','<b>سقف الطابق الثاني عكادة:</b> شيلمان كل 72 سم وبيناتهن طابوگ مقوّس.','<b>جدار الممر فوگ</b> گاعد على شيلمانة، والدنكة 25 × 25 سم بزاوية الدرج.']:['<b>القياس الكلي:</b> 7.5 × 20 م، يعني 150 م².','<b>الصالة بعرض البيت كله:</b> 7.2 × 4 م، وتوصل حوالي 35 م² ويا الجزء اللي يم المدخل.','<b>المنورين:</b> يدخلون ضوه وهوا للغرف الداخلية بدون ما تنفتح على الجيران.'],
  note:'المقاسات من المخطط المتفقين عليه. السقف يختفي حتى ينشاف الداخل، مو خطوة بناء. المواسير والأسلاك والحديد داخل الصبة مو مرسومة.'}};
const val={time:cl(SET+.22,0,24),tour:0,cut:0},EX={time:v=>1,tour:0,cut:0};
let cur='time',names=false,sel=null,look={x:0,y:0},zoom=1,free={x:0,y:0,w:1,h:1},labs=[],run=false,poke=0;
function lay(){const r=$('pane').getBoundingClientRect(),wide=W>=900,top=document.querySelector('header').getBoundingClientRect().bottom-34,Rr=wide?W-r.width:W,Bt=wide?H_-12:r.top-8;free={x:Rr/2,y:(top+Bt)/2,w:Rr-16,h:Math.max(80,Bt-top)};poke=performance.now()}
const hour=()=>cur==='time'?val.time:cur==='tour'?tour0:SET-1.15;
function camera(){const s=S[cur];if(s.look){const L=val.tour*hs.len,p=hs.sm(L,.42),q=hs.sm(L+1.5,.6),b=hs.sm(L+.2,.5);let dx=q[0]-b[0],dd=q[1]-b[1];if(Math.hypot(dx,dd)<.25){const a=hs.sm(L-1,.6);dx=p[0]-a[0];dd=p[1]-a[1]}
  let y=Math.atan2(dx,dd);if(cam.userData.y===undefined||jump){cam.userData.y=y;jump=0}let e=Math.atan2(Math.sin(y-cam.userData.y),Math.cos(y-cam.userData.y));cam.userData.y+=e*(run?.045:.22);y=cam.userData.y+look.x*2.2;const pit=cl(-.05+(q[2]-p[2])*.16+look.y*1.6,-1.2,1.2);
  cam.fov=cl((W/H_>1?62:76)*zoom,28,95);cam.position.set(p[0],p[2]+1.6,-p[1]);cam.lookAt(p[0]+Math.sin(y)*Math.cos(pit),p[2]+1.6+Math.sin(pit),-p[1]-Math.cos(y)*Math.cos(pit));cam.near=.06;cam.far=260;cam.setViewOffset(W,H_,W/2-free.x,(H_/2-free.y)*.8,W,H_);
  SU.uMY.value=p[2]>1.9?UP+.007:.006}
 else{const f=30*R,ta=Math.tan(f/2),d=Math.max(s.hh/(ta*free.h/H_),s.hw/(ta*free.w/H_))*.98*zoom,y=s.yaw-look.x*2.6,p=cl(s.pit+look.y*1.8,.02,1.5),c=new V3(...s.c);cam.fov=30;cam.position.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)).multiplyScalar(d).add(c);cam.position.y=Math.max(cam.position.y,cur==='time'?.9:.4);cam.lookAt(c);cam.near=Math.max(.3,d-30);cam.far=d+240;cam.setViewOffset(W,H_,W/2-free.x,H_/2-free.y,W,H_);SU.uMY.value=.005}
 cam.updateProjectionMatrix();cam.updateMatrixWorld()}
let jump=1;

/* ---- names ---- */
const EXTRA={real:[['tank','خزان الماء','فوگ السطح الأمامي.',[1.8,5.2,-6.6],1],['duck','البطة','واگفة بالباب تستقبل الضيوف.',[7.05,.65,.75],0],['roof','سطح العكادة','شيلمان وطابوگ مقوّس، فوگ الغرف الجديدة.',[3.2,7.1,-14],2]],best:[['sol','ألواح شمسية','10 ألواح فوگ السطح.',[4,7.1,-14.6],2],['duck','البطة','واگفة بالباب تستقبل الضيوف.',[3.5,.65,.75],0],['tank','خزان الماء','فوگ سطح الخدمة، ورة ستارة 2 م.',[1,5,-19],1]]};
const anchorsFor=()=>{const X=EXTRA[key].map(([k,n,t,p,l])=>({k,n,t,p,l})),A=hs.rooms.map(r=>({k:r.id+r.up,n:r.name,z:r.size,t:r.note,l:r.up,p:[r.lab?r.lab[0]:(r.r[0]+r.r[2])/2,r.up*UP+1.5,-(r.lab?r.lab[1]:(r.r[1]+r.r[3])/2)]}));const by=(...ids)=>ids.map(i=>A.find(a=>a.k===i)).filter(Boolean);
 if(cur==='tour')return[];if(cur==='time'){const o=by('tarma0','garden0').map(a=>({...a,p:[a.p[0],1.3,a.k==='tarma0'?-1.2:-1.6]})),b=by('front1',key==='real'?'beit1':'u11').map(a=>({...a,p:a.k==='beit1'?[5,UP+1.7,-9.3]:a.k==='u11'?[3.6,UP+1.4,-5]:key==='real'?[4.4,UP+.6,-6.6]:null})).filter(a=>a.p&&!(key==='best'&&a.k==='front1'));return[...o,...b,...by('recep0').map(a=>({...a,p:[2.2,1.9,-4.7]})),...X.filter(a=>a.k==='duck'||(key==='real'&&a.k==='tank'))]}
 const v=val.cut;return v<.12?X.filter(a=>a.k!=='duck'):v<.6?A.filter(a=>a.l===1):v>.9?A.filter(a=>a.l===0):[]};
let lk='';function mk(){const a=names?anchorsFor():[],k=cur+key+a.map(q=>q.k).join();if(k===lk)return;lk=k;$('lb').innerHTML='';labs=a.map(q=>{const b=document.createElement('button');b.textContent=q.n;b.onclick=()=>pick(q);$('lb').append(b);return{...q,b}})}
const tv=new V3;function labels(){mk();const put=[];for(const l of labs){tv.set(...l.p);tv.y+=G[l.l].position.y;tv.project(cam);const w=l.w||(l.w=l.b.offsetWidth),h=l.h||(l.h=l.b.offsetHeight),x=(tv.x+1)/2*W-w/2,y=(1-tv.y)/2*H_-h/2,ok=x>4&&x+w<(W>=900?W-394:W-4)&&y>free.y-free.h/2-10&&y+h<free.y+free.h/2+6&&!put.some(q=>x<q[0]+q[2]+3&&x+w+3>q[0]&&y<q[1]+q[3]+2&&y+h+2>q[1]);l.b.style.visibility=ok?'':'hidden';if(ok){put.push([x,y,w,h]);l.b.style.transform=`translate(${x|0}px,${y|0}px)`}}}
function pick(q){sel=q&&sel&&sel.k===q.k?null:q;const c=$('card');c.hidden=!sel;if(sel)c.innerHTML=`<b>${sel.n}</b> ${sel.z?`<span>${sel.z}</span> `:''}${sel.t||''}`;labs.forEach(l=>l.b.classList.toggle('s',!!sel&&l.k===sel.k));lay()}

/* ---- frame ---- */
const sunC=new V3;const inside=()=>{const s=val.tour*hs.len;let k=0;for(let i=-3;i<=5;i++){const p=hs.at(s+i*.28),r=p[1]<0?null:hs.roomAt(p[2]>2.6?1:0,p[0],p[1]);k+=r&&!/tarma|garden|front/.test(r.id)?1/9:0}return ss(.1,.9,k)};let shH=-1,shK='';
function light(){const h=hour(),s=sunAt(h),e=s.dir.y,k=ss(-.012,.10,e);skyU.uSun.value.copy(s.dir);sunC.set(1,mix(.40,.93,ss(0,.34,e)),mix(.13,.84,ss(.02,.42,e))).multiplyScalar(11.5*k);sun.color.setRGB(1,1,1);sun.intensity=1;sun.color.setRGB(sunC.x,sunC.y,sunC.z);
 sun.position.copy(sun.target.position).addScaledVector(s.dir.y>.03?s.dir:new V3(s.dir.x,.03,s.dir.z).normalize(),45);
 const dk=1-ss(-.05,.11,e),nt=1-ss(-.16,-.02,e);SU.uIn.value=cur==='tour'?.55:cur==='cut'?.85:mix(.25,1,dk);SU.uOut.value=cur==='tour'?0:dk;SU.uLc.value.set(1,cur==='tour'?.87:.74,cur==='tour'?.70:.46);const b=cur==='tour'?3.2:cur==='cut'?4.5:mix(.9,6,dk);bulbs.forEach(m=>m.color.setRGB(b,b*.74,b*.42));
 vl.uniforms.uSc.value.copy(sunC);vl.uniforms.uDen.value=cur==='tour'?.004:cur==='cut'?.00012:.0011;vl.uniforms.uGl.value=cur==='tour'?0:dk;
 uExp.value=before?1:cur==='tour'?mix(.50,2.1,inside()):cur==='cut'?.85:mix(mix(.56,1.5,dk),1.9,nt);return h}
function frame(){const h=light(),pl=before||!F.pbr;
 if(Math.abs(h-envH)>.04||!envRT){envRT?.dispose();envRT=pm.fromScene(envS,0,.1,100);sc.environment=envRT.texture;envH=h;dirty=1}
 const v=cur==='cut'?val.cut:0,a=ss(0,.45,v),b=ss(.56,1,v);G[2].position.y=lift[2].value=a*4.2;G[1].position.y=lift[1].value=b*4.2;fade[2].value=ss(.35,1,a);fade[1].value=ss(.35,1,b);G[2].visible=a<.999;G[1].visible=b<.999;const kk=key+cur+v.toFixed(3)+before+h.toFixed(3);if(kk!==shK){shK=kk;dirty=1}
 G.forEach((g,l)=>{const s=fade[l].value<.5;if(g.userData.s!==s){g.userData.s=s;g.traverse(o=>{if(o.isMesh)o.castShadow=s&&!/glass|frost|bulb|leafcore|grass/.test(o.userData.k)})}});
 if(dirty){rd.shadowMap.needsUpdate=true;dirty=0}
 const d=duck.userData.t=(duck.userData.t||0);if(!calm){duck.position.y=-.045+Math.abs(Math.sin(TIME.value*2.6))*.012;duck.rotation.z=Math.sin(TIME.value*2.6)*.03}
 camera();cP.value.copy(cam.position);sky.visible=!before;rd.setClearColor(before?0xb9c4cc:0x000000,1);sc.environment=pl?null:envRT.texture;
 if(F.refl&&!pl)mirror();else{SU.fRefl.value=0;SU.rT.value=black}
 rd.setRenderTarget(rt);rd.clear();rd.render(sc,cam);
 if(F.vol||F.pbr){const u=vl.uniforms;u.dT.value=rt.depthTexture;u.sM.value=sun.shadow.map?.texture||black;u.iV.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);u.px.value.set(1/vt.width,1/vt.height);u.fVol.value=F.vol&&!before?1:0;u.fAO.value=F.pbr&&!before?1:0;pass(vl,vt)}
 if(F.bloom){let src=rt;mip.forEach((m,i)=>{dn.uniforms.t.value=src.texture;dn.uniforms.px.value.set(1/src.width,1/src.height);dn.uniforms.first.value=i?0:1;pass(dn,m);src=m});for(let i=5;i>0;i--){up.uniforms.t.value=mip[i].texture;up.uniforms.px.value.set(1/mip[i].width,1/mip[i].height);pass(up,mip[i-1])}}
 const u=cp.uniforms;u.t.value=rt.texture;u.b.value=F.bloom?mip[0].texture:black;u.v.value=F.vol||F.pbr?vt.texture:white;u.px.value.set(1/vt.width,1/vt.height);u.fBloom.value=F.bloom?.13:0;u.fGrade.value=F.grade;u.uAsp.value=W/H_;pass(cp,null);labels()}
let last=0,acc=0,cnt=0,drawn=0;
function step(v){const s=S[cur];val[cur]=cl(v,s.a,s.b);if(document.activeElement!==$('rng')||run)$('rng').value=(val[cur]-s.a)/(s.b-s.a);$('sv').textContent=s.label(val[cur]);if(cur==='tour'){const p=hs.at(val.tour*hs.len),r=p[1]<0?null:hs.roomAt(p[2]>2.6?1:0,p[0],p[1]);$('sub').textContent=r?(r.size?r.size+'. ':'')+r.note:'دوس تشغيل أو حرّك السلايدر حتى تدخل البيت'}}
function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const d=t-last;last=t;if(d<200){TIME.value+=d/1000;if(run){const s=S[cur],k={time:(s.b-s.a)/26,tour:1.05/hs.len,cut:1/9}[cur];step(val[cur]+k*d/1000);$('rng').value=(val[cur]-s.a)/(s.b-s.a);poke=t;if(val[cur]>=s.b){run=false;icon()}}}
 if(t-poke>1600&&t-drawn<48)return;const gap=t-drawn;drawn=t;frame();if(t-poke<1600&&gap<400){acc+=gap;if(++cnt===40){const q=acc/cnt;acc=cnt=0;if(q>34&&scale>.62&&!window.HOLD){scale=Math.max(.62,scale*.82);size()}}}}

/* ---- interface ---- */
const FX={inst:['Procedural instancing','ورق الشجر والثيل والنخيل: شكل واحد يتكرر آلاف المرات'],pbr:['PBR textures','مرمر وخشب وقماش وطابوگ بخامات وظلال'],refl:['Planar reflection','المرمر والشارع المبلل يعكسون البيت'],bloom:['Emissive bloom','وهج المصابيح بس'],vol:['Volumetric light','ضوه الشمس والمصابيح يبين بالهوا'],grade:['Color grading','ألوان وتباين مثل الأفلام']};
$('fx').innerHTML=Object.keys(FX).map(x=>`<button class="fx" data-k="${x}"><i></i><span><b dir="ltr">${FX[x][0]}</b><small>${FX[x][1]}</small></span></button>`).join('');
function skin(){const p=before||!F.pbr;[world,...G].forEach(g=>g.traverse(o=>{const k=o.userData.k;if(!k)return;o.material=p?plain[k]||mats[k]:mats[k];if(o.userData.inst)o.visible=!!F.inst||before}))}
function apply(){for(const k in F)F[k]=before?(k==='inst'?1:0):want[k];hemi.intensity=before||!F.pbr?1.6:0;skin();dirty=1;poke=performance.now();$('ba').setAttribute('aria-pressed',before);$('ba').textContent=before?'بعد':'قبل';document.querySelectorAll('.fx').forEach(b=>b.setAttribute('aria-pressed',!!F[b.dataset.k]))}
const icon=()=>{$('play').innerHTML=run?'<svg viewBox="0 0 18 18"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>':'<svg viewBox="0 0 18 18"><path d="M4 1l12 8-12 8z"/></svg>';$('play').setAttribute('aria-label',run?'توقيف':'تشغيل')};
function text(){const s=S[cur];$('ttl').textContent=s.t;$('sub').textContent=s.s();$('sn').textContent=s.sn;$('rng').value=(val[cur]-s.a)/(s.b-s.a);$('rng').setAttribute('aria-label',s.sn);$('facts').innerHTML=s.facts().map(x=>`<p>${x}</p>`).join('')+`<p class="n">${s.note}</p>`;step(val[cur])}
function go(k){cur=k;run=false;icon();look.x=look.y=0;zoom=1;jump=1;pick(null);$('nm').hidden=k==='tour';document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));text();lk='';lay()}
const reset=()=>{before=false;Object.keys(want).forEach(k=>want[k]=1);apply()};
$('tabs').innerHTML=Object.keys(S).map(k=>`<button role="tab" data-k="${k}">${S[k].tab}</button>`).join('');$('tabs').onclick=q=>{const b=q.target.closest('button');if(b){reset();go(b.dataset.k)}};
$('hs').onclick=q=>{const b=q.target.closest('button');if(!b||b.dataset.k===key)return;document.querySelectorAll('#hs button').forEach(x=>x.setAttribute('aria-pressed',x===b));val.tour=0;load(b.dataset.k);go(cur)};
$('fx').onclick=q=>{const b=q.target.closest('button');if(!b)return;if(before)before=false;else want[b.dataset.k]=want[b.dataset.k]?0:1;apply()};
$('ba').onclick=()=>{before=!before;apply()};$('nm').onclick=()=>{names=!names;$('nm').setAttribute('aria-pressed',names);lk='';lay()};
$('play').onclick=()=>{const s=S[cur];if(!run&&val[cur]>=s.b-1e-6){step(s.a);jump=1}run=!run;icon()};
const open=(a,b,x,y)=>{const o=$(a).hidden;$(a).hidden=!o;$(b).hidden=true;$(x).setAttribute('aria-expanded',o);$(y).setAttribute('aria-expanded',false);lay()};
$('bfx').onclick=()=>open('fx','facts','bfx','bin');$('bin').onclick=()=>open('facts','fx','bin','bfx');
$('rng').oninput=q=>{const s=S[cur];if(run){run=false;icon()}poke=performance.now();step(mix(s.a,s.b,+q.target.value))};
const pt=new Map,c=$('gl');let pd=0,mv=0;const ray=new THREE.Raycaster;
c.onpointerdown=q=>{c.setPointerCapture(q.pointerId);pt.set(q.pointerId,[q.clientX,q.clientY]);pd=0;mv=pt.size>1?99:0};
c.onpointermove=q=>{const p=pt.get(q.pointerId);if(!p)return;poke=performance.now();mv+=Math.abs(q.clientX-p[0])+Math.abs(q.clientY-p[1]);if(pt.size===1){const k=1/Math.min(W,H_),s=S[cur].look?-1:1;look.x+=s*(q.clientX-p[0])*k;look.y=cl(look.y+(S[cur].look?1:1)*(q.clientY-p[1])*k,-1,1)}pt.set(q.pointerId,[q.clientX,q.clientY]);if(pt.size===2){const[a,b]=[...pt.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom=cl(zoom*pd/r,.3,1.8);pd=r}};
function tap(x,y){ray.setFromCamera(new THREE.Vector2(x/W*2-1,1-y/H_*2),cam);const hit=ray.intersectObjects(G.filter((g,l)=>g.visible&&fade[l].value<.5),true).find(i=>!i.object.userData.inst&&!/glass|frost|bulb/.test(i.object.userData.k));if(!hit)return sel&&pick(sel);let o=hit.object;while(o.parent&&!G.includes(o))o=o.parent;const p=hit.point.clone();p.y-=o.position.y;p.addScaledVector(hit.face.normal,.12);if(o===G[2])return pick(cur==='cut'?{k:'top',n:'السطح',t:'حرّك السلايدر حتى ينرفع ويبين الداخل.'}:null);const r=hs.roomAt(p.y>UP-.15?1:0,p.x,-p.z);r?pick({k:r.id+r.up,n:r.name,z:r.size,t:r.note}):sel&&pick(sel)}
c.onpointerup=q=>{if(pt.has(q.pointerId)&&mv<8)tap(q.clientX,q.clientY);pt.delete(q.pointerId);pd=0};c.onpointercancel=q=>{pt.delete(q.pointerId);pd=0};
c.addEventListener('wheel',q=>{q.preventDefault();poke=performance.now();zoom=cl(zoom*Math.exp(q.deltaY*.001),.3,1.8)},{passive:false});addEventListener('resize',size);
window.APP={go,val,frame,look,tap,step,S,house:k=>document.querySelector(`#hs [data-k=${k}]`).click(),zoom:z=>zoom=z,before:b=>{before=b;apply()},names:b=>{names=b;lk='';lay()},info:()=>rd.info,HS:()=>hs,want,apply,settle:()=>jump=1,exp:uExp};
if(innerWidth>=900){$('facts').hidden=false;$('bin').setAttribute('aria-expanded',true)}
setTimeout(()=>{load('real');size();icon();apply();go(S[location.hash.slice(1)]?location.hash.slice(1):'time');frame();document.fonts?.ready.then(()=>{labs.forEach(l=>l.w=l.h=0);lay()});$('load').remove();window.READY=1;requestAnimationFrame(loop)},30);
}
