{
const $=i=>document.getElementById(i),V3=THREE.Vector3,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),D=Math.PI/180;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=Math.min(innerWidth,innerHeight)<700;
let rd;try{rd=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'})}catch(e){$('lt').textContent='هذا المتصفح ما يشغّل WebGL، جرّب كروم أو سفاري محدّث.';throw e}
rd.autoClear=false;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.toneMapping=THREE.NoToneMapping;
let scale=phone?Math.min(devicePixelRatio,1.6):Math.min(devicePixelRatio,1.5),lite=phone;

/* effect switches, shared by every material */
const F={inst:1,pbr:1,refl:1,bloom:1,vol:1,grade:1};
const f={pbr:{value:1},refl:{value:1},lights:{value:1},vol:{value:1},cin:{value:1},sh:{value:1}};
const tm={value:0},black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;

const tex={};
const loadTex=()=>Promise.all(Object.keys(TEX).map(k=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;if(k==='day'||k==='moon')t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;tex[k]=t;ok()};im.onerror=no;im.src=TEX[k]})));
const sm=(vs,fs,u,o)=>new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:u},o));
const stars=(n,R,b)=>{const p=[],c=[];for(let i=0;i<n;i++){const z=rnd()*2-1,a=rnd()*6.283,r=Math.sqrt(1-z*z),m=Math.pow(rnd(),7)*b+.03*b,k=rnd();p.push(R*r*Math.cos(a),R*z,R*r*Math.sin(a));c.push(m*(.8+.4*k),m*.95,m*(1.25-.4*k))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return new THREE.Points(g,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,depthWrite:false}))};

