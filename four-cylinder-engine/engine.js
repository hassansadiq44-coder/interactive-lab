/* Engine geometry and kinematics. 1 unit = 10 mm. X = crank axis (front of engine at -X), Y up, +Z = intake side. */
const ENG=(()=>{
const V3=THREE.Vector3,PI=Math.PI,D=PI/180;
const R=4.3,L=14.3,B=4.3,P=9.6,DECK=21.8,OFF=[0,540,180,360],SB=16*D,CS=11.7,CR=1.7,LIFT=.9,HD=65*D;   /* crank radius, rod, bore radius, spacing */
const cx=i=>(i-1.5)*P,mx=i=>(i-2)*P;
const ax=s=>[Math.cos(SB),Math.sin(SB)*s];                       /* valve axis (y,z) */
const VS=[22.55,2.25],CAMY=VS[0]+CS*Math.cos(SB),CAMZ=VS[1]+CS*Math.sin(SB);
const lob=a=>{a=Math.abs(((a+PI)%(2*PI)+2*PI)%(2*PI)-PI);const x=a/HD;return x>=1?0:LIFT*(1-4/3*x*x+1/3*Math.pow(x,8))};
const C_IN=475,C_EX=245,mod=(a,b)=>((a%b)+b)%b;
const lift=(phi,c)=>lob((phi-c)/2*D);
const pinY=th=>R*Math.cos(th)+Math.sqrt(L*L-(R*Math.sin(th))**2);

/* ---- materials ---- */
const MATS=[];let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function nmap(kind){const N=256,h=new Float32Array(N*N);
 if(kind==='cast'){for(let o=0,s=8,a=1;o<5;o++,s*=2,a*=.62){const g=[];for(let i=0;i<s*s;i++)g.push(rnd());for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*s,v=y/N*s,i=u|0,j=v|0,f=u-i,q=v-j,F=f*f*(3-2*f),Q=q*q*(3-2*q),G=(a,b)=>g[(b%s)*s+a%s];h[y*N+x]+=a*4*((G(i,j)*(1-F)+G(i+1,j)*F)*(1-Q)+(G(i,j+1)*(1-F)+G(i+1,j+1)*F)*Q)}}}
 else{const r=[];for(let i=0;i<N;i++)r.push(rnd()*1.1+Math.sin(i/N*PI*32)*.35);for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=r[y]+rnd()*.12}
 const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,a=h[y*N+(x+N-1)%N]-h[y*N+(x+1)%N],b=h[((y+N-1)%N)*N+x]-h[((y+1)%N)*N+x],l=Math.hypot(a,b,2);d.set([127+127*a/l,127+127*b/l,127+254/l,255],i*4)}
 const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const cast=nmap('cast'),mach=nmap('mach');
const M=(color,metalness,roughness,nm,ns,o={})=>{const m=new THREE.MeshPhysicalMaterial({color,metalness,roughness,normalMap:nm||null,...o});if(nm===cast)ns*=.42;if(nm)m.normalScale.setScalar(ns);m.envMapIntensity=1.75;m.userData.ns=ns||0;m.userData.plain=new THREE.MeshLambertMaterial({color,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite});MATS.push(m);return m};
const DS={side:THREE.DoubleSide};
const T={alu:M(0xa9adb0,.85,.50,cast,.55,DS),iron:M(0x5d6266,.75,.55,cast,.7,DS),steel:M(0xc9cccf,1,.30,mach,.25),dark:M(0x55595e,.95,.36,mach,.3),forge:M(0xb4b6b8,1,.36,cast,.25),bright:M(0xdfe1e3,1,.24),
 piston:M(0xc3c6c9,.95,.40,mach,.35),crown:M(0x6d6258,.8,.55,cast,.4),red:M(0x9c1712,.05,.38,cast,.12,{clearcoat:.7,clearcoatRoughness:.25,side:2}),bore:M(0x9da1a5,1,.36,mach,.4,DS),brass:M(0xc79345,1,.3),
 black:M(0x16181b,.3,.62,cast,1.1,DS),white:M(0xf0ece2,0,.25,null,0,{clearcoat:1}),spring:M(0x2f6fb3,.6,.35),copper:M(0xb8683c,1,.35),oil:M(0x9a5a10,0,.3,null,0,{transparent:true,opacity:.62,depthWrite:false}),
 blue:M(0x1f5f96,.1,.5,cast,.3,DS),rust:M(0x8a3a16,.2,.6,cast,.4,DS),teal:M(0x1a7f86,.1,.4,cast,.3,DS),heat:M(0x9a7a5c,1,.34,cast,.2),glassB:M(0x4aa3e8,0,.15,null,0,{transparent:true,opacity:.17,depthWrite:false,side:2}),chain:M(0xb08d4a,1,.28)};

/* ---- geometry helpers ---- */
const suv=(g,a,b)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a,u.getY(i)*b);return g};
const cyl=(r,h,o={})=>suv(new THREE.CylinderGeometry(o.t??r,r,h,o.n||40,1,!!o.open,o.a||0,o.l||2*PI),r*.7,h*.14+.05);
const cylX=(r,len,x,o)=>cyl(r,len,o).rotateZ(PI/2).translate(x,0,0);
const lathe=(p,n=44)=>suv(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),n),3,1);
const poly=p=>{const s=new THREE.Shape();s.moveTo(p[0][0],p[0][1]);for(const q of p.slice(1))q.length>2?s.bezierCurveTo(...q):s.lineTo(q[0],q[1]);s.closePath();return s};
const circ=(x,y,r)=>{const p=new THREE.Path();p.absarc(x,y,r,0,2*PI,true);return p};
/* extrude along Z, [z0,z1]; returns [caps,sides] */
function ex(s,z0,z1,bev=0,seg=20){const g=new THREE.ExtrudeGeometry(s,{depth:z1-z0-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:seg});g.translate(0,0,z0+bev);suv(g,.2,.2);
 return g.groups.map(q=>{const n=new THREE.BufferGeometry();for(const k of ['position','normal','uv']){const a=g.attributes[k];n.setAttribute(k,new THREE.BufferAttribute(a.array.slice(q.start*a.itemSize,(q.start+q.count)*a.itemSize),a.itemSize))}return n})}
