'use strict';
// ==== Second Brain Pro 5.5: Engineering toolbox (calculators, shapes, measuring, QR, references) + Languages ====
// Every tool: inputs (with units) → instant result, the formula, symbols, a worked example, save / copy.
(function(){
const SBN=()=>nativePlugin('SbNative');
const C=window.SB51||{};
const G=9.80665;
const fx=(n,d=3)=>{if(typeof n==='string')return n;if(!Number.isFinite(n))return '—';const a=Math.abs(n);if(a!==0&&(a>=1e7||a<1e-3))return n.toExponential(3);return Number(n.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d});};
const ok=v=>Number.isFinite(v);
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};

// ---------------------------------------------------------------- units (factor to SI)
const U={
 len:{m:1,mm:.001,cm:.01,km:1000,in:.0254,ft:.3048},
 area:{'m²':1,'cm²':1e-4,'mm²':1e-6,'ft²':.09290304},
 vol:{'m³':1,L:.001,'gal(US)':.003785411784,'ft³':.028316846592},
 flow:{'m³/h':1/3600,'L/s':.001,'L/min':1/60000,'m³/s':1,GPM:.0000630901964,CFM:.000471947443},
 vel:{'m/s':1,'km/h':1/3.6,'ft/min':.00508,'ft/s':.3048},
 press:{kPa:1000,bar:1e5,psi:6894.757,Pa:1,MPa:1e6,'mH₂O':9806.65,atm:101325},
 power:{kW:1000,W:1,hp:745.7,'BTU/h':.29307107,TR:3516.8528,MW:1e6,'kcal/h':1.163},
 force:{N:1,kN:1000,kgf:G,lbf:4.44822},
 torque:{'N·m':1,'kgf·m':G,'lb·ft':1.35582},
 mass:{kg:1,g:.001,t:1000,lb:.45359237},
 dens:{'kg/m³':1,'g/cm³':1000,'lb/ft³':16.0185},
 energy:{kWh:3.6e6,J:1,kJ:1000,BTU:1055.06,kcal:4184},
 volt:{V:1,kV:1000},cur:{A:1},res:{'Ω':1,'kΩ':1000},rpm:{rpm:1},dT:{'°C':1,'°F':5/9},temp:{'°C':1},
 pct:{'%':1},n:{'':1},h:{'h':1},money:{'د.ع':1},deg:{'°':1},ah:{Ah:1},pf:{'':1}
};
// material data: [name, density kg/m³, α 1/K, E GPa]
const MAT={steel:['فولاذ كاربوني',7850,12e-6,200],ss:['ستانلس 304',8000,17.3e-6,193],al:['ألمنيوم',2700,23.1e-6,69],cu:['نحاس',8960,17e-6,117],brass:['براص',8500,19e-6,100],ci:['حديد زهر',7200,10.8e-6,110],pvc:['PVC',1400,52e-6,3],hdpe:['HDPE',955,120e-6,1],conc:['خرسانة',2400,12e-6,30],wood:['خشب (متوسط)',600,5e-6,11]};
const MATOPT=Object.entries(MAT).map(([k,v])=>[k,v[0]]);
const ROUGH={steel:['حديد تجاري',0.045],galv:['حديد مغلون',0.15],ci:['حديد زهر',0.26],pvc:['PVC / PPR / HDPE',0.0015],cu:['نحاس',0.0015],conc:['خرسانة',1.0]};
const WATER=[[0,999.8,1.787],[10,999.7,1.307],[20,998.2,1.004],[30,995.7,0.801],[40,992.2,0.658],[50,988.0,0.553],[60,983.2,0.474],[70,977.8,0.413],[80,971.8,0.365],[90,965.3,0.326],[100,958.4,0.294]];
function water(T){T=Math.max(0,Math.min(100,T));const i=Math.min(WATER.length-2,Math.floor(T/10)),a=WATER[i],b=WATER[i+1],k=(T-a[0])/10;return {rho:a[1]+(b[1]-a[1])*k,nu:(a[2]+(b[2]-a[2])*k)*1e-6};}
const PIPES=[['½"',15,21.3,15.8],['¾"',20,26.7,20.9],['1"',25,33.4,26.6],['1¼"',32,42.2,35.1],['1½"',40,48.3,40.9],['2"',50,60.3,52.5],['2½"',65,73.0,62.7],['3"',80,88.9,77.9],['4"',100,114.3,102.3],['5"',125,141.3,128.2],['6"',150,168.3,154.1],['8"',200,219.1,202.7],['10"',250,273.1,254.5],['12"',300,323.9,303.3]];
const MOTORS=[0.37,0.55,0.75,1.1,1.5,2.2,3,4,5.5,7.5,11,15,18.5,22,30,37,45,55,75,90,110,132,160,200,250,315];
const motorPick=kw=>MOTORS.find(m=>m>=kw)||'أكبر من 315';
const CABLES=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240];
const ACSIZES=[1,1.5,2,2.5,3,4,5];
const vpct=v=>v/100;

// ---------------------------------------------------------------- tools
// input: [key, label, dim, defaultUnit, defaultValue, extra]  — dim 'sel' → extra.o = [[value,label]]
// output: [label, value, unit, decimals]  or  [label, text]
const SEL=(k,l,o,def,x={})=>[k,l,'sel','',def,{o,...x}];
const T=[];const add=t=>T.push(t);
const CATS=[['conv','🔁','التحويلات'],['hvac','❄️','التبريد والتكييف'],['fluids','💧','الموائع والمضخات'],['mech','⚙️','الميكانيك'],['elec','⚡','الكهرباء والطاقة'],['civil','🏗️','المدني والإنشاءات'],['shapes','📐','المساحات والحجوم'],['angles','📏','الزوايا والمثلثات'],['calc','🧮','الحاسبة']];

// -- conversions
add({id:'convTR',c:'conv',n:'طن التبريد ↔ BTU/h ↔ kW',e:'TR BTU kW refrigeration ton cooling capacity',i:[['q','قدرة التبريد','power','TR',5]],
 f:v=>[['طن تبريد',v.q/3516.8528,'TR',3],['BTU/h',v.q/.29307107,'BTU/h',0],['kW تبريد',v.q/1000,'kW',3],['kcal/h',v.q/1.163,'kcal/h',0]],
 eq:'1 TR = 12,000 BTU/h ≈ 3.517 kW',sym:'هذه قدرة تبريد حرارية مو القدرة الكهربائية المستهلكة؛ للاستهلاك تحتاج COP أو EER (شوف أداة COP).',ex:{q:[5,'TR']}});
add({id:'convFlow',c:'conv',n:'تحويل التدفق',e:'flow m3/h L/s GPM CFM',i:[['q','التدفق','flow','m³/h',10]],
 f:v=>[['m³/h',v.q*3600,'',3],['L/s',v.q*1000,'',3],['L/min',v.q*60000,'',2],['GPM (US)',v.q/.0000630901964,'',2],['CFM',v.q/.000471947443,'',1]],eq:'1 L/s = 3.6 m³/h = 15.85 GPM = 2.119 CFM',sym:'GPM غالون أمريكي بالدقيقة، CFM قدم مكعب بالدقيقة (للهواء).',ex:{q:[10,'m³/h']}});
add({id:'convPress',c:'conv',n:'تحويل الضغط',e:'pressure bar psi kpa',i:[['p','الضغط','press','bar',2.5]],
 f:v=>[['bar',v.p/1e5,'',4],['psi',v.p/6894.757,'',3],['kPa',v.p/1000,'',2],['MPa',v.p/1e6,'',4],['متر عمود ماء',v.p/9806.65,'mH₂O',2],['atm',v.p/101325,'',4]],eq:'1 bar = 100 kPa = 14.5 psi ≈ 10.2 mH₂O',sym:'انتبه للفرق بين الضغط المقاس Gauge (من المانوميتر) والمطلق Absolute = Gauge + الضغط الجوي.',ex:{p:[2.5,'bar']}});
add({id:'convPower',c:'conv',n:'تحويل القدرة',e:'power kw hp',i:[['p','القدرة','power','kW',7.5]],
 f:v=>[['kW',v.p/1000,'',3],['hp',v.p/745.7,'',3],['W',v.p,'',0],['BTU/h',v.p/.29307107,'',0]],eq:'1 hp ≈ 0.7457 kW',sym:'',ex:{p:[7.5,'kW']}});
add({id:'convEnergy',c:'conv',n:'تحويل الطاقة',e:'energy kwh joule btu kcal',i:[['e','الطاقة','energy','kWh',1]],
 f:v=>[['kWh',v.e/3.6e6,'',4],['MJ',v.e/1e6,'',4],['BTU',v.e/1055.06,'',1],['kcal',v.e/4184,'',1]],eq:'1 kWh = 3.6 MJ = 3412 BTU',sym:'الطاقة (kWh) غير القدرة (kW): الطاقة = القدرة × الزمن.',ex:{e:[1,'kWh']}});

// -- HVAC
add({id:'coolLoad',c:'hvac',n:'تقدير حمل التبريد السريع',e:'cooling load estimate room ac size',i:[['A','مساحة الغرفة','area','m²',20],['H','ارتفاع السقف','len','m',3],SEL('ins','العزل والتعرض',[['200','جيد (عزل/ظل)'],['250','متوسط'],['300','ضعيف']],'250'),SEL('roof','السقف',[['1','تحته طابق'],['1.2','سطح معرّض للشمس']],'1'),['ppl','عدد الأشخاص','n','',3],['gl','زجاج مواجه للشمس','area','m²',2],['eq','أجهزة وإنارة','power','W',300]],
 f:v=>{const base=v.A*Number(v.ins)*(v.H/3)*Number(v.roof);const W=base+v.ppl*120+v.gl*250+v.eq;const tr=W/3516.85;const pick=ACSIZES.find(s=>s>=tr*0.95);
  return [['الحمل التقديري',W/1000,'kW',2],['',W/.29307107,'BTU/h',0],['',tr,'TR',2],['مكيف مقترح',pick?pick+' طن':Math.ceil(tr/2)+' مكيف 2 طن']];},
 eq:'Q ≈ A·q·(H/3)·k<sub>roof</sub> + 120·n + 250·A<sub>glass</sub> + Q<sub>equip</sub>',sym:'q حمل لكل م² حسب العزل لمناخ حار مثل العراق (200–300 W/m²)، n عدد الأشخاص (~120 W للشخص)، A<sub>glass</sub> مساحة الزجاج المشمس.',
 ex:{A:[20,'m²'],H:[3,'m'],ins:'250',roof:'1.2',ppl:[3,''],gl:[2,'m²'],eq:[300,'W']},note:'⚠️ تقدير سريع للغرف السكنية فقط؛ تصميم المباني يحتاج حساب تفصيلي (ASHRAE): الموقع والعزل والتهوية والإشغال.'});
add({id:'cop',c:'hvac',n:'كفاءة المكيف COP / EER',e:'cop eer kw/tr efficiency',i:[['q','قدرة التبريد','power','kW',5.3],['w','القدرة الكهربائية المسحوبة','power','kW',1.75]],
 f:v=>{const cop=v.q/v.w;return [['COP',cop,'',2],['EER',cop*3.412,'BTU/Wh',2],['kW لكل طن',3.5168/cop,'kW/TR',3],['تقييم',cop>=3.5?'ممتاز':cop>=3?'جيد':cop>=2.5?'مقبول':'ضعيف']];},
 eq:'COP = Q<sub>c</sub> / W<sub>in</sub> &nbsp;·&nbsp; EER = 3.412 × COP',sym:'Q<sub>c</sub> قدرة التبريد، W<sub>in</sub> القدرة الكهربائية الداخلة.',ex:{q:[5.3,'kW'],w:[1.75,'kW']}});
add({id:'airflow',c:'hvac',n:'تدفق الهواء CFM بالدكت',e:'airflow cfm duct velocity',i:[SEL('sh','شكل الدكت',[['r','مستطيل'],['c','دائري']],'r'),['W','العرض','len','mm',400,{show:v=>v.sh==='r'}],['Hd','الارتفاع','len','mm',250,{show:v=>v.sh==='r'}],['D','القطر','len','mm',300,{show:v=>v.sh==='c'}],['V','سرعة الهواء','vel','m/s',4]],
 f:v=>{const A=v.sh==='c'?Math.PI*v.D*v.D/4:v.W*v.Hd;const Q=A*v.V;return [['مساحة المقطع',A,'m²',4],['التدفق',Q*3600,'m³/h',0],['',Q/.000471947443,'CFM',0],['',Q*1000,'L/s',1]];},
 eq:'Q = A · V',sym:'A مساحة مقطع الدكت، V سرعة الهواء (الدكت الرئيسي عادة 4–7 m/s، الفروع 2.5–4 m/s).',ex:{sh:'r',W:[400,'mm'],Hd:[250,'mm'],V:[4,'m/s']}});
add({id:'cfmTR',c:'hvac',n:'الهواء المطلوب لكل طن',e:'cfm per ton',i:[['q','قدرة التبريد','power','TR',2]],
 f:v=>{const tr=v.q/3516.8528;return [['عند 400 CFM/TR',tr*400,'CFM',0],['',tr*400*1.699,'m³/h',0],['عند 350 CFM/TR (رطوبة أعلى)',tr*350,'CFM',0]];},eq:'CFM ≈ 400 × TR',sym:'قاعدة عملية للتكييف المريح.',ex:{q:[2,'TR']}});
add({id:'chw',c:'hvac',n:'تدفق الماء المبرّد',e:'chilled water flow gpm',i:[['q','الحمل الحراري','power','kW',100],['dt','فرق الحرارة ΔT','dT','°C',5.5]],
 f:v=>{const m=v.q/1000/(4.186*v.dt);return [['التدفق',m,'L/s',2],['',m*3.6,'m³/h',2],['',m*15.85,'GPM',1]];},eq:'ṁ = Q / (c<sub>p</sub> · ΔT)',sym:'c<sub>p</sub> للماء = 4.186 kJ/kg·K، ΔT فرق حرارة الدخول والخروج (عادة 5–6 °C).',ex:{q:[100,'kW'],dt:[5.5,'°C']}});
