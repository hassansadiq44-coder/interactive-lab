{
const $=i=>document.getElementById(i),V3=THREE.Vector3,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),D=Math.PI/180;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;var lite=Math.min(innerWidth,innerHeight)<700,TIME={value:0};
let rd;try{rd=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'})}catch(e){$('lt').textContent='هذا المتصفح ما يشغّل WebGL، جرّب كروم أو سفاري محدّث.';throw e}
rd.autoClear=false;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.toneMapping=THREE.NoToneMapping;
let scale=Math.min(devicePixelRatio,lite?1.6:1.5),W=1,H=1;
const F={inst:1,pbr:1,refl:1,bloom:1,vol:1,grade:1},want={...F};let before=false;
const E=ENG(),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,4,520),FLOOR=-17.05;
const full=E.full(),one=E.single(),eng=new THREE.Group();eng.add(full,one);sc.add(eng);

/* studio reflections for the metal */
{const es=new THREE.Scene(),box=(w,h,x,y,z,c,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
 es.add(new THREE.Mesh(new THREE.SphereGeometry(60,16,12),new THREE.MeshBasicMaterial({color:0x1a1e25,side:1})));box(26,7,-6,34,8,0xfff1dc,4.2);box(6,34,34,8,20,0xcfe2ff,3);box(5,30,-36,6,14,0xffe2c0,3);box(40,5,0,14,-38,0x9cc4ff,3);box(26,3,6,4,40,0xffffff,1.2);box(60,60,0,-34,0,0x4a443e,.6);
 const p=new THREE.PMREMGenerator(rd);sc.environment=p.fromScene(es,.02).texture;p.dispose()}
const spot=new THREE.SpotLight(0xfff0dc,30000,0,.50,.5,2);spot.position.set(-34,78,52);spot.target.position.set(0,8,0);spot.castShadow=true;spot.shadow.mapSize.setScalar(lite?1024:2048);spot.shadow.camera.near=30;spot.shadow.camera.far=300;spot.shadow.bias=-.0006;spot.shadow.normalBias=.12;
const rim=new THREE.DirectionalLight(0xa9c4f5,1.5);rim.position.set(30,22,-50);const amb=new THREE.HemisphereLight(0xbfd2ff,0x40352a,0);const fire=new THREE.PointLight(0xff7a2a,0,60,1.8);sc.add(spot,spot.target,rim,amb,fire);
const lu={lP:{value:spot.position},lD:{value:new V3()},lC:{value:Math.cos(.50)},fSh:{value:1},lK:{value:1},sM:{value:null},sX:{value:spot.shadow.matrix}};
const refl=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType}),tM=new THREE.Matrix4(),fp={value:1},fr={value:1},cP={value:new V3()};
const floor=new THREE.Mesh(new THREE.CircleGeometry(200,48).rotateX(-Math.PI/2),new THREE.ShaderMaterial({vertexShader:FLV,fragmentShader:FLF,uniforms:{...lu,tM:{value:tM},rT:{value:refl.texture},fRefl:fr,fPbr:fp,cP}}));floor.position.y=FLOOR;sc.add(floor);
const mc=new THREE.PerspectiveCamera();
function mirror(){const p=cam.position;mc.position.set(p.x,2*FLOOR-p.y,p.z);const d=new V3(0,0,-1).applyQuaternion(cam.quaternion);mc.up.set(0,-1,0);mc.up.set(0,1,0).applyQuaternion(cam.quaternion);mc.up.y*=-1;mc.lookAt(mc.position.x+d.x,mc.position.y-d.y,mc.position.z+d.z);mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.updateMatrixWorld();
 tM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);floor.visible=false;rd.setRenderTarget(refl);rd.clear();rd.render(sc,mc);floor.visible=true}

