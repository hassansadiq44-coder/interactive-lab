/* Tileable colour / normal / roughness maps, all generated in code. Colour maps are near white; vertex colours tint them. */
const TEXTURES=(lite,aniso)=>{
const hs=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const m=(a,b)=>hs(((a%p)+p)%p,((b%p)+p)%p,s);const a=m(i,j),b=m(i+1,j),c=m(i,j+1),d=m(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
const fb=(u,v,p,o,s)=>{let a=.5,t=0,n=0;for(let i=0;i<o;i++){t+=a*vn(u*p,v*p,p,s+i);n+=a;a*=.5;p*=2}return t/n};
const cl=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const mk=(N,fn,bump,metres)=>{const C=new Uint8Array(N*N*4),R=new Uint8Array(N*N*4),h=new Float32Array(N*N),Q=new Uint8Array(N*N*4);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,o=fn(i/N,j/N);C[k*4]=cl(o[0])*255;C[k*4+1]=cl(o[1])*255;C[k*4+2]=cl(o[2])*255;C[k*4+3]=255;h[k]=o[3];R[k*4+1]=cl(o[4])*255;R[k*4+3]=255}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,dx=(h[j*N+(i+1)%N]-h[j*N+(i+N-1)%N])*bump,dy=(h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i])*bump,l=1/Math.hypot(dx,dy,1);Q[k*4]=(-dx*l*.5+.5)*255;Q[k*4+1]=(-dy*l*.5+.5)*255;Q[k*4+2]=(l*.5+.5)*255;Q[k*4+3]=255}
 return[C,Q,R].map((d,i)=>{const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.repeat.setScalar(1/metres);if(!i)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t})};
const S=lite?256:512,B=lite?512:512,g=x=>[x,x,x];
// joint(u,v,nx,ny,shift): distance to the nearest joint and the tile's number
const tile=(u,v,nx,ny,shift=0)=>{const y=v*ny,r=Math.floor(y),x=u*nx+(r%2)*shift,c=Math.floor(x);return[Math.min(x-c,c+1-x)/nx,Math.min(y-r,r+1-y)/ny,((c%nx)+nx)%nx,r]};
return{
 plaster:mk(S,(u,v)=>{const n=fb(u,v,6,5,1),m=fb(u,v,48,2,9);return[...g(.93+(n-.5)*.07),n*.6+m*.35,.86+(m-.5)*.1]},2.2,1.8),
 marble:mk(B,(u,v)=>{const[a,b,c,r]=tile(u,v,2,2),d=Math.min(a,b)*1.2,s=c*7+r*13,e=Math.abs(fb(u,v,4,5,20+s)-.5),f=Math.abs(fb(u,v,8,4,60+s)-.5),j=ss(.0012,.0032,d),k=.965-.17*(1-ss(0,.045,e))*fb(u,v,3,2,5)-.06*(1-ss(0,.03,f))-hs(c,r,3)*.035;return[(k)*(.6+.4*j),(k*.985)*(.6+.4*j),(k*.955)*(.58+.42*j),j*.35,j>.5?.07+e*.10:.7]},1.5,1.2),
 ceramic:mk(S,(u,v)=>{const[a,b,c,r]=tile(u,v,4,4),d=Math.min(a,b)*1.4,j=ss(.0018,.0042,d),k=.95-hs(c,r,4)*.05;return[...g(k*(.72+.28*j)),j*.6+fb(u,v,8,2,3)*.04,j>.5?.1:.8]},2,1.4),
 paver:mk(S,(u,v)=>{const[a,b,c,r]=tile(u,v,4,8,.5),d=Math.min(a,b)*.8,j=ss(.0015,.0075,d),n=fb(u,v,24,3,8),k=.80+hs(c,r,6)*.16+(n-.5)*.16;return[...g(k*(.45+.55*j)),j+n*.25,.72+(n-.5)*.3-(1-j)*.1]},2.4,.8),
 parquet:mk(B,(u,v)=>{const y=v*8,r=Math.floor(y),x=u*2+hs(r,1,2),c=Math.floor(x),e=Math.min(y-r,r+1-y)/8*1.2,f=Math.min(x-c,c+1-x)/2*1.2,j=ss(.0006,.0022,Math.min(e,f)),id=hs(c%2,r,11),n=fb(u*1,v*1,4,3,30+(id*50|0)),gr=vn(u*6+n*1.5,v*110,1e4,3)*.5+vn(u*14,v*220,1e4,4)*.5,k=(.78+id*.2+(gr-.5)*.2)*(.5+.5*j);return[k,k*.97,k*.93,j*.7+gr*.12,.26+gr*.2+(1-j)*.4]},1.2,1.2),
 wood:mk(S,(u,v)=>{const n=fb(u,v,4,3,40),gr=vn(u*70+n*7,v*5,1e4,7)*.6+vn(u*160,v*9,1e4,8)*.4,k=.84+(gr-.5)*.26+(n-.5)*.12;return[k,k*.97,k*.94,gr*.25,.36+gr*.16]},1.1,.8),
 fabric:mk(S,(u,v)=>{const x=u*64,y=v*64,a=Math.sin(x*Math.PI*2)*.5+.5,b=Math.sin(y*Math.PI*2)*.5+.5,w=((Math.floor(x)+Math.floor(y))%2)?a:b,n=fb(u,v,6,3,12);return[...g(.84+w*.12+(n-.5)*.1),w*.8,.94]},1,.34),
 concrete:mk(S,(u,v)=>{const n=fb(u,v,5,5,50),p=vn(u*90,v*90,90,51);return[...g(.82+(n-.5)*.3-(p>.93?.12:0)),n+(p>.93?-.5:0),.84+(n-.5)*.2]},1.5,2.4),
 asphalt:mk(S,(u,v)=>{const p=vn(u*120,v*120,120,60),n=fb(u,v,4,5,61),w=ss(.50,.66,n);return[...g(.62+p*.3-w*.26+(n-.5)*.15),p*.9*(1-w)+n*.2,.84-w*.72]},1.6,3.4),
 brick:mk(S,(u,v)=>{const[a,b,c,r]=tile(u,v,2,6,.5),d=Math.min(a*.5,b*.5),j=ss(.003,.008,d),n=fb(u,v,20,3,70),k=.78+hs(c,r,71)*.2+(n-.5)*.2;return j<.5?[1.15,1.2,1.25,0,.95]:[k,k*.98,k*.96,.8+n*.3,.86]},1.8,.48),
 thermo:mk(S,(u,v)=>{const[a,b,c,r]=tile(u,v,2,4,.5),d=Math.min(a,b)*1.1,j=ss(.003,.009,d),n=fb(u,v,60,2,80),k=.86+hs(c,r,81)*.08+(n-.5)*.12;return j<.5?[.66,.66,.65,.1,.95]:[k,k*1.005,k,.7+n*.3,.93]},1.6,1.2),
 rug:mk(S,(u,v)=>{const x=Math.abs((u*4)%1-.5)*2,y=Math.abs((v*4)%1-.5)*2,m=x+y,p=m<.35?.55:m<.55?1.25:m<.95?.8:1,w=Math.sin(u*S*1.57)*Math.sin(v*S*1.57);return[.8*p+w*.03,.74*(p>1?1.15:p),.66*(p>1?1.2:p*.9),w*.5,.97]},1,1.1)};
};
