{
const $=i=>document.getElementById(i),V3=THREE.Vector3,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),D=Math.PI/180;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;var lite=Math.min(innerWidth,innerHeight)<700,TIME={value:0};
let rd;try{rd=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'})}catch(e){$('lt').textContent='هذا المتصفح ما يشغّل WebGL، جرّب كروم أو سفاري محدّث.';throw e}
rd.autoClear=false;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.toneMapping=THREE.NoToneMapping;
let scale=Math.min(devicePixelRatio,lite?1.6:1.5),W=1,H=1;
const F={inst:1,pbr:1,refl:1,bloom:1,vol:1,grade:1},want={...F};let before=false;
const E=PUMP(),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,4,520),FLOOR=-8.25;
const full=E.root,G=E.G,eng=new THREE.Group();eng.add(full);sc.add(eng);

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

/* ---- parts: label, workshop name, job, what happens without it, group ---- */
const P={
 cover:['غطاء الجسم','Front cover','يسد غرفة المروحة وغرف الماي من گدام.','الماي يطلع برا وما يصير ضغط ولا سحب.'],
 body:['جسم المضخة','Pump body','بيه غرفة السحب، ومجرى المروحة، وغرفة فصل الهوا. يبقى بيه ماي حتى يسحب لوحده.'],
 inlet:['دخول الماي','السحب، Inlet','منه يدخل الماي من الخزان أو البير.',''],
 outlet:['طلوع الماي','الدفع، Outlet','منه يطلع الماي بضغط للبيت.','','body'],
 filter:['المصفي','فلتر، Strainer','يمسك الرمل والأوساخ قبل المروحة.','الرمل ياكل المروحة والسيل بسرعة.'],
 check:['بلف عدم الرجوع','جك فالف، Check valve','يفتح للماي الداخل ويسد إذا وگف الماطور، حتى الماي والضغط ما يرجعون.','الماي يرجع للخزان، والضغط ينزل والماطور يبقى يعيد التشغيل.'],
 imp:['المروحة المسننة','بروانة، Peripheral impeller','ريشها الصغيرة تمسك الماي وتدفعه مرات هواي على طول المجرى، فيزيد ضغطه.','الماطور يدور بس الماي ما يتحرك.'],
 seal:['السيل الميكانيكي','مانع التسرب، Mechanical seal','يمنع الماي يوصل للماطور من يم الشفت.','الماي يدخل للماطور ويحرگه.'],
 rotor:['العضو الدوار والشفت','روتر، Rotor','يدور بقوة المغناطيس ويدوّر المروحة وياه.','ماكو شي يدوّر المروحة.'],
 bearingB:['البولبرن','بيرنك، Bearing','يخلي الشفت يدور بدون احتكاك.','','rotor'],
 stator:['ملفات النحاس','ستيتر، Stator','الكهرباء بيها تسوي مجال مغناطيسي يدوّر الروتر.','ماكو مغناطيس، فالماطور ما يدور.'],
 house:['غلاف الماطور','Motor housing','يحمي الملفات، وزعانفه تطلع الحرارة.','الملفات مكشوفة للماي والغبار.'],
 box:['علبة الكهرباء والمتسعة','كبستر، Capacitor','المتسعة تساعد الماطور يبدي الدوران.','الماطور يونّ وما يقلع.'],
 fan:['مروحة التبريد','Cooling fan','تدفع هوا على زعانف الماطور حتى يبرد. هاي هوا للتبريد، مو للضغط.','الماطور يحمى بسرعة.'],
 fanc:['غطاء مروحة التبريد','Fan cover','يحمي الإيد ويوجّه الهوا على الزعانف.','ريش المروحة تبقى مكشوفة وخطرة.'],
 switch:['مفتاح الضغط','أوتوماتيك، Pressure switch','يشغّل الماطور من ينزل الضغط، ويطفيه من يصعد.','لازم تشغّل الماطور وتطفيه بإيدك.'],
 gauge:['مقياس الضغط','گيج، Pressure gauge','يبين ضغط الماي بالبار.','ما تعرف شكد الضغط.'],
 tank:['بالون الضغط','هيدروفور، Pressure tank','يخزن ماي ويا هوا مضغوط. الهوا يدفع الماي من تفتح الحنفية والماطور طافي.','الماطور يشتغل ويطفي بسرعة ويا كل فتحة حنفية صغيرة.'],
 memb:['الغشاء المطاطي','لاستيك البالون، Diaphragm','يفصل الهوا عن الماي حتى الهوا ما يذوب بالماي.','الهوا يضيع ويا الماي والبالون يمتلي ماي.'],
 base:['القاعدة','Base','تثبّت الماطور وتقلل الاهتزاز.','','body']};