/* ---- parts: label, workshop name, job ---- */
const P={
 cover:['غطاء الصمامات','Valve cover','يسد راس المحرك من فوگ ويمنع الزيت يطلع.'],
 camI:['كامات السحب','كام شفت، Intake camshaft','عمود بيه بروزات تكبس صمامات السحب وتفتحها. يدور نص سرعة الكرنك.'],
 camE:['كامات العادم','كام شفت، Exhaust camshaft','نفس شغل كامات السحب، بس يفتح صمامات العادم.'],
 valveI:['صمام السحب','بلف، Intake valve','ينزل حتى يدخل الهوا والوقود، وبعدها يسد بإحكام.'],
 valveE:['صمام العادم','بلف، Exhaust valve','يفتح حتى يطلع الغاز المحروق. يتحمل حرارة عالية جداً.'],
 spring:['نابض الصمام','سبرنگ، Valve spring','يرجّع الصمام لمكانه ويسده من تروح الكامة.'],
 tappet:['دافعة الصمام','تكيه، Tappet','كاسة بين الكامة والصمام، تنقل دفعة الكامة.'],
 guide:['دليل الصمام','Valve guide','يخلي الصمام يصعد وينزل بخط مستقيم.'],
 plug:['شمعة الإشعال','بلك، Spark plug','تطلق شرارة تشعل الخليط المضغوط.'],
 head:['رأس المحرك','سلندر هيد، Cylinder head','يسد السلندرات من فوگ، وبيه الصمامات والبلكات ومجاري الهوا.'],
 gasket:['حشية الرأس','گاسكيت، Head gasket','تمنع تسرب الضغط والماي والزيت بين الراس والبلوك.'],
 block:['جسم المحرك','بلوك، Engine block','الهيكل الأساسي اللي تتركب عليه كل القطع.'],
 liner:['الأسطوانة','سلندر، Cylinder','المكان اللي يصعد وينزل بيه المكبس. قطرها هنا 86 ملم.'],
 piston:['المكبس','بستم، Piston','ينضغط من الانفجار وينزل، وهاي هي القوة اللي تحرك السيارة.'],
 rings:['حلقات المكبس','رنگات، Piston rings','اثنين يمنعن تسرب الضغط، والثالثة تمسح الزيت عن جدار السلندر.'],
 pin:['مسمار المكبس','Piston pin','يربط المكبس بذراع التوصيل ويخليه يتحرك.'],
 rod:['ذراع التوصيل','كونكتن رود، Connecting rod','ينقل دفعة المكبس للكرنك، ويحوّل الصعود والنزول لدوران.'],
 crank:['العمود المرفقي','كرنك شفت، Crankshaft','يجمع قوة المكابس الأربعة ويطلعها دوران.'],
 weight:['أثقال الموازنة','Counterweights','توازن وزن المكبس والذراع حتى يقل الاهتزاز.'],
 bearing:['كراسي الكرنك','Main bearings','يدور عليها الكرنك فوگ طبقة زيت رقيقة.'],
 fly:['الحذّافة','فلاي ويل، Flywheel','قرص ثقيل يخزن حركة ويخلي الدوران ناعم بين الانفجارات. السلف يمسك أسنانه.'],
 chain:['سلسلة التوقيت','جين، Timing chain','تربط الكرنك بالكامات حتى الصمامات تفتح بوقتها بالضبط.'],
 sprC:['مسنن الكامات','Cam sprocket','بيه 40 سن، ضعف مسنن الكرنك، فلهذا يدور نص سرعته.'],
 sprK:['مسنن الكرنك','Crank sprocket','بيه 20 سن، ويسحب السلسلة.'],
 pulley:['بكرة الكرنك','پولي، Crank pulley','يركب عليها القايش اللي يدوّر الداينمو والكومبريسر.'],
 pan:['حوض الزيت','كارتير، Oil pan','خزان الزيت بأسفل المحرك.'],
 oil:['زيت المحرك','دهن، Engine oil','يقلل الاحتكاك ويبرّد وينظف القطع.'],
 mani:['مجمع العادم','Exhaust manifold','يجمع الغاز المحروق من الأربع سلندرات لأنبوب واحد.'],
 water:['ممرات ماء التبريد','Water jacket','الماي يدور حول السلندر ويسحب الحرارة للراديتر.'],
 portI:['مجرى السحب','Intake port','يمر منه الهوا والوقود للسلندر.'],
 portE:['مجرى العادم','Exhaust port','يطلع منه الغاز المحروق.'],
 stand:['حامل العرض','','مو من المحرك، بس حتى يوگف بالمشهد.']};
