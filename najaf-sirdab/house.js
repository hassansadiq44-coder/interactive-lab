/* سرداب النجف: every wall, vault, stair and piece of furniture, in metres.
   x: 0 north .. 18 south (the alley). y: up, 0 = courtyard. z: 0 east .. 14 west. The section plane is z = ZC.
   "ops" is the same building as a list of solids and hollows: the cut face, the plan, the walking and the light bake all read it. */
const ZC=8.6;
const AR=t=>{t=Math.min(1,Math.abs(t));return Math.pow(Math.max(0,1-Math.pow(t,1.8)),.6)*(1-.05*t)};
const HOUSE=(lite)=>{
const bins={},ops=[],parts=[],lamps=[],foot=[],lattice=[];
const V=THREE.Vector3,M4=THREE.Matrix4,col=new THREE.Color();
let grp='base';
const bin=m=>bins[grp+'|'+m]||(bins[grp+'|'+m]={p:[],n:[],u:[],c:[],i:[]});
const op=(k,v,o)=>{if(grp!=='fur')ops.push({k,v,g:grp,...o})};
/* ---- primitives ---- */
const quad=(m,c,a,b,d,e,us,vs,u0=0,v0=0,n)=>{/* a b d e counter-clockwise; u along ab, v along ae */
 const B=bin(m),o=B.p.length/3,ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ae=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];
 let N=[ab[1]*ae[2]-ab[2]*ae[1],ab[2]*ae[0]-ab[0]*ae[2],ab[0]*ae[1]-ab[1]*ae[0]];let l=Math.hypot(...N);if(l<1e-7){const u=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];N=[ab[1]*u[2]-ab[2]*u[1],ab[2]*u[0]-ab[0]*u[2],ab[0]*u[1]-ab[1]*u[0]];l=Math.hypot(...N)||1}N=N.map(x=>x/l);
 B.p.push(...a,...b,...d,...e);for(let i=0;i<4;i++)B.n.push(...(n?n[i]:N));us??=Math.hypot(...ab);vs??=Math.hypot(...ae);B.u.push(u0,v0,u0+us,v0,u0+us,v0+vs,u0,v0+vs);col.set(c);for(let i=0;i<4;i++)B.c.push(col.r,col.g,col.b);B.i.push(o,o+1,o+2,o,o+2,o+3)};
const geo=(m,g,c,mx)=>{const B=bin(m),o=B.p.length/3,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,v=new V,nm=mx&&new THREE.Matrix3().getNormalMatrix(mx);col.set(c);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);mx&&v.applyMatrix4(mx);B.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i);nm&&v.applyMatrix3(nm).normalize();B.n.push(v.x,v.y,v.z);B.u.push(U?U.getX(i):0,U?U.getY(i):0);B.c.push(col.r,col.g,col.b)}const I=g.index;if(I)for(let i=0;i<I.count;i++)B.i.push(o+I.getX(i));else for(let i=0;i<P.count;i++)B.i.push(o+i)};
const box=(m,c,x0,y0,z0,x1,y1,z1,o={})=>{const s=o.skip||'';
 if(!s.includes('E'))quad(m,c,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],0,0,-x1,y0),fixuv(m,x1-x0,y1-y0,-x1,y0);
 if(!s.includes('W'))quad(m,c,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],x1-x0,y1-y0,x0,y0);
 if(!s.includes('N'))quad(m,c,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],z1-z0,y1-y0,z0,y0);
 if(!s.includes('S'))quad(m,c,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],z1-z0,y1-y0,-z1,y0);
 if(!s.includes('T'))quad(o.top||m,o.topc||c,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],x1-x0,z1-z0,x0,-z1);
 if(!s.includes('B'))quad(m,c,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],x1-x0,z1-z0,x0,z0);
 if(!o.no)op('b',1,{x0,y0,z0,x1,y1,z1,m:o.cm||m})};
const fixuv=(m,us,vs,u0,v0)=>{const U=bin(m).u,n=U.length;U.splice(n-8,8,u0,v0,u0+us,v0,u0+us,v0+vs,u0,v0+vs)};
const hole=(x0,y0,z0,x1,y1,z1)=>op('b',0,{x0,y0,z0,x1,y1,z1});
const sheet=(m,c,x0,z0,x1,z1,y,up=1)=>up>0?quad(m,c,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],x1-x0,z1-z0,x0,-z1):quad(m,c,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],x1-x0,z1-z0,x0,z0);
/* a horizontal surface with rectangular holes */
const floorH=(m,c,x0,z0,x1,z1,y,holes=[],up=1)=>{const X=[...new Set([x0,x1,...holes.flatMap(h=>[h[0],h[2]])].filter(v=>v>=x0&&v<=x1))].sort((a,b)=>a-b),Z=[...new Set([z0,z1,...holes.flatMap(h=>[h[1],h[3]])].filter(v=>v>=z0&&v<=z1))].sort((a,b)=>a-b);
 for(let i=0;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){const a=(X[i]+X[i+1])/2,b=(Z[j]+Z[j+1])/2;if(!holes.some(h=>a>h[0]&&a<h[2]&&b>h[1]&&b<h[3]))sheet(m,c,X[i],Z[j],X[i+1],Z[j+1],y,up)}};
const arc=(a,b,ys,r,n=14)=>Array.from({length:n+1},(_,i)=>{const t=-Math.cos(i/n*Math.PI);return[(a+b)/2+t*(b-a)/2,ys+r*AR(t)]});
/* wall standing on axis X (runs along x, thickness in z) or Z. c0 side and c1 side can differ in finish */
const wall=(ax,c0,c1,a0,a1,y0,y1,list=[],o={})=>{const X=ax==='x',P=(a,y,c)=>X?[a,y,c]:[c,y,a],m0=o.m0||'brick',m1=o.m1||'brick',k0=o.k0||BRK(m0),k1=o.k1||BRK(m1),ms=o.ms||'brick',ks=BRK(ms);
 const sh=new THREE.Shape([[a0,y0],[a1,y0],[a1,y1],[a0,y1]].map(p=>new THREE.Vector2(...p)));
 const H=list.map(q=>{const top=q.y1,r=q.r||0,pts=r?[[q.a,q.y0],...arc(q.a,q.b,top-r,r),[q.b,q.y0]]:[[q.a,q.y0],[q.a,top],[q.b,top],[q.b,q.y0]];return{q,pts}});
 H.forEach(({q,pts})=>{const e=q.y0<=y0?y0-.001:q.y0;sh.holes.push(new THREE.Path(pts.map(([a,y])=>new THREE.Vector2(a,Math.max(y,y0+.0005)))))});
 const g=new THREE.ShapeGeometry(sh),p=g.attributes.position,I=g.index;
 for(const[c,m,k,front]of[[c0,m0,k0,0],[c1,m1,k1,1]]){if(m==='-')continue;const B=bin(m),b=B.p.length/3;col.set(k);const n=X?[0,0,front?1:-1]:[front?1:-1,0,0],flip=X?!front:front;
  for(let i=0;i<p.count;i++){B.p.push(...P(p.getX(i),p.getY(i),c));B.n.push(...n);B.u.push(p.getX(i),p.getY(i));B.c.push(col.r,col.g,col.b)}
  for(let i=0;i<I.count;i+=3)flip?B.i.push(b+I.getX(i),b+I.getX(i+2),b+I.getX(i+1)):B.i.push(b+I.getX(i),b+I.getX(i+1),b+I.getX(i+2))}
 const th=c1-c0,side=(m,k,A,Bb,u)=>{/* strip between c0 and c1 along A->B, facing left of travel in (a,y) */const a=P(...A,c0),b=P(...Bb,c0),d=P(...Bb,c1),e=P(...A,c1),L=Math.hypot(Bb[0]-A[0],Bb[1]-A[1]);X?quad(m,k,e,d,b,a,L,th,u,0):quad(m,k,a,b,d,e,L,th,u,0)};
 if(!o.noTop)side(ms,ks,[a0,y1],[a1,y1],a0);/* faces up */
 if(!o.noEnd){side(ms,ks,[a0,y0],[a0,y1],y0);side(ms,ks,[a1,y1],[a1,y0],y0)}
 op('b',1,X?{x0:a0,x1:a1,y0,y1,z0:c0,z1:c1,m:'brick'}:{z0:a0,z1:a1,y0,y1,x0:c0,x1:c1,m:'brick'});
 H.forEach(({q,pts})=>{let u=0;const jm=q.jm||ms,jk=q.jk||BRK(jm);for(let i=0;i<pts.length-1;i++){const L=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);/* jambs and soffit face into the opening */side(jm,jk,pts[i+1],pts[i],u);u+=L}if(q.y0>y0+.01||o.noTop)side(q.y0>y0+.01?jm:'farshi',jk,[q.a,q.y0],[q.b,q.y0],q.a);
  const d0=q.back===0?c0+q.d:q.back===1?c0:c0,d1=q.back===0?c1:q.back===1?c1-q.d:c1;/* niche: back 0 keeps wall on the c1... */
  const A={ax,a0:q.a,a1:q.b,y0:q.y0,ys:q.y1-(q.r||0),r:q.r||0,c0:q.niche?(q.niche>0?c1-q.d:c0):c0-.01,c1:q.niche?(q.niche>0?c1:c0+q.d):c1+.01};op('a',0,A);
  if(q.niche){const c=q.niche>0?c1-q.d:c0+q.d,s=new THREE.Shape(pts.map(z=>new THREE.Vector2(...z))),gg=new THREE.ShapeGeometry(s),B=bin(q.nm||(q.niche>0?m1:m0)),b=B.p.length/3,pp=gg.attributes.position,II=gg.index;col.set(q.niche>0?k1:k0).multiplyScalar(.92);const n=X?[0,0,q.niche]:[q.niche,0,0];for(let i=0;i<pp.count;i++){B.p.push(...P(pp.getX(i),pp.getY(i),c));B.n.push(...n);B.u.push(pp.getX(i),pp.getY(i));B.c.push(col.r,col.g,col.b)}const fl=X?q.niche<0:q.niche>0;for(let i=0;i<II.count;i+=3)fl?B.i.push(b+II.getX(i),b+II.getX(i+2),b+II.getX(i+1)):B.i.push(b+II.getX(i),b+II.getX(i+1),b+II.getX(i+2))}
  if(q.trim)for(const f of q.trim){const c=f>0?c1+.025:c0-.025,w=.22,A2=q.r?arc(q.a,q.b,q.y1-q.r,q.r):[[q.a,q.y1],[q.b,q.y1]],O=q.r?arc(q.a-w,q.b+w,q.y1-q.r,q.r+w):[[q.a-w,q.y1+w],[q.b+w,q.y1+w]];let s=0;for(let i=0;i<A2.length-1;i++){const L=Math.hypot(A2[i+1][0]-A2[i][0],A2[i+1][1]-A2[i][1]),a=P(...A2[i],c),b=P(...A2[i+1],c),d=P(...O[i+1],c),e=P(...O[i],c),fw=X?f>0:f<0;const B=bin('brick'),t=B.u.length;fw?quad('brick','#cfa566',a,b,d,e,L,w,0,0):quad('brick','#cfa566',b,a,e,d,L,w,0,0);/* bricks stand on end around the arch */B.u.splice(t,8,...(fw?[0,s,0,s+L,w,s+L,w,s]:[0,s+L,0,s,w,s,w,s+L]));const a1_=P(...O[i],c),b1_=P(...O[i+1],c),c_=f>0?c1:c0,d1_=P(...O[i+1],c_),e1_=P(...O[i],c_);fw?quad('brick','#c09658',a1_,b1_,d1_,e1_):quad('brick','#c09658',b1_,a1_,e1_,d1_);s+=L}}
  if(q.k)fill(ax,c0,c1,q)})};