/* Earth: used in the orbit scene and in the Moon's sky */
function makeEarth(){const s={value:new V3(1,0,0)},c={value:new V3()},g=new THREE.Group();
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,128,80),sm(VERT,EARTH,{day:{value:tex.day},night:{value:tex.night},cloud:{value:tex.cloud},spec:{value:tex.spec},norm:{value:tex.norm},uSun:s,uCam:c,uT:tm,fPbr:f.pbr,fRefl:f.refl,fLights:f.lights}));
 const a=new THREE.Mesh(new THREE.SphereGeometry(1.0345,128,80),sm(VERT,ATMO,{uSun:s,uCam:c},{defines:{NV:lite?10:18,NL:lite?4:6},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
 g.add(m,a);g.sync=(sun,cam)=>{g.updateMatrixWorld();const q=g.quaternion.clone().invert();s.value.copy(sun).applyQuaternion(q);g.worldToLocal(c.value.copy(cam));a.visible=!!F.vol};return g}
const ll=(la,lo)=>new V3(Math.cos(la*D)*Math.cos(lo*D),Math.sin(la*D),-Math.cos(la*D)*Math.sin(lo*D));
const cam=new THREE.PerspectiveCamera(40,1,.01,200);
let W=1,H=1,look={x:0,y:0},zoom=1;

const S={};
/* average normals of coincident vertices, so detailed rocks shade smoothly */
const smooth=g=>{const p=g.attributes.position,no=g.attributes.normal,m=new Map,key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();for(let i=0;i<p.count;i++){const k=key(i),v=m.get(k)||[0,0,0];v[0]+=no.getX(i);v[1]+=no.getY(i);v[2]+=no.getZ(i);m.set(k,v)}for(let i=0;i<p.count;i++){const v=m.get(key(i)),l=Math.hypot(...v)||1;no.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)}};
/* ---------- 1 Earth ---------- */
S.earth={t:'الأرض',tab:'الأرض',s:'حد الليل يمشي على الأرض، ومدنها تضوي وراه',sn:'الساعة بتوقيت العراق',v:17.2/24,
 fx:['pbr','refl','bloom','vol','grade'],lo:[.86,.97,1.16],hi:[1.04,1,.95],
 facts:['<b>الليل والنهار:</b> الشمس تضوي نص الأرض دايماً. الأرض تدور دورة كاملة قياساً بالنجوم بـ 23 ساعة و56 دقيقة، وقياساً بالشمس بـ 24 ساعة.','<b>ليش حد الليل مايل؟</b> محور الأرض مايل 23.4 درجة. المشهد مضبوط على 30 كانون الأول، فالقطب الشمالي كله بالليل.','<b>ليش الحافة زرگه؟</b> الهوا يشتت الضوء الأزرق أكثر من الأحمر. وعند الغروب الضوء يقطع هوا أكثر، فيبقى البرتقالي.'],
 note:'سمك الغلاف الجوي مكبّر حوالي 3 مرات حتى تشوفه من بعيد. الغيوم صورة ثابتة مو طقس اليوم. النجوم للزينة مو خريطة حقيقية.',
 init(){this.sc=new THREE.Scene();this.e=makeEarth();this.sc.add(this.e,this.st=stars(2600,90,.8));this.sun=new V3()},
 label(v){const m=Math.round(v*1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},
 draw(v){const lon=-(v*24-3-12)*15,dec=-23.2;this.sun.copy(ll(dec,lon));const as=W/H,vf=40;cam.fov=vf;cam.near=.02;cam.far=200;
  const fit=1/Math.sin(Math.atan(Math.tan(vf/2*D)*Math.min(freeAsp(),1))*.93);const d=cl(fit*zoom,1.25,12);
  const la=cl(24+look.y*40,-85,85),lo=52-look.x*60*Math.min(1,d/3);cam.position.copy(ll(la,lo)).multiplyScalar(d);cam.up.set(0,1,0);
  const k=cl((2.4-d)/.75,0,1);const tg=new V3(0,1,0).addScaledVector(cam.position.clone().normalize(),-Math.sin(la*D)).normalize().multiplyScalar(k*.82);cam.lookAt(tg);
  this.e.sync(this.sun,cam.position);this.st.visible=!!F.grade;return this.sc},exp:1.15};

/* ---------- 2 Moon ---------- */
S.moon={t:'الأرض من القمر',tab:'القمر',s:'واگف على سطح القمر، وتشوف الأرض فوگ الأفق',sn:'مكان الشمس بسما القمر',v:.27,
 fx:['inst','pbr','refl','bloom','vol','grade'],lo:[.93,.98,1.08],hi:[1.02,1,.97],
 facts:['<b>الأرض ما تشرق ولا تغيب</b> إذا واگف بمكان ثابت على القمر، لأن القمر يواجهنا بنفس الوجه. تبقى تقريباً بمكانها وتدور حول نفسها.','<b>للأرض أطوار مثل القمر.</b> حرّك الشمس وشوفها تصير هلال أو بدر. وطورها دايماً عكس طور القمر اللي نشوفه إحنا.','<b>ليش السما سودة بالنهار؟</b> القمر ما بيه هوا يشتت الضوء، والظلال حادة وغامقة لنفس السبب.'],
 note:'الأرض هنا مكبّرة 3 مرات. حجمها الحقيقي بسما القمر حوالي 1.9 درجة، يعني تقريباً 3.7 مرات عرض القمر بسمانا. التضاريس والصخور مولّدة بالكود، مو موقع حقيقي.',
 init(){const s=this.sc=new THREE.Scene();this.dir=new V3(0,Math.sin(17*D),-Math.cos(17*D));
  this.e=makeEarth();this.e.scale.setScalar(300*Math.tan(.95*3*D));this.e.position.copy(this.dir).multiplyScalar(300);this.e.position.y+=1.7;this.e.rotation.set(.35,-.75,.2);s.add(this.e,this.st=stars(2200,380,.55));
  /* terrain */
  const g2=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (g2(i,j)*(1-u)+g2(i+1,j)*u)*(1-v)+(g2(i,j+1)*(1-u)+g2(i+1,j+1)*u)*v},fb=(x,y,o)=>{let s=0,a=.5;while(o--){s+=a*vn(x,y);x=x*2.03+3.1;y=y*2.03+7.7;a*=.5}return s};
  const cr=[[-5.5,-15,4.2],[7,-24,7],[-19,-40,12],[22,-62,16],[3.2,-8.5,1.5],[-2.6,-6.2,.8],[-40,-85,20]];for(let i=0;i<260;i++){const r=.25+Math.pow(rnd(),5)*4.5;cr.push([(rnd()-.5)*90,8-rnd()*90,r])}
  const hgt=(x,z)=>{let h=(fb(x*.05+9,z*.05,4)-.47)*2.4+(fb(x*.5,z*.5,4)-.47)*.22;const d=Math.hypot(x,z);h+=Math.pow(cl((d-60)/110,0,1),1.5)*(fb(x*.018+4,z*.018+2,5)-.18)*34;
   for(const c of cr){const k=Math.hypot(x-c[0],z-c[1])/c[2];if(k<2.2)h+=c[2]*.2*(k<1?(k*k-1)*.95+.24*k*k*k:.0+.24*Math.exp(-(k-1)*3.4))}return h};
  this.h0=hgt(0,0);
  const n=lite?230:340,g=new THREE.PlaneGeometry(2,2,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i),w=p.getZ(i),x=Math.sign(u)*Math.pow(Math.abs(u),2.4)*190,z=Math.sign(w)*Math.pow(Math.abs(w),2.4)*190-3;p.setXYZ(i,x,hgt(x,z)-this.h0,z);g.attributes.uv.setXY(i,x*.32,z*.32)}g.computeVertexNormals();
  /* tileable regolith normal map */
  const N=512,ht=new Float32Array(N*N);const put=(x,y,r,k)=>{for(let a=-r*2|0;a<=r*2;a++)for(let b=-r*2|0;b<=r*2;b++){const q=Math.hypot(a,b)/r;if(q<2)ht[((y+b+N)%N)*N+(x+a+N)%N]+=k*r*(q<1?q*q-1+.3:.3*Math.exp(-(q-1)*4))}};
  for(let i=0;i<900;i++)put(rnd()*N|0,rnd()*N|0,2+Math.pow(rnd(),4)*22,.16);for(let i=0;i<9000;i++){const x=rnd()*N|0,y=rnd()*N|0;ht[y*N+x]+=rnd()*1.3;ht[y*N+(x+1)%N]+=rnd()*.7}
  const nd=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=ht[y*N+(x+N-1)%N]-ht[y*N+(x+1)%N],dy=ht[((y+N-1)%N)*N+x]-ht[((y+1)%N)*N+x],l=Math.hypot(dx,dy,2);nd.set([127+127*dx/l,127+127*dy/l,127+127*2/l,255],i*4)}
  const nt=new THREE.DataTexture(nd,N,N);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.magFilter=THREE.LinearFilter;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.anisotropy=8;nt.needsUpdate=true;
  this.mat=new THREE.MeshStandardMaterial({color:0x8b8781,roughness:1,metalness:0,normalMap:nt});const gm=new THREE.Mesh(g,this.mat);gm.receiveShadow=gm.castShadow=true;s.add(gm);
  /* instanced rocks */
  const rock=(det,a)=>{const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.5*fb(x*1.3+z*.7+a,y*1.3-z*.9+a,2)+.2*fb(x*3+z*2+a,y*3-z*2,3);p.setXYZ(i,x*k,y*k*.72,z*k)}g.computeVertexNormals();if(det>2)smooth(g);return g};
  this.rm=new THREE.MeshStandardMaterial({color:0x96918a,roughness:.95,normalMap:nt});this.rocks=[];const o=new THREE.Object3D();
  const sow=(geo,n,rad,lo,hi,pw)=>{const m=new THREE.InstancedMesh(geo,this.rm,n);for(let i=0;i<n;i++){let x,z;do{const a=rnd()*6.283,d=1.6+Math.pow(rnd(),.75)*rad;x=Math.cos(a)*d;z=Math.sin(a)*d}while(Math.hypot(x,z)<2.6);const k=lo+Math.pow(rnd(),pw)*(hi-lo);o.position.set(x,hgt(x,z)-this.h0+k*.12,z);o.rotation.set(rnd()*.6,rnd()*6.28,rnd()*.6);o.scale.setScalar(k);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.castShadow=m.receiveShadow=true;s.add(m);this.rocks.push(m)};
  sow(rock(1,1),lite?3200:6000,48,.02,.17,3);sow(rock(7,5),60,34,.12,.75,4);sow(rock(7,11),40,42,.1,1.1,5);
  this.l=new THREE.DirectionalLight(0xfff6ea,5.2);this.l.castShadow=true;const c=this.l.shadow;c.mapSize.set(lite?1536:2048,lite?1536:2048);Object.assign(c.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:220});c.normalBias=.05;c.bias=-.0005;s.add(this.l,this.l.target);this.l.target.position.set(0,0,-16);
  s.add(this.am=new THREE.HemisphereLight(0x8fb4ff,0x4a4640,.05));this.sm=new THREE.Mesh(new THREE.SphereGeometry(300*Math.tan(.267*D),24,16),new THREE.MeshBasicMaterial({color:new THREE.Color(90,82,70)}));s.add(this.sm);this.sun=new V3()},
 lit(v){this.set(v);return (1-this.sun.dot(this.dir))/2},
 set(v){const a=(v-.5)*2*172*D,e=(11+9*Math.cos(a))*D;this.sun.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))},
 label(v){const k=this.lit(v);return 'الأرض مضوية '+Math.round(k*100)+'%'},
 draw(v){this.set(v);const on=F.pbr;this.l.position.copy(this.sun).multiplyScalar(110).add(this.l.target.position);this.l.castShadow=!!on;this.l.intensity=on?5.2:2.6;this.am.intensity=on?.05+.05*this.lit(v):.9;
  this.mat.normalScale.setScalar(on?1.1:0);this.rm.normalScale.setScalar(on?.6:0);this.rocks.forEach(m=>m.visible=!!F.inst);this.st.visible=!!F.grade;this.sm.position.copy(this.sun).multiplyScalar(320);
  cam.fov=cl(46*zoom,14,64);cam.near=.1;cam.far=600;cam.position.set(0,1.7,0);cam.up.set(0,1,0);const y=-look.x*1.1,p=cl(.13+look.y*.8,-.9,1.3);cam.lookAt(Math.sin(y)*Math.cos(p),1.7+Math.sin(p),-Math.cos(y)*Math.cos(p));
  this.e.rotation.y=-.75+tm.value*.004;this.e.sync(this.sun,cam.position);return this.sc},exp:1};