const a=full.userData.a,G=full.userData.G,b=one.userData.a,X=i=>(i-1.5)*9.6;
const AF={cover:[G.cover,8,38.6,-3],camI:[a.cI,14.4,0,1],camE:[a.cE,-4,1,0],plug:[a.pl[1],0,28,.8],head:[G.head,19.2,25.5,0],valveI:[a.vs[4].userData.mv,0,.4,1.2],spring:[a.vs[1],0,7,1],tappet:[a.vs[12],0,9.4,1.4],gasket:[G.gasket,20,21.9,0],block:[G.block,20,12,0],liner:[G.block,X(1)-2.5,12.6,-3.4],piston:[a.ps2[2],0,1,4.2],rings:[a.ps2[0],0,1.9,4.3],rod:[a.rs[3],.9,7.5,.6],crank:[G.crank,0,0,2.7],weight:[a.ck,X(3)+2.4,-5,2],fly:[G.fly,24.6,8,9],pulley:[G.crank,-25,0,6],pan:[G.pan,12,-9.6,.2],oil:[G.pan,-13,-8,0],chain:[G.time,-22.8,17,-4.1],sprC:[a.s1,-22.8,0,3.6],sprK:[G.time,-22.8,0,2],mani:[G.mani,-13,24,-11]};
const AS={cover:[one,0,38.7,3],camI:[b.cI,-1.2,0,0],camE:[b.cE,-1.2,0,0],tappet:[b.vE,.4,9.3,-1.3],spring:[b.vI,.6,7,.9],valveI:[b.vI.userData.mv,1.2,.3,.6],valveE:[b.vE.userData.mv,1.2,.3,-.6],plug:[b.pl,0,27.6,0],head:[one,0,27.4,6],portI:[one,-1,25.7,7.4],portE:[one,-1,25.7,-7.4],water:[one,-.5,16,-6],liner:[one,-3.6,12,2.4],piston:[b.p,0,.4,-3.6],rings:[b.p,0,1.9,4.2],rod:[b.r,.8,7,0],crank:[b.ck,1.4,4.3,0],weight:[b.ck,-1.4,-5,0],oil:[one,0,-9.2,4],pan:[one,0,-10.6,-6]};