const BRK=m=>({brick:'#dcb684',plaster:'#efe3cb',wood:'#7a4a28'}[m]||'#d8b67c');
/* what stands in an opening */
const WOOD='#6b3d1f',WD2='#8a5630',tints=['#c23b2e','#2f6fb0','#e0a52c','#3f8f58'];
const fill=(ax,c0,c1,q)=>{const X=ax==='x',w=q.b-q.a,ys=q.y1-(q.r||0),c=q.at??(c0+c1)/2,bx=(m,k,a,y,b,y2,t0=-.03,t1=.03)=>X?box(m,k,a,y,c+t0,b,y2,c+t1,{no:1}):box(m,k,c+t0,y,a,c+t1,y2,b,{no:1});
 if(q.k==='win'){/* wooden sash: clear panes below, small coloured ones in the arch */
  bx('wood',WOOD,q.a,q.y0,q.b,q.y0+.07,-.05,.05);bx('wood',WOOD,q.a,q.y0,q.a+.06,ys,-.05,.05);bx('wood',WOOD,q.b-.06,q.y0,q.b,ys,-.05,.05);bx('wood',WOOD,q.a,ys-.04,q.b,ys+.04,-.05,.05);
  const n=Math.max(2,Math.round(w/.42)),m=Math.max(2,Math.round((ys-q.y0)/.5));for(let i=1;i<n;i++)bx('wood',WD2,q.a+w*i/n-.018,q.y0,q.a+w*i/n+.018,ys);for(let j=1;j<m;j++)bx('wood',WD2,q.a,q.y0+(ys-q.y0)*j/m-.015,q.b,q.y0+(ys-q.y0)*j/m+.015);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)if((i+j*3)%5===0||j===m-1)bx('glassc',tints[(i*2+j)%4],q.a+w*i/n,q.y0+(ys-q.y0)*j/m,q.a+w*(i+1)/n,q.y0+(ys-q.y0)*(j+1)/m,-.004,.004);else bx('glass','#dfeceb',q.a+w*i/n,q.y0+(ys-q.y0)*j/m,q.a+w*(i+1)/n,q.y0+(ys-q.y0)*(j+1)/m,-.004,.004);
  if(q.r)for(let i=0;i<6;i++){const t0=-1+i/3,t1=t0+1/3,h=q.r*Math.min(AR(t0),AR(t1)),h2=q.r*Math.max(AR(t0),AR(t1)),x0=q.a+w*(t0+1)/2,x1=q.a+w*(t1+1)/2,cc=tints[i%4],L=t0<0?[h,h2]:[h2,h];const p=(x,y)=>X?[x,ys+y,c]:[c,ys+y,x];quad('glassc',cc,p(x0,0),p(x1,0),p(x1,L[1]),p(x0,L[0]));if(i)bx('wood',WD2,x0-.015,ys,x0+.015,ys+(t0<0?h:h2)-.01)}
  op('a',2,{ax,a0:q.a,a1:q.b,y0:q.y0,ys,r:q.r||0,c0:c-.04,c1:c+.04,m:'wood'})}
 if(q.k==='door'){/* one leaf standing open against the jamb */const s=q.sw||1,L=w-.06,t=.05,h=q.r?ys:q.y1,ang=(q.ang??88)*Math.PI/180;const pivot=q.hg?q.b-.03:q.a+.03,e=q.hg?-1:1,G=(m,k,x0,y0_,x1,y1_,d0,d1)=>{const g=new THREE.BoxGeometry(x1-x0,y1_-y0_,d1-d0).translate((x0+x1)/2,(y0_+y1_)/2,(d0+d1)/2),U=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<U.count;i++)U.setXY(i,pp.getY(i),pp.getX(i));const face=s>0?c1:c0,mx=X?new M4().makeTranslation(pivot,0,face).multiply(new M4().makeRotationY(-s*e*ang)).multiply(new M4().makeScale(1,1,1)):new M4().makeTranslation(face,0,pivot).multiply(new M4().makeRotationY(s*e*ang)).multiply(new M4().makeRotationY(-Math.PI/2));geo(m,e<0?g.rotateY(Math.PI):g,k,mx)};
  G('wood',WOOD,0,q.y0+.02,L,h,-t/2,t/2);for(let i=0;i<4;i++)for(const z of[-t/2-.012,t/2])G('wood',WD2,.06+(i%2)*(L/2),q.y0+.15+(i>>1)*(h-q.y0)/2,.06+(i%2)*(L/2)+L/2-.12,q.y0+.15+(i>>1)*(h-q.y0)/2+(h-q.y0)/2-.25,z,z+.012);if(q.stud)for(let i=0;i<5;i++)for(let j=0;j<7;j++)for(const z of[-t/2-.02,t/2])G('iron','#4a4338',.1+i*(L-.24)/4,q.y0+.2+j*.3,.14+i*(L-.24)/4,q.y0+.24+j*.3,z,z+.02);
  bx('wood',WOOD,q.a,q.y0,q.a+.05,h,c0-c,c1-c);bx('wood',WOOD,q.b-.05,q.y0,q.b,h,c0-c,c1-c);bx('wood',WOOD,q.a,h-.06,q.b,h,c0-c,c1-c)}};