/* ---------- 3 Eclipse ---------- */
let dist=363000;
S.eclipse={t:'كسوف الشمس',tab:'الكسوف',s:'القمر يعبر گدام الشمس، والإكليل يطلع بس بالكسوف الكلي',sn:'حركة القمر',v:.5,
 fx:['pbr','bloom','vol','grade'],lo:[.88,.97,1.14],hi:[1.02,1,.98],
 facts:['<b>الصدفة الحلوة:</b> الشمس أعرض من القمر بحوالي 400 مرة، وأبعد عنه بحوالي 400 مرة، فيطلعون بنفس الحجم تقريباً بسمانا.','<b>بُعد القمر يقرر نوع الكسوف.</b> مدار القمر بيضوي. حرّك البُعد فوگ 380 ألف كم تقريباً، ويصير القمر أصغر من الشمس ويطلع كسوف حلقي.','<b>النقاط المضوية قبل الكلي</b> اسمها خرزات بيلي، وهي ضوء الشمس يمر بين جبال ووديان حافة القمر.','<b>تنبيه:</b> لا تباوع للشمس بعينك بدون نظارة كسوف معتمدة. تنشال بس بلحظات الكسوف الكلي نفسها.'],
 note:'الأحجام محسوبة من البُعد لشخص القمر فوگ راسه، والشمس على متوسط بُعدها. شكل الإكليل والخرزات مولّد بالكود، والإضاءة مضبوطة مثل ما تشوفها الكاميرا.',
 init(){this.sc=new THREE.Scene();this.u={uHalf:{value:new THREE.Vector2()},uShift:{value:new THREE.Vector2()},uMx:{value:0},uMr:{value:1},uCov:{value:0},uTot:{value:0},uT:tm,fPbr:f.pbr,fVol:f.vol,fCin:f.cin,moon:{value:tex.moon}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),sm(QV,ECL,this.u,{depthTest:false,depthWrite:false}));m.frustumCulled=false;this.sc.add(m)},
 calc(v){const x=(v-.5)*4.6,r=Math.atan(1737.4/(dist-6371))/D/.2666,d=Math.hypot(x,x*.05);let c;if(d>=1+r)c=0;else if(d<=Math.abs(1-r))c=r>=1?1:r*r;else{const a=Math.acos((d*d+1-r*r)/(2*d)),b=Math.acos((d*d+r*r-1)/(2*d*r));c=(a-Math.sin(2*a)/2+r*r*(b-Math.sin(2*b)/2))/Math.PI}return{x,r,c,d}},
 label(v){const k=this.calc(v);if(k.c===0)return 'قبل التماس';if(k.c>=1)return 'كسوف كلي';if(k.d<1-k.r)return 'كسوف حلقي '+Math.floor(k.c*100)+'%';return 'جزئي، مغطى '+Math.min(99,Math.floor(k.c*100))+'%'},
 draw(v){const k=this.calc(v),h=3.1*zoom,as=W/H,u=this.u,fa=Math.min(1,freeAsp()*1.25);const hy=h/fa;u.uHalf.value.set(hy*as,hy);u.uShift.value.set(-off.x/W*2*hy*as,off.y/H*2*hy);u.uMx.value=-k.x;u.uMr.value=k.r;u.uCov.value=k.c;u.uTot.value=cl((k.c-.992)/.008,0,1);return this.sc},exp:1};