const mod=E.mod,STR=phi=>phi<180?['قدرة','#c2500f']:phi<360?['عادم','#5d534b']:phi<540?['سحب','#1f64a8']:['ضغط','#6a45b0'];
let th=0,rpm=900,run=!calm;const val={engine:.06,strokes:.62,explode:1,timing:.1};
const S={
 engine:{t:'محرك 4 سلندر',tab:'المحرك',s:'مقطوع من النص حتى تشوف القطع تشتغل من جوه',sn:'سرعة المحرك',yaw:-.5,pit:.24,c:[0,11,-1],hw:25,hh:28,parts:['camI','cover','plug','head','valveI','chain','piston','rod','crank','block','fly','pan'],
  label:v=>{const r=Math.round((600+v*5900)/50)*50;return r.toLocaleString('en')+' دورة بالدقيقة'},
  facts:['<b>شلون يشتغل؟</b> كل سلندر يمر بأربع أشواط: سحب، ضغط، قدرة، عادم. يحتاج دورتين كاملة من الكرنك حتى يخلصهن.','<b>ليش أربع سلندرات؟</b> بكل لحظة أكو سلندر واحد بشوط القدرة، فالدفع يستمر بدون انقطاع.','<b>ترتيب الإشعال 1-3-4-2:</b> سلندر 1 هو اللي يم السلسلة. باوع للمربعات الملونة حتى تشوف كل سلندر بيا شوط.','<b>كل دورة بيها انفجارين.</b> على 3,000 دورة بالدقيقة يصير 100 انفجار بالثانية.'],
  note:'القطر والشوط حقيقيات: 86 × 86 ملم، يعني حوالي 1,998 سم³، وباقي المقاسات تقريبية. الحركة أبطأ 40 مرة من الواقع حتى تشوفها. المحرك عام مو موديل شركة معينة، ومرسوم كله بالكود. الأحمر هو مكان القطع، والألوان والنار للتوضيح. ما رسمنا طرمبة الزيت والماي والداينمو ومجمع السحب.'},
 strokes:{t:'الأشواط الأربعة',tab:'الأشواط',s:'حرّك السلايدر وامشي ويا السلندر خطوة خطوة',sn:'زاوية الكرنك',yaw:1.36,pit:.07,c:[-2,14,0],hw:12,hh:26,side:1,parts:['camI','spring','valveI','portI','rings','liner','rod','oil','camE','plug','valveE','portE','water','piston','crank','weight'],
  label:v=>{const s=v*720,n=Math.min(3,s/180|0);return ['1 سحب','2 ضغط','3 قدرة','4 عادم'][n]+' · '+Math.round(s)+'°'},
  facts:['<b>1 السحب:</b> صمام السحب يفتح والمكبس ينزل، فيدخل الهوا والوقود.','<b>2 الضغط:</b> الصمامين مسدودين والمكبس يصعد ويضغط الخليط.','<b>3 القدرة:</b> البلك يشعل الخليط والغاز يدفع المكبس. هذا الشوط الوحيد اللي ينطي قوة.','<b>4 العادم:</b> صمام العادم يفتح والمكبس يصعد ويطرد الغاز المحروق.','<b>دقق بالصمامات:</b> تفتح قبل بداية الشوط وتسد بعد نهايته شوية، والشرارة تطلع قبل ما يوصل المكبس للأعلى. هيچ المحركات الحقيقية.'],
  note:'المنظر من ورا المحرك. توقيت الصمامات والشرارة قيم نموذجية تختلف من محرك لمحرك. لون الغاز والنقاط المتحركة للتوضيح، الهوا الحقيقي ما ينشاف.'},
 explode:{t:'المحرك مفكك',tab:'التفكيك',s:'دوس على أي قطعة تعرف شغلها',sn:'التفكيك',yaw:-.62,pit:.26,c:[0,30,2],hw:35,hh:50,parts:['cover','camI','valveI','plug','head','chain','gasket','block','piston','crank','fly','pan'],
  label:v=>v<.01?'مركّب':v>.99?'مفكك كامل':Math.round(v*100)+'%',
  facts:['<b>من فوگ لتحت:</b> غطاء الصمامات، الكامات، الصمامات، الراس، الحشية، البلوك، وبالأخير حوض الزيت.','<b>القطع الثابتة:</b> البلوك والراس والحوض. <b>والمتحركة:</b> المكابس والأذرع والكرنك والكامات والصمامات.','<b>حشية الراس</b> قطعة رقيقة وبسيطة، بس إذا تلفت لازم ينفتح الراس كله حتى تتبدل.'],
  note:'اتجاهات التفكيك للعرض، مو خطوات تصليح. البلوك والراس والحوض والغطاء مرسوم نصهم بس حتى ينشاف الداخل.'},
 timing:{t:'توقيت الصمامات',tab:'التوقيت',s:'تابع النقطة الحمرا على كل مسنن',sn:'زاوية الكرنك',yaw:-1.40,pit:.10,c:[-20,15.5,1],hw:16,hh:26,side:1,parts:['camI','sprC','chain','sprK','camE','cover','head','pulley'],
  label:v=>'كرنك '+Math.round(v*720)+'° · كامات '+Math.round(v*360)+'°',
  facts:['<b>نسبة 2 إلى 1:</b> الكرنك يدور مرتين والكامات تدور مرة وحدة، لأن مسنن الكامات بيه ضعف الأسنان.','<b>ليش؟</b> الدورة الكاملة تحتاج لفتين كرنك، وكل صمام لازم يفتح مرة وحدة بيها.','<b>إذا انگطعت السلسلة</b> أو فلتت، ممكن المكبس يضرب الصمامات بأغلب المحركات الحديثة ويصير ضرر چبير.'],
  note:'غطاء السلسلة والشداد والدلائل مو مرسومة حتى تبين السلسلة. بعض السيارات تستخدم قايش بدل السلسلة.'}};