/* ================= the ground and above ================= */
const LO=[[6.05,4.7,6.85,5.5],[6.05,6.5,6.85,7.3]],SH=[10,8,11.9,9.2],WELL=[14.3,8,15.5,9.2],CY=[6,4.5,12,9.5],ST=[12.5,10,16.46,11.5];
const pl={m0:'plaster',m1:'plaster'},arch=(a,b,y0,y1,r,k,o)=>({a,b,y0,y1,r,k,...o}),nic=(a,b,y0,y1,s)=>({a,b,y0,y1,r:.3,niche:s,d:.24,jm:'plaster'});
floorH('farshi','#d6bb92',0,0,18,14,0,[...LO,SH,WELL]);
/* neighbours: plain blocks, the house is attached on three sides */
grp='nb';for(const[a,z0,b,z1,h]of[[-9,-9,-.004,23,7.6],[-.004,-9,18,-.004,7.3],[-.004,14.004,18,23,7.5]]){box('brick','#b99a69',a,0,z0,b,h,z1,{skip:'B',cm:'n',top:'plaster',topc:'#b9a684'});const t=.3;box('brick','#b99a69',a,h,z0,b,h+.9,z0+t,{cm:'n'});box('brick','#b99a69',a,h,z1-t,b,h+.9,z1,{cm:'n'});box('brick','#b99a69',a,h,z0+t,a+t,h+.9,z1-t,{cm:'n'});box('brick','#b99a69',b-t,h,z0+t,b,h+.9,z1-t,{cm:'n'})}
grp='opp';{box('brick','#bf9f6c',20.6,0,-9,29,7.4,23,{skip:'B',cm:'n',top:'plaster',topc:'#b9a684'});box('brick','#bf9f6c',20.6,7.4,-9,20.9,8.3,23,{cm:'n'});box('wood',WOOD,20.56,0,3,20.6,2.3,4.1,{no:1});box('wood',WOOD,20.56,0,15,20.6,2.3,16.1,{no:1})}
grp='base';sheet('farshi','#a78f69',18,-9,20.6,23,-.012);
/* outer walls, ground floor */
const SHF=[8.15,9.05];
const ext=(y0,y1,nn)=>{wall('z',0,.6,0,SHF[0],y0,y1,nn.filter(q=>q.b<SHF[0]),{...pl,m0:'brick'});wall('z',0,.6,SHF[1],14,y0,y1,nn.filter(q=>q.a>SHF[1]),{...pl,m0:'brick'});box('plaster',BRK('plaster'),.4,y0,SHF[0],.6,y1,SHF[1],{skip:'NEW',cm:'brick'});box('brick',BRK('brick'),0,y0,SHF[0],.2,y1,SHF[1],{skip:'EW'})};
ext(0,4,[nic(1.4,2.2,.9,2.3,1),nic(5.1,5.9,.9,2.3,1),nic(6.6,7.4,.9,2.3,1),nic(10.6,11.4,.9,2.3,1),nic(12,12.8,.9,2.3,1)]);
wall('x',0,.6,.6,17.4,0,4,[nic(7,7.9,.9,2.4,1),nic(8.6,9.5,.9,2.4,1),nic(10.2,11.1,.9,2.4,1),nic(14.4,15.3,.9,2.4,1)],{...pl,m0:'brick'});
wall('x',13.4,14,.6,17.4,0,4,[nic(2.6,3.5,.9,2.4,-1)],{...pl,m1:'brick'});
wall('z',17.4,18,0,14,0,4,[arch(12.05,13.3,0,2.75,.55,'door',{trim:[1],sw:-1,hg:1,stud:1,at:17.9}),arch(5.6,6.3,2.3,3.2,.2,'win'),arch(7.7,8.4,2.3,3.2,.2,'win')],{...pl,m1:'brick'});
/* rooms of the ground floor */
wall('z',5.5,6,.6,13.4,0,4,[arch(4.8,5.9,.7,3,.45,'win',{trim:[1]}),arch(6.4,7.5,.7,3,.45,'win',{trim:[1]}),arch(8.05,9.15,0,2.95,.45,'door',{trim:[1],sw:-1}),arch(12.15,13.15,0,2.5,.35,'door',{sw:-1})],{m0:'plaster',m1:'brick'});
wall('x',4,4.5,.6,5.5,0,4,[arch(3.6,4.6,0,2.5,.35,'door',{sw:-1})],pl);wall('x',9.5,10,.6,5.5,0,4,[arch(3.9,4.9,0,2.5,.35,'door',{sw:1})],pl);
wall('x',4,4.5,6,12,0,4,[arch(6.5,7.9,.6,3.1,.5,'win',{trim:[1]}),arch(8.35,9.65,0,3.1,.5,'door',{trim:[1],sw:-1}),arch(10.1,11.5,.6,3.1,.5,'win',{trim:[1]})],{m0:'plaster',m1:'brick'});
wall('z',12,12.5,.6,4.5,0,4,[arch(1.9,2.9,0,2.5,.35,'door',{sw:1})],pl);
wall('x',4,4.5,12.5,17.4,0,4,[arch(16.3,17.3,0,2.5,.35,'door',{sw:-1})],{m0:'plaster',m1:'brick'});
wall('x',9.5,10,12,17.4,0,4,[nic(13.1,14,.8,2.4,-1),nic(15.9,16.8,.8,2.4,-1)].map(q=>({...q,jm:'brick'})),{m0:'brick',m1:'plaster'});
wall('z',12,12.5,10,11.5,0,4,[arch(10.15,11.35,0,2.9,.5,0)],{m0:'brick',m1:'plaster'});
wall('x',11.5,12,8,17.4,0,4,[],{m0:'plaster',m1:'plaster'});wall('z',7.6,8,10,12,0,4,[],{m0:'plaster',m1:'brick'});
wall('x',9.5,10,6,12,0,4,[arch(6.2,7.45,0,3.1,.55,0,{trim:[-1]}),arch(8.2,9.9,0,3.3,.6,0,{trim:[-1]}),arch(10.2,11.9,0,3.3,.6,0,{trim:[-1]})],{m0:'brick',m1:'brick'});
/* slabs: beams and reed mats below, baked tile above */
const slab=(y,holes)=>{const H=[CY,ST,...holes];floorH('farshi','#d3b682',0,0,18,14,y+.3,H);floorH('hasir','#a98a58',0,0,18,14,y+.16,H,-1);
 quad('wood',WD2,[6,y,4.5],[12,y,4.5],[12,y+.3,4.5],[6,y+.3,4.5]);quad('wood',WD2,[12,y,9.5],[6,y,9.5],[6,y+.3,9.5],[12,y+.3,9.5]);quad('wood',WD2,[6,y,9.5],[6,y,4.5],[6,y+.3,4.5],[6,y+.3,9.5]);quad('wood',WD2,[12,y,4.5],[12,y,9.5],[12,y+.3,9.5],[12,y+.3,4.5]);
 op('b',1,{x0:0,x1:18,y0:y+.14,y1:y+.3,z0:0,z1:14,m:'wood'});for(const h of H)op('b',0,{x0:h[0],z0:h[1],x1:h[2],z1:h[3],y0:y-.01,y1:y+.31});
 const g=new THREE.CylinderGeometry(.065,.065,1,7,1,true);const bm=(ax,a0,a1,c0,c1)=>{for(let c=c0+.25;c<c1;c+=.46){const L=a1-a0;geo('wood',g,'#6d4a2c',new M4().makeTranslation(ax==='x'?(a0+a1)/2:c,y+.09,ax==='x'?c:(a0+a1)/2).multiply(ax==='x'?new M4().makeRotationZ(Math.PI/2):new M4().makeRotationX(Math.PI/2)).multiply(new M4().makeScale(1,L,1)))}};
 bm('x',.6,5.5,.6,4);bm('x',.6,5.5,4.5,9.5);bm('x',.6,5.5,10,13.4);bm('z',.6,4,6,12);bm('z',.6,4,12.5,17.4);bm('x',12,17.4,4.5,9.5);bm('z',10,11.5,8,12);bm('z',12,13.4,6,17.4)};