/* same, but the shape is drawn in (z,y) and extruded along X between x0 and x1 */
const exX=(s,x0,x1,bev,seg)=>ex(s,-x1,-x0,bev,seg).map(g=>g.rotateY(-PI/2));
class Rig{constructor(part,parent){this.p=part;this.g=new THREE.Group();parent?.add(this.g);this.m=new Map}
 add(g,m){(Array.isArray(g)?g:[g]).forEach((q,i)=>{const k=Array.isArray(m)?m[i]:m;if(k){this.m.has(k)||this.m.set(k,[]);this.m.get(k).push(q)}});return this}
 done(cast=true){for(const[m,gs]of this.m){const f=gs.map(g=>g.index?g.toNonIndexed():g);let n=0;f.forEach(g=>n+=g.attributes.position.count);const o=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2]]){const a=new Float32Array(n*s);let c=0;for(const g of f){a.set(g.attributes[k].array,c);c+=g.attributes[k].array.length}o.setAttribute(k,new THREE.BufferAttribute(a,s))}
  const e=new THREE.Mesh(o,m);e.castShadow=cast&&!m.transparent;e.receiveShadow=true;e.userData.part=this.p;this.g.add(e)}this.m.clear();return this.g}}
const inst=(geo,mat,list,part,parent)=>{const m=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Object3D();list.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(q[3]||0,q[4]||0,q[5]||0);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=m.receiveShadow=true;m.userData.part=part;m.userData.inst=1;parent.add(m);return m};
const bolt=new THREE.CylinderGeometry(.55,.55,.6,6);

/* ---- moving parts ---- */
function piston(){const g=new THREE.Group();const p=[[0,2.75],[3.6,2.75],[3.9,3.0],[4.2,3.1],[4.26,3.02]];
 for(const y of [2.55,1.9,1.25])p.push([4.26,y+.13],[3.9,y+.13],[3.9,y-.13],[4.26,y-.13]);p.push([4.24,.6],[4.25,-2.2],[3.8,-2.2],[3.75,.7],[0,1.0]);
 const c=new Rig('piston',g);c.add(lathe(p.slice(0,5)),T.crown).add(lathe(p.slice(4)),T.piston).done();
 const r=new Rig('rings',g);for(const y of [2.55,1.9,1.25])r.add(cyl(4.31,.2,{n:56}).translate(0,y,0),y<1.5?T.brass:T.bright);r.done();
 new Rig('pin',g).add(cylX(1.08,7.9,0),T.bright).done();return g}
function rod(){const g=new THREE.Group(),r=new Rig('rod',g);
 const big=new THREE.Shape();big.absarc(0,0,3.35,0,2*PI);big.holes.push(circ(0,0,2.42));r.add(exX(big,-1.15,1.15,.14,28),T.forge);
 const sm=new THREE.Shape();sm.absarc(0,L,1.75,0,2*PI);sm.holes.push(circ(0,L,1.1));r.add(exX(sm,-1.15,1.15,.12),T.forge);
 r.add(exX(poly([[-1.9,2.7],[1.9,2.7],[1.05,L-1.3],[-1.05,L-1.3]]),-.28,.28),T.forge);
 for(const s of [-1,1])r.add(exX(poly([[s*1.95,2.6],[s*1.35,2.9],[s*.72,L-1.4],[s*1.12,L-1.4]]),-.85,.85,.08),T.forge);
 for(const s of [-1,1]){r.add(new THREE.BoxGeometry(2.2,2.0,1.15).translate(0,-.1,s*3.45),T.forge);r.add(new THREE.CylinderGeometry(.42,.42,.6,6).translate(0,-1.35,s*3.45),T.dark)}
 r.add(cylX(2.44,2.4,0,{open:true}),T.brass).done();return g}
function web(r,x,bev=.16){const s=new THREE.Shape();s.moveTo(3.0,3.6);s.absarc(0,R,3.05,-.25,PI+.25,false);s.lineTo(-3.2,.6);s.lineTo(-6.0,-2.6);s.absarc(0,0,6.6,PI+.42,2*PI-.42,false);s.lineTo(3.2,.6);s.closePath();return exX(s,x-1,x+1,bev,28)}
/* crank throw at cylinder i: dir=+1 pin up at theta 0, -1 pin down */
function crank(single){const g=new THREE.Group(),r=new Rig('crank',g),w=new Rig('weight',g);const list=single?[[0,1]]:[[cx(0),1],[cx(1),-1],[cx(2),-1],[cx(3),1]];
 for(const[x,s]of list){r.add(cylX(2.4,2.9,x).translate(0,s*R,0),T.steel);for(const e of single?[-1]:[-1,1]){const q=web(r,x+e*2.4);if(s<0)q.forEach(k=>k.rotateX(PI));w.add(q,T.forge)}}
 if(single)r.add(cylX(2.7,3.4,-5),T.steel);else{for(let i=0;i<5;i++)r.add(cylX(2.7,2.9,mx(i)),T.steel);r.add(cylX(2.0,5,-22.6),T.steel).add(cylX(3.6,2.2,21.4),T.steel)}
 r.done();w.done();return g}