/* ---- post ---- */
const qs=new THREE.Scene(),qc=new THREE.Camera(),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const nd={depthTest:false,depthWrite:false},px=()=>({value:new THREE.Vector2()}),sm=(f,u,o)=>new THREE.ShaderMaterial({vertexShader:QV,fragmentShader:f,uniforms:u,...nd,...o});
const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
const dn=sm(DOWN,{t:{value:null},px:px(),first:{value:0}}),up=sm(UP,{t:{value:null},px:px()},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const vl=sm(VOL,{...lu,dT:{value:null},iV:{value:new THREE.Matrix4()},cP,uT:TIME,uHotL:{value:0},hP:{value:new V3()}},{defines:{VN:lite?14:26}});
const cp=sm(COMP,{t:{value:null},b:{value:null},v:{value:null},fBloom:{value:1},fVol:{value:1},fGrade:{value:1},uExp:{value:1.32},uT:TIME,uAsp:{value:1},uLo:{value:new V3(.86,.98,1.14)},uHi:{value:new V3(1.05,1,.93)}});
let rt,vt,mip=[];const pass=(m,t)=>{qm.material=m;rd.setRenderTarget(t);rd.render(qs,qc)};
function size(){W=innerWidth;H=innerHeight;rd.setPixelRatio(scale);rd.setSize(W,H,false);const w=Math.max(2,W*scale|0),h=Math.max(2,H*scale|0),hf=THREE.HalfFloatType;rt?.dispose();vt?.dispose();mip.forEach(m=>m.dispose());
 rt=new THREE.WebGLRenderTarget(w,h,{type:hf,samples:4,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});vt=new THREE.WebGLRenderTarget(w>>1,h>>1,{type:hf,depthBuffer:false});refl.setSize(w*.5|0,h*.5|0);mip=[];let x=w,y=h;for(let i=0;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);mip.push(new THREE.WebGLRenderTarget(x,y,{type:hf,depthBuffer:false}))}cam.aspect=W/H;lay()}

/* ---- framing and labels ---- */
let cur='engine',names=true,sel=null,look={x:0,y:0},zoom=1,free={x:0,y:0,w:1,h:1},slots=[],labs=[],e=0;
function lay(){const s=S[cur],r=$('pane').getBoundingClientRect(),wide=W>=900,hb=document.querySelector('header'),top=$('sub').getBoundingClientRect().bottom+8,R=wide?W-r.width:W,Bt=wide?H-12:r.top-8;const side=s.side||wide||R>Bt*1.15;let x0=8,x1=R-8,y0=top,y1=Bt;const n=s.parts.length;slots=[];
 if(names){if(side){const q=Math.ceil(n/2),cw=wide?150:104,gp=Math.min(wide?62:46,(y1-y0-24)/(q-1)),o=(y1-y0-gp*(q-1))/2;for(let k=0;k<2;k++)for(let i=0;i<q;i++)slots.push({s:k,x:k?x1:x0,y:y0+o+i*gp,al:k?1:0});x0+=cw*.72;x1-=cw*.72}
  else{const c=3,q=Math.ceil(n/2/c),rh=30;for(let k=0;k<2;k++)for(let i=0;i<c;i++)for(let j=0;j<q;j++)slots.push({s:k,x:R*(i+.5)/c+(j-.5)*14,y:k?y1-14-(q-1-j)*rh:y0+12+j*rh,al:.5});y0+=q*rh+4;y1-=q*rh+4}}
 slots.side=side;free={x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:Math.max(60,y1-y0)};assign=0}
let assign=0;
function camera(){const s=S[cur],k=cur==='explode'?e:1,f=30*D,ta=Math.tan(f/2),hw=cur==='explode'?25+(s.hw-25)*k:s.hw,hh=cur==='explode'?28+(s.hh-28)*k:s.hh;const d=Math.max(hh/(ta*free.h/H),hw/(ta*free.w/H))*zoom+(s.side?6:12);
 const y=s.yaw-look.x*2.6,p=cl(s.pit+look.y*1.8,-.32,1.45),c=new V3(...s.c);if(cur==='explode'){c.y=11+(s.c[1]-11)*e}cam.fov=30;cam.position.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)).multiplyScalar(d).add(c);cam.position.y=Math.max(cam.position.y,FLOOR+2);cam.lookAt(c);cam.near=Math.max(1,d-110);cam.far=d+260;cam.setViewOffset(W,H,W/2-free.x,H/2-free.y,W,H);cam.updateMatrixWorld()}