add({id:'psychro',c:'hvac',n:'خواص الهواء الرطب (سايكرومتري)',e:'psychrometric dew point humidity enthalpy wet bulb',i:[['T','حرارة البصلة الجافة','temp','°C',35],['RH','الرطوبة النسبية','pct','%',40],['z','الارتفاع عن البحر','len','m',30]],
 f:v=>{const P=101.325*Math.pow(1-2.25577e-5*v.z,5.2559),Pws=0.61094*Math.exp(17.625*v.T/(v.T+243.04)),Pw=v.RH/100*Pws,W=0.621945*Pw/(P-Pw),a=Math.log(Pw/0.61094),Td=243.04*a/(17.625-a),h=1.006*v.T+W*(2501+1.86*v.T),R=v.RH;
  const Tw=v.T*Math.atan(0.151977*Math.sqrt(R+8.313659))+Math.atan(v.T+R)-Math.atan(R-1.676331)+0.00391838*Math.pow(R,1.5)*Math.atan(0.023101*R)-4.686035;
  return [['نقطة الندى',Td,'°C',1],['البصلة الرطبة',Tw,'°C',1],['نسبة الرطوبة',W*1000,'g/kg',2],['الإنثالبي',h,'kJ/kg',1],['الضغط الجوي',P,'kPa',2]];},
 eq:'W = 0.622·P<sub>w</sub>/(P−P<sub>w</sub>) &nbsp;·&nbsp; h = 1.006T + W(2501 + 1.86T)',sym:'P<sub>w</sub> الضغط الجزئي لبخار الماء = RH × ضغط التشبع (معادلة Magnus). البصلة الرطبة بتقريب Stull (دقيق ضمن ±1 °C للرطوبة 5–99%).',ex:{T:[35,'°C'],RH:[40,'%'],z:[30,'m']}});

// -- fluids
add({id:'pipeVel',c:'fluids',n:'سرعة الماء بالأنبوب',e:'pipe velocity flow',i:[['Q','التدفق','flow','m³/h',20],['D','القطر الداخلي','len','mm',52.5]],
 f:v=>{const A=Math.PI*v.D*v.D/4,V=v.Q/A;return [['المساحة',A*1e6,'mm²',0],['السرعة',V,'m/s',2],['تقييم',V>3?'⚠️ عالية (ضوضاء وتآكل)':V<0.5?'⚠️ واطئة (ترسبات)':'✅ ضمن المدى المعتاد 0.5–3 m/s']];},eq:'V = Q / A &nbsp;·&nbsp; A = π·D²/4',sym:'D القطر الداخلي (مو الاسمي).',ex:{Q:[20,'m³/h'],D:[52.5,'mm']}});
add({id:'pipeSize',c:'fluids',n:'قطر الأنبوب المطلوب',e:'pipe diameter sizing',i:[['Q','التدفق','flow','m³/h',20],['V','السرعة المستهدفة','vel','m/s',1.5]],
 f:v=>{const D=Math.sqrt(4*v.Q/(Math.PI*v.V))*1000;const p=PIPES.find(x=>x[3]>=D);return [['القطر الداخلي المطلوب',D,'mm',1],['أقرب أنبوب (Sch 40)',p?`${p[0]} (DN${p[1]}) · ID ${p[3]} mm`:'أكبر من 12"'],['السرعة الفعلية',p?v.Q/(Math.PI*Math.pow(p[3]/1000,2)/4):NaN,'m/s',2]];},eq:'D = √(4Q / πV)',sym:'سرعة الماء الشائعة: 1–2 m/s للشبكات، 0.6–1.2 m/s لسحب المضخات.',ex:{Q:[20,'m³/h'],V:[1.5,'m/s']}});
add({id:'reynolds',c:'fluids',n:'رقم رينولدز',e:'reynolds number laminar turbulent',i:[['V','السرعة','vel','m/s',1.5],['D','القطر الداخلي','len','mm',50],['T','حرارة الماء','temp','°C',20]],
 f:v=>{const w=water(v.T),Re=v.V*v.D/w.nu;return [['Re',Re,'',0],['النظام',Re<2300?'طبقي Laminar':Re<4000?'انتقالي':'مضطرب Turbulent'],['اللزوجة الكينماتيكية',w.nu*1e6,'mm²/s',3]];},eq:'Re = V·D / ν',sym:'ν اللزوجة الكينماتيكية للماء حسب الحرارة.',ex:{V:[1.5,'m/s'],D:[50,'mm'],T:[20,'°C']}});
add({id:'dp',c:'fluids',n:'فاقد الضغط بالأنابيب (دارسي)',e:'pressure drop darcy weisbach friction loss',i:[['Q','التدفق','flow','m³/h',20],['D','القطر الداخلي','len','mm',52.5],['L','الطول','len','m',100],SEL('mat','مادة الأنبوب',Object.entries(ROUGH).map(([k,x])=>[k,x[0]]),'steel'),['T','حرارة الماء','temp','°C',20],['K','مجموع معاملات الفقد الثانوي ΣK','n','',5]],
 f:v=>{const w=water(v.T),A=Math.PI*v.D*v.D/4,V=v.Q/A,Re=V*v.D/w.nu,e=ROUGH[v.mat][1]/1000;const f=Re<2300?64/Re:0.25/Math.pow(Math.log10(e/(3.7*v.D)+5.74/Math.pow(Re,0.9)),2);
  const hf=f*(v.L/v.D)*V*V/(2*G),hm=v.K*V*V/(2*G),dP=(hf+hm)*w.rho*G;return [['السرعة',V,'m/s',2],['Re',Re,'',0],['معامل الاحتكاك f',f,'',4],['فقد الاحتكاك',hf,'m',2],['الفقد الثانوي',hm,'m',2],['الفاقد الكلي',dP/1000,'kPa',1],['',dP/1e5,'bar',3],['لكل 100 م',hf/v.L*100,'m/100m',2]];},
 eq:'h<sub>f</sub> = f·(L/D)·V²/2g &nbsp;·&nbsp; f (Swamee–Jain)',sym:'f معامل الاحتكاك، L الطول، ΣK للمحابس والأكواع (كوع 90° ≈ 0.3–0.9، محبس مفتوح ≈ 0.2).',ex:{Q:[20,'m³/h'],D:[52.5,'mm'],L:[100,'m'],mat:'steel',T:[20,'°C'],K:[5,'']}});
add({id:'pumpPower',c:'fluids',n:'قدرة المضخة',e:'pump power head motor kw hp',i:[['Q','التدفق','flow','m³/h',25],['H','الرفع الكلي (Head)','len','m',35],['rho','كثافة السائل','dens','kg/m³',1000],['eta','كفاءة المضخة','pct','%',70]],
 f:v=>{const Ph=v.rho*G*v.Q*v.H/1000,Ps=Ph/vpct(v.eta);return [['القدرة الهيدروليكية',Ph,'kW',2],['قدرة عمود المضخة',Ps,'kW',2],['',Ps*1000/745.7,'hp',2],['محرك مقترح (هامش 15%)',motorPick(Ps*1.15),'kW']];},
 eq:'P<sub>h</sub> = ρ·g·Q·H &nbsp;·&nbsp; P<sub>shaft</sub> = P<sub>h</sub> / η',sym:'ρ الكثافة، g = 9.81، Q التدفق (m³/s)، H الرفع الكلي (ارتفاع + فواقد)، η كفاءة المضخة.',ex:{Q:[25,'m³/h'],H:[35,'m'],rho:[1000,'kg/m³'],eta:[70,'%']}});
add({id:'affinity',c:'fluids',n:'قوانين التشابه للمضخات',e:'affinity laws pump speed vfd',i:[['Q1','التدفق الحالي','flow','m³/h',30],['H1','الرفع الحالي','len','m',40],['P1','القدرة الحالية','power','kW',5.5],['N1','السرعة الحالية','rpm','rpm',2900],['N2','السرعة الجديدة','rpm','rpm',2400]],
 f:v=>{const r=v.N2/v.N1;return [['التدفق الجديد',v.Q1*r*3600,'m³/h',2],['الرفع الجديد',v.H1*r*r,'m',2],['القدرة الجديدة',v.P1*r*r*r/1000,'kW',2],['توفير القدرة',(1-r*r*r)*100,'%',1]];},
 eq:'Q₂ = Q₁(N₂/N₁) · H₂ = H₁(N₂/N₁)² · P₂ = P₁(N₂/N₁)³',sym:'تفيد لتقدير أثر الإنفرتر (VFD) على المضخات والمراوح.',ex:{Q1:[30,'m³/h'],H1:[40,'m'],P1:[5.5,'kW'],N1:[2900,'rpm'],N2:[2400,'rpm']}});
add({id:'npsh',c:'fluids',n:'NPSH المتاح',e:'npsh available cavitation suction',i:[['Pa','الضغط الجوي','press','kPa',101.3],['hs','ارتفاع الماء فوق المضخة (+) أو تحتها (−)','len','m',-2],['hf','فواقد خط السحب','len','m',0.8],['T','حرارة الماء','temp','°C',30]],
 f:v=>{const w=water(v.T),Pv=0.61094*Math.exp(17.625*v.T/(v.T+243.04))*1000,n=(v.Pa-Pv)/(w.rho*G)+v.hs-v.hf;return [['ضغط البخار',Pv/1000,'kPa',2],['NPSH المتاح',n,'m',2],['ملاحظة','لازم يكون أكبر من NPSH المطلوب (من كتالوج المضخة) بهامش 0.5–1 m على الأقل']];},
 eq:'NPSH<sub>a</sub> = (P<sub>atm</sub> − P<sub>v</sub>)/(ρg) + h<sub>s</sub> − h<sub>f</sub>',sym:'h<sub>s</sub> موجب إذا الماء أعلى من المضخة (ضغط إيجابي) وسالب إذا تسحب من الأسفل.',ex:{Pa:[101.3,'kPa'],hs:[-2,'m'],hf:[0.8,'m'],T:[30,'°C']}});
add({id:'hydro',c:'fluids',n:'الضغط الهيدروستاتيكي',e:'hydrostatic pressure head column',i:[['h','ارتفاع عمود السائل','len','m',10],['rho','الكثافة','dens','kg/m³',1000]],
 f:v=>{const P=v.rho*G*v.h;return [['الضغط',P/1000,'kPa',2],['',P/1e5,'bar',3],['',P/6894.757,'psi',2]];},eq:'P = ρ·g·h',sym:'كل 10 م ماء ≈ 1 bar.',ex:{h:[10,'m'],rho:[1000,'kg/m³']}});
add({id:'tank',c:'fluids',n:'حجم الخزان والسائل داخله',e:'tank volume cylinder horizontal level',i:[SEL('sh','شكل الخزان',[['v','أسطواني عمودي'],['h','أسطواني أفقي'],['r','مستطيل']],'v'),['D','القطر','len','m',2,{show:v=>v.sh!=='r'}],['L','الطول / الارتفاع','len','m',3],['W','العرض','len','m',2,{show:v=>v.sh==='r'}],['B','الطول الثاني','len','m',2,{show:v=>v.sh==='r'}],['h','ارتفاع السائل','len','m',1.5]],
 f:v=>{let tot,liq;if(v.sh==='r'){tot=v.W*v.B*v.L;liq=v.W*v.B*Math.min(v.h,v.L);}else if(v.sh==='v'){const A=Math.PI*v.D*v.D/4;tot=A*v.L;liq=A*Math.min(v.h,v.L);}else{const R=v.D/2,h=Math.min(Math.max(v.h,0),v.D);tot=Math.PI*R*R*v.L;liq=(R*R*Math.acos((R-h)/R)-(R-h)*Math.sqrt(2*R*h-h*h))*v.L;}
  return [['الحجم الكلي',tot,'m³',3],['',tot*1000,'L',0],['السائل الموجود',liq*1000,'L',0],['نسبة الامتلاء',liq/tot*100,'%',1]];},
 eq:'أفقي: A = R²·cos⁻¹((R−h)/R) − (R−h)·√(2Rh − h²)',sym:'للخزان الأفقي: h ارتفاع السائل من القاع، L طول الخزان.',ex:{sh:'h',D:[2,'m'],L:[3,'m'],h:[0.8,'m']}});

// -- mechanical
add({id:'torque',c:'mech',n:'العزم والقدرة والسرعة',e:'torque power rpm shaft',i:[SEL('m','احسب',[['T','العزم من القدرة'],['P','القدرة من العزم']],'T'),['P','القدرة','power','kW',15,{show:v=>v.m==='T'}],['Tq','العزم','torque','N·m',100,{show:v=>v.m==='P'}],['N','السرعة','rpm','rpm',1450]],
 f:v=>{if(v.m==='T'){const Tq=v.P*60/(2*Math.PI*v.N);return [['العزم',Tq,'N·m',1],['',Tq/G,'kgf·m',2],['',Tq/1.35582,'lb·ft',1]];}const P=2*Math.PI*v.N*v.Tq/60;return [['القدرة',P/1000,'kW',3],['',P/745.7,'hp',2]];},
 eq:'P = 2π·N·T / 60 &nbsp;·&nbsp; T(N·m) ≈ 9550 · P(kW) / N(rpm)',sym:'N سرعة الدوران rpm.',ex:{m:'T',P:[15,'kW'],N:[1450,'rpm']}});
add({id:'gear',c:'mech',n:'نسبة التروس والبكرات',e:'gear ratio pulley belt rpm',i:[['N1','سرعة المحرّك','rpm','rpm',1450],['d1','قطر بكرة/عدد أسنان المحرّك','n','',100],['d2','قطر بكرة/عدد أسنان المُدار','n','',250],['T1','عزم المحرّك (اختياري)','torque','N·m',50]],
 f:v=>{const r=v.d2/v.d1;return [['نسبة التخفيض',r,': 1',3],['سرعة المُدار',v.N1/r,'rpm',0],['العزم المثالي للمُدار',v.T1*r,'N·m',1]];},eq:'N₂ = N₁·(d₁/d₂) &nbsp;·&nbsp; T₂ = T₁·(d₂/d₁)',sym:'العزم بدون فواقد (السيور والتروس تفقد 2–5%).',ex:{N1:[1450,'rpm'],d1:[100,''],d2:[250,''],T1:[50,'N·m']}});