slab(4,[]);slab(8.3,[]);
/* upper floor */
ext(4.3,8.3,[nic(5.1,5.9,5.2,6.6,1),nic(6.6,7.4,5.2,6.6,1),nic(11.2,12,5.2,6.6,1)]);
wall('x',0,.6,.6,17.4,4.3,8.3,[nic(8.2,9.1,5.2,6.7,1)],{...pl,m0:'brick'});wall('x',13.4,14,.6,17.4,4.3,8.3,[],{...pl,m1:'brick'});
wall('z',17.4,18,0,14,4.3,8.3,[{a:5.7,b:8.9,y0:4.9,y1:7.3},arch(1.6,2.7,5.2,7.2,.35,'win',{trim:[1]}),arch(12.2,13.1,5.2,7.2,.35,'win',{trim:[1]})],{...pl,m1:'brick'});
wall('z',5.5,6,.6,13.4,4.3,8.3,[{a:6.05,b:8.95,y0:4.9,y1:7.3},arch(4.75,5.6,5.2,7.2,.35,'win',{trim:[1]}),arch(12.15,13.15,4.3,6.8,.35,'door',{sw:-1})],{m0:'plaster',m1:'brick'});
wall('x',4,4.5,.6,5.5,4.3,8.3,[arch(3.6,4.6,4.3,6.8,.35,'door',{sw:-1})],pl);wall('x',9.5,10,.6,5.5,4.3,8.3,[arch(3.9,4.9,4.3,6.8,.35,'door',{sw:1})],pl);
wall('x',4,4.5,6,12,4.3,8.3,[{a:7.55,b:10.45,y0:4.9,y1:7.3},arch(6.3,7.1,5.2,7.2,.35,'win',{trim:[1]}),arch(10.9,11.7,5.2,7.2,.35,'win',{trim:[1]})],{m0:'plaster',m1:'brick'});
wall('z',5.5,6,.6,4,4.3,4.31,[],pl);
wall('z',12,12.5,.6,9.5,4.3,8.3,[arch(1.9,2.9,4.3,6.8,.35,'door',{sw:1}),{a:5.75,b:8.95,y0:4.9,y1:7.3}],{m0:'brick',m1:'plaster'});
wall('x',4,4.5,12.5,17.4,4.3,8.3,[arch(16.3,17.3,4.3,6.8,.35,'door',{sw:-1})],pl);wall('x',9.5,10,12,17.4,4.3,8.3,[arch(16.5,17.35,4.3,6.8,.35,'door',{sw:-1})],pl);
wall('z',12,12.5,10,11.5,4.3,8.3,[arch(10.15,11.35,4.3,7.2,.5,0)],{m0:'brick',m1:'plaster'});wall('x',11.5,12,8,17.4,4.3,8.3,[arch(16.5,17.35,4.3,6.8,.35,0)],pl);
wall('x',9.5,10,6,12,4.3,8.3,[arch(6.2,7.45,5.2,7.4,.5,0,{trim:[-1]}),arch(8.2,9.9,5.2,7.6,.6,0,{trim:[-1]}),arch(10.2,11.9,5.2,7.6,.6,0,{trim:[-1]})],{});
/* stairs in the house */
const flight=(y)=>{const n=18,r=4.3/n,t=3.96/n;for(let i=0;i<n;i++){const x=12.5+i*t;box('brick','#cfae77',x,y+i*r-(y?.2:0),10,x+t+.001,y+(i+1)*r,11.5,{skip:'EWS'+(y?'':'B'),top:'farshi',topc:'#d9bd8c',no:1})}if(y)quad('plaster','#e6d8bd',[12.5,y-.2,10],[16.46,y+4.1,10],[16.46,y+4.1,11.5],[12.5,y-.2,11.5])};
flight(0);flight(4.3);wall('z',17.4,18,0,14,4,4.3,[],{noTop:1,...pl,m1:'brick'});wall('z',17.4,18,0,14,8.3,8.6,[],{noTop:1,...pl,m1:'brick'});
wall('x',9.55,10,12.5,16.46,4,4.3,[],pl);wall('x',11.5,11.95,12.5,16.46,4,4.3,[],pl);wall('x',9.55,10,12.5,16.46,8.3,8.6,[],pl);wall('x',11.5,11.95,12.5,16.46,8.3,8.6,[],pl);
/* roof: parapets, stair house */
const pr=(ax,c0,c1,a0,a1,h)=>{wall(ax,c0,c1,a0,a1,8.6,8.6+h,[]);const e=.04;ax==='x'?box('brick','#c9a364',a0,8.6+h,c0-e,a1,8.67+h,c1+e,{no:1}):box('brick','#c9a364',c0-e,8.6+h,a0,c1+e,8.67+h,a1,{no:1})};
pr('z',0,.3,0,7.9,1.6);pr('z',0,.3,9.3,14,1.6);pr('z',17.7,18,0,9.6,1.6);pr('z',17.7,18,11.9,14,1.6);pr('x',0,.3,.3,17.7,1.6);pr('x',13.7,14,.3,17.7,1.6);
pr('x',4.2,4.5,5.7,12.3,1);pr('x',9.5,9.8,5.7,12,1);pr('z',5.7,6,4.5,9.5,1);pr('z',12,12.3,4.5,9.5,1);
wall('x',9.6,10,12.1,18,8.6,11,[],{m1:'plaster'});wall('x',11.5,11.9,12.1,18,8.6,11,[arch(16.5,17.35,8.6,10.7,.3,'door',{sw:1})],{m0:'plaster'});wall('z',12.1,12.5,10,11.5,8.6,11,[],{m1:'plaster'});wall('z',17.6,18,10,11.5,8.6,11,[arch(10.4,11.1,9.6,10.5,.25,'win')],{m0:'plaster'});box('brick','#cfae77',12,11,9.5,18.1,11.2,12,{top:'plaster',topc:'#cbb68f'});sheet('farshi','#d3b682',16.46,10,17.6,11.5,8.602);
/* badgir: head on the north wall, a slot inside the wall all the way to the second sirdab */
{const[z0,z1]=SHF,a=7.9,b=9.3;box('brick','#d4b074',0,8.3,z0-.001,.2,10.35,z1,{skip:'EW'});box('brick','#d4b074',.4,8.3,z0,.6,10.35,z1,{skip:'EW'});box('brick','#d4b074',.6,8.6,a,.95,11.45,b,{});box('brick','#d4b074',0,8.6,a,.6,11.45,z0,{skip:'S'});box('brick','#d4b074',0,8.6,z1,.6,11.45,b,{skip:'S'});
 /* the scoop: a slope that turns the north wind down */
 quad('plaster','#e9dcc0',[.6,11.4,z0],[.4,10.35,z0],[.4,10.35,z1],[.6,11.4,z1]);op('b',0,{x0:0,x1:.5,y0:10.35,y1:11.4,z0,z1});
 box('brick','#c9a364',-.08,11.45,a-.08,1.03,11.6,b+.08,{top:'plaster',topc:'#d8c6a0'});for(let i=1;i<5;i++)box('wood',WOOD,.02,10.35,z0+.9*i/5-.02,.07,11.45,z0+.9*i/5+.02,{no:1});
 const Y=-10.5;/* slot faces */
 quad('brick','#cba66a',[.2,Y,z1],[.2,Y,z0],[.2,10.35,z0],[.2,10.35,z1]);quad('brick','#cba66a',[.4,-4.9,z0],[.4,-4.9,z1],[.4,10.35,z1],[.4,10.35,z0]);quad('brick','#cba66a',[.4,-9.8,z0],[.4,-9.8,z1],[.4,-5.6,z1],[.4,-5.6,z0]);quad('brick','#c09a5e',[.2,Y,z0],[.4,Y,z0],[.4,10.35,z0],[.2,10.35,z0]);quad('brick','#c09a5e',[.4,Y,z1],[.2,Y,z1],[.2,10.35,z1],[.4,10.35,z1]);sheet('brick','#c09a5e',.2,z0,.6,z1,Y);
 for(const[p,q]of[[-5.6,-4.9],[Y,-9.8]]){sheet('brick','#c09a5e',.4,z0,.6,z1,p);sheet('brick','#c09a5e',.4,z0,.6,z1,q,-1);quad('brick','#c09a5e',[.4,p,z0],[.6,p,z0],[.6,q,z0],[.4,q,z0]);quad('brick','#c09a5e',[.6,p,z1],[.4,p,z1],[.4,q,z1],[.6,q,z1])}}

/* ================= under the ground ================= */
const room=(x0,x1,z0,z1,y,ys,r,o)=>{/* barrel vault across x */const SB='#cda76b';floorH('farshi','#c8a976',x0,z0,x1,z1,y);op('v',0,{x0,x1,z0,z1,y0:y,ys,r,line:1});
 const t=.3,top=ys;const W=(ax,c0,c1,a0,a1,ya,yb,L,s)=>wall(ax,c0,c1,a0,a1,ya,yb,L,s>0?{m0:'-',noTop:1,noEnd:1,k1:SB}:{m1:'-',noTop:1,noEnd:1,k0:SB});
 const n0=ops.length;W('z',x0-t+.1,x0,z0,z1,y,ys,o.n||[],1);W('z',x1,x1+t,z0,z1,y,ys,o.s||[],-1);W('x',z0-t,z0,x0,x1,y,ys+r,o.e||[],1);W('x',z1,z1+t,x0,x1,y,ys+r,o.w||[],-1);
 /* the vault, with light wells cut in it */
 const hs=o.holes||[],cx=(x0+x1)/2,hw=(x1-x0)/2,N=lite?22:34,T=[...new Set([...Array.from({length:N+1},(_,i)=>-Math.cos(i/N*Math.PI)),...hs.flatMap(h=>[(h[0]-cx)/hw,(h[2]-cx)/hw])].map(v=>+v.toFixed(4)))].sort((a,b)=>a-b),Zs=[...new Set([z0,z1,...hs.flatMap(h=>[h[1],h[3]])])].sort((a,b)=>a-b);let s=0;const pt=q=>[cx+q*hw,ys+r*AR(q)],nm=q=>{const e=.01,a=pt(Math.max(-1,q-e)),b=pt(Math.min(1,q+e)),l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/l,-(b[0]-a[0])/l,0]};
 for(let i=0;i<T.length-1;i++){const a=pt(T[i]),b=pt(T[i+1]),L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=(a[0]+b[0])/2,na=nm(T[i]),nb=nm(T[i+1]);for(let j=0;j<Zs.length-1;j++){const q=(Zs[j]+Zs[j+1])/2;if(hs.some(h=>m>h[0]&&m<h[2]&&q>h[1]&&q<h[3]))continue;const B=bin('brick'),k=B.u.length;quad('brick',SB,[a[0],a[1],Zs[j]],[b[0],b[1],Zs[j]],[b[0],b[1],Zs[j+1]],[a[0],a[1],Zs[j+1]],1,1,0,0,[na,nb,nb,na]);B.u.splice(k,8,Zs[j],s,Zs[j],s+L,Zs[j+1],s+L,Zs[j+1],s)}s+=L}
 /* ribs */
 for(const z of o.ribs||[]){const w=.18,dp=.13;let u=0;for(let i=0;i<T.length-1;i++){const a=pt(T[i]),b=pt(T[i+1]),na=nm(T[i]),nb=nm(T[i+1]),A=[a[0]+na[0]*dp,a[1]+na[1]*dp],C=[b[0]+nb[0]*dp,b[1]+nb[1]*dp],L=Math.hypot(C[0]-A[0],C[1]-A[1]),K='#d9b578';quad('brick',K,[A[0],A[1],z-w],[C[0],C[1],z-w],[C[0],C[1],z+w],[A[0],A[1],z+w],L,2*w,u,0,[na,nb,nb,na]);quad('brick',K,[a[0],a[1],z-w],[b[0],b[1],z-w],[C[0],C[1],z-w],[A[0],A[1],z-w]);quad('brick',K,[A[0],A[1],z+w],[C[0],C[1],z+w],[b[0],b[1],z+w],[a[0],a[1],z+w]);u+=L}
  for(const[x,s2]of[[x0,1],[x1,-1]])box('brick','#d9b578',Math.min(x,x+s2*dp),y,z-w,Math.max(x,x+s2*dp),ys,z+w,{skip:'B',no:1})}};
