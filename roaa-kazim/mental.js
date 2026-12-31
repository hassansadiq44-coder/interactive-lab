// All mental calculations are signed integer sums. No user text is evaluated.
const isFactor=ns=>typeof ns[1]==='string'
const mindSum=ns=>isFactor(ns)?ns.slice(2).reduce((v,t,j)=>j%2?v:ns[1]==='×'?v*t:v/t,ns[0]):ns.reduce((a,b)=>a+b,0)
const signN=n=>n<0?'−':'＋',fmtN=n=>String(n).replace('-','−'),fmtDelta=n=>n===0?'0':signN(n)+Math.abs(n)
function equation(ns){if(isFactor(ns))return ns.join(" ");return ns.map((n,i)=>!i?fmtN(n):(n<0||Object.is(n,-0)?' − ':' + ')+Math.abs(n)).join('')}
function step(msg,...args){return {msg,args,y:mindSum(args)}}
const abs=Math.abs
function walk(ns,note='أكمل من الناتج السابق'){
 let rows=[],s=ns[0];for(let x of ns.slice(1)){rows.push(step(note,s,x));s+=x}return rows
}
function nice(x,d){return Math.round(x/d)*d}
function sizes(x){return [10,100,1000,10000,100000,1000000].filter(u=>u<=Math.max(10,abs(x)*2))}
function anchor(x){return sizes(x).reverse().map(d=>nice(x,d)).find(y=>y&&abs(x-y)<=Math.max(4,abs(x)*.12))||nice(x,10)}
function factorParts(x){return [...String(abs(x))].map((d,i,a)=>Math.sign(x)*Number(d)*10**(a.length-i-1)).filter(Boolean)}
function routeSet(ns){
 let total=mindSum(ns),list=[],seen=new Set
 function add(name,idea,rows,symbol,code){
  if(!rows.length||rows.at(-1).y!==total)throw Error(name+' '+ns)
  let key=JSON.stringify(rows.map(r=>r.args));if(seen.has(key))return
  seen.add(key);list.push({name,idea,rows,symbol,code})
 }
 if(ns.length===2){
 let [a,v]=ns,b=abs(v),sub=v<0||Object.is(v,-0),sg=sub?-1:1,ta=anchor(a),tb=anchor(b)
 function adjust(x,y,kind){
 let changeA=x-a,changeB=y-b
 if(!changeA&&!changeB)return
 let right=kind==='right',both=kind==='both',correction=-(changeA+sg*changeB)
 let idea=both?'نغيّر العددين ونحسب أثر كل تغيير على الجواب.':right?sub?(changeB>0?'إذا طرحنا أكثر، نرجّع الزيادة بالجمع.':'إذا طرحنا أقل، نطرح الباقي.'):changeB>0?'كبّرنا الثاني، فنطرح الزيادة آخر شي.':'صغّرنا الثاني، فنضيف الناقص.':changeA>0?'كبّرنا الأول، فالناتج يكبر بنفس المقدار. نرجع نطرح الزيادة.':'صغّرنا الأول، فنعوّض النقص بالجمع.'
 let rows=[]
 if(changeA)rows.push(step('قرّب العدد الأول وخزّن مقدار التغيير',a,changeA))
 if(changeB)rows.push(step('قرّب العدد الثاني واحفظ الفرق',b,changeB))
 rows.push(step('احسب بالعددين هسه',x,sg*y))
 if(both&&changeA&&changeB)rows.push(step((changeA>0?'كبّرنا الأول، فنطرح الزيادة':'صغّرنا الأول، فنرجّع النقص'),x+sg*y,-changeA),step(sub?(changeB>0?'طرحنا أكثر من اللازم، نرجّع الزيادة':'طرحنا أقل من اللازم، نطرح الباقي'):'نلغي أثر تغيير الثاني أيضاً',x+sg*y-changeA,-sg*changeB))
 else if(correction)rows.push(step(correction>0?'عوّض بإضافة الناقص':'احذف الزيادة',x+sg*y,correction))
 add(both?'قرّب إلى '+x+' و '+y:right?'خلّي الثاني '+y:'خلّي الأول '+x,idea,rows,'≈',kind)
 }
 adjust(a,tb,'right')
 adjust(ta,b,'left')
 if(a!==ta&&b!==tb)adjust(ta,tb,'both')
 function transfer(d,first=true){
 if(!d||a+d<0||b-sg*d<0)return
 let x=a+d,y=b-sg*d
 add(sub?'ثبّت الفرق • '+x+' و '+y:'انقل '+abs(d)+' بين العددين',sub?'إذا زِدنا العددين أو نقصناهما بنفس المقدار، المسافة بينهما ثابتة.':'ننقل من عدد إلى الثاني حتى يبقى المجموع نفسه.',[
 step('غيّر الأول بمقدار '+fmtDelta(d),a,d),
 step(sub?'نفس التغيير للثاني':'اعكس التغيير للثاني',b,-sg*d),
 step('هسه الجواب جاهز بدون تعويض',x,sg*y)],'⇄',sub?'shift':'move')
 }
 transfer(ta-a);transfer((b-tb)*sg,false)
 if(sub){
 let lo=Math.min(a,b),hi=Math.max(a,b),bridge=Math.ceil((hi+1)/10)*10,hiTop=ta>=hi?ta:bridge
 let ceiling=hiTop>hi?hiTop:bridge
 add('الباقي إلى '+ceiling,'شوف شكد يبعد كل عدد عن نفس السقف. فرق المسافتين يعطينا الطرح.',[
 step('من الثاني إلى السقف',ceiling,-b),step('من الأول إلى نفس السقف',ceiling,-a),step('اطرح المسافتين بهذا الترتيب',ceiling-b,-(ceiling-a))],'⌂','ceiling')
 let stops=unique([lo,...[10,100,1000,10000,100000].flatMap(d=>[(Math.floor(lo/d)+1)*d,Math.floor((hi-1)/d)*d]).filter(n=>n>lo&&n<hi),hi]).sort((x,y)=>x-y)
 if(stops.length>2){
 let jumps=stops.slice(1).map((end,j)=>step('احسب طول القفزة من '+stops[j]+' إلى '+end,end,-stops[j]))
 let rows=[...jumps,...walk(jumps.map(e=>e.y),'اجمع أطوال القفزات')]
 if(a<b)rows.push(step('لأن الأول أصغر، اعكس الإشارة',0,-(hi-lo)))
 add('عدّ تصاعدي','ابدأ من الأصغر واصعد لمحطات سهلة إلى الأكبر. اجمع القفزات.',rows,'↗','jumps')
 }
 let edge=a%10
 if(b>edge&&edge)add('ارجع لأقرب عشرة','اطرح من الأول ما يوصلك إلى عدد ينتهي بصفر، ثم اطرح الباقي.',[step('أوصل الأول إلى العشرة السابقة',a,-edge),step('شكد بقى من المطروح؟',b,-edge),step('اطرح المقدار المتبقي',a-edge,-(b-edge))],'↙','bridge')
 if(a>=10&&b>=10){let base=Math.floor(Math.min(a,b)/10)*10
 transfer(-base,false)}
 }else{
 let u=10-a%10
 if(u<b&&a%10)add('أكمل العشرة','جزّئ الثاني حتى تكمل العدد الأول إلى العشرة التالية.',[step('ما الناقص؟',a+u,-a),step('الباقي من الثاني',b,-u),step('أضف الباقي',a+u,b-u)],'⤴','bridge')
 let small=Math.min(a,b),big=Math.max(a,b)
 if(small)add(a===b?'مضاعفة':'ضعف الأصغر وزيادة','إذا العددان قريبان من بعض، ضاعف الأصغر وأضف الفرق.',[step('ضاعف العدد الأصغر',small,small),step('احسب الفرق',big,-small),step('أضف الفرق للضعف',small+small,big-small)],'×2','double')
 let mid=Math.floor((a+b)/2)
 if(a!==b&&abs(mid-a)>0)transfer(mid-a)
 }
 let parts=factorParts(v)
 if(parts.length>1){
 add('فكّك الثاني','نشتغل من أكبر منزلة إلى أصغر منزلة. كل خطوة على الناتج السابق.',walk([a,...parts],'طبّق جزءاً واحداً فقط'),'≡','split')
 add('ابدأ بالآحاد','نفس التفكيك بترتيب معكوس. جرّب إذا الآحاد أسهل عليك.',walk([a,...parts.reverse()],'ابدأ بالصغير ثم الأكبر'),'Ⅰ','reverse')
 }
 let base=Math.floor(b/10)*10,small=base-b
 if(base&&base!==tb&&small)adjust(a,base,'right')
 if(a>=10&&a%10&&Math.floor(a/10)*10!==ta)adjust(Math.floor(a/10)*10,b,'left')
 for(let d of sizes(Math.max(a,b)).slice(1).reverse()){
 let x=nice(a,d),y=nice(b,d)
 if(x&&x!==ta)adjust(x,b,'left')
 if(y&&y!==tb)adjust(a,y,'right')
 if(x&&y&&x!==a&&y!==b)adjust(x,y,'both')
 }
 }
 if(ns.length>2){
 add('من اليسار لليمين','خلّي الناتج ببالك، وكل مرة طبّق العدد اللي يليه.',walk(ns),'→','chain')
 let plus=ns.filter(n=>n>=0),minus=ns.filter(n=>n<0).map(abs)
 if(minus.length&&plus.length)add('اجمع الوارد والمصروف','نجمع كل الموجب وحده وكل المطروح وحده ثم نطرح مجموع المصروف.',[...walk(plus,'نجمع الموجب'),...walk(minus,'نجمع مقادير المطروح'),step('الموجب ناقص المصروف',mindSum(plus),-mindSum(minus))],'±','balance')
 function pairs(arr,smart){
 let tmp=arr.slice(),values=[],rs=[]
 while(tmp.length>1){
 let u=0,v=1,best=-1
 if(smart)for(let r=0;r<tmp.length;r++)for(let j=r+1;j<tmp.length;j++){
 let z=abs(tmp[r]+tmp[j]),score=z===0?100000:z%1000===0?8000:z%100===0?2000:z%10===0?300:100/(z+1)
 if(score>best){u=r;v=j;best=score}
 }
 let b=tmp.splice(v,1)[0],a=tmp.splice(u,1)[0];rs.push(step(a+b===0?'عدد ومعكوسه يلغيان بعضهما':smart?'اجمع زوجاً مناسباً مع إشاراته':'كوّن مجموعاً جزئياً',a,b));values.push(a+b)
 }
 values.push(...tmp);return [...rs,...walk(values,'ادمج المجاميع الجزئية')]
 }
 add('صيد الأزواج','فتّش عن عددين يكوّنان عشرة أو مئة أو صفراً. حافظ على إشارة كل عدد.',pairs(ns,true),'◎','pairs')
 add('قسّمها أزواج','اشتغل كل عددين معاً أولاً، واجمع النتائج بعدين.',pairs(ns,false),'Ⅱ','pairs2')
 let ordered=ns.slice().sort((a,b)=>b-a)
 add('من الأكبر للأصغر','نقل العدد مع إشارته يحافظ على النتيجة. نبدأ بالموجب الكبير.',walk(ordered),'↓','sort')
 }
 let place=[],cols=[],biggest=Math.max(...ns.map(abs))
 for(let d=10**Math.floor(Math.log10(biggest||1));d>=1;d/=10){
 let cells=ns.map(x=>Math.sign(x)*(Math.floor(abs(x)/d)%10)*d).filter(Boolean)
 if(!cells.length)continue
 if(cells.length>1)place.push(...walk(cells,'نجمع قيم منزلة '+d+' بإشاراتها'))
 cols.push(mindSum(cells))
 }
 if(cols.length>1)add('كل منزلة وحدها','نجمع أو نطرح الآلاف والمئات والعشرات والآحاد كل مجموعة وحدها. يمكن يطلع جزء سالب.',[...place,...walk(cols,'نجمع حصيلة المنازل')],'▥','places')
 if(ns.length>2)for(let d of [10,100,1000,10000].filter(x=>x<=biggest)){
 let near=ns.map(x=>Math.sign(x)*nice(abs(x),d)),rem=ns.map((x,j)=>x-near[j])
 if(!rem.some(Boolean)||near.filter(Boolean).length<2)continue
 let rows=[...walk(near,'قرّب كل مقدار لأقرب '+d+' ثم احسب بالتسلسل'),...ns.flatMap((x,j)=>rem[j]?[step('سجّل الفرق بين الأصلي والمقرّب',x,-near[j])]:[]),...walk([mindSum(near),...rem.filter(Boolean)],'صحّح المجموع بفرق واحد كل مرة')]
 add('قرّب المجموعة إلى '+d,'اجمع التقريبات أولاً، ثم صحّح كل عدد بالفرق بين قيمته الأصلية وتقريبه.',rows,'≈','roundGroup')
 }
 if(list.length<3){
 let a=ns[0],others=mindSum(ns.slice(1))
 for(let z of [1,5,10,100]){
 if(list.length>=3)break
 add('جرّب زيادة '+z,'نضيف مقداراً للأول، ثم نلغيه في النهاية.',[step('أضف مؤقتاً',a,z),...walk([a+z,...ns.slice(1)]),step('ألغِ الإضافة',total+z,-z)],'±','helper')
 }}
 return list
}

