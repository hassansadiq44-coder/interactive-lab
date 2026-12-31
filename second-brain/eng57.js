'use strict';
// ==== Second Brain Pro 5.7: the engineering toolbox as an interactive guide (specialty → topic → tool, work paths,
//      "when to use it", related tools) plus the on-screen ruler and protractor. Loaded before app55.js, which reads window.ENG57. ====
(function(){
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const el=id=>document.getElementById(id);

const specs=[
 {id:'mech',i:'⚙️',n:'ميكانيك',d:'مضخات، أنابيب، خزانات، عزم، مواد',topics:[
  {n:'المضخات',q:'تختار مضخة، تغيّر سرعتها، أو تتأكد من التكهف',t:['pumpPower','affinity','npsh']},
  {n:'الأنابيب والجريان',q:'قطر الأنبوب، السرعة، وفاقد الضغط',t:['pipeSize','pipeVel','reynolds','dp']},
  {n:'الخزانات والضغط',q:'حجم الخزان وضغط عمود الماء',t:['tank','hydro']},
  {n:'نقل الحركة',q:'عزم وقدرة وسرعة، تروس وبكرات',t:['torque','gear']},
  {n:'المواد والإجهاد',q:'وزن المقاطع، التمدد، والتحمل',t:['weight','stress','expansion']},
  {n:'الورشة',q:'سرعة دوران المخرطة والدريل',t:['cutting']}]},
 {id:'hvac',i:'❄️',n:'تبريد وتكييف',d:'حمل التبريد، الهواء، الماء المبرد',topics:[
  {n:'اختيار المكيف',q:'كم طن تحتاج الغرفة وشكد كفاءة الجهاز',t:['coolLoad','convTR','cop']},
  {n:'الهواء والدكتات',q:'كمية الهواء وسرعته وخواصه',t:['cfmTR','airflow','psychro']},
  {n:'الماء المبرد',q:'تدفق الماء للتشيلر وأنابيبه',t:['chw','pipeSize','pumpPower']}]},
 {id:'elec',i:'⚡',n:'كهرباء وطاقة',d:'محركات، كيبلات، مولدة، شمسي',topics:[
  {n:'الأساسيات',q:'جهد وتيار ومقاومة وقدرة',t:['ohm','acPower']},
  {n:'المحركات والكيبلات',q:'تيار المحرك، مقطع الكيبل، معامل القدرة',t:['motorI','vdrop','pfc']},
  {n:'البيت والمولدة',q:'كم أمبير تحتاج وشكد يكلف التشغيل',t:['genAmp','energyCost']},
  {n:'الشمسي والبطاريات',q:'إنتاج الألواح ومدة البطارية',t:['solar','battery']}]},
 {id:'civil',i:'🏗️',n:'مدني وبناء',d:'خرسانة، حديد، طابوق، صبغ، ميول',topics:[
  {n:'الخرسانة والحديد',q:'كميات الصبة ووزن التسليح',t:['concrete','rebar']},
  {n:'الجدران والتشطيب',q:'عدد الطابوق وكمية الصبغ',t:['bricks','paint']},
  {n:'الميول والمنحدرات',q:'نسبة الميل وزاويته',t:['slope','angleConv']}]},
 {id:'geo',i:'📐',n:'هندسة ورياضيات',d:'مساحات، حجوم، زوايا، تحويلات',topics:[
  {n:'المساحات',q:'مساحة ومحيط الأشكال المستوية',t:['rect','tri','heron','circle','sector','trap','ellipse','polygon']},
  {n:'الحجوم',q:'حجم ومساحة سطح المجسمات',t:['cuboid','cyl','cone','sphere','pyramid','frustum']},
  {n:'الزوايا والمثلثات',q:'حل المثلث القائم وتحويل الزوايا',t:['rightTri','angleConv']},
  {n:'تحويل الوحدات',q:'تبريد، تدفق، ضغط، قدرة، طاقة',t:['convTR','convFlow','convPress','convPower','convEnergy']},
  {n:'الحاسبة',q:'حاسبة علمية ويا سجل',t:['sci']}]}
];

// when to reach for each tool
const when={
 convTR:'من تقرا قدرة مكيف بوحدة وتريدها بغيرها: طن، BTU/h، أو kW.',
 convFlow:'من مواصفات مضخة أو مروحة بوحدة غير اللي تشتغل بيها (GPM، CFM، L/s).',
 convPress:'من مقياس الضغط بـ psi والمواصفة بـ bar أو متر ماء.',
 convPower:'للتحويل بين kW والحصان hp على لوحة المحرك.',
 convEnergy:'لمقارنة فاتورة كهرباء (kWh) ويا طاقة وقود أو حرارة.',
 coolLoad:'أول خطوة قبل شراء مكيف: تقدير سريع لحمل الغرفة حسب المساحة والاستعمال.',
 cop:'للمقارنة بين جهازين: منو يبرّد أكثر بنفس الكهرباء.',
 airflow:'من تريد تعرف كمية الهواء اللي يمررها دكت، أو سرعة الهواء بيه.',
 cfmTR:'لتقدير هواء التغذية المطلوب لقدرة تبريد معينة.',
 chw:'لحساب تدفق الماء المبرد بين التشيلر ووحدات مناولة الهواء.',
 psychro:'من تريد نقطة الندى أو المحتوى الحراري للهواء (تكاثف، تجفيف، راحة).',
 pipeVel:'للتأكد إن سرعة الماء بالأنبوب مقبولة (غالباً 1 إلى 3 م/ث).',
 pipeSize:'أول خطوة بتصميم خط: تختار قطر يناسب التدفق والسرعة المسموحة.',
 reynolds:'لمعرفة نوع الجريان: طبقي لو مضطرب، قبل حساب الاحتكاك.',
 dp:'لحساب الضغط اللي تخسره بطول الأنبوب، ومنه رفع المضخة المطلوب.',
 pumpPower:'بعد ما تعرف التدفق والرفع: تحسب قدرة المضخة وتختار المحرك.',
 affinity:'من تغيّر سرعة المضخة (انفرتر VFD) وتريد تعرف التدفق والرفع والقدرة الجديدة.',
 npsh:'للتأكد إن المضخة ما راح تتكهف (كافيتيشن) عند السحب.',
 hydro:'لحساب الضغط بأسفل خزان أو عمود ماء.',
 tank:'لمعرفة حجم خزان أو كمية السائل الموجودة حسب المستوى.',
 torque:'لربط قدرة المحرك وسرعته بالعزم على العمود.',
 gear:'من تريد سرعة وعزم العمود المُدار بعد ترس أو بكرة.',
 expansion:'لحساب تمدد أنبوب أو قضيب ويا تغيّر الحرارة (فواصل التمدد).',
 weight:'لتقدير وزن وكلفة صفيحة أو قضيب أو أنبوب قبل الشراء أو الرفع.',
 stress:'للتأكد إن القضيب أو الشداد يتحمل القوة بدون تشوه دائم.',
 cutting:'لضبط دورات المخرطة أو الدريل حسب قطر القطعة ومادتها.',
 ohm:'أساس كل حساب كهربائي: جهد وتيار ومقاومة وقدرة.',
 acPower:'لحساب kW و kVA لحمل أحادي أو ثلاثي الطور.',
 motorI:'لمعرفة تيار المحرك قبل اختيار القاطع والكيبل.',
 vdrop:'للتأكد إن مقطع الكيبل يكفي للمسافة وما ينزل الجهد أكثر من المسموح.',
 genAmp:'لمعرفة كم أمبير تشترك بالمولدة حسب أجهزتك.',
 energyCost:'لمعرفة شكد يصرف جهاز بالشهر وشكد يكلف.',
 battery:'لمعرفة كم ساعة تشغّل البطارية أو الـ UPS حملك.',
 solar:'لتقدير إنتاج الألواح الشمسية اليومي والشهري.',
 pfc:'من تدفع غرامة معامل قدرة أو تريد تخفف تيار الخط بمكثفات.',
 concrete:'قبل الصبة: حجم الخرسانة وكميات الإسمنت والرمل والحصى.',
 rebar:'لحساب وزن حديد التسليح حسب القطر والطول.',
 bricks:'لمعرفة عدد الطابوق أو البلوك لجدار.',
 paint:'لمعرفة كم لتر صبغ تحتاج.',
 slope:'لتصميم منحدر أو ميل أنبوب مجاري: نسبة وزاوية.',
 angleConv:'للتحويل بين الدرجات والراديان ونسبة الميل.',
 rightTri:'من تعرف ضلعين أو ضلع وزاوية وتريد الباقي (سلّم، سقف مائل، قطر).',
 sci:'لأي حساب حر: دوال مثلثية، لوغاريتم، أسس، ويا سجل للعمليات.'
};
// explicit neighbours; anything not listed falls back to the tools of the same topic
const rel={
 pumpPower:['dp','npsh','affinity','motorI','pipeSize'],dp:['pipeSize','reynolds','pumpPower','pipeVel'],npsh:['pumpPower','dp','hydro'],affinity:['pumpPower','motorI'],
 pipeSize:['pipeVel','dp','convFlow'],pipeVel:['pipeSize','reynolds','dp'],reynolds:['dp','pipeVel'],tank:['hydro','cyl','cuboid'],hydro:['tank','convPress','npsh'],
 coolLoad:['convTR','cop','cfmTR','energyCost','genAmp'],convTR:['coolLoad','cop','cfmTR'],cop:['coolLoad','energyCost','convTR'],cfmTR:['airflow','coolLoad'],airflow:['cfmTR','psychro','convFlow'],chw:['pipeSize','pumpPower','convTR'],psychro:['airflow','coolLoad'],
 motorI:['vdrop','pfc','acPower','torque'],vdrop:['motorI','acPower','ohm'],pfc:['acPower','motorI'],acPower:['ohm','motorI','pfc'],ohm:['acPower','vdrop'],genAmp:['energyCost','acPower','coolLoad'],energyCost:['genAmp','solar','cop'],solar:['battery','energyCost'],battery:['solar','energyCost'],
 torque:['gear','motorI','convPower'],gear:['torque','cutting'],weight:['stress','rebar'],stress:['weight','expansion'],expansion:['stress','pipeSize'],
 concrete:['rebar','cuboid','bricks'],rebar:['concrete','weight'],bricks:['paint','rect','concrete'],paint:['rect','bricks'],slope:['rightTri','angleConv'],rightTri:['slope','angleConv','tri'],angleConv:['rightTri','slope'],
 rect:['tri','trap','paint'],circle:['sector','cyl','ellipse'],cyl:['tank','circle','cone'],sphere:['cyl','cone'],cuboid:['concrete','tank']
};
// step-by-step work paths
const flows=[
 {id:'pump',i:'💧',n:'اختيار مضخة ماء',d:'من التدفق المطلوب إلى الكيبل',steps:[['pipeSize','اختر قطر الأنبوب المناسب للتدفق.'],['dp','احسب فاقد الضغط بطول الخط. حوّله لمتر ماء وأضفه للرفع.'],['pumpPower','احسب قدرة المضخة والمحرك من التدفق والرفع الكلي.'],['npsh','تأكد إن NPSH المتاح أعلى من المطلوب للمضخة.'],['motorI','احسب تيار المحرك لاختيار القاطع.'],['vdrop','اختر مقطع الكيبل وتأكد من هبوط الجهد.']]},
 {id:'ac',i:'❄️',n:'اختيار مكيف لغرفة',d:'من المساحة إلى الأمبيرات والكلفة',steps:[['coolLoad','قدّر حمل التبريد حسب مساحة الغرفة واستعمالها.'],['convTR','حوّل الحمل للطن أو BTU حتى تقارن ويا الموجود بالسوق.'],['cop','قارن كفاءة الأجهزة المرشحة.'],['energyCost','احسب استهلاك الجهاز وكلفته بالشهر.'],['genAmp','شوف كم أمبير يحتاج من المولدة.']]},
 {id:'cable',i:'🔌',n:'تغذية محرك كهربائي',d:'تيار، كيبل، ومعامل قدرة',steps:[['motorI','احسب تيار الحمل الكامل للمحرك.'],['vdrop','اختر مقطع الكيبل للمسافة.'],['pfc','إذا معامل القدرة ضعيف، احسب المكثفات.']]},
 {id:'solar',i:'☀️',n:'منظومة شمسية للبيت',d:'من الاستهلاك إلى الألواح والبطاريات',steps:[['energyCost','احسب استهلاك أجهزتك اليومي بالـ kWh.'],['solar','احسب كم لوح يغطي هذا الاستهلاك.'],['battery','احسب البطاريات لساعات الليل والانقطاع.'],['vdrop','اختر كيبل DC مناسب للمسافة.']]},
 {id:'room',i:'🧱',n:'بناء غرفة',d:'صبة، حديد، طابوق، وصبغ',steps:[['concrete','احسب حجم الصبة وكميات المواد.'],['rebar','احسب وزن حديد التسليح.'],['bricks','احسب عدد الطابوق للجدران.'],['paint','احسب كمية الصبغ للمساحة.']]},
 {id:'tank',i:'🛢️',n:'خزان ماء للبيت',d:'الحجم، الضغط، وأنبوب التغذية',steps:[['tank','احسب حجم الخزان حسب أبعاده.'],['hydro','احسب الضغط اللي ينطيه ارتفاع الخزان.'],['pipeSize','اختر قطر أنبوب النزول.']]}
];

// ---------------------------------------------------------------- ruler + protractor
const measures=[['ruler','📏','مسطرة على الشاشة','Ruler · mm / cm / inch'],['protractor','📐','منقلة','Protractor · angle']];
const CARD=[53.98,85.6]; // ISO/IEC 7810 ID-1 bank card, mm
const defPx=()=>/Android|iPhone|iPad/i.test(navigator.userAgent)?6.3:96/25.4;
let pxmm=LS('sb57_pxmm',0)||defPx(),calibrated=!!LS('sb57_pxmm',0),calOpen=false,rulPos=LS('sb57_rul',[40,220]),prot=LS('sb57_prot',[30,120]);
const back='<div class="eng-tool-h"><button type="button" class="btn ghost small" data-x="eng-back">‹ رجوع</button>';
function calHtml(){return `<div class="rul-cal"><p class="hint">حط بطاقة بنكية (أو أي بطاقة بنفس الحجم: 85.6 × 54 ملم) على الشاشة فوق المستطيل، وحرّك المنزلق لحد ما حافاتها تطابق المستطيل بالضبط. المعايرة تنحفظ لهذا الجهاز.</p>
 <div class="rul-card-wrap"><div class="rul-card" id="rulCard"><span>بطاقة</span></div></div>
 <div class="eng-in" style="margin-top:10px"><button type="button" class="btn secondary small" data-x="rul-adj" data-d="-0.02">−</button><input type="range" id="rulScale" min="2.5" max="13" step="0.01" value="${pxmm}" style="flex:1"><button type="button" class="btn secondary small" data-x="rul-adj" data-d="0.02">＋</button></div>
 <div class="form-footer"><button type="button" class="btn small" data-x="rul-cal-save">✓ حفظ المعايرة</button><button type="button" class="btn ghost small" data-x="rul-cal-reset">إرجاع الافتراضي</button></div></div>`;}
function measureHtml(id){
 if(id==='ruler')return `<div class="eng-tool">${back}<div><h3>📏 مسطرة</h3><small>${calibrated?'معايَرة لهذا الجهاز':'⚠️ غير معايَرة: القياس تقريبي'}</small></div><button type="button" class="btn ${calibrated?'ghost':''} small" data-x="rul-cal">${calOpen?'✕ إغلاق':'⚙ معايرة'}</button></div>
  ${calOpen?calHtml():`<div class="lvl-read"><div><span>بين الخطين</span><b id="rulMm" dir="ltr">—</b></div><div><span>سنتيمتر</span><b id="rulCm" dir="ltr">—</b></div><div><span>إنج</span><b id="rulIn" dir="ltr">—</b></div></div>
  <div class="rul-box" id="rulBox"><canvas id="rulCanvas"></canvas><div class="rul-line" id="rulA" data-i="0"><i>A</i></div><div class="rul-line b" id="rulB" data-i="1"><i>B</i></div></div>
  <p class="hint" style="text-align:center">حط الشي على الشاشة واسحب الخطين A و B لحد طرفيه. المسطرة تبدي من الصفر بالأعلى.</p>`}</div>`;
 if(id==='protractor')return `<div class="eng-tool">${back}<div><h3>📐 منقلة</h3><small>اسحب الذراعين من النقط الملوّنة</small></div><button type="button" class="btn ghost small" data-x="prot-reset">↺</button></div>
  <div class="lvl-read"><div><span>الزاوية بين الذراعين</span><b id="protAng" dir="ltr">—</b></div><div><span>الذراع A</span><b id="protA" dir="ltr">—</b></div><div><span>الذراع B</span><b id="protB" dir="ltr">—</b></div><div><span>المكمّلة (180° −)</span><b id="protSup" dir="ltr">—</b></div></div>
  <div class="prot-box"><svg id="protSvg" viewBox="0 0 360 205" preserveAspectRatio="xMidYMax meet"></svg></div>
  <p class="hint" style="text-align:center">حط رأس الزاوية على النقطة السفلية بالنص، وطابق كل ذراع ويا ضلع. ما تحتاج معايرة لأن الزوايا ما تتأثر بحجم الشاشة.</p></div>`;
 return '';}
function drawRuler(){const box=el('rulBox'),cv=el('rulCanvas');if(!box||!cv)return;const h=Math.max(300,Math.min(window.innerHeight-250,1400)),w=box.clientWidth,dpr=window.devicePixelRatio||1;box.style.height=h+'px';cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';
 const g=cv.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,w,h);const st=getComputedStyle(document.documentElement),ink=st.getPropertyValue('--text').trim()||'#e8e6df',mut=st.getPropertyValue('--muted').trim()||'#888';
 g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=1;g.font='11px system-ui,sans-serif';g.textBaseline='middle';
 // metric scale on the right edge
 const mmMax=Math.floor(h/pxmm);for(let mm=0;mm<=mmMax;mm++){const y=Math.round(mm*pxmm)+.5,len=mm%10===0?26:mm%5===0?17:10;g.beginPath();g.moveTo(w,y);g.lineTo(w-len,y);g.stroke();if(mm%10===0){g.textAlign='right';g.fillText(String(mm/10),w-30,Math.max(7,y));}}
 g.textAlign='right';g.fillStyle=mut;g.fillText('cm',w-48,9);
 // inch scale on the left edge (1/16)
 const pxin=pxmm*25.4,inMax=Math.floor(h/pxin*16);g.fillStyle=ink;for(let k=0;k<=inMax;k++){const y=Math.round(k*pxin/16)+.5,len=k%16===0?26:k%8===0?19:k%4===0?14:k%2===0?10:6;g.beginPath();g.moveTo(0,y);g.lineTo(len,y);g.stroke();if(k%16===0){g.textAlign='left';g.fillText(String(k/16),30,Math.max(7,y));}}
 g.textAlign='left';g.fillStyle=mut;g.fillText('inch',44,9);placeLines();}
function placeLines(){const box=el('rulBox');if(!box)return;const h=box.clientHeight;rulPos=rulPos.map(y=>Math.max(0,Math.min(h,y)));const a=el('rulA'),b=el('rulB');if(a)a.style.top=rulPos[0]+'px';if(b)b.style.top=rulPos[1]+'px';const mm=Math.abs(rulPos[1]-rulPos[0])/pxmm;
 const set=(i,t)=>{const e=el(i);if(e)e.textContent=t;};set('rulMm',mm.toFixed(1)+' mm');set('rulCm',(mm/10).toFixed(2)+' cm');set('rulIn',(mm/25.4).toFixed(3)+' in');}
function paintCard(){const c=el('rulCard');if(c){c.style.width=(CARD[0]*pxmm)+'px';c.style.height=(CARD[1]*pxmm)+'px';}}
function drawProt(){const s=el('protSvg');if(!s)return;const cx=180,cy=190,R=168,pt=(a,r)=>[cx+r*Math.cos(a*Math.PI/180),cy-r*Math.sin(a*Math.PI/180)];let h=`<path d="M ${cx-R} ${cy} A ${R} ${R} 0 0 1 ${cx+R} ${cy} Z" class="prot-bg"/>`;
 for(let a=0;a<=180;a++){const len=a%10===0?16:a%5===0?11:6,[x1,y1]=pt(a,R),[x2,y2]=pt(a,R-len);h+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="prot-tick${a%10===0?' maj':''}"/>`;if(a%10===0){const [tx,ty]=pt(a,R-26);h+=`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="prot-num">${a}</text>`;}}
 const [a1,a2]=prot,lo=Math.min(a1,a2),hi=Math.max(a1,a2),[sx,sy]=pt(lo,46),[ex,ey]=pt(hi,46);
 h+=`<path d="M ${cx} ${cy} L ${sx.toFixed(1)} ${sy.toFixed(1)} A 46 46 0 0 0 ${ex.toFixed(1)} ${ey.toFixed(1)} Z" class="prot-arc"/>`;
 prot.forEach((a,i)=>{const [x,y]=pt(a,R+2),[hx,hy]=pt(a,R-48);h+=`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="prot-arm a${i}"/><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="13" class="prot-h a${i}" data-arm="${i}"/><text x="${hx.toFixed(1)}" y="${(hy+4).toFixed(1)}" class="prot-hl">${i?'B':'A'}</text>`;});
 h+=`<circle cx="${cx}" cy="${cy}" r="4" class="prot-c"/>`;s.innerHTML=h;
 const set=(i,t)=>{const e=el(i);if(e)e.textContent=t;};const d=Math.abs(a1-a2);set('protAng',d.toFixed(1)+'°');set('protA',a1.toFixed(1)+'°');set('protB',a2.toFixed(1)+'°');set('protSup',(180-d).toFixed(1)+'°');}
function start(id,sens){
 if(id==='ruler'){if(calOpen){paintCard();const sc=el('rulScale');const on=()=>{pxmm=Number(sc.value);paintCard();};sc?.addEventListener('input',on);return;}
  drawRuler();let drag=null;const box=el('rulBox');if(!box)return;
  const down=e=>{const l=e.target.closest('.rul-line');const r=box.getBoundingClientRect(),y=e.clientY-r.top;drag=l?Number(l.dataset.i):(Math.abs(y-rulPos[0])<=Math.abs(y-rulPos[1])?0:1);rulPos[drag]=y;placeLines();try{box.setPointerCapture(e.pointerId);}catch{}e.preventDefault();};
  const move=e=>{if(drag===null)return;const r=box.getBoundingClientRect();rulPos[drag]=e.clientY-r.top;placeLines();};const up=()=>{if(drag!==null){drag=null;SS('sb57_rul',rulPos);}};
  box.addEventListener('pointerdown',down);box.addEventListener('pointermove',move);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);const rs=()=>drawRuler();window.addEventListener('resize',rs);sens.stop.push(()=>window.removeEventListener('resize',rs));}
 if(id==='protractor'){drawProt();const s=el('protSvg');if(!s)return;let arm=null;
  const ang=e=>{const r=s.getBoundingClientRect(),vb=[360,205],k=Math.min(r.width/vb[0],r.height/vb[1]),ox=r.left+(r.width-vb[0]*k)/2,oy=r.top+(r.height-vb[1]*k),x=(e.clientX-ox)/k,y=(e.clientY-oy)/k;let a=Math.atan2(190-y,x-180)*180/Math.PI;if(a<-90)a=180;return Math.max(0,Math.min(180,a));};
  const down=e=>{const t=e.target.closest('[data-arm]');const a=ang(e);arm=t?Number(t.dataset.arm):(Math.abs(a-prot[0])<=Math.abs(a-prot[1])?0:1);prot[arm]=Math.round(a*2)/2;drawProt();try{s.setPointerCapture(e.pointerId);}catch{}e.preventDefault();};
  const move=e=>{if(arm===null)return;prot[arm]=Math.round(ang(e)*2)/2;drawProt();};const up=()=>{if(arm!==null){arm=null;SS('sb57_prot',prot);}};
  s.addEventListener('pointerdown',down);s.addEventListener('pointermove',move);s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);}}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-x]');if(!b)return;const rr=()=>{if(typeof render==='function')render();};
 switch(b.dataset.x){
 case 'rul-cal':calOpen=!calOpen;if(!calOpen)pxmm=LS('sb57_pxmm',0)||defPx();rr();break;
 case 'rul-adj':{pxmm=Math.max(2.5,Math.min(13,pxmm+Number(b.dataset.d)));const sc=el('rulScale');if(sc)sc.value=pxmm;paintCard();break;}
 case 'rul-cal-save':SS('sb57_pxmm',Number(pxmm.toFixed(3)));calibrated=true;calOpen=false;if(typeof toast==='function')toast('✓ انحفظت المعايرة');rr();break;
 case 'rul-cal-reset':try{localStorage.removeItem('sb57_pxmm');}catch{}calibrated=false;pxmm=defPx();calOpen=false;rr();break;
 case 'prot-reset':prot=[30,120];SS('sb57_prot',prot);drawProt();break;
 }});
window.ENG57={specs,when,rel,flows,measures,measureHtml,start,isMeasure:id=>measures.some(m=>m[0]===id),closeCal(){calOpen=false;}};
})();
