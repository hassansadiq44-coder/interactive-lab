const courses={},cards={}
let course,unit=0,lessonId=0,round,from,maze,selected
for(const kid of db.kids){kid.scores??=[];kid.studied??={};kid.errors??={};kid.tested??={}}
function historyText(v){let e=v.scores?.[0];return e?'آخر جولة • '+esc(e.name)+'　'+e.right+' من '+e.total+'　 •　للمراجعة '+Object.keys(v.errors).length:'لا توجد جولات مكتملة'}
function unique(a){return [...new Set(a)]}
function cloze(k,j,value){
let [txt,gloss]=value.split('|'),[full,ans]=txt.match(/\[([^\]]+)\]/),id=k+'d'+j,phrase=txt.replace(full,'____'),plain=txt.replace(full,ans)
return {id,k,j,phrase,answer:ans,plain,gloss,full,txt}
}
for(let [k,[g,name,entries]] of Object.entries(books)){
 const units=unique(entries.map(x=>x[0])),all=[],extra=[]
 for(let [j,[c,t,v]] of entries.entries()){
  if(!v)continue
  let a=cloze(k,j,v);cards[a.id]=a;all.push(a.id)
 }
 bank[k].forEach(([phrase,answer,...wrong],j)=>{let id=k+'b'+j;cards[id]={id,k,phrase,answer,wrong};extra.push(id)})
 courses[k]={units,all,extra,name,entries}
}
function clean(ids){let keys=new Set;return ids.filter(id=>{let a=cards[id],key=a.plain||a.phrase;if(keys.has(key))return false;keys.add(key);return true})}
function homePool(k){return clean([...courses[k].all,...courses[k].extra])}
function chapterPool(k,n){let s=courses[k];return clean(s.all.filter(id=>s.entries[cards[id].j][0]===s.units[n]))}
function alternatives(id){
 let a=cards[id];if(a.wrong)return a.wrong
 let choices=unique(courses[a.k].all.map(x=>cards[x].answer)).filter(s=>s!==a.answer&&!a.phrase.includes(s))
 if(/^\d+$/.test(a.answer)){let n=Number(a.answer);return mix(unique([n+1,n+2,Math.abs(n-1),n+10,Math.max(n-2,0)]).filter(x=>x!==n)).slice(0,2).map(String)}
 let similar=choices.filter(s=>/[0-9]/.test(s)===/[0-9]/.test(a.answer))
 return mix(similar.length>=2?similar:choices).slice(0,2)
}
function explain(a){
 if(!a.txt)return `<div class="bubble"><bdi>${esc(a.phrase)}</bdi><br>الإجابة　<strong><bdi>${esc(a.answer)}</bdi></strong>${a.explanation?"<br>"+esc(a.explanation):""}</div>`
 let [l,r]=a.txt.split(a.full);return `<div class="bubble" dir="${a.gloss?'ltr':'rtl'}">${esc(l)}<mark><bdi dir="auto">${esc(a.answer)}</bdi></mark>${esc(r)}</div>${a.gloss?'<p>'+esc(a.gloss)+'</p>':''}`
}
function label(id){let a=cards[id],s=courses[a.k];return s.name+(a.j==null?'':' • '+s.entries[a.j][1])}
function library(){
let pending=p.play?btn('▶ أكمل الاختبار ('+(p.play.pos+1)+' / '+p.play.ids.length+')','resume()','gold wide')+'<br><br>':''
view('أكاديمية الرحلة • '+grade[i],pending+btn('✎ دفتر المسائل • خطوة بخطوة','nbHome()','gold wide')+'<br><br>'+row(btn('🏆 اختبار شامل','allTest()','gold'),btn('🧩 وصل البطاقات','pairMenu()'),btn('📊 نتائجي','records()','navy'))+'<br>'+btn('🚐 كأس المحافظات • سباق المواد','trophies()','wide')+'<br><br>'+grid(catalog().map(k=>{let s=courses[k],n=s.entries.filter((x,j)=>p.studied[k+'d'+j]).length;return tile(s.name,n+' / '+s.entries.length+' محطات'+bar(n,s.entries.length),"chapters('"+k+"')")}).join(''))+'<br>'+row(btn('إعادة أخطائي • '+Object.keys(p.errors).length,'retryAll()'),btn('دليل المحتوى','aboutGame()','navy'),btn('أرشيفي','archives()','navy'))+'<p id="notices"></p>')}
function aboutGame(){view('دليل التعلّم',paper('<h3>كل الأنشطة تعمل بلا اتصال</h3><p>الشرح مختصر من إعداد اللعبة، والقصص أمثلة تدريبية. ليست نسخاً كاملة لكتب الوزارة أو نصوص الحفظ والتلاوة. مراجعات العربي للجزء الثاني انتقائية. قد تختلف الطبعات عن كتب مدرستك.</p><p>ترتيب الموضوعات مستند إلى فهارس سهل العراق ومدرّسي وكتاب الإسلامية للخامس ومراجعات د. مهند الشمري. يتكرر بعض التدريب في كتاب النشاط. خيارات الاختبار تُصحّح من الإجابة المخزّنة. في بطاقات الذاكرة استرجع نفس الكلمة الواردة في الشرح.</p><p>تعني علامة النجمة حلّ تمرين المحطة أو بلوغ 70 بالمئة في مراجعتها. الدرجات محفوظة على هذا الجهاز. لا حاجة إلى تسجيل أو تنزيل.</p>'),library)}
function chapters(k){course=k;let s=courses[k];view(s.name,(extraExam[k]?btn('علّل وقارن • تفسير كل جواب',"explainTest('"+k+"')",'wide')+'<br><br>':'')+(nbNames[k]?btn('✎ دفتر '+nbNames[k],'nbList('+k+')','gold wide')+'<br><br>':'')+row(btn('🎯 اختبار المادة','chooseExam()','gold'),btn('🧩 وصل البطاقات','pairs(course)'),btn('أخطاء المادة','retrySubject()','navy'))+'<p id="notices"></p>'+grid(s.units.map((c,n)=>{let a=s.entries.map(([u],j)=>u===c?j:-1).filter(j=>j>=0);return tile('<bdi>'+c+'</bdi>',a.filter(j=>p.studied[k+'d'+j]).length+' من '+a.length,'chapter('+n+')')}).join(''),'two'),library)}
function chapter(n){unit=n;let s=courses[course],c=s.units[n],pool=chapterPool(course,n);view(s.name+' • '+c,(nbTypes.some(t=>t.k==course&&t.chapter===n)?btn('✎ حلّ مسائل هذا الفصل','nbList('+course+','+n+')','wide')+'<br><br>':'')+btn('ابدأ تحدّي الفصل • '+Math.min(10,pool.length)+' بطاقات','unitTest()','gold wide')+'<br><br>'+grid(s.entries.map(([u,t,v],j)=>u!==c?'':tile('<bdi>'+t+'</bdi>',p.studied[course+'d'+j]?'⭐ أُنجز':v?'تعلّم والعب':'اختبار بلا تلميح','lesson('+j+')')).join(''),'two'),()=>chapters(course))}
function lesson(j){
 lessonId=j;let s=courses[course],id=course+'d'+j,a=cards[id],[c,t]=s.entries[j]
 if(!a){unitTest(id);return}
 let next=s.entries[j+1]?.[0]===c?btn('التالي','lesson('+(j+1)+')','soft'):''
 view(s.name+' • '+c,paper(`<h3><bdi>${t}</bdi></h3>${explain(a)}<div class="sm">تذكّر الجزء الملوّن، ثم أعده إلى مكانه.</div><br>${row(btn('🧠 اختبر ذاكرتي','mini()','gold'),btn('رتّب الكلمات','orderWords()'),next)}`),()=>chapter(unit))
}
function mini(){launch([course+'d'+lessonId],1,'بطاقة الذاكرة',()=>lesson(lessonId),false,course+'d'+lessonId)}
function unitTest(markId=''){let x=chapterPool(course,unit);launch(x,Math.min(10,x.length),courses[course].units[unit],()=>chapter(unit),false,markId)}
function chooseExam(){let s=courses[course];view('اختبار • '+s.name,grid([5,10,20].map((n,j)=>tile(['جولة خفيفة','كأس المادة','اختبار مطوّل'][j],Math.min(n,homePool(course).length)+' أسئلة','subjectTest('+n+')')).join(''))+'<br>'+paper('اختَر إجابة لكل سؤال. تظهر الدرجة والتصحيح في نهاية الجولة. لا يوجد مؤقّت، ويمكنك إكمال الاختبار لاحقاً من الأكاديمية.'),()=>chapters(course))}
function subjectTest(n){launch(homePool(course),n,courses[course].name,()=>chapters(course),true)}
function allTest(){let ks=catalog(),ids=mix(ks.flatMap(k=>mix(homePool(k)).slice(0,2)));launch(ids,ids.length,'كأس '+grade[i],library,true)}
function retryAll(){let ids=Object.keys(p.errors).filter(x=>cards[x]);if(!ids.length){$('#notices').textContent='رائع! ما عندك أخطاء تنتظر المراجعة.';return}launch(ids,15,'مراجعة أخطائي',library,false)}
function retrySubject(){let ids=Object.keys(p.errors).filter(x=>cards[x]?.k===course);if(!ids.length){$('#notices').textContent='كل أخطاء هذه المادة محلولة.';return}launch(ids,15,'مراجعة '+courses[course].name,()=>chapters(course),false)}
function launch(ids,n,name,exit,exam=false,markId=''){
 let chosen=mix(clean(ids)).slice(0,n);if(!chosen.length)throw Error('Empty challenge '+name)
 let r={ids:chosen,opts:chosen.map(id=>mix([cards[id].answer,...alternatives(id)])),pos:0,answers:[],exam,name,markId}
 if(exam&&p.play){round=r;from=exit;view('اختبار محفوظ',paper('<h2>'+p.play.name+'</h2>إذا بدأت اختباراً جديداً ستحل الجولة الجديدة محل المحاولة غير المكتملة.<br><br>'+row(btn('أكمل السابق','resume()','gold'),btn('ابدأ الجديد','run(round,from)','navy'))),exit);return}
 run(r,exit)}