const tv=new V3;
const anchor=k=>{const q=(cur==='strokes'?AS:AF)[k];tv.set(q[1],q[2],q[3]);return q[0].localToWorld(tv)};
function labels(t){const on=names&&slots.length;$('lb').hidden=!on;$('ln').style.display=on?'':'none';if(!on)return;
 for(const l of labs){const p=anchor(l.k).project(cam);l.ax=(p.x+1)/2*W;l.ay=(1-p.y)/2*H}
 if(!assign||(t-assign>900&&!pt.size)){const sd=slots.side,A=sd?'ax':'ay',B=sd?'ay':'ax',half=slots.length/2,o=[...labs].sort((a,b)=>a[A]-b[A]+((a.sl?.s===1)-(b.sl?.s===1))*18);[o.slice(0,Math.ceil(o.length/2)),o.slice(Math.ceil(o.length/2))].forEach((g,k)=>{g.sort((a,b)=>a[B]-b[B]);const sl=slots.filter(q=>q.s===k);if(!sd){for(let i=0;i<g.length;i+=2)if(g[i+1]&&(k?g[i].ay>g[i+1].ay:g[i].ay>g[i+1].ay)&&0)[g[i],g[i+1]]=[g[i+1],g[i]]}g.forEach((l,i)=>l.sl=sl[i])});const f=!assign;assign=t||1;if(f)labs.forEach(l=>{l.x=l.sl.x;l.y=l.sl.y})}
 for(const l of labs){l.x+=(l.sl.x-l.x)*.2;l.y+=(l.sl.y-l.y)*.2;const w=l.w||(l.w=l.b.offsetWidth),h=l.h||(l.h=l.b.offsetHeight),x=cl(l.x-w*l.sl.al,4,W-w-4),y=l.y-h/2;l.b.style.transform=`translate(${x|0}px,${y|0}px)`;const sx=slots.side?(l.sl.s?x:x+w):x+w/2,sy=slots.side?l.y:(l.sl.s?y:y+h);l.l.setAttribute('x1',sx);l.l.setAttribute('y1',sy);l.l.setAttribute('x2',l.ax);l.l.setAttribute('y2',l.ay);l.c.setAttribute('cx',l.ax);l.c.setAttribute('cy',l.ay)}}
function mk(){$('lb').innerHTML='';$('ln').innerHTML='';labs=S[cur].parts.map(k=>{const b=document.createElement('button');b.textContent=P[k][0];b.onclick=()=>pick(k);$('lb').append(b);const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML='<line/><circle r="2.6"/>';$('ln').append(g);return{k,b,g,l:g.firstChild,c:g.lastChild}});assign=0}

/* ---- selection ---- */
const hl=new Map;function hot(m){if(!hl.has(m)){const c=m.clone();c.emissive=new THREE.Color(0xff6a14);c.emissiveIntensity=.55;hl.set(m,c)}return hl.get(m)}
eng.traverse(o=>{if(o.isMesh&&o.userData.part)o.userData.m=o.material});
function skin(){eng.traverse(o=>{const m=o.userData.m;if(!m)return;const base=F.pbr?m:m.userData.plain;o.material=o.userData.part===sel?hot(base):base;if(o.userData.inst)o.visible=!!F.inst})}
function pick(k){sel=sel===k?null:k;const c=$('card');c.hidden=!sel;if(sel){const p=P[k];c.innerHTML=`<b>${p[0]}</b> <span>(<bdi>${p[1]}</bdi>)</span> ${p[2]}`;if(!p[1])c.querySelector('span').remove()}labs.forEach(l=>{l.b.classList.toggle('s',l.k===sel);l.g.classList.toggle('s',l.k===sel)});skin();lay()}