const vGeo=(fr)=>lathe([[0,-.02],[fr-.12,-.02],[fr,.12],[fr-.05,.3],[fr*.62,.62],[.55,1.35],[.3,2.4],[.3,9.4],[0,9.4]],32);
const spG=(()=>{class H extends THREE.Curve{getPoint(t){const a=t*2*PI*6.5;return new V3(Math.cos(a)*1.0,t,Math.sin(a)*1.0)}}const g=new THREE.TubeGeometry(new H,lite?90:150,.16,6);const p=g.attributes.position;return g})();
/* a valve with spring and bucket; s=+1 intake, -1 exhaust */
function valve(x,s){const t=new THREE.Group();t.position.set(x,VS[0],VS[1]*s);t.rotation.x=SB*s;const k=s>0?'I':'E';
 const mv=new THREE.Group();t.add(mv);new Rig('valve'+k,mv).add(vGeo(s>0?1.65:1.45),s>0?T.bright:T.heat).add(cyl(1.25,.35,{t:1.05}).translate(0,8.35,0),T.steel).done();
 new Rig('tappet',mv).add(cyl(1.5,1.25).translate(0,9.375,0),T.dark).done();
 const sp=new THREE.Mesh(spG,T.spring);sp.castShadow=true;sp.userData.part='spring';sp.position.y=5.55;t.add(sp);
 new Rig('guide',t).add(cyl(.55,2.6,{n:20}).translate(0,4.3,0),T.brass).done();
 t.userData={mv,sp,s};return t}
function lobe(c,off,s){const n=120,p=[],dl=1e-3;for(let i=0;i<n;i++){const a=i/n*2*PI-PI,h=lob(a),dh=(lob(a+dl)-lob(a-dl))/(2*dl);p.push([(CR+h)*Math.sin(a)+dh*Math.cos(a),(CR+h)*Math.cos(a)-dh*Math.sin(a)])}
 const a0=PI+SB*s-(c+off)/2*D;return poly(p).getPoints&&[poly(p),a0]}
function cam(s,list,x0,x1,part){const g=new THREE.Group();g.position.set(0,CAMY,CAMZ*s);const r=new Rig(part,g);r.add(cylX(1.1,x1-x0,(x0+x1)/2),T.steel);
 for(const[x,off]of list){const[sh,a0]=lobe(s>0?C_IN:C_EX,off,s);r.add(exX(sh,x-.7,x+.7,.06,4).map(q=>q.rotateX(a0)),T.steel)}r.done();return g}
function gear(r,n,w,x,mat,part,parent,hub){const s=new THREE.Shape(),N=n*4;for(let i=0;i<=N;i++){const a=i/N*2*PI,q=(i%4===1||i%4===2)?r+.24:r-.26;i?s.lineTo(Math.sin(a)*q,Math.cos(a)*q):s.moveTo(0,q)}
 if(hub)for(let i=0;i<5;i++){const a=i/5*2*PI+.3;s.holes.push(circ(Math.sin(a)*r*.56,Math.cos(a)*r*.56,r*.19))}
 return new Rig(part,parent).add(exX(s,x-w/2,x+w/2),mat).add(cylX(hub?1.6:1.9,w+.7,x),T.dark).add(cylX(.32,.2,x-w/2-.05).translate(0,r*.86,0),T.red).done()}
/* gas volume */
const GASG=(()=>{const a=new THREE.CylinderGeometry(1,1,1,36,1,false,PI/2,PI).translate(0,.5,0),b=new THREE.PlaneGeometry(2,1).translate(0,.5,0);const r=new Rig('x');r.add([a,b],T.alu);return r.done().children[0].geometry})();
function gas(){const u={uCam:{value:new V3},uCol:{value:new THREE.Color},uDen:{value:0},uHot:{value:0},uFr:{value:0},uH:{value:1},uT:TIME};const m=new THREE.Mesh(GASG,new THREE.ShaderMaterial({vertexShader:GASV,fragmentShader:GASF,uniforms:u,defines:{GN:lite?9:16},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));m.userData.gas=1;m.renderOrder=3;return m}
const COL={i:[.16,.42,.95],c:[.50,.34,.95],p:[1,.4,.1],e:[.34,.28,.24]};
function setGas(m,phi,crown,flame){const h=22.55-crown;m.position.y=crown;m.scale.set(4.25,h,4.25);const u=m.material.uniforms;u.uH.value=h;let den,hot=0,fr=0,c;
 const comp=8.6/Math.max(h,.9);if(phi<180){c=COL.e;den=.25;hot=1.9*Math.exp(-phi/62)*Math.min(1,(phi+15)/18);fr=(phi+15)/40*6.5}else if(phi<360){c=COL.e;den=.75}else if(phi<540){c=COL.i;den=.75*Math.min(1,(phi-360)/50)}else{c=COL.c;den=Math.min(.7*comp,3);if(phi>705){hot=1.9*(phi-705)/18;fr=(phi-705)/40*6.5}}
 u.uCol.value.setRGB(...c);u.uDen.value=den;u.uHot.value=flame?hot:0;u.uFr.value=fr;return hot}
function plug(parent,part='plug'){const g=new THREE.Group();new Rig(part,g).add(lathe([[0,23.05],[.34,23.05],[.38,23.5],[.58,23.55],[.6,25],[1.02,25.05],[1.02,25.3]],24),T.steel).add(new THREE.CylinderGeometry(1.05,1.05,.95,6).translate(0,25.7,0),T.steel).add(lathe([[.85,26.15],[.72,26.4],[.62,29],[.42,29.1]],24),T.white).add(cyl(.32,.9,{n:16}).translate(0,29.5,0),T.brass).add(cyl(.12,.35,{n:10}).translate(0,22.9,0),T.brass).add(new THREE.BoxGeometry(.18,.12,.62).translate(0,22.55,.22),T.steel).add(new THREE.BoxGeometry(.18,.6,.13).translate(0,22.82,.5),T.steel).done();
 const s=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(30,38,70)}));s.position.y=22.72;s.userData.fx=1;g.add(s);g.userData.spark=s;parent.add(g);return g}