add({id:'expansion',c:'mech',n:'التمدد الحراري',e:'thermal expansion pipe',i:[SEL('mat','المادة',MATOPT,'steel'),['L','الطول الأصلي','len','m',30],['dT','فرق الحرارة','dT','°C',50]],
 f:v=>{const a=MAT[v.mat][2],dL=a*v.L*v.dT;return [['معامل التمدد α',a*1e6,'×10⁻⁶ /°C',1],['الاستطالة',dL*1000,'mm',2]];},eq:'ΔL = α · L₀ · ΔT',sym:'مهم لخطوط الماء الحار والبخار: يحتاج وصلات تمدد أو أكواع مرنة.',ex:{mat:'steel',L:[30,'m'],dT:[50,'°C']}});
add({id:'weight',c:'mech',n:'وزن المواد والمقاطع',e:'material weight plate bar pipe steel cost',i:[SEL('sh','الشكل',[['plate','صفيحة'],['rod','قضيب دائري'],['sq','قضيب مربع'],['pipe','أنبوب']],'plate'),SEL('mat','المادة',MATOPT,'steel'),['L','الطول','len','m',2],['W','العرض','len','mm',1000,{show:v=>v.sh==='plate'}],['t','السماكة','len','mm',5,{show:v=>v.sh==='plate'||v.sh==='pipe'}],['D','القطر / الضلع (الخارجي)','len','mm',50,{show:v=>v.sh!=='plate'}],['qty','العدد','n','',1],['pr','سعر الكيلو','money','د.ع',0]],
 f:v=>{let A;if(v.sh==='plate')A=v.W*v.t;else if(v.sh==='rod')A=Math.PI*v.D*v.D/4;else if(v.sh==='sq')A=v.D*v.D;else{const d=v.D-2*v.t;A=Math.PI*(v.D*v.D-d*d)/4;}const vol=A*v.L*v.qty,kg=vol*MAT[v.mat][1];
  return [['الحجم',vol*1e6,'cm³',0],['الوزن',kg,'kg',2],['الوزن لكل متر',A*MAT[v.mat][1],'kg/m',3],['الكلفة',v.pr?kg*v.pr:NaN,'د.ع',0]];},eq:'m = ρ · A · L',sym:'ρ كثافة المادة (الفولاذ 7850 kg/m³).',ex:{sh:'plate',mat:'steel',L:[2,'m'],W:[1000,'mm'],t:[5,'mm'],qty:[1,''],pr:[1500,'د.ع']}});
add({id:'stress',c:'mech',n:'الإجهاد والانفعال والاستطالة',e:'stress strain elongation youngs modulus',i:[['F','القوة','force','kN',50],['A','مساحة المقطع','area','mm²',314],SEL('mat','المادة',MATOPT,'steel'),['L','الطول','len','m',2]],
 f:v=>{const s=v.F/v.A,E=MAT[v.mat][3]*1e9,e=s/E;return [['الإجهاد σ',s/1e6,'MPa',2],['الانفعال ε',e,'',6],['الاستطالة ΔL',e*v.L*1000,'mm',3]];},eq:'σ = F/A &nbsp;·&nbsp; ε = σ/E &nbsp;·&nbsp; ΔL = ε·L',sym:'E معامل المرونة (الفولاذ 200 GPa). صالح ضمن الحد المرن فقط.',ex:{F:[50,'kN'],A:[314,'mm²'],mat:'steel',L:[2,'m']}});
add({id:'cutting',c:'mech',n:'سرعة القطع (مخرطة/دريل)',e:'cutting speed rpm lathe drill',i:[['Vc','سرعة القطع','vel','m/s',1.5],['D','قطر القطعة/الدريل','len','mm',20]],
 f:v=>[['السرعة الدورانية',v.Vc*60/(Math.PI*v.D),'rpm',0],['سرعة القطع',v.Vc*60,'m/min',1]],eq:'N = 1000·V<sub>c</sub> / (π·D) &nbsp;(V<sub>c</sub> بـ m/min)',sym:'V<sub>c</sub> للفولاذ الطري مع عدة HSS ≈ 25–35 m/min.',ex:{Vc:[0.5,'m/s'],D:[20,'mm']}});

// -- electrical
add({id:'ohm',c:'elec',n:'قانون أوم والقدرة',e:'ohm law voltage current resistance power',i:[['V','الجهد (اترك المجهول فارغ)','volt','V',220],['I','التيار','cur','A',NaN],['R','المقاومة','res','Ω',44]],
 f:v=>{let {V,I,R}=v;if(!ok(V))V=I*R;else if(!ok(I))I=V/R;else if(!ok(R))R=V/I;return [['الجهد V',V,'V',2],['التيار I',I,'A',3],['المقاومة R',R,'Ω',2],['القدرة P',V*I,'W',1]];},eq:'V = I·R &nbsp;·&nbsp; P = V·I',sym:'اكتب أي قيمتين واترك الثالثة فارغة.',ex:{V:[220,'V'],I:['','A'],R:[44,'Ω']}});
add({id:'acPower',c:'elec',n:'القدرة الكهربائية kW / kVA',e:'power kw kva kvar power factor single three phase',i:[SEL('ph','النظام',[['1','أحادي الطور'],['3','ثلاثي الطور']],'3'),['V','الجهد','volt','V',400],['I','التيار','cur','A',30],['pf','معامل القدرة cosφ','pf','',0.85]],
 f:v=>{const k=v.ph==='3'?Math.sqrt(3):1,S=k*v.V*v.I,P=S*v.pf,Q=Math.sqrt(Math.max(0,S*S-P*P));return [['القدرة الفعالة P',P/1000,'kW',2],['القدرة الظاهرية S',S/1000,'kVA',2],['القدرة غير الفعالة Q',Q/1000,'kVAR',2]];},
 eq:'P = √3·V<sub>L</sub>·I<sub>L</sub>·cosφ (ثلاثي) &nbsp;·&nbsp; P = V·I·cosφ (أحادي)',sym:'الجهد ثلاثي الطور هنا خطي (400 V).',ex:{ph:'3',V:[400,'V'],I:[30,'A'],pf:[0.85,'']}});
add({id:'motorI',c:'elec',n:'تيار المحرك',e:'motor current amps full load',i:[SEL('ph','النظام',[['3','ثلاثي'],['1','أحادي']],'3'),['P','قدرة المحرك','power','kW',7.5],['V','الجهد','volt','V',400],['pf','معامل القدرة','pf','',0.85],['eta','الكفاءة','pct','%',90]],
 f:v=>{const k=v.ph==='3'?Math.sqrt(3):1,I=v.P/(k*v.V*v.pf*vpct(v.eta));return [['تيار الحمل الكامل',I,'A',1],['تيار الإقلاع المباشر (~6×)',I*6,'A',0],['ستار-دلتا (~2×)',I*2,'A',0]];},eq:'I = P / (√3·V·cosφ·η)',sym:'P قدرة المحرك الخارجة (من لوحة البيانات).',ex:{ph:'3',P:[7.5,'kW'],V:[400,'V'],pf:[0.85,''],eta:[90,'%']},note:'تقدير؛ الأدق تيار لوحة بيانات المحرك (Nameplate).'});
add({id:'vdrop',c:'elec',n:'هبوط الجهد بالكيبل',e:'voltage drop cable size',i:[SEL('ph','النظام',[['1','أحادي 220V'],['3','ثلاثي 400V']],'1'),['I','التيار','cur','A',20],['L','طول الكيبل (باتجاه واحد)','len','m',40],SEL('A','مقطع الكيبل mm²',CABLES.map(c=>[String(c),c+' mm²']),'4'),SEL('m','المعدن',[['cu','نحاس'],['al','ألمنيوم']],'cu')],
 f:v=>{const rho=v.m==='cu'?0.0225:0.036,A=Number(v.A),V0=v.ph==='3'?400:220,dV=(v.ph==='3'?Math.sqrt(3):2)*v.L*v.I*rho/A,pc=dV/V0*100;return [['هبوط الجهد',dV,'V',2],['النسبة',pc,'%',2],['الجهد عند الحمل',V0-dV,'V',1],['تقييم',pc<=3?'✅ ممتاز (≤3%)':pc<=5?'⚠️ مقبول (≤5%)':'❌ كبير، كبّر المقطع']];},
 eq:'ΔV = 2·L·I·ρ/A (أحادي) &nbsp;·&nbsp; ΔV = √3·L·I·ρ/A (ثلاثي)',sym:'ρ مقاومية النحاس بحرارة التشغيل ≈ 0.0225 Ω·mm²/m (الألمنيوم 0.036). يهمل المفاعلة (مقبول للمقاطع الصغيرة).',ex:{ph:'1',I:[20,'A'],L:[40,'m'],A:'4',m:'cu'},note:'حساب مساعد؛ اختيار الكيبل النهائي حسب الكود المحلي وطريقة التمديد والحماية.'});
add({id:'genAmp',c:'elec',n:'أمبيرات المولدة والاشتراك',e:'generator amps ampere subscription',i:[['W','مجموع الأحمال','power','W',3000],['V','الجهد','volt','V',220],['pf','معامل القدرة','pf','',0.9],['price','سعر الأمبير الشهري','money','د.ع',10000]],
 f:v=>{const I=v.W/(v.V*v.pf);const amp=Math.ceil(I);return [['التيار المطلوب',I,'A',1],['اشتراك مقترح',amp+' أمبير'],['الكلفة الشهرية',amp*v.price,'د.ع',0]];},eq:'I = P / (V · cosφ)',sym:'مكيف 1.5 طن ≈ 1.6–2 kW، ثلاجة ≈ 150–300 W، سخان ماء ≈ 2–3 kW.',ex:{W:[3000,'W'],V:[220,'V'],pf:[0.9,''],price:[10000,'د.ع']}});
add({id:'energyCost',c:'elec',n:'استهلاك وكلفة الكهرباء',e:'energy cost kwh bill',i:[['P','قدرة الجهاز','power','W',1800],['h','ساعات التشغيل يومياً','h','h',10],['d','عدد الأيام','n','',30],['price','سعر الكيلوواط·ساعة','money','د.ع',100]],
 f:v=>{const kwh=v.P/1000*v.h*v.d;return [['الاستهلاك',kwh,'kWh',1],['الكلفة',kwh*v.price,'د.ع',0]];},eq:'E = P · t',sym:'',ex:{P:[1800,'W'],h:[10,'h'],d:[30,''],price:[100,'د.ع']}});
add({id:'battery',c:'elec',n:'مدة تشغيل البطارية',e:'battery runtime ups inverter',i:[['Ah','سعة البطارية','ah','Ah',200],['V','جهد البطارية/المنظومة','volt','V',12],['n','عدد البطاريات (توازي)','n','',1],['P','الحمل','power','W',300],['dod','نسبة التفريغ المسموحة','pct','%',50],['eta','كفاءة الانفرتر','pct','%',90]],
 f:v=>{const wh=v.Ah*v.V*v.n*vpct(v.dod)*vpct(v.eta);return [['الطاقة المتاحة',wh,'Wh',0],['مدة التشغيل',wh/v.P,'ساعة',2]];},eq:'t = Ah·V·DoD·η / P',sym:'DoD: الرصاص ~50%، الليثيوم 80–90%.',ex:{Ah:[200,'Ah'],V:[12,'V'],n:[1,''],P:[300,'W'],dod:[50,'%'],eta:[90,'%']}});
add({id:'solar',c:'elec',n:'إنتاج الألواح الشمسية',e:'solar panel pv kwh',i:[['W','قدرة اللوح','power','W',550],['n','عدد الألواح','n','',8],['sun','ساعات الذروة الشمسية','h','h',5.5],['loss','الفواقد','pct','%',20]],
 f:v=>{const d=v.W*v.n*v.sun*(1-vpct(v.loss))/1000;return [['القدرة المركّبة',v.W*v.n/1000,'kWp',2],['الإنتاج اليومي',d,'kWh',1],['الإنتاج الشهري',d*30,'kWh',0]];},eq:'E = P<sub>panel</sub>·n·H<sub>sun</sub>·(1 − losses)',sym:'العراق: ساعات الذروة ~5–6 ساعات يومياً بالمعدل.',ex:{W:[550,'W'],n:[8,''],sun:[5.5,'h'],loss:[20,'%']}});
add({id:'pfc',c:'elec',n:'تحسين معامل القدرة (مكثفات)',e:'power factor correction capacitor kvar',i:[['P','القدرة الفعالة','power','kW',100],['pf1','المعامل الحالي','pf','',0.75],['pf2','المعامل المطلوب','pf','',0.95]],
 f:v=>{const t=x=>Math.tan(Math.acos(x));return [['سعة المكثفات المطلوبة',v.P/1000*(t(v.pf1)-t(v.pf2)),'kVAR',1]];},eq:'Q<sub>c</sub> = P·(tanφ₁ − tanφ₂)',sym:'',ex:{P:[100,'kW'],pf1:[0.75,''],pf2:[0.95,'']}});

// -- civil
add({id:'concrete',c:'civil',n:'كمية الخرسانة والمواد',e:'concrete volume cement sand gravel mix',i:[['L','الطول','len','m',5],['W','العرض','len','m',4],['t','السماكة / الارتفاع','len','m',0.15],['n','العدد','n','',1],SEL('mix','الخلطة',[['7|1|2|4','1:2:4 (عادية)'],['5.5|1|1.5|3','1:1.5:3 (قوية)'],['10|1|3|6','1:3:6 (نظافة)']],'7|1|2|4')],
 f:v=>{const V=v.L*v.W*v.t*v.n,[s,c,sa,g]=v.mix.split('|').map(Number),dry=V*1.54,cem=dry*c/s*1440;return [['حجم الخرسانة',V,'m³',3],['الأسمنت',cem,'kg',0],['',cem/50,'كيس 50 كغم',1],['الرمل',dry*sa/s,'m³',2],['الحصى',dry*g/s,'m³',2]];},
 eq:'الحجم الجاف ≈ 1.54 × الحجم الرطب',sym:'كثافة الأسمنت السائب 1440 kg/m³. أضف 5% هدر.',ex:{L:[5,'m'],W:[4,'m'],t:[0.15,'m'],n:[1,''],mix:'7|1|2|4'},note:'كميات تقريبية لخلطات حجمية؛ الخلطات التصميمية حسب المختبر.'});