const X=E.XC,AF={cover:[G.cover,-3.6,3,-3],body:[G.body,X,-5.1,0],inlet:[G.inlet,X,9.9,-15],outlet:[G.body,X,23,5],filter:[G.filter,X,8.9,-10],check:[G.check,X,9.6,-7.3],imp:[G.imp,X,-1.5,1.6],seal:[G.seal,5.2,1.4,0],rotor:[G.rotor,12,2.7,0],stator:[G.stator,8,3.9,-2.6],house:[G.house,10,-1.5,5.9],box:[G.box,9,8,-2.5],fan:[G.fan,19.7,3,-1],fanc:[G.fanc,20,3.5,-4.6],switch:[G.switch,-2.4,14.4,10.6],gauge:[G.gauge,X-.6,19.2,6],tank:[G.tank,X,13.9,17.6],memb:[G.memb,X,4.6,15.9],
 ret:[G.body,X,2.7,5],sepr:[G.body,X,11.4,5.6],suct:[G.body,X,10.6,-3.4],chan:[G.body,X,-4.06,-1],stp:[G.body,X,4.5,-.4],airr:[G.tank,X,10.5,19.2],wat:[G.tank,X,8.4,11.8]};
Object.assign(P,{ret:['فتحة الرجوع','Recirculation port','وقت السحب الأول يرجع منها الماي للمروحة حتى يسحب هوا أكثر.','','body'],sepr:['غرفة فصل الهوا','Separation chamber','الهوا يصعد ويطلع، والماي الثگيل ينزل ويرجع.','','body'],suct:['غرفة السحب','Suction chamber','أعلى من المروحة، فيبقى بيها ماي حتى لو وگف الماطور.','','body'],chan:['المجرى الجانبي','Side channel','الماي يلف بيه حوالي المروحة والضغط يزيد شوية شوية.','','body'],stp:['الحاجز','Stripper','يفصل جهة الضغط العالي عن السحب حتى الماي ما يلف من جديد.','','body'],airr:['هوا مضغوط','Air cushion','مثل السبرنگ: ينكبس من يدخل الماي، ويدفعه من تفتح الحنفية.','','tank'],wat:['ماي مخزون','Stored water','هذا اللي تستعمله والماطور طافي.','','tank']});
/* ---- removing parts ---- */
const STEP=['cover','tankF','memb','tank','switch','gauge','inlet','filter','check','imp','seal','fanc','fan','box','house','stator','rotor'],LINK={tank:['tankF','memb']},rem={},ra={};
const ease=x=>x*x*(3-2*x),anyRem=()=>Object.values(rem).some(Boolean),hid=k=>{const q=P[k][4]||k;return !!rem[q]||(k==='airr'||k==='wat')&&rem.memb};
const need=['cover','imp','rotor','stator','box'],broken=()=>need.find(k=>rem[k]);
function toggle(k,on){rem[k]=on;(LINK[k]||[]).forEach(q=>rem[q]=on)}
$('card').onclick=q=>{const b=q.target.closest('button');if(!b)return;if(b.dataset.all!=null)Object.keys(rem).forEach(k=>rem[k]=0);else toggle(b.dataset.k,!rem[b.dataset.k]);sel&&pick(sel);if(!sel&&!anyRem()){$('card').hidden=true;lay()}else if(!sel)pick(null);modes();lay()};
/* ---- shots ---- */
const val={pump:1,flow:.12,tank:.12,explode:0},mode={flow:0,tank:0};let run=!calm,rot=0,tkv=0,trav=0;
const S={
 pump:{t:'حرامي بوستر',tab:'الماطور',s:'ماطور تحضير ذاتي وياه بالون ضغط',sn:'فتح الجسم',yaw:-1.02,pit:.2,c:[4,7,1],hw:22,hh:16.5,parts:['outlet','gauge','switch','tank','filter','house','inlet','check','imp','body','memb'],
  label:v=>v<.02?'مسدود':v>.98?'مفتوح':Math.round(v*100)+'%',
  facts:['<b>ليش اسمه حرامي؟</b> يسحب الماي لوحده من خزان أو بير أوطى منه، بدون ما تمليه كل مرة. الشركات تسميه «تحضير ذاتي».','<b>ليش بوستر؟</b> لأن وياه بالون ومفتاح ضغط، فيشتغل من تفتح الحنفية ويطفي من تسدها.','<b>لازم بيه ماي أول مرة:</b> صب ماي بجسم المضخة قبل أول تشغيل. إذا دار ناشف يتلف السيل والمروحة.','<b>لا تربطه على أنبوب الإسالة مباشرة:</b> يقلل الضغط على الجيران، وممكن يسحب وسخ من الأنابيب المكسورة. خليه يسحب من خزان أرضي.'],
  note:'الشكل عام للنوع الصغير (حوالي نص حصان)، مو موديل شركة معينة، والقطع مأخوذة من دليل مضخات هذا النوع. رتبت الدخول والطلوع والبالون بصف واحد حتى تشوفهم سوه، وببعض الموديلات مكانهم يختلف. مقياس الضغط أضفته للتوضيح. المقاسات تقريبية، والدوران أبطأ حوالي 60 مرة من الواقع.'},
 flow:{t:'مسار الماي',tab:'مسار الماي',s:'امشي ويا النقطة البرتقالية بالسلايدر',sn:'مكان الماي',yaw:-1.5,pit:.05,c:[0,6.6,-2.6],hw:13,hh:14,parts:['inlet','filter','check','suct','imp','chan','outlet','sepr','stp','ret'],
  label:v=>stepOf(v)[0],
  facts:['<b>شلون يدخل؟</b> المروحة تفرّغ غرفة السحب، فضغط الجو يدفع الماي من الخزان لجوه. فلهذا أقصى سحب حوالي 8 أمتار، مهما كان الماطور قوي.','<b>شلون يزيد الضغط؟</b> ريش المروحة تضرب الماي وترجعه للمجرى مرات هواي بنفس اللفة، وكل ضربة تزيد الضغط.','<b>شلون يطرد الهوا؟</b> دوس «أول تشغيل»: الهوا يختلط بالماي، يصعد بغرفة الفصل ويطلع، والماي يرجع من الفتحة ويسحب هوا جديد لحد ما يوصل الماي.'],
  note:'الماي باين كمقطع ملون: الأزرق الغامق ضغط واطي، والفاتح ضغط عالي. النقاط والألوان للتوضيح، والفراغ بين المروحة والجسم مكبّر حتى تشوفه. بالحقيقة ضيّق جداً.'},
 tank:{t:'بالون الضغط',tab:'البالون',s:'افتح الحنفية وشوف الهوا يدفع الماي',sn:'فتحة الحنفية',yaw:-1.42,pit:.08,c:[0,9.4,11.6],hw:12.5,hh:11.5,parts:['airr','memb','tank','wat','switch','gauge'],
  label:v=>{const q=tapQ(v);return q<.05?'مسدودة':q.toFixed(q<10?1:0)+' لتر بالدقيقة'},
  facts:['<b>فائدته الأولى: يريّح الماطور.</b> من تفتح الحنفية شوية، الهوا يدفع الماي المخزون والماطور يبقى طافي. بدونه يشتغل ويطفي كل لحظة ويحترگ.','<b>فائدته الثانية: ينعّم الضغط.</b> الهوا ينكبس مثل السبرنگ ويمتص ضربة الماي من تسد الحنفية.','<b>شلون تعرف الهوا خلصان؟</b> الماطور يشتغل ويطفي بسرعة وانت تستعمل الماي. الحل: افصل الكهرباء، فرّغ الماي، واملي هوا من بلف البالون للرقم المكتوب عليه.','<b>افحصه كل 3 أشهر.</b> والقاعدة العامة: ضغط الهوا أقل من ضغط التشغيل بحوالي 0.2 بار.'],
  note:'الأرقام مثال: يشتغل على 1.5 بار ويطفي على 2.7، والبالون حوالي لتر واحد وهواه 1.3 بار. الحساب بقانون بويل، والأرقام تختلف من موديل لموديل، فاعتمد المكتوب على بالونك. حركة الغشاء تقريبية.'},
 explode:{t:'إزالة الأجزاء',tab:'التفكيك',s:'دوس أي قطعة حتى تشيلها وحدها',sn:'التفكيك',yaw:-.70,pit:.20,c:[14,18.5,6],hw:35,hh:31,h0:[22,16.5,[4,7,1]],parts:['cover','tank','switch','inlet','imp','seal','rotor','stator','house','box','fan','fanc'],
  label:v=>{const n=Math.min(STEP.length,Math.ceil(v*STEP.length-.03));return n<=0?'مركّب':n+' من '+STEP.length+' · '+(P[STEP[n-1]]||['نص البالون الأمامي'])[0]},
  facts:['<b>قبل أي تفكيك:</b> افصل الكهرباء من النقطة نفسها، وافتح الحنفية حتى يفرغ الضغط والماي.','<b>انتبه للمتسعة:</b> ممكن تبقى مشحونة حتى بعد فصل الكهرباء. لا تلمس أطرافها.','<b>أكثر قطع تتبدل:</b> السيل الميكانيكي، المتسعة، ومفتاح الضغط.'],
  note:'التسلسل للشرح، مو دليل تصليح. بأغلب الموديلات الجسم ينفك من جهة الماطور مو من گدام.'}};