/* room(...) also adds its walls as solids before the hollow, so the hollow is put last */
const under=(...a)=>{const i=ops.length;room(...a);const v=ops.splice(i,1)[0];ops.push(v)};
const nb_=(a,b,y)=>({a,b,y0:y+.9,y1:y+1.75,r:.25,niche:1,d:.16,jm:'brick'}),vent=y=>({a:SHF[0],b:SHF[1],y0:y,y1:y+.7,jm:'brick'});
const sd=(a,b,y)=>({a,b,y0:y,y1:y+2.15,r:.4,jm:'brick',trim:[-1]});
under(.8,7,3,11,-6,-3.9,1.4,{n:[vent(-5.6),nb_(4.1,4.9,-6),nb_(5.9,6.7,-6)],s:[{...sd(8.02,9.18,-6),y1:-3.95,r:.35},{...sd(6.22,7.38,-6),y1:-3.95,r:.35}],e:[{...nb_(2.2,3.1,-6)},{...nb_(4.7,5.6,-6)}],holes:LO.map(q=>[5.5,q[1],q[2],q[3]]),ribs:[3.75,5.85,7.7,9.9]});
under(.8,6.4,4.6,9.6,-11,-9.2,1.2,{n:[vent(-10.5),nb_(5.7,6.5,-11)],s:[{...sd(8.02,9.18,-11),y1:-9.1,r:.25},{...sd(5.02,6.18,-11),y1:-9.1,r:.25}].map(q=>({...q,y1:-9.25})),e:[nb_(2.9,3.8,-11)],ribs:[6.9]});
under(9.4,13.6,4.8,9.8,-14,-12.1,.6,{n:[{...sd(5.02,6.18,-14),y1:-12.15,r:.3}],s:[{a:8.25,b:8.95,y0:-13.2,y1:-12.55,jm:'brick'}],e:[nb_(11,11.9,-14)],ribs:[7.2]});
/* light wells from the courtyard, with iron grilles */
for(const[x0,z0,x1,z1]of LO){/* splayed to the north under the wall, so the high summer sun reaches the floor */const f=x=>-3.9+1.4*AR((x-3.9)/3.1),xb=5.5,a=f(xb),b=f(x1),k='#d3b078',m=-.75;
 quad('brick',k,[x0,m,z1],[x0,m,z0],[x0,0,z0],[x0,0,z1]);quad('brick',k,[xb,a,z1],[xb,a,z0],[x0,m,z0],[x0,m,z1]);quad('brick',k,[x1,b,z0],[x1,b,z1],[x1,0,z1],[x1,0,z0]);
 quad('brick',k,[x0,m,z0],[x1,m,z0],[x1,0,z0],[x0,0,z0]);quad('brick',k,[xb,a,z0],[x1,b,z0],[x1,m,z0],[x0,m,z0]);quad('brick',k,[x1,m,z1],[x0,m,z1],[x0,0,z1],[x1,0,z1]);quad('brick',k,[x1,b,z1],[xb,a,z1],[x0,m,z1],[x1,m,z1]);
 op('b',0,{x0,x1,z0,z1,y0:m-.02,y1:.01});for(let i=0;i<8;i++){const t=(i+1)/8;op('b',0,{x0:x0+(xb-x0)*t,x1,z0,z1,y0:m+(-3.5-m)*t-.01,y1:m+(a-m)*i/8+.01})}
 for(let i=0;i<5;i++)box('iron','#3a332b',x0+.05+i*(x1-x0-.1)/4-.009,-.03,z0,x0+.05+i*(x1-x0-.1)/4+.009,-.008,z1,{no:1});for(let i=1;i<5;i++)box('iron','#3a332b',x0,-.03,z0+(z1-z0)*i/5-.009,x1,-.01,z0+(z1-z0)*i/5+.009,{no:1})}
/* stair tunnels: floor line from (xa,ya) to (xb,yb) */
const tunnel=(xa,ya,xb,yb,z0,z1,h,n,o={})=>{const SB='#c9a468',d=Math.sign(xb-xa),L=Math.abs(xb-xa),t=L/n,r=(yb-ya)/n,down=r<0;op('t',0,{x0:Math.min(xa,xb),x1:Math.max(xa,xb),z0,z1,xa,ya,xb,yb,h,top:o.top,line:1});
 for(let i=0;i<n;i++){const x=xa+d*i*t,x2=x+d*t,y=ya+(i+1)*r,a=Math.min(x,x2),b=Math.max(x,x2);sheet('farshi','#cdb07c',a,z0,b,z1,y);/* riser faces down-slope */const yt=y-r;d<0?quad('brick',SB,[x,y,z0],[x,y,z1],[x,yt,z1],[x,yt,z0]):quad('brick',SB,[x,y,z1],[x,y,z0],[x,yt,z0],[x,yt,z1]);

  const cl=X=>Math.min(ya+(X-xa)/(xb-xa)*(yb-ya)+h,o.top??99),ca=cl(a),cb=cl(b);quad('brick',SB,[a,y,z0],[b,y,z0],[b,cb,z0],[a,ca,z0],b-a,ca-y,a,y);quad('brick',SB,[b,y,z1],[a,y,z1],[a,ca,z1],[b,cb,z1],b-a,ca-y,-b,y)}
 const y=(X)=>ya+(X-xa)/(xb-xa)*(yb-ya)+h,xe=o.top!==undefined?xa+(o.top-h-ya)/(yb-ya)*(xb-xa):xa,a=Math.min(xe,xb),b=Math.max(xe,xb),N=10;/* shallow arched ceiling */
 for(let i=0;i<N;i++){const q=j=>[z0+(z1-z0)*j/N,-.28*(1-AR(2*j/N-1))],p=q(i),s=q(i+1);const B=bin('brick');quad('brick',SB,[a,y(a)+p[1],p[0]],[b,y(b)+p[1],p[0]],[b,y(b)+s[1],s[0]],[a,y(a)+s[1],s[0]],Math.hypot(b-a,y(b)-y(a)),s[0]-p[0],0,p[0])}};