add({id:'rebar',c:'civil',n:'وزن حديد التسليح',e:'rebar steel weight diameter',i:[SEL('d','القطر',[8,10,12,14,16,18,20,22,25,28,32].map(x=>[String(x),'Ø'+x+' mm']),'12'),['L','طول القضيب','len','m',12],['n','عدد القضبان','n','',50]],
 f:v=>{const d=Number(v.d),kgm=d*d/162,kg=kgm*v.L*v.n;return [['وزن المتر',kgm,'kg/m',3],['وزن القضيب',kgm*v.L,'kg',2],['الوزن الكلي',kg,'kg',1],['',kg/1000,'طن',3]];},eq:'kg/m = d² / 162',sym:'d قطر القضيب بالملم.',ex:{d:'12',L:[12,'m'],n:[50,'']}});
add({id:'bricks',c:'civil',n:'عدد الطابوق والبلوك',e:'bricks blocks wall count',i:[['L','طول الجدار','len','m',10],['H','ارتفاع الجدار','len','m',3],['op','مساحة الفتحات','area','m²',3],SEL('b','نوع الطابوق',[['0.24|0.075','طابوق عراقي 24×11.5×7.5'],['0.40|0.20','بلوك 40×20×20']],'0.24|0.075'),SEL('th','سمك الجدار',[['1','نص طابوقة (12 سم)'],['2','طابوقة كاملة (24 سم)']],'1'),['w','الهدر','pct','%',5]],
 f:v=>{const [bl,bh]=v.b.split('|').map(Number),per=1/((bl+.01)*(bh+.01))*Number(v.th),A=Math.max(0,v.L*v.H-v.op);return [['صافي المساحة',A,'m²',2],['العدد لكل م²',per,'',1],['العدد الكلي مع الهدر',Math.ceil(A*per*(1+vpct(v.w))),'قطعة',0]];},eq:'N = A / ((l + j)·(h + j))',sym:'j سمك المونة ≈ 1 سم.',ex:{L:[10,'m'],H:[3,'m'],op:[3,'m²'],b:'0.24|0.075',th:'1',w:[5,'%']}});
add({id:'paint',c:'civil',n:'كمية الصبغ',e:'paint quantity coverage',i:[['A','المساحة','area','m²',120],['c','عدد الطبقات','n','',2],['cov','التغطية لكل لتر','n','m²/L',10]],
 f:v=>{const L=v.A*v.c/v.cov;return [['الكمية',L,'لتر',1],['علب 4 لتر',Math.ceil(L/4),'علبة',0],['براميل 18 لتر',Math.ceil(L/18),'برميل',0]];},eq:'Q = A · n / التغطية',sym:'',ex:{A:[120,'m²'],c:[2,''],cov:[10,'m²/L']}});
add({id:'slope',c:'civil',n:'الميل والانحدار',e:'slope gradient percent ramp',i:[['rise','الارتفاع','len','m',1],['run','المسافة الأفقية','len','m',12]],
 f:v=>{const r=v.rise/v.run;return [['النسبة',r*100,'%',2],['الزاوية',Math.atan(r)*180/Math.PI,'°',2],['نسبة 1:n','1 : '+fx(1/r,1)],['الطول المائل',Math.hypot(v.rise,v.run),'m',3]];},eq:'slope% = rise/run × 100',sym:'منحدرات ذوي الإعاقة ≤ 8.33% (1:12).',ex:{rise:[1,'m'],run:[12,'m']}});

// -- shapes
const SH=(id,n,e,i,f,eq,ex)=>add({id,c:'shapes',n,e,i,f,eq,sym:'',ex});
SH('rect','المستطيل والمربع','rectangle square area perimeter',[['a','الطول','len','m',5],['b','العرض','len','m',3]],v=>[['المساحة',v.a*v.b,'m²',3],['المحيط',2*(v.a+v.b),'m',3],['القطر',Math.hypot(v.a,v.b),'m',3]],'A = a·b &nbsp;·&nbsp; P = 2(a+b)',{a:[5,'m'],b:[3,'m']});
SH('tri','المثلث (قاعدة وارتفاع)','triangle area base height',[['b','القاعدة','len','m',6],['h','الارتفاع','len','m',4]],v=>[['المساحة',v.b*v.h/2,'m²',3]],'A = ½·b·h',{b:[6,'m'],h:[4,'m']});
SH('heron','المثلث (ثلاثة أضلاع)','triangle heron three sides',[['a','الضلع a','len','m',5],['b','الضلع b','len','m',6],['c','الضلع c','len','m',7]],v=>{const s=(v.a+v.b+v.c)/2,A=Math.sqrt(s*(s-v.a)*(s-v.b)*(s-v.c));return [['المساحة',A,'m²',3],['المحيط',2*s,'m',3]];},'A = √(s(s−a)(s−b)(s−c)) &nbsp;·&nbsp; s = (a+b+c)/2',{a:[5,'m'],b:[6,'m'],c:[7,'m']});
SH('circle','الدائرة','circle area circumference',[['d','القطر','len','m',2]],v=>[['المساحة',Math.PI*v.d*v.d/4,'m²',4],['المحيط',Math.PI*v.d,'m',4],['نصف القطر',v.d/2,'m',3]],'A = π·r² &nbsp;·&nbsp; C = 2π·r',{d:[2,'m']});
SH('sector','القطاع الدائري','sector arc area',[['r','نصف القطر','len','m',3],['t','الزاوية','deg','°',60]],v=>[['المساحة',Math.PI*v.r*v.r*v.t/360,'m²',4],['طول القوس',2*Math.PI*v.r*v.t/360,'m',4]],'A = (θ/360)·π·r²',{r:[3,'m'],t:[60,'°']});
SH('trap','شبه المنحرف','trapezoid area',[['a','القاعدة الكبيرة','len','m',8],['b','القاعدة الصغيرة','len','m',5],['h','الارتفاع','len','m',4]],v=>[['المساحة',(v.a+v.b)/2*v.h,'m²',3]],'A = ½·(a+b)·h',{a:[8,'m'],b:[5,'m'],h:[4,'m']});
SH('ellipse','القطع الناقص','ellipse area',[['a','نصف المحور الكبير','len','m',4],['b','نصف المحور الصغير','len','m',2]],v=>[['المساحة',Math.PI*v.a*v.b,'m²',4],['المحيط (تقريب رامانوجان)',Math.PI*(3*(v.a+v.b)-Math.sqrt((3*v.a+v.b)*(v.a+3*v.b))),'m',4]],'A = π·a·b',{a:[4,'m'],b:[2,'m']});
SH('polygon','المضلع المنتظم','regular polygon hexagon area',[['n','عدد الأضلاع','n','',6],['s','طول الضلع','len','m',2]],v=>[['المساحة',v.n*v.s*v.s/(4*Math.tan(Math.PI/v.n)),'m²',4],['المحيط',v.n*v.s,'m',3],['الزاوية الداخلية',(v.n-2)*180/v.n,'°',2]],'A = n·s² / (4·tan(π/n))',{n:[6,''],s:[2,'m']});
SH('cuboid','متوازي المستطيلات (مكعب)','cuboid box volume',[['a','الطول','len','m',3],['b','العرض','len','m',2],['c','الارتفاع','len','m',1.5]],v=>[['الحجم',v.a*v.b*v.c,'m³',4],['',v.a*v.b*v.c*1000,'L',0],['المساحة الكلية',2*(v.a*v.b+v.b*v.c+v.a*v.c),'m²',3]],'V = a·b·c',{a:[3,'m'],b:[2,'m'],c:[1.5,'m']});
SH('cyl','الأسطوانة','cylinder volume',[['d','القطر','len','m',1],['h','الارتفاع','len','m',2]],v=>{const r=v.d/2;return [['الحجم',Math.PI*r*r*v.h,'m³',4],['',Math.PI*r*r*v.h*1000,'L',0],['المساحة الجانبية',2*Math.PI*r*v.h,'m²',3],['المساحة الكلية',2*Math.PI*r*(r+v.h),'m²',3]];},'V = π·r²·h',{d:[1,'m'],h:[2,'m']});
SH('cone','المخروط','cone volume',[['d','قطر القاعدة','len','m',2],['h','الارتفاع','len','m',3]],v=>{const r=v.d/2,l=Math.hypot(r,v.h);return [['الحجم',Math.PI*r*r*v.h/3,'m³',4],['الراسم',l,'m',3],['المساحة الكلية',Math.PI*r*(r+l),'m²',3]];},'V = ⅓·π·r²·h',{d:[2,'m'],h:[3,'m']});
SH('sphere','الكرة ونصف الكرة','sphere hemisphere volume',[['d','القطر','len','m',1]],v=>{const r=v.d/2;return [['حجم الكرة',4/3*Math.PI*r**3,'m³',4],['',4/3*Math.PI*r**3*1000,'L',1],['مساحة السطح',4*Math.PI*r*r,'m²',3],['حجم نصف الكرة',2/3*Math.PI*r**3,'m³',4]];},'V = (4/3)·π·r³',{d:[1,'m']});
SH('pyramid','الهرم','pyramid volume',[['a','طول القاعدة','len','m',4],['b','عرض القاعدة','len','m',4],['h','الارتفاع','len','m',3]],v=>[['الحجم',v.a*v.b*v.h/3,'m³',4]],'V = ⅓·A<sub>base</sub>·h',{a:[4,'m'],b:[4,'m'],h:[3,'m']});
SH('frustum','المخروط الناقص','frustum truncated cone volume',[['D','القطر الكبير','len','m',2],['d','القطر الصغير','len','m',1],['h','الارتفاع','len','m',1.5]],v=>{const R=v.D/2,r=v.d/2;return [['الحجم',Math.PI*v.h*(R*R+R*r+r*r)/3,'m³',4],['',Math.PI*v.h*(R*R+R*r+r*r)/3*1000,'L',0]];},'V = (π·h/3)·(R² + R·r + r²)',{D:[2,'m'],d:[1,'m'],h:[1.5,'m']});

// -- angles
add({id:'angleConv',c:'angles',n:'تحويل الزوايا والميل',e:'angle degree radian slope percent',i:[['x','القيمة','n','',30],SEL('u','الوحدة',[['deg','درجة'],['rad','راديان'],['grad','غراد'],['pct','ميل %']],'deg')],
 f:v=>{const d=v.u==='deg'?v.x:v.u==='rad'?v.x*180/Math.PI:v.u==='grad'?v.x*0.9:Math.atan(v.x/100)*180/Math.PI;const r=d*Math.PI/180;return [['درجة',d,'°',4],['راديان',r,'rad',5],['غراد',d/0.9,'grad',3],['ميل',Math.tan(r)*100,'%',3],['نسبة','1 : '+fx(1/Math.tan(r),2)],['sin / cos / tan',`${fx(Math.sin(r),4)} / ${fx(Math.cos(r),4)} / ${fx(Math.tan(r),4)}`]];},eq:'rad = deg × π/180 &nbsp;·&nbsp; slope% = tan(θ)×100',sym:'',ex:{x:[30,''],u:'deg'}});
add({id:'rightTri',c:'angles',n:'حل المثلث القائم',e:'right triangle solver trigonometry pythagoras',i:[SEL('m','المعلوم',[['ab','الضلعان القائمان a و b'],['cA','الوتر c والزاوية A'],['aA','الضلع a والزاوية A المقابلة']],'ab'),['a','الضلع a','len','m',3,{show:v=>v.m!=='cA'}],['b','الضلع b','len','m',4,{show:v=>v.m==='ab'}],['c','الوتر c','len','m',5,{show:v=>v.m==='cA'}],['A','الزاوية A','deg','°',30,{show:v=>v.m!=='ab'}]],
 f:v=>{let a,b,c,A;if(v.m==='ab'){a=v.a;b=v.b;c=Math.hypot(a,b);A=Math.atan2(a,b)*180/Math.PI;}else if(v.m==='cA'){c=v.c;A=v.A;a=c*Math.sin(A*Math.PI/180);b=c*Math.cos(A*Math.PI/180);}else{a=v.a;A=v.A;c=a/Math.sin(A*Math.PI/180);b=a/Math.tan(A*Math.PI/180);}
  return [['a',a,'m',4],['b',b,'m',4],['الوتر c',c,'m',4],['الزاوية A',A,'°',3],['الزاوية B',90-A,'°',3],['المساحة',a*b/2,'m²',4]];},eq:'c² = a² + b² &nbsp;·&nbsp; sin A = a/c &nbsp;·&nbsp; tan A = a/b',sym:'A الزاوية المقابلة للضلع a، والزاوية القائمة بين a و b.',ex:{m:'ab',a:[3,'m'],b:[4,'m']}});
add({id:'sci',c:'calc',n:'حاسبة علمية مع سجل',e:'scientific calculator',special:true});

const TOOL=Object.fromEntries(T.map(t=>[t.id,t]));

// ---------------------------------------------------------------- engine
let engTab='tools',engTool=null,engMeasure=null,engSearch='',engQuery='',engView=LS('sb57_view','guide'),engSpec=null,engFlow=null;
const engVals={};
function stateOf(t){if(!engVals[t.id]){const s={};for(const inp of t.i){s[inp[0]]=inp[2]==='sel'?{v:inp[4]}:{v:inp[4],u:inp[3]};}engVals[t.id]=s;}return engVals[t.id];}
function siValues(t){const s=stateOf(t),v={};for(const inp of t.i){const [k,,dim]=inp,x=s[k];if(dim==='sel'){v[k]=x.v;continue;}const n=x.v===''||x.v===null||x.v===undefined?NaN:Number(x.v);const f=U[dim]?.[x.u]??1;v[k]=n*f;}return v;}
function outsOf(t){try{return t.f(siValues(t));}catch(e){return [['خطأ',e.message]];}}
function outHtml(t){return outsOf(t).map(o=>`<div class="eo-row${o[0]?'':' sub'}"><span>${esc(o[0])}</span><b dir="ltr">${typeof o[1]==='string'&&o.length===2?`<span dir="auto">${esc(o[1])}</span>`:esc(fx(o[1],o[3]??3))+(o[2]?' <small>'+esc(o[2])+'</small>':'')}</b></div>`).join('');}
function inputHtml55(t,inp){const [k,l,dim,,,x={}]=inp,s=stateOf(t)[k],vv=siValues(t);if(x.show&&!x.show(vv))return '';
 if(dim==='sel')return `<div class="field"><label>${esc(l)}</label><select class="control" data-ein="${k}">${x.o.map(([val,lab])=>`<option value="${esc(val)}" ${String(val)===String(s.v)?'selected':''}>${esc(lab)}</option>`).join('')}</select></div>`;
 const units=Object.keys(U[dim]||{'':1});return `<div class="field"><label>${esc(l)}</label><div class="eng-in"><input class="control" type="number" inputmode="decimal" step="any" data-ein="${k}" value="${ok(Number(s.v))&&s.v!==''?esc(s.v):''}">${units.length>1?`<select class="control" data-eu="${k}">${units.map(u=>`<option ${u===s.u?'selected':''}>${esc(u)}</option>`).join('')}</select>`:units[0]?`<span class="eng-u">${esc(units[0])}</span>`:''}</div></div>`;}
