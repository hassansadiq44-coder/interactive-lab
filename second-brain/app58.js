'use strict';
// ==== Second Brain Pro 5.8: «ألعاب علمية» — crosswords generated from the app's own word banks (Arabic + English),
//      a mental-maths sprint, and the hub that opens the 3D Sun / Earth / Moon scenes of the astronomy guide ====
(function(){
const C=window.SB59||{};
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let sciView='hub';

// ---------------------------------------------------------------- crossword: word banks + generator
const AR_N=s=>String(s).replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const POS={adj:'صفة',n:'اسم',v:'فعل',adv:'ظرف'};
let BANK={};
function bank(lang){if(BANK[lang])return BANK[lang];
 if(lang==='ar')BANK.ar=String(C.cwAr||'').split('\n').map(l=>l.split('|')).filter(x=>x[0]&&x[1]).map(([w,clue])=>({a:AR_N(w.trim()),show:w.trim(),clue:clue.trim()})).filter(x=>/^[ء-ي]{2,8}$/.test(x.a));
 else BANK.en=(window.SB51?.enWords||[]).filter(x=>x[0]&&x[2]&&/^[a-z]{3,9}$/i.test(String(x[0]).trim())).map(([w,pos,ar])=>({a:String(w).trim().toUpperCase(),show:String(w).trim(),clue:String(ar).trim()+(POS[String(pos).trim()]?' ('+POS[String(pos).trim()]+')':'')}));
 return BANK[lang];}
function generate(words,target,maxW,maxH){let best=null;
 for(let attempt=0;attempt<28;attempt++){const pool=shuffle(words),g=new Map(),placed=[];let box=null;const key=(r,c)=>r+','+c;
  const fits=(w,r,c,dir)=>{const dr=dir==='d'?1:0,dc=dir==='a'?1:0,n=w.a.length;if(g.has(key(r-dr,c-dc))||g.has(key(r+dr*n,c+dc*n)))return -1;let cross=0;
   for(let i=0;i<n;i++){const rr=r+dr*i,cc=c+dc*i,cell=g.get(key(rr,cc));if(cell){if(cell.ch!==w.a[i]||cell[dir]!==undefined)return -1;cross++;}else if(g.has(key(rr+dc,cc+dr))||g.has(key(rr-dc,cc-dr)))return -1;}
   if(box){const r2=r+dr*(n-1),c2=c+dc*(n-1);if(Math.max(box.r2,r2)-Math.min(box.r1,r)+1>maxH||Math.max(box.c2,c2)-Math.min(box.c1,c)+1>maxW)return -1;}
   return cross;};
  const put=(w,r,c,dir)=>{const dr=dir==='d'?1:0,dc=dir==='a'?1:0,n=w.a.length,idx=placed.length;for(let i=0;i<n;i++){const k=key(r+dr*i,c+dc*i),cell=g.get(k)||{ch:w.a[i]};cell[dir]=idx;g.set(k,cell);}
   const r2=r+dr*(n-1),c2=c+dc*(n-1);box=box?{r1:Math.min(box.r1,r),c1:Math.min(box.c1,c),r2:Math.max(box.r2,r2),c2:Math.max(box.c2,c2)}:{r1:r,c1:c,r2,c2};placed.push({...w,r,c,dir});};
  const first=pool.find(w=>w.a.length>=5&&w.a.length<=maxW)||pool.find(w=>w.a.length<=maxW);if(!first)break;put(first,0,0,'a');
  let progress=true;while(placed.length<target&&progress){progress=false;
   for(const w of pool){if(placed.length>=target)break;if(placed.some(p=>p.a===w.a))continue;let top=null;
    for(const [k,cell] of g){if(cell.a!==undefined&&cell.d!==undefined)continue;const dir=cell.a!==undefined?'d':'a',[r,c]=k.split(',').map(Number);
     for(let i=0;i<w.a.length;i++){if(w.a[i]!==cell.ch)continue;const sr=dir==='d'?r-i:r,sc=dir==='a'?c-i:c,s=fits(w,sr,sc,dir);if(s>0){const score=s*10+Math.random();if(!top||score>top.score)top={score,sr,sc,dir};}}}
    if(top){put(w,top.sr,top.sc,top.dir);progress=true;}}}
  const area=box?(box.r2-box.r1+1)*(box.c2-box.c1+1):0;if(!best||placed.length>best.placed.length||(placed.length===best.placed.length&&area<best.area))best={placed,box,area};if(best.placed.length>=target&&attempt>3)break;}
 if(!best)return null;const {placed,box}=best,H=box.r2-box.r1+1,W=box.c2-box.c1+1;const ws=placed.map(p=>({a:p.a,show:p.show,clue:p.clue,dir:p.dir,r:p.r-box.r1,c:p.c-box.c1}));
 let num=0;const starts=new Map();ws.slice().sort((x,y)=>x.r-y.r||x.c-y.c).forEach(w=>{const k=w.r+','+w.c;if(!starts.has(k))starts.set(k,++num);w.num=starts.get(k);});
 return {W,H,words:ws};}

// ---------------------------------------------------------------- crossword: state + view
const SIZES={s:[6,8,9,'سهل'],m:[9,9,11,'وسط'],l:[13,10,13,'صعب']};
let CW=LS('sb58_cw',null),cwDir='a',cwCur=null,cwWasCur=false;
function cwNew(lang,size){lang=lang||CW?.lang||'ar';size=size||CW?.size||'m';const [target,maxW,maxH]=SIZES[size];const p=generate(bank(lang),target,maxW,maxH);if(!p){toast('تعذر توليد اللغز',true);return;}CW={lang,size,...p,fill:{},done:false,at:Date.now()};cwDir='a';cwCur=null;SS('sb58_cw',CW);}
function cwCells(){const m=new Map();CW.words.forEach((w,i)=>{for(let k=0;k<w.a.length;k++){const r=w.r+(w.dir==='d'?k:0),c=w.c+(w.dir==='a'?k:0),key=r+','+c,cell=m.get(key)||{ch:w.a[k]};cell[w.dir]=i;if(k===0)cell.num=w.num;m.set(key,cell);}});return m;}
function cwHtml(){if(!CW||!CW.words)cwNew('ar','m');const cells=cwCells(),st=LS('sb58_cw_stats',{ar:0,en:0});let grid='';
 for(let r=0;r<CW.H;r++)for(let c=0;c<CW.W;c++){const cell=cells.get(r+','+c);grid+=cell?`<div class="cw-cell">${cell.num?`<span class="cw-n">${cell.num}</span>`:''}<input class="cw-in" data-r="${r}" data-c="${c}" value="${esc(CW.fill[r+','+c]||'')}" maxlength="3" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next" aria-label="خانة" ${CW.done?'readonly':''}></div>`:'<div class="cw-blk"></div>';}
 const clues=dir=>CW.words.map((w,i)=>[w,i]).filter(x=>x[0].dir===dir).sort((x,y)=>x[0].num-y[0].num).map(([w,i])=>`<button type="button" class="cw-clue" data-x="cw-clue" data-w="${i}"><b>${w.num}</b><span dir="auto">${esc(w.clue)}</span><small>${w.a.length}</small></button>`).join('');
 return `<div class="page-panel"><div class="g-crumb"><button type="button" class="btn ghost small" data-x="sci-view" data-v="hub">‹ الألعاب</button><b>🧩 كلمات متقاطعة</b><span class="chip">محلول: ${st.ar+st.en}</span></div>
 <div class="filter-row">${[['ar','عربي'],['en','English']].map(([k,n])=>`<button type="button" class="filter-chip ${CW.lang===k?'active':''}" data-x="cw-lang" data-v="${k}">${n}</button>`).join('')}<span class="cw-sep"></span>${Object.entries(SIZES).map(([k,v])=>`<button type="button" class="filter-chip ${CW.size===k?'active':''}" data-x="cw-size" data-v="${k}">${v[3]}</button>`).join('')}</div>
 <div class="cw-cluebar" id="cwClue">اضغط أي خانة وابدأ الكتابة. اضغط نفس الخانة مرة ثانية لتغيير الاتجاه.</div>
 <div class="cw-wrap"><div class="cw-grid${CW.done?' solved':''}" id="cwGrid" dir="${CW.lang==='ar'?'rtl':'ltr'}" style="--cols:${CW.W};max-width:${CW.W*46}px">${grid}</div></div>
 <div class="form-footer cw-actions"><button type="button" class="btn secondary small" data-x="cw-check">✓ تحقق</button><button type="button" class="btn secondary small" data-x="cw-hint">💡 حرف</button><button type="button" class="btn ghost small" data-x="cw-solve">👁 الحل</button><button type="button" class="btn small" data-x="cw-new">🔄 لغز جديد</button></div>
 <div class="cw-clues"><div><div class="sec-h">${CW.lang==='ar'?'← أفقي':'→ Across'}</div>${clues('a')}</div><div><div class="sec-h">${CW.lang==='ar'?'↓ عمودي':'↓ Down'}</div>${clues('d')}</div></div>
 <p class="hint" style="margin-top:10px">${CW.lang==='ar'?'الهمزات والتاء المربوطة تنحسب مثل الألف والهاء، فاكتب براحتك. الكلمات من العلوم والهندسة واللغة.':'الكلمات مأخوذة من مفردات الإنكليزي بقسم «اللغات»، والتلميح هو المعنى بالعربي.'}</p></div>`;}
const cwInput=(r,c)=>document.querySelector(`.cw-in[data-r="${r}"][data-c="${c}"]`);
function cwWordAt(r,c){const cell=cwCells().get(r+','+c);if(!cell)return null;if(cell[cwDir]===undefined)cwDir=cwDir==='a'?'d':'a';return {i:cell[cwDir],cell};}
function cwPaint(){document.querySelectorAll('.cw-cell.hl,.cw-cell.cur').forEach(e=>e.classList.remove('hl','cur'));document.querySelectorAll('.cw-clue.on').forEach(e=>e.classList.remove('on'));if(!cwCur)return;const hit=cwWordAt(cwCur.r,cwCur.c);if(!hit)return;const w=CW.words[hit.i];
 for(let k=0;k<w.a.length;k++)cwInput(w.r+(w.dir==='d'?k:0),w.c+(w.dir==='a'?k:0))?.parentElement.classList.add('hl');cwInput(cwCur.r,cwCur.c)?.parentElement.classList.add('cur');
 const bar=document.getElementById('cwClue');if(bar)bar.innerHTML=`<b>${w.num} ${w.dir==='a'?(CW.lang==='ar'?'أفقي':'Across'):(CW.lang==='ar'?'عمودي':'Down')}</b> <span dir="auto">${esc(w.clue)}</span> <small>(${w.a.length} أحرف)</small>`;
 document.querySelector(`.cw-clue[data-w="${hit.i}"]`)?.classList.add('on');}
function cwStep(d){const hit=cwCur&&cwWordAt(cwCur.r,cwCur.c);if(!hit)return false;const w=CW.words[hit.i],k=(w.dir==='d'?cwCur.r-w.r:cwCur.c-w.c)+d;if(k<0||k>=w.a.length)return false;const el=cwInput(w.r+(w.dir==='d'?k:0),w.c+(w.dir==='a'?k:0));if(el){el.focus();return true;}return false;}
function cwCheckDone(){const cells=cwCells();for(const [k,cell] of cells)if((CW.fill[k]||'')!==cell.ch)return false;if(!CW.done){CW.done=true;if(!CW.revealed){const st=LS('sb58_cw_stats',{ar:0,en:0});st[CW.lang]=(st[CW.lang]||0)+1;SS('sb58_cw_stats',st);}SS('sb58_cw',CW);document.getElementById('cwGrid')?.classList.add('solved');toast(CW.revealed?'هذا الحل الكامل':'🎉 أحسنت! حلّيت اللغز كله');}return true;}
function cwSet(r,c,ch){const k=r+','+c;if(ch)CW.fill[k]=ch;else delete CW.fill[k];const el=cwInput(r,c);if(el){el.value=ch||'';el.parentElement.classList.remove('bad','good');}SS('sb58_cw',CW);}
function cwLetter(v){const ch=[...String(v)].pop()||'';if(CW.lang==='ar'){const n=AR_N(ch);return /^[ء-ي]$/.test(n)?n:'';}const u=ch.toUpperCase();return /^[A-Z]$/.test(u)?u:'';}
document.addEventListener('pointerdown',e=>{const t=e.target.closest?.('.cw-in');cwWasCur=!!(t&&cwCur&&Number(t.dataset.r)===cwCur.r&&Number(t.dataset.c)===cwCur.c&&document.activeElement===t);},true);
document.addEventListener('focusin',e=>{const t=e.target;if(!t.classList?.contains('cw-in')||!CW)return;cwCur={r:Number(t.dataset.r),c:Number(t.dataset.c)};cwPaint();try{t.setSelectionRange(t.value.length,t.value.length);}catch{}});
document.addEventListener('input',e=>{const t=e.target;if(!t.classList?.contains('cw-in')||!CW||CW.done)return;const r=Number(t.dataset.r),c=Number(t.dataset.c),ch=cwLetter(t.value);if(!ch){t.value=CW.fill[r+','+c]||'';return;}cwSet(r,c,ch);cwCur={r,c};if(!cwCheckDone())cwStep(1);});
document.addEventListener('keydown',e=>{const t=e.target;if(!t.classList?.contains('cw-in')||!CW)return;const r=Number(t.dataset.r),c=Number(t.dataset.c);
 if(e.key==='Backspace'){e.preventDefault();if(CW.done)return;if(CW.fill[r+','+c])cwSet(r,c,'');else if(cwStep(-1)&&cwCur)cwSet(cwCur.r,cwCur.c,'');}
 else if(e.key.startsWith('Arrow')){e.preventDefault();const rtl=CW.lang==='ar',d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,rtl?1:-1],ArrowRight:[0,rtl?-1:1]}[e.key];cwDir=d[0]?'d':'a';cwInput(r+d[0],c+d[1])?.focus();cwPaint();}
 else if(e.key==='Enter'){e.preventDefault();cwDir=cwDir==='a'?'d':'a';cwPaint();}});

