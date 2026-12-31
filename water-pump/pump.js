/* Self-priming peripheral booster pump. 1 unit = 1 cm. X = shaft axis (motor at +X), Y up, Z = right when seen from the front.
   The hydraulic body is cut at x = XC; the front pieces are separate, removable parts. */
const PUMP=(()=>{
const V3=THREE.Vector3,PI=Math.PI,D=PI/180,XC=-.6,TY=9,TZ=15.9,TR=5.05,TH=5.15,B=[-.0,0];
const mod=(a,b)=>((a%b)+b)%b;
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
 blue:M(0x1f5f96,.1,.5,cast,.3,DS),rust:M(0x8a3a16,.2,.6,cast,.4,DS),teal:M(0x1a7f86,.1,.4,cast,.3,DS),heat:M(0x9a7a5c,1,.34,cast,.2),paint:M(0x1d5c50,.15,.42,cast,.5,{clearcoat:.6,clearcoatRoughness:.3,side:2}),tank:M(0x1c4c8c,.2,.36,cast,.25,{clearcoat:.8,clearcoatRoughness:.2,side:2}),rubber:M(0x23262b,0,.75,cast,.8,DS),plast:M(0xd9d4c6,0,.4,null,0),glassB:M(0x4aa3e8,0,.15,null,0,{transparent:true,opacity:.17,depthWrite:false,side:2}),chain:M(0xb08d4a,1,.28)};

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


const root=new THREE.Group(),G={},grp=(k,e)=>{const g=G[k]=new THREE.Group();g.userData.ex=new V3(...e);root.add(g);return g};
const pol=(r,a)=>[r*Math.cos(a*D),r*Math.sin(a*D)],arc=(r,a,b,n=40)=>[...Array(n+1)].map((_,i)=>pol(r,a+(b-a)*i/n));
const PR=[T.red,T.paint];
/* half pipe with its axis along Z or Y; side +1 keeps x>XC, -1 the front half, 0 all */
function pipe(r0,r1,a,b,side){const s=new THREE.Shape();if(side){const A=side>0?-PI/2:PI/2;s.absarc(XC,0,r1,A,A+PI,false);s.absarc(XC,0,r0,A+PI,A,true);s.closePath()}else{s.absarc(XC,0,r1,0,2*PI);s.holes.push(circ(XC,0,r0))}return ex(s,a,b,0,28)}
const pipeZ=(r0,r1,a,b,y,s)=>pipe(r0,r1,a,b,s).map(g=>g.translate(0,y,0)),pipeY=(r0,r1,a,b,z,s)=>pipe(r0,r1,a,b,s).map(g=>g.rotateX(-PI/2).translate(0,0,z));
/* ---- body ---- */
const out=[[-8.5,12.7],[-8.5,5.6],[-6.6,2.4],...arc(5.7,165,372,48),[6.8,1.9],[8.5,4],[8.5,14.2],[7.7,15],[-.4,15],[-.4,12.7]];
const cav=[[-8.45,7.0],[-7,7.0],[-7,4.4],[-5.7,2.8],...arc(4.5,160,385,56),[7,4.1],[7,8.4],[8.45,8.4],[8.45,9.6],[7,9.6],[7,13.2],[5.1,13.2],[5.1,14.95],[2.5,14.95],[2.5,13.2],[.6,13.2],[.6,5.2],...arc(3.72,79,110,10),[-1.5,5.2],[-1.5,11.5],[-7,11.5],[-7,9.6],[-8.45,9.6]];
const island=[...arc(4.55,33,53,8),[4.8,5.7],[6.3,4.75]];
let g=grp('body',[0,0,0]);const b=new Rig('body',g),bs=poly(out);{const p=new THREE.Path();cav.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();bs.holes.push(p)}
b.add(exX(bs,XC,3.4),PR).add(exX(poly(island),XC,3.4),PR);{const o=poly(out);o.holes.push(circ(0,0,1.0));b.add(exX(o,3.4,4.2),[T.paint,T.paint])}
{const o=new THREE.Shape();o.absarc(0,0,4.52,0,2*PI);o.holes.push(circ(0,0,1.0));b.add(exX(o,.62,3.4),[T.alu,T.alu])}
b.add(pipeY(1.32,1.95,14.95,17.2,3.8,1),[T.paint,T.paint]).add(new THREE.BoxGeometry(5,2.4,3).translate(1.6,-6.6,-3.4),T.paint).add(new THREE.BoxGeometry(5,2.4,3).translate(1.6,-6.6,3.4),T.paint).done();
new Rig('outlet',g).add(pipeY(1.2,1.62,17.2,30,3.8,1),[T.steel,T.steel]).add(pipeY(1.62,2.25,17.0,18.6,3.8,1),[T.brass,T.brass]).done();
/* base and tank foot */
new Rig('base',g).add(new THREE.BoxGeometry(27,.5,9).translate(7.5,-7.95,0),T.black).add(new THREE.BoxGeometry(4,.5,18).translate(1,-7.95,11),T.black).add(new THREE.BoxGeometry(2.4,11.6,.5).translate(1.2,-2,TZ),T.black).add(new THREE.BoxGeometry(5,.5,3.2).translate(1.2,3.75,TZ),T.black).done();
/* ---- front cover (with the front halves of the pipes) ---- */
g=grp('cover',[-15,0,0]);const c=new Rig('cover',g);c.add(exX(poly(out),-3.3,XC-.03,.25),[T.paint,T.paint]).add(cylX(4.9,1.1,-3.6,{n:56}),T.paint).add(cylX(2.2,.7,-4.3),T.paint).add(pipeY(1.32,1.95,14.95,17.2,3.8,-1),[T.paint,T.paint]).add(new THREE.BoxGeometry(.5,6,.7).translate(-3.5,9.2,-4),T.paint).add(new THREE.BoxGeometry(.5,6,.7).translate(-3.5,9.2,3.8),T.paint).done();
new Rig('outlet',g).add(pipeY(1.2,1.62,17.2,30,3.8,-1),[T.steel,T.steel]).add(pipeY(1.62,2.25,17.0,18.6,3.8,-1),[T.brass,T.brass]).done();
{const l=[[-7.7,6.4],[-7.7,11.9],[-4.2,12.1],[-1,12.1],[1,14.3],[7.4,14],[7.8,8],[7.6,4.4],...[200,235,270,305,340].map(a=>pol(5.2,a))];inst(bolt,T.steel,l.map(q=>[-3.5,q[1],q[0],0,0,PI/2]),'cover',g)}
/* ---- inlet: pipe, strainer, check valve ---- */
g=grp('inlet',[0,0,-9]);const IY=8.3;new Rig('inlet',g).add(pipeZ(1.32,2.0,-10.6,-8.5,IY,1),[T.paint,T.paint]).add(pipeZ(1.2,1.62,-24,-10.6,IY,1),[T.steel,T.steel]).add(pipeZ(1.62,2.25,-12,-10.4,IY,1),[T.brass,T.brass]).done();
const inF=new Rig('inlet',G.cover);inF.add(pipeZ(1.32,2.0,-10.6,-8.5,IY,-1),[T.paint,T.paint]).add(pipeZ(1.2,1.62,-24,-10.6,IY,-1),[T.steel,T.steel]).add(pipeZ(1.62,2.25,-12,-10.4,IY,-1),[T.brass,T.brass]).done();
g=grp('filter',[0,0,-5.5]);{const f=new Rig('filter',g);for(let i=0;i<6;i++)f.add(new THREE.TorusGeometry(1.12-.1*i,.06,6,32).translate(XC,IY,-9+-.42*i),T.plast);f.done();inst(new THREE.CylinderGeometry(.035,.035,2.25,5).rotateX(PI/2),T.plast,[...Array(26)].map((_,i)=>{const a=i/26*2*PI;return[XC+Math.cos(a)*.86,IY+Math.sin(a)*.86,-10.05]}),'filter',g)}
g=grp('check',[0,0,-3]);const ckv=new THREE.Group();ckv.position.set(XC+.3,IY,-7.5);g.add(ckv);new Rig('check',ckv).add(cyl(1.55,.28).rotateX(PI/2),T.rubber).add(cyl(1.15,.3).rotateX(PI/2).translate(0,0,.28),T.brass).add(cyl(.22,2.6,{n:12}).rotateX(PI/2).translate(0,0,1.4),T.steel).done();
class H extends THREE.Curve{getPoint(t){const a=t*2*PI*5;return new V3(Math.cos(a)*.75,Math.sin(a)*.75,t)}}const spr=new THREE.Mesh(new THREE.TubeGeometry(new H,100,.09,6),T.steel);spr.userData.part='check';spr.castShadow=true;spr.position.set(XC+.3,IY,-7.1);g.add(spr);new Rig('check',g).add(new THREE.BoxGeometry(.5,3.1,.3).translate(XC+.3,IY,-4.9),T.brass).done();
/* ---- impeller, seal ---- */
g=grp('imp',[-8,0,0]);const imp=new THREE.Group();g.add(imp);{const s=new THREE.Shape();s.absarc(0,0,3.02,0,2*PI);for(let i=0;i<4;i++)s.holes.push(circ(...pol(1.95,i*90+45),.38));s.holes.push(circ(0,0,.72));new Rig('imp',imp).add(exX(s,-.42,.42,.06,40),T.brass).add(exX((()=>{const q=new THREE.Shape();q.absarc(0,0,3.6,0,2*PI);q.holes.push(circ(0,0,2.98));return q})(),-.1,.1),T.brass).add(cylX(1.15,1.05,0),T.brass).done();
 inst(new THREE.BoxGeometry(.84,.62,.12),T.brass,[...Array(42)].map((_,i)=>{const a=i/42*2*PI;return[0,Math.cos(a)*3.28,Math.sin(a)*3.28,a]}),'imp',imp)}
g=grp('seal',[4,0,0]);new Rig('seal',g).add(cylX(1.5,.5,4.5),T.white).add(cylX(1.35,.45,5.0),T.rubber).add(cylX(1.2,.5,5.5),T.steel).add(new THREE.TorusGeometry(1.0,.1,8,30).rotateY(PI/2).translate(5.95,0,0),T.steel).add(new THREE.TorusGeometry(1.0,.1,8,30).rotateY(PI/2).translate(6.25,0,0),T.steel).done();
/* ---- motor ---- */
const MX=2;g=grp('rotor',[12,0,0]);const ro=new THREE.Group();g.add(ro);new Rig('rotor',ro).add(cylX(2.75,6,MX+9.5,{n:56}),T.forge).add(cylX(2.6,.5,MX+6.3),T.alu).add(cylX(2.6,.5,MX+12.7),T.alu).add(cylX(.7,19.4+MX,(MX+19)/2-.2),T.steel).done();
inst(new THREE.BoxGeometry(6,.16,.1),T.alu,[...Array(28)].map((_,i)=>{const a=i/28*2*PI;return[MX+9.5,Math.cos(a)*2.76,Math.sin(a)*2.76,a]}),'rotor',ro);
new Rig('bearingB',g).add([5.4,15.2].map(x=>cylX(1.75,1,MX+x)),T.bright).add([5.4,15.2].map(x=>cylX(1.3,1.04,MX+x)),T.dark).done();
g=grp('stator',[15,16,-9]);{const s=new THREE.Shape();s.absarc(0,0,4.85,0,2*PI);const p=new THREE.Path();for(let i=0;i<=192;i++){const a=i/192*360,q=pol((i%8<5)?2.9:3.6,a);i?p.lineTo(...q):p.moveTo(...q)}s.holes.push(p);const r=new Rig('stator',g);r.add(exX(s,MX+6.6,MX+12.4),T.dark);for(const x of [5.9,13.1])r.add(new THREE.TorusGeometry(3.95,.72,14,60).rotateY(PI/2).translate(MX+x,0,0),T.copper);r.done();
 inst(new THREE.TorusGeometry(.78,.09,6,18),T.copper,[5.9,13.1].flatMap(x=>[...Array(46)].map((_,i)=>{const a=i/46*2*PI;return[MX+x,Math.cos(a)*3.95,Math.sin(a)*3.95,a+PI/2]})),'stator',g)}
g=grp('house',[14,31,-13]);{const s=new THREE.Shape();s.absarc(0,0,5.35,0,2*PI);s.holes.push(circ(0,0,4.9));const r=new Rig('house',g);r.add(exX(s,MX+4,MX+15.6,0,48),T.alu);const f=new THREE.Shape();f.absarc(0,0,5.9,0,2*PI);f.holes.push(circ(0,0,1.75));r.add(exX(f,MX+2.25,MX+4,.12,48),T.alu).add(exX(f,MX+15.2,MX+16.2,.12,48),T.alu);r.add(new THREE.BoxGeometry(8,2,2).translate(MX+9.6,-6.6,3.2),T.alu).add(new THREE.BoxGeometry(8,2,2).translate(MX+9.6,-6.6,-3.2),T.alu).done();
 inst(new THREE.BoxGeometry(11,.95,.22),T.alu,[...Array(40)].map((_,i)=>{const a=(i+.5)/40*2*PI;return[MX+9.6,Math.cos(a)*5.75,Math.sin(a)*5.75,a]}),'house',g)}
g=grp('box',[14,37,-13]);new Rig('box',g).add(new THREE.BoxGeometry(6.4,2.6,5).translate(MX+9,7.6,0),T.black).add(new THREE.BoxGeometry(6.7,.4,5.3).translate(MX+9,9.1,0),T.black).add(cylX(1.0,4.6,MX+9).translate(0,10.3,0),T.white).add(cylX(.55,1.4,MX+13).translate(0,7.4,0),T.black).done();
g=grp('fan',[20,0,0]);const fan=new THREE.Group();g.add(fan);{const r=new Rig('fan',fan);r.add(cylX(1.5,1.6,MX+17.7),T.blue);for(let i=0;i<7;i++)r.add(new THREE.BoxGeometry(.22,3.4,2.2).rotateY(.75).translate(MX+17.7,2.9,0).rotateX(i/7*2*PI),T.blue);r.done()}
g=grp('fanc',[30,0,0]);{const s=new THREE.Shape();s.absarc(0,0,5.95,0,2*PI);s.holes.push(circ(0,0,5.7));const r=new Rig('fanc',g);r.add(exX(s,MX+16,MX+19.6,0,48),T.black);for(const q of [1.2,2.3,3.4,4.5,5.6])r.add(new THREE.TorusGeometry(q,.16,8,56).rotateY(PI/2).translate(MX+19.7,0,0),T.black);for(let i=0;i<4;i++)r.add(new THREE.BoxGeometry(.3,11.6,.35).rotateX(i*PI/4).translate(MX+19.75,0,0),T.black);r.done()}
/* ---- pressure side: adapter, switch, gauge, tank ---- */
g=grp('switch',[-6,16,-2]);new Rig('switch',g).add(pipeZ(.55,1.1,8.5,10.9,TY,0),[T.brass,T.brass]).add(cyl(.45,2.4,{n:16}).translate(XC,TY+2,9.6),T.brass).add(cyl(1.5,.7).translate(XC,TY+3.3,9.6),T.steel).add(new THREE.BoxGeometry(3.4,3.4,3.6).translate(XC,TY+5.4,9.8),T.black).add(new THREE.BoxGeometry(3.6,.3,3.8).translate(XC,TY+7.2,9.8),T.black).done();
const lamp=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),new THREE.MeshBasicMaterial);lamp.position.set(XC-1.75,TY+6.1,9.8);g.add(lamp);
g=grp('gauge',[-6,8,-9]);new Rig('gauge',g).add(cyl(.4,1.6,{n:14}).translate(XC,15.6,7),T.brass).add(cylX(1.95,1.1,XC).translate(0,18.1,7),T.brass).add(cylX(1.72,.06,XC-.56).translate(0,18.1,7),T.white).done();
{const l=[];for(let i=0;i<=8;i++){const a=(-135+i*33.75)*D;l.push([XC-.62,18.1+Math.cos(a)*1.4,7+Math.sin(a)*1.4,a])}inst(new THREE.BoxGeometry(.05,.36,.08),T.black,l,'gauge',g)}
const ndl=new THREE.Group();ndl.position.set(XC-.68,18.1,7);g.add(ndl);new Rig('gauge',ndl).add(new THREE.BoxGeometry(.06,1.35,.13).translate(0,.5,0),T.red).add(cylX(.2,.14,0),T.dark).done();
/* tank shell: rounded cylinder about Z */
const prof=(R,L,k)=>{const p=[[0,-L]];for(let i=0;i<=12;i++){const a=i/12*PI/2;p.push([R-k+Math.sin(a)*k,-L+k-Math.cos(a)*k])}for(let i=0;i<=12;i++){const a=i/12*PI/2;p.push([R-k+Math.cos(a)*k,L-k+Math.sin(a)*k])}p.push([0,L]);return p};
const shell=(R,L,k,a)=>suv(new THREE.LatheGeometry(prof(R,L,k).map(q=>new THREE.Vector2(...q)),40,a,PI),3,3).rotateX(PI/2).translate(XC,TY,TZ);
const halfT=(r,a,s)=>{r.add(shell(5.3,5.4,2.8,a),T.tank).add(shell(TR,TH,2.55,a),T.tank);r.add(new THREE.TorusGeometry(5.38,.2,10,40,PI).rotateZ(s>0?-PI/2:PI/2).translate(XC,TY,TZ),T.tank).add(cyl(.32,1.1,{n:12}).rotateX(PI/2).translate(XC+.01,TY,TZ+5.8),T.brass)};
g=grp('tank',[8,17,20]);const tk=new Rig('tank',g);halfT(tk,0,1);{const o=new THREE.Shape(),P=prof(5.3,5.4,2.8),Q=prof(TR,TH,2.55);const full=P.map(q=>[q[1]+TZ,q[0]+TY]).concat([...P].reverse().map(q=>[q[1]+TZ,TY-q[0]])),inn=Q.map(q=>[q[1]+TZ,q[0]+TY]).concat([...Q].reverse().map(q=>[q[1]+TZ,TY-q[0]]));full.forEach((q,i)=>i?o.lineTo(...q):o.moveTo(...q));const h2=new THREE.Path();inn.forEach((q,i)=>i?h2.lineTo(...q):h2.moveTo(...q));o.holes.push(h2);tk.add(exX(o,XC-.02,XC+.06),[T.red,null])}tk.done();
g=grp('tankF',[-5,17,22]);const tf=new Rig('tank',g);halfT(tf,PI,-1);tf.done();
/* membrane, deformed every frame */
g=grp('memb',[1.5,17,21]);const NR=18,NA=30,mg=new THREE.BufferGeometry();{const p=new Float32Array((NR+1)*(NA+1)*3),u=new Float32Array((NR+1)*(NA+1)*2),ix=[];for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){u.set([i/NR*2,j/NA*4],(i*(NA+1)+j)*2);if(i<NR&&j<NA){const a=i*(NA+1)+j;ix.push(a,a+1,a+NA+1,a+1,a+NA+2,a+NA+1)}}mg.setAttribute('position',new THREE.BufferAttribute(p,3));mg.setAttribute('uv',new THREE.BufferAttribute(u,2));mg.setIndex(ix)}
const mem=new THREE.Mesh(mg,T.rubber);mem.castShadow=true;mem.frustumCulled=false;mem.userData.part='memb';g.add(mem);
const bow=(r,q)=>q*Math.pow(Math.max(0,1-r*r),.62);
const setMem=q=>{const p=mg.attributes.position;for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){const r=i/NR,a=j/NA*PI;p.setXYZ(i*(NA+1)+j,XC+.02+r*TR*Math.sin(a),TY+r*TR*Math.cos(a),TZ+bow(r,q))}p.needsUpdate=true;mg.computeVertexNormals()};
/* ---- water: section faces drawn just in front of the cut ---- */
const wu={uT:TIME,uFlow:{value:0},uOn:{value:1},uPr:{value:1}};const W={};
const wat=(pts,kind,name,depth)=>{const u={...wu,uK:{value:kind},uLv:{value:99},uAir:{value:0}};const m=new THREE.Mesh(exX(poly(pts),XC-.012,depth)[0],new THREE.ShaderMaterial({vertexShader:WATV,fragmentShader:WATF,uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=3;m.userData.water=1;root.add(m);W[name]=m;return m};
wat([[-24,7.1],[-7,7.1],[-7,4.4],[-5.7,2.8],...arc(4.48,160,110,10),[-1.5,5.2],[-1.5,11.5],[-7,11.5],[-7,9.5],[-24,9.5]],0,'suc',2.6);
wat([...arc(4.48,150,418,70),...arc(3.62,418,150,70)],1,'cha',.6);
wat([...arc(4.48,58,79,6),[.6,5.2],[.6,13.2],[2.5,13.2],[2.5,30],[5.1,30],[5.1,13.2],[7,13.2],[7,9.5],[10.9,9.5],[10.9,8.5],[7,8.5],[7,4.1],...arc(4.5,25,33,3),[6.3,4.75],[4.8,5.7]],2,'sep',2.6);
const tu={uT:TIME,uQ:{value:0},uP:{value:1},uFl:{value:0},uD:{value:new THREE.Vector4(TY,TZ,TR,TH)}};const tw=new THREE.Mesh(new THREE.PlaneGeometry(10.4,10.4).rotateY(-PI/2).translate(XC-.03,TY,TZ),new THREE.ShaderMaterial({vertexShader:WATV,fragmentShader:TNKF,uniforms:tu,transparent:true,depthWrite:false}));tw.renderOrder=3;tw.userData.water=1;G.memb.add(tw);
/* ---- moving points ---- */
const C=p=>new THREE.CatmullRomCurve3(p.map(q=>new V3(0,q[1],q[0])),false,'centripetal');
const ring=(a,b,n)=>[...Array(n)].map((_,i)=>pol(4.06,a+(b-a)*i/(n-1)));
const main=C([[-24,IY],[-16,IY],[-10,IY],[-6,8],[-4.4,6.2],[-3.9,4.2],...ring(150,418,22),[2.3,5.4],[3.2,8.5],[3.8,12],[3.8,16],[3.8,23],[3.8,30]]),
 back=C([[3.2,9.5],[5.6,8],[6.2,5.2],[5.2,3.1],...ring(388,418,4),[2.3,5.4],[2.4,8]]),toT=C([[2.4,6],[3.6,8.6],[7,TY],[9.6,TY],[11.4,TY]]),airUp=C([[2.3,5.4],[2.6,9],[3.6,12.8],[3.8,18],[3.8,30]]);
const NP=lite?230:420,pp=new Float32Array(NP*3),pc=new Float32Array(NP*3),sd=[...Array(NP)].map(()=>[rnd(),rnd()-.5,rnd()-.5,rnd()]),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
const spt=(()=>{const n=32,d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const r=Math.hypot(i%n-15.5,(i/n|0)-15.5)/15.5;d.set([255,255,255,255*Math.max(0,1-r*r)],i*4)}const t=new THREE.DataTexture(d,n,n);t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const dots=new THREE.Points(pg,new THREE.PointsMaterial({map:spt,size:.46,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));dots.frustumCulled=false;dots.userData.fx=1;dots.renderOrder=5;root.add(dots);
const NA2=lite?70:120,ap=new Float32Array(NA2*3),as=[...Array(NA2)].map(()=>[rnd(),rnd()*2-1,rnd()*6.28,.5+rnd()]),ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(ap,3));const air=new THREE.Points(ag,new THREE.PointsMaterial({map:spt,size:.42,color:new THREE.Color(1.5,.75,.28),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));air.frustumCulled=false;air.userData.fx=1;air.renderOrder=5;G.memb.add(air);
const mark=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.6,.6)}));mark.renderOrder=6;mark.material.depthTest=false;mark.material.transparent=true;root.add(mark);
const q=new V3,rim=z=>{const e=Math.abs(z-TZ),k=2.55;if(e<TH-k)return TR;const d=e-(TH-k);return TR-k+Math.sqrt(Math.max(0,k*k-d*d))};
/* o: {rot, travel, main (0..1 share), tank (-1..1), prime, mem q, p (bar), on, mark (-1 or 0..1)} */
root.userData.set=o=>{imp.rotation.x=ro.rotation.x=fan.rotation.x=-o.rot;ckv.position.z=-7.5+.75*o.open;spr.position.z=-7.1+.75*o.open;spr.scale.z=2.1-.75*o.open;setMem(o.q);lamp.material.color.setRGB(...(o.on?[.4,6,1.2]:[2.2,.12,.08]));ndl.rotation.x=(-135+Math.min(o.p,4)/4*270)*D;
 wu.uFlow.value=o.travel;wu.uPr.value=o.on?1:.35;tu.uQ.value=o.q;tu.uP.value=o.p;tu.uFl.value=o.travel;W.suc.material.uniforms.uAir.value=o.prime?.8:0;W.cha.material.uniforms.uAir.value=o.prime?.55:0;W.sep.material.uniforms.uLv.value=o.prime?10.2:99;W.suc.material.uniforms.uLv.value=o.prime?6.9:99;
 for(let i=0;i<NP;i++){const s=sd[i];let cu=main,u,col=[.35,1.0,1.7],a=1;const role=i/NP;
  if(o.prime){if(role<.45){u=mod(s[0]+o.travel*.05*(.8+.4*s[3]),1);cu=u<.74?main:airUp;col=[1.7,1.75,1.8];if(u>=.74)u=(u-.74)/.26}else{cu=back;u=mod(s[0]+o.travel*.11*(.8+.4*s[3]),1);col=[.3,.95,1.7]}}
  else if(role>.86){cu=toT;u=mod(s[0]+o.tv*.25*(.8+.4*s[3]),1);a=Math.min(1,Math.abs(o.tank)*4)}else{u=mod(s[0]+o.travel*.05*(.8+.4*s[3]),1);a=o.main>.01||o.on?1:.25;if(u>.8)a*=Math.min(1,o.main*5+.1)}
  cu.getPoint(u,q);const w=cu===toT?.7:(cu===main&&u>.36&&u<.74)?.55:(q.z<-8||q.y>15)?1.9:2.1;pp[i*3]=XC+.12+(s[3]*.5);pp[i*3+1]=q.y+s[1]*w;pp[i*3+2]=q.z+s[2]*(q.z<-8&&cu===main?.2:w);const e=a*(.35+.65*s[3])*Math.min(1,u*14,(1-u)*14);pc.set([col[0]*e,col[1]*e,col[2]*e],i*3)}
 pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
 for(let i=0;i<NA2;i++){const s=as[i],t=TIME.value*s[3];const rr=Math.abs(Math.sin(s[1]*3+t*.9)),y=Math.sin(s[2]+t*.7)*.93*TR,z0=TZ+bow(Math.abs(y)/TR,o.q)+.3;let z1=TZ+TH-.3;while(rim(z1)<Math.abs(y)+.2&&z1>TZ)z1-=.2;ap[i*3]=XC+.1+rr*.3;ap[i*3+1]=TY+y;ap[i*3+2]=z0+(z1-z0)*(.5+.5*Math.sin(s[0]*6.28+t*1.3))}ag.attributes.position.needsUpdate=true;
 mark.visible=o.mark>=0;if(o.mark>=0){main.getPoint(o.mark,q);mark.position.set(XC-.3,q.y,q.z)}};
root.userData.G=G;T.red.envMapIntensity=.8;
return{root,G,MATS,T,imp,main,mod,W,dots,air,XC}});