const mentalFamilies=[
 ['جمع','+','كوّن أزواجاً سهلة'],
 ['طرح','−','اكتشف المسافة بين عددين'],
 ['جمع وطرح','±','رتّب الأعداد مع إشاراتها'],
 ['قرب العشرة','10','أعداد حول العشرات'],
 ['قرب المئة','100','قرّب ثم صحّح الفرق'],
 ['فرق صغير','↗','عدّ من الأصغر للأكبر'],
 ['أزواج مكمّلة','◎','فتّش عن 100 أو 1000'],
 ['شبه الضعف','×2','ضاعف ثم عدّل'],
 ['حساب السوق','🪙','مبالغ بالدينار العراقي'],
 ['تحدّي الأصفار','0','عشرات ومئات وآلاف']
]
function mGen(kind,l,n,allowNeg=false){
 let top=10**(l+2),min=top/10,max=top-1,rand=()=>rnd(min,max),a=rand(),b=rand(),xs=[]
 if(kind===0)xs=Array.from({length:n},rand)
 if(kind===1){
 let limit=Math.max(2,Math.floor(max/(n-1))),rest=Array.from({length:n-1},()=>rnd(n===2?min:1,limit))
 if(n===2){if(a===b)b=b===max?min:b+1;xs=[Math.max(a,b),-Math.min(a,b)]}
 else xs=[rnd(Math.max(min,mindSum(rest)),max),...rest.map(x=>-x)]
 }
 if(kind===2)xs=Array.from({length:n},(_,j)=>rand()*(j&&rnd(0,1)?-1:1))
 if(kind===3||kind===4){
 let unit=kind===3?10:100
 xs=Array.from({length:n},(_,j)=>(unit*rnd(Math.max(1,Math.ceil(min/unit)),Math.max(1,Math.floor(top/unit)))+pick([-1,1])*rnd(1,unit===10?3:9))*(j&&rnd(0,1)?-1:1))
 }
 if(kind===5){
 let start=rnd(min,max-5)
 xs=[start+rnd(2,Math.max(5,Math.floor(min/2))),-start]
 for(let j=2;j<n;j++)xs.push((j%2? -1:1)*rnd(2,Math.max(10,min)))
 }
 if(kind===6){
 let d=top;for(let j=0;j<Math.floor(n/2);j++){let y=rnd(min,top-min);xs.push(y,d-y)}
 if(n%2)xs.push(rand());xs=mix(xs)
 }
 if(kind===7){while(xs.length<n){let y=rand();xs.push(y);if(xs.length<n)xs.push(y+pick([-1,1])*rnd(1,6))}}
 if(kind===8){let unit=[250,500,1000,5000,10000][l];xs=Array.from({length:n},(_,j)=>unit*rnd(3,78)*(j&&rnd(0,1)?-1:1))}
 if(kind===9)xs=Array.from({length:n},(_,j)=>rnd(1,9)*10**rnd(1,l+1)*(j&&rnd(0,1)?-1:1))
 if(kind===2&&n>2){xs[1]=-abs(xs[1]);xs[2]=abs(xs[2])}
 if(!allowNeg){
 if(n===2&&xs[1]<0&&mindSum(xs)<0)xs=[-xs[1],-xs[0]]
 if(n>2){let sum=0;for(let j=0;j<n;j++){
 if(sum+xs[j]<0){let z=xs.findIndex((y,r)=>r>j&&y>0)
 if(z!==-1)[xs[j],xs[z]]=[xs[z],xs[j]]
 else if(sum>1)xs[j]=-rnd(1,sum-1)
 else xs[j]=abs(xs[j])}sum+=xs[j]}}
 }else if(kind===1&&rnd(0,1))xs=[abs(xs[1]),-xs[0],...xs.slice(2)]
 if(kind===2&&n>2&&!xs.some(x=>x<0)){xs[n-1]=-Math.min(xs[n-1],Math.max(1,mindSum(xs.slice(0,-1))-1))}
 return xs
}
const mLens=['عشرات','مئات','آلاف','عشرات آلاف','مئات آلاف'],mSteps=['التعرّف','تمرين','تحدّي','بطولة']
const mKnown=[[98,-79],[87,69],[103,-98],[497,386],[1000,-587],[598,-299],[47,53,86,14],[125,-39,75,-61],[97,98,99,101,102,103],[1000,-250,-175,-125,-50],[7200,-1999,800,-2001],[198,299,-98,401,-200,400]]
function mStore(){return p.mental4??={kind:1,l:0,n:2,rounds:10,neg:false,seen:[],bookmarks:[],messes:[],plays:0,clear:0,visits:{},streak:0,best:0,history:[],flash:1200}}
let ms,ma,mi,miInput='',miPath,miPos=0,miBack,miReveal,miAnchor,miTrial,miLocked,miToken,miText,miCustom=''
function mUnique(k,l,n,neg){
 let d=mStore(),ns
 for(let j=0;j<80;j++){ns=mGen(k,l,n,neg);if(!d.seen.includes(ns.join()))break}
 d.seen=[ns.join(),...d.seen].slice(0,140);return ns
}
function mPick(ns){return `<bdi class="sumexpr" dir="ltr">${equation(ns)}</bdi>`}
function mNum(n){return `<bdi dir="ltr">${fmtN(n)}</bdi>`}
function mButton(id,n,t,c=''){return btn(t,id+'('+n+')',c)}
function mRoot(title,body,back=mathMenu,plain=false){
 let d=mStore()
 render(`<header>${btn('رجوع ↗','backGame()')}<b>${title}</b>${btn('⚡ البوابة','mathMenu()','navy')}<span class="badge">${p.coins} 🪙</span></header>${plain?body:'<section class="msection">'+body+'</section>'}`,'mind '+(i?'car':'cafe')+' dim',back)
}
function mathMenu(){
 let d=mStore(),s=d.session
 let tiles=[['ضرب متغيّر','تفكيك ومضاعفة','fQuick(0)','×'],['قسمة متغيّرة','تبسيط ومجموعات','fQuick(1)','÷'],['تدريب الضرب والقسمة','جولات وسلاسل وأمثلة','fLab()','★'],['مختبر الطرق','قارن • غيّر الأرقام • جرّب','mQuick(2)','⌁'],['سلاسل الأعداد','من 3 إلى 10 أعداد','mSetup(1)','∑'],['تحدّي الذاكرة','رقم ورا رقم','mSetup(2)','◉'],['العدد المختفي','اكتشف الجزء الناقص','mSetup(3)','؟'],['اكتب مسألتك','أي جمع أو طرح','mOwn()','✎'],['دفتر تقدّمي',d.clear+' حل مستقل　•　'+d.messes.length+' مراجعة','mRecord()','★']]
 mRoot('الحساب الذهني • '+names[i],`<div class="mFeature"><div><small>جرّب أكثر من طريقة للمسألة نفسها</small><div dir="ltr">98 − 79</div></div>${btn('استكشف الطرق','mExample(0)','gold')}${btn('جمع متغيّر','mQuick(0)','aqua')+btn('طرح متغيّر','mQuick(1)','aqua')}</div>${s?btn('▶ كمّل جولتك • '+(s.at+1)+' من '+s.count,'mRestore()','wide resume'):''}<div class="mgrid">${tiles.map(([name,info,act,sym],j)=>btn(`<span>${sym}</span><div>${name}<small>${info}</small></div>`,act,'mcard mc'+j)).join('')}</div><div class="row">${btn('🎯 اضبط تدريبك','mSetup(0)','gold')}${btn('📒 مسائل مختارة','mExamples()','navy')}${btn('🎮 ألعاب الأرقام','mArcade()','navy')}</div><div class="mFoot">${btn('الورشة السابقة','basicMath()','navy sm')}${btn('مسائل من السوق والرحلات','mLife()','navy sm')}</div>`,hub)
}
function mExamples(){mRoot('مسائل مختارة • قارن وجرّب',grid(mKnown.map((xs,j)=>tile(mPick(xs),routeSet(xs).length+' طرق','mExample('+j+')')).join(''),'two'))}
function mExample(j){mFree(mKnown[j].slice(),mExamples)}
function mSetup(mode){
 let d=mStore()
 if((mode===1||mode===2)&&d.n<3){d.n=5;if(d.kind===1)d.kind=2}
 if(mode===0)d.n=2
 let group=(key,ls,selected)=>`<div class="mselect">${ls.map(([v,t])=>btn(t,`mSetting('${key}',${v},${mode})`,v===selected?'gold':'navy')).join('')}</div>`
 mRoot(['تدريب عددين','سلاسل الجمع والطرح','تحدّي الذاكرة','اكتشف العدد المختفي'][mode],`<div class="mConfig"><div class="msettings"><h3>نوع الأرقام</h3>${group('kind',mentalFamilies.map(([s],j)=>[j,s]),d.kind)}<p class="sm">${mentalFamilies[d.kind][2]}</p><h3>المستوى</h3>${group('l',mLens.map((s,j)=>[j,s]),d.l)}<small>المستوى يحدّد النطاق التقريبي. تحديات الأزواج والدينار لها قيم خاصة.</small></div><div class="msettings">${mode?'<h3>كم عدد بالمسألة؟</h3>'+group('n',Array.from({length:mode===3?9:8},(_,j)=>[j+(mode===3?2:3),j+(mode===3?2:3)]),d.n):''}<h3>طول الجولة</h3>${group('rounds',[5,10,20,50,100].map(n=>[n,n]),d.rounds)}${mode===2?'<h3>عرض كل عدد</h3>'+group('flash',[[0,'بإيدي'],[2000,'٢ ث'],[1200,'١٫٢ ث'],[700,'٠٫٧ ث']],d.flash):''}${btn(d.neg?'✓ أسمح بالناتج السالب':'الناتج صفر أو موجب','mSetting(\'neg\','+!d.neg+','+mode+')','wide navy sm')}<div style="height:.7em"></div>${btn('انطلق ◀','mStart('+mode+')','wide gold')}</div></div>`)
 save()
}
function mSetting(key,v,mode){mStore()[key]=v;mSetup(mode)}
function mStart(mode,force=false){
 let d=mStore()
 if(d.session&&!force){mRoot('جولتك محفوظة',paper('تريد تكمل جولتك المحفوظة لو تستبدلها بجولة جديدة؟<br><br>'+row(btn('أكمل','mRestore()','gold'),btn('جولة جديدة','mStart('+mode+',true)'))));return}
 ms={mode,l:d.l,n:mode===0?2:Math.max(mode===3?2:3,d.n),kind:d.kind,count:d.rounds,at:0,neg:d.neg,flash:d.flash,points:0,hits:0,misses:[],streak:0}
 mNext()
}
function mNext(){
 if(ms.at>=ms.count){mSummary();return}
 let ns=ms.mode===4?fFresh(ms.op===2?ms.at%2:ms.op,ms.l,ms.n,ms.kind):mUnique(ms.kind,ms.l,ms.n,ms.neg);ma={ns,hidden:rnd(0,ns.length-1),errors:0,help:false,solved:false,coins:0};ms.item=ma;miBack=mathMenu;mReady()
}
function mFree(ns,back=mathMenu){ms=null;miBack=back;ma={ns,errors:0,help:false,solved:false,coins:0};mReady(true)}
function mReady(routes=false){mi=isFactor(ma.ns)?fRoutes(ma.ns):routeSet(ma.ns);miInput='';mPersist();if(routes)mRoutes();else if(ms?.mode===2&&!ma.solved)mFlash(-1);else mQuestion()}
function mRestore(){ms=mStore().session;ma=ms.item;miBack=mathMenu;mReady()}
function mPersist(){if(ms)mStore().session=ms;save()}
function mAdvance(){if(ms){if(!ma.solved){mNext();return}ms.at++;mNext()}else if(isFactor(ma.ns)){let d=fPrefs();mFree(fFresh(+(ma.ns[1]==='÷'),d.l,(ma.ns.length+1)/2,d.kind),miBack)}else{let a=ma.ns,k=a.slice(1).every(n=>n<0)?1:a.every(n=>n>=0)?0:2,l=Math.max(0,Math.min(4,String(Math.max(...a.map(abs))).length-2));mFree(mUnique(k,l,a.length,mStore().neg),miBack)}}
function mOwn(prefill=''){
 miCustom=prefill
 mRoot('مسألتي • اكتبها مثل الدفتر',paper(`<input id="own" dir="ltr" value="${esc(prefill)}" placeholder="98 - 79 + 55 - 23" inputmode="none"><div id="mError" class="sm">جمع وطرح حتى 10 أعداد، أو ضرب أو قسمة تامّة حتى 5 أعداد.</div><div class="mOwn" dir="ltr">${[1,2,3,4,5,'+',6,7,8,9,0,'−'].map(x=>btn(x,`mType('${x}')`,'soft')).join('')}</div>${row(btn('×',"mType('×')",'aqua'),btn('÷',"mType('÷')",'aqua'),btn('مسح','mType(\'clear\')','navy'),btn('⌫','mType(\'del\')','navy'),btn('كل الطرق','mParse()','gold'))}`))
 $('#own').oninput=e=>miCustom=e.target.value
 $('#own').onkeydown=e=>{if(e.key==='Enter')mParse()}
}
function mType(x){miCustom=x==='clear'?'':x==='del'?miCustom.slice(0,-1):(miCustom+x).slice(0,75);$('#own').value=miCustom;$('#own').scrollLeft=$('#own').scrollWidth}
function mParse(){
 let s=$('#own').value.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[−–]/g,'-').replace(/\s+/g,'')
 s=s.replace(/[xX*]/g,'×').replaceAll('/','÷')
 if(/[×÷]/.test(s)){
 let op=s.includes('×')?'×':'÷',v=s.split(op)
 if(v.length>5||v.some(t=>!/^\d{1,6}$/.test(t)||+t<1))return $('#mError').textContent='اختَر ضرب فقط أو قسمة فقط، من عددين إلى خمسة، وكل عدد بين 1 و999999.'
 let ns=[+v[0],...v.slice(1).flatMap(t=>[op,+t])]
 if(!Number.isSafeInteger(mindSum(ns))||mindSum(ns)>99999999)return $('#mError').textContent='نحتاج قسمة بدون باقٍ، أو حاصل ضرب لا يتجاوز 99999999.'
 return mFree(ns,()=>mOwn(s))
 }
 if(!/^\d{1,6}([+-]\d{1,6}){1,9}$/.test(s)){$('#mError').textContent='ابدأ بعدد موجب أو صفر. ضع + أو − بين الأعداد، وبدون فواصل.';return}
 let ns=s.match(/[+-]?\d+/g).map(Number);mFree(ns,()=>mOwn(s))
}
function mSaveStar(){
 let d=mStore(),s=ma.ns.join(),k=d.bookmarks.findIndex(x=>x.join()===s)
 if(k>=0)d.bookmarks.splice(k,1);else d.bookmarks.unshift(ma.ns.slice())
 d.bookmarks=d.bookmarks.slice(0,100);save();mRoutes()
}
function mRecord(){
 let d=mStore()
 mRoot('إنجازات '+names[i],grid([['الحلّ المستقل',d.clear+' / '+d.plays],['أفضل سلسلة',d.best+' متتالية'],['طرق أتقنت خطواتها',Object.keys(d.visits).length]].map(([t,x])=>paper('<small>'+t+'</small><h2>'+x+'</h2>','center')).join(''))+'<br>'+row(btn('أخطائي • '+d.messes.length,"mShelf('messes')",'gold'),btn('المفضلة • '+d.bookmarks.length,"mShelf('bookmarks')"))+'<br><h3>آخر الجولات</h3>'+ (d.history.length?grid(d.history.map(h=>paper(`<strong>${h.name}</strong>　${h.hits} من ${h.count}<br><small>${new Date(h.date).toLocaleDateString('ar-IQ')}　•　${h.points} 🪙</small>`)).join(''),'two'):paper('كمّل أول جولة حتى تظهر النتيجة هنا.'))+'<br><p>الحلّ المستقل هو جواب صحيح بالمحاولة الأولى دون فتح شرح أو إعادة عرض. العدّ هنا خاص بالبوابة الجديدة.</p>')
}
function mShelf(key){let xs=mStore()[key];mRoot(key==='messes'?'تدريب من أخطائي':'مسائلي المفضلة',xs.length?grid(xs.map((a,j)=>tile(mPick(a),'حاول من جديد',`mRetry('${key}',${j})`)).join(''),'two'):paper('ماكو مسائل هنا حالياً.'),mRecord)}
function mRetry(key,j){mFree(mStore()[key][j].slice(),()=>mShelf(key));mQuestion()}