const FLW=[[.0,'1 الدخول','الماي يدخل من الأنبوب. ضغط الجو يدفعه لأن المروحة سوّت فراغ جوه.'],[.13,'2 المصفي','يمر من المصفي، فيبقى الرمل والوسخ برا.'],[.20,'3 بلف عدم الرجوع','الماي يدفع البلف ويفتحه. إذا وگف الماطور السبرنگ يسده.'],[.255,'4 غرفة السحب','ينزل على المروحة. الغرفة أعلى منها، فتبقى دايماً مليانة ماي.'],[.35,'5 المروحة والمجرى','الريش تمسك الماي وتلف بيه. الضغط يزيد على طول المجرى.'],[.70,'6 غرفة الفصل','يطلع من المجرى بضغط عالي. إذا بيه هوا يصعد لفوگ.'],[.83,'7 الطلوع','يطلع للبيت، وجزء منه يروح للبالون لحد ما يمتلي.']];
const stepOf=v=>{let r=FLW[0];for(const s of FLW)if(v>=s[0])r=s;return[r[1],r[2]]};
/* ---- pressure model: Boyle's law in the tank, straight-line pump curve ---- */
const PON=1.5,POFF=2.7,PRE=1.3,tapQ=v=>v<.01?0:28*v*v+.4*v,qp=p=>35*Math.max(0,1-p/3.6),AIRV=()=>rem.tank?.012:mode.tank?.035:1;
let Vw=.25,on=false,starts=[];const wv=p=>1-(PRE+1)/(Math.max(p,PRE)+1),press=()=>{const f=cl(Vw,0,.72);return Vw<=0?Math.max(0,PRE+Vw*40):(PRE+1)/(1-f)-1};
function sim(dt){const Q=tapQ(val.tank);const n=Math.max(1,Math.ceil(dt/.01));for(let i=0;i<n;i++){const p=press();if(p<=PON&&!on){on=true}else if(p>=POFF&&on)on=false;const ok=on&&!broken();Vw=cl(Vw+((ok?qp(p):0)-(p>.02?Q:0))/60/AIRV()*dt/n,-.04,.7)}}
const rate=()=>{const Q=tapQ(val.tank)/60,d=(wv(POFF)-wv(PON))*AIRV(),qa=qp(2.1)/60;if(Q<.0005)return 0;if(qp(POFF)/60<=Q)return -1;return 60/(d/Q+d/Math.max(.02,qa-Q))};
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
let cur='pump',names=true,sel=null,look={x:0,y:0},zoom=1,free={x:0,y:0,w:1,h:1},slots=[],labs=[],e=0;
function lay(){const s=S[cur],r=$('pane').getBoundingClientRect(),wide=W>=900,hb=document.querySelector('header'),top=$('sub').getBoundingClientRect().bottom+8,R=wide?W-r.width:W,Bt=wide?H-12:r.top-8;const side=s.side||wide||R>Bt*1.15;let x0=8,x1=R-8,y0=top,y1=Bt;const n=s.parts.length;slots=[];
 if(names){if(side){const q=Math.ceil(n/2),cw=wide?150:104,gp=Math.min(wide?62:46,(y1-y0-24)/(q-1)),o=(y1-y0-gp*(q-1))/2;for(let k=0;k<2;k++)for(let i=0;i<q;i++)slots.push({s:k,x:k?x1:x0,y:y0+o+i*gp,al:k?1:0});x0+=cw*.72;x1-=cw*.72}
  else{const c=3,q=Math.ceil(n/2/c),rh=30;for(let k=0;k<2;k++)for(let i=0;i<c;i++)for(let j=0;j<q;j++)slots.push({s:k,x:R*(i+.5)/c+(j-.5)*14,y:k?y1-14-(q-1-j)*rh:y0+12+j*rh,al:.5});y0+=q*rh+4;y1-=q*rh+4}}
 slots.side=side;free={x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:Math.max(60,y1-y0)};assign=0}