/* ---------- 4 Saturn ---------- */
S.saturn={t:'حلقات زحل',tab:'زحل',s:'ابدي من بين قطع الثلج، واصعد لحد ما تشوف زحل كله',sn:'ارتفاعك فوگ الحلقات',v:.0,
 fx:['inst','pbr','bloom','grade'],lo:[.9,.97,1.1],hi:[1.04,1,.94],
 facts:['<b>الحلقات مو قرص صلب.</b> هي قطع ثلج مايي وشوية غبار، من حجم الحبيبة لحد بيت، وكل قطعة تدور حول زحل لوحدها.','<b>رقيقة بشكل غريب:</b> القسم الرئيسي عرضه تقريباً من 74 ألف لـ 137 ألف كم من مركز زحل، وسمكه بأغلب الأماكن حوالي 10 أمتار.','<b>الفراغ الغامق</b> هو فاصل كاسيني، عرضه حوالي 4,800 كم. يساهم بفتحه قمر ميماس بجاذبيته.','<b>زحل مفلطح:</b> قطره من القطبين أقل بحوالي 10% من قطره عند خط الاستواء، لأنه يدور بسرعة.'],
 note:'المسافات والأحجام حقيقية. توزيع القطع وألوان زحل مولّدة بالكود، والحركة أسرع من الواقع.',
 init(){const s=this.sc=new THREE.Scene();this.sun=new V3(.52,.40,.62).normalize();const N=2048,d=new Uint8Array(N*4);const ns=(x,o)=>{let s=0,a=.5;while(o--){const i=Math.floor(x),q=x-i,h=k=>{const n=Math.sin(k*91.7+3.1)*43758.5;return n-Math.floor(n)};s+=a*(h(i)*(1-q)+h(i+1)*q);x=x*2.13+5;a*=.55}return s};
  for(let i=0;i<N;i++){const r=(1.2+1.1*i/N)*60.268,n=ns(r*1.7,6),m=ns(r*7,4);let a=0,c=.8;if(r>74.5&&r<92){a=.10+.16*(r-74.5)/17.5+.12*(n-.5);c=.52}else if(r>=92&&r<117.6){a=.72+.4*(n-.42)+.12*(m-.5);if(r>104)a+=.12;c=.80+.5*(n-.5)+.3*(m-.5)}else if(r>=117.6&&r<122.2){a=.07+.10*m;c=.55}else if(r>=122.2&&r<136.8){a=.58+.14*(n-.5);c=.76+.12*(m-.5);if(Math.abs(r-133.6)<.22)a=.01;if(Math.abs(r-136.5)<.05)a=.05}
   a=cl(a,0,.985);c=cl(c,.1,1);d.set([255*cl(c*1.0,0,1),255*c*.90,255*c*.76,255*a],i*4)}
  const rt=new THREE.DataTexture(d,N,1);rt.magFilter=THREE.LinearFilter;rt.minFilter=THREE.LinearMipmapLinearFilter;rt.generateMipmaps=true;rt.anisotropy=16;rt.needsUpdate=true;this.cam={value:new V3()};const su={value:this.sun},u={uSun:su,uCam:this.cam,ring:{value:rt},fPbr:f.pbr,fSh:f.sh,uLow:this.low={value:0}};
  const g=new THREE.SphereGeometry(1,160,100);g.scale(1,.902,1);s.add(new THREE.Mesh(g,sm(VERT,SAT,u)));const rg=new THREE.RingGeometry(1.2,2.3,256,8);rg.rotateX(-Math.PI/2);s.add(new THREE.Mesh(rg,sm(VERT,RING,u,{side:THREE.DoubleSide,transparent:true,depthWrite:false})));s.add(this.st=stars(2600,80,.7));
  /* boulders */
  const s2=this.s2=new THREE.Scene(),mk=(det,n,box,lo,hi,pw,a,near)=>{const b=new THREE.IcosahedronGeometry(1,det),p=b.attributes.position;const q=(x,y,z)=>Math.sin(x*2.3+a)*Math.sin(y*2.7+a*2)*.16+Math.sin(z*3.1+x*1.7+a)*.12+Math.sin(x*7+y*6+z*5+a)*.045;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.85+q(x,y,z);p.setXYZ(i,x*k,y*k,z*k)}
   b.computeVertexNormals();if(det>2)smooth(b);
   const ig=new THREE.InstancedBufferGeometry();ig.index=b.index;ig.setAttribute('position',b.attributes.position);ig.setAttribute('normal',b.attributes.normal);const P=new Float32Array(n*3),Q=new Float32Array(n*4);for(let i=0;i<n;i++){P.set([rnd()*box,((rnd()+rnd()+rnd())/3-.5)*9,rnd()*box],i*3);Q.set([lo+Math.pow(rnd(),pw)*(hi-lo),rnd(),rnd(),rnd()],i*4)}
   ig.setAttribute('iP',new THREE.InstancedBufferAttribute(P,3));ig.setAttribute('iS',new THREE.InstancedBufferAttribute(Q,4));ig.instanceCount=n;const off={value:new V3()};const m=new THREE.Mesh(ig,sm(ICEV,ICEF,{uOff:off,uBox:{value:new V3(box,1,box)},uNear:{value:near},uT:tm,uSun:su,fPbr:f.pbr}));m.frustumCulled=false;m.off=off;s2.add(m);return m};
  this.b=[mk(1,lite?9000:16000,95,.05,.42,2.6,1,2.5),mk(4,lite?420:700,170,.3,2.2,4,4,4),mk(1,lite?9000:15000,380,.5,2.1,3,8,45)]},
 h(v){return 3.2*Math.pow((freeAsp()<.8?3.4e8:1.7e8)/3.2,v)},
 label(v){const h=this.h(v);return h<1000?h.toFixed(h<10?1:0)+' متر':Math.round(h/1000).toLocaleString('en')+' كم'},
 draw(v){const h=this.h(v),u=h/6.0268e7;const p=cam.position.set(1.72,0,.35).addScaledVector(new V3(1.35,1,1.39),u);p.y=Math.max(p.y,.0022);cam.fov=cl((52-10*v)*zoom,14,72);cam.near=.002;cam.far=200;cam.up.set(0,1,0);
  const b=p.clone().negate().normalize();let yaw=Math.atan2(b.z,b.x)+look.x*1.1+(1-v)*.16,pt=Math.asin(b.y)+look.y*.8+(1-v)*.03;pt=cl(pt,-1.45,1.45);this.cam.value.copy(p);cam.lookAt(p.x+Math.cos(yaw)*Math.cos(pt),p.y+Math.sin(pt),p.z+Math.sin(yaw)*Math.cos(pt));this.st.visible=!!F.grade;this.hh=h;this.low.value=F.inst?1-THREE.MathUtils.smoothstep(h,25,170):0;return this.sc},
 after(v){if(!F.inst||this.hh>160)return;rd.clearDepth();const q=cam.position.clone();cam.position.set(0,0,0);cam.near=.3;cam.far=600;cam.updateProjectionMatrix();view();const t=tm.value;for(const m of this.b)m.off.value.set(-t*1.1,this.hh,t*.5);rd.render(this.s2,cam);cam.position.copy(q)},exp:1.1};

