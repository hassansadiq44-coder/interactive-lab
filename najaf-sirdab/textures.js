/* Tileable colour / normal / roughness maps, all generated in code (base from بيت أبو رسول). Vertex colours tint them. */
const TEXTURES=(lite,aniso)=>{
const hs=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const m=(a,b)=>hs(((a%p)+p)%p,((b%p)+p)%p,s);const a=m(i,j),b=m(i+1,j),c=m(i,j+1),d=m(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
const fb=(u,v,p,o,s)=>{let a=.5,t=0,n=0;for(let i=0;i<o;i++){t+=a*vn(u*p,v*p,p,s+i);n+=a;a*=.5;p*=2}return t/n};
const cl=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},g=x=>[x,x,x];
const tex=(d,N,srgb,metres)=>{const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.repeat.setScalar(1/metres);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
const mk=(N,fn,bump,metres)=>{const C=new Uint8Array(N*N*4),R=new Uint8Array(N*N*4),h=new Float32Array(N*N),Q=new Uint8Array(N*N*4);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,o=fn(i/N,j/N);C[k*4]=cl(o[0])*255;C[k*4+1]=cl(o[1])*255;C[k*4+2]=cl(o[2])*255;C[k*4+3]=255;h[k]=o[3];R[k*4+1]=cl(o[4])*255;R[k*4+3]=255}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,dx=(h[j*N+(i+1)%N]-h[j*N+(i+N-1)%N])*bump,dy=(h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i])*bump,l=1/Math.hypot(dx,dy,1);Q[k*4]=(-dx*l*.5+.5)*255;Q[k*4+1]=(-dy*l*.5+.5)*255;Q[k*4+2]=(l*.5+.5)*255;Q[k*4+3]=255}
 return[C,Q,R].map((d,i)=>tex(d,N,!i,metres))};