let assign=0;
function camera(){const s=S[cur],k=cur==='explode'?ease(val.explode):1,m=(a,b)=>a+(b-a)*k,h0=s.h0||[s.hw,s.hh,s.c],f=30*D,ta=Math.tan(f/2),hw=m(h0[0],s.hw),hh=m(h0[1],s.hh),c=new V3(m(h0[2][0],s.c[0]),m(h0[2][1],s.c[1]),m(h0[2][2],s.c[2]));const d=Math.max(hh/(ta*free.h/H),hw/(ta*free.w/H))*zoom+6;
 const y=s.yaw-look.x*2.6,p=cl(s.pit+look.y*1.8,-.32,1.45);cam.fov=30;cam.position.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)).multiplyScalar(d).add(c);cam.position.y=Math.max(cam.position.y,FLOOR+1);cam.lookAt(c);cam.near=Math.max(1,d-110);cam.far=d+260;cam.setViewOffset(W,H,W/2-free.x,H/2-free.y,W,H);cam.updateMatrixWorld()}
const tv=new V3;
const anchor=k=>{const q=AF[k];tv.set(q[1],q[2],q[3]);return q[0].localToWorld(tv)};
function labels(t){const on=names&&slots.length;$('lb').hidden=!on;$('ln').style.display=on?'':'none';if(!on)return;
 for(const l of labs){const gone=hid(l.k);l.b.style.display=l.g.style.display=gone?'none':'';const p=anchor(l.k).project(cam);l.ax=(p.x+1)/2*W;l.ay=(1-p.y)/2*H}
 if(!assign||(t-assign>900&&!pt.size)){const sd=slots.side,A=sd?'ax':'ay',B=sd?'ay':'ax',half=slots.length/2,o=[...labs].sort((a,b)=>a[A]-b[A]+((a.sl?.s===1)-(b.sl?.s===1))*18);[o.slice(0,Math.ceil(o.length/2)),o.slice(Math.ceil(o.length/2))].forEach((g,k)=>{g.sort((a,b)=>a[B]-b[B]);const sl=slots.filter(q=>q.s===k);if(!sd){for(let i=0;i<g.length;i+=2)if(g[i+1]&&(k?g[i].ay>g[i+1].ay:g[i].ay>g[i+1].ay)&&0)[g[i],g[i+1]]=[g[i+1],g[i]]}g.forEach((l,i)=>l.sl=sl[i])});const f=!assign;assign=t||1;if(f)labs.forEach(l=>{l.x=l.sl.x;l.y=l.sl.y})}
 for(const l of labs){l.x+=(l.sl.x-l.x)*.2;l.y+=(l.sl.y-l.y)*.2;const w=l.w||(l.w=l.b.offsetWidth),h=l.h||(l.h=l.b.offsetHeight),x=cl(l.x-w*l.sl.al,4,W-w-4),y=l.y-h/2;l.b.style.transform=`translate(${x|0}px,${y|0}px)`;const sx=slots.side?(l.sl.s?x:x+w):x+w/2,sy=slots.side?l.y:(l.sl.s?y:y+h);l.l.setAttribute('x1',sx);l.l.setAttribute('y1',sy);l.l.setAttribute('x2',l.ax);l.l.setAttribute('y2',l.ay);l.c.setAttribute('cx',l.ax);l.c.setAttribute('cy',l.ay)}}