function mTrack(){return ms?'جولة '+(ms.at+1)+' من '+ms.count+'　•　'+ms.hits+' مستقلة':'المختبر الحر'}
function mQuestion(){
 if(ma.solved){mResult();return}
 let hide=ms?.mode===3,flash=ms?.mode===2,x=ma.ns
 let text=hide?x.map((v,j)=>(j?(v<0?' − ':' + '):'')+(j===ma.hidden?'□':abs(v))).join('')+' = '+fmtN(mindSum(x)):equation(x)
 let prompt=hide?'شكد العدد مكان المربع؟':flash?'شكد بقى بذاكرتك؟':'احسبها بطريقتك'
 miInput='';miPath=null
 mBoard(prompt,flash?'تذكّر الأعداد وإشاراتها':text,'',flash?btn('اعرضها مرة ثانية','ma.help=true;mPersist();mFlash(0)','soft'):btn('طرق الحل • '+mi.length,'ma.help=true;mPersist();mRoutes()','soft'),mathMenu)
}
function mBoard(prompt,expr,description,action,back){
 let eq=`<div class="mExpr" dir="auto" style="font-size:${expr.length>38?1.18:expr.length>22?1.45:2.02}em">${expr}</div>`
 let s=`<div class="mwork"><div class="mSheet"><div class="mPrompt">${prompt}</div>${eq}<div class="mAnswer" dir="ltr">؟</div><div class="mExplain" id="mist">${description||'بدون مؤقّت • ثبّت الجواب بالزر الأخضر'}</div><div class="row">${action}</div></div><div class="mPad" dir="ltr">${[1,2,3,4,5,6,7,8,9,'±',0,'⌫'].map(v=>btn(v,`mKey('${v}')`,'soft')).join('')}${btn('ثبّت الجواب ✓','mKey(\'ok\')','mSubmit')}</div></div>`
 mRoot(miPath===null?mTrack():mi[miPath].name+'　•　'+(miPos+1)+' من '+mi[miPath].rows.length,s,back,true)
}
function mKey(k){
 if(!$('.mAnswer'))return
 if(k!=='ok'){miInput=k==='⌫'?miInput.slice(0,-1):k==='±'?miInput.startsWith('-')?miInput.slice(1):'-'+miInput:(miInput+k).slice(0,10);$('.mAnswer').textContent=miInput.replace('-','−')||'؟';return}
 if(!/^-?\d+$/.test(miInput)){mWarn('اكتب جوابك أولاً');return}
 let v=Number(miInput)
 if(miPath!==null){mStepTry(v);return}
 let d=mStore(),x=ma.ns,total=mindSum(x),missing=ms?.mode===3,correct=missing?abs(x[ma.hidden]):total
 if(v!==correct){
 ma.errors++;d.streak=0
 let h=isFactor(x)?(x.length>3?'ابدأ من اليسار واحتفظ بالناتج لكل خطوة.':fAdvice(x)):abs(correct)===abs(v)?'القيمة صحّ، انتبه للإشارة.':missing?'اجمع الحدود المعروفة ثم قارنها بالنتيجة. انتبه لإشارة المربع.':x.length===2&&x[1]<0&&v===x[0]+abs(x[1])?'هاي نتيجة الجمع. المطلوب طرح.':abs(v-correct)===1?'قريب جداً. راجع الآحاد والتعويض.':abs(v-correct)===10?'راجع العشرات، الفرق عشرة.':x.length>2?'قسّم الأعداد إلى مجموعات وخلي الإشارة ويا كل عدد.':'جرّب تقرّب أحد العددين وبعدين عوّض.'
 mWarn(fmtN(v)+' • '+h);mMarkError(x);mPersist();return
 }
 let solo=!ma.errors&&!ma.help
 ma.solved=true;ma.solo=solo;ma.coins=solo?12:4
 d.plays++;if(solo){d.clear++;d.streak++;d.best=Math.max(d.best,d.streak);d.messes=d.messes.filter(a=>a.join()!==x.join())}else{d.streak=0;mMarkError(x)}
 if(ms){ms.points+=ma.coins;ms.hits+=+solo;if(!solo)ms.misses.push(x)}
 if((x.length===2||isFactor(x))&&ms?.mode!==3){let s=p.math[isFactor(x)?(x[1]==='×'?2:3):x[1]<0?1:0];s[1]++;if(solo)s[0]++;if(ma.help)s[2]++}
 mPersist();reward(ma.coins);mResult();sparks()
}
function mMarkError(x){let d=mStore();d.messes=[x,...d.messes.filter(a=>a.join()!==x.join())].slice(0,100)}
function mWarn(t){miInput='';$('.mAnswer').textContent='؟';$('#mist').textContent=t;$('#mist').classList.add('warn');$('#mist').scrollTop=0}
function mResult(){
 mRoot(mTrack(),paper(`<h2>${ma.solo?'ممتاز • حلّ مستقل':'كمّلتها بالتدريب'}　+${ma.coins} 🪙</h2><div class="mExpr" dir="ltr">${equation(ma.ns)} = ${fmtN(mindSum(ma.ns))}</div><p>${ms?.mode===3?'العدد المخفي '+abs(ma.ns[ma.hidden])+' • ':''}أفضل سلسلة ${mStore().best}　•　${mi.length} طرق للمقارنة</p>${row(btn(ms&&ms.at===ms.count-1?'نتيجة الجولة':'أرقام جديدة','mAdvance()','gold'),btn('كل الطرق','mCompare()'),btn('تمرّن خطوة خطوة','mRoutes()','navy'))}`,'center'),miBack)
}
function mSummary(){
 let d=mStore(),s=ms;d.history.unshift({name:s.mode===4?fModes[s.op]:['تدريب','سلاسل','ذاكرة','عدد مخفي'][s.mode]+' • '+mentalFamilies[s.kind][0],date:Date.now(),hits:s.hits,count:s.count,points:s.points});d.history=d.history.slice(0,30);d.session=null;ms=null;save()
 mRoot('نتيجة الجولة',paper(`<div class="big">🏆</div><h2>${s.hits} من ${s.count} بدون مساعدة</h2>${bar(s.hits,s.count)}<p>كسبت ${s.points} عملة　•　${s.count-s.hits} احتاجت تدريب</p>${row(btn('جولة ثانية',s.mode===4?'fSetup()':'mSetup('+s.mode+')','gold'),btn('مراجعة الأخطاء',"mShelf('messes')"),btn('تقدّمي','mRecord()'))}`,'center'));sparks()
}
function mFlash(pos){
 let ns=ma.ns,delay=ms.flash
 if(pos>=ns.length){mQuestion();return}
 let start=pos<0
 mRoot('ذاكرة الأعداد • '+(ms.at+1)+' من '+ms.count,paper(`<h3>${start?'ركّز • راح يظهر '+ns.length+' أعداد بالتتابع':(pos+1)+' من '+ns.length}</h3><div class="mFlash pop" dir="ltr">${start?'⚡':pos?fmtDelta(ns[pos]):ns[pos]}</div>${bar(pos+1,ns.length)}<br>${start?btn('ابدأ العرض','mFlash(0)','gold'):!delay?btn('التالي','mFlash('+(pos+1)+')','gold'):btn('توقّف وابدأ من جديد','ma.help=true;mPersist();mFlash(-1)','navy sm')}`,'center'))
 let s=serial
 if(!start&&delay)setTimeout(()=>{if(serial===s)mFlash(pos+1)},delay)
}
function mRoutes(){
 if(ms&&!ma.solved){ma.help=true;mPersist()}
 let x=ma.ns,d=mStore(),fav=d.bookmarks.some(a=>a.join()===x.join())
 mRoot('مختبر الطرق • '+mi.length+' خيارات',`<div class="mbar">${mPick(x)}${btn(fav?'★':'☆','mSaveStar()','gold')}${btn('تغيير الأعداد','mAdvance()','navy')}</div><div class="row">${btn(ma.solved?'نتيجتي':'أحلّ بنفسي','mQuestion()','gold')}${btn('قارن الكل','mCompare()')}${isFactor(x)?(x.length===3?btn('فكّك بإيدك','fTune()','navy'):btn('تدريب السلاسل','fSetup()','navy')):x.length===2?btn('غيّر التقريب','mTune()','navy')+(x[1]<0&&x[0]>-x[1]?btn('القفزات','ma.help=true;mPersist();mBridge(true)','navy'):''):btn('رتّب الأعداد بإيدك','mArrange()','navy')}</div><p class="msub">اختَر طريقة حتى تكتشف الحل • اسحب للأعلى لمزيد من الطرق</p>${grid(mi.map((r,j)=>btn(`<span>${j+1}</span><div>${r.name}<small>${r.rows.length} خطوات　•　${d.visits[r.code]?'✓ جربتها':'تعلّم وطبّق'}</small></div>`,'mShow('+j+')','mcard')).join(''),'two')}`,ms?mQuestion:miBack)
}
function mLine(r){return `<div class="mLine"><small>${r.msg}</small><div dir="ltr">${equation(r.args)} = <strong>${fmtN(r.y)}</strong></div></div>`}
function mShow(j){
 miPath=j;let r=mi[j]
 mRoot('الطريقة '+(j+1)+' من '+mi.length,`<div class="mbar">${mPick(ma.ns)}${btn('كل الطرق','mRoutes()','navy')}</div>${paper(`<h2>${r.name}</h2><p>${r.idea}</p>${row(btn('أطبّق الخطوات','mDo('+j+')','gold'),btn('شوف الشرح','mRead('+j+')'))}`)}<br>${row(btn('الطريقة التالية ◀','mShow('+((j+1)%mi.length)+')','navy'),btn('أرقام جديدة','mAdvance()'))}`,mRoutes)
}
function mRead(j){
 ma.help=true;mPersist()
 let r=mi[j]
 mRoot('طريقة '+(j+1)+' • '+r.name,paper(`<div class="mbar">${mPick(ma.ns)}${btn('جرّب بنفسك','mDo('+j+')','gold')}</div><div class="bubble">${r.idea}</div>${r.rows.map(mLine).join('')}`)+'<br>'+row(btn('طريقة ثانية','mRead('+((j+1)%mi.length)+')'),btn('كل الطرق','mRoutes()','navy'),btn('أرقام جديدة','mAdvance()','gold')),mRoutes)
}
function mCompare(){
 ma.help=true;mPersist()
 mRoot('نفس المسألة • قارن الطرق',`<div class="mbar">${mPick(ma.ns)}${btn('أرقام جديدة','mAdvance()','gold')}</div><div class="stack">${mi.map((r,j)=>paper(`<div class="row"><b>${j+1}. ${r.name}</b>${btn('طبّق','mDo('+j+')','sm')}</div><small>${r.idea}</small>${r.rows.map(s=>`<div class="mCompact" dir="ltr">${equation(s.args)} = <strong>${fmtN(s.y)}</strong></div>`).join('')}`)).join('')}</div>`,mRoutes)
}
function mDo(j){
 miPath=j;miPos=0;miTrial={clean:true,errors:0};ma.help=true;mPersist();mStep()
}
function mStep(){
 let r=mi[miPath],s=r.rows[miPos];miInput=''
 let prev=miPos?r.rows[miPos-1]:null
 mBoard(s.msg,equation(s.args)+' = □','<div class="mcontext" dir="ltr">'+equation(ma.ns)+'</div>'+(prev?'السابق　'+mNum(prev.y)+'　•　':'')+r.idea,row(btn('💡 تلميح','mCoach()','soft sm'),btn('الخطوات السابقة','mPast()','navy sm')),mRoutes)
}
function mPast(){
 let r=mi[miPath]
 mRoot(r.name,paper(`<div class="mbar">${mPick(ma.ns)}</div>${miPos?r.rows.slice(0,miPos).map(mLine).join(''):'أنت بعدك بالخطوة الأولى'}<br>${btn('كمّل الخطوة','mStep()','wide gold')}`),mStep)
}
function mCoach(){
 let s=mi[miPath].rows[miPos],a=s.args[0],b=s.args[1],t=abs(b),r=t%10,first=a+b-Math.sign(b)*r
 miTrial.clean=false;miTrial.errors++
 let text=isFactor(s.args)?fAdvice(s.args):r&&t>=10?'ابدأ بـ '+equation([a,b-Math.sign(b)*r])+' = '+fmtN(first)+' ثم '+(b<0?'اطرح ':'أضف ')+r:'ابدأ من '+fmtN(a)+' وتحرّك '+t+' إلى '+(b<0?'اليسار':'اليمين')
 if(miTrial.errors>1)text='الحل '+equation(s.args)+' = '+fmtN(s.y)+' • اكتبه حتى تكمل'
 mWarn(text)
}
function mStepTry(v){
 let r=mi[miPath],s=r.rows[miPos]
 if(v!==s.y){
 miTrial.clean=false;miTrial.errors++
 mMarkError(ma.ns);mPersist();mWarn(isFactor(s.args)?fAdvice(s.args):v===-s.y?'الرقم مضبوط لكن الإشارة مقلوبة.':v===s.args[0]-s.args[1]?'انتبه، العملية هنا '+(s.args[1]<0?'طرح':'جمع')+'.':abs(v-s.y)===1?'قريب جداً. راجع الآحاد.':'راجع الخطوة الملوّنة أو استخدم التلميح.')
 return}
 miTrial.errors=0;miPos++
 if(miPos<r.rows.length){mStep();return}
 let d=mStore();ma.done??={};let points=ma.done[r.name]?0:miTrial.clean?8:2
 if(miTrial.clean)d.visits[r.code]=(d.visits[r.code]||0)+1
 ma.done[r.name]=true;if(ms)ms.points+=points;mPersist();reward(points)
 mRoot('اكتملت الطريقة',paper(`<h2>${miTrial.clean?'أبدعت بالخطوات!':'كمّلتها بالتدريب'}　+${points} 🪙</h2><div class="mExpr" dir="ltr">${equation(ma.ns)} = ${fmtN(s.y)}</div><p>${r.idea}</p>${row(btn('طريقة ثانية','mRoutes()'),btn('نفسها بأرقام جديدة','mSimilar()','gold'),btn(ms?'ثبّت جواب الجولة':'قارن',''+(ms?'mQuestion()':'mCompare()'),'navy'))}`,'center'),mRoutes);sparks()
}
function mSimilar(){if(isFactor(ma.ns))return fSimilar()
 let method=mi[miPath].code,old=ma.ns,kind=old.slice(1).every(x=>x<0)?1:old.every(x=>x>=0)?0:2,l=Math.max(0,Math.min(4,String(Math.max(...old.map(abs))).length-2))
 let xs,idx
 for(let z=0;z<35;z++){
 xs=mUnique(kind,l,old.length,false);idx=routeSet(xs).findIndex(r=>r.code===method)
 if(idx>=0&&xs.join()!==old.join())break
 }
 mFree(xs);if(idx>=0)mShow(idx)
}