function flowOf(){const f=engFlow&&(window.ENG57?.flows||[]).find(x=>x.id===engFlow.id);return f&&f.steps[engFlow.step]?f:null;}
function flowBar(t){const f=flowOf();if(!f||f.steps[engFlow.step][0]!==t.id)return '';const i=engFlow.step,n=f.steps.length;
 return `<div class="flow-bar"><div class="flow-h"><b>${f.i} ${esc(f.n)}</b><span class="chip">الخطوة ${i+1} من ${n}</span></div><div class="flow-dots">${f.steps.map((s,k)=>`<i class="${k<i?'done':k===i?'now':''}"></i>`).join('')}</div><p>${esc(f.steps[i][1])}</p><div class="form-footer"><button type="button" class="btn secondary small" data-x="flow-step" data-d="-1" ${i?'':'disabled'}>‹ السابق</button><button type="button" class="btn small" data-x="flow-step" data-d="1">${i<n-1?'التالي: '+esc(TOOL[f.steps[i+1][0]]?.n||'')+' ›':'✓ إنهاء المسار'}</button></div></div>`;}
function relOf(t){const G=window.ENG57;if(!G)return [];let ids=G.rel[t.id];if(!ids){ids=[];for(const s of G.specs)for(const tp of s.topics)if(tp.t.includes(t.id))ids.push(...tp.t);}return [...new Set(ids)].filter(id=>id!==t.id&&TOOL[id]).slice(0,6);}
function toolHtml(t){if(t.special)return sciHtml();const fav=LS('sb55_favs',[]).includes(t.id);
 return `<div class="eng-tool">${flowBar(t)}<div class="eng-tool-h"><button type="button" class="btn ghost small" data-x="eng-back">‹ رجوع</button><div><h3>${esc(t.n)}</h3><small dir="ltr">${esc(t.e.split(' ').slice(0,4).join(' '))}</small></div><button type="button" class="btn ghost small" data-x="eng-fav" data-id="${t.id}">${fav?'★':'☆'}</button></div>
 ${window.ENG57?.when[t.id]?`<div class="eng-when"><b>💡 متى تستعملها</b><span>${esc(window.ENG57.when[t.id])}</span></div>`:''}<div class="fx">${t.eq}</div>
 <div class="form-grid eng-inputs" id="engInputs">${t.i.map(inp=>inputHtml55(t,inp)).join('')}</div>
 <div class="eng-out" id="engOut">${outHtml(t)}</div>
 ${t.note?`<div class="notice" style="margin-top:10px">${esc(t.note)}</div>`:''}
 <div class="form-footer"><button type="button" class="btn secondary small" data-x="eng-example">📝 عبّي المثال</button><button type="button" class="btn secondary small" data-x="eng-save">💾 حفظ</button><button type="button" class="btn secondary small" data-x="eng-copy">📋 نسخ النتيجة</button></div>
 ${t.sym?`<details class="eng-sym"><summary>شرح الرموز وحدود الاستخدام</summary><div>${t.sym}</div></details>`:''}${(r=>r.length?`<div class="eng-rel"><b>🔗 أدوات قريبة</b><div class="filter-row">${r.map(id=>`<button type="button" class="filter-chip" data-x="eng-open" data-id="${id}">${esc(TOOL[id].n)}</button>`).join('')}</div></div>`:'')(relOf(t))}</div>`;}
function refreshTool(full){const t=TOOL[engTool];if(!t)return;if(full){const box=$('#engInputs');if(box)box.innerHTML=t.i.map(inp=>inputHtml55(t,inp)).join('');}const o=$('#engOut');if(o)o.innerHTML=outHtml(t);}
function resultText(t){const s=stateOf(t);return `${t.n}\n— المدخلات —\n`+t.i.map(inp=>{const x=s[inp[0]];if(inp[2]==='sel')return `${inp[1]}: ${inp[5].o.find(o=>String(o[0])===String(x.v))?.[1]||x.v}`;return `${inp[1]}: ${x.v} ${x.u||''}`;}).join('\n')+'\n— النتائج —\n'+outsOf(t).map(o=>`${o[0]||'↳'}: ${typeof o[1]==='string'&&o.length===2?o[1]:fx(o[1],o[3]??3)+' '+(o[2]||'')}`).join('\n');}
function saveCalc(t){const list=LS('sb55_calcs',[]);list.unshift({id:uid(),tool:t.id,at:Date.now(),vals:JSON.parse(JSON.stringify(stateOf(t))),text:resultText(t)});SS('sb55_calcs',list.slice(0,100));toast('💾 انحفظ بـ «حساباتي»');}
async function copyText(s){try{await navigator.clipboard.writeText(s);toast('📋 تم النسخ');}catch{toast('تعذر النسخ',true);}}

// ---------------------------------------------------------------- smart calculator: «مضخة 25 م3 بالساعة ورفع 35 متر»
function numBefore(s,re){const m=s.match(new RegExp('(\\d+(?:[.,]\\d+)?)\\s*(?:'+re+')','i'));return m?Number(m[1].replace(',','.')):NaN;}
function smartSolve(q){const s=String(q||'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');const set=(id,vals)=>{const t=TOOL[id],st=stateOf(t);for(const [k,v] of Object.entries(vals))if(ok(v[0]))st[k]={v:v[0],u:v[1]};return id;};
 if(/مضخ|pump/i.test(s)){const Q=numBefore(s,'م3|م³|متر مكعب|m3|m³'),H=numBefore(s,'متر(?!\\s*مكعب)|م(?![3³])|m(?![3³])'),e=numBefore(s,'%');return set('pumpPower',{Q:[Q,'m³/h'],H:[H,'m'],eta:[e,'%']});}
 if(/هبوط|voltage drop/i.test(s)){return set('vdrop',{I:[numBefore(s,'أمبير|امبير|A\\b'),'A'],L:[numBefore(s,'متر|م\\b|m\\b'),'m']});}
 if(/تيار|أمبير|امبير|current/i.test(s)&&/محرك|موتور|motor|kw|كيلو|حصان/i.test(s)){const kw=numBefore(s,'kw|كيلوواط|كيلو واط'),hp=numBefore(s,'حصان|hp');return set('motorI',ok(kw)?{P:[kw,'kW']}:{P:[hp,'hp']});}
 if(/طن|tr\b|btu/i.test(s)){const tr=numBefore(s,'طن|tr'),btu=numBefore(s,'btu');return set('convTR',ok(tr)?{q:[tr,'TR']}:{q:[btu,'BTU/h']});}
 if(/خزان|tank/i.test(s))return set('tank',{});
 if(/وزن|weight/i.test(s)&&/صفيح|plate|حديد|قضيب|انبوب|أنبوب/i.test(s))return set('weight',{t:[numBefore(s,'ملم|mm'),'mm']});
 if(/cfm|هواء|دكت|duct/i.test(s))return 'airflow';
 if(/عزم|torque|rpm|دورة/i.test(s)){const kw=numBefore(s,'kw|كيلوواط'),n=numBefore(s,'rpm|دورة');return set('torque',{P:[kw,'kW'],N:[n,'rpm']});}
 if(/خرسان|concrete/i.test(s))return 'concrete';if(/طابوق|بلوك|brick/i.test(s))return 'bricks';if(/صبغ|طلاء|paint/i.test(s))return 'paint';
 if(/ضغط|pressure/i.test(s)&&/عمود|ارتفاع/.test(s))return set('hydro',{h:[numBefore(s,'متر|م\\b|m\\b'),'m']});
 if(/حمل|تكييف|مكيف/i.test(s)){const A=numBefore(s,'م2|م²|متر مربع|m2');return set('coolLoad',{A:[A,'m²']});}
 return null;}
function searchTools(q){const n=normalizeSearch(q);return T.filter(t=>normalizeSearch(t.n+' '+t.e).includes(n));}