function run(r,exit){round=r;from=exit;if(r.exam){p.play=r;save()}askRound()}
function resume(){run(p.play,library)}
function askRound(){
 let {ids,opts,pos,exam,name}=round,a=cards[ids[pos]]
 view(name+'　'+(pos+1)+' / '+ids.length,bar(pos+1,ids.length)+paper(`<span class="tag">${courses[a.k].name} • ${a.plain?'أكمل كما ورد في البطاقة':'اختَر الجواب الصحيح'}</span><h3 dir="auto" style="text-align:center;margin-top:.6em">${esc(a.phrase)}</h3>${a.gloss?'<p class="sm center">'+esc(a.gloss)+'</p>':''}<div class="row">${opts[pos].map((v,j)=>btn('<bdi>'+esc(v)+'</bdi>','respond('+j+')')).join('')}</div><div id="feed"></div>`)+ (exam?'<br>'+btn('حفظ وخروج','library()','navy'):'') ,from)}
function respond(j){let r=round,n=r.pos;if(r.answers.length!==n)return
 let a=cards[r.ids[n]],v=r.opts[n][j],good=v===a.answer;r.answers.push(v)
 if(r.exam){advance();return}
 document.querySelectorAll('section button').forEach((b,k)=>{b.disabled=true;if(r.opts[n][k]===a.answer)b.className='gold'})
 $('#feed').innerHTML='<br><strong>'+(good?'ممتاز!':'خلّينا نتذكرها سوا')+'</strong>'+explain(a)+btn(n===r.ids.length-1?'شوف النتيجة':'التالي','advance()','gold wide')
 if(good)beep(true);$('#feed').scrollIntoView({block:'nearest'})}