const TN=[[11.9,0,7.3,-6,8,9.2,2.3,24,{top:0}],[7.3,-6,9.6,-8.5,6.2,7.4,2.15,10],[9.6,-8.5,6.7,-11,8,9.2,2.15,10],[6.7,-11,9.2,-14,5,6.2,2.05,12]];
TN.forEach(a=>tunnel(...a));
/* landing between the two lower flights */
{const[x0,x1,z0,z1,y]=[9.6,10.8,6.2,9.2,-8.5],SB='#c9a468',h=2.25;op('b',0,{x0,x1,z0,z1,y0:y,y1:y+h,line:1});sheet('farshi','#cdb07c',x0,z0,x1,z1,y);sheet('brick',SB,x0,z0,x1,z1,y+h,-1);quad('brick',SB,[x1,y,z1],[x1,y,z0],[x1,y+h,z0],[x1,y+h,z1]);quad('brick',SB,[x0,y,z0],[x1,y,z0],[x1,y+h,z0],[x0,y+h,z0]);quad('brick',SB,[x1,y,z1],[x0,y,z1],[x0,y+h,z1],[x1,y+h,z1]);quad('brick',SB,[x0,y,7.4],[x0,y,8],[x0,y+h,8],[x0,y+h,7.4]);for(const[a,b]of[[6.2,7.4],[8,9.2]])quad('brick',SB,[x0,y+1.85,a],[x0,y+1.85,b],[x0,y+h,b],[x0,y+h,a])}
/* brick round each doorway on the stair side */
for(const[x,f,z0,z1,y,hh,top,rr]of[[7.3,1,8,9.2,-6,2.5,-3.95,.35],[7.3,1,6.2,7.4,-6,2.4,-3.95,.35],[6.7,1,8,9.2,-11,2.4,-9.25,.25],[6.7,1,5,6.2,-11,2.3,-9.25,.25],[9.2,-1,5,6.2,-14,2.3,-12.15,.3]])wall('z',x-.012,x+.012,z0-.04,z1+.04,y,y+hh,[{a:z0+.02,b:z1-.02,y0:y,y1:top,r:rr,trim:[f]}],{noTop:1,noEnd:1,[f>0?'m0':'m1']:'-',[f>0?'k1':'k0']:'#c9a468'});
/* small joints between doorways and tunnels (0.3 m of wall is made by wall()) */
op('b',0,{x0:9.19,x1:9.41,z0:5,z1:6.2,y0:-14,y1:-12.15});
/* parapet round the sirdab stair */
box('brick','#d4b074',10,0,7.78,11.9,.85,8,{});box('brick','#d4b074',9.78,0,7.78,10,.85,9.42,{});box('brick','#d4b074',10,0,9.2,11.9,.85,9.42,{});box('farshi','#d9bd8c',9.74,.85,7.74,11.94,.91,8.02,{no:1});box('farshi','#d9bd8c',9.74,.85,8.02,10.02,.91,9.18,{no:1});box('farshi','#d9bd8c',9.74,.85,9.18,11.94,.91,9.46,{no:1});
/* the well, drawn to -20 m */
{const g=new THREE.CylinderGeometry(.6,.6,20,lite?24:36,1,true),U=g.attributes.uv,n=g.attributes.normal,I=g.index;for(let i=0;i<U.count;i++){U.setXY(i,U.getX(i)*3.84,U.getY(i)*20);n.setXYZ(i,-n.getX(i),0,-n.getZ(i))}for(let i=0;i<I.count;i+=3){const a=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,a)}geo('brick',g,'#b8935a',new M4().makeTranslation(14.9,-10,8.6));op('c',0,{x:14.9,z:8.6,r:.6,y0:-20,y1:1,line:1});
 const R=(r0,r1,y0,y1,c)=>geo('brick',new THREE.LatheGeometry([[r0,y0],[r1,y0],[r1,y1],[r0,y1],[r0,y0]].map(p=>new THREE.Vector2(...p)),30),c,new M4().makeTranslation(14.9,0,8.6));R(.6,.86,0,.75,'#d4b074');R(.57,.9,.75,.83,'#dcc08f');op('c',1,{x:14.9,z:8.6,r:.86,y0:0,y1:.83,m:'brick'});op('c',0,{x:14.9,z:8.6,r:.6,y0:-20,y1:1});
 sheet('glass','#16343a',14.3,8,15.5,9.2,-19.6);for(const[a,b,c,d]of[[14.3,8,14.9,8.6]])0;
 quad('brick','#c09a5e',[13.9,-13.2,8.25],[14.33,-13.2,8.25],[14.33,-12.55,8.25],[13.9,-12.55,8.25]);sheet('brick','#c09a5e',13.9,8.25,14.33,8.95,-13.2);sheet('brick','#c09a5e',13.9,8.25,14.33,8.95,-12.55,-1);quad('brick','#c09a5e',[14.33,-13.2,8.95],[13.9,-13.2,8.95],[13.9,-12.55,8.95],[14.33,-12.55,8.95]);op('b',0,{x0:13.55,x1:14.4,y0:-13.2,y1:-12.55,z0:8.25,z1:8.95});
 for(const z of[7.66])box('wood',WOOD,14.84,0,z,14.96,2.3,z+.12,{no:1});box('wood',WOOD,14.84,2.2,7.66,14.96,2.32,9.54,{no:1});box('wood',WOOD,14.84,0,9.42,14.96,2.3,9.54,{no:1});geo('wood',new THREE.CylinderGeometry(.16,.16,.1,18).rotateZ(Math.PI/2),WD2,new M4().makeTranslation(14.9,1.98,8.42));box('fabric','#b59a6a',14.892,.45,8.25,14.908,2,8.266,{no:1})}
/* ================= shanasheel ================= */
/* d: which way it looks. s: [a0,a1] along the wall, c: wall face, y floor */
const shan=(ax,dir,c,a0,a1,y0,y1,dp=.68)=>{const X=ax==='x',B=(m,k,a,y,b,y2,p,q,o={})=>{const lo=Math.min(c+dir*p,c+dir*q),hi=Math.max(c+dir*p,c+dir*q);X?box(m,k,a,y,lo,b,y2,hi,{no:1,...o}):box(m,k,lo,y,a,hi,y2,b,{no:1,...o})},Q=(m,k,a,y,b,y2,p)=>{/* lattice sheet facing out */const P=(s,h)=>X?[s,h,c+dir*p]:[c+dir*p,h,s],f=X?dir>0:dir<0;f?quad(m,k,P(a,y),P(b,y),P(b,y2),P(a,y2),b-a,y2-y,a,y):quad(m,k,P(b,y),P(a,y),P(a,y2),P(b,y2),b-a,y2-y,-b,y)},Qs=(m,k,s,y,y2,p,q,f)=>{const P=(d,h)=>X?[s,h,c+dir*d]:[c+dir*d,h,s];quad(m,k,P(p,y),P(q,y),P(q,y2),P(p,y2),q-p,y2-y,0,y)};
 B('wood',WOOD,a0-.06,y0-.14,a1+.06,y0,-.02,dp+.06,{no:0,cm:'wood'});B('wood',WOOD,a0-.1,y1,a1+.1,y1+.1,-.02,dp+.12,{no:0,cm:'wood'});B('wood',WD2,a0-.04,y1+.1,a1+.04,y1+.24,-.02,dp+.02);
 const n=Math.round((a1-a0)/.62);for(let i=0;i<=n;i++){const s=a0+(a1-a0)*i/n;B('wood',WOOD,s-.035,y0,s+.035,y1,dp-.07,dp)}for(const y of[y0+.02,y0+.72,y1-.52])B('wood',WD2,a0,y,a1,y+.06,dp-.06,dp+.015);B('wood',WD2,a0,y1-.06,a1,y1,dp-.06,dp);
 for(let i=0;i<n;i++){const s=a0+(a1-a0)*i/n+.035,e=a0+(a1-a0)*(i+1)/n-.035;B('wood',WD2,s,y0+.08,e,y0+.72,dp-.045,dp-.02);B('wood',WOOD,s+.07,y0+.18,e-.07,y0+.62,dp-.02,dp-.006);Q('lattice','#8a5630',s,y0+.78,e,y1-.52,dp-.03);B('glassc',tints[i%4],s,y1-.46,(s+e)/2-.01,y1-.06,dp-.035,dp-.03);B('glassc',tints[(i+2)%4],(s+e)/2+.01,y1-.46,e,y1-.06,dp-.035,dp-.03)}
 for(const s of[a0+.02,a1-.02]){Qs('lattice','#8a5630',s,y0+.78,y1-.52,0,dp-.05);B('wood',WD2,s-.02,y0,s+.02,y0+.78,0,dp-.05);B('wood',WD2,s-.02,y1-.52,s+.02,y1,0,dp-.05)}
 for(let i=0;i<=3;i++){const s=a0+.1+(a1-a0-.2)*i/3;for(let j=0;j<5;j++)B('wood',WOOD,s-.05,y0-.14-.11*(j+1),s+.05,y0-.14-.11*j,-.01,dp*(1-j/5)*.92)}
 op('b',2,X?{x0:a0,x1:a1,y0,y1,z0:Math.min(c+dir*(dp-.06),c+dir*dp),z1:Math.max(c+dir*(dp-.06),c+dir*dp),m:'lat'}:{z0:a0,z1:a1,y0,y1,x0:Math.min(c+dir*(dp-.06),c+dir*dp),x1:Math.max(c+dir*(dp-.06),c+dir*dp),m:'lat'})};
shan('z',1,6,6,9,4.9,7.3);shan('x',1,4.5,7.5,10.5,4.9,7.3);shan('z',-1,12,5.7,9,4.9,7.3);shan('z',1,18,5.65,8.95,4.9,7.3,.8);
/* ewan: carved wooden columns and beam */
const column=(x,z,y0,y1)=>{geo('wood',new THREE.LatheGeometry([[0,0],[.15,0],[.15,.16],[.11,.22],[.12,.3],[.1,.36],[.085,1.4],[.08,2.9],[.1,3.0],[.09,3.06],[.14,3.3],[.17,3.42],[.17,3.5],[0,3.5]].map(([r,y])=>new THREE.Vector2(r,y*(y1-y0)/3.5)),lite?14:20),'#7d4c29',new M4().makeTranslation(x,y0,z));foot.push([x-.13,z-.13,x+.13,z+.13,y0])};
for(const z of[4.68,6.35,7.72,9.32])column(12.18,z,0,3.72);box('wood',WOOD,12.02,3.72,4.5,12.34,4,9.5,{});
for(const[a,b]of[[4.68,6.35],[6.35,7.72],[7.72,9.32]])for(const[s,x]of[[a+.1,1],[b-.1,-1]])for(let j=0;j<4;j++)box('wood',WD2,12.12,3.72-.1*(j+1),Math.min(s,s+x*(.42-.1*j)),12.24,3.72-.1*j,Math.max(s,s+x*(.42-.1*j)),{no:1});
/* pool and the palm's bed */
{const[a,z0,b,z1]=[7.7,5.15,9.5,6.95],t=.2,k='#cdbb98';box('stone',k,a-t,0,z0-t,b+t,.36,z0,{});box('stone',k,a-t,0,z1,b+t,.36,z1+t,{});box('stone',k,a-t,0,z0,a,.36,z1,{});box('stone',k,b,0,z0,b+t,.36,z1,{});sheet('tile','#3f8f97',a,z0,b,z1,.02);for(const q of[[a,z1,a,z0],[b,z0,b,z1],[a,z0,b,z0],[b,z1,a,z1]])quad('tile','#3f8f97',[q[0],0,q[1]],[q[2],0,q[3]],[q[2],.34,q[3]],[q[0],.34,q[1]]);foot.push([a-t,z0-t,b+t,z1+t,0]);
 geo('stone',new THREE.LatheGeometry([[0,0],[.16,0],[.1,.08],[.07,.42],[.1,.5],[.26,.56],[.28,.6],[.2,.58],[0,.55]].map(p=>new THREE.Vector2(...p)),24),k,new M4().makeTranslation(8.6,0,6.05));
 box('brick','#c9a364',10.55,0,4.95,11.65,.38,6.05,{top:'soil',topc:'#6b5238'});foot.push([10.55,4.95,11.65,6.05,0])}