const S=lite?256:512,tile=(u,v,nx,ny,shift=0)=>{const y=v*ny,r=Math.floor(y),x=u*nx+(r%2)*shift,c=Math.floor(x);return[Math.min(x-c,c+1-x)/nx,Math.min(y-r,r+1-y)/ny,((c%nx)+nx)%nx,r]};
const T={
 plaster:mk(S,(u,v)=>{const n=fb(u,v,6,5,1),m=fb(u,v,48,2,9),s=fb(u,v,3,3,5);return[.92+(n-.5)*.1-(s>.6?(s-.6)*.35:0),.91+(n-.5)*.1-(s>.6?(s-.6)*.42:0),.89+(n-.5)*.1-(s>.6?(s-.6)*.55:0),n*.7+m*.35,.88+(m-.5)*.1]},2.4,2.2),
 /* small yellow Iraqi brick, 24 x 7 cm with gypsum joints */
 brick:mk(512,(u,v)=>{const[a,b,c,r]=tile(u,v,4,12,.5),d=Math.min(a,b)*.96,w=fb(u,v,24,3,70)-.5,j=ss(.0035,.0085,d+w*.004),id=hs(c,r,71),n=fb(u,v,40,3,72),p=vn(u*180,v*180,180,73)>.9?.14:0,k=.80+id*.13+(n-.5)*.22-p*.7;return j<.5?[.88+w*.2,.88+w*.2,.87+w*.2,.05+n*.1,.95]:[k*(1+.04*(hs(c,r,74)-.5)),k*(.965+.02*id),k*(.93+.05*hs(c,r,75)),.75+n*.5-p*2,.88]},2,.96),
 /* farshi: square baked tile, 25 cm */
 farshi:mk(512,(u,v)=>{const[a,b,c,r]=tile(u,v,4,4,0),d=Math.min(a,b),w=fb(u,v,20,3,80)-.5,j=ss(.003,.009,d+w*.004),id=hs(c,r,81),n=fb(u,v,14,4,82),e=fb(u,v,70,2,83),k=.74+id*.2+(n-.5)*.34+(e-.5)*.08;return j<.5?[.55,.52,.46,0,.95]:[k,k*(.95+.05*id),k*.9,.7+n*.25+e*.1+ss(.009,.03,d)*.12,.7+(n-.5)*.35]},1.9,1),
 wood:mk(S,(u,v)=>{const n=fb(u,v,4,3,40),gr=vn(u*70+n*7,v*5,1e4,7)*.6+vn(u*160,v*9,1e4,8)*.4,k=.84+(gr-.5)*.34+(n-.5)*.16;return[k,k*.97,k*.94,gr*.35,.5+gr*.2]},1.3,.8),
 /* reed and palm-leaf mat */
 hasir:mk(S,(u,v)=>{const n=32,x=u*n,y=v*n,a=Math.floor(x/2),b=Math.floor(y/2),o=(a+b)%2,f=o?(x/2)%1:(y/2)%1,q=o?(y*2)%1:(x*2)%1,r=Math.sin(f*Math.PI),s=Math.sin(q*Math.PI),k=.62+.3*s*.6+r*.16+(hs(a%16,b%16,o+90)-.5)*.16;return[k,k*.98,k*.92,r*.6+s*.5,.9]},1.5,.5),
 fabric:mk(S,(u,v)=>{const x=u*64,y=v*64,a=Math.sin(x*Math.PI*2)*.5+.5,b=Math.sin(y*Math.PI*2)*.5+.5,w=((Math.floor(x)+Math.floor(y))%2)?a:b,n=fb(u,v,6,3,12),t=Math.abs(((v*4)%1)-.5)<.08?.72:1;return[...g((.82+w*.14+(n-.5)*.1)*t),w*.8,.95]},1,.4),
 concrete:mk(S,(u,v)=>{const n=fb(u,v,5,5,50),p=vn(u*90,v*90,90,51);return[...g(.84+(n-.5)*.3-(p>.93?.1:0)),n+(p>.93?-.5:0),.86+(n-.5)*.2]},1.5,2.4),
 stone:mk(S,(u,v)=>{const n=fb(u,v,6,5,55),m=fb(u,v,40,2,56);return[...g(.88+(n-.5)*.22+(m-.5)*.06),n*.5+m*.3,.45+(n-.5)*.5]},1.4,1),
 tile:mk(S,(u,v)=>{const[a,b,c,r]=tile(u,v,8,8),j=ss(.002,.006,Math.min(a,b)),k=.78+hs(c,r,58)*.3;return j<.5?[.75,.75,.7,0,.8]:[k,k,k,.5,.18]},1.4,1),
 clay:mk(S,(u,v)=>{const n=fb(u,v,8,4,60),l=Math.sin(v*260)*.5;return[...g(.86+(n-.5)*.3+l*.03),n*.3+l*.12,.9]},1.2,1),
 soil:mk(S,(u,v)=>{const n=fb(u,v,9,5,62),p=vn(u*70,v*70,70,63);return[...g(.7+(n-.5)*.7+(p>.85?.15:0)),n+p*.4,.97]},2.4,1)};
/* turned-wood lattice of the shanasheel: alpha map, 16 cm repeat */
{const N=256,a=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/N*4)%1-.5,y=(j/N*4)%1-.5,r=Math.hypot(x,y),d=Math.min(Math.abs(x),Math.abs(y)),e=Math.abs(Math.abs(x)-Math.abs(y)),b=r<.21||d<.055+.05*Math.cos(Math.max(Math.abs(x),Math.abs(y))*12.56)||(r>.5&&e<.05),k=(j*N+i)*4;a[k]=a[k+1]=a[k+2]=b?255:0;a[k+3]=255}T.lattice=tex(a,N,false,.32)}
T.noise=tex((()=>{const N=256,a=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,u=i/N,v=j/N;a[k]=fb(u,v,4,5,90)*255;a[k+1]=fb(u,v,16,4,91)*255;a[k+2]=vn(u*60,v*60,60,92)*255;a[k+3]=255}return a})(),256,false,1);
return T};