// ---------------------------------------------------------------- mental maths sprint
const MM_LV={e:'سهل',m:'وسط',h:'صعب'};
let MM={lv:LS('sb58_mm_lv','e'),on:false,over:false,score:0,left:60,q:'',a:0,timer:0};
function mmQ(){const lv=MM.lv;let a,b,q,ans;const pick=x=>x[rnd(0,x.length-1)];
 const t=lv==='e'?pick(['+','-','x']):lv==='m'?pick(['+','-','X','/','x']):pick(['XX','sq','%','/','+']);
 if(t==='+'){a=lv==='e'?rnd(8,60):rnd(120,899);b=lv==='e'?rnd(5,39):rnd(45,699);q=`${a} + ${b}`;ans=a+b;}
 else if(t==='-'){a=lv==='e'?rnd(20,99):rnd(200,999);b=rnd(lv==='e'?3:25,a-1);q=`${a} − ${b}`;ans=a-b;}
 else if(t==='x'){a=rnd(2,9);b=rnd(2,lv==='e'?9:12);q=`${a} × ${b}`;ans=a*b;}
 else if(t==='X'){a=rnd(12,99);b=rnd(3,9);q=`${a} × ${b}`;ans=a*b;}
 else if(t==='XX'){a=rnd(11,39);b=rnd(11,29);q=`${a} × ${b}`;ans=a*b;}
 else if(t==='/'){b=rnd(3,lv==='h'?19:12);ans=rnd(4,lv==='h'?45:20);q=`${b*ans} ÷ ${b}`;}
 else if(t==='sq'){a=rnd(11,31);q=`${a}²`;ans=a*a;}
 else{const p=pick([5,10,15,20,25,30,40,50,75]);ans=rnd(2,24);a=ans*100/p;if(!Number.isInteger(a)){a=rnd(2,20)*20;ans=a*p/100;}q=`${p}% من ${a}`;}
 MM.q=q;MM.a=ans;}
