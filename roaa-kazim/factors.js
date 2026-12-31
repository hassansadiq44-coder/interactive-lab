// Integer-only products and exact quotients. Each row has an independently checkable expression.
function fStep(msg,a,op,b){
 const y=op==='×'?a*b:op==='÷'?a/b:op==='+'?a+b:a-b
 if(![a,b,y].every(Number.isSafeInteger))throw Error('Invalid step '+[a,op,b])
 return {msg,args:[a,op,b],y}
}
function fRoutes(ns,custom){
 let [a,op,b]=ns,div=op==='÷',out=[],seen=new Set(),target=mindSum(ns)
 const S=fStep
 function add(code,name,idea,rows){
 let k=rows.map(r=>r.args.join()).join(';')
 if(!rows.length||seen.has(k)||rows.at(-1).y!==target)return
 seen.add(k);out.push({code:'f'+code,name,idea,rows})
 }
 const factors=n=>{let ar=[];for(let j=2;j*j<=n;j++)if(n%j===0)ar.push(j);return ar}
 const nice=n=>[10,100,1000,10000,100000,1000000].flatMap(t=>[Math.round(n/t)*t,Math.ceil(n/t)*t]).filter((v,i,l)=>v&&v!==n&&v<=Math.max(10,n*2)&&l.indexOf(v)===i).sort((x,y)=>abs(x-n)-abs(y-n))
 function parts(n){let d=10**Math.floor(Math.log10(n));return n<=1?0:n<10?Math.floor(n/2):n%d?n-n%d:n/2}
 if(ns.length>3){
 let v=ns.filter((_,j)=>j%2===0),tail=v.slice(1)
 function serialRows(order){let z=a;return order.map(t=>{let r=S('كمّل على الناتج السابق',z,op,t);z=r.y;return r})}
 add('seq','بالترتيب','ابدأ من اليسار واحتفظ بالناتج لكل خطوة.',serialRows(tail))
 add('rev','اعكس ترتيب العوامل',div?'ثبّت المقسوم وغيّر ترتيب القواسم فقط.':'بدّل ترتيب العوامل الباقية حتى تسهّل الحساب.',serialRows([...tail].reverse()))
 let z=b,rs=[]
 for(let t of tail.slice(1)){rs.push(S('اضرب العاملين',z,'×',t));z*=t}
 add('group','عامل واحد',div?'القسمة المتتالية تكافئ القسمة على حاصل ضرب القواسم.':'اضرب الأعداد من الثاني للأخير ثم اضرب بالأول.',[...rs,S('استخدم حاصل الضرب',a,op,z)])
 let pool=div?tail.slice():v.slice(),combo=[]
 while(pool.length>1){
 let best=-1,x,y
 for(let j=0;j<pool.length;j++)for(let k=j+1;k<pool.length;k++){
 let u=pool[j]*pool[k],score=(u%1000===0?4:u%100===0?3:u%10===0?2:1)-u/1e9
 if(score>best){best=score;x=j;y=k}}
 let r=S('دوّر على زوج يعطي أصفار أو حاصل صغير',pool[x],'×',pool[y]);combo.push(r);pool.splice(y,1);pool.splice(x,1,r.y)
 }
 if(div)combo.push(S('اقسم على حاصل ضرب القواسم',a,'÷',pool[0]))
 add('pairs','اصطاد الأزواج','كوّن نواتج سهلة قبل الخطوة الأخيرة.',combo)
 return out
 }
 if(!div){
 function split(x,y,h,label,code){
 if(h<=0||h===y)return
 let rem=abs(y-h),up=h>y
 add(code,label,up?'ضربنا بأكبر من المطلوب، فنطرح حاصل ضرب الزيادة.':'وزّع الضرب على الجزأين واجمع الناتجين.',[S(up?'شكد زدنا؟':'شكد بقي من العامل؟',up?h:y,'−',up?y:h),S('اضرب بالجزء السهل',x,'×',h),S(up?'احسب أثر الزيادة':'اضرب بالجزء الباقي',x,'×',rem),S(up?'اطرح الزيادة':'اجمع الجزأين',x*h,up?'−':'+',x*rem)])
 }
 if(custom)split(a,b,custom,"اختياري • "+custom,"split")
 for(let [x,y] of [[a,b],[b,a]]){
 let den=({5:2,25:4,50:2,125:8,250:4,500:2})[y]
 if(den){
 let unit=y*den
 if(x%den===0)add('first'+y,'اقسم أولاً على '+den,'بدل ما نضرب في '+y+'، نقسم على '+den+' ونضرب في '+unit+'. هالترتيب يصغّر الأرقام.',[S('تأكّد من الاختصار',unit,'÷',den),S('صغّر العامل الآخر',x,'÷',den),S('أكمل بالأصفار',x/den,'×',unit)])
 add('unit'+y,'اختصار الضرب في '+y,'هذا العامل جزء من '+unit+'، نضرب أولاً ثم نقسم على '+den+'.',[S('حوّل العامل إلى عدد مدوّر',y,'×',den),S('اضرب بالعدد المدوّر',x,'×',unit),S('ألغِ التكبير بالقسمة',x*unit,'÷',den)])
 }
 if(y%2===0&&x>0){
 let u=x,v=y,steps=[]
 while(v%2===0&&v>1&&steps.length<10){
 steps.push(S('ضاعف أحد العاملين',u,'×',2),S('نصّف العامل الآخر',v,'÷',2));u*=2;v/=2
 if(u%10===0||v%10===0)break}
 add('half','ضاعف '+x+' ونصّف '+y,'كل مرة نضاعف طرف وننصّف الثاني يبقى حاصل الضرب نفسه.',[...steps,S('اضرب العاملين الجديدين',u,'×',v)])
 }
 }
 for(let t of [10,100,1000,10000]){
 let u=t-a,v=t-b
 if(u>0&&v>0&&Math.max(u,v)<=Math.max(3,t/5)){
 add('near','قريبين من '+t,'نحسب شكد ينقص كل عدد. نطرح نقص الثاني من الأول، ونضرب بالأساس، ثم نضيف حاصل ضرب النقصين لأننا طرحناه زيادة.',[S('شكد ينقص الأول؟',t,'−',a),S('شكد ينقص الثاني؟',t,'−',b),S('اطرح نقص الثاني من الأول',a,'−',v),S('اضرب بالأساس',a-v,'×',t),S('اضرب النقصين',u,'×',v),S('رجّع الجزء اللي انطرح زيادة',(a-v)*t,'+',u*v)])
 }}
 if(a!==b&&(a+b)%2===0&&abs(a-b)<=30){
 let m=(a+b)/2,d=abs(a-b)/2
 add('square','حول المنتصف','إذا العاملان بنفس البعد عن المنتصف، اطرح مربّع البعد من مربّع المنتصف.',[S('اجمع العاملين',a,'+',b),S('خذ نصف المجموع',a+b,'÷',2),S('احسب البعد',Math.max(a,b),'−',m),S('مربّع المنتصف',m,'×',m),S('مربّع البعد',d,'×',d),S('اطرح المربّعين',m*m,'−',d*d)])
 }
 for(let [x,y] of [[a,b],[b,a]]){
 for(let h of nice(y).slice(0,2))split(x,y,h,'قرّب '+y+' إلى '+h,'round')
 split(x,y,parts(y),'فكّك '+y,'split')
 for(let h of factors(y).slice(0,2))add('factor','حلّل '+y+' إلى '+h+' و '+y/h,'نقدر نضرب بكل عامل على حدة بالترتيب اللي يريحنا.',[S('استخرج العامل الثاني',y,'÷',h),S('ابدأ بالعامل الصغير',x,'×',h),S('كمّل بالعامل الثاني',x*h,'×',y/h)])
 if(y>=2&&y<=6){let rows=[];for(let j=2;j<=y;j++)rows.push(S('المجموعة رقم '+j,x*(j-1),'+',x));add('repeat','جمع متكرر','الضرب هنا يعني '+y+' مجموعات متساوية.',rows)}
 }
 if(a>10&&b>10&&a%10&&b%10){
 let x=a-a%10,y=b-b%10,u=a-x,v=b-y
 add('box','مربّع التوزيع','فكّك العددين إلى عشرات وآحاد. اضرب كل جزء بالجزأين المقابلين.',[S('العشرات بالعشرات',x,'×',y),S('عشرات الأول بآحاد الثاني',x,'×',v),S('آحاد الأول بعشرات الثاني',u,'×',y),S('الآحاد بالآحاد',u,'×',v),S('اجمع نواتج الصف الأول',x*y,'+',x*v),S('اجمع نواتج الصف الثاني',u*y,'+',u*v),S('اجمع الصفّين',x*b,'+',u*b)])
 }
 }else{
 let q=a/b
 if(!custom)for(let h of [10,100,1000,10000]){
 if(h<=b||h%b||h/b>10)continue
 let k=h/b
 add('scale','حوّل المقسوم عليه إلى '+h,'اضرب المقسوم والمقسوم عليه بنفس العدد، فيبقى الجواب ثابت.',[S('كبّر المقسوم عليه',b,'×',k),S('اضرب المقسوم بنفس العامل',a,'×',k),S('اقسم بسهولة',a*k,'÷',h)]);break
 }
 if(!custom)for(let h of factors(b).slice(0,3)){
 for(let f of [h,b/h])add('factorD','اقسم على '+f+' ثم '+b/f,'فكّك المقسوم عليه إلى عاملين. القسمة عليهما بالتتابع تعطي نفس الناتج.',[S('اكتشف العامل الثاني',b,'÷',f),S('ابدأ بالقاسم الأول',a,'÷',f),S('اقسم الناتج على الثاني',a/f,'÷',b/f)])
 }
 if(!custom&&b>2&&(b&(b-1))===0){
 let rows=[],v=a;for(let n=b;n>1;n/=2){rows.push(S('خذ النصف',v,'÷',2));v/=2}
 add('halves','التنصيف المتكرر','كل قسمة على اثنين تختصر عاملاً من المقسوم عليه.',rows)
 }
 if(!custom&&a%10===0&&b%10===0){
 let t=10
 while(a%(t*10)===0&&b%(t*10)===0)t*=10
 add('zeros','احذف الأصفار المشتركة','نحذف نفس عدد الأصفار من الطرفين لأننا نقسمهما على '+t+'.',[S('صغّر المقسوم',a,'÷',t),S('صغّر المقسوم عليه',b,'÷',t),S('اقسم العددين الجديدين',a/t,'÷',b/t)])
 }
 let chunk=parts(q)
 for(let h of [...new Set([custom,chunk,...nice(q).slice(0,2),Math.floor(q/2),1])]){
 if(!h||h===q)continue
 let up=h>q,z=h*b,r=abs(a-z)
 add(up?'over':'chunk',up?'عوّض من '+z:'ابدأ بـ '+z,up?'اختار مضاعف أكبر قريب. احسب كم مجموعة زائدة واطرحها.':'خذ مضاعف سهل من المقسوم، واقسم الباقي ثم اجمع عدد المجموعات.',[S('جرّب '+h+' مجموعة',h,'×',b),S(up?'شكد تجاوزنا المقسوم؟':'شكد بقى للتوزيع؟',up?z:a,'−',up?a:z),S(up?'كم مجموعة زائدة؟':'كم مجموعة بالباقي؟',r,'÷',b),S(up?'اطرح المجموعات الزائدة':'اجمع المجموعات',h,up?'−':'+',r/b)])
 }
 for(let f of [10,5,2,3,4,7,11])if(b%f===0&&b>f){
 add('cancel','اختصر على '+f,'قسمة العددين على نفس العامل تحافظ على النسبة.',[S('اختصر المقسوم',a,'÷',f),S('اختصر المقسوم عليه',b,'÷',f),S('اقسم بعد التبسيط',a/f,'÷',b/f)])
 }
 if(q>1){
 let h=Math.max(1,Math.floor(q/2)),z=h*b
 add('doubleD','ضاعف المجموعات','ابدأ بمضاعف قريب من نصف المقسوم. ضاعفه وشوف إذا تحتاج مجموعة إضافية.',[S('جرّب مجموعات قريبة من النصف',h,'×',b),S('ضاعف الكمية',z,'×',2),S('احسب المتبقي',a,'−',2*z),S('حوّله إلى مجموعات',a-2*z,'÷',b),S('ضاعف عدد المجموعات',h,'×',2),S('أضف المجموعات الباقية',2*h,'+',q%2)])
 }
 if(q>=10){
 let rows=[],rest=a,total=0
 for(let place=10**Math.floor(Math.log10(q));place>=1;place/=10){
 let groups=Math.floor(rest/(place*b))*place
 if(!groups)continue
 rows.push(S('جرّب '+groups+' مجموعة من '+b,groups,'×',b),S('اطرح الكمية الموزّعة',rest,'−',groups*b))
 rest-=groups*b
 if(total||!rest)rows.push(S('اجمع عدد المجموعات',total,'+',groups))
 total+=groups
 }
 add('place','من أكبر منزلة','خذ أكبر عدد ممكن من المجموعات بكل منزلة، وكمّل على الباقي لحد ما يصير صفر.',rows)
 }
 if(q===1)add('equal','نفس العدد','كل الكمية تكفي لمجموعة واحدة.',[S('اطرح مجموعة كاملة',a,'−',b),S('مجموعة واحدة ولا شيء بعدها',1,'+',0)])
 }
 return out
}

