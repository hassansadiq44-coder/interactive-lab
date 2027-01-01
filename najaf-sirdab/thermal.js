/* Simple heat model. Each house: two storeys, 1-D conduction through walls and roof in 5 cm slices, one air temperature per storey.
   Each sirdab: brick and soil around it, plus the air the badgir brings. Climate: July 33.4 / 45.3, January 9.4 / 17.6 (Weather Atlas); months between are a cosine. */
const THERMAL=(()=>{
const LAT=32*Math.PI/180,cos=Math.cos,sin=Math.sin,PI=Math.PI,G={mean:25,amp:12.9,alpha:.65e-6};
const climate=d=>{const c=cos(2*PI*(d-205)/365.25);return{hi:31.45+13.85*c,lo:21.4+12*c}};
const air=(d,h)=>{const{hi,lo}=climate(d);h=((h%24)+24)%24;/* lowest at 5, highest at 15 */const t=h>=5&&h<15?(h-5)/10:h>=15?1-(h-15)/14:1-(h+9)/14;return lo+(hi-lo)*(.5-.5*cos(PI*t))};
const soil=(d,z)=>{const D=Math.sqrt(G.alpha*365.25*86400/PI);return G.mean+G.amp*Math.exp(-z/D)*cos(2*PI*(d-205)/365.25-z/D)};
const sun=(d,h)=>{const B=2*PI*(d-81)/364,e=9.87*sin(2*B)-7.53*cos(B)-1.5*sin(B),dec=Math.asin(sin(23.44*PI/180)*sin(2*PI*(d-81)/365.25)),a=(h-(12+(45-44.33)*4/60-e/60))*15*PI/180,s=sin(LAT)*sin(dec)+cos(LAT)*cos(dec)*cos(a);if(s<=.01)return{s:0,dn:0,df:0,w:0};return{s,dn:900*Math.exp(-.15/Math.max(s,.03))*1.1,df:110*Math.sqrt(s),w:Math.sqrt(1-s*s)}};
/* badgir: weak at night, strongest in the afternoon. Range .3-1.5 m/s is what Roaf measured in Yazd summer rooms */
const wind=h=>.25+.85*Math.max(0,sin(PI*(h-6.5)/15))**1.2*(h>6.5&&h<21.5);
const layer=(L,k,rc,T0)=>{const n=Math.max(2,Math.round(L/.05)+1);return{n,dx:L/(n-1),k,rc,T:new Float64Array(n).fill(T0),B:new Float64Array(n)}};
const stepL=(w,ho,To,qo,hi,Ti,dt)=>{const{n,dx,k,rc,T,B}=w,c=k/dx;for(let i=1;i<n-1;i++)B[i]=T[i]+dt*c*(T[i-1]-2*T[i]+T[i+1])/(rc*dx);B[0]=T[0]+dt*(ho*(To-T[0])+qo+c*(T[1]-T[0]))/(rc*dx/2);B[n-1]=T[n-1]+dt*(hi*(Ti-T[n-1])+c*(T[n-2]-T[n-1]))/(rc*dx/2);w.T.set(B);return w.T[n-1]};
/* house: A = areas in m2 per storey */
const HS={old:{wall:[.5,.7,1.45e6],roof:[.4,.6,1.3e6],mid:[.3,.5,1.1e6],mass:[.25,.7,1.45e6],Aw:38,Ap:60,Af:45,Am:40,ab:.55,sh:.18,Ag:3,sg:.35,V:180,day:.6,night:8,shade:.25},
 mod:{wall:[.2,.9,1.3e6],roof:[.2,1.7,2.2e6],mid:[.2,1.7,2.2e6],mass:[.15,.9,1.3e6],Aw:62,Ap:0,Af:60,Am:45,ab:.65,sh:.55,Ag:10,sg:.65,V:180,day:1,night:4,shade:1}};
const house=(p,d,T0)=>{const Z=[0,1].map(()=>({T:T0,w:layer(...p.wall,T0),p:layer(p.wall[0]/2+.05,p.wall[1],p.wall[2],T0),m:layer(...p.mass,T0)})),roof=layer(...p.roof,T0),mid=layer(...p.mid,T0),gr=layer(1.2,1,1.7e6,T0);
 return(h,dt)=>{const o=air(d,h),s=sun(d,h),q=p.ab*(s.dn*s.w*p.sh*.5+s.df*.5*p.shade),qr=p.ab*(s.dn*s.s+s.df)-70,ac=(h<7||h>=20)?p.night:p.day,hi=7;
  const S=[];Z.forEach((z,i)=>{const sw=stepL(z.w,18,o,q,hi,z.T,dt),sp=p.Ap?stepL(z.p,0,0,0,hi,z.T,dt):0,sm=stepL(z.m,hi,z.T,0,hi,z.T,dt);S.push([sw,sp,sm])});
  const sr=stepL(roof,20,o,qr,hi,Z[1].T,dt),s2=stepL(mid,hi,Z[1].T,0,hi,Z[0].T,dt),s3=mid.T[0];gr.T[0]=soil(d,1.3)+2;const sg=stepL(gr,0,0,0,hi,Z[0].T,dt);gr.T[0]=soil(d,1.3)+2;
  Z.forEach((z,i)=>{const[sw,sp,sm]=S[i],u=1200*p.V*ac/3600,Ug=p.Ag*5,ga=p.Ag*p.sg*(s.dn*s.w*.25*p.sh*2+s.df*.5*p.shade),A=[[p.Aw,sw],[p.Ap,sp],[p.Am*2,sm],[p.Af,i?s3:sg],[p.Af,i?sr:s2]];let a=u+Ug,b=(u+Ug)*o+ga;for(const[k,t]of A){a+=k*hi;b+=k*hi*t}z.T=b/a});return[Z[0].T,Z[1].T]}};
const cellar=(d,z0,z1,A,share)=>{let Td=0;for(let i=0;i<8;i++)Td+=soil(d,z0+(z1-z0)*(i+.5)/8)/8;const w=layer(1.5,1.1,1.7e6,Td);let T=Td;return(h,dt)=>{const o=air(d,h),Ts=o+(soil(d,2)-o)*.17,m=1200*.18*wind(h)*share;w.T[0]=Td;const s=stepL(w,0,0,0,6,T,dt);w.T[0]=Td;T=(m*Ts+A*6*s)/(m+A*6);return T}};
const mem={};
const run=d=>{if(mem[d])return mem[d];const m=(climate(d).hi+climate(d).lo)/2,a=house(HS.old,d,m-2),b=house(HS.mod,d,m+1),c=[cellar(d,2.5,6,185,.66),cellar(d,8,11,120,.08),cellar(d,11.5,14,85,.01)],dt=150,N=86400/dt,D=24,o={out:[],old0:[],old1:[],mod0:[],mod1:[],s1:[],s2:[],s3:[]};
 for(let k=0;k<D*N;k++){const h=k%N*dt/3600,A=a(h,dt),B=b(h,dt),C=c.map(f=>f(h,dt));if(k>=(D-1)*N&&k%4===0){o.out.push(air(d,h));o.old0.push(A[0]);o.old1.push(A[1]);o.mod0.push(B[0]);o.mod1.push(B[1]);o.s1.push(C[0]);o.s2.push(C[1]);o.s3.push(C[2])}}
 o.at=(k,h)=>{const a=o[k],n=a.length,x=((h%24+24)%24)/24*n,i=Math.floor(x)%n,t=x-Math.floor(x);return a[i]*(1-t)+a[(i+1)%n]*t};o.old=(h)=>(o.at('old0',h)+o.at('old1',h))/2;o.mod=(h)=>(o.at('mod0',h)+o.at('mod1',h))/2;
 /* courtyard air: cool air settles at night, a little below the roof by day */o.court=h=>o.at('out',h)-1.5-1.5*Math.max(0,sin(PI*(h-7)/13))*(h>7&&h<20);o.shaft=h=>{const t=o.at('out',h);return t+(soil(d,2)-t)*.17};return mem[d]=o};
return{run,climate,air,soil,wind,HS}})();
if(typeof module!=='undefined')module.exports=THERMAL;
