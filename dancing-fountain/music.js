/* Three original pieces, written as note lists so the water can read the score, and the instruments that play them. */
const SONGS=(()=>{
 const song=(name,tag,end)=>({name,tag,end,ev:[],mel:[],dum:[],tak:[],sec:[]});
 const put=(s,i,t,d,m,v=.7)=>s.ev.push({i,t,d,m,v}),hit=(s,k,t,v=.7)=>{s.ev.push({i:k,t,d:.3,m:0,v});if(k==='dum'||k==='timp')s.dum.push([t,v]);if(k==='tak'||k==='clap')s.tak.push([t,v])};
 const line=(s,t,u,scale,ph,ins,v=.7,oct=0,main=true)=>{for(const[g,n]of ph){if(g!==null){const k=scale.length,m=scale[((g%k)+k)%k]+12*Math.floor(g/k)+oct;for(const i of ins)put(s,i,t,n*u*.96,m,v);if(main)s.mel.push([t,n*u,m,v])}t+=n*u}return t};
 const fin=s=>{s.ev.sort((a,b)=>a.t-b.t);s.mel.sort((a,b)=>a[0]-b[0]);s.dum.sort((a,b)=>a[0]-b[0]);s.tak.sort((a,b)=>a[0]-b[0]);return s};
 /* 1: slow, maqam Bayati on D (the second degree sits a quarter tone flat) */
 const a=song('ليل هادي','مقام البيات، بطيء',0);{const u=60/66,B=4*u,S=[62,63.5,65,67,69,70,72];
  const A=[[0,1.5],[1,.5],[2,1],[3,1],[2,1],[1,1],[0,2],[3,1.5],[4,.5],[3,1],[2,1],[3,.5],[2,.5],[1,1],[0,2]],C=[[4,1.5],[5,.5],[4,1],[3,1],[6,1],[5,1],[4,2],[7,2],[6,1],[5,1],[4,.5],[3,.5],[2,.5],[1,.5],[0,2]];
  const roots=[[50,57],[50,57],[55,62],[50,57]],rC=[[57,62],[53,60],[55,62],[50,57]];let t=.3;
  const bar=(t,r,k)=>{[0,1,.5,1,0,1,.5,1].forEach((w,i)=>{const m=i%4===0?r[0]:i%2?r[1]:r[0]+12;put(a,'oud',t+i*u/2,u,m,.3+.12*(i%4===0))});if(k>0)for(const m of[r[0],r[1],r[0]+12])put(a,'str',t,B*1.02,m,.2+.14*k);if(k>.9){hit(a,'dum',t,.55);hit(a,'tak',t+1.5*u,.3);hit(a,'tak',t+2*u,.25);hit(a,'dum',t+2.5*u,.4);hit(a,'tak',t+3*u,.38)}};
  const sec=(n,fig,e,f)=>{a.sec.push({t,n,fig,e});f();};
  sec('البداية',0,.22,()=>{for(let i=0;i<2;i++)bar(t+i*B,roots[0],0);t+=2*B});
  sec('الناي',1,.42,()=>{roots.forEach((r,i)=>bar(t+i*B,r,.3));t=line(a,t,u,S,A,['ney'],.62,12)});
  sec('الجواب',2,.55,()=>{roots.forEach((r,i)=>bar(t+i*B,r,.5));line(a,t,u,S,A,['oud'],.55,0,false);t=line(a,t,u,S,A,['ney'],.6,12)});
  sec('الصعود',5,.72,()=>{rC.forEach((r,i)=>bar(t+i*B,r,1));t=line(a,t,u,S,C,['ney','str'],.6,12)});
  sec('الذروة',3,.95,()=>{rC.forEach((r,i)=>bar(t+i*B,r,1.2));line(a,t,u,S,C,['oud'],.7,12,false);t=line(a,t,u,S,C,['ney','str'],.75,12)});
  sec('الرجوع',1,.5,()=>{roots.forEach((r,i)=>bar(t+i*B,r,.5));t=line(a,t,u,S,A,['ney'],.55,12)});
  sec('الختام',0,.25,()=>{for(const m of[50,57,62,69])put(a,'str',t,B*1.8,m,.4);[50,57,62,65,69,74].forEach((m,i)=>put(a,'oud',t+i*.14,3,m,.5));t+=B*2});a.end=t;a.beat=u;a.per=4}
 /* 2: romantic waltz in A minor */
 const b=song('حلم','فالس رومانسي',0);{const u=60/132,B=3*u,Id=Array.from({length:12},(_,i)=>i);
  const CH={Am:[45,57,60,64],F:[41,57,60,65],C:[48,55,60,64],G:[43,55,59,62],Dm:[50,57,62,65],E:[40,56,59,64]},P1=['Am','F','C','G','Dm','Am','E','Am'],P2=['F','G','C','Am','Dm','G','E','E'];
  const M1=[[76,2],[74,1],[72,3],[79,2],[76,1],[74,3],[77,2],[76,1],[76,1],[74,1],[72,1],[71,2],[68,1],[69,3]],M2=[[81,2],[79,1],[79,2],[77,1],[76,1],[77,1],[79,1],[76,3],[74,1],[76,1],[77,1],[79,2],[77,1],[76,2],[74,1],[71,3]];
  const mel=(t,M,ins,v,o=0,main=true)=>{for(const[m,n]of M){for(const i of ins)put(b,i,t,n*u*1.02,m+o,v);if(main)b.mel.push([t,n*u,m+o,v]);t+=n*u}return t};let t=.3;
  const acc=(t,P,k)=>P.forEach((c,j)=>{const q=CH[c],T=t+j*B;put(b,'pno',T,B,q[0],.42+.2*k);for(const z of[1,2])for(const m of q.slice(1))put(b,'pno',T+z*u,u,m,.17+.08*k);if(k>.4)q.slice(1).forEach(m=>put(b,'str',T,B*1.04,m,.13+.2*k));if(k>.6)[0,1,2,3,2,1].forEach((z,i)=>put(b,'harp',T+i*u/2,1.4,q[z]+(z?12:24),.26));if(k>.85){hit(b,'timp',T,.5);hit(b,'zil',T+u,.18);hit(b,'zil',T+2*u,.18)}else if(k>.3)b.dum.push([T,.35])});
  const sec=(n,fig,e,f)=>{b.sec.push({t,n,fig,e});f()};
  sec('البداية',0,.25,()=>{for(let j=0;j<4;j++)[0,1,2,3,2,1].forEach((z,i)=>put(b,'harp',t+j*B+i*u/2,1.6,CH[j%2?'F':'Am'][z]+(z?12:24),.34));t+=4*B});
  sec('البيانو',1,.42,()=>{acc(t,P1,.15);t=mel(t,M1,['pno'],.66)});
  sec('الكمان',2,.6,()=>{acc(t,P1,.5);t=mel(t,M1,['str','pno'],.6)});
  sec('السؤال',5,.68,()=>{acc(t,P2,.65);t=mel(t,M2,['str'],.66)});
  sec('الرقصة',3,.8,()=>{acc(t,P1,.9);mel(t,M1,['pno'],.5,12,false);t=mel(t,M1,['str'],.72)});
  sec('الذروة',4,1,()=>{acc(t,P2,1.05);mel(t,M2,['pno'],.5,12,false);t=mel(t,M2,['str'],.85)});
  sec('الحلم',1,.58,()=>{acc(t,P1,.5);t=mel(t,M1,['str','harp'],.6)});
  sec('الختام',0,.3,()=>{[45,57,60,64,69,72,76,81].forEach((m,i)=>{put(b,'harp',t+i*.16,3,m,.4);if(i<4)put(b,'str',t,B*3,m,.3)});b.mel.push([t,B*2,81,.5]);t+=B*3.4});b.end=t;b.beat=u;b.per=3}
 /* 3: fast, the Iraqi jurjina rhythm: ten quick beats, 3+2+2+3 */
 const c=song('فرحة عراقية','إيقاع الجورجينا، سريع',0);{const u=.168,B=10*u,S=[62,63,66,67,69,70,72];
  const A=[[0,3],[1,2],[2,2],[3,3],[4,2],[3,1],[2,2],[3,2],[2,3],[4,2],[5,1],[4,2],[3,2],[2,1],[3,2],[2,1],[1,2],[2,2],[1,2],[0,3]],C=[[7,3],[6,2],[7,2],[5,3],[6,2],[5,1],[4,2],[5,2],[4,3],[5,2],[4,1],[3,2],[4,2],[3,3],[2,1],[3,2],[2,2],[1,2],[0,3]],
   H=[[4,3],[4,2],[4,2],[4,1],[5,1],[4,1],[3,3],[3,2],[3,2],[3,1],[4,1],[3,1],[2,3],[2,2],[2,2],[2,1],[3,1],[2,1],[1,3],[2,2],[1,2],[0,3]];let t=.3;
  const beat=(t,k)=>{hit(c,'dum',t,.85*k);hit(c,'tak',t+3*u,.6*k);hit(c,'dum',t+5*u,.7*k);hit(c,'tak',t+7*u,.7*k);for(const z of[2,4,6,8,9])put(c,'ka',t+z*u,.1,0,.28*k);if(k>.8){for(const z of[0,3,5,7])put(c,'zil',t+z*u,.1,0,.2);hit(c,'clap',t+3*u,.4);hit(c,'clap',t+7*u,.45)}};
  const bass=(t,r,v)=>{put(c,'bas',t,2.6*u,r,v);put(c,'bas',t+3*u,1.8*u,r+7,v*.8);put(c,'bas',t+5*u,1.8*u,r,v);put(c,'bas',t+7*u,2.6*u,r+12,v*.8)};
  const R1=[38,38,43,38],R2=[38,43,43,38],sec=(n,fig,e,f)=>{c.sec.push({t,n,fig,e});f()};
  sec('الطبل',6,.45,()=>{for(let i=0;i<4;i++)beat(t+i*B,.55+i*.13);t+=4*B});
  const block=(M,ins,R,k,v,o=0,dbl)=>{R.forEach((r,i)=>{beat(t+i*B,k);bass(t+i*B,r,.55);if(k>.9)for(const m of[r+12,r+19])put(c,'str',t+i*B,B,m,.2)});if(dbl)line(c,t,u,S,M,dbl,.5,o-12,false);t=line(c,t,u,S,M,ins,v,o)};
  sec('العود',2,.55,()=>block(A,['oud'],R1,.7,.8,12));
  sec('الدبكة',4,.78,()=>block(A,['zrn','oud'],R1,.95,.62,12));
  sec('النداء',6,.85,()=>block(C,['zrn'],R2,1,.66,12,['oud']));
  sec('الدبكة',3,.85,()=>block(A,['zrn','oud'],R1,1,.64,12,['str']));
  sec('التصفيق',7,.9,()=>block(H,['oud','zrn'],R2,1,.6,12));
  sec('النداء',5,.95,()=>block(C,['zrn','oud'],R2,1,.68,12,['str']));
  sec('العود',1,.6,()=>block(H,['oud'],R2,.65,.8,12));
  sec('الذروة',4,1,()=>{block(A,['zrn','oud'],R1,1.05,.7,12,['str']);block(C,['zrn','oud'],R2,1.1,.72,12,['str'])});
  sec('الختام',7,1,()=>{for(const z of[0,3,5,7]){hit(c,'dum',t+z*u,1);hit(c,'clap',t+z*u,.5);for(const m of[50,62,69,74])put(c,'oud',t+z*u,.4,m,.6);c.mel.push([t+z*u,2*u,74+z,.8])}hit(c,'dum',t+B,1);for(const m of[38,50,57,62,69,74])put(c,'oud',t+B,2,m,.7);c.mel.push([t+B,1,86,1]);t+=B+3});c.end=t;c.beat=u*5;c.per=2}
 return[a,b,c].map(fin)})();