/* ---------- post chain ---------- */
const qs=new THREE.Scene(),qc=new THREE.Camera(),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const nd={depthTest:false,depthWrite:false},px=()=>({value:new THREE.Vector2()});
const dn=sm(QV,DOWN,{t:{value:null},px:px(),first:{value:0}},nd),up=sm(QV,UP,{t:{value:null},px:px()},{...nd,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const cp=sm(QV,COMP,{t:{value:null},b:{value:null},fBloom:{value:1},fGrade:{value:1},uExp:{value:1},uT:tm,uAsp:{value:1},uLo:{value:new V3()},uHi:{value:new V3()}},nd);
let rt,mip=[];const pass=(m,t)=>{qm.material=m;rd.setRenderTarget(t);rd.render(qs,qc)};
const off={x:0,y:0};const freeAsp=()=>{const w=W-2*Math.abs(off.x),h=H-2*Math.abs(off.y);return w/h*(h/H)};
const view=()=>{cam.setViewOffset(W,H,off.x,off.y,W,H)};
function size(){W=innerWidth;H=innerHeight;rd.setPixelRatio(scale);rd.setSize(W,H,false);const w=Math.max(2,W*scale|0),h=Math.max(2,H*scale|0),o={type:THREE.HalfFloatType,depthBuffer:true,samples:4};rt?.dispose();mip.forEach(m=>m.dispose());rt=new THREE.WebGLRenderTarget(w,h,o);mip=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);mip.push(new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,depthBuffer:false}))}cam.aspect=W/H;lay()}
function lay(){const r=$('pane').getBoundingClientRect();if(W>=900){off.x=r.width/2;off.y=0}else{off.x=0;off.y=r.height/2-18}}

