'use strict';
// ==== Second Brain Pro 5.3 ====
// Real alarms (native, ring until stopped), prayer times + adhan, Ahl al-Bayt occasions, morning brief, weather,
// family documents, kids & school, debts, monthly bills, budget, sales target, mini CRM, Excel report,
// custom sections, app lock, weekly auto-backup and the home-screen widget.
// Runs after the main script (shares its globals) and finally boots the app with __sbBoot().
(function(){
const SBN=()=>nativePlugin('SbNative');
const LNP=()=>nativePlugin('LocalNotifications');
const today=()=>localDate(new Date());
const addDaysStr=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return localDate(d);};
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const hm=d=>d.toLocaleTimeString('ar-IQ',{hour:'numeric',minute:'2-digit'});
function hash53(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>1;}
function syncSoon(){if(typeof scheduleCloudSync==='function')try{scheduleCloudSync();}catch{}}
async function upd53(id,patch){const row=entries.find(x=>x.id===id);if(!row||secureSections.has(row.section))return;Object.assign(row,patch);row.updatedAt=new Date().toISOString();await putRow('entries',row);await refresh();touched();syncSoon();}
async function add53(section,fields){const now=new Date().toISOString();const row=sanitizeEntry({id:uid(),section,createdAt:now,updatedAt:now,...fields});if(!row)throw Error('تعذر الحفظ');await putRow('entries',row);await refresh();touched();syncSoon();return row;}

// ---------------------------------------------------------------- settings
// Shared (synced with the account): custom sections, budgets, sales targets, kids, city
let P53={updatedAt:'',customSections:[],budgets:{},salesTargets:{},kids:[],city:'najaf'};
// Per device: alarms, sounds, adhan, brief, lock, auto-backup
const DEV_KEY='sb53_device_v1';
function dev(){try{return Object.assign({alarms:[],alarmSound:null,adhanSound:null,adhan:{},brief:{on:true,time:'07:00'},lock:false,autoBackup:true,lastAuto:''},JSON.parse(localStorage.getItem(DEV_KEY)||'{}'));}catch{return {alarms:[],adhan:{},brief:{on:true,time:'07:00'}};}}
function setDev(p){const d=Object.assign(dev(),p);try{localStorage.setItem(DEV_KEY,JSON.stringify(d));}catch{}schedule53();return d;}
window.applyPrefs53=function(p){if(p&&typeof p==='object')P53=Object.assign({customSections:[],budgets:{},salesTargets:{},kids:[],city:'najaf'},p);registerCustomSections();syncKidOptions();};
async function savePrefs53(){P53.updatedAt=new Date().toISOString();await putMeta('prefs53',P53);syncSoon();}
const prevOpenDb53=openDatabase;
openDatabase=async function(){await prevOpenDb53();try{window.applyPrefs53(await getMeta('prefs53'));}catch(e){console.warn('prefs53',e);}};

// ---------------------------------------------------------------- new sections
Object.assign(TONES,{alarms:'#f43f5e',documents:'#f59e0b',school:'#38bdf8',debts:'#ef4444',bills:'#8b9cff',sales:'#22c55e',clients:'#06b6d4'});
const NEW_NAV=[
 ['alarms','المنبهات','⏰','منبهات حقيقية ترن لحد ما تطفيها'],
 ['documents','مستمسكات العائلة','🪪','تواريخ انتهاء الجوازات والبطاقات والإجازات'],
 ['school','الأطفال والمدرسة','🎒','الامتحانات والدرجات والأقساط والجدول'],
 ['debts','دفتر الديون','🤝','إلي وعليّ ومواعيد السداد'],
 ['bills','الالتزامات الشهرية','🧾','المولدة والإيجار والانترنت والأقساط'],
 ['sales','تارگت المبيعات','🎯','الهدف الشهري والمتحقق والمطلوب يومياً'],
 ['clients','العملاء والمتابعة','👥','آخر تواصل ومواعيد المتابعة']];
for(const n of NEW_NAV){if(!sections[n[0]]){navItems.push(n);sections[n[0]]={name:n[1],icon:n[2],desc:n[3]};}}
{const g=id=>NAV_GROUPS.find(x=>x[1].includes(id));const daily=g('todo');if(daily)daily[1].splice(daily[1].indexOf('todo')+1,0,'alarms');
 const at=NAV_GROUPS.findIndex(x=>x[1].includes('b2b'));NAV_GROUPS.splice(at,0,['العائلة والفلوس',['documents','school','debts','bills']]);
 const work=g('b2b');if(work)work[1].splice(work[1].indexOf('b2b')+1,0,'sales','clients');}
const DOC_TYPES=['جواز السفر','البطاقة الوطنية','إجازة السوق','سنوية السيارة','إقامة / فيزا','بطاقة السكن','هوية الشركة','تأمين','أخرى'];
const SCHOOL_KINDS=['امتحان','درجة','واجب','قسط أو مصروف','اجتماع أولياء أمور','الجدول الأسبوعي','ملاحظة'];
const BILL_CATS=['مولدة','إيجار','انترنت','كهرباء','ماء','قسط','اشتراك','مدرسة','موبايل','أخرى'];
const FOLLOW={'كل أسبوع':7,'كل أسبوعين':14,'كل شهر':30,'كل 3 أشهر':90,'بدون':0};
Object.assign(schemas,{
 documents:[field('person','صاحب المستمسك','text',{required:true,placeholder:'مثلاً: أنا، أم علي، علي'}),field('docType','نوع المستمسك','select',{options:DOC_TYPES}),field('expiry','تاريخ الانتهاء','date',{required:true}),field('last4','آخر 4 أرقام (اختياري)','text',{placeholder:'الرقم الكامل خلّيه بالخزنة'}),field('notes','ملاحظات','textarea')],
 school:[field('child','الطفل','text',{required:true}),field('kind','النوع','select',{options:SCHOOL_KINDS}),field('subject','المادة / العنوان','text'),field('date','التاريخ','date',{required:true}),field('grade','الدرجة','number',{min:0,step:'any'}),field('max','من (الدرجة الكاملة)','number',{min:0,step:'any'}),field('amount','المبلغ بالدينار','number',{min:0,step:1}),field('notes','ملاحظات / الجدول','textarea')],
 debts:[field('person','الشخص','text',{required:true}),field('direction','الاتجاه','select',{options:['إلي (أطلبه)','عليّ (مطلوب مني)']}),field('amount','المبلغ','number',{required:true,min:0,step:'any'}),field('currency','العملة','select',{options:['دينار','دولار']}),field('date','تاريخ الدين','date'),field('due','موعد السداد','date'),field('paid','المسدَّد لحد الآن','number',{min:0,step:'any'}),field('status','الحالة','select',{options:['مفتوح','مسدد']}),field('notes','ملاحظات','textarea')],
 bills:[field('title','الالتزام','text',{required:true,placeholder:'مثلاً: اشتراك المولدة'}),field('category','التصنيف','select',{options:BILL_CATS}),field('amount','المبلغ','number',{required:true,min:0,step:'any'}),field('currency','العملة','select',{options:['دينار','دولار']}),field('day','يوم الاستحقاق بالشهر','number',{required:true,min:1,step:1}),field('remind','التذكير','select',{options:['قبل يوم','قبل 3 أيام','قبل أسبوع','يوم الاستحقاق']}),field('active','الحالة','select',{options:['فعال','متوقف']}),field('notes','ملاحظات','textarea'),field('paidMonths','','hidden')],
 sales:[field('date','التاريخ','date',{required:true}),field('amount','قيمة المبيعات بالدينار','number',{required:true,min:0,step:'any'}),field('units','العدد (خطوط / أجهزة / باقات)','number',{min:0,step:1}),field('product','المنتج / الخدمة','text'),field('client','العميل','text'),field('notes','ملاحظات','textarea')],
 clients:[field('title','اسم العميل','text',{required:true}),field('company','الشركة / الجهة','text'),field('phone','الهاتف','text',{placeholder:'07xxxxxxxxx'}),field('type','النوع','select',{options:['عميل حالي','عميل محتمل','شريك','مورد']}),field('lastContact','آخر تواصل','date'),field('every','المتابعة','select',{options:Object.keys(FOLLOW)}),field('nextFollow','موعد المتابعة القادم (اختياري)','date'),field('notes','ملاحظات','textarea')]
});
schemas.todo.push(field('alarm','نوع التنبيه','select',{options:['إشعار عادي','⏰ منبه يرن لحد ما أطفيه']}));
function syncKidOptions(){const f=schemas.school.find(x=>x.name==='child');const names=(P53.kids||[]).map(k=>k.name).filter(Boolean);if(names.length){f.type='select';f.options=names;}else{f.type='text';delete f.options;}}
const isRealAlarm=t=>String(t?.alarm||'').startsWith('⏰');

// descriptions, titles and quick actions for the new sections
const RM_D=r=>Math.max(0,Number(r.amount||0)-Number(r.paid||0));
function docStatus(x){const d=daysBetween(today(),x.expiry||today());return d<0?['منتهي','bad']:d<=30?['ينتهي خلال '+d+' يوم','bad']:d<=180?['ينتهي خلال '+Math.round(d/30)+' شهر','warn']:['صالح','ok'];}
function billDue(b,month=today().slice(0,7)){const [y,m]=month.split('-').map(Number);const dim=new Date(y,m,0).getDate();return month+'-'+String(Math.min(Number(b.day)||1,dim)).padStart(2,'0');}
const billPaid=(b,month=today().slice(0,7))=>String(b.paidMonths||'').split(',').includes(month);
function clientDue(c){if(c.nextFollow)return c.nextFollow;const n=FOLLOW[c.every]||0;return n&&c.lastContact?addDaysStr(c.lastContact,n):'';}
const money=(n,cur)=>cur==='دولار'?'$'+fmtNum(n,2):fmtMoney(n);
const prevDesc53=itemDescription;
itemDescription=function(item){switch(item.section){
 case 'documents':{const [t,c]=docStatus(item);return [badge(t,c),item.docType||'',item.expiry?'ينتهي '+fmtDate(item.expiry):'',item.last4?'•••'+item.last4:''];}
 case 'school':return [badge(item.kind||'ملاحظة'),item.child||'',item.date?fmtDate(item.date):'',item.grade!==undefined&&item.grade!==''?badge(`${fmtNum(item.grade,1)}${item.max?' / '+fmtNum(item.max,1):''}`,'ok'):'',item.amount?fmtMoney(item.amount):''];
 case 'debts':{const open=item.status!=='مسدد';return [badge(String(item.direction||'').startsWith('إلي')?'⬅️ إلي':'➡️ عليّ',String(item.direction||'').startsWith('إلي')?'ok':'warn'),badge(open?'باقي '+money(RM_D(item),item.currency):'مسدد ✓',open?'':'ok'),item.due?'السداد '+fmtDate(item.due):''];}
 case 'bills':{const paid=billPaid(item),due=billDue(item);return [badge(item.category||'أخرى'),money(item.amount,item.currency),'يوم '+(item.day||'?'),item.active==='متوقف'?badge('متوقف'):paid?badge('مدفوع هالشهر','ok'):due<today()?badge('متأخر','bad'):badge('يستحق '+fmtDate(due),'warn')];}
 case 'sales':return [badge(fmtMoney(item.amount),'ok'),item.units?item.units+' وحدة':'',item.product||'',item.client||'',item.date?fmtDate(item.date):''];
 case 'clients':{const d=clientDue(item);return [badge(item.type||'عميل'),item.company||'',item.phone||'',d?(d<=today()?badge('متابعة مستحقة','bad'):'المتابعة '+fmtDate(d)):''];}
 case 'todo':{const r=prevDesc53(item);if(isRealAlarm(item))r.push(badge('⏰ منبه','warn'));return r;}
 default:if(String(item.section).startsWith('cs_'))return (schemas[item.section]||[]).slice(1).map(f=>item[f.name]!==undefined&&item[f.name]!==''?f.label+': '+(f.type==='date'?fmtDate(item[f.name]):item[f.name]):'').filter(Boolean).slice(0,5);return prevDesc53(item);}};
const prevTitle53=getTitle;
getTitle=function(item){switch(item.section){case 'documents':return (item.docType||'مستمسك')+' · '+(item.person||'');case 'school':return (item.kind||'')+(item.subject?': '+item.subject:'');case 'debts':return item.person||'دين';case 'sales':return item.product||item.client||'مبيعات';default:return prevTitle53(item);}};
const prevItem53=itemHtml;
itemHtml=function(item){let h=prevItem53(item);const id=esc(item.id);let extra='';
 if(item.section==='debts'&&item.status!=='مسدد')extra=`<button class="btn small secondary" data-x="debt-part" data-id="${id}">＋ دفعة</button><button class="btn small secondary" data-x="debt-done" data-id="${id}">✓ تسدّد</button>`;
 else if(item.section==='bills'&&item.active!=='متوقف'&&!billPaid(item))extra=`<button class="btn small secondary" data-x="bill-paid" data-id="${id}">✓ دفعت هالشهر</button>`;
 else if(item.section==='clients'){const tel=String(item.phone||'').replace(/[^\d+]/g,'');const wa=tel.replace(/^\+/,'').replace(/^0/,'964');extra=(tel?`<a class="btn small secondary" href="tel:${esc(tel)}">📞</a><button class="btn small secondary" data-open-url="${esc('https://wa.me/'+wa)}">💬</button>`:'')+`<button class="btn small secondary" data-x="client-contacted" data-id="${id}">✓ تواصلت</button>`;}
 return extra?h.replace('<button class="btn small ghost" data-action="edit"',extra+'<button class="btn small ghost" data-action="edit"'):h;};

// ---------------------------------------------------------------- prayer times (Jafari: Fajr 16°, Maghrib 4°, Isha 14°)
const CITIES={najaf:['النجف',32.0,44.336],kufa:['الكوفة',32.034,44.40],karbala:['كربلاء',32.616,44.024],baghdad:['بغداد',33.315,44.366],hilla:['الحلة',32.48,44.42],diwaniya:['الديوانية',31.99,44.93],basra:['البصرة',30.508,47.783],erbil:['أربيل',36.19,44.01],mashhad:['مشهد',36.297,59.606],qom:['قم',34.64,50.876]};
const city=()=>CITIES[P53.city]||CITIES.najaf;
const D2R=Math.PI/180,sinD=x=>Math.sin(x*D2R),cosD=x=>Math.cos(x*D2R),tanD=x=>Math.tan(x*D2R),asinD=x=>Math.asin(x)/D2R,acosD=x=>Math.acos(Math.max(-1,Math.min(1,x)))/D2R,atan2D=(y,x)=>Math.atan2(y,x)/D2R,fix=(a,b)=>{a=a-b*Math.floor(a/b);return a<0?a+b:a;};
function julian(y,m,d){if(m<=2){y-=1;m+=12;}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;}
function sunPos(jd){const D=jd-2451545.0,g=fix(357.529+0.98560028*D,360),q=fix(280.459+0.98564736*D,360),L=fix(q+1.915*sinD(g)+0.020*sinD(2*g),360),e=23.439-0.00000036*D,RA=fix(atan2D(cosD(e)*sinD(L),cosD(L))/15,24);return {decl:asinD(sinD(e)*sinD(L)),eqt:q/15-RA};}
const PRAYERS=[['fajr','الفجر'],['sunrise','الشروق'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء'],['midnight','منتصف الليل']];
function prayerTimes(date){const [,lat,lng]=city(),tz=-date.getTimezoneOffset()/60;const jd=julian(date.getFullYear(),date.getMonth()+1,date.getDate())-lng/(15*24);
 const mid=t=>fix(12-sunPos(jd+t).eqt,24);
 const ang=(a,t,ccw)=>{const dc=sunPos(jd+t).decl,T=acosD((-sinD(a)-sinD(lat)*sinD(dc))/(cosD(lat)*cosD(dc)))/15;return mid(t)+(ccw?-T:T);};
 const asr=t=>{const dc=sunPos(jd+t).decl;const a=-Math.atan(1/(1+tanD(Math.abs(lat-dc))))/D2R;return ang(a,t,false);};
 const raw={fajr:ang(16,5/24,true),sunrise:ang(0.833,6/24,true),dhuhr:mid(12/24),asr:asr(13/24),sunset:ang(0.833,18/24,false),maghrib:ang(4,18/24,false),isha:ang(14,18/24,false)};
 const adj=h=>h+tz-lng/15;const base=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime();const out={};
 for(const k in raw)out[k]=new Date(base+Math.round(adj(raw[k])*60)*60000);
 const nextFajr=adj(raw.fajr)+24;out.midnight=new Date(base+Math.round((adj(raw.sunset)+(nextFajr-adj(raw.sunset))/2)*60)*60000);return out;}
function nextPrayer(){const now=new Date();for(const off of [0,1]){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+off);const t=prayerTimes(d);for(const [k,n] of PRAYERS){if(k==='sunrise'||k==='midnight')continue;if(t[k]>now)return {k,n,at:t[k]};}}return null;}
function prayerStripHtml(){const t=prayerTimes(new Date()),nx=nextPrayer(),ad=dev().adhan||{};
 return `<div class="pray-strip" role="button" tabindex="0" data-x="prayer-open" title="مواقيت الصلاة">${PRAYERS.filter(p=>p[0]!=='midnight').map(([k,n])=>`<div class="${nx&&nx.k===k&&nx.at.toDateString()===new Date().toDateString()?'next':''}"><span>${n}${ad[k]?' 🔔':''}</span><b>${esc(hm(t[k]))}</b></div>`).join('')}</div>`;}
function openPrayer(){const t=prayerTimes(new Date()),d=dev(),ad=d.adhan||{};
 openModal('🕌 مواقيت الصلاة · '+city()[0],`<div class="field"><label>المدينة (للصلاة والطقس)</label><select class="control" id="citySel">${Object.entries(CITIES).map(([k,v])=>`<option value="${k}" ${k===P53.city?'selected':''}>${v[0]}</option>`).join('')}</select></div>
 <div class="pray-list">${PRAYERS.map(([k,n])=>`<div><b>${n}</b><span dir="ltr">${esc(hm(t[k]))}</span>${['sunrise','midnight'].includes(k)?'<span></span>':`<label class="sw"><input type="checkbox" data-adhan="${k}" ${ad[k]?'checked':''}> أذان</label>`}</div>`).join('')}</div>
 <div class="form-footer"><button type="button" class="btn secondary small" data-x="adhan-sound">🎵 صوت الأذان: ${esc(d.adhanSound?.title||'نغمة المنبه')}</button>${SBN()?'<button type="button" class="btn ghost small" data-x="adhan-test">▶ تجربة</button>':''}</div>
 <p class="hint">الطريقة الجعفرية (الفجر 16°، المغرب 4°، العشاء 14°) محسوبة بالتلفون بدون إنترنت. قد تختلف دقيقة أو دقيقتين عن التقويم المحلي. صوت الأذان يشتغل مرة وحدة ويسكت، وتگدر تختار ملف أذان من ذاكرة التلفون.${SBN()?'':' الأذان يشتغل بس داخل تطبيق الأندرويد.'}</p>`);}

// ---------------------------------------------------------------- Ahl al-Bayt occasions (Hijri month, day, text)
const OCCASIONS=[[1,1,'رأس السنة الهجرية'],[1,10,'عاشوراء · استشهاد الإمام الحسين (ع)'],[1,25,'استشهاد الإمام السجاد (ع)'],[2,20,'زيارة الأربعين'],[2,28,'وفاة النبي (ص) واستشهاد الإمام الحسن (ع)'],[2,30,'استشهاد الإمام الرضا (ع)'],[3,8,'استشهاد الإمام العسكري (ع)'],[3,9,'بداية إمامة الإمام المهدي (عج)'],[3,17,'المولد النبوي ومولد الإمام الصادق (ع)'],[4,8,'مولد الإمام العسكري (ع)'],[5,5,'مولد السيدة زينب (ع)'],[5,13,'ذكرى استشهاد الزهراء (ع) · الرواية الأولى'],[6,3,'استشهاد السيدة الزهراء (ع)'],[6,20,'مولد السيدة الزهراء (ع)'],[7,1,'مولد الإمام الباقر (ع)'],[7,3,'استشهاد الإمام الهادي (ع)'],[7,10,'مولد الإمام الجواد (ع)'],[7,13,'مولد الإمام علي (ع)'],[7,15,'وفاة السيدة زينب (ع)'],[7,25,'استشهاد الإمام الكاظم (ع)'],[7,27,'المبعث النبوي الشريف'],[8,3,'مولد الإمام الحسين (ع)'],[8,4,'مولد أبي الفضل العباس (ع)'],[8,5,'مولد الإمام السجاد (ع)'],[8,15,'مولد الإمام المهدي (عج)'],[9,1,'أول شهر رمضان'],[9,15,'مولد الإمام الحسن (ع)'],[9,19,'ضربة الإمام علي (ع) · ليلة القدر'],[9,21,'استشهاد الإمام علي (ع)'],[9,23,'ليلة القدر'],[10,1,'عيد الفطر'],[10,25,'استشهاد الإمام الصادق (ع)'],[11,1,'مولد السيدة المعصومة (ع)'],[11,11,'مولد الإمام الرضا (ع)'],[11,29,'استشهاد الإمام الجواد (ع)'],[12,7,'استشهاد الإمام الباقر (ع)'],[12,9,'يوم عرفة'],[12,10,'عيد الأضحى'],[12,15,'مولد الإمام الهادي (ع)'],[12,18,'عيد الغدير'],[12,24,'يوم المباهلة']];
function upcomingOccasions(days=60){const out=[],seen=new Set(),now=new Date();for(let i=0;i<=days;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,12);const h=hijriParts(d);if(!h)continue;
 // a 29-day month has no 30th: show «30» occasions on the 29th
 for(const o of OCCASIONS){const last=o[1]===30&&h.d===29&&hijriParts(new Date(d.getFullYear(),d.getMonth(),d.getDate()+1,12))?.d===1;if(o[0]===h.m&&(o[1]===h.d||last)&&!seen.has(o[0]+'-'+o[1])){seen.add(o[0]+'-'+o[1]);out.push({date:d,in:i,text:o[2],h});}}}return out;}
const prevDashHead53=dashHeadHtml;
dashHeadHtml=function(){const o=upcomingOccasions(7)[0];return prevDashHead53().replace('</div></div>',`</div>${o?`<div class="occ-line" role="button" tabindex="0" data-x="hijri-conv">📿 ${o.in===0?'اليوم':o.in===1?'باچر':'بعد '+o.in+' أيام'}: ${esc(o.text)}</div>`:''}</div>`);};
const prevHC53=openHijriConverter;
openHijriConverter=function(){prevHC53();const list=upcomingOccasions(120).slice(0,10);const box=document.createElement('div');box.className='hc-box';box.style.marginTop='12px';box.innerHTML=`<h3>📿 المناسبات القادمة</h3>${list.length?list.map(o=>`<div class="occ-row"><b>${esc(o.text)}</b><span>${esc(o.h.d+' '+HIJRI_MONTHS[o.h.m-1])} · ${esc(o.date.toLocaleDateString('ar-IQ',{weekday:'short',day:'numeric',month:'short'}))}${o.in?` · بعد ${o.in} يوم`:' · اليوم'}</span></div>`).join(''):'<p class="hint">ماكو مناسبات قريبة.</p>'}`;$('#modalContent .hc-grid')?.after(box);};

// ---------------------------------------------------------------- weather (Open-Meteo, no key)
const WMO=c=>c===0?['☀️','صافي']:c<=2?['🌤️','غائم جزئياً']:c===3?['☁️','غائم']:c<=48?['🌫️','ضباب']:c<=57?['🌦️','رذاذ']:c<=67?['🌧️','مطر']:c<=77?['❄️','ثلج']:c<=82?['🌧️','زخات مطر']:['⛈️','عواصف رعدية'];
async function loadWeather(force=false){const key='weather_'+P53.city,c=updCache(key);if(updLoading.has(key)||(!force&&isFresh(c,60))||!canTry(key,force))return;updLoading.add(key);
 try{const [,lat,lng]=city();const j=await httpJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`);
  if(j?.current)setUpdCache(key,{t:j.current.temperature_2m,code:j.current.weather_code,wind:j.current.wind_speed_10m,hum:j.current.relative_humidity_2m,days:(j.daily?.time||[]).map((d,i)=>({d,code:j.daily.weather_code[i],max:j.daily.temperature_2m_max[i],min:j.daily.temperature_2m_min[i]}))});}
 catch(e){console.warn('weather',e);}finally{updLoading.delete(key);if(activeSection==='dashboard'){const t=$('#dashTiles');if(t)t.outerHTML=tilesHtml();}}}
function openWeather(){const w=updCache('weather_'+P53.city)?.data;if(!w){loadWeather(true);toast('جاري جلب الطقس...');return;}const [ic,tx]=WMO(w.code);
 openModal(`${ic} الطقس · ${city()[0]}`,`<div class="wx-now"><span>${ic}</span><b dir="ltr">${Math.round(w.t)}°</b><div>${tx}<br><small>💧 ${w.hum??'—'}% · 💨 ${Math.round(w.wind??0)} كم/س</small></div></div><div class="wx-days">${w.days.map(d=>{const [i,t]=WMO(d.code);return `<div><span>${esc(new Date(d.d+'T12:00').toLocaleDateString('ar-IQ',{weekday:'short'}))}</span><b>${i}</b><small>${t}</small><span dir="ltr">${Math.round(d.max)}° / ${Math.round(d.min)}°</span></div>`;}).join('')}</div><p class="hint">المصدر: Open-Meteo · ${esc(relTime(updCache('weather_'+P53.city)?.at))}</p>`);}

// ---------------------------------------------------------------- user alarms (device)
const WD=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
function alarmNext(a){const [h,m]=String(a.time||'07:00').split(':').map(Number);const now=Date.now();
 if(!a.days?.length)return a.onceAt>now?[a.onceAt]:[];const out=[];for(let i=0;i<=14;i++){const d=new Date();d.setHours(h,m,0,0);d.setDate(d.getDate()+i);if(d.getTime()>now&&a.days.includes(d.getDay()))out.push(d.getTime());}return out;}
function onceAtFor(time){const [h,m]=time.split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);if(d.getTime()<=Date.now())d.setDate(d.getDate()+1);return d.getTime();}
function nextAlarmInfo(){let best=null;for(const a of dev().alarms||[]){if(!a.on)continue;const n=alarmNext(a)[0];if(n&&(!best||n<best.at))best={at:n,a};}
 for(const t of sectionEntries('todo')){if(!isRealAlarm(t)||t.done||!t.due)continue;const at=new Date(t.due).getTime()-leadMs(t);if(at>Date.now()&&(!best||at<best.at))best={at,a:{label:t.title}};}return best;}
function alarmsHtml(){const d=dev(),list=d.alarms||[];const ok=window.__alarmSetup;
 const warn=SBN()&&ok&&(!ok.exact||!ok.fullScreen||!ok.battery||!ok.notifications)?`<div class="notice" style="margin-bottom:12px">⚠️ حتى يرن المنبه بوقته حتى والتلفون مقفول، كمّل الإعدادات: ${[!ok.notifications&&'الإشعارات',!ok.exact&&'المنبهات الدقيقة',!ok.fullScreen&&'الشاشة الكاملة',!ok.battery&&'إيقاف تحسين البطارية'].filter(Boolean).join('، ')}. <button type="button" class="tr-btn" data-x="alarm-setup">تجهيز الآن</button></div>`:'';
 const rows=list.map((a,i)=>{const n=alarmNext(a)[0];return `<div class="alarm-row ${a.on?'':'off'}"><div class="al-time" dir="ltr">${esc(a.time)}</div><div class="al-body"><b>${esc(a.label||'منبه')}</b><span>${a.days?.length?(a.days.length===7?'كل يوم':a.days.map(x=>WD[x]).join('، ')):'مرة وحدة'}${a.on&&n?' · '+esc(new Date(n).toLocaleString('ar-IQ',{weekday:'short',hour:'numeric',minute:'2-digit'})):''}</span></div><label class="switch"><input type="checkbox" data-alarm-on="${i}" ${a.on?'checked':''}><i></i></label><button type="button" class="btn small ghost" data-x="alarm-edit" data-i="${i}">تعديل</button></div>`;}).join('');
 const todos=sectionEntries('todo').filter(t=>isRealAlarm(t)&&!t.done&&t.due&&new Date(t.due)>new Date()).sort((a,b)=>a.due.localeCompare(b.due));
 return `<div class="page-panel">${!SBN()?'<div class="notice info">المنبه الحقيقي يشتغل داخل تطبيق الأندرويد فقط.</div>':''}${warn}
 <div class="section-items-head" style="margin-top:4px"><h3>منبهاتي <span class="chip">${list.length}</span></h3><button class="btn" type="button" data-x="alarm-edit" data-i="-1">＋ منبه</button></div>
 <div class="alarm-list">${rows||emptyHtml('ماكو منبهات. اضغط «＋ منبه».')}</div>
 <div class="sec-h">⏰ مواعيد مضبوطة كمنبه</div>${todos.length?listHtml('todo',todos,'',true):'<p class="hint">بأي موعد بقسم المهام اختار «نوع التنبيه: ⏰ منبه يرن لحد ما أطفيه».</p>'}
 <div class="form-footer"><button type="button" class="btn secondary small" data-x="alarm-sound">🎵 النغمة الافتراضية: ${esc(d.alarmSound?.title||'نغمة منبه التلفون')}</button>${SBN()?'<button type="button" class="btn ghost small" data-x="alarm-test">▶ تجربة بعد 5 ثواني</button><button type="button" class="btn ghost small" data-x="alarm-setup">🛡️ تجهيز التلفون</button>':''}</div></div>
 <button class="fab" type="button" data-x="alarm-edit" data-i="-1" aria-label="إضافة منبه">＋</button>`;}
function openAlarmEdit(i){const d=dev(),a=i>=0?d.alarms[i]:{time:'07:00',label:'',days:[],on:true,snooze:10,vibrate:true,sound:null};
 openModal(i>=0?'⏰ تعديل المنبه':'⏰ منبه جديد',`<div class="form-grid"><div class="field"><label>الوقت</label><input class="control" id="alTime" type="time" value="${esc(a.time)}" required></div><div class="field"><label>الاسم</label><input class="control" id="alLabel" value="${esc(a.label||'')}" placeholder="مثلاً: الدوام"></div></div>
 <div class="field" style="margin-top:12px"><label>الأيام (بدون اختيار = مرة وحدة)</label><div class="filter-row" id="alDays">${WD.map((n,k)=>`<button type="button" class="filter-chip ${a.days?.includes(k)?'active':''}" data-x="al-day" data-d="${k}">${n}</button>`).join('')}<button type="button" class="filter-chip" data-x="al-all">كل يوم</button></div></div>
 <div class="form-grid"><div class="field"><label>الغفوة</label><select class="control" id="alSnooze">${[5,10,15,20].map(n=>`<option value="${n}" ${a.snooze==n?'selected':''}>${n} دقائق</option>`).join('')}</select></div><div class="field"><label>الاهتزاز</label><select class="control" id="alVib"><option value="1">مع اهتزاز</option><option value="0" ${a.vibrate===false?'selected':''}>بدون اهتزاز</option></select></div></div>
 <div class="form-footer"><button type="button" class="btn secondary small" data-x="al-sound" id="alSoundBtn" data-uri="${esc(a.sound?.uri||'')}" data-title="${esc(a.sound?.title||'')}">🎵 ${esc(a.sound?.title||'النغمة الافتراضية')}</button></div>
 <div class="form-footer"><button type="button" class="btn" data-x="al-save" data-i="${i}">✓ حفظ</button>${i>=0?`<button type="button" class="btn danger" data-x="al-del" data-i="${i}">حذف</button>`:''}</div>`);}
async function pickSound(file){const p=SBN();if(!p){toast('اختيار النغمة يشتغل داخل التطبيق',true);return null;}try{return await (file?p.pickSoundFile():p.pickSound({current:''}));}catch(e){if(!/cancel/i.test(String(e?.message||e)))toast('تعذر اختيار النغمة',true);return null;}}
function soundChooser(cb){openModal2('🎵 اختيار النغمة',`<div class="booking-list"><div class="booking-card" role="button" data-x="snd-tone"><span class="bk-ico">🔔</span><div class="bk-body"><b>نغمات التلفون</b><span>منبهات ورنات النظام</span></div></div><div class="booking-card" role="button" data-x="snd-file"><span class="bk-ico">📁</span><div class="bk-body"><b>ملف صوتي من الذاكرة</b><span>مثل ملف أذان MP3</span></div></div><div class="booking-card" role="button" data-x="snd-default"><span class="bk-ico">↺</span><div class="bk-body"><b>الافتراضية</b><span>نغمة منبه التلفون</span></div></div></div>`);window.__soundCb=cb;}
// a second sheet on top of the current one (keeps the alarm editor open underneath)
function openModal2(title,html){let l=$('#modal2');if(!l){l=document.createElement('div');l.id='modal2';l.className='modal-backdrop';l.innerHTML='<div class="modal" role="dialog" aria-modal="true"><div class="modal-top"><h2 id="modal2Title"></h2><button class="btn ghost small" type="button" data-x="m2-close">✕</button></div><div id="modal2Content"></div></div>';document.body.append(l);l.addEventListener('click',e=>{if(e.target===l)l.classList.remove('open');});}
 $('#modal2Title').textContent=title;$('#modal2Content').innerHTML=html;l.classList.add('open');l.style.zIndex='95';}
const closeModal2=()=>$('#modal2')?.classList.remove('open');
const prevGoBack53=goBack;goBack=function(){if($('#modal2')?.classList.contains('open')){closeModal2();return true;}if($('#lock53')?.classList.contains('open'))return true;return prevGoBack53();};

// ---------------------------------------------------------------- scheduling: native alarms + derived notifications
let schedTimer=null,lastNotifSig='';
function schedule53(){clearTimeout(schedTimer);schedTimer=setTimeout(()=>{syncAlarms().catch(e=>console.warn('alarms',e));syncDerived().catch(e=>console.warn('notifs',e));pushWidget();},1200);}
async function syncAlarms(){const p=SBN();if(!p)return;const d=dev();
 // one-time alarms that already rang are switched off
 let changed=false;for(const a of d.alarms||[]){if(a.on&&!a.days?.length&&a.onceAt&&a.onceAt<=Date.now()){a.on=false;changed=true;}}if(changed)try{localStorage.setItem(DEV_KEY,JSON.stringify(d));}catch{}
 const user=[];(d.alarms||[]).forEach((a,i)=>{if(!a.on)return;alarmNext(a).slice(0,16).forEach((at,k)=>user.push({id:100000+i*20+k,at,title:'⏰ '+(a.label||'منبه'),body:new Date(at).toLocaleTimeString('ar-IQ',{hour:'numeric',minute:'2-digit'}),sound:a.sound?.uri||d.alarmSound?.uri||'',loop:true,vibrate:a.vibrate!==false,snooze:Number(a.snooze)||10}));});
 await p.setAlarms({kind:'alarm',alarms:user});
 const todo=sectionEntries('todo').filter(t=>isRealAlarm(t)&&!t.done&&t.due).map(t=>({t,at:new Date(t.due).getTime()-leadMs(t)})).filter(x=>x.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,200);
 await p.setAlarms({kind:'todo',alarms:todo.map((x,i)=>({id:500000+i,at:x.at,title:'⏰ '+String(x.t.title||'موعد').slice(0,80),body:(x.t.notes||'').slice(0,120)||fmtDate(x.t.due)+' · '+x.t.due.slice(11),sound:d.alarmSound?.uri||'',loop:true,vibrate:true,snooze:10}))});
 const pr=[];const ad=d.adhan||{};if(Object.values(ad).some(Boolean)){const now=new Date();for(let off=0;off<10;off++){const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+off);const t=prayerTimes(day);PRAYERS.forEach(([k,n],pi)=>{if(ad[k]&&t[k]>now)pr.push({id:300000+off*10+pi,at:t[k].getTime(),title:'🕌 حان وقت صلاة '+n,body:city()[0]+' · '+hm(t[k]),sound:d.adhanSound?.uri||'',loop:false,vibrate:false,snooze:5});});}}
 await p.setAlarms({kind:'prayer',alarms:pr});}
const prevSyncTodo53=syncNativeTodo;
syncNativeTodo=async function(item){if(item&&isRealAlarm(item)){const plugin=nativeNotifs();if(plugin)await plugin.cancel({notifications:[{id:notificationId(item.id)}]}).catch(()=>{});return;}return prevSyncTodo53(item);};
function derivedList(){const out=[],now=Date.now(),lim=now+62*864e5;const at=(dateStr,h,m=0)=>{const d=new Date(dateStr+'T12:00');d.setHours(h,m,0,0);return d.getTime();};const push=(key,ms,title,body)=>{if(ms>now&&ms<lim)out.push({key,at:ms,title,body});};
 for(const x of sectionEntries('documents')){if(!x.expiry)continue;for(const b of [180,30,7,0])push('doc'+x.id+b,at(addDaysStr(x.expiry,-b),10),'🪪 '+(x.docType||'مستمسك')+' · '+(x.person||''),b?`ينتهي بعد ${b} يوم (${fmtDate(x.expiry)})`:'ينتهي اليوم!');}
 for(const b of sectionEntries('bills')){if(b.active==='متوقف')continue;for(const mo of [today().slice(0,7),addDaysStr(today().slice(0,7)+'-01',32).slice(0,7)]){if(billPaid(b,mo))continue;const due=billDue(b,mo),before={'قبل يوم':1,'قبل 3 أيام':3,'قبل أسبوع':7}[b.remind]||0;push('bill'+b.id+mo,at(addDaysStr(due,-before),10),'🧾 '+b.title,`${money(b.amount,b.currency)} · يستحق ${fmtDate(due)}`);if(before)push('billd'+b.id+mo,at(due,10),'🧾 اليوم: '+b.title,money(b.amount,b.currency));}}
 for(const x of sectionEntries('debts')){if(x.status==='مسدد'||!x.due)continue;push('debt'+x.id,at(x.due,10),'🤝 موعد سداد: '+x.person,`${String(x.direction).startsWith('إلي')?'تطلبه':'عليك'} ${money(RM_D(x),x.currency)}`);}
 for(const x of sectionEntries('school')){if(x.kind==='امتحان'&&x.date)push('exam'+x.id,at(addDaysStr(x.date,-1),20),'📚 امتحان باچر: '+(x.child||''),x.subject||'');if(x.kind==='اجتماع أولياء أمور'&&x.date)push('meet'+x.id,at(x.date,8),'🏫 اجتماع أولياء الأمور',(x.child||'')+' '+(x.subject||''));}
 for(const c of sectionEntries('clients')){const d=clientDue(c);if(d)push('cl'+c.id+d,at(d,9,30),'👥 متابعة: '+c.title,c.company||c.phone||'');}
 for(const o of upcomingOccasions(60)){const ds=localDate(o.date);if(o.in>0)push('occ'+ds,at(addDaysStr(ds,-1),20),'📿 باچر: '+o.text,o.h.d+' '+HIJRI_MONTHS[o.h.m-1]);push('occd'+ds,at(ds,8),'📿 اليوم: '+o.text,o.h.d+' '+HIJRI_MONTHS[o.h.m-1]);}
 const br=dev().brief;if(br?.on!==false){const [h,m]=String(br?.time||'07:00').split(':').map(Number);for(let i=0;i<3;i++){const ds=addDaysStr(today(),i);push('brief'+ds,at(ds,h,m),'🌅 صباح الخير · موجز اليوم',briefText(ds));}}
 return out.sort((a,b)=>a.at-b.at).slice(0,64);}
function briefText(ds){const tasks=sectionEntries('dailyTasks').filter(x=>x.date===ds&&!x.done).length,appts=sectionEntries('todo').filter(x=>!x.done&&x.due?.startsWith(ds)).sort((a,b)=>a.due.localeCompare(b.due));const P=updCache('prices')?.data?.pasha,h=hijriParts(new Date(ds+'T12:00')),w=updCache('weather_'+P53.city)?.data;
 const first=appts[0]?` · أولها ${appts[0].due.slice(11)} ${String(appts[0].title).slice(0,40)}`:'';const bills=sectionEntries('bills').filter(b=>b.active!=='متوقف'&&!billPaid(b,ds.slice(0,7))&&billDue(b,ds.slice(0,7))===ds).length;
 return [`✅ ${tasks} مهام`,`⏰ ${appts.length} مواعيد${first}`,bills?`🧾 ${bills} التزام يستحق`:'',P?.sell?`💵 ${fmtNum(P.sell*100)}`:'',w?`${WMO(w.code)[0]} ${Math.round(w.t)}°`:'',h?`🌙 ${h.d} ${HIJRI_MONTHS[h.m-1]}`:''].filter(Boolean).join(' · ');}
async function syncDerived(){const p=LNP();if(!p||!isNative())return;const perm=await p.checkPermissions().catch(()=>({}));if(perm.display!=='granted')return;
 const list=derivedList();const sig=JSON.stringify(list.map(x=>[x.key,x.at,x.title,x.body]));if(sig===lastNotifSig)return;lastNotifSig=sig;
 let old=[];try{old=JSON.parse(localStorage.getItem('sb53_notif_ids')||'[]');}catch{}
 if(old.length)await p.cancel({notifications:old.map(id=>({id}))}).catch(()=>{});
 const notifs=list.map(x=>({id:(hash53('d53:'+x.key)%900000000)+1000000000,title:x.title,body:x.body,schedule:{at:new Date(x.at),allowWhileIdle:true}}));
 if(notifs.length)await p.schedule({notifications:notifs});try{localStorage.setItem('sb53_notif_ids',JSON.stringify(notifs.map(n=>n.id)));}catch{}}

// ---------------------------------------------------------------- home: tiles (+ weather, next alarm), prayer strip, budget
tilesHtml=function(){const now=Date.now(),pend=pendingReminders(),over=pend.filter(t=>new Date(t.due).getTime()<now).length,soon=pend.filter(t=>{const ms=new Date(t.due).getTime();return ms>=now&&ms<=now+864e5;}).length;
 const tasks=sectionEntries('dailyTasks').filter(x=>x.date===dashDate).length+sectionEntries('todo').filter(x=>x.due?.startsWith(dashDate)).length,open=sectionEntries('todo').filter(x=>!x.done&&x.due).length;
 const P=updCache('prices')?.data?.pasha,h=hijriParts(new Date()),w=updCache('weather_'+P53.city)?.data,na=nextAlarmInfo();setTimeout(()=>loadWeather(),200);
 const T=(tone,ico,val,label,attrs,sm)=>`<button type="button" class="tile" style="--tone:${tone}" ${attrs}><span class="ti">${ico}</span><b class="${sm?'sm':''}">${val}</b><span>${label}</span></button>`;
 return `<div id="dashTiles"><div class="tiles">${[
  T(toneOf('dailyTasks'),'✅',tasks,'مهام اليوم','data-action="dash-scroll" data-target="dashTasks"'),
  T(toneOf('todo'),'📌',open,'مواعيد','data-action="navigate" data-target="todo"'),
  T(toneOf('quickNotes'),'🗒️',sectionEntries('quickNotes').length,'ملاحظاتي','data-action="navigate" data-target="quickNotes"'),
  T('#4fd69c','💵',P?.sell?fmtNum(P.sell*100):'—','100$ بغداد','data-x="go" data-nav="news" data-sub="prices"'),
  T('#a78bfa','🌙',h?esc(h.d+' '+HIJRI_MONTHS[h.m-1]):'—','هجري ⇄ ميلادي','data-x="hijri-conv"',true),
  T('#38bdf8',w?WMO(w.code)[0]:'🌡️',w?Math.round(w.t)+'°':'—',esc(city()[0]),'data-x="weather"'),
  T(toneOf('alarms'),'⏰',na?esc(new Date(na.at).toLocaleTimeString('ar-IQ',{hour:'numeric',minute:'2-digit'})):'—','المنبه','data-action="navigate" data-target="alarms"',true),
  T(toneOf('voiceNotes'),'🎙️',sectionEntries('voiceNotes').length,'تسجيلاتي','data-action="navigate" data-target="voiceNotes"')].join('')}</div>${prayerStripHtml()}</div>`;};
function budgetHtml(){const b=P53.budgets||{},cats=Object.keys(b).filter(k=>Number(b[k])>0);const month=dashDate.slice(0,7);const spent=c=>sectionEntries('expenses').filter(x=>x.date?.startsWith(month)&&(x.category||'أخرى')===c).reduce((s,x)=>s+Number(x.amount||0),0);
 return `<div class="budget"><div class="label-row" style="margin-bottom:6px"><b style="font-size:12px">🎯 الميزانية الشهرية</b><button type="button" class="tr-btn" data-x="budget-edit">${cats.length?'تعديل':'＋ حدد ميزانية'}</button></div>${cats.map(c=>{const s=spent(c),l=Number(b[c]),pc=Math.min(100,Math.round(s/l*100));return `<div class="bud-row"><span>${esc(c)}</span><div class="bud-bar"><i style="width:${pc}%;background:${s>l?'#ff7d8a':pc>=80?'#f5c26b':'#4fd69c'}"></i></div><small dir="ltr">${fmtNum(s)} / ${fmtNum(l)}</small></div>`;}).join('')}</div>`;}
{const prevDash53=dashboardHtml;dashboardHtml=function(){return prevDash53().replace('<form data-form="entry" data-section="expenses"',budgetHtml()+'<form data-form="entry" data-section="expenses"');};}
const prevSave53=saveEntry;
saveEntry=async function(form){const sec=form.dataset.section;await prevSave53(form);if(sec==='expenses'){const fd=new FormData(form);const c=String(fd.get('category')||'أخرى'),l=Number((P53.budgets||{})[c]);if(l>0){const m=today().slice(0,7);const s=sectionEntries('expenses').filter(x=>x.date?.startsWith(m)&&(x.category||'أخرى')===c).reduce((a,x)=>a+Number(x.amount||0),0);if(s>l)toast(`⚠️ تجاوزت ميزانية «${c}»: ${fmtNum(s)} من ${fmtNum(l)}`,true);else if(s>=l*.8)toast(`🎯 وصلت ${Math.round(s/l*100)}% من ميزانية «${c}»`);}}};

// ---------------------------------------------------------------- section pages
const sortBy=(arr,k,dir=1)=>arr.slice().sort((a,b)=>String(a[k]||'9999').localeCompare(String(b[k]||'9999'))*dir);
const head=(sec,title,count,add='＋ إضافة')=>`<div class="section-items-head" style="margin-top:6px"><h3>${title} <span class="chip">${count}</span></h3><button class="btn" type="button" data-action="add-entry" data-section="${sec}">${add}</button></div>`;
const fab=sec=>`<button class="fab" type="button" data-action="add-entry" data-section="${sec}" aria-label="إضافة" title="إضافة">＋</button>`;
const sumCard=(tone,label,val,sub='')=>`<div class="price-card" style="border-color:color-mix(in srgb,${tone} 40%,transparent)"><div class="price-lbl">${label}</div><div class="price-val" style="color:${tone}">${val}</div>${sub?`<div class="price-sub">${sub}</div>`:''}</div>`;
customPages.alarms=()=>{refreshAlarmSetup();return alarmsHtml();};
customPages.documents=()=>{const rows=sortBy(sectionEntries('documents'),'expiry');const exp=rows.filter(x=>docStatus(x)[0]==='منتهي').length,soon=rows.filter(x=>{const d=daysBetween(today(),x.expiry);return d>=0&&d<=180;}).length;
 return `<div class="page-panel"><div class="price-grid" style="margin-bottom:10px">${sumCard('#ff7d8a','منتهية',exp)}${sumCard('#f5c26b','تنتهي خلال 6 أشهر',soon)}${sumCard('#4fd69c','الكل',rows.length)}</div><p class="hint">ينبهك التطبيق قبل الانتهاء بـ 6 أشهر وشهر وأسبوع. الأرقام الكاملة والصور خليها بالخزنة المشفرة.</p>${head('documents','المستمسكات',rows.length)}${listHtml('documents',rows,'أضف جواز أو بطاقة حتى يتابع التطبيق تاريخ انتهائها.',true)}</div>${fab('documents')}`;};
let schoolChild='الكل';
customPages.school=()=>{const all=sectionEntries('school'),kids=[...new Set([...(P53.kids||[]).map(k=>k.name),...all.map(x=>x.child).filter(Boolean)])];if(schoolChild!=='الكل'&&!kids.includes(schoolChild))schoolChild='الكل';
 const rows=all.filter(x=>schoolChild==='الكل'||x.child===schoolChild),t=today();const exams=sortBy(rows.filter(x=>x.kind==='امتحان'&&x.date>=t),'date');
 const grades=sortBy(rows.filter(x=>x.kind==='درجة'&&Number(x.max)>0),'date');const subj={};for(const g of grades){const k=g.subject||'عام';(subj[k]=subj[k]||[]).push(g.grade/g.max*100);}
 const yearStart=(new Date().getMonth()>=8?new Date().getFullYear():new Date().getFullYear()-1)+'-09-01';const fees=rows.filter(x=>x.kind==='قسط أو مصروف'&&x.date>=yearStart).reduce((s,x)=>s+Number(x.amount||0),0);
 const sched=rows.filter(x=>x.kind==='الجدول الأسبوعي').sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
 const chart=gradeChart(grades.slice(-14));
 return `<div class="page-panel"><div class="filter-row">${['الكل',...kids].map(k=>`<button type="button" class="filter-chip ${schoolChild===k?'active':''}" data-x="kid-filter" data-v="${esc(k)}">${esc(k)}</button>`).join('')}<button type="button" class="filter-chip" data-x="kid-add">＋ طفل</button></div>
 <div class="price-grid" style="margin-bottom:12px">${sumCard('#38bdf8','امتحانات قادمة',exams.length,exams[0]?esc((exams[0].subject||'')+' · '+fmtDate(exams[0].date)):'')}${sumCard('#4fd69c','معدل الدرجات',grades.length?Math.round(grades.reduce((s,g)=>s+g.grade/g.max*100,0)/grades.length)+'%':'—',grades.length+' درجة')}${sumCard('#f5c26b','أقساط ومصاريف السنة',fmtMoney(fees),'من 1 أيلول')}</div>
 ${exams.length?`<div class="sec-h">📅 الامتحانات القادمة</div>${listHtml('school',exams.slice(0,6),'',true)}`:''}
 ${grades.length?`<div class="sec-h">📈 الدرجات</div>${chart}<div class="subj-list">${Object.entries(subj).map(([k,v])=>`<span class="chip">${esc(k)}: ${Math.round(v.reduce((a,b)=>a+b,0)/v.length)}%</span>`).join('')}</div>`:''}
 ${sched?`<div class="sec-h">🗓 الجدول الأسبوعي${sched.child?' · '+esc(sched.child):''}</div><div class="panel" style="white-space:pre-wrap;font-size:13px;line-height:1.9">${esc(sched.notes||sched.subject||'')}</div>`:''}
 ${head('school','كل السجلات',rows.length)}${listHtml('school',rows)}</div>${fab('school')}`;};
function gradeChart(gs){if(gs.length<2)return '';const W=320,H=110,pts=gs.map((g,i)=>[10+i*(W-20)/(gs.length-1),H-10-(g.grade/g.max)*(H-20)]);
 return `<svg class="g-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="تطور الدرجات"><line x1="10" x2="${W-10}" y1="${H-10-.5*(H-20)}" y2="${H-10-.5*(H-20)}" stroke="rgba(255,255,255,.12)" stroke-dasharray="4 4"/><polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="${pts.map(p=>p.join(',')).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${gs[i].grade/gs[i].max>=.5?'#4fd69c':'#ff7d8a'}"/>`).join('')}</svg>`;}
customPages.debts=()=>{const rows=sectionEntries('debts'),open=rows.filter(x=>x.status!=='مسدد');const sum=(dir,cur)=>open.filter(x=>String(x.direction||'').startsWith(dir)&&(x.currency||'دينار')===cur).reduce((s,x)=>s+RM_D(x),0);
 return `<div class="page-panel"><div class="price-grid" style="margin-bottom:12px">${sumCard('#4fd69c','⬅️ إلي (أطلب)',fmtMoney(sum('إلي','دينار')),sum('إلي','دولار')?'+ $'+fmtNum(sum('إلي','دولار'),2):'')}${sumCard('#ff7d8a','➡️ عليّ',fmtMoney(sum('علي','دينار')),sum('علي','دولار')?'+ $'+fmtNum(sum('علي','دولار'),2):'')}${sumCard('#93a2b8','ديون مفتوحة',open.length)}</div>
 ${head('debts','الديون المفتوحة',open.length)}${listHtml('debts',sortBy(open,'due'),'ماكو ديون مفتوحة.',true)}${rows.length>open.length?`<div class="sec-h">✓ المسددة</div>${listHtml('debts',rows.filter(x=>x.status==='مسدد'))}`:''}</div>${fab('debts')}`;};
customPages.bills=()=>{const rows=sectionEntries('bills'),act=rows.filter(b=>b.active!=='متوقف'),m=today().slice(0,7);const tot=cur=>act.filter(b=>(b.currency||'دينار')===cur).reduce((s,b)=>s+Number(b.amount||0),0);const left=act.filter(b=>!billPaid(b));
 return `<div class="page-panel"><div class="price-grid" style="margin-bottom:12px">${sumCard('#8b9cff','مجموع الشهر',fmtMoney(tot('دينار')),tot('دولار')?'+ $'+fmtNum(tot('دولار'),2):'')}${sumCard('#4fd69c','مدفوع هالشهر',act.length-left.length+' / '+act.length)}${sumCard('#ff7d8a','متأخر',left.filter(b=>billDue(b)<today()).length)}</div><p class="hint">لما تضغط «✓ دفعت هالشهر» ينضاف المبلغ تلقائياً للمصروفات (تصنيف فواتير وخدمات). التذكير يجيك حسب اختيارك قبل الاستحقاق.</p>
 ${head('bills','التزامات '+m,act.length)}${listHtml('bills',act.slice().sort((a,b)=>billDue(a).localeCompare(billDue(b))),'أضف المولدة والإيجار والانترنت...',true)}${rows.length>act.length?`<div class="sec-h">⏸ متوقفة</div>${listHtml('bills',rows.filter(b=>b.active==='متوقف'))}`:''}</div>${fab('bills')}`;};
let salesMonth=today().slice(0,7);
function workDaysLeft(month){const [y,m]=month.split('-').map(Number),dim=new Date(y,m,0).getDate(),t=new Date();let n=0;for(let d=1;d<=dim;d++){const x=new Date(y,m-1,d);if(x.getDay()!==5&&localDate(x)>=localDate(t))n++;}return n;}
customPages.sales=()=>{const rows=sectionEntries('sales').filter(x=>x.date?.startsWith(salesMonth)),tg=(P53.salesTargets||{})[salesMonth]||{};const done=rows.reduce((s,x)=>s+Number(x.amount||0),0),units=rows.reduce((s,x)=>s+Number(x.units||0),0);
 const pc=tg.amount?Math.min(999,Math.round(done/tg.amount*100)):0,left=Math.max(0,(tg.amount||0)-done),wd=salesMonth===today().slice(0,7)?workDaysLeft(salesMonth):0;
 return `<div class="page-panel"><div class="date-switch"><button class="btn small secondary" data-x="sales-month" data-d="-1">◀</button><b>${esc(new Date(salesMonth+'-15').toLocaleDateString('ar-IQ',{month:'long',year:'numeric'}))}</b><button class="btn small secondary" data-x="sales-month" data-d="1">▶</button></div>
 <section class="panel toned" style="--tone:${toneOf('sales')};margin-bottom:12px"><div class="panel-head" style="margin-bottom:8px"><h2 class="panel-title"><span class="t-ico">🎯</span>${tg.amount?pc+'% من التارگت':'ما محدد تارگت'}</h2><button type="button" class="btn secondary small" data-x="sales-target">${tg.amount?'تعديل التارگت':'＋ حدد التارگت'}</button></div>
 <div class="math-progress" style="height:12px"><i style="width:${Math.min(100,pc)}%;background:linear-gradient(90deg,#22c55e,#3dd6b5)"></i></div>
 <div class="price-grid" style="margin-top:10px">${sumCard('#22c55e','المتحقق',fmtMoney(done),units?units+' وحدة'+(tg.units?' من '+tg.units:''):'')}${sumCard('#f5c26b','الباقي',tg.amount?fmtMoney(left):'—')}${sumCard('#60a5fa','المطلوب يومياً',tg.amount&&wd?fmtMoney(Math.ceil(left/wd)):'—',wd?wd+' يوم دوام باقي (بدون الجمعة)':'')}</div>${salesChart(rows,tg.amount)}</section>
 ${head('sales','مبيعات الشهر',rows.length,'＋ تسجيل مبيعات')}${listHtml('sales',rows)}<div class="form-footer"><button type="button" class="btn secondary small" data-x="excel">📊 تقرير Excel</button></div></div>${fab('sales')}`;};
function salesChart(rows,target){const [y,m]=salesMonth.split('-').map(Number),dim=new Date(y,m,0).getDate();if(!rows.length&&!target)return '';const per=Array(dim+1).fill(0);for(const r of rows)per[Number(r.date.slice(8,10))]+=Number(r.amount||0);let c=0;const cum=per.map(v=>c+=v);
 const top=Math.max(target||0,c)||1,W=320,H=120,X=d=>10+(d-1)*(W-20)/(dim-1),Y=v=>H-12-v/top*(H-24);const lastDay=salesMonth===today().slice(0,7)?new Date().getDate():dim;
 return `<svg class="g-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="المبيعات التراكمية">${target?`<line x1="${X(1)}" y1="${Y(0)}" x2="${X(dim)}" y2="${Y(target)}" stroke="#f5c26b" stroke-width="1.5" stroke-dasharray="5 4"/>`:''}<polyline fill="none" stroke="#22c55e" stroke-width="2.5" points="${Array.from({length:lastDay},(_,i)=>X(i+1)+','+Y(cum[i+1])).join(' ')}"/></svg><p class="hint" style="margin:0">الأخضر: المتحقق تراكمياً · المتقطع: مسار التارگت</p>`;}
customPages.clients=()=>{const rows=sectionEntries('clients'),t=today();const due=rows.filter(c=>{const d=clientDue(c);return d&&d<=t;}),soon=rows.filter(c=>{const d=clientDue(c);return d&&d>t&&d<=addDaysStr(t,7);});
 return `<div class="page-panel"><div class="price-grid" style="margin-bottom:12px">${sumCard('#ff7d8a','متابعة مستحقة',due.length)}${sumCard('#f5c26b','خلال أسبوع',soon.length)}${sumCard('#06b6d4','كل العملاء',rows.length)}</div>
 ${due.length?`<div class="sec-h">🔔 يحتاجون متابعة اليوم</div>${listHtml('clients',due,'',true)}`:''}${soon.length?`<div class="sec-h">📅 خلال أسبوع</div>${listHtml('clients',soon,'',true)}`:''}
 ${head('clients','كل العملاء',rows.length)}${listHtml('clients',rows.slice().sort((a,b)=>String(a.title).localeCompare(String(b.title),'ar')),'أضف عملاءك، ويذكّرك التطبيق بموعد المتابعة.',true)}</div>${fab('clients')}`;};

// ---------------------------------------------------------------- Excel report (minimal .xlsx writer, no library)
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zipStore(files){const enc=new TextEncoder(),parts=[],central=[];let off=0;
 for(const [name,str] of files){const nb=enc.encode(name),data=enc.encode(str),crc=crc32(data);const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nb.length,true);
  parts.push(new Uint8Array(h.buffer),nb,data);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);central.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+data.length;}
 const cs=central.reduce((s,a)=>s+a.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
const xesc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
function colName(i){let s='';i++;while(i){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26);}return s;}
function sheetXml(rows){return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols><col min="1" max="12" width="20" customWidth="1"/></cols><sheetData>${rows.map((r,ri)=>`<row r="${ri+1}">${r.map((v,ci)=>{const ref=colName(ci)+(ri+1),s=ri===0?' s="1"':'';return typeof v==='number'&&Number.isFinite(v)?`<c r="${ref}"${s}><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;}).join('')}</row>`).join('')}</sheetData></worksheet>`;}
function buildXlsx(sheets){const files=[['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
 ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView rightToLeft="1"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${xesc(s[0].slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
 ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
 ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F766E"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'],
 ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(s[1])])];return zipStore(files);}
function reportSheets(month){const E=s=>sectionEntries(s),inM=x=>(x.date||'').startsWith(month);const exp=E('expenses').filter(inM),cats={};for(const x of exp)cats[x.category||'أخرى']=(cats[x.category||'أخرى']||0)+Number(x.amount||0);
 const sales=E('sales').filter(inM),tg=(P53.salesTargets||{})[month]||{},sd=sales.reduce((s,x)=>s+Number(x.amount||0),0),openD=E('debts').filter(x=>x.status!=='مسدد');
 const summary=[['البند','القيمة'],['الشهر',month],['مجموع المصاريف (د.ع)',exp.reduce((s,x)=>s+Number(x.amount||0),0)],...Object.entries(cats).map(([k,v])=>['مصاريف: '+k,v]),['المبيعات المتحققة',sd],['تارگت المبيعات',tg.amount||''],['نسبة التحقق %',tg.amount?Math.round(sd/tg.amount*100):''],['ديون إلي (دينار)',openD.filter(x=>String(x.direction).startsWith('إلي')&&x.currency!=='دولار').reduce((s,x)=>s+RM_D(x),0)],['ديون عليّ (دينار)',openD.filter(x=>String(x.direction).startsWith('علي')&&x.currency!=='دولار').reduce((s,x)=>s+RM_D(x),0)],['الالتزامات الشهرية (دينار)',E('bills').filter(b=>b.active!=='متوقف'&&b.currency!=='دولار').reduce((s,b)=>s+Number(b.amount||0),0)],['مهام منجزة بالشهر',E('todo').filter(x=>x.done&&(x.due||'').startsWith(month)).length]];
 return [['الملخص',summary],['المصاريف',[['التاريخ','البند','التصنيف','المبلغ'],...exp.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[x.date,x.title,x.category||'',Number(x.amount)||0])]],
  ['المبيعات',[['التاريخ','المنتج','العميل','القيمة','العدد','ملاحظات'],...sales.map(x=>[x.date,x.product||'',x.client||'',Number(x.amount)||0,Number(x.units)||'',x.notes||''])]],
  ['الديون',[['الشخص','الاتجاه','المبلغ','المسدد','الباقي','العملة','موعد السداد','الحالة'],...E('debts').map(x=>[x.person,x.direction,Number(x.amount)||0,Number(x.paid)||0,RM_D(x),x.currency||'دينار',x.due||'',x.status||''])]],
  ['الالتزامات',[['الالتزام','التصنيف','المبلغ','العملة','اليوم','الحالة','مدفوع هالشهر'],...E('bills').map(b=>[b.title,b.category||'',Number(b.amount)||0,b.currency||'دينار',Number(b.day)||'',b.active||'',billPaid(b,month)?'نعم':'لا'])]],
  ['العملاء',[['الاسم','الشركة','الهاتف','النوع','آخر تواصل','المتابعة القادمة'],...E('clients').map(c=>[c.title,c.company||'',c.phone||'',c.type||'',c.lastContact||'',clientDue(c)])]],
  ['المستمسكات',[['الشخص','النوع','تاريخ الانتهاء','الحالة'],...E('documents').map(x=>[x.person,x.docType||'',x.expiry||'',docStatus(x)[0]])]],
  ['الصيانة',[['التاريخ','النوع','العداد','الكلفة','القادمة عند'],...E('maintenance').map(x=>[x.date||'',x.type||'',Number(x.mileage)||'',Number(x.cost)||0,Number(x.nextMileage)||''])]],
  ['المهام',[['الموعد','المهمة','الأولوية','منجزة'],...E('todo').filter(x=>(x.due||'').startsWith(month)).map(x=>[x.due,x.title,x.priority||'',x.done?'نعم':'لا'])]]];}
async function saveBlobFile(blob,name,mime){const FS=nativePlugin('Filesystem'),FO=nativePlugin('FileOpener');
 if(!FS){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return 'التنزيلات';}
 const path='SecondBrain/'+name,data=bytesToB64(await blob.arrayBuffer());let dir='DOCUMENTS';try{await FS.writeFile({path,data,directory:dir,recursive:true});}catch{dir='CACHE';await FS.writeFile({path,data,directory:dir,recursive:true});}
 if(FO){const {uri}=await FS.getUri({path,directory:dir});FO.open({filePath:uri,contentType:mime,openWithDefault:false}).catch(()=>toast('انحفظ الملف، بس ماكو تطبيق يفتحه (نصّب Excel أو Google Sheets)',true));}
 return dir==='DOCUMENTS'?'Documents/SecondBrain':'ذاكرة التطبيق';}
function openExcel(){const m=today().slice(0,7);openModal('📊 تقرير Excel',`<div class="field"><label>الشهر</label><input class="control" id="xlMonth" type="month" value="${m}"></div><p class="hint">ملف بيه: ملخص الشهر، المصاريف، المبيعات، الديون، الالتزامات، العملاء، المستمسكات، الصيانة، والمهام. ينفتح بـ Excel أو Google Sheets.</p><div class="form-footer"><button type="button" class="btn" data-x="excel-go">⬇️ تجهيز الملف</button></div>`);}

// ---------------------------------------------------------------- custom sections
const CS_TYPES=[['text','نص'],['number','رقم'],['date','تاريخ'],['select','قائمة اختيار'],['textarea','نص طويل'],['url','رابط']];
const CS_TONES=['#f472b6','#a3e635','#fb923c','#22d3ee','#c084fc','#facc15'];
function registerCustomSections(){let g=NAV_GROUPS.find(x=>x[0]==='أقسامي');
 for(const cs of P53.customSections||[]){if(!/^cs_[a-z0-9]{4,20}$/.test(cs.id))continue;
  schemas[cs.id]=[field('title',cs.fields?.[0]?.label||'العنوان','text',{required:true}),...(cs.fields||[]).slice(1).map((f,i)=>field('f'+(i+1),String(f.label||'حقل').slice(0,60),CS_TYPES.some(t=>t[0]===f.type)?f.type:'text',f.type==='select'?{options:String(f.options||'').split(/[،,]/).map(s=>s.trim()).filter(Boolean).slice(0,30)}:f.type==='number'?{min:0,step:'any'}:{}))];
  const name=String(cs.name||'قسم').slice(0,40),icon=String(cs.icon||'📁').slice(0,4);
  sections[cs.id]={name,icon,desc:'قسم مخصص'};const ni=navItems.find(n=>n[0]===cs.id);if(ni){ni[1]=name;ni[2]=icon;}else navItems.push([cs.id,name,icon,'قسم مخصص']);
  TONES[cs.id]=cs.tone||CS_TONES[hash53(cs.id)%CS_TONES.length];if(!g){g=['أقسامي',[]];NAV_GROUPS.splice(NAV_GROUPS.length-1,0,g);}if(!g[1].includes(cs.id))g[1].push(cs.id);}
 if(g)g[1]=g[1].filter(id=>(P53.customSections||[]).some(c=>c.id===id));}
function openCsEditor(id){const cs=(P53.customSections||[]).find(c=>c.id===id)||{id:'',name:'',icon:'📁',fields:[{label:'العنوان',type:'text'},{label:'التاريخ',type:'date'},{label:'ملاحظات',type:'textarea'}]};
 const row=(f,i)=>`<div class="cs-field"><input class="control" data-csl="${i}" value="${esc(f.label||'')}" placeholder="اسم الحقل"><select class="control" data-cst="${i}" ${i===0?'disabled':''}>${CS_TYPES.map(([v,n])=>`<option value="${v}" ${f.type===v?'selected':''}>${n}</option>`).join('')}</select><input class="control" data-cso="${i}" value="${esc(f.options||'')}" placeholder="الخيارات: أ، ب، ج" style="${f.type==='select'?'':'display:none'}">${i?`<button type="button" class="btn small ghost" data-x="cs-rm" data-i="${i}">✕</button>`:'<span></span>'}</div>`;
 openModal(id?'🧱 تعديل القسم':'🧱 قسم جديد',`<div class="form-grid"><div class="field"><label>اسم القسم</label><input class="control" id="csName" value="${esc(cs.name)}" placeholder="مثلاً: الأدوية، الهوايات، الاشتراكات"></div><div class="field"><label>أيقونة (إيموجي)</label><input class="control" id="csIcon" value="${esc(cs.icon)}" maxlength="4"></div></div>
 <div class="sec-h">الحقول <span class="hint">(الأول هو العنوان)</span></div><div id="csFields">${cs.fields.map(row).join('')}</div><div class="form-footer"><button type="button" class="btn secondary small" data-x="cs-add-field">＋ حقل</button></div>
 <div class="form-footer"><button type="button" class="btn" data-x="cs-save" data-id="${esc(cs.id)}">✓ حفظ القسم</button>${id?`<button type="button" class="btn danger" data-x="cs-del" data-id="${esc(id)}">حذف القسم</button>`:''}</div>`);window.__csRow=row;}
function csCollect(){return [...document.querySelectorAll('#csFields .cs-field')].map(r=>({label:r.querySelector('[data-csl]').value.trim(),type:r.querySelector('[data-cst]').value,options:r.querySelector('[data-cso]').value.trim()})).filter(f=>f.label);}

// ---------------------------------------------------------------- settings page additions
async function refreshAlarmSetup(){const p=SBN();if(!p)return;try{window.__alarmSetup=await p.checkAlarmSetup();}catch{}}
const prevSettings53=settingsHtml;
settingsHtml=function(){const d=dev(),ok=window.__alarmSetup;setTimeout(()=>{refreshAlarmSetup().then(()=>{const b=$('#setupBox');if(b)b.innerHTML=setupRows();});},0);
 const cs=(P53.customSections||[]).map(c=>`<button type="button" class="filter-chip" data-x="cs-edit" data-id="${esc(c.id)}">${esc(c.icon)} ${esc(c.name)}</button>`).join('');
 const box=`<section class="panel toned" style="--tone:#f43f5e;margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🛡️</span>تجهيز المنبهات والإشعارات</h2></div><div id="setupBox">${setupRows()}</div></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🌅</span>موجز الصبح</h2><label class="switch"><input type="checkbox" id="briefOn" ${d.brief?.on!==false?'checked':''}><i></i></label></div><div class="input-row"><div class="field"><label>الوقت</label><input class="control" id="briefTime" type="time" value="${esc(d.brief?.time||'07:00')}"></div></div><p class="hint">إشعار كل صباح: مهام اليوم والمواعيد والالتزامات والدولار والطقس والتاريخ الهجري.</p></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🔐</span>قفل التطبيق بالبصمة</h2><label class="switch"><input type="checkbox" id="lockOn" ${d.lock?'checked':''} ${SBN()?'':'disabled'}><i></i></label></div><p class="hint">يطلب البصمة (أو رمز الشاشة) كل ما تفتح التطبيق أو ترجعله بعد دقيقة.${SBN()?'':' داخل تطبيق الأندرويد فقط.'}</p></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">💾</span>نسخة احتياطية تلقائية أسبوعية</h2><label class="switch"><input type="checkbox" id="autoBk" ${d.autoBackup!==false?'checked':''} ${SBN()?'':'disabled'}><i></i></label></div><p class="hint">كل 7 أيام تنحفظ نسخة كاملة بـ <b>Documents/SecondBrain/Backups</b> بذاكرة التلفون (تنحفظ آخر 4 نسخ). آخر نسخة تلقائية: ${d.lastAuto?esc(new Date(d.lastAuto).toLocaleString('ar-IQ')):'ماكو بعد'}.</p>${SBN()?'<button type="button" class="btn secondary small" data-x="autobk-now">💾 نسخة الآن</button>':''}</section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">📊</span>تقرير شهري Excel</h2><button type="button" class="btn secondary small" data-x="excel">تجهيز</button></div><p class="hint">كل بياناتك المهمة للشهر بملف Excel بعدة أوراق.</p></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🧱</span>أقسامي المخصصة</h2><button type="button" class="btn secondary small" data-x="cs-new">＋ قسم جديد</button></div><p class="hint">سوّي قسم بالحقول اللي تريدها (نص، رقم، تاريخ، قائمة...) ويطلع بالقائمة الجانبية ويتزامن ويا حسابك.</p><div class="filter-row">${cs||'<span class="hint">ماكو أقسام مخصصة بعد.</span>'}</div></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🛜</span>الراوتر</h2><button type="button" class="btn secondary small" data-x="router">فتح (${esc(routerIp())})</button></div></section>
 <section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🧩</span>ودجت الشاشة الرئيسية</h2></div><p class="hint">اضغط مطولاً على شاشة التلفون الرئيسية ← الأدوات (Widgets) ← «عقلي الثاني». يبيّن الدولار والصلاة القادمة ومهام اليوم وأقرب موعد، ويتحدث كل ما تفتح التطبيق.</p></section>`;
 return prevSettings53().replace(/<\/div>$/,box+'</div>');};
function setupRows(){const ok=window.__alarmSetup;if(!SBN())return '<p class="hint">داخل تطبيق الأندرويد فقط.</p>';if(!ok)return '<p class="hint">جاري الفحص...</p>';
 const r=(k,name,why)=>`<div class="setup-row"><span>${ok[k]?'✅':'⚠️'}</span><div><b>${name}</b><small>${why}</small></div>${ok[k]?'':`<button type="button" class="btn small secondary" data-x="open-setting" data-w="${k}">تفعيل</button>`}</div>`;
 return r('notifications','الإشعارات','للتذكيرات وموجز الصبح')+r('exact','المنبهات الدقيقة','حتى يرن بالدقيقة')+r('fullScreen','شاشة المنبه الكاملة','تطلع فوق شاشة القفل')+r('battery','إيقاف تحسين البطارية','حتى ما يأخّر النظام المنبه (مهم بسامسونج)')+'<div class="form-footer"><button type="button" class="btn ghost small" data-x="alarm-test">▶ تجربة منبه بعد 5 ثواني</button></div>';}

// ---------------------------------------------------------------- app lock
let hiddenAt=0,locking=false;
function lockShow(){const d=dev();if(!d.lock||!SBN()||locking)return;let l=$('#lock53');if(!l){l=document.createElement('div');l.id='lock53';l.innerHTML='<div class="lock-box"><div class="lock-ico">🧠</div><h2>عقلي الثاني</h2><p>التطبيق مقفول</p><button type="button" class="btn" data-x="unlock">🔓 فتح بالبصمة</button></div>';document.body.append(l);}l.classList.add('open');unlock53();}
async function unlock53(){const p=SBN();if(!p||locking)return;locking=true;try{await p.authenticate({title:'عقلي الثاني',subtitle:'افتح بالبصمة أو رمز الشاشة'});$('#lock53')?.classList.remove('open');}catch(e){}finally{locking=false;}}
{const A=nativePlugin('App');if(A)A.addListener('appStateChange',s=>{if(!s.isActive){hiddenAt=Date.now();}else{if(hiddenAt&&Date.now()-hiddenAt>60000)lockShow();hiddenAt=0;schedule53();}});}

// ---------------------------------------------------------------- weekly auto-backup (APK)
async function autoBackup(force=false){const FS=nativePlugin('Filesystem');const d=dev();if(!FS||(!force&&(d.autoBackup===false||(d.lastAuto&&Date.now()-Date.parse(d.lastAuto)<7*864e5))))return;
 try{const files=await getAll('files'),fp=[];for(const f of files)fp.push({id:f.id,name:f.name,mime:f.mime,encrypted:!!f.encrypted,iv:f.iv||null,data:bytesToB64(await f.blob.arrayBuffer())});
  const json=JSON.stringify({format:'SecondBrainPro',version:3,exportedAt:new Date().toISOString(),entries:await getAll('entries'),files:fp,meta:{security:await getMeta('security'),subjects:await getMeta('subjects'),prefs53:await getMeta('prefs53')}});
  const dir='DOCUMENTS',folder='SecondBrain/Backups',path=`${folder}/SecondBrain_Backup_${localDate(new Date())}.json`,CH=2*1048576;
  for(let o=0;o<json.length;o+=CH){const part=json.slice(o,o+CH);if(o===0)await FS.writeFile({path,data:part,directory:dir,encoding:'utf8',recursive:true});else await FS.appendFile({path,data:part,directory:dir,encoding:'utf8'});}
  try{const ls=await FS.readdir({path:folder,directory:dir});const names=(ls.files||[]).map(f=>typeof f==='string'?f:f.name).filter(n=>/^SecondBrain_Backup_.*\.json$/.test(n)).sort();for(const n of names.slice(0,-4))await FS.deleteFile({path:folder+'/'+n,directory:dir}).catch(()=>{});}catch{}
  setDev({lastAuto:new Date().toISOString()});await putMeta('lastBackup',new Date().toISOString());metaCache.lastBackup=new Date().toISOString();if(force)toast('💾 انحفظت النسخة بـ Documents/SecondBrain/Backups');if(activeSection==='settings'||activeSection==='dashboard')render();}
 catch(e){console.warn('auto backup',e);if(force)toast('تعذر حفظ النسخة: '+(e.message||e),true);}}

// ---------------------------------------------------------------- widget
function pushWidget(){const p=SBN();if(!p)return;const P=updCache('prices')?.data?.pasha,np=nextPrayer(),t=today();const tasks=sectionEntries('dailyTasks').filter(x=>x.date===t&&!x.done).length,appts=sectionEntries('todo').filter(x=>!x.done&&x.due).sort((a,b)=>a.due.localeCompare(b.due)),na=appts.find(x=>new Date(x.due)>new Date());
 p.updateWidget({title:'🧠 عقلي الثاني · '+(hijriParts(new Date())?hijriFmt(hijriParts(new Date())):''),lines:[`💵 دولار بغداد (100$): ${P?.sell?fmtNum(P.sell*100):'—'}`,np?`🕌 ${np.n}: ${hm(np.at)}`:'🕌 —',`✅ مهام اليوم: ${tasks} · 📌 مواعيد: ${appts.length}`,na?`⏰ ${na.due.slice(11)} ${fmtDate(na.due.slice(0,10))} · ${String(na.title).slice(0,40)}`:'⏰ ماكو مواعيد قادمة']}).catch(()=>{});}

// ---------------------------------------------------------------- hooks
const prevRefresh53=refresh;
refresh=async function(){await prevRefresh53();schedule53();};
const prevUpd53=refreshUpdView;
refreshUpdView=function(key){prevUpd53(key);if(key==='prices')pushWidget();};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')schedule53();});
setInterval(()=>{if(activeSection==='dashboard'&&document.visibilityState==='visible'&&!document.activeElement?.closest?.('form')){const s=document.querySelector('.pray-strip');if(s)s.outerHTML=prayerStripHtml();}},60000);

document.addEventListener('change',async e=>{const t=e.target;try{
 if(t.dataset?.alarmOn!==undefined){const d=dev(),a=d.alarms[Number(t.dataset.alarmOn)];if(a){a.on=t.checked;if(a.on&&!a.days?.length)a.onceAt=onceAtFor(a.time);setDev({alarms:d.alarms});render();}}
 else if(t.dataset?.adhan){const d=dev();d.adhan={...(d.adhan||{}),[t.dataset.adhan]:t.checked};setDev({adhan:d.adhan});if(t.checked&&!SBN())toast('الأذان يشتغل داخل تطبيق الأندرويد',true);}
 else if(t.id==='citySel'){P53.city=t.value;await savePrefs53();closeModal();render();openPrayer();loadWeather(true);schedule53();}
 else if(t.id==='briefOn'||t.id==='briefTime'){setDev({brief:{on:$('#briefOn').checked,time:$('#briefTime').value||'07:00'}});toast('تم حفظ موجز الصبح');}
 else if(t.id==='lockOn'){if(t.checked){const p=SBN();const av=await p.biometricAvailable();if(!av.available){t.checked=false;toast('البصمة أو قفل الشاشة غير مفعّل بالتلفون',true);return;}try{await p.authenticate({title:'تفعيل قفل التطبيق'});setDev({lock:true});toast('🔐 تم تفعيل القفل');}catch{t.checked=false;}}else setDev({lock:false});}
 else if(t.id==='autoBk'){setDev({autoBackup:t.checked});}
 else if(t.matches?.('[data-cst]')){const o=t.closest('.cs-field').querySelector('[data-cso]');o.style.display=t.value==='select'?'':'none';}
}catch(err){toast(err.message||'حدث خطأ',true);}});

document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-x]');if(!b)return;const x=b.dataset.x;lastAction=Date.now();
 try{switch(x){
 case 'prayer-open':openPrayer();break;
 case 'weather':openWeather();break;
 case 'adhan-sound':soundChooser(s=>{setDev({adhanSound:s});closeModal();openPrayer();});break;
 case 'adhan-test':{const d=dev();await SBN().testAlarm({title:'🕌 تجربة الأذان',sound:d.adhanSound?.uri||'',loop:false});toast('راح يشتغل بعد 5 ثواني');break;}
 case 'alarm-sound':soundChooser(s=>{setDev({alarmSound:s});render();});break;
 case 'alarm-test':{const p=SBN();if(!p){toast('داخل تطبيق الأندرويد فقط',true);break;}await p.testAlarm({title:'⏰ تجربة المنبه',sound:dev().alarmSound?.uri||'',loop:true});toast('⏰ راح يرن بعد 5 ثواني. سد الشاشة إذا تريد تجربه فوق القفل.');break;}
 case 'alarm-setup':{await refreshAlarmSetup();const ok=window.__alarmSetup||{};const order=['notifications','exact','fullScreen','battery'];const miss=order.find(k=>ok[k]===false);if(miss==='notifications'){await requestNativeNotificationPermissions();}else if(miss)await SBN().openSetting({which:miss});else toast('✅ كل شي جاهز');break;}
 case 'open-setting':if(b.dataset.w==='notifications')await requestNativeNotificationPermissions();else await SBN()?.openSetting({which:b.dataset.w});setTimeout(()=>refreshAlarmSetup().then(()=>{const bx=$('#setupBox');if(bx)bx.innerHTML=setupRows();}),1500);break;
 case 'alarm-edit':openAlarmEdit(Number(b.dataset.i));break;
 case 'al-day':b.classList.toggle('active');break;
 case 'al-all':{const all=[...document.querySelectorAll('#alDays [data-d]')];const on=!all.every(c=>c.classList.contains('active'));all.forEach(c=>c.classList.toggle('active',on));break;}
 case 'al-sound':soundChooser(s=>{const btn=$('#alSoundBtn');if(btn){btn.dataset.uri=s?.uri||'';btn.dataset.title=s?.title||'';btn.textContent='🎵 '+(s?.title||'النغمة الافتراضية');}});break;
 case 'al-save':{const i=Number(b.dataset.i),d=dev();const time=$('#alTime').value;if(!/^\d\d:\d\d$/.test(time))throw Error('اختار الوقت');const days=[...document.querySelectorAll('#alDays [data-d].active')].map(c=>Number(c.dataset.d));const sb=$('#alSoundBtn');
  const a={time,label:$('#alLabel').value.trim().slice(0,60),days,on:true,snooze:Number($('#alSnooze').value)||10,vibrate:$('#alVib').value==='1',sound:sb?.dataset.uri?{uri:sb.dataset.uri,title:sb.dataset.title}:null,onceAt:days.length?0:onceAtFor(time)};
  if(i>=0)d.alarms[i]=a;else d.alarms.push(a);setDev({alarms:d.alarms});closeModal();render();const n=alarmNext(a)[0];if(n){const m=Math.round((n-Date.now())/60000);toast(`⏰ يرن بعد ${m>=60?Math.floor(m/60)+' ساعة و'+(m%60)+' دقيقة':m+' دقيقة'}`);}if(!SBN())toast('المنبه يرن داخل تطبيق الأندرويد فقط',true);break;}
 case 'al-del':{const d=dev();d.alarms.splice(Number(b.dataset.i),1);setDev({alarms:d.alarms});closeModal();render();break;}
 case 'snd-tone':{const s=await pickSound(false);if(s){closeModal2();window.__soundCb?.(s);}break;}
 case 'snd-file':{const s=await pickSound(true);if(s){closeModal2();window.__soundCb?.(s);}break;}
 case 'snd-default':closeModal2();window.__soundCb?.(null);break;
 case 'm2-close':closeModal2();break;
 case 'budget-edit':{const cats=schemas.expenses.find(f=>f.name==='category').options;openModal('🎯 الميزانية الشهرية',`<p class="hint">حط حد لكل تصنيف (بالدينار). اتركه فارغ إذا ما تريد حد.</p><div class="form-grid">${cats.map(c=>`<div class="field"><label>${esc(c)}</label><input class="control" type="number" min="0" step="1000" data-bud="${esc(c)}" value="${esc((P53.budgets||{})[c]||'')}"></div>`).join('')}</div><div class="form-footer"><button type="button" class="btn" data-x="budget-save">✓ حفظ</button></div>`);break;}
 case 'budget-save':{const bd={};document.querySelectorAll('[data-bud]').forEach(i=>{const v=Number(i.value);if(v>0)bd[i.dataset.bud]=v;});P53.budgets=bd;await savePrefs53();closeModal();render();toast('تم حفظ الميزانية');break;}
 case 'debt-done':{const r=viewById(b.dataset.id);if(r&&confirm(`تسجيل «${r.person}» كمسدد بالكامل؟`))await upd53(r.id,{status:'مسدد',paid:Number(r.amount)||0});break;}
 case 'debt-part':{const r=viewById(b.dataset.id);if(!r)break;const v=Number(prompt(`كم المبلغ المسدَّد؟ (الباقي ${RM_D(r)})`,''));if(!(v>0))break;const paid=Math.min(Number(r.amount)||0,(Number(r.paid)||0)+v);await upd53(r.id,{paid,status:paid>=Number(r.amount)?'مسدد':'مفتوح'});toast('تم تسجيل الدفعة');break;}
 case 'bill-paid':{const r=viewById(b.dataset.id);if(!r)break;const m=today().slice(0,7);const pm=[...new Set([...String(r.paidMonths||'').split(',').filter(Boolean),m])].slice(-24).join(',');await upd53(r.id,{paidMonths:pm});
  let amt=Number(r.amount)||0;if(r.currency==='دولار'){const iq=iqdRate(updCache('prices')?.data);amt=iq?Math.round(amt*iq.rate):0;}if(amt>0){await add53('expenses',{title:r.title,amount:amt,category:'فواتير وخدمات',date:today()});toast('✓ انحسب مدفوع وانضاف للمصروفات');}else toast('✓ انحسب مدفوع (ما گدرت أحوّل الدولار للمصروفات)');break;}
 case 'client-contacted':await upd53(b.dataset.id,{lastContact:today(),nextFollow:''});toast('✓ تم تسجيل التواصل');break;
 case 'kid-filter':schoolChild=b.dataset.v;render();break;
 case 'kid-add':{const n=String(prompt('اسم الطفل:','')||'').trim().slice(0,30);if(!n)break;const g=String(prompt('الصف والمدرسة (اختياري):','')||'').trim().slice(0,60);P53.kids=[...(P53.kids||[]).filter(k=>k.name!==n),{name:n,grade:g}];syncKidOptions();await savePrefs53();schoolChild=n;render();break;}
 case 'sales-month':{const [y,m]=salesMonth.split('-').map(Number);const d=new Date(y,m-1+Number(b.dataset.d),15);salesMonth=localDate(d).slice(0,7);render();break;}
 case 'sales-target':{const tg=(P53.salesTargets||{})[salesMonth]||{};openModal('🎯 تارگت '+salesMonth,`<div class="form-grid"><div class="field"><label>التارگت بالدينار</label><input class="control" id="tgAmt" type="number" min="0" step="any" value="${esc(tg.amount||'')}"></div><div class="field"><label>التارگت بالعدد (اختياري)</label><input class="control" id="tgUnits" type="number" min="0" step="1" value="${esc(tg.units||'')}"></div></div><div class="form-footer"><button type="button" class="btn" data-x="sales-target-save">✓ حفظ</button></div>`);break;}
 case 'sales-target-save':{P53.salesTargets={...(P53.salesTargets||{}),[salesMonth]:{amount:Number($('#tgAmt').value)||0,units:Number($('#tgUnits').value)||0}};await savePrefs53();closeModal();render();break;}
 case 'excel':openExcel();break;
 case 'excel-go':{const m=$('#xlMonth').value||today().slice(0,7);const blob=buildXlsx(reportSheets(m));const where=await saveBlobFile(blob,`SecondBrain_Report_${m}.xlsx`,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');closeModal();toast('📊 انحفظ التقرير بـ '+where);break;}
 case 'autobk-now':await autoBackup(true);break;
 case 'unlock':unlock53();break;
 case 'cs-new':openCsEditor('');break;
 case 'cs-edit':openCsEditor(b.dataset.id);break;
 case 'cs-add-field':{const box=$('#csFields');const i=box.children.length;const tmp=document.createElement('div');tmp.innerHTML=window.__csRow({label:'',type:'text'},i);box.append(tmp.firstElementChild);break;}
 case 'cs-rm':b.closest('.cs-field')?.remove();break;
 case 'cs-save':{const name=$('#csName').value.trim(),icon=$('#csIcon').value.trim()||'📁',fields=csCollect();if(!name)throw Error('اكتب اسم القسم');if(!fields.length)throw Error('لازم حقل واحد على الأقل');if(fields.length>15)throw Error('بالأكثر 15 حقل');
  const id=b.dataset.id||'cs_'+Math.random().toString(36).slice(2,10).replace(/[^a-z0-9]/g,'x');fields[0].type='text';const list=(P53.customSections||[]).filter(c=>c.id!==id);list.push({id,name:name.slice(0,40),icon:icon.slice(0,4),fields:fields.map(f=>({label:f.label.slice(0,60),type:f.type,options:f.type==='select'?f.options.slice(0,400):''}))});
  P53.customSections=list;registerCustomSections();await savePrefs53();closeModal();toast('✓ تم حفظ القسم');navigate(id);break;}
 case 'cs-del':{const id=b.dataset.id,n=sectionEntries(id).length;if(!confirm(n?`القسم بيه ${n} سجل. حذف القسم يخفي سجلاته (ما تنمسح). متأكد؟`:'حذف القسم؟'))break;P53.customSections=(P53.customSections||[]).filter(c=>c.id!==id);registerCustomSections();await savePrefs53();closeModal();if(activeSection===id)navigate('settings');else render();break;}
 }}catch(err){toast(err.message||'حدث خطأ',true);}});

// ---------------------------------------------------------------- 5.3.1: recordings that do not cut off
// Android's speech service stops after ~2 s of silence; the mic is cut when the screen turns off.
// Dictation now restarts itself until «إيقاف», keeping the text; recordings run a microphone
// foreground service + keep the screen on, and a lost mic saves what was already recorded.
let wakeSentinel=null;
async function holdMic(on){const p=SBN();
 try{if(p){await p.keepAwake({on});await p.recording({on}).catch(e=>console.warn('rec service',e));}
  else if(on&&navigator.wakeLock&&!wakeSentinel){wakeSentinel=await navigator.wakeLock.request('screen');}
  else if(!on&&wakeSentinel){await wakeSentinel.release();wakeSentinel=null;}}catch(e){console.warn('holdMic',e);}}
startDictation=async function(cb){
 const nativeSR=isNative()&&window.Capacitor?.Plugins?.SpeechRecognition;const MAX=15*60000,t0=Date.now();
 let userStop=false,ended=false,current='',pending=false,watch=null,lastCommitAt=0;const segs=[];
 // 5.4: «مستمر» restarts after silence; «جملة وحدة» is the old behaviour (stops at the first pause)
 const single=dev().dictMode==='single';
 const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
 const text=()=>[...segs,current].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
 const emit=()=>cb.onText?.(text());
 // Some phones re-send the last sentence (or everything said so far) after each restart: keep each sentence once.
 const commit=()=>{const s=norm(current);current='';if(!s)return;lastCommitAt=Date.now();const last=segs[segs.length-1]||'',all=segs.join(' ');
  if(last&&(s===last||last.includes(s)))return;
  if(last&&s.startsWith(last)){segs[segs.length-1]=s;return;}
  if(all&&(all===s||all.endsWith(s)||all.includes(s)))return;
  if(all&&s.startsWith(all)){const rest=norm(s.slice(all.length));if(rest)segs.push(rest);return;}
  segs.push(s);};
 const onPartial=t=>{t=norm(t);if(!t)return;const last=segs[segs.length-1]||'',all=segs.join(' ');
  if(Date.now()-lastCommitAt<2500&&(t===last||last.includes(t)||all.endsWith(t)))return;
  if(all&&t.startsWith(all)&&t.length>all.length)t=norm(t.slice(all.length));current=t;emit();};
 const finish=()=>{if(ended)return;ended=true;clearInterval(watch);holdMic(false);cb.onEnd?.();};
 if(nativeSR){
  const av=await nativeSR.available().catch(()=>({available:false}));
  if(!av.available)throw Error('خدمة التعرف على الكلام غير متوفرة بهذا الهاتف (تحتاج تطبيق Google).');
  let perm=await nativeSR.checkPermissions().catch(()=>({}));
  if(perm.speechRecognition!=='granted')perm=await nativeSR.requestPermissions();
  if(perm.speechRecognition!=='granted')throw Error('لم يتم السماح بالميكروفون للتطبيق');
  await nativeSR.removeAllListeners().catch(()=>{});
  const again=()=>{if(userStop||ended||pending)return;if(single||Date.now()-t0>MAX){commit();emit();nativeSR.removeAllListeners().catch(()=>{});finish();return;}pending=true;commit();emit();setTimeout(()=>{pending=false;run();},300);};
  const run=async()=>{if(userStop||ended)return;try{await nativeSR.start({language:cb.lang||'ar-IQ',maxResults:1,partialResults:true,popup:false});}
   catch(e){const m=String(e?.message||e);if(/permission|denied|not available|insufficient/i.test(m)){cb.onError?.(m);finish();return;}again();}};
  await nativeSR.addListener('partialResults',d=>{const t=(d?.matches||[])[0];if(t&&!pending)onPartial(t);});
  await nativeSR.addListener('listeningState',d=>{if(d?.status==='stopped')again();});
  // watchdog: some phones stop on silence without telling us
  watch=setInterval(async()=>{if(userStop||ended||pending)return;try{const r=await nativeSR.isListening();if(r&&r.listening===false)again();}catch{}},1500);
  await holdMic(true);cb.onStart?.();run();
  return {stop(){userStop=true;clearInterval(watch);nativeSR.stop().catch(()=>{});commit();emit();nativeSR.removeAllListeners().catch(()=>{});finish();}};
 }
 const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Rec)throw Error('الإملاء الصوتي غير مدعوم بهذا المتصفح. جرّب Chrome.');
 let r=null;const startWeb=()=>{r=new Rec();r.lang=cb.lang||'ar-IQ';r.continuous=true;r.interimResults=true;
  r.onresult=e=>onPartial(Array.from(e.results).map(x=>x[0].transcript).join(' '));
  r.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){userStop=true;cb.onError?.(e.error);}};
  r.onend=()=>{if(userStop||ended||single||Date.now()-t0>MAX){commit();emit();finish();return;}commit();setTimeout(()=>{try{startWeb();}catch{finish();}},250);};
  r.start();};
 await holdMic(true);cb.onStart?.();startWeb();
 return {stop(){userStop=true;commit();emit();try{r?.stop();}catch{}finish();}};};