// ---------------------------------------------------------------- scientific calculator
let sciDeg=true;
function sciHtml(){const hist=LS('sb55_sci',[]);return `<div class="eng-tool"><div class="eng-tool-h"><button type="button" class="btn ghost small" data-x="eng-back">‹ رجوع</button><div><h3>🧮 حاسبة علمية</h3><small>sin cos tan sqrt ln log ^ pi e</small></div><button type="button" class="btn ghost small" data-x="sci-deg">${sciDeg?'DEG':'RAD'}</button></div>
 <input id="sciIn" class="control sci-in" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="مثال: 2*sin(30)+sqrt(16)">
 <div class="sci-res" id="sciRes" dir="ltr">0</div>
 <div class="sci-keys">${['7','8','9','/','sin(','4','5','6','*','cos(','1','2','3','-','tan(','0','.','(',')','+','sqrt(','^','pi','e','ln(','⌫','C','=','log(','abs('].map(k=>`<button type="button" data-x="sci-key" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
 <div class="sec-h">السجل</div><div class="sci-hist">${hist.map(h=>`<div data-x="sci-reuse" data-e="${esc(h.e)}"><span dir="ltr">${esc(h.e)}</span><b dir="ltr">= ${esc(h.r)}</b></div>`).join('')||'<p class="hint">ماكو عمليات بعد.</p>'}</div></div>`;}
function sciEval(expr){let s=String(expr||'');if(sciDeg)s=s.replace(/\b(sin|cos|tan)\s*\(/gi,'$1(pi/180*');const f=compileExpr(s);return f(0);}

// ---------------------------------------------------------------- measuring tools (sensors)
let sens={stop:[]};
function stopSensors(){for(const fn of sens.stop)try{fn();}catch{}sens.stop=[];}
const MEASURES=[['level','🫧','ميزان الماء والزوايا','Bubble level · Inclinometer'],['compass','🧭','البوصلة واتجاه القبلة','Compass · Qibla'],['sound','🔊','مقياس شدة الصوت','Sound level meter (dB)'],['speed','🚗','عدّاد السرعة و GPS','Speedometer · Coordinates'],['stopwatch','⏱️','ساعة الإيقاف','Stopwatch · Laps'],...(window.ENG57?.measures||[])];
function measureHtml(){if(!engMeasure)return `<div class="tool-grid">${MEASURES.map(([id,i,n,e])=>`<div class="tool-card" role="button" tabindex="0" data-x="eng-measure" data-id="${id}"><span class="tc-i">${i}</span><b>${n}</b><small dir="ltr">${e}</small></div>`).join('')}</div><p class="hint" style="margin-top:10px">⚠️ قياسات الموبايل تقريبية: الصوت يحتاج معايرة، والميل يعتمد على حساس التلفون، والسرعة على دقة GPS.</p>`;
 if(window.ENG57?.isMeasure(engMeasure))return window.ENG57.measureHtml(engMeasure);
 const back='<div class="eng-tool-h"><button type="button" class="btn ghost small" data-x="eng-back">‹ رجوع</button>';
 if(engMeasure==='level')return `<div class="eng-tool">${back}<div><h3>🫧 ميزان الماء</h3><small>حط التلفون على السطح</small></div><button type="button" class="btn ghost small" data-x="lvl-zero">معايرة 0</button></div><div class="lvl-box"><div class="lvl-ring"><div class="lvl-cross"></div><div class="lvl-bubble" id="lvlB"></div></div></div><div class="lvl-read"><div><span>يمين/يسار</span><b id="lvlX" dir="ltr">—</b></div><div><span>أمام/خلف</span><b id="lvlY" dir="ltr">—</b></div><div><span>الميل</span><b id="lvlP" dir="ltr">—</b></div></div><p class="hint" id="lvlMsg" style="text-align:center">حرّك التلفون…</p></div>`;
 if(engMeasure==='compass')return `<div class="eng-tool">${back}<div><h3>🧭 البوصلة</h3><small>ابعد التلفون عن الحديد والمغناطيس</small></div><span></span></div><div class="cmp-box"><div class="cmp-rose" id="cmpRose"><span class="n">ش</span><span class="e">شر</span><span class="s">ج</span><span class="w">غ</span><i class="cmp-qibla" id="cmpQ">🕋</i></div><div class="cmp-needle"></div></div><div class="lvl-read"><div><span>الاتجاه</span><b id="cmpH" dir="ltr">—</b></div><div><span>القبلة</span><b id="cmpQb" dir="ltr">—</b></div></div><p class="hint" id="cmpMsg" style="text-align:center">إذا الأرقام غير مستقرة، حرّك التلفون بشكل رقم 8 للمعايرة.</p></div>`;
 if(engMeasure==='sound')return `<div class="eng-tool">${back}<div><h3>🔊 شدة الصوت</h3><small>تقريبي · dB(A) غير معاير</small></div><span></span></div><div class="db-big" id="dbNow" dir="ltr">—</div><div class="db-bar"><i id="dbBar"></i></div><div class="lvl-read"><div><span>الأدنى</span><b id="dbMin" dir="ltr">—</b></div><div><span>المعدل</span><b id="dbAvg" dir="ltr">—</b></div><div><span>الأعلى</span><b id="dbMax" dir="ltr">—</b></div></div><p class="hint" id="dbTxt" style="text-align:center"></p><div class="field"><label>المعايرة (إزاحة dB)</label><input type="range" id="dbCal" min="60" max="130" value="${LS('sb55_dbcal',100)}" style="width:100%"><small class="hint">قارن مع جهاز قياس معروف وحرّك الشريط حتى تتطابق القراءة.</small></div><div class="form-footer"><button type="button" class="btn secondary small" data-x="db-reset">↺ تصفير</button></div></div>`;
 if(engMeasure==='speed')return `<div class="eng-tool">${back}<div><h3>🚗 عدّاد السرعة</h3><small>GPS · يحتاج سماح الموقع</small></div><span></span></div><div class="spd-big"><b id="spdNow" dir="ltr">0</b><small>كم/س</small></div><div class="lvl-read"><div><span>الأعلى</span><b id="spdMax" dir="ltr">0</b></div><div><span>المعدل</span><b id="spdAvg" dir="ltr">0</b></div><div><span>المسافة</span><b id="spdDist" dir="ltr">0 km</b></div></div><div class="gps-box" id="gpsBox" dir="ltr">جاري تحديد الموقع…</div><div class="form-footer"><button type="button" class="btn secondary small" data-x="spd-reset">↺ تصفير</button><button type="button" class="btn secondary small" data-x="gps-copy">📋 نسخ الإحداثيات</button><button type="button" class="btn ghost small" data-x="gps-map">🗺️ خريطة</button></div></div>`;
 if(engMeasure==='stopwatch')return `<div class="eng-tool">${back}<div><h3>⏱️ ساعة الإيقاف</h3><small>لقياس زمن الدورات والاختبارات</small></div><span></span></div><div class="sw-big" id="swNow" dir="ltr">00:00.00</div><div class="form-footer" style="justify-content:center"><button type="button" class="btn" data-x="sw-start" id="swBtn">▶ بدء</button><button type="button" class="btn secondary" data-x="sw-lap">⏲ دورة</button><button type="button" class="btn ghost" data-x="sw-reset">↺</button></div><div class="sw-laps" id="swLaps"></div></div>`;
 return '';}
function startMeasure(){stopSensors();const id=engMeasure;
 if(window.ENG57?.isMeasure(id)){window.ENG57.start(id,sens);return;}
 if(id==='level'){let off=LS('sb55_lvl0',{x:0,y:0}),got=false;const h=e=>{if(e.beta==null)return;got=true;const x=(e.gamma||0)-off.x,y=(e.beta||0)-off.y;sens.last={x:e.gamma||0,y:e.beta||0};const b=$('#lvlB');if(!b)return;const cx=Math.max(-1,Math.min(1,x/30)),cy=Math.max(-1,Math.min(1,y/30));b.style.transform=`translate(${-cx*70}px,${-cy*70}px)`;const lev=Math.abs(x)<0.5&&Math.abs(y)<0.5;b.classList.toggle('ok',lev);
  $('#lvlX').textContent=x.toFixed(1)+'°';$('#lvlY').textContent=y.toFixed(1)+'°';const tilt=Math.max(Math.abs(x),Math.abs(y));$('#lvlP').textContent=(Math.tan(tilt*Math.PI/180)*100).toFixed(1)+'%';$('#lvlMsg').textContent=lev?'✅ مستوي':'';};
  window.addEventListener('deviceorientation',h);sens.stop.push(()=>window.removeEventListener('deviceorientation',h));sens.setZero=()=>{if(sens.last){off=sens.last;SS('sb55_lvl0',off);toast('تمت المعايرة على الوضع الحالي');}};
  setTimeout(()=>{if(!got&&$('#lvlMsg'))$('#lvlMsg').textContent='⚠️ حساس الميل غير متوفر هنا (جرّب داخل التطبيق على التلفون).';},2500);}
 if(id==='compass'){let got=false;const city=[32.0,44.336];const qib=(()=>{const [la,lo]=city,φ1=la*Math.PI/180,φ2=21.4225*Math.PI/180,dλ=(39.8262-lo)*Math.PI/180;return (Math.atan2(Math.sin(dλ)*Math.cos(φ2),Math.cos(φ1)*Math.sin(φ2)-Math.sin(φ1)*Math.cos(φ2)*Math.cos(dλ))*180/Math.PI+360)%360;})();
  const dirs=['ش','ش.شر','شر','ج.شر','ج','ج.غ','غ','ش.غ'];
  const h=e=>{let hd=e.webkitCompassHeading!=null?e.webkitCompassHeading:(e.absolute||e.type==='deviceorientationabsolute')&&e.alpha!=null?(360-e.alpha)%360:null;if(hd==null)return;got=true;const r=$('#cmpRose');if(!r)return;r.style.transform=`rotate(${-hd}deg)`;$('#cmpQ').style.transform=`rotate(${qib}deg) translateY(-112px) rotate(${-qib}deg)`;
   $('#cmpH').textContent=Math.round(hd)+'° '+dirs[Math.round(hd/45)%8];$('#cmpQb').textContent=Math.round(qib)+'°'+(Math.abs(((hd-qib+540)%360)-180)<5?' ✅':'');};
  const ev='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation';window.addEventListener(ev,h);sens.stop.push(()=>window.removeEventListener(ev,h));
  setTimeout(()=>{if(!got&&$('#cmpMsg'))$('#cmpMsg').textContent='⚠️ البوصلة غير متوفرة هنا (تحتاج حساس مغناطيسي، جرّب على التلفون).';},2500);}
 if(id==='sound'){(async()=>{try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});const ac=new (window.AudioContext||window.webkitAudioContext)();const src=ac.createMediaStreamSource(st),an=ac.createAnalyser();an.fftSize=2048;src.connect(an);const buf=new Float32Array(an.fftSize);let raf=0,min=Infinity,max=-Infinity,sum=0,n=0;
   sens.dbReset=()=>{min=Infinity;max=-Infinity;sum=0;n=0;};
   const loop=()=>{an.getFloatTimeDomainData(buf);let s=0;for(const x of buf)s+=x*x;const rms=Math.sqrt(s/buf.length);const cal=Number($('#dbCal')?.value)||100;const db=Math.max(0,20*Math.log10(rms||1e-9)+cal);min=Math.min(min,db);max=Math.max(max,db);sum+=Math.pow(10,db/10);n++;
    const set=(i,t)=>{const e=$(i);if(e)e.textContent=t;};set('#dbNow',db.toFixed(0)+' dB');set('#dbMin',min.toFixed(0));set('#dbMax',max.toFixed(0));set('#dbAvg',(10*Math.log10(sum/n)).toFixed(0));const bar=$('#dbBar');if(bar){bar.style.width=Math.min(100,db/120*100)+'%';bar.style.background=db>85?'#ff7d8a':db>70?'#f5c26b':'#4fd69c';}
    set('#dbTxt',db<30?'هادئ جداً (همس)':db<50?'هادئ (مكتب هادئ)':db<65?'محادثة عادية':db<80?'ضجيج (شارع مزدحم)':db<90?'⚠️ مرتفع: التعرض الطويل يضر السمع':'❌ خطر على السمع');raf=requestAnimationFrame(loop);};loop();
   sens.stop.push(()=>{cancelAnimationFrame(raf);st.getTracks().forEach(t=>t.stop());ac.close();});}catch(e){const t=$('#dbTxt');if(t)t.textContent='⚠️ ما گدرت أفتح المايكروفون: '+(e.message||e);}})();}
 if(id==='speed'){if(!navigator.geolocation){$('#gpsBox').textContent='الموقع غير مدعوم';return;}let last=null,dist=0,max=0,t0=Date.now(),moving=0;
  sens.spdReset=()=>{dist=0;max=0;t0=Date.now();moving=0;last=null;};
  const w=navigator.geolocation.watchPosition(p=>{const c=p.coords;let sp=c.speed;if(last){const d=hav(last.c,c),dt=(p.timestamp-last.t)/1000;if(c.accuracy<35&&d>Math.max(2,c.accuracy/4)){dist+=d;}if((sp==null||isNaN(sp))&&dt>0)sp=d/dt;}last={c,t:p.timestamp};
   const kmh=Math.max(0,(sp||0)*3.6);max=Math.max(max,kmh);if(kmh>3)moving+=1;const el=s=>$(s);if(!el('#spdNow'))return;el('#spdNow').textContent=kmh.toFixed(0);el('#spdMax').textContent=max.toFixed(0);el('#spdDist').textContent=(dist/1000).toFixed(2)+' km';el('#spdAvg').textContent=(dist/1000/((Date.now()-t0)/3.6e6)||0).toFixed(0);
   sens.pos=c;el('#gpsBox').innerHTML=`${c.latitude.toFixed(6)}, ${c.longitude.toFixed(6)}<br><small>الدقة ±${Math.round(c.accuracy)} م${c.altitude!=null?' · الارتفاع '+Math.round(c.altitude)+' م':''}</small>`;},
   e=>{const b=$('#gpsBox');if(b)b.textContent='⚠️ '+(e.code===1?'ما انسمح بالموقع. فعّله من إعدادات التطبيق.':'تعذر تحديد الموقع: '+e.message);},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
  sens.stop.push(()=>navigator.geolocation.clearWatch(w));}
 if(id==='stopwatch'){const s=sens.sw||(sens.sw={run:false,acc:0,t0:0,laps:[]});let raf=0;const fmt=ms=>{const m=Math.floor(ms/60000),sec=Math.floor(ms/1000)%60,cs=Math.floor(ms/10)%100;return String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')+'.'+String(cs).padStart(2,'0');};
  const now=()=>s.acc+(s.run?Date.now()-s.t0:0);const tick=()=>{const e=$('#swNow');if(e)e.textContent=fmt(now());raf=requestAnimationFrame(tick);};tick();
  const paint=()=>{const b=$('#swBtn');if(b)b.textContent=s.run?'⏸ إيقاف':'▶ بدء';const l=$('#swLaps');if(l)l.innerHTML=s.laps.map((x,i)=>`<div><span>دورة ${s.laps.length-i}</span><b dir="ltr">${fmt(x)}</b></div>`).join('');};paint();
  sens.sw.toggle=()=>{if(s.run){s.acc+=Date.now()-s.t0;s.run=false;}else{s.t0=Date.now();s.run=true;}paint();};sens.sw.lap=()=>{if(s.run||s.acc){s.laps.unshift(now());paint();}};sens.sw.reset=()=>{s.run=false;s.acc=0;s.laps=[];paint();};
  sens.stop.push(()=>cancelAnimationFrame(raf));}}
function hav(a,b){const R=6371000,t=x=>x*Math.PI/180,dφ=t(b.latitude-a.latitude),dλ=t(b.longitude-a.longitude);const h=Math.sin(dφ/2)**2+Math.cos(t(a.latitude))*Math.cos(t(b.latitude))*Math.sin(dλ/2)**2;return 2*R*Math.asin(Math.sqrt(h));}

// ---------------------------------------------------------------- QR
let qrText='',qrType='text',qrScans=LS('sb55_scans',[]);
function qrBuild(){const v=k=>($('#qr_'+k)?.value||'').trim();if(qrType==='wifi')return `WIFI:T:${v('enc')||'WPA'};S:${v('ssid').replace(/([\\;,:"])/g,'\\$1')};P:${v('pass').replace(/([\\;,:"])/g,'\\$1')};;`;if(qrType==='tel')return v('tel')?'tel:'+v('tel'):'';if(qrType==='wa')return v('tel')?'https://wa.me/'+v('tel').replace(/\D/g,'').replace(/^0/,'964'):'';if(qrType==='vcard')return v('name')?`BEGIN:VCARD\nVERSION:3.0\nFN:${v('name')}\nTEL:${v('tel')}\nEMAIL:${v('mail')}\nORG:${v('org')}\nEND:VCARD`:'';return v('text');}
function qrSvg(txt){if(!window.qrcode)return '<p class="hint">مكتبة QR غير محمّلة.</p>';try{qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const q=qrcode(0,'M');q.addData(txt);q.make();return q.createSvgTag(6,4);}catch(e){return '<p class="hint">النص طويل جداً لرمز QR.</p>';}}
function qrHtml(){const f=(k,l,ph='',type='text')=>`<div class="field"><label>${l}</label><input class="control" id="qr_${k}" type="${type}" placeholder="${ph}" ${['tel','mail','ssid','pass'].includes(k)?'dir="ltr"':''}></div>`;
 const fields={text:f('text','النص أو الرابط','https://…'),wifi:f('ssid','اسم الشبكة (SSID)')+f('pass','كلمة السر')+`<div class="field"><label>التشفير</label><select class="control" id="qr_enc"><option>WPA</option><option>WEP</option><option value="nopass">بدون</option></select></div>`,tel:f('tel','رقم الهاتف','07xxxxxxxxx','tel'),wa:f('tel','رقم واتساب','07xxxxxxxxx','tel'),vcard:f('name','الاسم')+f('tel','الهاتف','','tel')+f('mail','الإيميل','','email')+f('org','الشركة')};
 return `<section class="panel toned" style="--tone:#22d3ee"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">📷</span>مسح QR / باركود</h2><button type="button" class="btn" data-x="qr-scan">📷 امسح الآن</button></div><div id="qrScanRes">${qrScans.slice(0,6).map(s=>scanRow(s)).join('')||'<p class="hint">يستعمل ماسح Google (بدون صلاحية كاميرا للتطبيق).</p>'}</div></section>
 <section class="panel toned" style="--tone:#a78bfa;margin-top:12px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🔳</span>إنشاء رمز QR</h2></div><div class="filter-row">${[['text','نص / رابط'],['wifi','واي فاي'],['tel','هاتف'],['wa','واتساب'],['vcard','بطاقة اتصال']].map(([k,n])=>`<button type="button" class="filter-chip ${qrType===k?'active':''}" data-x="qr-type" data-v="${k}">${n}</button>`).join('')}</div><div class="form-grid" id="qrFields">${fields[qrType]}</div><div class="qr-out" id="qrOut"><p class="hint">اكتب حتى يطلع الرمز.</p></div><div class="form-footer"><button type="button" class="btn secondary small" data-x="qr-save">⬇️ حفظ صورة PNG</button></div></section>`;}
function scanRow(s){const url=/^https?:\/\//i.test(s.text);const wifi=s.text.match(/^WIFI:.*?S:([^;]*);.*?P:([^;]*);/i);return `<div class="scan-row"><div dir="auto">${esc(s.text.slice(0,300))}</div><small>${esc(new Date(s.at).toLocaleString('ar-IQ'))}</small><div class="form-footer" style="margin-top:6px">${url?`<button type="button" class="btn small secondary" data-open-url="${esc(s.text)}">↗ فتح</button>`:''}${wifi?`<button type="button" class="btn small secondary" data-x="copy-txt" data-t="${esc(wifi[2])}">📋 كلمة سر الواي فاي</button>`:''}<button type="button" class="btn small ghost" data-x="copy-txt" data-t="${esc(s.text)}">📋 نسخ</button></div></div>`;}
async function qrPng(){const svg=$('#qrOut svg');if(!svg){toast('اكتب نص أولاً',true);return;}const xml=new XMLSerializer().serializeToString(svg),img=new Image();img.src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(xml)));await img.decode();const c=document.createElement('canvas');c.width=c.height=720;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,720,720);g.imageSmoothingEnabled=false;g.drawImage(img,0,0,720,720);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));const name='QR_'+Date.now()+'.png';const FS=nativePlugin('Filesystem');
 if(FS){const data=bytesToB64(await blob.arrayBuffer());let dir='DOCUMENTS';try{await FS.writeFile({path:'SecondBrain/'+name,data,directory:dir,recursive:true});}catch{dir='CACHE';await FS.writeFile({path:'SecondBrain/'+name,data,directory:dir,recursive:true});}toast('انحفظ الرمز بـ '+(dir==='DOCUMENTS'?'Documents/SecondBrain':'ذاكرة التطبيق'));const FO=nativePlugin('FileOpener');if(FO){const {uri}=await FS.getUri({path:'SecondBrain/'+name,directory:dir});FO.open({filePath:uri,contentType:'image/png',openWithDefault:false}).catch(()=>{});}}
 else{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);}}