function mmHtml(){const best=LS('sb58_mm_best',{});const head=`<div class="g-crumb"><button type="button" class="btn ghost small" data-x="sci-view" data-v="hub">‹ الألعاب</button><b>⚡ سباق الحساب الذهني</b><span class="chip">أفضل: ${best[MM.lv]||0}</span></div>`;
 if(MM.on)return `<div class="page-panel">${head}<div class="mm-box"><div class="mm-top"><span>⏱ <b id="mmLeft">${MM.left}</b> ث</span><span>النقاط <b id="mmScore">${MM.score}</b></span></div><div class="mm-bar"><i id="mmBar" style="width:${MM.left/60*100}%"></i></div><div class="mm-q" id="mmQ" dir="ltr">${esc(MM.q)}</div><input class="control mm-in" id="mmIn" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="الجواب" dir="ltr"><div class="form-footer" style="justify-content:center"><button type="button" class="btn ghost small" data-x="mm-skip">تخطي ⏭</button><button type="button" class="btn danger small" data-x="mm-stop">إنهاء</button></div></div></div>`;
 return `<div class="page-panel">${head}<div class="mm-box">${MM.over?`<div class="mm-res"><span>نتيجتك</span><b>${MM.score}</b><small>${MM.score>=(best[MM.lv]||0)&&MM.score>0?'🏆 رقم قياسي جديد!':'أفضل نتيجة: '+(best[MM.lv]||0)}</small></div>`:'<div class="mm-q" dir="ltr">7 × 8 = ?</div>'}<p class="hint" style="text-align:center">60 ثانية. اكتب الجواب وينتقل للسؤال الجاي تلقائياً أول ما يصير صح. كل جواب صحيح نقطة.</p>
 <div class="filter-row" style="justify-content:center">${Object.entries(MM_LV).map(([k,n])=>`<button type="button" class="filter-chip ${MM.lv===k?'active':''}" data-x="mm-lv" data-v="${k}">${n}</button>`).join('')}</div><div class="form-footer" style="justify-content:center"><button type="button" class="btn" data-x="mm-start">▶ ${MM.over?'العب مرة ثانية':'ابدأ'}</button></div></div></div>`;}