/* ================= furniture ================= */
grp='fur';
const takht=(x0,z0,x1,z1,y,back,c='#a8322a')=>{const W=(a,b,c_,d,e,f,k=WOOD,m='wood')=>box(m,k,a,y+b,c_,d,y+e,f);foot.push([x0,z0,x1,z1,y]);for(const x of[x0,x1-.08])for(const z of[z0,z1-.08])W(x,0,z,x+.08,.5,z+.08);W(x0,.4,z0,x1,.46,z1,WD2);const long=x1-x0>z1-z0;
 const r={n:[x0,z0,x0+.06,z1],s:[x1-.06,z0,x1,z1],e:[x0,z0,x1,z0+.06],w:[x0,z1-.06,x1,z1]}[back];W(r[0],.46,r[1],r[2],.56,r[3]);W(r[0],1.02,r[1],r[2],1.1,r[3]);const L=long?x1-x0:z1-z0,n=Math.round(L/.14);for(let i=0;i<=n;i++){const t=i/n*(L-.04);long&&/[ew]/.test(back)?W(x0+t,.56,r[1]+.015,x0+t+.035,1.02,r[3]-.015,WD2):W(r[0]+.015,.56,z0+t,r[2]-.015,1.02,z0+t+.035,WD2)}
 for(const s of[0,1]){const q=long?(s?[x1-.05,z0,x1,z1]:[x0,z0,x0+.05,z1]):(s?[x0,z1-.05,x1,z1]:[x0,z0,x1,z0+.05]);W(q[0],.72,q[1],q[2],.78,q[3]);const m=5;for(let i=1;i<m;i++){const t=i/m;long?W(q[0]+.01,.46,z0+(z1-z0)*t-.015,q[2]-.01,.72,z0+(z1-z0)*t+.015,WD2):W(x0+(x1-x0)*t-.015,.46,q[1]+.01,x0+(x1-x0)*t+.015,.72,q[3]-.01,WD2)}}
 const i=.07;soft(x0+i,y+.46,z0+i,x1-i,y+.58,z1-i,c,.05);/* bolsters along the back */const nb=Math.max(2,Math.round(L/.75));for(let j=0;j<nb;j++){const a=(L-.14)*j/nb+.09,b=(L-.14)*(j+1)/nb+.04;const u=back==='e'?[x0+a,z0+.07,x0+b,z0+.25]:back==='w'?[x0+a,z1-.25,x0+b,z1-.07]:back==='n'?[x0+.07,z0+a,x0+.25,z0+b]:[x1-.25,z0+a,x1-.07,z0+b];soft(u[0],y+.58,u[1],u[2],y+.95,u[3],['#d8a13a','#2f6f7a','#d9c7a0'][j%3],.08)}};
const soft=(x0,y0,z0,x1,y1,z1,c,r)=>{const w=x1-x0,h=y1-y0,d=z1-z0,s=lite?3:5,g=new THREE.BoxGeometry(w,h,d,s*2,s,s*2),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;r=Math.min(r,w/2.1,h/2.1,d/2.1);const q=new V,k=new V;for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);k.set(Math.max(-w/2+r,Math.min(w/2-r,q.x)),Math.max(-h/2+r,Math.min(h/2-r,q.y)),Math.max(-d/2+r,Math.min(d/2-r,q.z)));const e=q.clone().sub(k),l=e.length();if(l>1e-5){e.multiplyScalar(1/l);p.setXYZ(i,k.x+e.x*r,k.y+e.y*r,k.z+e.z*r);n.setXYZ(i,e.x,e.y,e.z)}u.setXY(i,Math.abs(n.getX(i))>.6?q.z:q.x,Math.abs(n.getY(i))>.6?q.z:q.y)}geo('fabric',g,c,new M4().makeTranslation((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))};
const mat_=(x0,z0,x1,z1,y,c='#cbb078')=>{box('hasir',c,x0,y+.002,z0,x1,y+.016,z1,{skip:'B'});const e='#8d2f25';for(const q of[[x0,z0,x0+.05,z1],[x1-.05,z0,x1,z1]])box('fabric',e,q[0],y+.004,q[1],q[2],y+.02,q[3],{skip:'B'})};
const hibb=(x,z,y)=>{foot.push([x-.34,z-.34,x+.34,z+.34,y]);for(const a of[-.28,.22])for(const b of[-.28,.22])box('wood',WOOD,x+a,y,z+b,x+a+.06,y+.72,z+b+.06);for(const h of[.2,.62]){box('wood',WD2,x-.28,y+h,z-.28,x+.28,y+h+.05,z-.22);box('wood',WD2,x-.28,y+h,z+.22,x+.28,y+h+.05,z+.28);box('wood',WD2,x-.28,y+h,z-.22,x-.22,y+h+.05,z+.22);box('wood',WD2,x+.22,y+h,z-.22,x+.28,y+h+.05,z+.22)}
 geo('clay',new THREE.LatheGeometry([[0,.14],[.05,.15],[.12,.28],[.21,.5],[.265,.74],[.26,.9],[.2,1.02],[.17,1.06],[.2,1.12],[.2,1.15],[.15,1.14],[.14,1.05],[0,1.0]].map(p=>new THREE.Vector2(...p)),lite?24:36),'#c79a6b',new M4().makeTranslation(x,y,z));geo('wood',new THREE.CylinderGeometry(.2,.2,.03,24),WD2,new M4().makeTranslation(x,y+1.165,z));geo('wood',new THREE.SphereGeometry(.03,10,8),WOOD,new M4().makeTranslation(x,y+1.2,z));geo('clay',new THREE.LatheGeometry([[0,0],[.06,0],[.075,.04],[.06,.09],[.05,.07],[0,.03]].map(p=>new THREE.Vector2(...p)),16),'#b9855a',new M4().makeTranslation(x,y,z))};
const lantern=(x,y,z,p=1,hang=0,s=1)=>{lamps.push([x,y,z,p]);const T=new M4().makeTranslation(x,y,z).multiply(new M4().makeScale(s,s,s)),L=(pts,m,c)=>geo(m,new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),14),c,T);L([[0,-.17],[.1,-.17],[.1,-.13],[.06,-.1],[0,-.1]],'iron','#8a6a34');L([[.055,-.1],[.085,-.02],[.08,.05],[.05,.1]],'lglass','#ffe9c0');L([[0,.17],[.03,.17],[.08,.1],[.085,.085],[0,.1]],'iron','#8a6a34');geo('bulb',new THREE.SphereGeometry(.026,10,10).scale(1,1.9,1),'#fff',new M4().makeTranslation(x,y-.03*s,z));for(const a of[0,1,2,3]){const e=a*Math.PI/2+.4;geo('iron',new THREE.CylinderGeometry(.005,.005,.24,5),'#8a6a34',new M4().makeTranslation(x+Math.cos(e)*.088*s,y-.02*s,z+Math.sin(e)*.088*s).multiply(new M4().makeScale(s,s,s)))}
 if(hang)box('iron','#3a332b',x-.006,y+.16*s,z-.006,x+.006,hang,z+.006);else geo('iron',new THREE.TorusGeometry(.07,.006,6,16,Math.PI),'#8a6a34',new M4().makeTranslation(x,y+.15*s,z))};