function mk(){$('lb').innerHTML='';$('ln').innerHTML='';labs=S[cur].parts.map(k=>{const b=document.createElement('button');b.textContent=P[k][0];b.onclick=()=>pick(k);$('lb').append(b);const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML='<line/><circle r="2.6"/>';$('ln').append(g);return{k,b,g,l:g.firstChild,c:g.lastChild}});assign=0}

/* ---- selection ---- */
const hl=new Map;function hot(m){if(!hl.has(m)){const c=m.clone();c.emissive=new THREE.Color(0xff6a14);c.emissiveIntensity=.55;hl.set(m,c)}return hl.get(m)}
eng.traverse(o=>{if(o.isMesh&&o.userData.part)o.userData.m=o.material});
function skin(){eng.traverse(o=>{const m=o.userData.m;if(!m)return;const base=F.pbr?m:m.userData.plain;o.material=o.userData.part===sel?hot(base):base;if(o.userData.inst)o.visible=!!F.inst})}
function pick(k){sel=sel===k?null:k;const c=$('card');c.hidden=!sel;if(sel){const p=P[k],q=p[4]||k;c.innerHTML=`<b>${p[0]}</b> <span>(<bdi>${p[1]}</bdi>)</span> ${p[2]}`+(p[3]?`<p><b>بدونها:</b> ${p[3]}</p>`:'')+(G[q]&&q!=='body'?`<button data-k="${q}">${rem[q]?'رجّع القطعة':'شيل القطعة'}</button>`:'');if(!p[1])c.querySelector('span').remove()}else if(anyRem()){c.hidden=false;c.innerHTML='<button data-all>رجّع كل القطع</button>'}labs.forEach(l=>{l.b.classList.toggle('s',l.k===sel);l.g.classList.toggle('s',l.k===sel)});skin();lay()}