function mmStop(){clearInterval(MM.timer);if(!MM.on)return;MM.on=false;MM.over=true;const best=LS('sb58_mm_best',{});if(MM.score>(best[MM.lv]||0)){best[MM.lv]=MM.score;SS('sb58_mm_best',best);}if(activeSection==='scigames'&&sciView==='math')render();}
function mmStart(){clearInterval(MM.timer);MM.on=true;MM.over=false;MM.score=0;MM.left=60;mmQ();render();setTimeout(()=>document.getElementById('mmIn')?.focus(),60);const end=Date.now()+60000;
 MM.timer=setInterval(()=>{MM.left=Math.max(0,Math.ceil((end-Date.now())/1000));const l=document.getElementById('mmLeft'),b=document.getElementById('mmBar');if(l)l.textContent=MM.left;if(b)b.style.width=(MM.left/60*100)+'%';if(MM.left<=0||activeSection!=='scigames'||sciView!=='math')mmStop();},250);}
function mmNext(ok){if(ok){MM.score++;const s=document.getElementById('mmScore');if(s)s.textContent=MM.score;}mmQ();const q=document.getElementById('mmQ'),i=document.getElementById('mmIn');if(q){q.textContent=MM.q;q.classList.remove('pop');void q.offsetWidth;q.classList.add('pop');}if(i){i.value='';i.focus();}}
document.addEventListener('input',e=>{if(e.target.id!=='mmIn'||!MM.on)return;const v=String(e.target.value).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[^\d]/g,'');if(v!==e.target.value)e.target.value=v;if(v!==''&&Number(v)===MM.a)mmNext(true);});