let info={hot:0};
function frame(t=0){const st=cur==='strokes';full.visible=!st;one.visible=st;const o={flame:F.vol||F.bloom};e=cur==='explode'?val.explode:0;eng.position.y=cur==='explode'?18*e:0;spot.position.set(-34-14*e,78+62*e,52+48*e);spot.target.position.y=8+20*e;spot.updateMatrixWorld();spot.target.updateMatrixWorld();{const k=spot.position.distanceToSquared(spot.target.position)/9764;lu.lK.value=k;spot.intensity=(F.pbr?11000:16000)*k}info=st?one.userData.set(th,o):full.userData.set(th,e,o);if(before)eng.traverse(q=>{if(q.userData.fx)q.visible=false});else eng.traverse(q=>{if(q.isPoints)q.visible=true});
 camera();eng.updateMatrixWorld(true);cP.value.copy(cam.position);eng.traverse(q=>{if(q.userData.gas)q.worldToLocal(q.material.uniforms.uCam.value.copy(cam.position))});
 const h=before?0:info.hot;fire.intensity=h*130;if(info.hp){fire.position.copy(info.hp);vl.uniforms.hP.value.copy(info.hp)}vl.uniforms.uHotL.value=h;lu.lD.value.copy(spot.target.position).sub(spot.position).normalize();lu.sM.value=spot.shadow.map?.texture||black;lu.fSh.value=F.pbr&&spot.shadow.map?1:0;
 rd.setClearColor(0x000000,1);if(F.refl)mirror();lu.sM.value=spot.shadow.map?.texture||black;rd.shadowMap.autoUpdate=!F.refl;rd.setRenderTarget(rt);rd.clear();rd.render(sc,cam);rd.shadowMap.autoUpdate=true;
 if(F.bloom){let src=rt;mip.forEach((m,i)=>{dn.uniforms.t.value=src.texture;dn.uniforms.px.value.set(1/src.width,1/src.height);dn.uniforms.first.value=i?0:1;pass(dn,m);src=m});for(let i=5;i>0;i--){up.uniforms.t.value=mip[i].texture;up.uniforms.px.value.set(1/mip[i].width,1/mip[i].height);pass(up,mip[i-1])}}
 if(F.vol){vl.uniforms.dT.value=rt.depthTexture;vl.uniforms.iV.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);pass(vl,vt)}
 const u=cp.uniforms;u.t.value=rt.texture;u.b.value=F.bloom?mip[0].texture:black;u.v.value=F.vol?vt.texture:black;u.fBloom.value=F.bloom?.13:0;u.fVol.value=F.vol;u.fGrade.value=F.grade;u.uAsp.value=W/H;pass(cp,null);labels(t);chips()}
let last=0,acc=0,cnt=0,ck='';
function chips(){const q=[0,1,2,3].map(i=>STR(mod(th/D-E.OFF[i],720))),k=q.map(x=>x[0]).join();if(k!==ck){ck=k;$('cy').innerHTML=q.map((x,i)=>`<div style="background:${x[1]}"><b>${x[0]}</b>سلندر ${i+1}</div>`).join('')}}
const angleTab=()=>cur==='strokes'||cur==='timing';
function sync(){if(angleTab()){val[cur]=mod(th/D-360,720)/720;$('rng').value=val[cur]}$('sv').textContent=S[cur].label(val[cur])}
function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const d=t-last;last=t;if(d<200){TIME.value+=d/1000;if(run){const r=cur==='engine'?600+val.engine*5900:cur==='explode'?700:0;th=mod(th+(r?r/60/40*2*Math.PI:(cur==='strokes'?42:60)*D)*d/1000,4*Math.PI);if(angleTab())sync()}}frame(t);
 if(d<400){acc+=d;if(++cnt===45){const q=acc/cnt;acc=cnt=0;if(q>30&&scale>.7&&!window.HOLD){scale=Math.max(.7,scale*.82);size()}}}}

/* ---- interface ---- */
const FX={inst:['Procedural instancing','البراغي وحلقات السلسلة وأسنان الحذّافة من شكل واحد يتكرر'],pbr:['PBR textures','خامات معدن حقيقية وظلال'],refl:['Planar reflection','أرضية مصقولة تعكس المحرك'],bloom:['Emissive bloom','وهج النار والشرارة'],vol:['Volumetric light','ضوء الكشاف يبين بغبار الورشة'],grade:['Color grading','ألوان وتباين مثل الأفلام']};
$('fx').innerHTML=Object.keys(FX).map(x=>`<button class="fx" data-k="${x}"><i></i><span><b dir="ltr">${FX[x][0]}</b><small>${FX[x][1]}</small></span></button>`).join('');
function apply(){for(const k in F)F[k]=before?(k==='inst'?1:0):want[k];fp.value=F.pbr;fr.value=F.refl;spot.castShadow=!!F.pbr;amb.intensity=F.pbr?.5:1.3;rim.intensity=F.pbr?0:.4;eng.traverse(o=>{if(o.userData.gas)o.scale.x&&(o.material.visible=!before)});skin();
 $('ba').setAttribute('aria-pressed',before);$('ba').textContent=before?'بعد':'قبل';document.querySelectorAll('.fx').forEach(b=>b.setAttribute('aria-pressed',!!F[b.dataset.k]))}