let cur='earth',val={},dirty=0;
function frame(){const s=S[cur],sc=s.draw(val[cur]);cam.updateProjectionMatrix();view();rd.setRenderTarget(rt);rd.setClearColor(0,1);rd.clear();rd.render(sc,cam);s.after?.(val[cur]);
 if(F.bloom){let src=rt;mip.forEach((m,i)=>{dn.uniforms.t.value=src.texture;dn.uniforms.px.value.set(1/src.width,1/src.height);dn.uniforms.first.value=i?0:1;pass(dn,m);src=m});rd.autoClear=false;for(let i=5;i>0;i--){up.uniforms.t.value=mip[i].texture;up.uniforms.px.value.set(1/mip[i].width,1/mip[i].height);pass(up,mip[i-1])}}
 const u=cp.uniforms;u.t.value=rt.texture;u.b.value=F.bloom?mip[0].texture:black;u.fBloom.value=F.bloom?.13:0;u.fGrade.value=F.grade;u.uExp.value=s.exp;u.uAsp.value=W/H;u.uLo.value.set(...s.lo);u.uHi.value.set(...s.hi);pass(cp,null)}
let last=0,acc=0,cnt=0;
function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const d=t-last;last=t;if(d<200&&!calm)tm.value+=d/1000;frame();
 if(d<400){acc+=d;if(++cnt===45){const a=acc/cnt;acc=cnt=0;if(a>30&&scale>.75&&!window.HOLD){scale=Math.max(.75,scale*.82);size()}}}}