const fLevels=['بداية','عشرات','مئات','آلاف','تحدّي'],fModes=['ضرب','قسمة','بالتناوب'],fKinds=['منوّع','5 و 25 و 125','قرب العشرات','عوامل مركّبة','قوى الاثنين','الأصفار']
const fExamples=[[48,'×',25],[97,'×',36],[49,'×',51],[98,'×',97],[125,'×',32],[84,'×',16],[24,'×',15],[840,'÷',35],[960,'÷',12],[1575,'÷',25],[672,'÷',8],[1008,'÷',7],[4320,'÷',45],[25,'×',17,'×',4],[2400,'÷',8,'÷',5]]
function fPrefs(){return mStore().f??={op:0,l:1,n:2,count:10,kind:0}}
function fGen(o,l,n,k){
 let x=rnd([3,12,101,1001,10001][l],[12,99,999,9999,49999][l]),b=rnd([2,3,6,12,25][l],[12,35,99,150,499][l])
 if(k===1)b=pick([5,25,50,125,250])
 if(k===2)b=pick(l<2?[9,11,19,21,29,39]:[49,51,98,99,101,199,201,499])
 if(k===3)b=pick([6,12,15,18,21,24,28,32,35,36,42,45,48,56,63,72,81,96])
 if(k===4)b=2**rnd(2,l+4)
 if(k===5)b=10*pick([2,3,4,5,6,8,9,10,12,15,20,25,50])
 let tail=[b]
 while(tail.length<n-1)tail.push(rnd(2,9))
 let prod=tail.reduce((s,t)=>s*t,1)
 if(x*prod>99999999)x=rnd(2,Math.floor(99999999/prod))
 return [o?x*prod:x,...tail.flatMap(t=>[o?'÷':'×',t])]
}
function fFresh(o,l,n,k){
 let d=mStore(),ns
 for(let j=0;j<100;j++){ns=fGen(o,l,n,k);if(!d.seen.includes(ns.join()))break}
 d.seen=[ns.join(),...d.seen].slice(0,140);return ns
}
function fQuick(o){let d=fPrefs();d.op=o;mFree(fFresh(o,d.l,2,d.kind))}
function fSet(key,v){fPrefs()[key]=v;fSetup()}
function fSetup(){
 let d=fPrefs(),g=(key,list)=>`<div class="mselect">${list.map((v,j)=>{let n=typeof v==='number'?v:j;return btn(v,`fSet('${key}',${n})`,d[key]===n?'gold':'navy')}).join('')}</div>`
 mRoot('ساحة الضرب والقسمة',`<div class="mConfig"><div class="msettings"><h3>نوع التحدّي</h3>${g('op',fModes)}<h3>ركّز على نمط</h3>${g('kind',fKinds)}<small>القسمة هنا تامّة. المستوى يحدّد حجم العامل أو ناتج القسمة تقريباً.</small></div><div class="msettings"><h3>المستوى</h3>${g('l',fLevels)}<h3>عدد الأعداد</h3>${g('n',[2,3,4,5])}<h3>مسائل الجولة</h3>${g('count',[5,10,20,50,100])}${btn('ابدأ الجولة','fStart()','gold wide')}</div></div>`);save()
}
function fStart(force=false){
 if(mStore().session&&!force)return mRoot('جولتك محفوظة',paper('تكمّل الجولة السابقة لو تبدأ جولة جديدة؟<br><br>'+row(btn('أكمّل','mRestore()','gold'),btn('استبدلها','fStart(true)'))),fSetup)
 ms={...fPrefs(),mode:4,at:0,points:0,hits:0,misses:[],streak:0};mNext()
}
function fLab(){
 mRoot('مختبر الضرب والقسمة',`<div class="mFeature"><div><small>اختَر مسألة وجرّب تفكيكها بأكثر من طريقة</small><div dir="ltr">48 × 25</div></div>${btn('ضرب جديد','fQuick(0)','gold')}${btn('قسمة جديدة','fQuick(1)','aqua')}</div>${row(btn('تدريب وسلاسل','fSetup()','gold'),btn('اكتب مسألتك','mOwn()'),btn('دفتر تقدّمي','mRecord()','navy'))}<p class="msub">أمثلة مختارة • اضغط على أي مسألة حتى تشوف الطرق</p><div class="mgrid">${fExamples.map((n,j)=>btn(mPick(n),'mFree(fExamples['+j+'],fLab)','soft')).join('')}</div>`)
}
function fTune(){
 let [a,o,b]=ma.ns,div=o==='÷',v=div?a/b:b
 ma.help=true;mPersist()
 mRoot('التفكيك بإيدك',paper(`<div class="mbar">${mPick(ma.ns)}</div><h3>${div?'كم مجموعة تريد تجرّب بالبداية؟':'شنو العدد الأسهل بدل '+b+'؟'}</h3><p>${div?'اضرب عدد المجموعات بالمقسوم عليه، وبعدين احسب الفرق.':'اختار عدد أكبر أو أصغر. نحسب الفرق ونصحّح الناتج سوا.'}</p><input id="own" inputmode="numeric" dir="ltr" maxlength="7" placeholder="${Math.ceil(v/10)*10===v?v+1:Math.ceil(v/10)*10}"><div id="mError" class="sm">اكتب عدداً من 1 إلى 1000000</div>${row(btn('شوف الخطوات','fApply(false)','navy'),btn('أجرّب بنفسي','fApply(true)','gold'))}`),mRoutes)
}
function fApply(play){
 let raw=$('#own').value.trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776),h=Number(raw),[a,o,b]=ma.ns
 if(!/^\d+$/.test(raw)||h<1||h>1000000||h===(o==='÷'?a/b:b)||h*(o==='÷'?b:a)>999999999)return $('#mError').textContent='جرّب عدداً أصغر أو مختلفاً حتى يصير عدنا فرق نعوّضه.'
 mi=fRoutes(ma.ns,h);if(play)mDo(0);else mRead(0)
}
function fSimilar(){
 let old=ma.ns,d=fPrefs(),o=+(old[1]==='÷'),c=mi[miPath].code,n=(old.length+1)/2,x,j
 for(let t=0;t<60;t++){
 x=fFresh(o,d.l,n,c.startsWith('funit')?1:c==='fhalves'?4:c==='ffactorD'?3:d.kind)
 if(n===2){
 if(c==='fnear')x=[rnd(80,99),'×',rnd(80,99)]
 if(c==='fzeros')x=[rnd(12,90)*old[2],'÷',old[2]]
 if(c.startsWith('ffirst')){let y=Number(c.slice(6));x=[rnd(3,70)*8,'×',y]}
 if(c==='fsquare'){let u=rnd(12,150),r=rnd(1,9);x=[u-r,'×',u+r]}
 if(c==='frepeat')x=[rnd(12,99),'×',rnd(2,6)]
 if(c==='fscale'||c.startsWith('funit'))x=[rnd(12,300)*(o?old[2]:1),old[1],c.startsWith('funit')?Number(c.slice(5)):old[2]]
 }
 j=fRoutes(x).findIndex(r=>r.code===c);if(j>=0&&x.join()!==old.join())break
 }
 mFree(x);if(j>=0)mShow(j)
}
function fAdvice(args){
 let [a,o,b]=args
 if(o==='×'&&b===2)return 'اجمع العدد '+a+' ويا نفسه.'
 if(o==='×'&&[10,100,1000,10000].includes(b))return 'حرّك الأرقام لليسار بعدد أصفار '+b+' واملأ الفراغات بأصفار.'
 if(o==='÷'&&b===2)return 'دوّر على نصّ '+a+'، إذا تجمعه ويا نفسه يرجع العدد الأصلي.'
 if(o==='÷'&&[10,100,1000,10000].includes(b))return 'احذف من نهاية المقسوم نفس عدد أصفار '+b+'.'
 if(o==='×'&&b===1)return 'الضرب بواحد يبقي العدد نفسه.'
 return o==='×'?'فكّك '+b+' إلى جزأين، واضرب كل جزء في '+a+' ثم اجمع.':o==='÷'?'فكّر بالعكس. شنو العدد اللي إذا ضربناه في '+b+' يطلع '+a+'؟':o==='+'?'اجمع من أكبر منزلة ثم كمّل الباقي.':'اطرح على دفعتين، وراجع الفرق بالجمع.'
}