function advance(){let r=round;if(r.answers.length!==r.pos+1)return;r.pos++;if(r.pos===r.ids.length){endRound();return}if(r.exam)save();askRound()}
function endRound(){let r=round;if(r.finished)return;r.finished=true
 let wrong=[],coins=0
 r.ids.forEach((id,n)=>{if(r.answers[n]!==cards[id].answer){wrong.push(id);p.errors[id]=1}else{delete p.errors[id];coins+=p.tested[id]?1:5;p.tested[id]=1;if(cards[id].plain)p.studied[id]=1}})
 let total=r.ids.length,right=total-wrong.length,score=Math.round(right*100/total)
 if(r.markId&&score>=70)p.studied[r.markId]=1
 if(r.exam)delete p.play
 if(total>1||r.exam){p.scores.unshift({name:r.name,total,right,at:Date.now(),ids:r.ids,answers:r.answers});p.scores=p.scores.slice(0,35)}
 reward(coins)
 let next=r.markId&&right===total&&courses[course]?.entries[lessonId+1]?.[0]===courses[course]?.units[unit]?btn('الدرس التالي','lesson('+(lessonId+1)+')','gold'):''
 view(r.name,paper(`<h2>${score===100?'🏆 ممتاز':score>=70?'⭐ أحسنت':'نعيد الصعب سوا'}　${right} من ${total}　•　${score}%</h2>${bar(right,total)}<p>+${coins} 🪙　 •　${wrong.length} للمراجعة</p>${row(wrong.length?btn('صحّح أخطائي','redo()','gold'):next,btn('كشف الأجوبة','reviewRound()'),btn('رجوع','from()','navy'))}`,'center'),from);if(score>=70)sparks()}