function mTune(){ma.help=true;mPersist();miAnchor=[ma.ns[0],abs(ma.ns[1])];mAdjust()}
function mChange(j,x){miAnchor[j]=x;mAdjust()}
function mAdjust(){
 let [a,b]=ma.ns,g=b<0||Object.is(b,-0)?-1:1,[x,y]=miAnchor,da=x-a,dbb=y-abs(b),newTotal=x+g*y,fix=-da-g*dbb
 function controls(orig,j){
 let z=miAnchor[j],nums=unique([orig,anchor(orig),Math.floor(orig/10)*10,Math.ceil(orig/10)*10,Math.ceil(orig/100)*100,Math.ceil(orig/1000)*1000]).filter(v=>v>=0&&v<=1000000&&v<=Math.max(100,orig*2))
 return `<div class="mcontrol"><small>${j?'الثاني':'الأول'}　${orig}　←　${z}　(<bdi dir="ltr">${fmtDelta(z-orig)}</bdi>)</small><div dir="ltr">${btn('−1','mChange('+j+','+Math.max(0,z-1)+')','navy')}${nums.map(n=>btn(n,'mChange('+j+','+n+')',z===n?'gold':'soft')).join('')}${btn('+1','mChange('+j+','+Math.min(z+1,1000000)+')','navy')}</div></div>`
 }
 let note=!da&&!dbb?'غيّر واحداً أو الاثنين. راقب أثر كل تعديل.':!fix?(g<0?'حرّكنا العددين بنفس المقدار، فالفرق ثابت.':'نقلنا من عدد للثاني، فالمجموع ثابت.'):fix<0?'الناتج المؤقت أكبر من الصحيح. اطرح الزيادة.':'الناتج المؤقت أصغر من الصحيح. أضف الفرق.'
 mRoot('جرّب التقريب بنفسك',`<div class="mbar">${mPick(ma.ns)}${btn('طبّق اختياري','mApplyTune()','gold sm')+btn('إرجاع','mTune()','navy sm')}${btn('كل الطرق','mRoutes()','sm')}</div><div class="mConfig"><div class="msettings">${controls(a,0)}${controls(abs(b),1)}<small>اختَر القيمة نفسها حتى تترك العدد بلا تغيير.</small></div>${paper(`<small>الحساب بعد التغيير</small><div class="mCompact" dir="ltr">${equation([x,g*y])} = ${fmtN(newTotal)}</div><small>أثر الأول ثم أثر الثاني</small><div class="mCompact" dir="ltr">${equation([da,g*dbb])} = ${fmtN(-fix)}</div><div class="bubble sm">${note}</div><div class="mCompact" dir="ltr">${equation([newTotal,fix])} = ${fmtN(newTotal+fix)}</div>`)}</div>`,mRoutes)
}
let mpOrder=[]
function mArrange(){ma.help=true;mPersist();mpOrder=[];mReorder()}
function mReorder(){
 let a=ma.ns,b=mpOrder.map(j=>a[j]),rem=a.map((x,j)=>mpOrder.includes(j)?'':btn('<bdi dir="ltr">'+fmtDelta(x)+'</bdi>','mpOrder.push('+j+');mReorder()','soft'))
 mRoot('رتّبها بطريقتك',paper(`<div class="mbar">${mPick(a)}</div><small>المس الأعداد بالترتيب اللي يعجبك. كل عدد يتحرك بإشارته.</small><div class="mselect" dir="ltr">${rem.join('')}</div><p class="bubble" dir="ltr">${b.length?equation(b)+' = '+fmtN(mindSum(b)):'…'}</p>${row(btn('تراجع','mpOrder.pop();mReorder()','navy'),btn('من البداية','mArrange()','navy'),!rem.join('')?btn('طبّق ترتيبي','mPersonal()','gold'):btn('الأزواج الذكية','mShow(mi.findIndex(r=>r.code===\'pairs\')<0?0:mi.findIndex(r=>r.code===\'pairs\'))'))}`),mRoutes)
}
function mPersonal(){let a=mpOrder.map(j=>ma.ns[j]);mi.push({name:'ترتيبي الخاص',idea:'نجمع الأعداد بالترتيب اللي اخترته مع الحفاظ على إشارتها.',rows:walk(a),code:'personal'});mDo(mi.length-1)}
// browser events
document.addEventListener('keydown',e=>{if(!$('.mAnswer'))return;let k=e.key.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);if(/^[0-9]$/.test(k)||['Enter','Backspace','-'].includes(k)){e.preventDefault();mKey(k==='Enter'?'ok':k==='Backspace'?'⌫':k==='-'?'±':k)}})