const icon=()=>{$('play').innerHTML=run?'<svg viewBox="0 0 18 18"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>':'<svg viewBox="0 0 18 18"><path d="M4 1l12 8-12 8z"/></svg>'};
function go(k){cur=k;const s=S[k];look.x=look.y=0;zoom=1;if(sel)pick(sel);$('ttl').textContent=s.t;$('sub').textContent=s.s;$('sn').textContent=s.sn;$('rng').value=val[k];$('rng').setAttribute('aria-label',s.sn);if(angleTab())th=mod(val[k]*720+360,720)*D;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));$('facts').innerHTML=s.facts.map(x=>`<p>${x}</p>`).join('')+`<p class="n">${s.note}</p>`;$('sv').textContent=s.label(val[k]);mk();chips();lay()}
$('tabs').innerHTML=Object.keys(S).map(k=>`<button role="tab" data-k="${k}">${S[k].tab}</button>`).join('');$('tabs').onclick=q=>{const b=q.target.closest('button');if(b){before=false;Object.keys(want).forEach(k=>want[k]=1);apply();go(b.dataset.k)}};
$('fx').onclick=q=>{const b=q.target.closest('button');if(!b)return;if(before)before=false;else want[b.dataset.k]=want[b.dataset.k]?0:1;apply()};
$('ba').onclick=()=>{before=!before;apply()};$('nm').onclick=()=>{names=!names;$('nm').setAttribute('aria-pressed',names);lay()};
$('play').onclick=()=>{run=!run;icon()};
const open=(a,b,x,y)=>{const o=$(a).hidden;$(a).hidden=!o;$(b).hidden=true;$(x).setAttribute('aria-expanded',o);$(y).setAttribute('aria-expanded',false);lay()};
$('bfx').onclick=()=>open('fx','facts','bfx','bin');$('bin').onclick=()=>open('facts','fx','bin','bfx');
$('rng').oninput=q=>{val[cur]=+q.target.value;if(angleTab()){run=false;icon();th=mod(val[cur]*720+360,720)*D}$('sv').textContent=S[cur].label(val[cur])};
const pt=new Map,c=$('gl');let pd=0,mv=0;const ray=new THREE.Raycaster;
c.onpointerdown=q=>{c.setPointerCapture(q.pointerId);pt.set(q.pointerId,[q.clientX,q.clientY]);pd=0;mv=pt.size>1?99:0};
c.onpointermove=q=>{const p=pt.get(q.pointerId);if(!p)return;mv+=Math.abs(q.clientX-p[0])+Math.abs(q.clientY-p[1]);if(pt.size===1){const k=1/Math.min(W,H);look.x+=(q.clientX-p[0])*k;look.y=cl(look.y+(q.clientY-p[1])*k,-1,1)}pt.set(q.pointerId,[q.clientX,q.clientY]);if(pt.size===2){const[a,b]=[...pt.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom=cl(zoom*pd/r,.16,2);pd=r}};
c.onpointerup=q=>{if(pt.has(q.pointerId)&&mv<8){ray.setFromCamera(new THREE.Vector2(q.clientX/W*2-1,1-q.clientY/H*2),cam);const h=ray.intersectObject(cur==='strokes'?one:full,true).find(i=>i.object.userData.part&&P[i.object.userData.part]&&i.object.visible);const g=h?.object.userData.part;if(g)pick(g);else if(sel)pick(sel)}pt.delete(q.pointerId);pd=0};c.onpointercancel=q=>{pt.delete(q.pointerId);pd=0};
c.addEventListener('wheel',q=>{q.preventDefault();zoom=cl(zoom*Math.exp(q.deltaY*.001),.16,2)},{passive:false});addEventListener('resize',size);
window.APP={go,val,frame,look,pick,setTh:d=>{th=d*D;sync()},stop:()=>{run=false;icon()},zoom:z=>zoom=z,before:b=>{before=b;apply()},info:()=>rd.info.render,E};
if(innerWidth>=900){$('facts').hidden=false;$('bin').setAttribute('aria-expanded',true)}size();icon();apply();go(S[location.hash.slice(1)]?location.hash.slice(1):'engine');frame();document.fonts?.ready.then(()=>{labs.forEach(l=>l.w=l.h=0);lay()});$('load').remove();window.READY=1;requestAnimationFrame(loop);
}