// ---------------------------------------------------------------- hub
function hubHtml(){const st=LS('sb58_cw_stats',{ar:0,en:0}),best=LS('sb58_mm_best',{}),bm=Math.max(0,...Object.values(best));
 const card=(attrs,ico,n,d,tone,tag)=>`<div class="sci-card" role="button" tabindex="0" ${attrs} style="--tone:${tone}"><span class="sci-ico">${ico}</span><div><b>${n}</b><small>${d}</small></div>${tag?`<em>${tag}</em>`:''}</div>`;
 return `<div class="page-panel"><div class="sec-h" style="margin-top:2px">🎮 ألعاب وتحديات</div><div class="sci-grid">
 ${card('data-x="sci-view" data-v="cw"','🧩','كلمات متقاطعة','عربي وإنكليزي · لغز جديد كل مرة','#a78bfa',st.ar+st.en?`${st.ar+st.en} محلول`:'')}
 ${card('data-x="sci-view" data-v="math"','⚡','سباق الحساب الذهني','60 ثانية · ثلاث مستويات','#f5a524',bm?`أفضل ${bm}`:'')}
 ${card('data-action="navigate" data-target="puzzles"','🧠','ألغاز وحزورات','منطق، رياضيات، علوم، وتحدّي اليوم','#fb7185','')}</div>
 <div class="sec-h">🌍 محاكي الشمس والأرض والقمر (ثلاثي الأبعاد)</div><div class="sci-grid">
 ${card('data-x="astro-go" data-id="seasons"','🌍','الفصول والليل والنهار','ميل الأرض 23.4°، اختر البلد وخط العرض ويوم السنة، وشوف طول النهار وارتفاع الشمس','#22d3ee','')}
 ${card('data-x="astro-go" data-id="moon-phases"','🌙','أطوار القمر','ليش يتغير شكل القمر من هلال لبدر','#facc15','')}
 ${card('data-x="astro-go" data-id="solar-eclipse"','🌑','الكسوف','متى يغطي القمر قرص الشمس','#f97316','')}
 ${card('data-x="astro-go" data-id="lunar-eclipse"','🌕','الخسوف','القمر داخل ظل الأرض','#f87171','')}
 ${card('data-x="astro-go" data-id="tides"','🌊','المد والجزر','جاذبية القمر والشمس على البحار','#38bdf8','')}
 ${card('data-x="astro-go" data-id="tonight"','✨','سماء الليلة','النجوم والكواكب فوق مدينتك هسه','#818cf8','')}</div>
 <div class="sec-h">🔭 استكشف أكثر</div><div class="sci-grid">
 ${card('data-x="astro-go" data-id="planet-tour"','🪐','جولة الكواكب','كل كوكب وقمر عن قرب','#fb923c','')}
 ${card('data-x="astro-go" data-id="sizes"','☀️','أحجام الشمس والكواكب','الأحجام الحقيقية جنب بعض','#fbbf24','')}
 ${card('data-x="astro-go" data-id="black-hole"','🕳️','الثقب الأسود','انحناء الضوء وأفق الحدث','#94a3b8','')}
 ${card('data-action="navigate" data-target="astro"','📚','الدليل الفلكي الكامل',`${(C.astroIndex||[]).length} مفهوم ويا اختبارات وجولات`,'#85b7eb','')}</div>
 <p class="hint" style="margin-top:12px">كل المشاهد تشتغل بدون انترنت. دوّر بإصبعك وقرّب بإصبعين.</p></div>`;}