let info={hot:0};
function frame(t=0,dt=0){const ex=cur==='explode'?val.explode*STEP.length:0;STEP.forEach((k,i)=>{const e=ease(cl(ex-i,0,1)),r=ra[k]=(ra[k]||0)+((rem[k]?1:0)-(ra[k]||0))*(dt?Math.min(1,dt*7):1),o=cur==='explode'?0:(k==='cover'||k==='tankF')?(cur==='pump'?ease(val.pump):1):0;const g=G[k],u=g.userData.ex;g.position.copy(u).multiplyScalar(e+r*1.3+(o&&cur==='pump'?o*1.15:0));g.visible=r<.97&&!(o>.97)});
 const br=broken(),fl=cur==='flow',pr=fl&&mode.flow===1,live=run&&!br;let P0=2.1,q,mn=1,tk=0,isOn=live;if(cur==='tank'){if(run||!dt)sim(dt);P0=press();isOn=on&&!br;mn=tapQ(val.tank)/28;tk=(isOn?qp(P0):0)-tapQ(val.tank)}else if(cur==='explode'&&ex>0)isOn=false;q=cur==='tank'&&mode.tank?3.9:-4.55+5.6*cl(wv(P0),0,.45)/.4;if(cur==='tank'&&!mode.tank)q=-4.55+5.6*cl(Vw,0,.45)/.4;
 if(isOn)rot+=dt*2*Math.PI*(2850/60/60);trav+=dt*(cur==='tank'?(isOn?3.4:mn>.005?1.2+2*mn:0):isOn?2.6:0);tkv+=dt*cl(tk/8,-3,3);
 full.userData.set({rot,travel:trav,tv:tkv,main:cur==='tank'?mn:1,tank:cur==='tank'?tk/6:.25,prime:pr,q,p:br&&cur!=='tank'?0:P0,on:isOn,open:isOn?1:0,mark:fl&&!pr?val.flow:-1});
 const wet=ex<.02&&!rem.cover||fl||cur==='tank';const show=(cur!=='explode'||ex<.02)&&!rem.imp;eng.traverse(o=>{if(o.userData.water)o.visible=cur!=='explode'&&!before&&(cur!=='pump'||val.pump>.35)});E.dots.visible=!before&&cur!=='explode'&&!br&&(cur!=='pump'||val.pump>.35);E.air.visible=!before&&cur!=='explode'&&!(cur==='tank'&&mode.tank)&&(cur!=='pump'||val.pump>.35);
 camera();eng.updateMatrixWorld(true);cP.value.copy(cam.position);fire.intensity=0;vl.uniforms.uHotL.value=0;const e=ex/STEP.length;spot.position.set(-60-10*e,64+44*e,26+20*e);spot.target.position.set(4,6+10*e,3);spot.updateMatrixWorld();spot.target.updateMatrixWorld();{const k=spot.position.distanceToSquared(spot.target.position)/9764;lu.lK.value=k;spot.intensity=(F.pbr?13000:16000)*k}lu.lD.value.copy(spot.target.position).sub(spot.position).normalize();lu.sM.value=spot.shadow.map?.texture||black;lu.fSh.value=F.pbr&&spot.shadow.map?1:0;
 rd.setClearColor(0x000000,1);if(F.refl)mirror();lu.sM.value=spot.shadow.map?.texture||black;rd.shadowMap.autoUpdate=!F.refl;rd.setRenderTarget(rt);rd.clear();rd.render(sc,cam);rd.shadowMap.autoUpdate=true;
 if(F.bloom){let src=rt;mip.forEach((m,i)=>{dn.uniforms.t.value=src.texture;dn.uniforms.px.value.set(1/src.width,1/src.height);dn.uniforms.first.value=i?0:1;pass(dn,m);src=m});for(let i=5;i>0;i--){up.uniforms.t.value=mip[i].texture;up.uniforms.px.value.set(1/mip[i].width,1/mip[i].height);pass(up,mip[i-1])}}
 if(F.vol){vl.uniforms.dT.value=rt.depthTexture;vl.uniforms.iV.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);pass(vl,vt)}
 const u=cp.uniforms;u.t.value=rt.texture;u.b.value=F.bloom?mip[0].texture:black;u.v.value=F.vol?vt.texture:black;u.fBloom.value=F.bloom?.13:0;u.fVol.value=F.vol;u.fGrade.value=F.grade;u.uAsp.value=W/H;pass(cp,null);labels(t);if(cur==='tank')note()}