/* ================= full engine, cut along the plane z=0 (the +Z half of the castings is removed) ================= */
function full(){const root=new THREE.Group(),G={},grp=(k,e)=>{const g=G[k]=new THREE.Group();g.userData.ex=new V3(...e);root.add(g);return g};
 const W=20.6,RC=[T.red,T.iron];
 /* block */
 let g=grp('block',[0,0,0]);const b=new Rig('block',g);
 const pil=(x,a,bw)=>poly([[x-a[0],DECK],[x+a[1],DECK],[x+a[1],9.4],[x+bw[1],8],[x+bw[1],-3],[x-bw[0],-3],[x-bw[0],8],[x-a[0],9.4]]);
 for(let i=1;i<4;i++)b.add(ex(pil(mx(i),[.48,.48],[1.2,1.2]),-8.4,0),RC);
 b.add(ex(pil(mx(0),[1.4,.48],[1.4,1.2]),-8.4,0),RC).add(ex(pil(mx(4),[.48,1.4],[1.2,1.4]),-8.4,0),RC);
 b.add(exX(poly([[-7.0,DECK],[-7.0,10],[-8.7,7],[-8.7,-3],[-9.5,-3],[-9.5,7.4],[-7.8,10.4],[-7.8,DECK]]),-W,W),[T.iron,T.iron]);
 b.add(new THREE.BoxGeometry(2*W,.8,.8).translate(0,-2.6,-9.6),T.iron);for(let i=0;i<9;i++)b.add(new THREE.BoxGeometry(.5,9.5,.7).translate(-W+2+i*4.65,15.6,-8.0),T.iron);for(let i=0;i<4;i++)b.add(cyl(1.5,.5).rotateX(PI/2).translate(cx(i),14,-7.9),T.brass);
 const dk=new THREE.Shape();dk.moveTo(-W,0);for(let i=0;i<4;i++){dk.lineTo(cx(i)-4.32,0);dk.absarc(cx(i),0,4.32,PI,0,true)}dk.lineTo(W,0);dk.lineTo(W,7.8);dk.lineTo(-W,7.8);dk.closePath();b.add(ex(dk,0,.3).map(q=>q.rotateX(-PI/2).translate(0,DECK-.3,0)),T.alu);b.done();
 const li=new Rig('liner',g);for(let i=0;i<4;i++)li.add(cyl(4.33,14.6,{open:true,a:PI/2,l:PI,n:40}).translate(cx(i),DECK-7.3,0),T.bore);li.done();
 const be=new Rig('bearing',g);for(let i=0;i<5;i++)be.add(cylX(2.86,2.2,mx(i),{open:true}),T.brass);be.done();
 inst(bolt,T.dark,[...Array(10)].map((_,i)=>[-19+i*4.22,-2.2,-10.1,PI/2]),'block',g);
 /* pan */
 g=grp('pan',[0,-15,3]);const pn=new Rig('pan',g);const ps=poly([[0,-10.2],[-6,-10.2],[-7.6,-9],[-8.8,-3.1],[-10,-3.1],[-10,-3.6],[-9.3,-3.6],[-8.1,-9.4],[-6.2,-10.8],[0,-10.8]]);pn.add(exX(ps,-W,W),[T.black,T.black]);
 for(const x of [-W,W-.6])pn.add(exX(poly([[0,-3.1],[-8.9,-3.1],[-7.8,-9.2],[-6,-10.4],[0,-10.4]]),x,x+.6),T.black);pn.add(new THREE.BoxGeometry(2*W,.6,.12).translate(0,-10.5,.03),T.red).add(cyl(.9,.6,{n:6}).translate(12,-11,-4),T.brass).done();
 new Rig('oil',g).add(new THREE.BoxGeometry(2*W-1.3,2.6,7.4).translate(0,-8.85,-3.75),T.oil).done(false);
 inst(bolt,T.steel,[...Array(12)].map((_,i)=>[-19.4+i*3.53,-3.9,-9.65]),'pan',g);
 /* gasket, head */
 g=grp('gasket',[0,6.5,0]);const gs=dk.clone();new Rig('gasket',g).add(ex(gs,0,.18).map(q=>q.rotateX(-PI/2).translate(0,DECK,0)),T.copper).done();
 g=grp('head',[0,14,0]);const h=new Rig('head',g),pt=[[-W,22]];for(let i=0;i<4;i++){const c=cx(i);pt.push([c-4,22],[c-3.6,22.9],[c-.62,23.15],[c-.62,24.9],[c+.62,24.9],[c+.62,23.15],[c+3.6,22.9],[c+4,22])}pt.push([W,22],[W,27.9]);for(let i=3;i>=0;i--){const c=cx(i);pt.push([c+1.4,27.9],[c+1.4,25.3],[c-1.4,25.3],[c-1.4,27.9])}pt.push([-W,27.9]);
 h.add(ex(poly(pt),-8.2,0),[T.red,T.alu]).add(new THREE.BoxGeometry(2*W,6,.6).translate(0,25,-8.4),T.alu);
 h.add(exX(poly([[-8.1,27.9],[-8.1,33.8],[-9,33.8],[-9,27.9]]),-W,W),T.alu);for(const x of [-W,W-.8])h.add(ex(poly([[x,27.9],[x+.8,27.9],[x+.8,33.8],[x,33.8]]),-8.2,0),[T.red,T.alu]);
 for(let i=0;i<5;i++){const x=i===0?mx(0)+.3:i===4?mx(4)-.3:mx(i),s=new THREE.Shape();s.moveTo(-CAMZ-2,CAMY+.1);s.lineTo(-CAMZ-2,CAMY-2.2);s.lineTo(-1.4,30.2);s.lineTo(-1.4,27.9);s.lineTo(1.4,27.9);s.lineTo(1.4,30.2);s.lineTo(CAMZ+2,CAMY-2.2);s.lineTo(CAMZ+2,CAMY+.1);s.lineTo(CAMZ+1.15,CAMY+.1);s.absarc(CAMZ,CAMY,1.15,0,PI,true);s.lineTo(-CAMZ+1.15,CAMY+.1);s.absarc(-CAMZ,CAMY,1.15,0,PI,true);s.closePath();h.add(exX(s,x-.6,x+.6,.05),T.alu);
  for(const z of [-1,1]){const c=new THREE.Shape();c.moveTo(z*CAMZ-2,CAMY+.12);c.lineTo(z*CAMZ-1.15,CAMY+.12);c.absarc(z*CAMZ,CAMY,1.15,PI,0,true);c.lineTo(z*CAMZ+2,CAMY+.12);c.lineTo(z*CAMZ+1.4,CAMY+1.9);c.lineTo(z*CAMZ-1.4,CAMY+1.9);c.closePath();h.add(exX(c,x-.55,x+.55,.05),T.forge)}}h.done();
 const bl=[];for(let i=0;i<5;i++)for(const z of [-1,1])bl.push([i===0?mx(0)+.3:i===4?mx(4)-.3:mx(i),CAMY+2.1,z*CAMZ]);inst(bolt,T.dark,bl,'head',g);
 const po=new Rig('portI',g);for(let i=0;i<4;i++)for(const x of [-1.95,1.95])po.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(cx(i)+x,22.7,2.3),new V3(cx(i)+x,24.7,3.2),new V3(cx(i)+x*.8,26.2,5.6),new V3(cx(i)+x*.55,27.2,9.5)]),20,1.35,18),T.glassB);po.done(false);
 /* valves, plugs, cams, cover */
 g=grp('valves',[0,21,0]);const vs=[];for(let i=0;i<4;i++)for(const s of [1,-1])for(const x of [-1.95,1.95]){const v=valve(cx(i)+x,s);v.userData.i=i;vs.push(v);g.add(v)}
 g=grp('plugs',[0,24,13]);const pl=[];for(let i=0;i<4;i++){const p=plug(g);p.position.x=cx(i);pl.push(p)}
 g=grp('cams',[0,29,0]);const li2=o=>[0,1,2,3].flatMap(i=>[[cx(i)-1.95,OFF[i]],[cx(i)+1.95,OFF[i]]]);const cI=cam(1,li2(),-23.4,19.8,'camI'),cE=cam(-1,li2(),-23.4,19.8,'camE');g.add(cI,cE);
 g=grp('cover',[0,37,0]);const cv=new Rig('cover',g);const cs=new THREE.Shape();cs.moveTo(-9,33.8);cs.bezierCurveTo(-9.2,38.6,-7.4,38.9,-5,38.9);cs.lineTo(0,38.4);cs.lineTo(0,37.8);cs.lineTo(-4.8,38.3);cs.bezierCurveTo(-7,38.3,-8.4,37.8,-8.3,33.8);cs.closePath();cv.add(exX(cs,-W,W),T.black);
 const ce=new THREE.Shape();ce.moveTo(-9,33.8);ce.bezierCurveTo(-9.2,38.6,-7.4,38.9,-5,38.9);ce.lineTo(0,38.4);ce.lineTo(0,33.8);ce.closePath();for(const x of [-W,W-.5])cv.add(exX(ce,x,x+.5),T.black);cv.add(new THREE.BoxGeometry(2*W,.6,.12).translate(0,38.1,.03),T.red);for(let i=0;i<7;i++)cv.add(new THREE.BoxGeometry(.5,.5,5.4).translate(-16+i*5.33,38.85,-3.6),T.black);cv.add(cyl(1.7,1.3).translate(12,39.3,-5.6),T.dark).done();
 /* crank, pistons, rods */
 g=grp('crank',[0,-7,17]);const ck=crank();g.add(ck);
 g=grp('pist',[0,3,17]);const ps2=[],rs=[];for(let i=0;i<4;i++){const p=piston(),r=rod();p.position.x=r.position.x=cx(i);g.add(p,r);ps2.push(p);rs.push(r)}
 /* flywheel */
 g=grp('fly',[15,-7,17]);const fw=new THREE.Group();g.add(fw);const f=new Rig('fly',fw);const fs=new THREE.Shape();fs.absarc(0,0,13.4,0,2*PI);for(let i=0;i<8;i++)fs.holes.push(circ(Math.sin(i*PI/4)*7.4,Math.cos(i*PI/4)*7.4,1.2));f.add(exX(fs,22.4,24.4,.15,48),T.forge).add(cylX(12.2,.5,24.6,{n:64}),T.steel).add(cylX(3.4,1.2,24.8),T.dark).done();
 inst(new THREE.BoxGeometry(1.5,.75,.42),T.dark,[...Array(110)].map((_,i)=>{const a=i/110*2*PI;return[23.4,Math.cos(a)*13.6,Math.sin(a)*13.6,a]}),'fly',fw);
 inst(new THREE.CylinderGeometry(.6,.6,.7,6).rotateZ(PI/2),T.bright,[...Array(8)].map((_,i)=>[25.6,Math.cos(i*PI/4+.3)*2.5,Math.sin(i*PI/4+.3)*2.5]),'fly',fw);
 /* timing: sprockets + chain */
 g=grp('time',[-13,8,6]);const TX=-22.3,KR=2.4,GR=4.8;const sk=new THREE.Group(),s1=new THREE.Group(),s2=new THREE.Group();s1.position.set(0,CAMY,CAMZ);s2.position.set(0,CAMY,-CAMZ);g.add(sk,s1,s2);gear(KR,20,.7,TX,T.steel,'sprK',sk);gear(GR,40,.7,TX,T.steel,'sprC',s1,1);gear(GR,40,.7,TX,T.steel,'sprC',s2,1);
 const C=[[-CAMZ,CAMY,GR],[CAMZ,CAMY,GR],[0,0,KR]],tg=C.map((a,i)=>{const c=C[(i+1)%3],dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy),d=[dx/l,dy/l],s=(a[2]-c[2])/l,q=Math.sqrt(1-s*s);return[d[0]*s-d[1]*q,d[1]*s+d[0]*q]});
 const path=[];C.forEach((c,i)=>{const a=tg[(i+2)%3],b=tg[i];let A=Math.atan2(a[1],a[0]),E=Math.atan2(b[1],b[0]);while(E>A)E-=2*PI;const n=40;for(let k=0;k<=n;k++){const t=A+(E-A)*k/n;path.push([c[0]+Math.cos(t)*c[2],c[1]+Math.sin(t)*c[2]])}});path.push(path[0]);
 const len=[0];for(let i=1;i<path.length;i++)len.push(len[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));const TL=len.at(-1),NL=2*Math.round(TL/(2*PI*KR/20)/2);
 const lk=new Rig('chain');lk.add(new THREE.BoxGeometry(.16,.66,.5).translate(-.52,0,0),T.chain).add(new THREE.BoxGeometry(.16,.66,.5).translate(.52,0,0),T.chain).add(new THREE.CylinderGeometry(.2,.2,1.1,8).rotateZ(PI/2).translate(0,.3,0),T.chain);const chain=new THREE.InstancedMesh(lk.done().children[0].geometry,T.chain,NL);chain.castShadow=true;chain.frustumCulled=false;chain.userData.part='chain';chain.userData.inst=1;g.add(chain);
 const o=new THREE.Object3D();const setChain=th=>{let k=0;const s0=mod(th*KR,TL/NL);for(let i=0;i<NL;i++){const s=s0+i*TL/NL;while(k<len.length-2&&len[k+1]<s)k++;const t=(s-len[k])/(len[k+1]-len[k]||1),a=path[k],b=path[k+1];o.position.set(TX,a[1]+(b[1]-a[1])*t,a[0]+(b[0]-a[0])*t);o.rotation.set(Math.atan2(b[0]-a[0],b[1]-a[1]),0,0);o.updateMatrix();chain.setMatrixAt(i,o.matrix)}chain.instanceMatrix.needsUpdate=true};
 const pu=new THREE.Group();G.crank.add(pu);const pp=[[1.8,-1.3],[6.2,-1.3],[6.2,-.9],[5.6,-.7],[6.2,-.45],[5.6,-.2],[6.2,.05],[5.6,.3],[6.2,.55],[6.2,1.1],[5,1.1],[4.6,.5],[2.4,.5],[2.2,1.2],[0,1.2]];new Rig('pulley',pu).add(lathe(pp,56).rotateZ(PI/2).translate(-25,0,0),T.dark).done();
 /* exhaust manifold */
 g=grp('mani',[0,5,-17]);const mn=new Rig('mani',g);mn.add(new THREE.BoxGeometry(36,4.4,.8).translate(0,25,-9.1),T.heat);for(let i=0;i<4;i++)mn.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(cx(i),25,-9.2),new V3(cx(i),25,-12),new V3(cx(i)*.75,22,-14.5),new V3(cx(i)*.3,15,-15),new V3((i-1.5)*1.3,8,-15)]),40,1.6,20),T.heat);mn.add(cyl(3.1,5,{t:3.6}).translate(0,5.5,-15),T.heat).add(cyl(4,.8).translate(0,2.8,-15),T.dark).done();
 /* stand */
 const st=G.stand=new THREE.Group();root.add(st);const sr=new Rig('stand',st);for(const x of [-17,17]){sr.add(new THREE.BoxGeometry(1.6,15,1.6).translate(x,-9.6,-11.2),T.black).add(new THREE.BoxGeometry(2.6,.9,26).translate(x,-16.6,-2),T.black).add(new THREE.BoxGeometry(1.4,5.6,1.4).translate(x,-13.6,4),T.black)}sr.add(new THREE.BoxGeometry(34,1.2,1.2).translate(0,-15.4,-11.2),T.black).done();
 const gasM=[0,1,2,3].map(i=>{const m=gas();m.position.x=cx(i);G.block.add(m);return m});
 root.userData.set=(th,e,o2)=>{for(const k in G)if(G[k].userData.ex)G[k].position.copy(G[k].userData.ex).multiplyScalar(e);G.stand.visible=e<.01;ck.rotation.x=fw.rotation.x=sk.rotation.x=pu.rotation.x=th;cI.rotation.x=cE.rotation.x=s1.rotation.x=s2.rotation.x=th/2;setChain(th);let hp=null,hot=0;
  for(let i=0;i<4;i++){const a=th+(i===1||i===2?PI:0),phi=mod(th/D-OFF[i],720),y=pinY(a);ps2[i].position.y=y;rs[i].position.y=R*Math.cos(a);rs[i].position.z=R*Math.sin(a);rs[i].rotation.x=Math.atan2(-R*Math.sin(a),y-R*Math.cos(a));const q=setGas(gasM[i],phi,y+3.1,o2.flame);gasM[i].visible=e<.03;if(q>hot){hot=q;hp=new V3(cx(i),y+5,-1)}pl[i].userData.spark.visible=phi>703||phi<6}
  for(const v of vs){const u=v.userData,l=lift(mod(th/D-OFF[u.i],720),u.s>0?C_IN:C_EX);u.mv.position.y=-l;u.sp.scale.y=2.75-l}return{hot:e<.03?hot:0,hp}};
 root.userData.G=G;root.userData.a={cI,cE,ck,ps2,rs,vs,pl,fw,s1,sk};return root}