function redo(){let prev=round;launch(prev.ids.filter((id,n)=>cards[id].answer!==prev.answers[n]),prev.ids.length,'جولة التعويض',from,false,prev.ids.length===1?prev.markId:'')}
function details(r,exit){if(r.book){nbHistory();return}view('التصحيح • '+r.name,`<div class="stack">${r.ids.map((id,n)=>{let a=cards[id],ok=a.answer===r.answers[n];return paper('<strong>'+(ok?'✓':'✕')+' '+(n+1)+' • '+esc(label(id))+'</strong>'+(ok?'':'<p>جوابك　<bdi>'+esc(r.answers[n])+'</bdi></p>')+explain(a))}).join('')}</div>`,exit)}
function reviewRound(){details(round,from)}
function records(){view('نتائج '+names[i],p.scores.length?grid(p.scores.map((r,j)=>tile(esc(r.name)+' • '+r.right+' من '+r.total,new Date(r.at).toLocaleDateString('ar-IQ')+' • شوف التصحيح','details(p.scores['+j+'],records)')).join(''),'two'):paper('تظهر هنا نتائج الجولات والاختبارات بعد إنهائها.'),library)}
function orderWords(){
 let a=cards[course+'d'+lessonId],words=a.plain.trim().split(/\s+/),startIdx=words.findIndex(x=>x.includes(a.answer.split(' ')[0]))
 let n=Math.min(words.length,7),left=Math.max(0,Math.min(words.length-n,startIdx-3));selected={words:words.slice(left,left+n),order:[],left:words.slice(0,left).join(' '),right:words.slice(left+n).join(' '),eng:!!a.gloss};selected.tiles=mix(selected.words);wordBoard()}
function wordBoard(){
 let {tiles,order,words,left,right,eng}=selected,dir=eng?'ltr':'rtl';view('أعد ترتيب المقطع كما قرأته',paper(`<div dir="${dir}" class="bubble">${esc(left)} <mark>${esc(order.map(j=>tiles[j]).join(' '))||'…'}</mark> ${esc(right)}</div><div class="row" dir="${dir}">${tiles.map((v,j)=>order.includes(j)?'':btn(esc(v),'selected.order.push('+j+');wordBoard()','soft')).join('')}</div><br>${row(btn('تراجع','selected.order.pop();wordBoard()','navy'),btn('تحقق','checkWords()','gold'))}<div id="feed"></div>`),()=>lesson(lessonId))}
function checkWords(){let t=selected,n=t.order.findIndex((v,j)=>t.tiles[v]!==t.words[j]);if(n>=0||t.order.length!==t.words.length){$('#feed').textContent=n>=0?'جرّب تغيير الكلمة رقم '+(n+1):'كمّل ترتيب الكلمات';return}
 p.studied[course+'d'+lessonId]=1;win('ترتيب صحيح',explain(cards[course+'d'+lessonId]),'ارجع للدرس','lesson(lessonId)',6,()=>chapter(unit))}
function pairMenu(){view('اختَر مادة للتوصيل',grid(catalog().map(k=>tile(courses[k].name,'أربعة أزواج',"pairs('"+k+"',true)")).join('')),library)}
function pairs(k,all=false){
 let ids=[],ans=new Set();for(let id of mix(courses[k].all)){let a=cards[id];if(!ans.has(a.answer)&&a.phrase.length<160){ids.push(id);ans.add(a.answer)}if(ids.length===4)break}
 maze={k,all,ids,choices:mix(ids),active:0,done:[],bad:0};pairBoard()}
function pairBoard(){let m=maze,a=cards[m.ids[m.active]]
 view('🧩 صِل الفراغ بالكلمة • '+(m.active+1)+' / '+m.ids.length,paper(`<p dir="auto">${esc(a.phrase)}</p>${a.gloss?'<p>'+esc(a.gloss)+'</p>':''}${grid(m.choices.map((id,n)=>m.done.includes(id)?'<span class="bubble center">✓</span>':btn(esc(cards[id].answer),'joinPair('+n+',this)')).join(''),'two')}<p id="feed"></p>`),m.all?pairMenu:()=>chapters(m.k))}
function joinPair(n,b){let m=maze,id=m.choices[n];if(id!==m.ids[m.active]){b.disabled=true;m.bad++;$('#feed').textContent='هذا الجواب يناسب بطاقة ثانية. جرّب غيره.';return}m.done.push(id);m.active++;if(m.active<m.ids.length){beep(true);pairBoard()}else win('وصلت كل البطاقات!','عدد المحاولات الإضافية '+m.bad,'مجموعة جديدة',"pairs('"+m.k+"',"+m.all+")",Math.max(4,16-m.bad),m.all?pairMenu:()=>chapters(m.k))}