let last=0,acc=0,cnt=0,nt='';
/* mode buttons and the live line under them */
function note(){let h='';if(cur==='flow'){const s=stepOf(val.flow);h=mode.flow?'الماي بالجسم يختلط بالهوا ويطرده لفوگ، ويرجع من الفتحة. تتكرر لحد ما يوصل الماي من الخزان.':s[1]}
 else if(cur==='tank'){const r=rate(),p=Math.round(press()*10)/10;h=`<b>${Math.max(0,p).toFixed(1)} بار</b> · الماطور ${broken()?'ما يشتغل':on?'شغّال':'طافي'} · `+(tapQ(val.tank)<.05?'ماكو استعمال':r<0?'يبقى شغّال بدون توقف':r>=1?`عدد التشغيل: ${r>200?'أكثر من 200':Math.round(r)} بالدقيقة`:'أقل من مرة بالدقيقة')}
 const b=broken();if(b&&cur!=='tank')h='الماطور ما يشتغل: شلت '+P[b][0]+'.';if(h!==nt){nt=h;const e=$('cy').querySelector('p');if(e)e.innerHTML=h}}
function modes(){const m={flow:['شغل عادي','أول تشغيل: يطرد الهوا'],tank:['البالون سليم','البالون بدون هوا']}[cur];$('cy').innerHTML=(m?m.map((x,i)=>`<button data-i="${i}" aria-pressed="${mode[cur]===i}">${x}</button>`).join(''):'')+(m||broken()?'<p></p>':'');nt='';$('rng').disabled=cur==='flow'&&mode.flow===1;$('ctl').style.opacity=$('rng').disabled?.45:1;note()}
$('cy').onclick=q=>{const b=q.target.closest('button');if(b){mode[cur]=+b.dataset.i;modes()}};
function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const d=t-last;last=t;const dt=d<200?d/1000:0;TIME.value+=dt;frame(t,dt);
 if(d<400){acc+=d;if(++cnt===45){const q=acc/cnt;acc=cnt=0;if(q>30&&scale>.7&&!window.HOLD){scale=Math.max(.7,scale*.82);size()}}}}

/* ---- interface ---- */
const FX={inst:['Procedural instancing','البراغي والريش والزعانف ولفات النحاس من شكل واحد يتكرر'],pbr:['PBR textures','خامات حديد ونحاس وصبغ حقيقية وظلال'],refl:['Planar reflection','أرضية مصقولة تعكس الماطور'],bloom:['Emissive bloom','وهج الماي واللمبة'],vol:['Volumetric light','ضوء الكشاف يبين بغبار الورشة'],grade:['Color grading','ألوان وتباين مثل الأفلام']};
$('fx').innerHTML=Object.keys(FX).map(x=>`<button class="fx" data-k="${x}"><i></i><span><b dir="ltr">${FX[x][0]}</b><small>${FX[x][1]}</small></span></button>`).join('');
function apply(){for(const k in F)F[k]=before?(k==='inst'?1:0):want[k];fp.value=F.pbr;fr.value=F.refl;spot.castShadow=!!F.pbr;amb.intensity=F.pbr?.5:1.3;rim.intensity=F.pbr?0:.4;skin();
 $('ba').setAttribute('aria-pressed',before);$('ba').textContent=before?'بعد':'قبل';document.querySelectorAll('.fx').forEach(b=>b.setAttribute('aria-pressed',!!F[b.dataset.k]))}