/* instruments: work on a live or an offline context */
const BAND=ctx=>{const sr=ctx.sampleRate,f=m=>440*2**((m-69)/12),buf=(s,fn)=>{const b=ctx.createBuffer(1,sr*s|0,sr);fn(b.getChannelData(0));return b};let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/1073741823.5-1;
 const pluck=(m,s,bright,damp)=>buf(s,d=>{const p=sr/f(m),n=Math.floor(p-.5),fr=p-.5-n,l=new Float32Array(n+1);let z=0;for(let i=0;i<=n;i++){const w=rnd();z+=bright*(w-z);l[i]=z}const k=Math.floor(n*.18);for(let i=n;i>=k;i--)l[i]-=l[i-k]*.7;let q=0,a=0,pv=0;for(let i=0;i<d.length;i++){const x=l[q],y=l[(q+1)%(n+1)],o=x+(y-x)*fr;d[i]=x;const nx=damp*(.5*o+.5*pv);pv=o;l[q]=nx;q=(q+1)%(n+1)}let mx=0;for(const v of d)mx=Math.max(mx,Math.abs(v));const e=d.length;for(let i=0;i<e;i++)d[i]*=.9/mx*Math.min(1,(e-i)/(sr*.1))});
 const piano=m=>buf(2.6,d=>{const w=f(m),H=Math.min(12,Math.floor(sr*.42/w));for(let h=1;h<=H;h++){const fr=w*h*Math.sqrt(1+.0004*h*h),A=Math.pow(h,-1.25)*(h%7?1:.3),k=1.1+h*.55+(m-50)*.03,w1=6.28318*fr/sr;for(let i=0;i<d.length;i++)d[i]+=A*Math.sin(w1*i)*Math.exp(-k*i/sr)}for(let i=0;i<sr*.02;i++)d[i]=d[i]*Math.min(1,i/(sr*.003))+rnd()*.05*Math.exp(-i/(sr*.005));const e=d.length;for(let i=0;i<e;i++)d[i]*=.5*Math.min(1,(e-i)/(sr*.2))});
 const BS=[38,45,52,59,66,73,80,87],B={},MK={pno:piano,harp:q=>pluck(q,2.4,.35,.998),bas:q=>pluck(q,1.2,.18,.993),oud:q=>pluck(q,1.9,.75,.9955)};const get=(k,m)=>{let b=BS[0];for(const q of BS)if(Math.abs(q-m)<Math.abs(b-m))b=q;return B[k+b]||(B[k+b]=[b,MK[k](b)])},warm=ev=>{const todo=[...new Set(ev.filter(e=>MK[e.i]).map(e=>{let b=BS[0];for(const q of BS)if(Math.abs(q-e.m)<Math.abs(b-e.m))b=q;return e.i+'|'+b}))].filter(k=>!B[k.replace('|','')]);return todo.map(k=>()=>{const[a,b]=k.split('|');get(a,+b)})};
 const noise=buf(2,d=>{for(let i=0;i<d.length;i++)d[i]=rnd()});
 const D={dum:buf(.5,d=>{let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=6.283*(62+70*Math.exp(-t*38))/sr;d[i]=Math.sin(p)*Math.exp(-t*9)*.95+rnd()*.25*Math.exp(-t*120)}}),timp:buf(1.4,d=>{let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=6.283*(82+14*Math.exp(-t*20))/sr;d[i]=(Math.sin(p)+.4*Math.sin(p*1.5)+.25*Math.sin(p*1.98))*.55*Math.exp(-t*3.4)+rnd()*.15*Math.exp(-t*80)}}),
  tak:buf(.22,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/sr,n=rnd();l+=.45*(n-l);d[i]=(n-l)*.55*Math.exp(-t*42)+Math.sin(6.283*(520+300*Math.exp(-t*90))*t)*.5*Math.exp(-t*34)}}),ka:buf(.12,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/sr,n=rnd();l+=.3*(n-l);d[i]=(n-l)*.6*Math.exp(-t*70)+Math.sin(6.283*760*t)*.2*Math.exp(-t*60)}}),
  zil:buf(.3,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/sr,n=rnd();l+=.7*(n-l);let s=0;for(const q of[6100,7350,8800,10400])s+=Math.sin(6.283*q*t);d[i]=((n-l)*.5+s*.09)*Math.exp(-t*22)}}),clap:buf(.3,d=>{let a=0,l=0;for(let i=0;i<d.length;i++){const t=i/sr;let e=0;for(const o of[0,.011,.021,.03])if(t>=o)e=Math.max(e,Math.exp(-(t-o)*(o>.025?24:160)));const n=rnd();a+=.35*(n-a);l+=.08*(a-l);d[i]=(a-l)*1.3*e}})};
 const ir=ctx.createBuffer(2,sr*2.4|0,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/sr,k=.5*Math.exp(-t*1.1)+.08;l+=k*(rnd()-l);d[i]=l*Math.exp(-t*2.3)*Math.min(1,t/.012)}}
 const out=ctx.createGain(),comp=ctx.createDynamicsCompressor(),rev=ctx.createConvolver(),wet=ctx.createGain();comp.threshold.value=-14;comp.ratio.value=3.5;comp.attack.value=.006;comp.release.value=.2;rev.buffer=ir;wet.gain.value=.55;rev.connect(wet).connect(comp);const sh=ctx.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i/512-1)*2;cv[i]=Math.abs(x)<.6?x:Math.sign(x)*(.6+.38*Math.tanh((Math.abs(x)-.6)/.38))}sh.curve=cv;const hf=ctx.createGain();hf.gain.value=.5;comp.connect(hf).connect(sh).connect(out).connect(ctx.destination);
 const bus=()=>{const g=ctx.createGain(),s=ctx.createGain();s.gain.value=.5;g.connect(comp);g.connect(s).connect(rev);g.kill=()=>{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.06);setTimeout(()=>{g.disconnect();s.disconnect()},500)};return g};
 const LV={oud:.72,pno:.6,harp:.6,bas:.66,ney:.2,str:.12,zrn:.11,bell:.3,dum:.72,timp:.7,tak:.5,ka:.3,zil:.28,clap:.4},PAN={oud:-.25,harp:.3,pno:-.1,ney:.12,str:0,zrn:.18,tak:.2,ka:-.2,zil:.35,clap:-.3};
 const play=(g,e,t,pan)=>{const v=LV[e.i]*e.v,o=ctx.createGain(),p=ctx.createStereoPanner();p.pan.value=pan??PAN[e.i]??0;o.connect(p).connect(g);
  if(D[e.i]){const s=ctx.createBufferSource();s.buffer=D[e.i];o.gain.value=v;s.connect(o);s.start(t);return}
  if(/oud|pno|harp|bas/.test(e.i)){const q=get(e.i,e.m),s=ctx.createBufferSource();s.buffer=q[1];s.playbackRate.value=f(e.m)/f(q[0]);o.gain.setValueAtTime(v,t);const r=e.i==='bas'?.08:e.i==='pno'?.35:.7,E=t+Math.max(e.d,.12);o.gain.setValueAtTime(v,E);o.gain.exponentialRampToValueAtTime(.0004,E+r);s.connect(o);s.start(t);s.stop(E+r+.02);return}
  const E=t+e.d;if(e.i==='bell'){const c=ctx.createOscillator(),m=ctx.createOscillator(),mg=ctx.createGain(),F0=f(e.m);c.frequency.value=F0;m.frequency.value=F0*3.5;mg.gain.setValueAtTime(F0*2.2,t);mg.gain.exponentialRampToValueAtTime(1,t+.9);m.connect(mg).connect(c.frequency);c.connect(o);o.gain.setValueAtTime(0,t);o.gain.linearRampToValueAtTime(v,t+.004);o.gain.exponentialRampToValueAtTime(.0004,t+2.2);for(const q of[c,m]){q.start(t);q.stop(t+2.3)}return}
  const A=e.i==='ney'?.09:e.i==='zrn'?.03:Math.min(.28,e.d*.35),Rl=e.i==='str'?.35:.12;o.gain.setValueAtTime(0,t);o.gain.linearRampToValueAtTime(v,t+A);o.gain.setValueAtTime(v,Math.max(t+A,E-.02));o.gain.linearRampToValueAtTime(0,E+Rl);
  const pad=e.i==='str'&&e.v<.45,lf=pad?null:ctx.createOscillator(),lg=pad?null:ctx.createGain();if(!pad){lf.frequency.value=e.i==='ney'?5.1:e.i==='zrn'?6:5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(e.i==='ney'?22:e.i==='zrn'?16:9,t+Math.min(.5,e.d*.6)+.12);lf.connect(lg);lf.start(t);lf.stop(E+Rl+.05)}
  const osc=(ty,det,mul,lv,to)=>{const s=ctx.createOscillator(),k=ctx.createGain();s.type=ty;s.frequency.value=f(e.m)*mul;s.detune.value=det;if(lg)lg.connect(s.detune);k.gain.value=lv;s.connect(k).connect(to);s.start(t);s.stop(E+Rl+.05)};
  if(e.i==='ney'){osc('sine',0,1,1,o);osc('triangle',2,1,.25,o);osc('sine',0,2,.16,o);const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),k=ctx.createGain();n.buffer=noise;n.loop=true;b.type='bandpass';b.frequency.value=f(e.m)*2;b.Q.value=2.2;k.gain.setValueAtTime(.5,t);k.gain.setTargetAtTime(.13,t+.05,.08);n.connect(b).connect(k).connect(o);n.start(t,Math.abs(e.m*.137)%1);n.stop(E+Rl+.05)}
  else if(e.i==='str'){const b=ctx.createBiquadFilter();b.type='lowpass';b.frequency.value=900+e.v*1900;b.Q.value=.4;b.connect(o);osc('sawtooth',-8,1,1,b);osc('sawtooth',7,1,1,b);if(!pad)osc('sawtooth',1,.5,.35,b)}
  else{const b=ctx.createBiquadFilter(),l=ctx.createBiquadFilter();b.type='peaking';b.frequency.value=1350;b.Q.value=1.2;b.gain.value=11;l.type='lowpass';l.frequency.value=4200;b.connect(l).connect(o);osc('sawtooth',-5,1,.8,b);osc('square',5,1,.4,b)}};
 return{ctx,out,bus,play,noise,comp,warm}};
