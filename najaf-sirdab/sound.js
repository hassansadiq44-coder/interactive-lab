/* Every sound is synthesised here: wind in the badgir, pool water, birds, and the echo of the sirdab. No recordings. */
const SOUND=()=>{
const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
const c=new C(),out=c.createGain(),sr=c.sampleRate;out.gain.value=0;out.connect(c.destination);
const G=(v,to=out)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},F=(t,f,q,to)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
const noise=(sec,brown)=>{const b=c.createBuffer(1,sr*sec,sr),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}const n=sr*.3|0;for(let i=0;i<n;i++){const t=i/n;d[i]=d[i]*t+d[d.length-n+i]*(1-t)}const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=sec-.3;s.start();return s};
/* echo of a brick vault: two close slaps, then a 1.9 s tail that loses its highs */
const ir=c.createBuffer(2,sr*2.4,sr);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<d.length;i++){const t=i/sr,a=Math.exp(-t*3.6)*.5,w=Math.random()*2-1,m=Math.min(.94,.25+t*.5);l=l*m+w*(1-m);d[i]=l*a}for(const[t,v]of[[.018+k*.003,.7],[.034+k*.004,.5],[.061,.35],[.093,.22]])d[t*sr|0]+=v}
const rev=c.createConvolver();rev.buffer=ir;const wet=G(0);rev.connect(wet);
const dull=F('lowpass',18000,.4,out),bus=G(1,dull);bus.connect(rev);
/* wind: low body plus the hollow note of the shaft */
const wl=G(0,bus),wa=noise(7,1);wa.connect(F('lowpass',420,.5,wl));const note=F('bandpass',180,7,G(1.1,wl)),note2=F('bandpass',318,9,G(.5,wl)),wb=noise(5);wb.connect(note);wb.connect(note2);
/* water: a thin fall of bubbles, each a short rising sine */
const wt=G(0,bus),wn=noise(4);wn.connect(F('bandpass',2600,.7,G(.10,wt)));const bub=()=>{const t=c.currentTime+Math.random()*.12,o=c.createOscillator(),g=c.createGain(),f=480+Math.random()*1500,d=.03+Math.random()*.06;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1.3+Math.random()*.7),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05+Math.random()*.1,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(wt);o.start(t);o.stop(t+d+.02)};
/* sparrows and a bulbul */
const bd=G(0,bus),chirp=()=>{const p=c.createStereoPanner();p.pan.value=Math.random()*1.6-.8;p.connect(bd);const bul=Math.random()<.3,n=bul?3+(Math.random()*3|0):2+(Math.random()*5|0);let t=c.currentTime+.05;const base=bul?1900+Math.random()*500:3600+Math.random()*1400;for(let i=0;i<n;i++){const o=c.createOscillator(),g=c.createGain(),d=bul?.11+Math.random()*.08:.035+Math.random()*.04,f=base*(1+(Math.random()-.5)*(bul?.5:.25));o.type=bul?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*(bul?1.25:.72),t+d*.5);o.frequency.linearRampToValueAtTime(f*(bul?.95:1.1),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16+Math.random()*.12,t+d*.25);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(p);o.start(t);o.stop(t+d+.02);t+=d+(bul?.05:.05+Math.random()*.06)}};
let on=false,tb=0,tw=0,st={};const to=(p,v,k=.35)=>p.setTargetAtTime(v,c.currentTime,k);
return{get on(){return on},ctx:c,out,async set(v){on=v;if(v&&c.state!=='running')await c.resume();to(out.gain,v?.9:0,.12)},
 /* s: wind 0-1, water 0-1, birds 0-1, deep 0-1 */
 tick(s,now){if(!on)return;st=s;const gust=.75+.25*Math.sin(now*.37)+.18*Math.sin(now*1.13+2);to(wl.gain,s.wind*gust*.85);to(note.frequency,150+70*s.wind*gust,.5);to(note2.frequency,270+120*s.wind*gust,.5);to(wt.gain,s.water);to(bd.gain,s.birds);to(wet.gain,.15+s.deep*1.5);to(dull.frequency,18000-15800*s.deep);if(s.water>.02&&now-tb>.045){tb=now;bub()}if(s.birds>.02&&now>tw){tw=now+.5+Math.random()*3.2;chirp()}},state:()=>({on,ctx:c.state,...st})}};