let tour
function trophies(){
 let medals=p.medals||{},sum=Object.values(medals).reduce((s,v)=>s+v,0)
 view('كأس المحافظات • '+sum+' من 57 ⭐',paper('<h3>اجمع 3 نجوم بكل محطة</h3>كل جواب صحيح يحرّك الباص. خذ نجمتين حتى تنفتح المحطة الجاية. تگدر ترجع وتحسّن نتيجتك بأي وقت.')+'<br>'+grid(places.map((v,n)=>{let can=n===0||medals[n-1]>=2;return can?tile(v,'⭐'.repeat(medals[n]||0)||'ابدأ التحدي ◀','beginTrip('+n+')'):btn('🔒 '+v,'','navy').replace('<button','<button disabled')}).join(''),'two'),travel,'map dim')}
function beginTrip(n){
 let ks=catalog(),qids=Array.from({length:3},(_,j)=>{let k=ks[(3*n+j)%ks.length],pool=homePool(k),unseen=pool.filter(id=>!p.tested[id]);return pick(unseen.length?unseen:pool)})
 tour={n,points:0,step:0,qids};stopCard()
}
function routeArt(){return `<div class="route"><div class="bus" style="right:calc(${tour.points*28}% + 1%)">🚐</div><div class="flag">🏁</div></div>`}
function stopCard(){let {step,n,points,qids}=tour,a=cards[qids[step]]
 tour.opts=mix([a.answer,...alternatives(a.id)]);tour.wait=false
 view(places[n]+'　•　'+(step+1)+' من 3　'+('⭐'.repeat(points)),routeArt()+paper(`<small>${courses[a.k].name}　${a.gloss?esc(a.gloss):''}</small><h3 dir="auto">${esc(a.phrase)}</h3>${row(...tour.opts.map((s,j)=>btn('<bdi>'+esc(s)+'</bdi>','tripAnswer('+j+')','gold')))}<div id="feed"></div>`),trophies,'map dim')}
function tripAnswer(j){
 if(tour.wait)return;tour.wait=true
 let id=tour.qids[tour.step],a=cards[id],good=tour.opts[j]===a.answer
 if(good){tour.points++;delete p.errors[id];p.tested[id]=1;$('.bus').style.right='calc('+tour.points*28+'% + 1%)';beep(true)}else p.errors[id]=1
 save();document.querySelectorAll('section button').forEach(b=>b.disabled=true)
 $('#feed').innerHTML='<p>'+(good?'⭐ تحرّك الباص!':'نراجعها ونواصل')+'</p>'+explain(a)+btn(tour.step<2?'المحطة التالية':'النتيجة','nextStop()','wide')
 $('#feed').scrollIntoView({block:'nearest'})
}
function nextStop(){
 if(++tour.step<3)return stopCard()
 let {points,n}=tour;p.medals??={};let old=p.medals[n]||0;p.medals[n]=Math.max(old,points)
 let opened=old<2&&points>=2,bonus=10*Math.max(0,points-old)+(opened?15:0)
 let title=points>=2?'فزت بكأس '+places[n].split(' • ')[0]:'جرّب مرة ثانية'
 win(title,points+' من 3 ⭐　'+(opened?(n<18?'فتحت '+places[n+1]:'كملت رحلة العراق!'):points<2?'تحتاج نجمتين للعبور':'أحسنت بالمراجعة'),points>=2?'عرض الكؤوس':'إعادة التحدي',points>=2?'trophies()':'beginTrip('+n+')',bonus,trophies)
}
function archives(){let entries=Object.entries(p.notes).filter(([id,v])=>v.text);view('ملاحظاتي السابقة',entries.length?'<div class="stack">'+entries.map(([id,v])=>{let [k,n]=id.split('-');return paper('<strong>'+esc(courses[k]?.entries[n]?.[1]||id)+'</strong><p>'+esc(v.text)+'</p>')}).join('')+'</div>':paper('ما عندك ملاحظات محفوظة في الإصدار الأول.'),library)}
for(let ls of Object.values(extraExam))for(let [id,h] of ls)cards[id].explanation=h
function explainTest(k){let ids=extraExam[k].map(e=>e[0]);launch(ids,Math.min(10,ids.length),'علّل وقارن • '+courses[k].name,()=>chapters(k),false)}
