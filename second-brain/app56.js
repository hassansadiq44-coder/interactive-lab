'use strict';
// ==== Second Brain Pro 5.6: Real Madrid countdown + La Liga table + top scorers, app-wide search,
//      the embedded 3D astronomy guide, and the menu reshuffle (science group first, maths inside Education) ====
(function(){
const C=window.SB59||{};
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const pad=n=>String(n).padStart(2,'0');

// ---------------------------------------------------------------- menu
const reg=(id,name,icon,desc,tone)=>{if(!sections[id]){navItems.push([id,name,icon,desc]);sections[id]={name,icon,desc};}TONES[id]=tone;};
reg('scigames','ألعاب علمية','🔬','كلمات متقاطعة، محاكي الشمس والأرض والقمر، وتحديات','#22d3ee');
reg('astro','الدليل الفلكي','🔭','61 مفهوم فلكي ثلاثي الأبعاد يشتغل بدون انترنت','#85b7eb');
reg('health','المرجع الطبي','🩺','الضغط والسكر والتحاليل مع المصادر، وسجل قراءاتك','#f87171');
for(const g of NAV_GROUPS)for(const id of ['math','puzzles']){const i=g[1].indexOf(id);if(i>=0)g[1].splice(i,1);}
NAV_GROUPS.unshift(['العلوم والألعاب',['scigames','astro','puzzles']]);
{const g=NAV_GROUPS.find(x=>x[1].includes('engineering'))||NAV_GROUPS.find(x=>x[1].includes('education'));if(g&&!g[1].includes('health'))g[1].push('health');}
// maths stays reachable from its card inside Education, but leaves the side menu
{const prevNav56=buildNavigation;buildNavigation=function(){prevNav56();document.querySelector('#navigation [data-target="math"]')?.remove();};}
const PARENT={math:'education',astro:'scigames',puzzles:'scigames'};

// ---------------------------------------------------------------- Real Madrid: countdown
const RMN_KEY='sb56_rmnext',DAY=86400000,LIVE=2.2*3600000;
let rmNextBusy=false;
function rmUpcoming(){const now=Date.now(),c=updCache('rm'),own=LS(RMN_KEY,{});const src=(c?.data?.next?.length&&(!own.at||c.at>=own.at))?c.data.next:(own.list||c?.data?.next||[]);const all=src.filter(x=>x&&x.ts>now-LIVE&&x.state!=='post'&&!x.done);all.sort((a,b)=>a.ts-b.ts);return all[0]||null;}
async function loadRmNext(){const own=LS(RMN_KEY,null);if(rmNextBusy||(own&&Date.now()-own.at<3*3600000)||(isFresh(updCache('rm'),180)))return;rmNextBusy=true;
 try{const j=await httpJSON(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/${RM_ID}/schedule?fixture=true`,15000);const list=(j?.events||[]).map(rmEvent).filter(x=>!x.done).sort((a,b)=>a.ts-b.ts).slice(0,3);SS(RMN_KEY,{at:Date.now(),list});paintHomeCd();}
 catch(e){console.warn('rm next',e);SS(RMN_KEY,{at:Date.now()-2.5*3600000,list:own?.list||[]});}finally{rmNextBusy=false;}}
function cdParts(ms){const s=Math.max(0,Math.floor(ms/1000));return [Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60];}
function cdClock(ts){const [d,h,m,s]=cdParts(ts-Date.now());const cell=(k,v,l)=>`<span><b data-k="${k}">${pad(v)}</b><small>${l}</small></span>`;
 return `<div class="cd-clock" data-cd="${ts}" dir="ltr">${d?cell('d',d,'يوم'):''}${cell('h',h,'ساعة')}${cell('m',m,'دقيقة')}${cell('s',s,'ثانية')}</div>`;}
function teamAr(n){return TEAM_AR[n]||n||'';}
function cdCard(n,home){const live=n.ts<=Date.now();const logo=t=>t.logo?`<img src="${esc(t.logo)}" alt="" class="upd-img" referrerpolicy="no-referrer">`:'';
 return `<div class="rm-cd${live?' live':''}" ${home?'role="button" tabindex="0" data-action="navigate" data-target="realmadrid"':''}><div class="rm-cd-h"><span>⚽ ${live?'المباراة جارية الآن':'باقي على مباراة ريال مدريد'}</span><span class="chip">${esc(n.comp)}</span></div>
 <div class="rm-cd-teams">${logo(n.home)}<b>${esc(teamAr(n.home.name))}</b><i>${live&&n.home.score!==''?esc(n.home.score+' - '+n.away.score):'×'}</i><b>${esc(teamAr(n.away.name))}</b>${logo(n.away)}</div>
 ${live?'<div class="cd-live">🔴 بدأت المباراة</div>':cdClock(n.ts)}<div class="rm-cd-f">${esc(fmtMatchTime(n.ts))}${n.venue?' · 🏟️ '+esc(n.venue):''}</div></div>`;}
function homeCdHtml(){const n=rmUpcoming();return n&&n.ts-Date.now()<=DAY?cdCard(n,true):'';}
function cdSig(){const n=rmUpcoming();return n&&n.ts-Date.now()<=DAY?n.ts+(n.ts<=Date.now()?'L':'')+n.home.score+n.away.score:'';}
function paintHomeCd(){const b=document.getElementById('rmCdHome');if(!b||activeSection!=='dashboard')return;const sig=cdSig();if(b.dataset.sig!==sig){b.dataset.sig=sig;b.innerHTML=homeCdHtml();}}
{const prevDash56=dashboardHtml;dashboardHtml=function(){setTimeout(loadRmNext,600);return `<div id="rmCdHome" data-sig="${cdSig()}">${homeCdHtml()}</div>`+prevDash56();};}
setInterval(()=>{const now=Date.now();
 document.querySelectorAll('[data-cd]').forEach(el=>{const left=Number(el.dataset.cd)-now;if(left<=0){if(activeSection==='dashboard')paintHomeCd();else if(activeSection==='realmadrid'&&!document.querySelector('.rm-cd.live'))render();return;}
  const [d,h,m,s]=cdParts(left),v={d,h,m,s};el.querySelectorAll('[data-k]').forEach(x=>{const t=pad(v[x.dataset.k]);if(x.textContent!==t)x.textContent=t;});});
 if(now%30000<1000)paintHomeCd();},1000);

// ---------------------------------------------------------------- Real Madrid: La Liga table + scorers
const TEAM_AR={'Real Madrid':'ريال مدريد','Barcelona':'برشلونة','Atlético Madrid':'أتلتيكو مدريد','Atletico Madrid':'أتلتيكو مدريد','Athletic Club':'أتلتيك بلباو','Villarreal':'فياريال','Real Betis':'ريال بيتيس','Real Sociedad':'ريال سوسيداد','Sevilla':'إشبيلية','Valencia':'فالنسيا','Celta Vigo':'سيلتا فيغو','Osasuna':'أوساسونا','Getafe':'خيتافي','Girona':'جيرونا','Rayo Vallecano':'رايو فاييكانو','Mallorca':'مايوركا','Espanyol':'إسبانيول','Alavés':'ألافيس','Alaves':'ألافيس','Levante':'ليفانتي','Elche':'إلتشي','Real Oviedo':'ريال أوفييدو','Las Palmas':'لاس بالماس','Leganés':'ليغانيس','Leganes':'ليغانيس','Real Valladolid':'بلد الوليد','Valladolid':'بلد الوليد','Granada':'غرناطة','Almería':'ألميريا','Cádiz':'قادش','Racing Santander':'راسينغ سانتاندير','Deportivo La Coruña':'ديبورتيفو لاكورونيا','Sporting Gijón':'سبورتينغ خيخون','Málaga':'ملقا','Real Zaragoza':'ريال سرقسطة','Eibar':'إيبار','Burgos':'بورغوس','Castellón':'كاستيون','Córdoba':'قرطبة','Huesca':'هويسكا','Albacete':'ألباسيتي','Mirandés':'ميرانديس','Cultural Leonesa':'كولتورال ليونيسا','Andorra':'أندورا','Ceuta':'سبتة'};
const ZONES=[[/champions/i,'دوري أبطال أوروبا','#4ade80'],[/europa/i,'الدوري الأوروبي','#60a5fa'],[/conference/i,'دوري المؤتمر','#c084fc'],[/relegat/i,'الهبوط','#f87171']];
const zoneOf=d=>ZONES.find(z=>z[0].test(d||''))||null;
const LIGA_KEY='sb56_liga';
let rmTab='matches',ligaBusy=false,ligaErr='';
async function loadLiga(force){const c=LS(LIGA_KEY,null);if(ligaBusy||(!force&&c&&Date.now()-c.at<3*3600000))return;ligaBusy=true;ligaErr='';repaintRm();
 try{const [st,sc]=await Promise.allSettled([httpJSON('https://site.web.api.espn.com/apis/v2/sports/soccer/esp.1/standings',20000),httpJSON('https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/statistics',30000)]);
  const out={at:Date.now(),table:c?.table||null,goals:c?.goals||null,assists:c?.assists||null,season:c?.season||''};
  const es=st.status==='fulfilled'?(st.value?.children?.[0]?.standings?.entries||[]):[];
  if(es.length){out.table=es.map(e=>{const s=Object.fromEntries((e.stats||[]).map(x=>[x.name,x.displayValue]));return {id:String(e.team?.id),name:e.team?.shortDisplayName||e.team?.displayName||'',logo:e.team?.logos?.[0]?.href||'',rank:Number(s.rank)||0,gp:s.gamesPlayed,w:s.wins,d:s.ties,l:s.losses,gf:s.pointsFor,ga:s.pointsAgainst,gd:s.pointDifferential,pts:s.points,zone:e.note?.description||''};}).sort((a,b)=>a.rank-b.rank);out.season=st.value?.children?.[0]?.standings?.seasonDisplayName||st.value?.season?.displayName||out.season;}
  const stats=sc.status==='fulfilled'?(sc.value?.stats||[]):[];
  const lead=(name,n)=>{const g=stats.find(x=>x.name===name);if(!g?.leaders?.length)return null;return g.leaders.slice(0,n).map(l=>{const sh=String(l.shortDisplayValue||''),num=re=>{const m=sh.match(re);return m?Number(m[1]):null;};return {name:l.athlete?.displayName||'',team:l.athlete?.team?.displayName||l.athlete?.team?.name||'',tid:String(l.athlete?.team?.id||''),logo:l.athlete?.team?.logos?.[0]?.href||'',v:Number(l.value)||0,m:num(/M:\s*(\d+)/),g:num(/G:\s*(\d+)/),a:num(/A:\s*(\d+)/)};});};
  out.goals=lead('goalsLeaders',20)||out.goals;out.assists=lead('assistsLeaders',10)||out.assists;
  if(out.table||out.goals)SS(LIGA_KEY,out);else ligaErr='تعذر جلب بيانات الدوري. تأكد من الانترنت وحاول مرة ثانية.';}
 catch(e){ligaErr=e.message||'تعذر الجلب';}finally{ligaBusy=false;repaintRm();}}
function repaintRm(){if(activeSection!=='realmadrid'||rmTab==='matches')return;const y=window.scrollY;$('#content').innerHTML=rmHtml();window.scrollTo(0,y);}
const logoImg=u=>u?`<img src="${esc(u)}" alt="" class="upd-img" referrerpolicy="no-referrer">`:'<span class="upd-img"></span>';
function ligaHead(c){return `<div class="label-row" style="margin-bottom:10px"><span class="hint" style="line-height:1.4">${ligaBusy?'⏳ جاري التحديث…':c?'آخر تحديث: '+esc(new Date(c.at).toLocaleString('ar-IQ',{weekday:'short',hour:'2-digit',minute:'2-digit'})):''}</span><button type="button" class="btn secondary small" data-x="liga-refresh">↻ تحديث</button></div>`;}
function tableHtml(){const c=LS(LIGA_KEY,null);if(!c?.table)return ligaHead(c)+(ligaBusy?updLoadingHtml():updErrorHtml(ligaErr||'ماكو بيانات بعد'));
 const row=t=>{const z=zoneOf(t.zone);return `<tr class="${t.id===RM_ID?'me':''}"><td class="rk" style="${z?'box-shadow:inset -3px 0 0 '+z[2]:''}">${t.rank}</td><td class="tm">${logoImg(t.logo)}<b>${esc(teamAr(t.name))}</b></td><td>${esc(t.gp??'')}</td><td>${esc(t.w??'')}</td><td>${esc(t.d??'')}</td><td>${esc(t.l??'')}</td><td>${esc(t.gf??'')}</td><td>${esc(t.ga??'')}</td><td dir="ltr">${esc(t.gd??'')}</td><td class="pt">${esc(t.pts??'')}</td></tr>`;};
 const used=ZONES.filter(z=>c.table.some(t=>zoneOf(t.zone)===z));const me=c.table.find(t=>t.id===RM_ID),top=c.table[0];
 return ligaHead(c)+(me?`<div class="notice info" style="margin-bottom:10px">ريال مدريد بالمركز <b>${me.rank}</b> بـ <b>${esc(me.pts)}</b> نقطة من ${esc(me.gp)} مباراة${top&&top.id!==RM_ID?` · الفرق عن المتصدر (${esc(teamAr(top.name))}) <b>${Number(top.pts)-Number(me.pts)}</b> نقطة`:' · متصدر الدوري 👑'}</div>`:'')+
 `<div class="liga-wrap"><table class="liga"><thead><tr><th>#</th><th class="tm">الفريق</th><th title="لعب">لعب</th><th title="فاز">ف</th><th title="تعادل">ت</th><th title="خسر">خ</th><th title="له">له</th><th title="عليه">عليه</th><th>±</th><th>ن</th></tr></thead><tbody>${c.table.map(row).join('')}</tbody></table></div>
 <div class="liga-legend">${used.map(z=>`<span><i style="background:${z[2]}"></i>${z[1]}</span>`).join('')}</div><p class="hint" style="margin-top:8px">لعب = المباريات · ف = فاز · ت = تعادل · خ = خسر · له/عليه = الأهداف · ± = فارق الأهداف · ن = النقاط. المصدر: ESPN.</p>`;}
function scorersHtml(){const c=LS(LIGA_KEY,null);if(!c?.goals)return ligaHead(c)+(ligaBusy?updLoadingHtml():updErrorHtml(ligaErr||'ماكو بيانات بعد'));
 const rows=(list,unit,alt)=>{let rank=0,prev=null;return list.map((p,i)=>{if(p.v!==prev){rank=i+1;prev=p.v;}return `<div class="match-row sc-row${p.tid===RM_ID?' me':''}"><span class="trend-rank">${rank}</span>${logoImg(p.logo)}<div style="flex:1;min-width:0"><b dir="ltr" style="display:block;text-align:right">${esc(p.name)}</b><div class="hint" style="line-height:1.5">${esc(teamAr(p.team))}${p.m!=null?' · '+p.m+' مباراة':''}${alt(p)}</div></div><span class="res">${p.v}<small> ${unit}</small></span></div>`;}).join('');};
 return ligaHead(c)+`<div class="sec-h" style="margin-top:4px">🥅 هدّافي الدوري الإسباني</div><div class="news-list">${rows(c.goals,'هدف',p=>p.a?` · ${p.a} صناعة`:'')}</div>`+(c.assists?`<div class="sec-h">🎯 أكثر صنّاع الأهداف</div><div class="news-list">${rows(c.assists,'صناعة',p=>p.g?` · ${p.g} هدف`:'')}</div>`:'')+`<p class="hint" style="margin-top:8px">لاعبي ريال مدريد معلّمين بلون مختلف. المصدر: ESPN.</p>`;}
{const prevRm56=rmHtml;rmHtml=function(){const tabs=`<div class="subtabs" role="tablist">${[['matches','⚽','المباريات'],['table','📊','جدول الدوري'],['scorers','🥅','الهدّافين']].map(([id,i,n])=>`<button type="button" role="tab" class="subtab ${rmTab===id?'active':''}" data-x="rm-tab" data-v="${id}">${i} ${n}</button>`).join('')}</div>`;
 if(rmTab==='matches'){const n=rmUpcoming();return prevRm56().replace('<div class="page-panel">','<div class="page-panel">'+tabs+(n?cdCard(n,false):''));}
 setTimeout(()=>loadLiga(false),0);return `<div class="page-panel">${tabs}${rmTab==='table'?tableHtml():scorersHtml()}</div>`;};}

// ---------------------------------------------------------------- astronomy guide (bundled page in an iframe)
const ASTRO_QUICK=[['seasons','🌍 الفصول والليل والنهار'],['moon-phases','🌙 أطوار القمر'],['solar-eclipse','🌑 الكسوف'],['lunar-eclipse','🌕 الخسوف'],['tonight','✨ سماء الليلة'],['crescent','🌒 هلال الشهر'],['prayer-qibla','🕋 الصلاة والقبلة'],['sizes','🪐 الأحجام'],['planet-tour','🚀 جولة الكواكب'],['black-hole','🕳️ الثقب الأسود'],['scale','🔭 مقياس الكون']];
let astroId=LS('sb56_astro','seasons'),astroFull=false;
function astroHtml(){const known=(C.astroIndex||[]).some(a=>a[0]===astroId);if(!known)astroId='seasons';
 return `<div class="astro-page${astroFull?' full':''}" id="astroPage"><div class="astro-bar"><div class="filter-row">${ASTRO_QUICK.map(([id,n])=>`<button type="button" class="filter-chip ${astroId===id?'active':''}" data-x="astro-go" data-id="${id}">${n}</button>`).join('')}</div><button type="button" class="btn secondary small" data-x="astro-full">${astroFull?'✕ تصغير':'⛶ ملء الشاشة'}</button></div>
 <iframe id="astroFrame" class="astro-frame" src="astro/index.html#${encodeURIComponent(astroId)}" title="الدليل الفلكي التفاعلي" loading="eager" allowfullscreen></iframe>
 <p class="hint astro-hint">دوّر المشهد بإصبعك، وقرّب بإصبعين. زر «القائمة» داخل الدليل يفتح كل المفاهيم (${(C.astroIndex||[]).length})، وبيه مستوى مبسّط واختبارات وجولات.</p></div>`;}
function astroOpen(id){astroId=id;SS('sb56_astro',id);if(activeSection!=='astro'){navigate('astro');return;}const f=document.getElementById('astroFrame');try{f.contentWindow.location.hash=id;}catch{f.src='astro/index.html#'+encodeURIComponent(id);}
 document.querySelectorAll('[data-x="astro-go"]').forEach(b=>b.classList.toggle('active',b.dataset.id===id));}
customPages.astro=()=>astroHtml();
window.__astro56={open:astroOpen};

// ---------------------------------------------------------------- back button
{const prevBack56=goBack;goBack=function(){if(!$('#modalLayer')?.classList.contains('open')&&!$('#sidebar')?.classList.contains('open')){
  if(activeSection==='astro'&&astroFull){astroFull=false;document.getElementById('astroPage')?.classList.remove('full');const b=document.querySelector('[data-x="astro-full"]');if(b)b.textContent='⛶ ملء الشاشة';document.body.classList.remove('astro-lock');return true;}
  if(window.__back58?.())return true;
  const p=PARENT[activeSection];if(p&&sections[p]){navigate(p,{back:true});return true;}}
 return prevBack56();};}
{const prevRender56=render;render=function(){if(activeSection!=='astro'&&astroFull){astroFull=false;}document.body.classList.toggle('astro-lock',activeSection==='astro'&&astroFull);prevRender56();};}

// ---------------------------------------------------------------- app-wide search (tools, sections, lessons, astronomy, words… plus your records)
let IDX=null,gsHits=[];
const N=s=>normalizeSearch(String(s||'').replace(/<[^>]+>/g,' '));
function buildIndex(){const I=[],add=(ico,kind,t,sub,k,go)=>I.push({ico,kind,t,sub:sub||'',k:N(t+' '+(sub||'')+' '+(k||'')),go});
 for(const [id,label,icon,desc] of navItems)if(sections[id])add(icon||'📁','قسم',label,desc||sections[id].desc,'',{nav:id});
 const E=window.__eng55;
 if(E){for(const t of E.T)add('🧰','أداة هندسية',t.n,t.e,(window.ENG57?.when?.[t.id]||'')+' '+String(t.eq||'')+' '+String(t.sym||''),{tool:t.id});
  for(const m of (E.measures||[]))add(m[1],'أداة قياس',m[2],m[3],'',{measure:m[0]});
  for(const [tab,ico,n,k] of [['qr','🔳','إنشاء ومسح QR / باركود','qr barcode scanner واي فاي'],['speed','🌐','قياس سرعة الانترنت','fast speed test ping'],['refs','📚','المراجع الهندسية','خواص المواد أبعاد الأنابيب حديد التسليح خشونة محركات'],['hist','🕘','حساباتي المحفوظة','']])add(ico,'هندسة',n,'',k,{engTab:tab});
  for(const f of (window.ENG57?.flows||[]))add('🧭','مسار عمل',f.n,f.d,'',{flow:f.id});}
 for(const c of (window.SB51?.math||[]))c[3].forEach((l,i)=>add('∫','درس رياضيات',l[0],c[2],l[1].slice(0,600),{math:c[0]+':'+i}));
 for(const a of (C.astroIndex||[]))add('🔭','فلك ثلاثي الأبعاد',a[1],a[3]+(a[2]?' · '+a[2]:''),'',{astro:a[0]});
 (window.SB51?.arGrammar||[]).forEach((L,i)=>add('✍️','قواعد العربية',L.t,'',String(L.b||'').slice(0,400),{lang:'gram'}));
 (window.SB51?.arTopics||[]).forEach(t=>add('📖','موضوع عربي',t[0],String(t[1]||'').slice(0,90),t[1],{lang:'topic'}));
 for(const [w,pos,ar] of (window.SB51?.enWords||[]))if(w&&ar)add('📘','كلمة إنكليزية',w,ar,pos,{lang:'en'});
 for(const [p,ar] of (window.SB51?.enPhrases||[]))if(p&&ar)add('💬','عبارة إنكليزية',p,ar,'',{lang:'en'});
 for(const [cat,,list] of (C.biz||[]))for(const [en,ar] of list)add('💼','إنكليزي الشغل',en,ar,cat,{lang:'biz'});
 for(const p of (window.SB51?.puzzles||[]))add('🧠','لغز',String(p[2]).slice(0,90),p[0]+' · '+p[1],p[2]+' '+(p[3]||''),{nav:'puzzles'});
 for(const r of (window.SB51?.riddles||[]))add('🤔','حزورة',String(r[1]).slice(0,90),r[0],'',{nav:'puzzles'});
 for(const s of (window.SB51?.stories||[]))if(s?.t)add('📜','قصة',s.t,s.k||'',String(s.b||'').slice(0,300),{nav:'plans'});
 const M=C.med||{};
 for(const b of (M.bp||[]))add('🫀','ضغط الدم',b[1],b[2]+' mmHg','ضغط blood pressure',{health:'bp'});
 for(const r of (M.sugar?.rows||[]))add('🩸','سكر الدم',r[0],'طبيعي '+r[1]+' · سكري '+r[3],'سكر glucose diabetes تراكمي',{health:'sugar'});
 for(const b of (M.body||[]))add('⚖️','مرجع طبي',b[0],b[1],'bmi وزن',{health:'body'});
 for(const [g,list] of (M.labs||[]))for(const t of list)add('🧪','تحليل',t[0],t[1]+' '+t[2],g+' '+t[3]+' تحليل مختبر lab',{health:'labs'});
 add('⚖️','مرجع طبي','حاسبة مؤشر كتلة الجسم BMI','الوزن والطول','bmi سمنة نحافة',{health:'body'});add('📈','مرجع طبي','سجل قراءات الضغط والسكر','مخطط ومعدل','قراءاتي',{health:'log'});
 add('🧩','لعبة','الكلمات المتقاطعة','عربي وإنكليزي','crossword',{sci:'cw'});add('⚡','لعبة','سباق الحساب الذهني','60 ثانية','mental math',{sci:'math'});
 return I;}
function appHits(q){const toks=N(q).split(/\s+/).filter(Boolean);if(!toks.length)return [];IDX=IDX||buildIndex();const out=[];for(const it of IDX){if(toks.every(t=>it.k.includes(t))){const tn=N(it.t);out.push([tn.startsWith(toks[0])?0:tn.includes(toks[0])?1:2,it]);}}
 return out.sort((a,b)=>a[0]-b[0]).slice(0,40).map(x=>x[1]);}
function gsGo(it){closeModal();const g=it.go,E=window.__eng55;
 if(g.nav)navigate(g.nav);else if(g.tool)E?.open(g.tool);else if(g.measure)E?.openMeasure(g.measure);else if(g.engTab)E?.openTab(g.engTab);else if(g.flow)E?.openFlow(g.flow);
 else if(g.astro)astroOpen(g.astro);else if(g.lang)E?.openLang(g.lang);else if(g.health)window.__health59?.open(g.health);else if(g.sci)window.__sci58?.open(g.sci);
 else if(g.math){navigate('math');setTimeout(()=>{const d=document.querySelector(`details[data-lid="${g.math}"]`);if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});}},350);}}
{const prevSearch56=searchHtml;searchHtml=function(q){let base=prevSearch56(q).replace('اكتب كلمة من عنوان أو ملاحظاتك','ابحث بكل التطبيق').replace('بحث في السجلات...','أداة، قسم، درس، كلمة، تحليل، أو سجل…').replace('يبحث في جميع الأقسام','يبحث بالأدوات والأقسام والدروس والفلك والمرجع الطبي وكل سجلاتك');
 const mark='id="globalSearchResults">',at=base.indexOf(mark);if(at<0)return base;const head=base.slice(0,at+mark.length),end=base.lastIndexOf('</div>'),inner=base.slice(at+mark.length,end);
 if(!String(q||'').trim()){gsHits=[];return head+`<div class="gs-tips">${['مضخة','هبوط جهد','الفصول','ضغط الدم','مسطرة','مشتقة','QR','meticulous'].map(t=>`<button type="button" class="filter-chip" data-x="gs-tip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`+inner+'</div>';}
 gsHits=appHits(q);const recs=(typeof currentSearchResults!=='undefined'&&currentSearchResults?.length)||0;
 const hits=gsHits.length?`<div class="sec-h" style="margin-top:4px">🧭 من التطبيق <span class="chip">${gsHits.length}</span></div><div class="list">${gsHits.map((it,i)=>`<button type="button" data-x="gs-go" data-i="${i}" class="entry gs-hit"><span class="gs-ico">${it.ico}</span><span class="entry-body"><span class="chip">${esc(it.kind)}</span><span class="entry-title" style="display:block;margin-top:5px" dir="auto">${esc(it.t)}</span>${it.sub?`<span class="hint" style="line-height:1.5;display:block" dir="auto">${esc(String(it.sub).slice(0,110))}</span>`:''}</span><span class="muted">↗</span></button>`).join('')}</div>`:'';
 return head+hits+(recs?`<div class="sec-h">📁 سجلاتك <span class="chip">${recs}</span></div>`+inner:(gsHits.length?'':inner))+'</div>';};}

// ---------------------------------------------------------------- events
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-x]');if(!b)return;
 switch(b.dataset.x){
 case 'rm-tab':rmTab=b.dataset.v;render();break;
 case 'liga-refresh':loadLiga(true);break;
 case 'astro-go':astroOpen(b.dataset.id);break;
 case 'astro-full':astroFull=!astroFull;document.getElementById('astroPage')?.classList.toggle('full',astroFull);document.body.classList.toggle('astro-lock',astroFull);b.textContent=astroFull?'✕ تصغير':'⛶ ملء الشاشة';break;
 case 'gs-go':{const it=gsHits[Number(b.dataset.i)];if(it)gsGo(it);break;}
 case 'gs-tip':{const i=$('#globalSearchInput');if(i){i.value=b.dataset.t;i.dispatchEvent(new Event('input',{bubbles:true}));i.focus();}break;}
 }});
})();