/* ================= one cylinder, cut across the crank axis (plane x=0, looking from the rear) ================= */
function single(){const root=new THREE.Group();const m=(p,s)=>p.map(q=>q.map((v,i)=>i%2?v:v*s)),RC=[T.red,T.alu],RI=[T.red,T.iron],X0=-5.2;
 const b=new Rig('block',root),w=new Rig('water',root);
 for(const s of [1,-1]){const o=poly(m([[4.36,DECK],[7.6,DECK],[7.6,9],[10.2,5.5],[10.2,-3],[9.2,-3],[9.2,5],[4.36,8.6]],s));const hz=new THREE.Path();[[5.3,20.6],[6.6,20.6],[6.6,11],[5.3,11.6]].forEach((q,i)=>i?hz.lineTo(q[0]*s,q[1]):hz.moveTo(q[0]*s,q[1]));hz.closePath();o.holes.push(hz);b.add(exX(o,X0,0),RI);w.add(exX(poly(m([[5.3,20.6],[6.6,20.6],[6.6,11],[5.3,11.6]],s)),X0,X0+1.2),T.teal)}
 b.add(exX(poly([[-10.2,9],[10.2,9],[10.2,-3],[-10.2,-3]]),X0-.6,X0),T.iron);b.done();w.done();
 new Rig('liner',root).add(cyl(4.33,14.6,{open:true,a:PI,l:PI,n:40}).translate(0,DECK-7.3,0),T.bore).done();
 const pn=new Rig('pan',root);pn.add(exX(poly([[-10.4,-3.1],[-8.8,-9.6],[-7,-10.9],[7,-10.9],[8.8,-9.6],[10.4,-3.1],[9.7,-3.1],[8.2,-9.2],[6.7,-10.3],[-6.7,-10.3],[-8.2,-9.2],[-9.7,-3.1]]),X0-.6,0),[T.red,T.black]).add(exX(poly([[-9.7,-3.1],[-8.2,-9.2],[-6.7,-10.3],[6.7,-10.3],[8.2,-9.2],[9.7,-3.1]]),X0-.6,X0-.1),T.black).done();
 new Rig('oil',root).add(exX(poly([[-7.75,-7.6],[-8.1,-9.1],[-6.7,-10.25],[6.7,-10.25],[8.1,-9.1],[7.75,-7.6]]),X0,-.05),T.oil).done(false);
 new Rig('gasket',root).add(new THREE.BoxGeometry(-X0,.18,3.2).translate(X0/2,DECK+.09,6),T.copper).add(new THREE.BoxGeometry(-X0,.18,3.2).translate(X0/2,DECK+.09,-6),T.copper).done();
 const h=new Rig('head',root),pI=new Rig('portI',root),pE=new Rig('portE',root);
 for(const s of [1,-1]){const y=0;h.add(exX(poly(m([[.62,23.05],[.78,22.98],[1.15,24.6],[1.7,26.1,4.2,26.6,8.4,27],[8.4,27.95],[1.35,27.95],[1.35,25.3],[.62,24.9]],1).map(q=>q.map((v,i)=>i%2?v:v*s))),X0,0),RC);
  h.add(exX(poly([[3.74,22.12],[4.36,21.98],[8.4,21.98],[8.4,24.3],[5.4,24.2,4.4,24,3.74,22.12]].map(q=>q.map((v,i)=>i%2?v:v*s))),X0,0),RC);
  h.add(exX(poly([[8.4,27.95],[8.4,33.6],[9.1,33.6],[9.1,27.2]].map(q=>[q[0]*s,q[1]])),X0,0),RC);(s>0?pI:pE).add(exX(poly([[.7,22.9],[3.8,22.1],[8.4,24.2],[8.4,27.1],[1.2,26]].map(q=>[q[0]*s,q[1]])),X0-.3,X0+.25),s>0?T.blue:T.rust)}
 h.add(exX(poly([[-9.1,27.95],[9.1,27.95],[9.1,33.6],[-9.1,33.6]]),X0-.5,X0),T.alu).done();pI.done();pE.done();
 const cv=new Rig('cover',root),c=new THREE.Shape();c.moveTo(-9.1,33.7);c.bezierCurveTo(-9.1,38.8,-7,39,-4.6,39);c.lineTo(4.6,39);c.bezierCurveTo(7,39,9.1,38.8,9.1,33.7);c.lineTo(8.4,33.7);c.bezierCurveTo(8.4,38,6.8,38.4,4.4,38.4);c.lineTo(-4.4,38.4);c.bezierCurveTo(-6.8,38.4,-8.4,38,-8.4,33.7);c.closePath();cv.add(exX(c,X0-.5,0),[T.red,T.black]);const c2=new THREE.Shape();c2.moveTo(-9,33.7);c2.bezierCurveTo(-9.1,38.8,-7,38.9,-4.6,38.9);c2.lineTo(4.6,38.9);c2.bezierCurveTo(7,38.9,9.1,38.8,9,33.7);c2.closePath();cv.add(exX(c2,X0-.5,X0),T.black).done();
 const vI=valve(-1.95,1),vE=valve(-1.95,-1),pl=plug(root),cI=cam(1,[[-1.95,0]],X0,-.6,'camI'),cE=cam(-1,[[-1.95,0]],X0,-.6,'camE'),ck=crank(true),p=piston(),r=rod(),gm=gas();gm.rotation.y=PI/2;gm.position.x=-.05;root.add(vI,vE,cI,cE,ck,p,r,gm);
 /* flow particles */
 const N=lite?130:240,ps=new Float32Array(N*3),cl=new Float32Array(N*3),sd=[...Array(N)].map(()=>[rnd(),rnd(),rnd(),rnd()]);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(ps,3));pg.setAttribute('color',new THREE.BufferAttribute(cl,3));const dots=new THREE.Points(pg,new THREE.PointsMaterial({size:.34,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));dots.frustumCulled=false;dots.userData.fx=1;dots.renderOrder=4;root.add(dots);
 const cur=new THREE.CatmullRomCurve3([new V3(0,25.8,13),new V3(0,25.6,8.6),new V3(0,25.2,5),new V3(0,23.9,2.9),new V3(0,22.6,2.2)]);const q=new V3;
 const flow=(phi,crown)=>{const li=lift(phi,C_IN)/LIFT,le=lift(phi,C_EX)/LIFT,s=li>le?1:-1,k=Math.max(li,le),pr=phi/75;for(let i=0;i<N;i++){const e=sd[i];let u=mod(e[0]+pr*(s>0?1:-1)*(.8+.4*e[3]),1);if(u<.6){cur.getPoint(u/.6,q);q.x=-1.95+(e[1]-.5)*2.2;q.y+=(e[2]-.5)*1.5;q.z=q.z*s+(e[3]-.5)*.9}else{const t=(u-.6)/.4,sd2=e[1]<.5?-1:1;q.set(-1.95+(e[2]-.7)*3*t,22.5-(.9*k)-t*(21.7-crown+.2)*(.3+.7*e[2]),s*2.2+sd2*(1.5+.5*t)*(s>0?1:.9)*(1-.5*t*e[3]));q.z=Math.max(-4,Math.min(4,q.z));q.x=Math.min(-.2,Math.max(-4,q.x));if(q.y<crown)q.y=crown+.1}
   q.toArray(ps,i*3);const a=k*Math.min(1,u*6)*(u>.9?(1-u)*10:1)*(e[3]*.7+.5);s>0?cl.set([.25*a,.75*a,2.1*a],i*3):cl.set([1.6*a,.62*a,.22*a],i*3)}pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true};
 root.userData.set=(th,o2)=>{const phi=mod(th/D,720),y=pinY(th);ck.rotation.x=th;cI.rotation.x=cE.rotation.x=th/2;p.position.y=y;r.position.set(0,R*Math.cos(th),R*Math.sin(th));r.rotation.x=Math.atan2(-R*Math.sin(th),y-R*Math.cos(th));for(const[v,c]of[[vI,C_IN],[vE,C_EX]]){const l=lift(phi,c);v.userData.mv.position.y=-l;v.userData.sp.scale.y=2.75-l}
  const hot=setGas(gm,phi,y+3.1,o2.flame);pl.userData.spark.visible=phi>703||phi<6;flow(phi,y+3.1);return{hot,hp:new V3(-1,y+5,0)}};
 root.userData.a={vI,vE,cI,cE,ck,p,r,pl};return root}
T.oil.envMapIntensity=.45;T.red.envMapIntensity=.8;return{full,single,MATS,T,OFF,mod,pinY,CAMY,CAMZ,lift,C_IN,C_EX,R,L}});