function mQuick(k){
 let d=mStore();if(k===2)k=rnd(0,1)
 mFree(mUnique(k,d.l,2,d.neg))
}
function mApplyTune(){
 let [a,b]=ma.ns,[x,y]=miAnchor,g=b<0||Object.is(b,-0)?-1:1,d=x-a,h=y-abs(b),rs=[]
 if(d)rs.push(step('عدّل الأول مثل ما اخترت',a,d))
 if(h)rs.push(step('عدّل الثاني',abs(b),h))
 rs.push(step('احسب بالقيم الجديدة',x,g*y))
 if(d)rs.push(step('ألغِ تغيير الأول',x+g*y,-d))
 if(h)rs.push(step(g<0?(h>0?'طرحنا أكثر من اللازم، نرجّع الزيادة':'طرحنا أقل من اللازم، نطرح الباقي'):'اعكس تغيير العدد المضاف',x+g*y-d,-g*h))
 mi.push({code:'myround',name:'تقريبي • '+x+' و '+y,rows:rs,idea:'نحسب بالأرقام اللي اخترتها ونلغي أثر التغيير على كل طرف.'});mDo(mi.length-1)
}
function mArcade(){
 mRoot('ألعاب الأرقام',grid([
  tile('🎯 صيد المئة','اجمع أربعة أزواج، كل زوج 100','mFish(100)'),
  tile('🧠 صيد الألف','دوّر على مكمّلات 1000','mFish(1000)'),
  tile('🤖 صحّح لفلفل','اكتشف غلط التعويض','mFix()'),
  tile('🚏 جسر الأعداد','عدّ بالقفزات وشوف المسافة','mBridge()'),
  tile('🎒 محاسب الرحلة','سلاسل من حياة العائلة','mLife()'),
  tile('⚡ شريط الذاكرة','تذكّر العمليات بترتيبها','mSetup(2)')].join(''),'two'))
}
let fish,bug,bridge,story
function mFish(t){
 let l=[]
 while(l.length<4){let v=rnd(2,t/2-1);if(!l.includes(v))l.push(v)}
 fish={t,deck:mix(l.concat(l.map(v=>t-v))),chosen:null,done:[],faults:0,explain:'المس عددين مجموعهما '+t+'.'}
 mPond()
}
function mPond(){
 let f=fish
 mRoot('صيد '+f.t+' • '+f.done.length/2+' من 4',paper(`<div class="mFish">${f.deck.map((x,j)=>f.done.includes(j)?'<div class="bubble center">✓</div>':btn(x,'mCatch('+j+')',j===f.chosen?'gold':'')).join('')}</div><br><div class="bubble center" id="fishhint">${f.explain}</div>${row(btn('تلميح','mFishHint()','navy'),btn('لوحة جديدة','mFish('+f.t+')','soft'))}`),mArcade)
}
function mFishHint(){let f=fish;if(f.chosen===null)f.chosen=f.deck.findIndex((v,j)=>!f.done.includes(j));let a=f.deck[f.chosen];f.explain='فكّر بالمقدار الناقص • '+mPick([f.t,-a])+' = '+(f.t-a);f.faults++;mPond()}
function mCatch(j){
 let f=fish,a=f.chosen
 if(a===null||j===a){f.chosen=a===null?j:null;f.explain=a===null?'شكد ينقص '+f.deck[j]+' حتى يصير '+f.t+'؟':'اختَر زوجاً.';mPond();return}
 let y=f.deck[j]+f.deck[a];f.explain=mPick([f.deck[a],f.deck[j]])+' = '+y
 if(y===f.t){f.done.push(j,a);f.chosen=null;beep(true)}
 else{f.faults++;f.explain+='　•　'+(y>f.t?'جرّب عدداً أصغر':'جرّب عدداً أكبر')}
 if(f.done.length===8){win('صدت كل الأزواج!','كل زوج أعطاك الهدف. المجموع الكلي '+4*f.t,'مرة ثانية','mFish('+f.t+')',Math.max(5,20-f.faults),mArcade);return}
 mPond()
}
function mFix(){
 let d=mStore(),sub=rnd(0,1),u=pick([10,10,100]),b=u*rnd(1,9)-rnd(1,Math.min(9,u-1)),a=b+rnd(12,Math.max(20,10**d.l*12)),roundB=Math.ceil(b/u)*u,delta=roundB-b,mid=a+(sub?-roundB:roundB)
 bug={a,b,sub,delta,mid,wrong:0,roundB}
 mRoot('🤖 علّم فلفل التعويض',paper(`<h3>فلفل قرّب ${b} إلى ${roundB}. شنو يسوي هسه؟</h3><div class="mExpr" dir="ltr">${equation([a,sub?-b:b])} = ?</div><p class="bubble center" dir="ltr">${equation([a,sub?-roundB:roundB])} = ${mid}</p>${row(btn('أضيف '+delta,'mBug(1)'),btn('أطرح '+delta,'mBug(-1)'),btn('أخلّيه نفسه','mBug(0)','navy'))}<br><div id="bughint" class="sm">فكّر إذا الناتج المؤقت أكبر لو أصغر من المطلوب.</div>`),mArcade)
}
function mBug(k){
 let b=bug,t=b.sub?1:-1,h=b.sub?'طرحنا أكثر من المطلوب، فنرجّع الفرق.':'جمعنا أكثر من المطلوب، فنحذف الفرق.'
 if(t!==k){b.wrong++;$('#bughint').textContent=h;return}
 win('علّمت فلفل! ',h+'<br><bdi dir="ltr">'+equation([b.mid,t*b.delta])+' = '+(b.mid+t*b.delta)+'</bdi>','فكرة ثانية','mFix()',b.wrong?4:10,mArcade)
}
function mBridge(specific=false){
 let d=mStore(),a,b
 if(specific){a=ma.ns[0];b=-ma.ns[1]}else{let x=10**d.l,r=x*10*rnd(3,9);a=r+rnd(2,9)*x;b=r-rnd(12,29)*x}
 let stops=[b,...[10,100,1000,10000,100000].flatMap(x=>[(Math.floor(b/x)+1)*x,Math.floor((a-1)/x)*x]).filter(x=>x>b&&x<a),a]
 stops=unique(stops).sort((l,r)=>l-r)
 if(stops.length>5)stops=[b,stops[1],stops[Math.floor(stops.length/2)],stops.at(-2),a]
 bridge={a,b,stops,pos:0,specific,rs:[],fault:0}
 mBridgeDraw()
}
function mBridgeDraw(){
 let {a,b,stops,pos,rs,specific}=bridge,final=pos===stops.length-1
 let width=540/(stops.length-1),svg=stops.map((x,j)=>{
 let u=30+width*j,mid=u+width/2
 return `<circle cx="${u}" cy="76" r="6" fill="${j<=pos?'#079888':'#98b9bc'}"/><text x="${u}" y="103">${x}</text>`+(j===stops.length-1?'':`<path d="M${u} 70 Q${mid} -7 ${u+width} 70" fill="none" stroke="${j===pos?'#c47021':j<pos?'#059c8d':'#92adb0'}" stroke-width="3"/><text x="${mid}" y="24" fill="#965321">${j<pos?'+'+rs[j]:j===pos?'?':''}</text>`)
 }).join('')
 let val=final?a-b:stops[pos+1]-stops[pos],opts=mix([val,val+1,val>=10?val-10:val+3])
 bridge.answer=val
 mRoot('جسر الأعداد • '+(final?'اجمع القفزات':('قفزة '+(pos+1))),paper(`<div class="mbar">${mPick([a,-b])}<small>خطوات توضيحية وليست بمقياس رسم</small></div><svg dir="ltr" class="mJump" viewBox="0 0 600 110"><path d="M30 76H570" stroke="#99babc" stroke-width="3"/>${svg}</svg><p class="center" id="jumpnote">${final?'شكد مجموع القفزات؟':'شكد نضيف إلى '+stops[pos]+' حتى نوصل '+stops[pos+1]+'؟'}</p>${row(...opts.map(x=>btn(x,'mJump('+x+',this)')))}`),specific?mRoutes:mArcade)
}
function mJump(x,el){
 let t=bridge
 if(x!==t.answer){t.fault++;el.disabled=true;$('#jumpnote').textContent=t.pos===t.stops.length-1?'اجمع الأرقام فوق الأقواس فقط.':'اطرح بداية القفزة من نهايتها.';return}
 if(t.pos===t.stops.length-1){win('عبرت الجسر!',mPick(t.rs)+' = '+(t.a-t.b),'جسر جديد','mBridge()',t.fault?5:12,t.specific?mRoutes:mArcade);return}
 t.pos++;t.rs.push(x);mBridgeDraw()
}
function mLife(){
 let cost=rnd(2,9)*1000+pick([250,500,750]),price=rnd(1,7)*1000+pick([250,500,750]),extra=rnd(1,7)*250
 let arr=pick([[25000,-cost,-price,extra],[cost,price,extra],[cost,price,-extra]])
 let txt=arr.length===4?`طلعنا من النجف ويانا 25000 دينار. صرفنا ${cost} على الفطور و${price} على الطريق. رجعولنا ${extra} من المصروف. شكد بقى؟`:arr[2]>0?`سعر الطلب الأول ${cost} والثاني ${price}، والتوصيل ${extra} دينار. شكد الحساب؟`:`سعر قطعتين للكراج ${cost} و${price} دينار، والبائع خفّض ${extra} من المجموع. شكد ندفع؟`
 story=arr
 mRoot('يوميات العائلة',paper(`<h3>${txt}</h3><p>اختَر التعبير الصحيح، بعدها احسبه ذهنياً.</p><div class="stack">${mix([arr,arr.map((x,j)=>j===1?-x:x),arr.map((x,j)=>j===arr.length-1?-x:x)]).map(v=>btn(mPick(v),v.join()===arr.join()?'mFree(story,mLife);mQuestion()':"this.disabled=true;document.querySelector('#storynote').textContent='ركّز على اللي دفعناه واللي رجع إلنا.'",'wide')).join('')}</div><small id="storynote"></small>`),mathMenu)
}