const icon=()=>{$('play').innerHTML=run?'<svg viewBox="0 0 18 18"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>':'<svg viewBox="0 0 18 18"><path d="M4 1l12 8-12 8z"/></svg>'};
function go(k){cur=k;const s=S[k];look.x=look.y=0;zoom=1;if(sel)pick(sel);$('ttl').textContent=s.t;$('sub').textContent=s.s;$('sn').textContent=s.sn;$('rng').value=val[k];$('rng').setAttribute('aria-label',s.sn);document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));$('facts').innerHTML=s.facts.map(x=>`<p>${x}</p>`).join('')+`<p class="n">${s.note}</p>`;$('sv').textContent=s.label(val[k]);mk();modes();lay()}
const shown=o=>{while(o){if(!o.visible)return false;o=o.parent}return true};
$('tabs').innerHTML=Object.keys(S).map(k=>`<button role="tab" data-k="${k}">${S[k].tab}</button>`).join('');$('tabs').onclick=q=>{const b=q.target.closest('button');if(b){before=false;Object.keys(want).forEach(k=>want[k]=1);apply();go(b.dataset.k)}};
$('fx').onclick=q=>{const b=q.target.closest('button');if(!b)return;if(before)before=false;else want[b.dataset.k]=want[b.dataset.k]?0:1;apply()};
$('ba').onclick=()=>{before=!before;apply()};$('nm').onclick=()=>{names=!names;$('nm').setAttribute('aria-pressed',names);lay()};
$('play').onclick=()=>{run=!run;icon()};
const open=(a,b,x,y)=>{const o=$(a).hidden;$(a).hidden=!o;$(b).hidden=true;$(x).setAttribute('aria-expanded',o);$(y).setAttribute('aria-expanded',false);lay()};
$('bfx').onclick=()=>open('fx','facts','bfx','bin');$('bin').onclick=()=>open('facts','fx','bin','bfx');
$('rng').oninput=q=>{val[cur]=+q.target.value;$('sv').textContent=S[cur].label(val[cur]);note()};
const pt=new Map,c=$('gl');let pd=0,mv=0;const ray=new THREE.Raycaster;
c.onpointerdown=q=>{c.setPointerCapture(q.pointerId);pt.set(q.pointerId,[q.clientX,q.clientY]);pd=0;mv=pt.size>1?99:0};
c.onpointermove=q=>{const p=pt.get(q.pointerId);if(!p)return;mv+=Math.abs(q.clientX-p[0])+Math.abs(q.clientY-p[1]);if(pt.size===1){const k=1/Math.min(W,H);look.x+=(q.clientX-p[0])*k;look.y=cl(look.y+(q.clientY-p[1])*k,-1,1)}pt.set(q.pointerId,[q.clientX,q.clientY]);if(pt.size===2){const[a,b]=[...pt.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom=cl(zoom*pd/r,.16,2);pd=r}};
c.onpointerup=q=>{if(pt.has(q.pointerId)&&mv<8){ray.setFromCamera(new THREE.Vector2(q.clientX/W*2-1,1-q.clientY/H*2),cam);const h=ray.intersectObject(full,true).find(i=>i.object.userData.part&&P[i.object.userData.part]&&shown(i.object));const g=h?.object.userData.part;if(g)pick(g);else if(sel)pick(sel)}pt.delete(q.pointerId);pd=0};c.onpointercancel=q=>{pt.delete(q.pointerId);pd=0};
c.addEventListener('wheel',q=>{q.preventDefault();zoom=cl(zoom*Math.exp(q.deltaY*.001),.16,2)},{passive:false});addEventListener('resize',size);
window.APP={go,val,frame,look,pick,mode:(k,i)=>{mode[k]=i;modes()},rem:toggle,sim:(s)=>{for(let i=0;i<s*50;i++)sim(.02)},st:()=>({p:press(),on,r:rate()}),adv:(n)=>{for(let i=0;i<n;i++){TIME.value+=.03;frame(0,.03)}},stop:()=>{run=false;icon()},zoom:z=>zoom=z,before:b=>{before=b;apply()}};
if(innerWidth>=900){$('facts').hidden=false;$('bin').setAttribute('aria-expanded',true)}size();icon();apply();go(S[location.hash.slice(1)]?location.hash.slice(1):'pump');frame();document.fonts?.ready.then(()=>{labs.forEach(l=>l.w=l.h=0);lay()});$('load').remove();window.READY=1;requestAnimationFrame(loop);
}