/* sirdab 1 */
takht(.95,3.9,1.75,5.6,-6,'n');takht(2.3,3.1,4.6,3.9,-6,'e','#2f5f6f');mat_(2.1,4.3,5,7.6,-6);mat_(2.3,8.7,4.9,10.7,-6,'#c2a56c');hibb(6.6,4.5,-6);hibb(6.6,5.35,-6);
lantern(3.9,-3.35,5.3,1,-2.65);lantern(3.9,-3.35,7.95,1,-2.65);lantern(3.9,-3.35,10.3,.8,-2.65);
/* sirdab 2, 3 */
mat_(1.9,5.3,5,7.9,-11);takht(1,4.75,3.1,5.5,-11,'e','#7a5a2c');hibb(5.9,7.3,-11);lantern(3.6,-8.95,6.3,.9,-8.1);lantern(3.6,-8.95,8.2,.8,-8.1);
mat_(10.3,6.2,12.8,8,-14,'#b99c64');hibb(13.1,5.3,-14);hibb(12.3,5.2,-14);lantern(11.5,-12.35,6.3,.9,-11.6);lantern(11.5,-12.35,8.2,.8,-11.6);
/* stairs */
lantern(9,-1.85,8.13,.45,0,.8);lantern(10.68,-6.75,7.7,.6,0,.8);lantern(8,-10.95,5.12,.5,0,.8);
/* ground floor */
takht(13,4.6,16.2,5.4,0,'e');takht(16.5,5.6,17.3,7.7,0,'s','#2f5f6f');mat_(12.9,5.7,16.2,7.5,0);hibb(13,9.1,0);lantern(14.8,2.95,6.4,1,3.95);
takht(8.6,10.75,11.4,11.45,0,'w','#7a5a2c');lantern(10,2.9,10.75,.8,3.95);
mat_(1.3,5.1,4.6,7.6,0);takht(.75,4.65,1.55,6.9,0,'n','#2f5f6f');lantern(3,2.95,7,.9,3.95);
mat_(1.4,10.7,4.6,12.9,0);takht(.75,10.3,1.55,13,0,'n');lantern(3,2.95,11.7,.8,3.95);
mat_(7.2,1.2,11,3.4,0);takht(7.4,.7,10.6,1.5,0,'e');lantern(9,2.95,2.3,.9,3.95);lantern(15,2.95,2.3,.7,3.95);mat_(13.3,1.1,16.6,3.2,0);lantern(3,2.95,2.3,.7,3.95);hibb(1.1,1.2,0);hibb(1.1,2,0);
lantern(10.5,2.95,12.7,.7,3.95);lantern(15.5,2.95,12.7,.6,3.95);lantern(17.2,2.6,10.75,.45,0,.8);lantern(18.16,2.5,11.6,.8);lantern(6.16,2.55,9.35,.5);
/* upper floor and roof */
for(const[x,z]of[[3,7],[3,2.3],[3,11.7],[9,2.3],[15,2.3],[14.9,7],[9.5,12.7],[10,10.75]])lantern(x,7.3,z,.75,8.25);
mat_(1.3,5.1,4.6,8.3,4.3);takht(.75,4.65,1.55,7.3,4.3,'n','#7a5a2c');mat_(13.2,5.2,16.6,8,4.3);takht(13.2,4.6,16,5.4,4.3,'e','#2f5f6f');mat_(7.2,1.2,11,3.4,4.3);takht(7.4,.7,10.4,1.5,4.3,'e');
takht(1.4,1,3.4,1.9,8.6,'e','#d9c7a0');takht(1.4,2.4,3.4,3.3,8.6,'e','#d9c7a0');mat_(3.8,1,5.4,3.4,8.6);hibb(13,1,8.6);lantern(17,10.3,10.2,.5,0,.8);
grp='base';

/* ================= the modern house, for the comparison only ================= */
grp='mod';{const x0=22.2,x1=32.2,z0=1,z1=13,w='#d9d6cf',c='#bdb9b0',t=.2;const S=(a,y0,b,y1,o)=>wall('z',a,b,z0,z1,y0,y1,o,{m0:'plaster',m1:'plaster',k0:w,k1:'#e6e2da',ms:'plaster'}),win=(a,b,y)=>({a,b,y0:y+.9,y1:y+2.2});
 for(const y of[0,3.3]){S(x0,y,x0+t,y+3,[win(3,4.8,y),win(7.6,9.4,y)]);S(x1-t,y,x1,y+3,[win(3,4.8,y),win(7.6,9.4,y)]);S(27.1,y,27.3,y+3,[{a:5,b:6,y0:y,y1:y+2.1}]);wall('x',z0,z0+t,x0+t,x1-t,y,y+3,[win(24,26,y),win(28.6,30.6,y)],{m0:'plaster',m1:'plaster',k0:w,k1:'#e6e2da',ms:'plaster'});box('concrete',c,x0-(y?.3:0),y+3,z0-(y?.3:0),x1+(y?.3:0),y+3.2,z1,{cm:'con'})}
 box('concrete',c,x0,-.25,z0,x1,0,z1,{cm:'con'});box('plaster',w,x0-.3,6.5,z0-.3,x0-.15,7.3,z1,{});box('plaster',w,x1+.15,6.5,z0-.3,x1+.3,7.3,z1,{});box('plaster',w,x0-.15,6.5,z0-.3,x1+.15,7.3,z0-.15,{});
 for(const y of[0,3.3])for(const x of[x0+.1,x1-.1])for(const a of[3,7.6]){const g='#9db8c0';box('glass',g,x-.006,y+.9,a,x+.006,y+2.2,a+1.8,{no:1});for(const z of[a,a+.88,a+1.76])box('iron','#8f979b',x-.02,y+.9,z,x+.02,y+2.2,z+.04,{no:1})}
 sheet('concrete','#9a958b',20.6,-9,60,z0,-.02);sheet('concrete','#9a958b',x1,z0,60,23,-.02);sheet('concrete','#9a958b',20.6,z0,x0,23,-.02)}
grp='base';

/* ---- build ---- */
const out={};for(const k in bins){const b=bins[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setIndex(b.i);out[k]=g}
/* ---- is this point inside something solid? ---- */
const inOp=(o,x,y,z)=>{if(o.k==='b')return x>=o.x0&&x<=o.x1&&y>=o.y0&&y<=o.y1&&z>=o.z0&&z<=o.z1;
 if(o.k==='a'){const a=o.ax==='x'?x:z,c=o.ax==='x'?z:x;if(a<o.a0||a>o.a1||c<o.c0||c>o.c1||y<o.y0)return false;return y<=o.ys+(o.r?o.r*AR((a-(o.a0+o.a1)/2)/(o.a1-o.a0)*2):0)}
 if(o.k==='v')return x>=o.x0&&x<=o.x1&&z>=o.z0&&z<=o.z1&&y>=o.y0&&y<=o.ys+o.r*AR((x-(o.x0+o.x1)/2)/(o.x1-o.x0)*2);
 if(o.k==='t'){if(x<o.x0||x>o.x1||z<o.z0||z>o.z1)return false;const f=o.ya+(x-o.xa)/(o.xb-o.xa)*(o.yb-o.ya);return y>=f&&y<=Math.min(f+o.h,o.top===undefined?99:o.top+.05)}
 return Math.hypot(x-o.x,z-o.z)<=o.r&&y>=o.y0&&y<=o.y1};
const LV=ops.filter(o=>o.v!==2&&o.g!=='mod');
const solid=(x,y,z)=>{for(let i=LV.length-1;i>=0;i--)if(inOp(LV[i],x,y,z))return LV[i].v===1;return y<0};
/* walking: flat floors and sloping stairs */
const FL=[[0,0,18,14,0],[18,-4,20.6,19,-.012],[0,0,18,14,4.3],[0,0,18,14,8.6],[.8,3,7.3,11,-6],[.8,4.6,6.7,9.6,-11],[9.1,4.8,13.6,9.8,-14],[9.6,6.2,10.8,9.2,-8.5]],VO={0:[SH,LO[0],LO[0],WELL,ST],4.3:[CY,ST],8.6:[CY,ST]},RP=[[12.5,0,16.46,4.3,10,11.5],[12.5,4.3,16.46,8.6,10,11.5],...TN.map(t=>[t[0],t[1],t[2],t[3],t[4],t[5]])];VO[0]=[SH,WELL,ST];
const ground=(x,z,y)=>{let b=null;for(const[a,c,d,e,h]of FL)if(x>=a&&x<=d&&z>=c&&z<=e&&h<=y+.42&&(b===null||h>b)&&!(VO[h]||[]).some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]))b=h;for(const[xa,ya,xb,yb,z0,z1]of RP){const t=(x-xa)/(xb-xa);if(t>=0&&t<=1&&z>=z0&&z<=z1){const h=ya+t*(yb-ya);if(h<=y+.42&&(b===null||h>b))b=h}}return b===null||b<y-.5?null:b};
const R8=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const can=(x,z,y)=>{const g=ground(x,z,y);if(g===null)return null;for(const h of[.55,1.25])for(const[a,b]of R8)if(solid(x+a*.2,g+h,z+b*.2))return null;for(const[a,b,c,d,e]of foot)if(Math.abs(e-g)<.3&&x>a-.12&&x<c+.12&&z>b-.12&&z<d+.12)return null;return g};
return{geo:out,ops,lamps,foot,solid,ground,can,LO,TN,RP,inOp,CY}};
if(typeof module!=='undefined')module.exports={HOUSE,ZC,AR};