const prevToggleRec531=toggleAudioRecord;
toggleAudioRecord=async function(){const was=micRecorder?.state==='recording';
 await prevToggleRec531();
 const rec=micRecorder;if(was||!rec||rec.state!=='recording')return;
 // mic permission is granted at this point, so the microphone service may start
 holdMic(true);rec.addEventListener('stop',()=>holdMic(false),{once:true});
 // the mic was taken (phone call, another app): stop cleanly so everything recorded so far is saved
 micStream?.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{if(rec.state==='recording'){toast('انقطع الميكروفون (مكالمة أو تطبيق ثاني) وحفظت اللي انسجل.',true);try{rec.stop();}catch{}}},{once:true}));};

// ================================================================ 5.4
// --- voice notes player: previous / next inside the same popup, optional autoplay
const VP_AUTO='sb54_vp_auto';
const vpAutoOn=()=>{try{return localStorage.getItem(VP_AUTO)!=='0';}catch{return true;}};
let vpList=[],vpIdx=0;
async function vpShow(play){const item=vpList[vpIdx];if(!item)return;const f=await getRow('files',item.attachmentId);if(!f)throw Error('الملف الصوتي غير موجود');
 const old=activeMediaUrl;activeMediaUrl=URL.createObjectURL(f.blob);currentAttachment={blob:f.blob,name:f.name||'تسجيل',mime:f.mime||f.blob.type||'audio/webm'};
 const html=`<div class="vp"><div class="vp-title">${esc(getTitle(item))}</div><div class="vp-sub">${esc(fmtDate(item.createdAt))} · ${vpIdx+1} من ${vpList.length}${item.duration?' · '+Math.round(item.duration)+' ث':''}</div>
 <audio id="vpAudio" controls ${play?'autoplay':''} src="${activeMediaUrl}"></audio>
 <div class="vp-ctl"><button type="button" class="btn secondary" data-x="vp-step" data-d="-1" ${vpIdx<=0?'disabled':''}>⏮ السابق</button><button type="button" class="btn secondary" data-x="vp-step" data-d="1" ${vpIdx>=vpList.length-1?'disabled':''}>التالي ⏭</button></div>
 <label class="sw vp-auto"><input type="checkbox" id="vpAuto" ${vpAutoOn()?'checked':''}> تشغيل تلقائي للتسجيل اللي بعده</label></div>
 <div class="form-footer">${isNative()?'<button type="button" class="btn ghost small" data-action="open-external">📂 فتح بتطبيق آخر</button>':`<a class="btn ghost small" download="${esc(f.name||'recording')}" href="${activeMediaUrl}">⬇ تنزيل</a>`}<button type="button" class="btn danger small" data-x="vp-del">🗑 حذف التسجيل</button></div>`;
 if($('#modalLayer').classList.contains('open')&&$('#vpAudio')){$('#modalContent').innerHTML=html;}else openModal('🎧 تسجيلاتي',html);
 if(old&&old!==activeMediaUrl)setTimeout(()=>URL.revokeObjectURL(old),1000);
 $('#vpAudio')?.addEventListener('ended',()=>{if(vpAutoOn()&&vpIdx<vpList.length-1){vpIdx++;vpShow(true).catch(e=>toast(e.message,true));}});}