// ---------------------------------------------------------------- internet speed + references + history
function speedHtml(){const c=navigator.connection||{};return `<section class="panel toned" style="--tone:#e50914"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🌐</span>قياس سرعة الانترنت</h2></div><p class="hint">يفتح موقع FAST.com (من Netflix) بمتصفح داخل التطبيق ويبدي القياس تلقائياً. اضغط «More info» هناك حتى تشوف سرعة الرفع والـ Ping.</p><div class="form-footer"><button type="button" class="btn" data-open-url="https://fast.com/">▶ افتح FAST.com وابدأ القياس</button></div>${c.effectiveType?`<div class="lvl-read" style="margin-top:12px"><div><span>نوع الاتصال</span><b dir="ltr">${esc(String(c.effectiveType).toUpperCase())}</b></div><div><span>تقدير السرعة</span><b dir="ltr">${c.downlink?esc(c.downlink)+' Mbps':'—'}</b></div><div><span>زمن الاستجابة</span><b dir="ltr">${c.rtt!=null?esc(c.rtt)+' ms':'—'}</b></div></div><p class="hint">التقدير أعلاه من النظام وتقريبي جداً؛ القياس الحقيقي من FAST.com.</p>`:''}</section>`;}
const tbl=(head,rows)=>`<div class="ref-tbl"><table class="mt"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
function refsHtml(){return `<details class="lesson" open><summary>🧱 خواص المواد</summary><div class="lesson-body">${tbl(['المادة','الكثافة kg/m³','التمدد ×10⁻⁶/°C','E (GPa)'],Object.values(MAT).map(m=>[m[0],m[1],(m[2]*1e6).toFixed(1),m[3]]))}</div></details>
 <details class="lesson"><summary>🔩 أبعاد الأنابيب (Sch 40)</summary><div class="lesson-body">${tbl(['NPS','DN','القطر الخارجي mm','الداخلي mm'],PIPES.map(p=>[p[0],p[1],p[2],p[3]]))}<p class="hint">ASME B36.10 · Schedule 40</p></div></details>
 <details class="lesson"><summary>🏗️ حديد التسليح</summary><div class="lesson-body">${tbl(['القطر mm','kg/m','قضيب 12 م (kg)'],[8,10,12,14,16,18,20,22,25,28,32].map(d=>[d,(d*d/162).toFixed(3),(d*d/162*12).toFixed(2)]))}</div></details>
 <details class="lesson"><summary>💧 خواص الماء حسب الحرارة</summary><div class="lesson-body">${tbl(['°C','الكثافة kg/m³','اللزوجة الكينماتيكية mm²/s'],WATER.map(w=>[w[0],w[1],w[2]]))}</div></details>
 <details class="lesson"><summary>🧪 خشونة الأنابيب</summary><div class="lesson-body">${tbl(['المادة','ε (mm)'],Object.values(ROUGH).map(r=>[r[0],r[1]]))}</div></details>
 <details class="lesson"><summary>⚙️ مقاسات المحركات القياسية (kW)</summary><div class="lesson-body"><p dir="ltr" style="line-height:2">${MOTORS.join(' · ')}</p></div></details>
 <details class="lesson"><summary>❄️ قواعد سريعة للتكييف</summary><div class="lesson-body"><ul><li>1 طن تبريد = 12,000 BTU/h = 3.517 kW</li><li>هواء التكييف ≈ 400 CFM لكل طن</li><li>ماء مبرّد ≈ 2.4 GPM لكل طن عند ΔT = 10 °F</li><li>COP جيد للمكيفات الحديثة ≥ 3، والإنفرتر أعلى</li><li>كل 10 م ماء ≈ 1 bar ≈ 14.5 psi</li></ul></div></details>`;}
function histHtml(){const l=LS('sb55_calcs',[]);return l.length?l.map(h=>`<div class="hist-row"><div><b>${esc(TOOL[h.tool]?.n||h.tool)}</b><small>${esc(new Date(h.at).toLocaleString('ar-IQ'))}</small><pre dir="auto">${esc(h.text.split('— النتائج —')[1]||'').trim().slice(0,240)}</pre></div><div class="entry-actions"><button type="button" class="btn small secondary" data-x="hist-open" data-id="${esc(h.id)}">فتح</button><button type="button" class="btn small ghost" data-x="copy-txt" data-t="${esc(h.text)}">📋</button><button type="button" class="btn small danger" data-x="hist-del" data-id="${esc(h.id)}">✕</button></div></div>`).join(''):emptyHtml('احفظ أي حساب بزر «💾 حفظ» ويطلع هنا.');}

// ---------------------------------------------------------------- engineering page
const ENG_TABS=[['tools','🧰','الأدوات'],['measure','📏','القياس'],['qr','🔳','QR'],['speed','🌐','سرعة النت'],['refs','📚','المراجع'],['hist','🕘','حساباتي']];
function toolCard(t){return `<div class="tool-card" role="button" tabindex="0" data-x="eng-open" data-id="${t.id}"><b>${esc(t.n)}</b><small dir="ltr">${esc(t.e.split(' ').slice(0,3).join(' '))}</small></div>`;}
function guideCard(id){const t=TOOL[id];if(!t)return '';return `<div class="g-tool" role="button" tabindex="0" data-x="eng-open" data-id="${id}"><b>${esc(t.n)}</b><span>${esc(window.ENG57.when[id]||t.e)}</span><i>‹</i></div>`;}
function guideHtml(){const G=window.ENG57,favs=LS('sb55_favs',[]).map(id=>TOOL[id]).filter(Boolean);
 if(engSpec){const s=G.specs.find(x=>x.id===engSpec);if(s)return `<div class="g-crumb"><button type="button" class="btn ghost small" data-x="eng-spec" data-id="">‹ التخصصات</button><b>${s.i} ${esc(s.n)}</b></div>${s.topics.map((tp,i)=>`<details class="lesson g-topic" ${i<2?'open':''}><summary><span class="ls-n">${i+1}</span><span class="g-tn"><b>${esc(tp.n)}</b><small>${esc(tp.q)}</small></span><span class="chip">${tp.t.length}</span></summary><div class="lesson-body">${tp.t.map(guideCard).join('')}</div></details>`).join('')}`;engSpec=null;}
 return `<div class="sec-h" style="margin-top:6px">🧭 بأي مجال شغلتك؟</div><div class="g-specs">${G.specs.map(s=>`<div class="g-spec" role="button" tabindex="0" data-x="eng-spec" data-id="${s.id}"><span class="g-ico">${s.i}</span><b>${esc(s.n)}</b><small>${esc(s.d)}</small><em>${s.topics.reduce((n,tp)=>n+tp.t.length,0)} أداة · ${s.topics.length} مواضيع</em></div>`).join('')}</div>
 <div class="sec-h">🛠️ مسارات عمل خطوة بخطوة</div><div class="g-flows">${G.flows.map(f=>`<div class="g-flow" role="button" tabindex="0" data-x="eng-flow" data-id="${f.id}"><span class="g-ico">${f.i}</span><div><b>${esc(f.n)}</b><small>${esc(f.d)} · ${f.steps.length} خطوات</small></div><i>‹</i></div>`).join('')}</div>
 ${favs.length?`<div class="sec-h">⭐ المفضلة</div><div class="tool-grid">${favs.map(toolCard).join('')}</div>`:''}<p class="hint" style="margin-top:12px">اختر المجال، وبعدها الموضوع، وتطلعلك الأدوات ويا شرح «متى تستعملها». المسارات تمشّيك من أداة للثانية بالترتيب الصحيح.</p>`;}
function toolsHtml(){if(engSearch){const r=searchTools(engSearch);return r.length?`<div class="tool-grid">${r.map(toolCard).join('')}</div>`:emptyHtml('ما لگيت أداة بهالاسم');}
 const sw=window.ENG57?`<div class="filter-row g-switch"><button type="button" class="filter-chip ${engView==='guide'?'active':''}" data-x="eng-view" data-v="guide">🧭 الدليل</button><button type="button" class="filter-chip ${engView==='all'?'active':''}" data-x="eng-view" data-v="all">▦ كل الأدوات</button></div>`:'';
 if(sw&&engView==='guide')return sw+guideHtml();
 const favs=LS('sb55_favs',[]).map(id=>TOOL[id]).filter(Boolean);
 return sw+(favs.length?`<div class="sec-h">⭐ المفضلة</div><div class="tool-grid">${favs.map(toolCard).join('')}</div>`:'')+CATS.map(([c,i,n])=>`<div class="sec-h">${i} ${n}</div><div class="tool-grid">${T.filter(t=>t.c===c).map(toolCard).join('')}</div>`).join('')+`<div class="sec-h">🔁 تحويلات أكثر</div><div class="tool-grid"><div class="tool-card" role="button" data-action="navigate" data-target="converter"><b>المحوّل الشامل</b><small>15 فئة وحدات</small></div></div>`;}
function engHtml(){if(engTool&&TOOL[engTool])return `<div class="page-panel">${toolHtml(TOOL[engTool])}</div>`;
 let body='';if(engTab==='tools')body=toolsHtml();else if(engTab==='measure')body=measureHtml();else if(engTab==='qr')body=qrHtml();else if(engTab==='speed')body=speedHtml();else if(engTab==='refs')body=refsHtml();else body=histHtml();
 if(engTab==='measure'&&engMeasure)return `<div class="page-panel">${body}</div>`;
 return `<div class="page-panel"><div class="eng-hero"><div class="eng-title">🧰 حقيبتي الهندسية <small dir="ltr">Engineering Toolbox</small></div>
 <div class="eng-ask"><input class="control" id="engAsk" placeholder="اكتب المسألة: مضخة 25 م3 بالساعة ورفع 35 متر" value="${esc(engQuery)}"><button type="button" class="btn" data-x="eng-ask">🧠 حل</button></div>
 <input class="control" id="engSearch" placeholder="🔎 ابحث عن أداة: TR، CFM، مضخة، هبوط جهد، خرسانة…" value="${esc(engSearch)}" style="margin-top:8px"></div>
 <div class="subtabs" role="tablist">${ENG_TABS.map(([id,i,n])=>`<button type="button" role="tab" class="subtab ${engTab===id?'active':''}" data-x="eng-tab" data-v="${id}">${i} ${n}</button>`).join('')}</div><div id="engBody">${body}</div></div>`;}

// ---------------------------------------------------------------- languages page
let langTab='en',enHide=false,arTopicShift=0;
const dayN=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);};
const todays=(arr,n,shift=0)=>arr.length?Array.from({length:Math.min(n,arr.length)},(_,i)=>arr[((dayN()+shift)*n+i)%arr.length]):[];
function enHtml(){const learned=new Set(LS('sb55_en_learned',[]));const W=todays(C.enWords||[],20),P=todays(C.enPhrases||[],20);const tot=(C.enWords||[]).length+(C.enPhrases||[]).length;
 const wRow=w=>`<div class="en-row ${learned.has('w:'+w[0])?'done':''}"><div class="en-main"><b dir="ltr">${esc(w[0])}</b><small dir="ltr">${esc(w[1])}</small><button type="button" class="tr-btn" data-x="en-say" data-w="${esc(w[0])}">🔊</button></div><div class="en-ar ${enHide?'hid':''}" data-x="en-reveal">${esc(w[2])}</div><div class="en-def" id="def_${esc(w[0].replace(/\W/g,'_'))}"></div><button type="button" class="en-ok" data-x="en-learn" data-k="${esc('w:'+w[0])}">${learned.has('w:'+w[0])?'✓':'○'}</button></div>`;
 const pRow=p=>`<div class="en-row ${learned.has('p:'+p[0])?'done':''}"><div class="en-main"><b dir="ltr" class="en-ph">${esc(p[0])}</b><button type="button" class="tr-btn" data-x="en-say" data-w="${esc(p[0])}" data-ph="1">🔊</button></div><div class="en-ar ${enHide?'hid':''}" data-x="en-reveal">${esc(p[1])}</div><button type="button" class="en-ok" data-x="en-learn" data-k="${esc('p:'+p[0])}">${learned.has('p:'+p[0])?'✓':'○'}</button></div>`;
 return `<div class="label-row" style="margin-bottom:8px"><span class="chip">حفظت ${learned.size} من ${tot}</span><button type="button" class="btn ghost small" data-x="en-hide">${enHide?'👁 إظهار المعاني':'🙈 اختبرني (إخفاء المعاني)'}</button></div>
 <div class="sec-h">📘 عشرين كلمة اليوم · Advanced</div><div class="en-list">${W.map(wRow).join('')}</div>
 <div class="sec-h">💬 عشرين عبارة اليوم</div><div class="en-list">${P.map(pRow).join('')}</div><p class="hint">🔊 يجيب النطق والتعريف والمثال من قاموس مجاني أونلاين (dictionaryapi.dev). ✓ علّم اللي حفظته.</p>`;}
function arTopicHtml(){const all=C.arTopics||[];if(!all.length)return '';const i=((dayN()+arTopicShift)%all.length+all.length)%all.length,t=all[i];return `<section class="panel toned" style="--tone:#4ade80"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">📖</span>موضوع اليوم</h2><div class="panel-actions"><button type="button" class="btn ghost small" data-x="ar-topic" data-d="-1">‹</button><span class="chip">${i+1}/${all.length}</span><button type="button" class="btn ghost small" data-x="ar-topic" data-d="1">›</button></div></div><h3 class="ar-t">${esc(t[0])}</h3><p class="ar-b">${esc(t[1])}</p></section>`;}
function grammarHtml(){const sc=LS('sb55_gram',{});return (C.arGrammar||[]).map((L,li)=>`<details class="lesson" ${sc['open']===li?'open':''}><summary><span class="ls-n">${li+1}</span><span>${esc(L.t)}</span>${sc[li]!=null?`<span class="ls-ok">${sc[li]}/${L.q.length}</span>`:''}</summary><div class="lesson-body"><p>${L.b}</p><div class="ex">${L.ex.map(esc).join('<br>')}</div><div class="sec-h">✍️ اختبر نفسك</div>${L.q.map((q,qi)=>`<div class="quiz" data-l="${li}" data-q="${qi}"><b>${esc(q[0])}</b><div class="quiz-opts">${q[1].map((o,oi)=>`<button type="button" class="filter-chip" data-x="quiz" data-l="${li}" data-q="${qi}" data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="quiz-fb"></div></div>`).join('')}</div></details>`).join('');}
function langsHtml(){const X=window.LANG59,tabs=[['en','🇬🇧','English'],...(X?.tabsEn||[]),['topic','📖','موضوع اليوم'],['gram','✍️','قواعد العربية'],...(X?.tabsAr||[])];
 const body=X?.has(langTab)?X.html(langTab):langTab==='en'?enHtml():langTab==='topic'?arTopicHtml()+`<p class="hint" style="margin-top:10px">موضوع جديد كل يوم: فروق لغوية، «قل ولا تقل»، بلاغة، إملاء، ومعلومات عن العربية وأعلامها.</p>`:grammarHtml();
 return `<div class="page-panel"><div class="subtabs">${tabs.map(([id,i,n])=>`<button type="button" class="subtab ${langTab===id?'active':''}" data-x="lang-tab" data-v="${id}">${i} ${n}</button>`).join('')}</div>${body}</div>`;}
async function sayWord(w,phrase){const box=phrase?null:document.getElementById('def_'+w.replace(/\W/g,'_'));
 const tts=()=>{try{const u=new SpeechSynthesisUtterance(w);u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u);return true;}catch{return false;}};
 if(phrase){if(!tts())toast('النطق غير متوفر هنا',true);return;}
 try{const j=await httpJSON('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(w.split(' ')[0]),12000);const e=Array.isArray(j)?j[0]:null;const audio=(e?.phonetics||[]).map(p=>p.audio).find(Boolean);const ph=e?.phonetic||(e?.phonetics||[]).map(p=>p.text).find(Boolean)||'';
  const m=e?.meanings?.[0],d=m?.definitions?.[0];if(box)box.innerHTML=`${ph?`<span dir="ltr">${esc(ph)}</span> · `:''}<span dir="ltr">${esc(d?.definition||'')}</span>${d?.example?`<div dir="ltr" class="en-exm">“${esc(d.example)}”</div>`:''}`;
  if(audio)new Audio(audio).play().catch(()=>tts());else tts();}catch{if(!tts())toast('ما گدرت أجيب النطق (تحتاج انترنت)',true);}}

// ---------------------------------------------------------------- registration
Object.assign(TONES,{engineering:'#f97316',langs:'#4ade80'});
for(const n of [['engineering','هندسة','🧰','حقيبتك الهندسية: حاسبات، قياس، QR، مراجع'],['langs','اللغات','🗣️','English يومي، موضوع العربية، القواعد التفاعلية']])if(!sections[n[0]]){navItems.push(n);sections[n[0]]={name:n[1],icon:n[2],desc:n[3]};}
{const g=NAV_GROUPS.find(x=>x[1].includes('education'));if(g){g[1].splice(g[1].indexOf('education')+1,0,'langs');g[1].splice(g[1].indexOf('converter')+1,0,'engineering');}}
customPages.engineering=function(){setTimeout(()=>{if(engTab==='measure'&&engMeasure)startMeasure();else stopSensors();if(engTab==='qr')qrRender();},30);return engHtml();};
customPages.langs=function(){return langsHtml();};
{const prevRender55=render;render=function(){if(activeSection!=='engineering')stopSensors();prevRender55();};}
{const prevBack55=goBack;goBack=function(){if(!$('#modalLayer')?.classList.contains('open')&&activeSection==='engineering'){if(engTool||engMeasure){engTool=null;engMeasure=null;engFlow=null;window.ENG57?.closeCal();stopSensors();render();return true;}if(engTab==='tools'&&engSpec){engSpec=null;render();return true;}}return prevBack55();};}
function qrRender(){const o=$('#qrOut');if(!o)return;qrText=qrBuild();o.innerHTML=qrText?qrSvg(qrText):'<p class="hint">اكتب حتى يطلع الرمز.</p>';}

document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset?.ein!==undefined&&engTool){const tool=TOOL[engTool],st=stateOf(tool);st[t.dataset.ein].v=t.value;refreshTool(false);}
 else if(t.id==='engSearch'){engSearch=t.value;const b=$('#engBody');if(b&&engTab==='tools')b.innerHTML=toolsHtml();}
 else if(t.id?.startsWith('qr_'))qrRender();
 else if(t.id==='sciIn'){const r=$('#sciRes');try{r.textContent=t.value?fx(sciEval(t.value),10):'0';}catch(err){r.textContent='…';}}
 else if(t.id==='dbCal')SS('sb55_dbcal',Number(t.value));});
document.addEventListener('change',e=>{const t=e.target;if(!engTool)return;const tool=TOOL[engTool];if(!tool)return;
 if(t.dataset?.ein!==undefined&&t.tagName==='SELECT'){stateOf(tool)[t.dataset.ein].v=t.value;refreshTool(true);}
 else if(t.dataset?.eu!==undefined){stateOf(tool)[t.dataset.eu].u=t.value;refreshTool(false);}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='engAsk'){e.preventDefault();$('[data-x="eng-ask"]')?.click();}if(e.key==='Enter'&&e.target.id==='sciIn'){e.preventDefault();$('[data-x="sci-key"][data-k="="]')?.click();}});
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-x]');if(!b)return;const x=b.dataset.x;
 try{switch(x){
 case 'eng-tab':engTab=b.dataset.v;engMeasure=null;engTool=null;render();break;
 case 'eng-open':engTool=b.dataset.id;engFlow=null;render();window.scrollTo({top:0});break;
 case 'eng-back':engTool=null;engMeasure=null;engFlow=null;window.ENG57?.closeCal();stopSensors();render();break;
 case 'eng-view':engView=b.dataset.v;SS('sb57_view',engView);engSpec=null;render();break;
 case 'eng-spec':engSpec=b.dataset.id||null;render();window.scrollTo({top:0});break;
 case 'eng-flow':{const f=(window.ENG57?.flows||[]).find(x=>x.id===b.dataset.id);if(f){engFlow={id:f.id,step:0};engTool=f.steps[0][0];render();window.scrollTo({top:0});}break;}
 case 'flow-step':{const f=flowOf();if(!f)break;const k=engFlow.step+Number(b.dataset.d);if(k<0)break;if(k>=f.steps.length){engFlow=null;engTool=null;toast('✅ خلص المسار: '+f.n);render();break;}engFlow.step=k;engTool=f.steps[k][0];render();window.scrollTo({top:0});break;}
 case 'eng-fav':{const f=LS('sb55_favs',[]),i=f.indexOf(b.dataset.id);i>=0?f.splice(i,1):f.unshift(b.dataset.id);SS('sb55_favs',f.slice(0,12));b.textContent=i>=0?'☆':'★';break;}
 case 'eng-example':{const t=TOOL[engTool];const st=stateOf(t);for(const [k,v] of Object.entries(t.ex||{}))st[k]=Array.isArray(v)?{v:v[0],u:v[1]||st[k]?.u}:{v};refreshTool(true);toast('📝 تم تعبئة المثال');break;}
 case 'eng-save':saveCalc(TOOL[engTool]);break;
 case 'eng-copy':copyText(resultText(TOOL[engTool]));break;
 case 'eng-ask':{engQuery=$('#engAsk')?.value||'';const id=smartSolve(engQuery);if(id){engTool=id;render();toast('🧠 فتحت «'+TOOL[id].n+'». راجع القيم وكمّل الناقص.');}else toast('ما عرفت نوع المسألة؛ جرّب كلمات مثل: مضخة، طن، هبوط جهد، تيار محرك، خزان',true);break;}
 case 'eng-measure':engMeasure=b.dataset.id;render();break;
 case 'lvl-zero':sens.setZero?.();break;
 case 'db-reset':sens.dbReset?.();break;
 case 'spd-reset':sens.spdReset?.();break;
 case 'gps-copy':if(sens.pos)copyText(`${sens.pos.latitude.toFixed(6)}, ${sens.pos.longitude.toFixed(6)}`);break;
 case 'gps-map':if(sens.pos)openExternal(`https://www.google.com/maps?q=${sens.pos.latitude},${sens.pos.longitude}`);break;
 case 'sw-start':sens.sw?.toggle?.();break;case 'sw-lap':sens.sw?.lap?.();break;case 'sw-reset':sens.sw?.reset?.();break;
 case 'sci-deg':sciDeg=!sciDeg;render();break;
 case 'sci-key':{const i=$('#sciIn'),k=b.dataset.k;if(!i)break;if(k==='C')i.value='';else if(k==='⌫')i.value=i.value.slice(0,-1);else if(k==='='){try{const r=sciEval(i.value);const h=LS('sb55_sci',[]);h.unshift({e:i.value,r:fx(r,10)});SS('sb55_sci',h.slice(0,30));i.value=String(+r.toPrecision(12));render();}catch(err){toast(err.message,true);}break;}else i.value+=k;i.dispatchEvent(new Event('input',{bubbles:true}));break;}
 case 'sci-reuse':{const i=$('#sciIn');if(i){i.value=b.dataset.e;i.dispatchEvent(new Event('input',{bubbles:true}));}break;}
 case 'qr-type':qrType=b.dataset.v;render();break;
 case 'qr-save':await qrPng();break;
 case 'qr-scan':{const p=SBN();if(!p){toast('المسح يشتغل داخل تطبيق الأندرويد',true);break;}try{const r=await p.scanCode();if(r?.text){qrScans.unshift({text:r.text,at:Date.now()});qrScans=qrScans.slice(0,30);SS('sb55_scans',qrScans);render();}}catch(err){if(!/cancel/i.test(String(err?.message||err)))toast('تعذر المسح: '+(err.message||err),true);}break;}
 case 'copy-txt':copyText(b.dataset.t);break;
 case 'hist-open':{const h=LS('sb55_calcs',[]).find(x=>x.id===b.dataset.id);if(h&&TOOL[h.tool]){engVals[h.tool]=h.vals;engTool=h.tool;render();}break;}
 case 'hist-del':SS('sb55_calcs',LS('sb55_calcs',[]).filter(x=>x.id!==b.dataset.id));render();break;
 case 'lang-tab':langTab=b.dataset.v;render();break;
 case 'en-hide':enHide=!enHide;render();break;
 case 'en-reveal':b.classList.remove('hid');break;
 case 'en-learn':{const s=new Set(LS('sb55_en_learned',[])),k=b.dataset.k;s.has(k)?s.delete(k):s.add(k);SS('sb55_en_learned',[...s]);b.textContent=s.has(k)?'✓':'○';b.closest('.en-row')?.classList.toggle('done',s.has(k));break;}
 case 'en-say':sayWord(b.dataset.w,!!b.dataset.ph);break;
 case 'ar-topic':arTopicShift+=Number(b.dataset.d);render();break;
 case 'quiz':{const L=(C.arGrammar||[])[Number(b.dataset.l)],q=L?.q[Number(b.dataset.q)];if(!q)break;const box=b.closest('.quiz');if(box.dataset.done)break;const right=Number(b.dataset.o)===q[2];box.dataset.done='1';
  box.querySelectorAll('[data-x="quiz"]').forEach((o,oi)=>{if(oi===q[2])o.classList.add('q-ok');else if(o===b)o.classList.add('q-bad');});box.querySelector('.quiz-fb').innerHTML=(right?'✅ صح! ':'❌ ')+esc(q[3]);
  const sc=LS('sb55_gram',{}),li=Number(b.dataset.l),done=b.closest('.lesson-body').querySelectorAll('.quiz[data-done]').length;if(done===L.q.length){sc[li]=b.closest('.lesson-body').querySelectorAll('.q-ok.q-bad').length;sc[li]=L.q.length-b.closest('.lesson-body').querySelectorAll('.q-bad').length;sc.open=li;SS('sb55_gram',sc);toast(`نتيجتك ${sc[li]}/${L.q.length}`);}break;}
 }}catch(err){toast(err.message||'حدث خطأ',true);}});
const goEng=()=>{if(activeSection!=='engineering')navigate('engineering');else render();window.scrollTo({top:0});};
window.__eng55={T,TOOL,smartSolve,outsOf:id=>outsOf(TOOL[id]),stateOf:id=>stateOf(TOOL[id]),water,measures:MEASURES,
 open(id){if(!TOOL[id])return;engTab='tools';engMeasure=null;engFlow=null;engTool=id;goEng();},
 openMeasure(id){engTab='measure';engTool=null;engMeasure=id;goEng();},
 openTab(tab){engTab=tab;engTool=null;engMeasure=null;goEng();},
 openFlow(id){const f=(window.ENG57?.flows||[]).find(x=>x.id===id);if(!f)return;engTab='tools';engMeasure=null;engFlow={id,step:0};engTool=f.steps[0][0];goEng();},
 openLang(tab){langTab=tab;if(activeSection!=='langs')navigate('langs');else render();window.scrollTo({top:0});},
 state:()=>({engTab,engTool,engMeasure,engSpec,engFlow,langTab})};
})();