/* ---------- interface ---------- */
const FX={inst:['Procedural instancing','آلاف الصخور والقطع من شكل واحد يتكرر بالكود'],pbr:['PBR textures','خامات حقيقية: تضاريس وغيوم وظلال'],refl:['Ocean reflection','لمعة الشمس على سطح البحر'],bloom:['Emissive bloom','وهج الأضوية والشمس'],vol:['Volumetric light','الضوء وهو يعبر الهوا أو الإكليل'],grade:['Color grading','ألوان وتباين مثل الأفلام']};
let before=false;const want={...F};
function apply(){for(const k in F)F[k]=before?0:want[k];f.pbr.value=F.pbr;f.refl.value=F.refl;f.lights.value=before?0:(F.bloom||F.pbr?1:0);f.vol.value=F.vol;f.cin.value=before?0:1;f.sh.value=F.pbr;
 $('ba').setAttribute('aria-pressed',before);$('ba').textContent=before?'رجّعها بعد':'شوفها قبل';document.querySelectorAll('.fx').forEach(b=>b.setAttribute('aria-pressed',!!F[b.dataset.k]))}
function lab(){const s=S[cur];$('sv').textContent=s.label(val[cur]);$('sv2').textContent=(+$('rng2').value).toLocaleString('en')+' كم'}
function go(k){cur=k;const s=S[k];look.x=look.y=0;zoom=1;$('ttl').textContent=s.t;$('sub').textContent=s.s;$('sn').textContent=s.sn;$('rng').value=val[k];$('rng').setAttribute('aria-label',s.sn);$('sl2').hidden=k!=='eclipse';
 document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));
 $('fx').innerHTML=s.fx.map(x=>`<button class="fx" data-k="${x}"><i></i><span><b dir="ltr">${FX[x][0]}</b><small>${FX[x][1]}</small></span></button>`).join('');
 $('facts').innerHTML=s.facts.map(x=>`<p>${x}</p>`).join('')+`<p class="n">${s.note}</p>`;apply();lab();lay()}