const prevOpenAtt54=openAttachment;
openAttachment=async function(id){const item=viewById(id);if(item?.section!=='voiceNotes'||!item.attachmentId)return prevOpenAtt54(id);
 vpList=sectionEntries('voiceNotes').filter(x=>x.attachmentId).sort(entrySort);vpIdx=Math.max(0,vpList.findIndex(x=>x.id===id));closeModal();await vpShow(true);};
document.addEventListener('change',e=>{if(e.target?.id==='vpAuto')try{localStorage.setItem(VP_AUTO,e.target.checked?'1':'0');}catch{}});

// --- quick notes: tap a note to edit it; a horizontal colour scale paints its background
schemas.quickNotes.push(field('color','','hidden'));
const COLOR_RE=/^(#[0-9a-f]{6}|hsl\(\d{1,3} \d{1,3}% \d{1,3}%\))$/i;
const safeColor=c=>COLOR_RE.test(String(c||''))?c:'';
const hueOf=c=>{const m=String(c||'').match(/^hsl\((\d+)/);return m?Number(m[1]):200;};
{const prevItem54=itemHtml;itemHtml=function(item){let h=prevItem54(item);if(item.section!=='quickNotes')return h;const id=esc(item.id),c=safeColor(item.color);
 h=h.replace(` link" data-action="search-go" data-id="${id}" title="فتح في القسم`,'').replace('<div class="entry-body">',`<div class="entry-body link" data-action="edit" data-id="${id}" role="button" title="اضغط للتعديل">`);
 return c?h.replace('<div class="entry ',`<div style="--nc:${c}" class="entry has-color `):h;};}
{const prevForm54=formHtml;formHtml=function(section,item=null,compact=false){let h=prevForm54(section,item,compact);if(section!=='quickNotes')return h;const c=safeColor(item?.color);
 const sw=['','#ef4444','#f59e0b','#facc15','#22c55e','#14b8a6','#3b82f6','#8b5cf6','#ec4899','#94a3b8'];
 const ui=`<div class="note-color" data-nc="${esc(c)}"><label>🎨 لون الملاحظة</label><input type="range" class="hue-range" min="0" max="359" step="1" value="${hueOf(c)}" aria-label="درجة اللون"><div class="swatches">${sw.map(s=>`<button type="button" class="sw-c ${s===c?'on':''}" data-x="note-color" data-c="${s}" style="background:${s||'transparent'}" aria-label="${s?'لون':'بدون لون'}">${s?'':'✕'}</button>`).join('')}</div></div>`;
 return h.replace('<div class="form-footer">',ui+'<div class="form-footer">');};}
function setNoteColor(form,c){c=safeColor(c);const hid=form.querySelector('input[name=color]');if(hid)hid.value=c;const ta=form.querySelector('textarea[name=text]');if(ta)ta.style.background=c?`color-mix(in srgb,${c} 24%,var(--panel2))`:'';
 form.querySelectorAll('.sw-c').forEach(b=>b.classList.toggle('on',b.dataset.c===c));}
document.addEventListener('input',e=>{if(e.target?.classList?.contains('hue-range')){const f=e.target.closest('form');if(f)setNoteColor(f,`hsl(${e.target.value} 75% 55%)`);}});
document.addEventListener('focusin',e=>{const f=e.target.closest?.('form[data-section="quickNotes"]');if(f&&!f.dataset.ncInit){f.dataset.ncInit='1';const c=f.querySelector('.note-color')?.dataset.nc;if(c)setNoteColor(f,c);}});

// --- app themes (per device) + accent colour scale
const THEMES={def:['الافتراضي','#0b1120','#121a2b','#0f1727','#172238','#3dd6b5'],navy:['أزرق ليلي','#0a1024','#111a36','#0d1530','#18244a','#60a5fa'],purple:['بنفسجي','#120c1f','#1b1430','#160f28','#241a3d','#a78bfa'],emerald:['زمردي','#07140f','#0e1f18','#0b1913','#13291f','#34d399'],sand:['رملي دافئ','#14100b','#1f1912','#19140e','#2a2218','#f5a524'],rose:['وردي','#150a10','#22111a','#1b0d15','#2d1823','#fb7185'],amoled:['أسود (يوفر البطارية)','#000000','#0c0c0f','#070709','#16161b','#3dd6b5']};
const THEME_KEY='sb54_theme';
function themePref(){try{return Object.assign({id:'def',accent:''},JSON.parse(localStorage.getItem(THEME_KEY)||'{}'));}catch{return {id:'def',accent:''};}}
function applyTheme(){const p=themePref(),t=THEMES[p.id]||THEMES.def,r=document.documentElement.style;const acc=safeColor(p.accent)||t[5];
 r.setProperty('--bg',t[1]);r.setProperty('--panel',t[2]);r.setProperty('--panel2',t[3]);r.setProperty('--panel3',t[4]);r.setProperty('--accent',acc);
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',t[1]);}
applyTheme();
function themeHtml(){const p=themePref();return `<section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🎨</span>المظهر والألوان</h2><button type="button" class="btn ghost small" data-x="theme-reset">الافتراضي</button></div>
 <div class="theme-grid">${Object.entries(THEMES).map(([id,t])=>`<button type="button" class="theme-sw ${p.id===id?'on':''}" data-x="theme" data-id="${id}" style="--a:${t[5]};--b:${t[1]};--p:${t[2]}"><i></i><span>${t[0]}</span></button>`).join('')}</div>
 <div class="field" style="margin-top:12px"><label>لون التمييز (الأزرار والتحديد)</label><input type="range" class="hue-range" id="accentHue" min="0" max="359" value="${hueOf(p.accent)||170}"></div><p class="hint">المظهر محفوظ على هذا الجهاز.</p></section>`;}
{const prevSettings54=settingsHtml;settingsHtml=function(){return prevSettings54().replace(/<\/div>$/,themeHtml()+'</div>');};}
document.addEventListener('input',e=>{if(e.target?.id==='accentHue'){const p=themePref();p.accent=`hsl(${e.target.value} 70% 58%)`;try{localStorage.setItem(THEME_KEY,JSON.stringify(p));}catch{}applyTheme();}});

// --- home: panels fold like a curtain (closed until tapped; the choice is remembered)
const FOLD_KEY='sb54_fold';
function foldState(){try{return JSON.parse(localStorage.getItem(FOLD_KEY)||'{}');}catch{return {};}}
function setFold(key,open){const s=foldState();s[key]=open;try{localStorage.setItem(FOLD_KEY,JSON.stringify(s));}catch{}}
function foldDashboard(){if(activeSection!=='dashboard')return;const st=foldState();
 document.querySelectorAll('#content section.panel.toned').forEach(sec=>{if(['updatesStrip','captureHub'].includes(sec.id)||sec.classList.contains('fold'))return;const head=sec.querySelector(':scope > .panel-head');if(!head)return;
  const title=head.querySelector('.panel-title');const key=sec.id||title?.textContent.trim()||'';if(!key)return;
  const body=document.createElement('div');body.className='fold-body';const inner=document.createElement('div');inner.className='fold-in';while(head.nextSibling)inner.append(head.nextSibling);body.append(inner);sec.append(body);
  sec.classList.add('fold');sec.dataset.fold=key;if(!st[key])sec.classList.add('closed');head.classList.add('fold-head');
  if(title){title.removeAttribute('data-action');title.removeAttribute('data-target');title.classList.remove('link');
   const n=inner.querySelectorAll('.list > .entry').length,sum=sec.id==='dashExpenses'?(inner.querySelector('.exp-t b')?.textContent||''):String(n);
   title.insertAdjacentHTML('beforeend',`<span class="fold-sum">${esc(sum)}</span><span class="fold-chev" aria-hidden="true">⌄</span>`);}});}
{const prevRender54=render;render=function(){prevRender54();foldDashboard();};}
document.addEventListener('click',e=>{const h=e.target.closest?.('.fold-head');if(h&&!e.target.closest('button,a,input,select,textarea,[data-action],[data-x]')){const sec=h.closest('.fold');const open=sec.classList.toggle('closed')===false;setFold(sec.dataset.fold,open);}
 const ds=e.target.closest?.('[data-action="dash-scroll"]');if(ds){const sec=document.getElementById(ds.dataset.target);if(sec?.classList.contains('closed')){sec.classList.remove('closed');setFold(sec.dataset.fold,true);}}},true);

// --- 5.4 events
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-x]');if(!b)return;const x=b.dataset.x;
 try{if(x==='vp-del'){const item=vpList[vpIdx];if(!item)return;$('#vpAudio')?.pause();
   deleteEntry(item.id).then(()=>{if(viewById(item.id))return; // cancelled
    vpList.splice(vpIdx,1);if(!vpList.length){closeModal();return;}vpIdx=Math.min(vpIdx,vpList.length-1);vpShow(false).catch(err=>toast(err.message,true));}).catch(err=>toast(err.message,true));}
  else if(x==='vp-step'){const n=vpIdx+Number(b.dataset.d);if(n>=0&&n<vpList.length){vpIdx=n;vpShow(true).catch(err=>toast(err.message,true));}}
  else if(x==='note-color'){const f=b.closest('form');if(f)setNoteColor(f,b.dataset.c);}
  else if(x==='theme'){const p=themePref();p.id=b.dataset.id;p.accent='';try{localStorage.setItem(THEME_KEY,JSON.stringify(p));}catch{}applyTheme();render();}
  else if(x==='theme-reset'){try{localStorage.removeItem(THEME_KEY);}catch{}applyTheme();render();}
  else if(x==='dict-mode'){setDev({dictMode:b.dataset.v});render();toast(b.dataset.v==='single'?'الاستماع يوگف عند أول سكتة (الطريقة القديمة)':'الاستماع مستمر لحد ما تضغط إيقاف');}}
 catch(err){toast(err.message||'حدث خطأ',true);}});
{const prevSettings54b=settingsHtml;settingsHtml=function(){const m=dev().dictMode==='single'?'single':'cont';return prevSettings54b().replace(/<\/div>$/,`<section class="panel" style="margin-top:16px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🧠</span>«احچي وأنا أرتّب»</h2></div><div class="filter-row"><button type="button" class="filter-chip ${m==='cont'?'active':''}" data-x="dict-mode" data-v="cont">مستمر لحد ما أضغط إيقاف</button><button type="button" class="filter-chip ${m==='single'?'active':''}" data-x="dict-mode" data-v="single">جملة وحدة (يوگف عند السكتة)</button></div><p class="hint">إذا لاحظت تكرار بالكلام بتلفونك، جرّب «جملة وحدة».</p></section></div>`);};}

// boot: start the app, then the 5.3 background jobs
// __sbBoot() is called at the end of app59.js, after every module has registered itself

setTimeout(()=>{lockShow();refreshAlarmSetup();schedule53();loadWeather();},1200);
setTimeout(()=>autoBackup().catch(console.warn),15000);
})();
