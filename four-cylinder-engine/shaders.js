/* Shaders. Everything outputs linear HDR; COMP does the final grade. */
const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float ggx(vec3 n,vec3 v,vec3 l,float r,float f0){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.02);
 float d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);float F=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.);return D*G*F*nl;}
`;

const LIGHT=`uniform vec3 lP,lD;uniform float lC,fSh,lK;uniform sampler2D sM;uniform mat4 sX;
float lit(vec3 p){vec4 c=sX*vec4(p,1.);vec3 q=c.xyz/c.w;if(fSh<.5||q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float d=dot(texture2D(sM,q.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.));return step(q.z-.0006,d);}
float cone(vec3 p){vec3 v=normalize(p-lP);return smoothstep(lC,lC+.09,dot(v,lD));}`;
/* polished concrete: planar reflection + the same spotlight and shadow as the engine */
const FLV=`uniform mat4 tM;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=tM*w;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FLF=NOISE+LIGHT+`varying vec4 vR;varying vec3 vW;uniform sampler2D rT;uniform float fRefl,fPbr;uniform vec3 cP;
void main(){float r=length(vW.xz);if(fPbr<.5&&fRefl<.5){gl_FragColor=vec4(vec3(.05)*(1.-smoothstep(40.,150.,r)),1.);return;}
 float n=fbm(vec3(vW.xz*.09,1.)),m=fbm(vec3(vW.xz*.9,4.)),wet=smoothstep(.40,.60,n);
 float s=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;s+=lit(vW+vec3(cos(a),0.,sin(a))*.55);}s/=6.;
 float L=cone(vW)*s*max(-lD.y,.3)*(3200.*lK/dot(vW-lP,vW-lP));
 vec3 c=vec3(.10,.098,.095)*(.6+.8*m)*(1.-.45*wet)*(L*vec3(1.,.93,.82)*1.5+vec3(.05,.065,.09));
 vec3 V=normalize(cP-vW);float fr=.05+.95*pow(1.-V.y,4.);
 if(fRefl>.5){vec2 u=vR.xy/vR.w+(vec2(m,vn(vec3(vW.zx*1.3,2.)))-.5)*.006;vec3 q=vec3(0.);float b=mix(.007,.0018,wet);
  for(int i=0;i<8;i++){float a=float(i)*.785,k=(i<4)?.5:1.;q+=min(texture2D(rT,u+vec2(cos(a),sin(a)*1.6)*b*k).rgb,vec3(12.));}c+=q/8.*mix(.10,.42,wet)*(.35+fr);}
 gl_FragColor=vec4(c*(1.-smoothstep(45.,190.,r)),1.);}`;
/* volumetric light: march the view ray through dusty garage air, testing the shadow map at each step */
const VOL=NOISE+LIGHT+`varying vec2 vUv;uniform sampler2D dT;uniform mat4 iV;uniform vec3 cP;uniform float uT,uHotL;uniform vec3 hP;
void main(){float z=texture2D(dT,vUv).r;vec4 w=iV*vec4(vec3(vUv,z)*2.-1.,1.);vec3 e=w.xyz/w.w,d=e-cP;float L=min(length(d),260.);d=normalize(d);
 float st=max(length(cP)-75.,0.),S=max(L-st,0.);S=min(S,170.);float ds=S/float(VN);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=vec3(0.);
 for(int i=0;i<VN;i++){vec3 p=cP+d*(st+ds*(float(i)+j));float k=cone(p);if(k>0.){float f=.55+.9*vn(p*.07+vec3(uT*.12,-uT*.05,0.));a+=k*lit(p)*f*vec3(1.,.9,.74)*(2600.*lK/dot(p-lP,p-lP))*ds;}
  if(uHotL>.01){vec3 q=p-hP;a+=vec3(1.,.42,.12)*uHotL*ds*1.1/(8.+dot(q,q));}}
 gl_FragColor=vec4(a*.0030,1.);}`;
/* gas inside a cylinder, ray-marched in a unit half cylinder (z<0) */
const GASV=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const GASF=NOISE+`varying vec3 vP;uniform vec3 uCam,uCol;uniform float uDen,uHot,uFr,uH,uT;
void main(){vec3 d=normalize(vP-uCam),p=vP;float a=dot(d.xz,d.xz),b=dot(p.xz,d.xz),c=dot(p.xz,p.xz)-1.;float t=a>1e-5?(-b+sqrt(max(b*b-a*c,0.)))/a:9.;
 if(d.z>1e-4)t=min(t,-p.z/d.z);if(abs(d.y)>1e-4)t=min(t,((d.y>0.?1.:0.)-p.y)/d.y);t=clamp(t,0.,3.);
 vec3 sc=vec3(4.25,uH,4.25);float ds=t/float(GN),len=length(d*sc)*ds;vec3 E=vec3(0.);float T=1.;
 for(int i=0;i<GN;i++){vec3 q=p+d*ds*(float(i)+.5);vec3 w=q*sc;float n=fbm(w*.42+vec3(0.,-uT*.8,uT*.3));float m=fbm(w*.95+vec3(uT*.5,uT*1.4,2.));
  float den=uDen*smoothstep(.25,.75,n)*.55;vec3 col=uCol;
  float r=length(vec3(w.x,(1.-q.y)*uH,w.z));float f=smoothstep(uFr,uFr-1.4,r+ (m-.5)*2.6);float h=uHot*f*smoothstep(.22,.72,m*.6+n*.5);
  vec3 fc=mix(vec3(1.,.20,.03),vec3(1.,.72,.34),smoothstep(.15,.8,h));fc=mix(fc,vec3(.35,.55,1.),smoothstep(1.1,.0,abs(r-uFr))*.5*step(.05,uHot)*step(uFr,5.));
  E+=T*(col*den*.75+fc*h*2.6)*len*.32;T*=exp(-(den*.5+h*.35)*len*.5);}
 gl_FragColor=vec4(E,1.-T);}`;
/* post */
const QV=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i==1||i==3)?-1.:1.);vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.));float k=i==0?2.:1.;
 if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);k/=1.+l*.15;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const UP=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,vUv).rgb*4.;
 s+=2.*(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb);
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(s/16.,1.);}`;
const COMP=`varying vec2 vUv;uniform sampler2D t,b,v;uniform float fVol, fBloom,fGrade,uExp,uT,uAsp;uniform vec3 uLo,uHi;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*fBloom+texture2D(v,vUv).rgb*fVol;
 if(fGrade>.5){vec2 q=(vUv-.5)*vec2(min(uAsp,1.),1.);c*=uExp*(1.-dot(q,q)*.75);c=aces(c*.82);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uLo,uHi,smoothstep(0.,.55,l));c=mix(vec3(l),c,1.08);
  c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;}
 else c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`;