$('tabs').innerHTML=Object.keys(S).map(k=>`<button role="tab" data-k="${k}">${S[k].tab}</button>`).join('');
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.k)};
$('fx').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(before){before=false}else want[b.dataset.k]=want[b.dataset.k]?0:1;apply()};
$('ba').onclick=()=>{before=!before;apply()};
const open=(a,b,x,y)=>{const o=$(a).hidden;$(a).hidden=!o;$(b).hidden=true;$(x).setAttribute('aria-expanded',o);$(y).setAttribute('aria-expanded',false);lay()};
$('bfx').onclick=()=>open('fx','facts','bfx','bin');$('bin').onclick=()=>open('facts','fx','bin','bfx');
$('rng').oninput=e=>{val[cur]=+e.target.value;lab()};$('rng2').oninput=e=>{dist=+e.target.value;lab()};
const pt=new Map,c=$('gl');let pd=0;
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);pd=0};
c.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;if(pt.size===1){const k=1/Math.min(W,H);look.x+=(e.clientX-p[0])*k;look.y=cl(look.y+(e.clientY-p[1])*k,-2.6,2.6)}pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===2){const[a,b]=[...pt.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom=cl(zoom*pd/q,.2,2.5);pd=q}};
c.onpointerup=c.onpointercancel=e=>{pt.delete(e.pointerId);pd=0};c.addEventListener('wheel',e=>{e.preventDefault();zoom=cl(zoom*Math.exp(e.deltaY*.001),.2,2.5)},{passive:false});
addEventListener('resize',size);
Object.keys(S).forEach(k=>val[k]=S[k].v);
window.APP={go,val,set:(k,v)=>{val[k]=v;lab()},before:b=>{before=b;apply()},zoom:z=>zoom=z,dist:d=>{dist=d;$('rng2').value=d;lab()},look,frame};
loadTex().then(()=>{Object.values(S).forEach(s=>s.init());size();const h=location.hash.slice(1);go(S[h]?h:'earth');frame();$('load').remove();window.READY=1;requestAnimationFrame(loop)}).catch(e=>{console.error(e);$('lt').textContent='ما گدرت أحمّل المشهد. حدّث الصفحة وجرّب مرة ثانية.'});
}
