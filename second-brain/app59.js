'use strict';
// ==== Second Brain Pro 5.9: sourced medical reference (blood pressure, glucose, body, labs) with a readings log,
//      and the language upgrades: daily English quiz, work English, dictation, and Arabic i'rab drills ====
(function(){
const C=window.SB59||{},M=C.med||{};
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const el=id=>document.getElementById(id);
const num=v=>{const n=Number(String(v??'').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(',','.'));return Number.isFinite(n)?n:NaN;};
const dayN=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const shuf=(arr,r=Math.random)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

// ================================================================ HEALTH
const KINDS=['ضغط الدم','سكر الدم','الوزن'],STATES=['صائم','بعد الأكل بساعتين','عشوائي','قبل النوم'];
schemas.health=[field('kind','نوع القراءة','select',{options:KINDS,required:true}),field('at','وقت القياس','datetime-local',{required:true}),field('sys','الانقباضي (الرقم العالي)','number',{min:0}),field('dia','الانبساطي (الرقم الواطي)','number',{min:0}),field('pulse','النبض','number',{min:0}),field('glucose','السكر mg/dL','number',{min:0,step:'any'}),field('state','حالة القياس','select',{options:STATES}),field('weight','الوزن kg','number',{min:0,step:'any'}),field('notes','ملاحظة','textarea')];
const BP=Object.fromEntries((M.bp||[]).map(b=>[b[0],b]));
function bpCat(s,d){if(!(s>0&&d>0))return null;if(s>180||d>120)return 'crisis';if(s>=140||d>=90)return 'st2';if(s>=130||d>=80)return 'st1';if(s>=120)return 'elevated';if(s<90||d<60)return 'low';return 'normal';}
const SG={low:['منخفض','#60a5fa'],normal:['طبيعي','#4ade80'],pre:['ما قبل السكري','#facc15'],diab:['بمستوى السكري','#f87171'],high:['مرتفع','#fb923c'],ok:['ضمن المعتاد','#4ade80']};
function sugarCat(v,type){if(!(v>0))return null;if(type==='a1c')return v<5.7?'normal':v<6.5?'pre':'diab';if(v<70)return 'low';if(type==='fast')return v<100?'normal':v<126?'pre':'diab';if(type==='ogtt')return v<140?'normal':v<200?'pre':'diab';return v>=200?'high':v<140?'ok':'pre';}
const stateType=s=>s==='صائم'?'fast':s==='بعد الأكل بساعتين'?'ogtt':'rand';
function bmiCat(b){return b<18.5?0:b<25?1:b<30?2:b<35?3:b<40?4:5;}
const pill=(t,c)=>`<span class="med-pill" style="--c:${c}">${esc(t)}</span>`;
const src=t=>`<p class="med-src">📚 المصدر: <span dir="ltr">${esc(t)}</span></p>`;
const DISCLAIMER=`<div class="notice med-note">⚕️ هذا مرجع للمعلومة وليس تشخيصاً. القيم للبالغين عموماً وتختلف حسب العمر والحمل والأمراض المزمنة والمختبر. القرار دائماً لطبيبك.</div>`;

let hTab='bp',hLog='ضغط الدم';
const nowLocal=()=>stampLocal(new Date());
function bpTab(){return `<section class="panel toned" style="--tone:#f87171"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🫀</span>افحص قراءتك</h2></div>
 <div class="med-check"><div class="field"><label>الانقباضي (العالي)</label><input class="control" id="bpS" type="number" inputmode="numeric" placeholder="120" dir="ltr"></div><div class="field"><label>الانبساطي (الواطي)</label><input class="control" id="bpD" type="number" inputmode="numeric" placeholder="80" dir="ltr"></div></div><div id="bpOut" class="med-out"><span class="hint">اكتب الرقمين (mmHg) ويطلعلك التصنيف.</span></div></section>
 <div class="sec-h">📊 تصنيف ضغط الدم للبالغين (mmHg)</div><div class="med-cats">${(M.bp||[]).map(b=>`<div class="med-cat" style="--c:${b[3]}"><b>${esc(b[1])}</b><span dir="rtl">${esc(b[2])}</span></div>`).join('')}</div>
 <p class="hint">إذا الرقمين وقعوا بتصنيفين مختلفين، ينحسب التصنيف الأعلى. التشخيص يعتمد على معدل قراءات بأيام مختلفة، مو قراءة وحدة.</p>${src(M.bpSrc)}
 <details class="lesson" open><summary>📏 شلون تقيس الضغط صح</summary><div class="lesson-body"><ol class="med-ol">${(M.bpHow||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div></details>
 <details class="lesson"><summary>🚨 متى تروح للطوارئ فوراً</summary><div class="lesson-body"><ul class="med-ol">${(M.emergency||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></details>`;}
function sugarTab(){const S=M.sugar||{rows:[],notes:[]};return `<section class="panel toned" style="--tone:#fb7185"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🩸</span>افحص قراءتك</h2></div>
 <div class="med-check"><div class="field"><label>القيمة</label><input class="control" id="sgV" type="number" inputmode="decimal" step="any" placeholder="95" dir="ltr"></div><div class="field"><label>نوع الفحص</label><select class="control" id="sgT"><option value="fast">صائم (mg/dL)</option><option value="ogtt">بعد ساعتين (mg/dL)</option><option value="rand">عشوائي (mg/dL)</option><option value="a1c">التراكمي HbA1c (%)</option><option value="mmol">صائم (mmol/L)</option></select></div></div><div id="sgOut" class="med-out"><span class="hint">اكتب القيمة واختر نوع الفحص.</span></div></section>
 <div class="sec-h">📊 قيم تشخيص السكري (mg/dL)</div><div class="ref-tbl"><table class="mt med-t"><tr><th>الفحص</th><th style="color:#4ade80">طبيعي</th><th style="color:#facc15">ما قبل السكري</th><th style="color:#f87171">سكري</th></tr>${S.rows.map(r=>`<tr>${r.map((c,i)=>`<td${i?' dir="rtl"':''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
 <ul class="med-ol" style="margin-top:10px">${S.notes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${src(S.src)}
 <section class="panel" style="margin-top:12px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">🔁</span>تحويل وحدات السكر</h2></div><div class="med-check"><div class="field"><label>mg/dL</label><input class="control" id="cvMg" type="number" inputmode="decimal" step="any" dir="ltr"></div><div class="field"><label>mmol/L</label><input class="control" id="cvMm" type="number" inputmode="decimal" step="any" dir="ltr"></div><div class="field"><label>HbA1c % ← معدل السكر</label><input class="control" id="cvA1" type="number" inputmode="decimal" step="any" dir="ltr" placeholder="مثلاً 7"></div></div><div id="cvOut" class="hint"></div></section>`;}
function bodyTab(){return `<section class="panel toned" style="--tone:#4ade80"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">⚖️</span>حاسبة مؤشر كتلة الجسم BMI</h2></div>
 <div class="med-check"><div class="field"><label>الوزن (كغم)</label><input class="control" id="bmW" type="number" inputmode="decimal" step="any" dir="ltr" value="${esc(LS('sb59_bm',{}).w||'')}"></div><div class="field"><label>الطول (سم)</label><input class="control" id="bmH" type="number" inputmode="decimal" step="any" dir="ltr" value="${esc(LS('sb59_bm',{}).h||'')}"></div></div><div id="bmOut" class="med-out"><span class="hint">BMI = الوزن ÷ (الطول بالمتر)²</span></div></section>
 <div class="sec-h">📊 تصنيف BMI للبالغين</div><div class="med-cats">${(M.bmi||[]).map(b=>`<div class="med-cat" style="--c:${b[2]}"><b>${esc(b[0])}</b><span>${esc(b[1])}</span></div>`).join('')}</div><p class="hint">BMI ما يفرّق بين العضل والشحم، فالرياضيين ممكن يطلعون «زيادة وزن» وهم بصحة ممتازة. محيط الخصر يكمّل الصورة.</p>
 <div class="sec-h">🧍 مؤشرات الجسم الطبيعية</div>${(M.body||[]).map(b=>`<div class="med-row"><b>${esc(b[0])}</b><span>${esc(b[1])}</span><small dir="ltr">${esc(b[2])}</small></div>`).join('')}${src(M.bodySrc)}`;}
function labsTab(){return `<p class="hint" style="margin-bottom:8px">القيم الطبيعية للبالغين. كل مختبر يطبع مجاله المرجعي جنب النتيجة، وهو المعتمد إذا اختلف عن الجدول.</p>${(M.labs||[]).map(([g,list],i)=>`<details class="lesson" ${i<1?'open':''}><summary>${esc(g)}<span class="chip" style="margin-inline-start:auto">${list.length}</span></summary><div class="lesson-body">${list.map(t=>`<div class="med-row"><b>${esc(t[0])}</b><span>${esc(t[1])} <small dir="ltr">${esc(t[2])}</small></span>${t[3]?`<small>${esc(t[3])}</small>`:''}</div>`).join('')}</div></details>`).join('')}${src(M.labsSrc)}`;}
// ---- readings log
const hRows=kind=>sectionEntries('health').filter(x=>x.kind===kind).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
function chart(series,bands,yMin,yMax){const W=340,H=150,L=30,R=8,T=8,B=20,n=Math.max(...series.map(s=>s.v.length));if(n<2)return '<p class="hint" style="text-align:center">سجّل قراءتين أو أكثر حتى يطلع المخطط.</p>';
 const x=i=>L+(W-L-R)*(n===1?0.5:i/(n-1)),y=v=>T+(H-T-B)*(1-(Math.max(yMin,Math.min(yMax,v))-yMin)/(yMax-yMin));let h='';
 for(const [v,c,lab] of bands)h+=`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${c}" stroke-dasharray="3 4" stroke-width="1" opacity=".8"/><text x="${L-4}" y="${(y(v)+3).toFixed(1)}" class="ch-t" text-anchor="end">${lab??v}</text>`;
 for(const s of series){const pts=s.v.map((v,i)=>[x(i),y(v)]);h+=`<polyline points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round"/>`+pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="${s.c}"/>`).join('');}
 return `<svg viewBox="0 0 ${W} ${H}" class="med-chart" dir="ltr">${h}<text x="${L}" y="${H-5}" class="ch-t">الأقدم</text><text x="${W-R}" y="${H-5}" class="ch-t" text-anchor="end">الأحدث</text></svg>`;}
function logTab(){const rows=hRows(hLog),last=rows.slice(0,30).reverse();let form,summary='',ch='';const hid=`<input type="hidden" name="kind" value="${esc(hLog)}">`,at=`<div class="field"><label>الوقت</label><input class="control" type="datetime-local" name="at" value="${nowLocal()}" required></div>`,note=`<div class="field wide"><label>ملاحظة (اختياري)</label><input class="control" name="notes" placeholder="مثلاً: بعد الرياضة، تعبان، نسيت الدواء"></div>`;
 const avg=(a,f)=>a.length?a.reduce((s,x)=>s+Number(f(x)||0),0)/a.length:0,week=rows.filter(x=>Date.now()-Date.parse(x.at)<7*86400000);
 if(hLog==='ضغط الدم'){form=`${hid}<div class="field"><label>الانقباضي (العالي)</label><input class="control" type="number" inputmode="numeric" name="sys" min="50" max="300" required dir="ltr" placeholder="120"></div><div class="field"><label>الانبساطي (الواطي)</label><input class="control" type="number" inputmode="numeric" name="dia" min="30" max="200" required dir="ltr" placeholder="80"></div><div class="field"><label>النبض (اختياري)</label><input class="control" type="number" inputmode="numeric" name="pulse" min="0" max="250" dir="ltr" placeholder="72"></div>${at}${note}`;
  if(week.length){const s=avg(week,x=>x.sys),d=avg(week,x=>x.dia),c=BP[bpCat(Math.round(s),Math.round(d))];summary=`<div class="med-sum"><div><span>معدل آخر 7 أيام</span><b dir="ltr">${s.toFixed(0)} / ${d.toFixed(0)}</b></div><div><span>عدد القراءات</span><b>${week.length}</b></div><div><span>التصنيف</span>${c?pill(c[1],c[3]):''}</div></div>`;}
  ch=chart([{c:'#f87171',v:last.map(x=>Number(x.sys))},{c:'#60a5fa',v:last.map(x=>Number(x.dia))}],[[80,'#60a5fa'],[120,'#4ade80'],[140,'#f87171']],40,200)+(last.length>1?'<div class="liga-legend"><span><i style="background:#f87171"></i>الانقباضي</span><span><i style="background:#60a5fa"></i>الانبساطي</span></div>':'');}
 else if(hLog==='سكر الدم'){form=`${hid}<div class="field"><label>السكر (mg/dL)</label><input class="control" type="number" inputmode="decimal" step="any" name="glucose" min="10" max="900" required dir="ltr" placeholder="95"></div><div class="field"><label>حالة القياس</label><select class="control" name="state">${STATES.map(s=>`<option>${s}</option>`).join('')}</select></div>${at}${note}`;
  const f=week.filter(x=>x.state==='صائم');if(week.length)summary=`<div class="med-sum"><div><span>معدل آخر 7 أيام</span><b dir="ltr">${avg(week,x=>x.glucose).toFixed(0)}</b></div><div><span>معدل الصائم</span><b dir="ltr">${f.length?avg(f,x=>x.glucose).toFixed(0):'—'}</b></div><div><span>عدد القراءات</span><b>${week.length}</b></div></div>`;
  ch=chart([{c:'#fb7185',v:last.map(x=>Number(x.glucose))}],[[70,'#60a5fa'],[100,'#4ade80'],[126,'#facc15'],[200,'#f87171']],40,300);}
 else{form=`${hid}<div class="field"><label>الوزن (كغم)</label><input class="control" type="number" inputmode="decimal" step="any" name="weight" min="2" max="400" required dir="ltr"></div>${at}${note}`;
  if(rows.length){const first=rows[rows.length-1],cur=rows[0],diff=Number(cur.weight)-Number(first.weight);summary=`<div class="med-sum"><div><span>آخر وزن</span><b dir="ltr">${Number(cur.weight).toFixed(1)} kg</b></div><div><span>التغيّر من أول قراءة</span><b dir="ltr">${diff>0?'+':''}${diff.toFixed(1)} kg</b></div><div><span>عدد القراءات</span><b>${rows.length}</b></div></div>`;
   const ws=last.map(x=>Number(x.weight)),lo=Math.floor(Math.min(...ws)-2),hi=Math.ceil(Math.max(...ws)+2);ch=chart([{c:'#4ade80',v:ws}],[[lo,'#888'],[hi,'#888']],lo,hi);}}
 return `<div class="filter-row">${KINDS.map(k=>`<button type="button" class="filter-chip ${hLog===k?'active':''}" data-x="h-log" data-v="${esc(k)}">${k==='ضغط الدم'?'🫀':k==='سكر الدم'?'🩸':'⚖️'} ${k}</button>`).join('')}</div>
 <section class="panel toned" style="--tone:#f87171"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">＋</span>قراءة جديدة</h2></div><form data-form="entry" data-section="health" data-id=""><div class="form-grid">${form}</div><div class="form-footer"><button class="btn" type="submit">💾 حفظ القراءة</button></div></form></section>
 ${summary}${ch?`<section class="panel" style="margin-top:12px"><div class="panel-head"><h2 class="panel-title"><span class="t-ico">📈</span>آخر ${last.length} قراءة</h2></div>${ch}</section>`:''}
 <div class="section-items-head" style="margin-top:14px"><h3>السجل <span class="chip">${rows.length}</span></h3></div>${listHtml('health',rows.slice(0,60),'ماكو قراءات بعد. سجّل أول قراءة من فوق.',true)}<p class="hint" style="margin-top:8px">القراءات تنحفظ ويا بياناتك وتدخل بالنسخة الاحتياطية والمزامنة.</p>`;}
function healthHtml(){const tabs=[['bp','🫀','الضغط'],['sugar','🩸','السكر'],['body','⚖️','الجسم'],['labs','🧪','التحاليل'],['log','📈','قراءاتي']];
 const body=hTab==='bp'?bpTab():hTab==='sugar'?sugarTab():hTab==='body'?bodyTab():hTab==='labs'?labsTab():logTab();
 return `<div class="page-panel"><div class="subtabs" role="tablist">${tabs.map(([id,i,n])=>`<button type="button" role="tab" class="subtab ${hTab===id?'active':''}" data-x="h-tab" data-v="${id}">${i} ${n}</button>`).join('')}</div>${body}${DISCLAIMER}</div>`;}
customPages.health=()=>{setTimeout(healthLive,30);return healthHtml();};
window.__health59={open(tab){hTab=tab;if(activeSection!=='health')navigate('health');else render();window.scrollTo({top:0});}};
{const prevTitle59=getTitle;getTitle=function(item){if(item.section==='health'){if(item.kind==='ضغط الدم')return `🫀 ${item.sys} / ${item.dia}`+(Number(item.pulse)?` · نبض ${item.pulse}`:'');if(item.kind==='سكر الدم')return `🩸 ${item.glucose} mg/dL`;return `⚖️ ${item.weight} كغم`;}return prevTitle59(item);};}
{const prevDesc59=itemDescription;itemDescription=function(item){if(item.section!=='health')return prevDesc59(item);const out=[new Date(item.at).toLocaleString('ar-IQ',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})];
 if(item.kind==='ضغط الدم'){const c=BP[bpCat(Number(item.sys),Number(item.dia))];if(c)out.push(new Safe(pill(c[1],c[3])));}
 else if(item.kind==='سكر الدم'){const c=SG[sugarCat(Number(item.glucose),stateType(item.state))];out.push(item.state||'');if(c)out.push(new Safe(pill(c[0],c[1])));}
 return out;};}
function healthLive(){if(activeSection!=='health')return;
 if(el('bpS')){const s=num(el('bpS').value),d=num(el('bpD').value),k=bpCat(s,d),o=el('bpOut');if(o)o.innerHTML=k?`<div class="med-res" style="--c:${BP[k][3]}"><b>${esc(BP[k][1])}</b><span>${esc(BP[k][4])}</span></div>`:'<span class="hint">اكتب الرقمين (mmHg) ويطلعلك التصنيف.</span>';}
 if(el('sgV')){let v=num(el('sgV').value),t=el('sgT').value;if(t==='mmol'){v=v*18;t='fast';}const k=sugarCat(v,t),o=el('sgOut');const adv={low:'هبوط سكر: خذ 15 غرام سكر سريع (عصير، تمر، سكر) وأعد القياس بعد 15 دقيقة. أقل من 54 حالة مهمة تحتاج انتباه فوري.',normal:'ضمن الطبيعي.',ok:'ضمن المعتاد لقراءة عشوائية.',pre:t==='rand'?'أعلى من المعتاد. الأفضل تسوي فحص صائم أو تراكمي للتأكد.':'بمجال «ما قبل السكري»: تعديل الأكل والحركة ونزول الوزن يرجّعه للطبيعي غالباً. أعد الفحص وراجع الطبيب.',diab:'بمستوى تشخيص السكري. التشخيص يحتاج تأكيد بفحص ثاني. راجع الطبيب.',high:'200 فأكثر: إذا وياه عطش شديد وكثرة تبول ونزول وزن فهذا يدل على سكري. راجع الطبيب.'};
  if(o)o.innerHTML=k?`<div class="med-res" style="--c:${SG[k][1]}"><b>${SG[k][0]}${el('sgT').value==='mmol'?` · ${v.toFixed(0)} mg/dL`:''}</b><span>${adv[k]}</span></div>`:'<span class="hint">اكتب القيمة واختر نوع الفحص.</span>';}
 if(el('bmW')){const w=num(el('bmW').value),h=num(el('bmH').value),o=el('bmOut');if(w>0&&h>0){const m=h>3?h/100:h,b=w/(m*m),c=(M.bmi||[])[bmiCat(b)],lo=18.5*m*m,hi=24.9*m*m;SS('sb59_bm',{w,h});if(o&&c)o.innerHTML=`<div class="med-res" style="--c:${c[2]}"><b dir="ltr">BMI ${b.toFixed(1)}</b><span>${esc(c[0])} · الوزن الطبيعي لطولك من ${lo.toFixed(0)} إلى ${hi.toFixed(0)} كغم.</span></div>`;}else if(o)o.innerHTML='<span class="hint">BMI = الوزن ÷ (الطول بالمتر)²</span>';}}
document.addEventListener('input',e=>{const id=e.target.id;if(['bpS','bpD','sgV','sgT','bmW','bmH'].includes(id))healthLive();
 else if(id==='cvMg'){const v=num(e.target.value);if(el('cvMm'))el('cvMm').value=v>0?(v/18).toFixed(1):'';}
 else if(id==='cvMm'){const v=num(e.target.value);if(el('cvMg'))el('cvMg').value=v>0?(v*18).toFixed(0):'';}
 else if(id==='cvA1'){const v=num(e.target.value),o=el('cvOut');if(o)o.textContent=v>3&&v<20?`معدل السكر التقديري ≈ ${(28.7*v-46.7).toFixed(0)} mg/dL (${((28.7*v-46.7)/18).toFixed(1)} mmol/L)`:'';}});
document.addEventListener('change',e=>{if(e.target.id==='sgT')healthLive();});

// ================================================================ LANGUAGES
const W=(window.SB51?.enWords||[]).filter(x=>x[0]&&x[2]).map(x=>({w:String(x[0]).trim(),ar:String(x[2]).trim()}));
const BIZ=(C.biz||[]).flatMap(([cat,,list])=>list.map(([en,ar])=>({en,ar,cat})));
const say=(t,rate=0.9)=>{try{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=rate;speechSynthesis.cancel();speechSynthesis.speak(u);return true;}catch{toast('النطق غير متوفر على هذا الجهاز',true);return false;}};
// ---- daily quiz
let QZ=null;
function quizBuild(seed){const r=rng(seed),words=shuf(W,r),qs=[];if(words.length<8)return {qs:[],i:0,score:0};
 const opts=(right,key)=>shuf([right,...shuf(W.filter(x=>x[key]!==right),r).slice(0,3).map(x=>x[key])],r);
 words.slice(0,5).forEach(x=>qs.push({t:'m',q:x.w,sub:'شنو معنى هالكلمة؟',o:opts(x.ar,'ar'),a:x.ar,ltr:true,say:x.w}));
 words.slice(5,8).forEach(x=>qs.push({t:'m',q:x.ar,sub:'شنو الكلمة الإنكليزية؟',o:opts(x.w,'w'),a:x.w,optLtr:true}));
 shuf(BIZ.filter(b=>{const n=b.en.split(' ').length;return n>=4&&n<=8;}),r).slice(0,2).forEach(b=>qs.push({t:'o',q:b.ar,sub:'رتّب الكلمات حتى تصير الجملة',words:shuf(b.en.split(' '),r),a:b.en}));
 return {qs:shuf(qs,r),i:0,score:0,ans:null,built:[],seed};}
function quizHtml(){const st=LS('sb59_quiz',{streak:0,last:0,best:0});if(!QZ)QZ=quizBuild(dayN());const {qs,i}=QZ;if(!qs.length)return emptyHtml('ماكو كلمات كافية');
 const head=`<div class="label-row" style="margin-bottom:10px"><span class="chip">🔥 ${st.streak||0} يوم متتالي</span><span class="chip">أفضل نتيجة ${st.best||0}/${qs.length}</span></div>`;
 if(i>=qs.length)return head+`<section class="panel toned" style="--tone:#4ade80"><div class="mm-res"><span>نتيجتك اليوم</span><b>${QZ.score}/${qs.length}</b><small>${QZ.score===qs.length?'🏆 علامة كاملة!':QZ.score>=qs.length*0.7?'👏 ممتاز':'راجع كلمات اليوم وجرّب مرة ثانية'}</small></div><div class="form-footer" style="justify-content:center"><button type="button" class="btn" data-x="qz-new">🔄 اختبار جديد</button></div></section>`;
 const q=qs[i],done=QZ.ans!==null;let body;
 if(q.t==='m')body=`<div class="qz-opts">${q.o.map((o,k)=>`<button type="button" class="qz-opt ${done?(o===q.a?'ok':o===QZ.ans?'bad':''):''}" data-x="qz-pick" data-k="${k}" ${q.optLtr?'dir="ltr"':''} ${done?'disabled':''}>${esc(o)}</button>`).join('')}</div>`;
 else{const left=q.words.map((w,k)=>[w,k]).filter(x=>!QZ.built.includes(x[1]));body=`<div class="qz-built ${done?(QZ.ans?'ok':'bad'):''}" dir="ltr">${QZ.built.map(k=>`<button type="button" class="qz-w" data-x="qz-unw" data-k="${k}" ${done?'disabled':''}>${esc(q.words[k])}</button>`).join('')||'<span class="hint">اضغط الكلمات بالترتيب</span>'}</div><div class="qz-bank" dir="ltr">${left.map(([w,k])=>`<button type="button" class="qz-w" data-x="qz-w" data-k="${k}" ${done?'disabled':''}>${esc(w)}</button>`).join('')}</div>${done?(QZ.ans?'':`<p class="qz-fb" dir="ltr">✔ ${esc(q.a)}</p>`):`<div class="form-footer"><button type="button" class="btn small" data-x="qz-check" ${left.length?'disabled':''}>✓ تحقق</button></div>`}`;}
 return head+`<section class="panel toned" style="--tone:#60a5fa"><div class="qz-prog"><i style="width:${i/qs.length*100}%"></i></div><div class="label-row"><span class="hint" style="line-height:1.4">السؤال ${i+1} من ${qs.length} · ${esc(q.sub)}</span>${q.say?`<button type="button" class="btn ghost small" data-x="en-say" data-w="${esc(q.say)}" data-ph="1">🔊</button>`:''}</div><div class="qz-q" ${q.ltr?'dir="ltr"':'dir="auto"'}>${esc(q.q)}</div>${body}${done?`<div class="form-footer"><span class="qz-fb">${QZ.ans===q.a||QZ.ans===true?'✅ صح':'❌ غلط'}</span><button type="button" class="btn small" data-x="qz-next">${i<qs.length-1?'التالي ›':'النتيجة'}</button></div>`:''}</section><p class="hint" style="margin-top:8px">اختبار اليوم ثابت لكل اليوم. الأسئلة من مفردات «English» وجمل «إنكليزي الشغل».</p>`;}
function quizFinish(){const st=LS('sb59_quiz',{streak:0,last:0,best:0}),d=dayN();if(QZ.seed===d&&st.last!==d){st.streak=st.last===d-1?(st.streak||0)+1:1;st.last=d;}st.best=Math.max(st.best||0,QZ.score);SS('sb59_quiz',st);}
// ---- work English
let bizCat=0;
function bizHtml(){const cats=C.biz||[];if(!cats.length)return '';const [,,list]=cats[bizCat]||cats[0];
 return `<div class="filter-row">${cats.map(([n,i],k)=>`<button type="button" class="filter-chip ${bizCat===k?'active':''}" data-x="biz-cat" data-v="${k}">${i} ${esc(n)}</button>`).join('')}</div><div class="en-list">${list.map(([en,ar])=>`<div class="en-row biz-row"><div class="en-main"><b dir="ltr" style="display:block;text-align:left">${esc(en)}</b><span>${esc(ar)}</span></div><button type="button" class="btn ghost small" data-x="en-say" data-w="${esc(en)}" data-ph="1">🔊</button></div>`).join('')}</div><p class="hint" style="margin-top:8px">${BIZ.length} جملة للاجتماعات والمبيعات والإيميلات والهاتف والعروض. اضغط 🔊 للنطق، وجرّبها بتبويب «إملاء».</p>`;}
// ---- dictation
let DC={mode:'w',item:null,res:null,ok:0,n:0};
const dcNorm=s=>String(s).toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
function dcPick(){const pool=DC.mode==='w'?W.map(x=>({en:x.w,ar:x.ar})):BIZ;DC.item=pool[Math.floor(Math.random()*pool.length)];DC.res=null;}
function dictHtml(){if(!DC.item)dcPick();const it=DC.item,tts='speechSynthesis' in window;
 return `<div class="filter-row"><button type="button" class="filter-chip ${DC.mode==='w'?'active':''}" data-x="dc-mode" data-v="w">كلمات</button><button type="button" class="filter-chip ${DC.mode==='s'?'active':''}" data-x="dc-mode" data-v="s">جمل الشغل</button><span class="chip" style="margin-inline-start:auto">${DC.ok}/${DC.n} صح</span></div>
 ${tts?'':'<div class="notice">⚠️ النطق الآلي غير متوفر على هذا الجهاز. ثبّت «Speech Services by Google» من المتجر.</div>'}
 <section class="panel toned" style="--tone:#a78bfa"><div class="dc-play"><button type="button" class="btn" data-x="dc-say">🔊 اسمع</button><button type="button" class="btn secondary" data-x="dc-slow">🐢 أبطأ</button></div><p class="hint" style="text-align:center">المعنى: ${esc(it.ar)}</p>
 <input class="control" id="dcIn" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Type what you hear…" ${DC.res?'disabled':''} value="${esc(DC.res?.typed||'')}">
 ${DC.res?`<div class="dc-res ${DC.res.ok?'ok':'bad'}"><b>${DC.res.ok?'✅ صح':'❌ مو مضبوط'}</b><span dir="ltr">${esc(it.en)}</span></div><div class="form-footer"><button type="button" class="btn small" data-x="dc-next">التالي ›</button></div>`:`<div class="form-footer"><button type="button" class="btn small" data-x="dc-check">✓ تحقق</button><button type="button" class="btn ghost small" data-x="dc-show">ما أعرف</button></div>`}</section><p class="hint" style="margin-top:8px">اسمع، اكتب، وتحقق. الفوارز وحالة الأحرف ما تنحسب.</p>`;}
// ---- i'rab
let IR={i:LS('sb59_irab_i',0),j:-1,ans:null,opts:[]};
const ROLES=[...new Set((C.irab||[]).flatMap(s=>s.w.map(w=>w[1])))];
function irabSetup(){const S=(C.irab||[]);if(!S.length)return;IR.i=((IR.i%S.length)+S.length)%S.length;const s=S[IR.i];IR.j=Math.floor(Math.random()*s.w.length);IR.ans=null;const right=s.w[IR.j][1];IR.opts=shuf([right,...shuf(ROLES.filter(r=>r!==right)).slice(0,3)]);}
function irabHtml(){const S=(C.irab||[]);if(!S.length)return '';if(IR.j<0||!S[IR.i]?.w[IR.j])irabSetup();const s=S[IR.i],done=IR.ans!==null,sc=LS('sb59_irab',{ok:0,n:0});
 return `<div class="label-row" style="margin-bottom:10px"><span class="chip">الجملة ${IR.i+1} من ${S.length}</span><span class="chip">✓ ${sc.ok}/${sc.n}</span></div>
 <section class="panel toned" style="--tone:#4ade80"><div class="ir-sent">${s.w.map((w,k)=>`<span class="ir-w ${k===IR.j?'now':''}">${esc(w[0])}</span>`).join(' ')}</div><p class="hint" style="text-align:center">ما إعراب الكلمة الملوّنة «${esc(s.w[IR.j][0])}»؟</p>
 <div class="qz-opts">${IR.opts.map((o,k)=>`<button type="button" class="qz-opt ${done?(o===s.w[IR.j][1]?'ok':o===IR.ans?'bad':''):''}" data-x="ir-pick" data-k="${k}" ${done?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${done?`<div class="sec-h">📝 الإعراب الكامل</div>${s.w.map(w=>`<div class="med-row"><b>${esc(w[0])}</b><span>${esc(w[2])}</span></div>`).join('')}`:''}
 <div class="form-footer"><button type="button" class="btn secondary small" data-x="ir-go" data-d="-1">‹ السابقة</button><button type="button" class="btn ${done?'':'secondary'} small" data-x="ir-go" data-d="1">الجملة التالية ›</button></div></section><p class="hint" style="margin-top:8px">كل جملة تتكرر بكلمة مختلفة، فتتدرب على كل المواقع: فاعل، مفعول، حال، تمييز، خبر كان، اسم إنّ…</p>`;}
window.LANG59={tabsEn:[['quiz','🎯','اختبار يومي'],['biz','💼','إنكليزي الشغل'],['dict','🎧','إملاء']],tabsAr:[['irab','🧩','إعراب']],has:t=>['quiz','biz','dict','irab'].includes(t),html:t=>t==='quiz'?quizHtml():t==='biz'?bizHtml():t==='dict'?dictHtml():irabHtml()};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='dcIn'){e.preventDefault();document.querySelector('[data-x="dc-check"]')?.click();}});

document.addEventListener('click',e=>{const b=e.target.closest?.('[data-x]');if(!b)return;const q=QZ?.qs[QZ.i];
 switch(b.dataset.x){
 case 'h-tab':hTab=b.dataset.v;render();window.scrollTo({top:0});break;
 case 'h-log':hLog=b.dataset.v;render();break;
 case 'qz-pick':if(!q||QZ.ans!==null)break;QZ.ans=q.o[Number(b.dataset.k)];if(QZ.ans===q.a)QZ.score++;render();break;
 case 'qz-w':if(!q||QZ.ans!==null)break;QZ.built.push(Number(b.dataset.k));render();break;
 case 'qz-unw':if(!q||QZ.ans!==null)break;QZ.built=QZ.built.filter(k=>k!==Number(b.dataset.k));render();break;
 case 'qz-check':if(!q||QZ.ans!==null)break;QZ.ans=dcNorm(QZ.built.map(k=>q.words[k]).join(' '))===dcNorm(q.a);if(QZ.ans)QZ.score++;render();break;
 case 'qz-next':if(!QZ)break;QZ.i++;QZ.ans=null;QZ.built=[];if(QZ.i>=QZ.qs.length)quizFinish();render();window.scrollTo({top:0});break;
 case 'qz-new':QZ=quizBuild(Math.floor(Math.random()*1e9));render();break;
 case 'biz-cat':bizCat=Number(b.dataset.v);render();break;
 case 'dc-mode':DC.mode=b.dataset.v;dcPick();render();break;
 case 'dc-say':say(DC.item.en,0.9);el('dcIn')?.focus();break;
 case 'dc-slow':say(DC.item.en,0.55);el('dcIn')?.focus();break;
 case 'dc-check':case 'dc-show':{if(DC.res)break;const typed=b.dataset.x==='dc-show'?'':(el('dcIn')?.value||'');if(b.dataset.x==='dc-check'&&!typed.trim()){toast('اكتب اللي سمعته أولاً',true);break;}const ok=dcNorm(typed)===dcNorm(DC.item.en);DC.res={typed,ok};DC.n++;if(ok)DC.ok++;render();break;}
 case 'dc-next':dcPick();render();setTimeout(()=>say(DC.item.en,0.9),150);break;
 case 'ir-pick':{if(IR.ans!==null)break;const s=C.irab[IR.i];IR.ans=IR.opts[Number(b.dataset.k)];const sc=LS('sb59_irab',{ok:0,n:0});sc.n++;if(IR.ans===s.w[IR.j][1])sc.ok++;SS('sb59_irab',sc);render();break;}
 case 'ir-go':IR.i+=Number(b.dataset.d);SS('sb59_irab_i',IR.i);irabSetup();SS('sb59_irab_i',IR.i);render();break;
 }});
})();
window.__sbBoot&&window.__sbBoot();