customPages.scigames=()=>sciView==='cw'?cwHtml():sciView==='math'?mmHtml():hubHtml();
window.__back58=()=>{if(activeSection==='scigames'&&sciView!=='hub'){if(MM.on)mmStop();sciView='hub';render();return true;}return false;};
window.__sci58={cw:()=>CW,open(v){sciView=v;if(activeSection!=='scigames')navigate('scigames');else render();window.scrollTo({top:0});}};

document.addEventListener('click',e=>{const b=e.target.closest?.('[data-x]');
 const inp=e.target.closest?.('.cw-in');if(inp&&cwWasCur&&CW){const cell=cwCells().get(inp.dataset.r+','+inp.dataset.c);if(cell&&cell.a!==undefined&&cell.d!==undefined){cwDir=cwDir==='a'?'d':'a';cwPaint();}}
 if(!b)return;
 switch(b.dataset.x){
 case 'sci-view':if(MM.on)mmStop();sciView=b.dataset.v;render();window.scrollTo({top:0});break;
 case 'cw-lang':cwNew(b.dataset.v,CW?.size);render();break;
 case 'cw-size':cwNew(CW?.lang,b.dataset.v);render();break;
 case 'cw-new':cwNew();render();window.scrollTo({top:0});break;
 case 'cw-clue':{const w=CW.words[Number(b.dataset.w)];if(!w)break;cwDir=w.dir;let k=0;for(;k<w.a.length-1;k++){if(!CW.fill[(w.r+(w.dir==='d'?k:0))+','+(w.c+(w.dir==='a'?k:0))])break;}const el=cwInput(w.r+(w.dir==='d'?k:0),w.c+(w.dir==='a'?k:0));el?.focus();el?.scrollIntoView({block:'center',behavior:'smooth'});break;}
 case 'cw-check':{let bad=0,empty=0;for(const [k,cell] of cwCells()){const [r,c]=k.split(',').map(Number),el=cwInput(r,c),v=CW.fill[k];if(!el)continue;el.parentElement.classList.remove('bad','good');if(!v)empty++;else if(v!==cell.ch){bad++;el.parentElement.classList.add('bad');}else el.parentElement.classList.add('good');}toast(bad?`${bad} خانة غلط (بالأحمر)`:empty?`كلشي صح لحد هسه · باقي ${empty} خانة`:'🎉 كله صح!',!!bad);break;}
 case 'cw-hint':{if(CW.done)break;let t=cwCur&&!((CW.fill[cwCur.r+','+cwCur.c]||'')===cwCells().get(cwCur.r+','+cwCur.c)?.ch)?cwCur:null;if(!t){for(const [k,cell] of cwCells())if((CW.fill[k]||'')!==cell.ch){const [r,c]=k.split(',').map(Number);t={r,c};break;}}if(!t)break;cwSet(t.r,t.c,cwCells().get(t.r+','+t.c).ch);cwInput(t.r,t.c)?.parentElement.classList.add('good');CW.hints=(CW.hints||0)+1;cwCur=t;cwPaint();cwCheckDone();break;}
 case 'cw-solve':{CW.revealed=true;for(const [k,cell] of cwCells())CW.fill[k]=cell.ch;CW.done=true;SS('sb58_cw',CW);render();break;}
 case 'mm-lv':MM.lv=b.dataset.v;SS('sb58_mm_lv',MM.lv);MM.over=false;render();break;
 case 'mm-start':mmStart();break;
 case 'mm-skip':mmNext(false);break;
 case 'mm-stop':mmStop();break;
 }});
})();
