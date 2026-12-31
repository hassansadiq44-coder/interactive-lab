/* GLSL for every scene. All shaders output linear HDR; the final grade happens in COMP. */
const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float ggx(vec3 n,vec3 v,vec3 l,float r,float f0){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.02);
 float d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);float F=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.);return D*G*F*nl;}
`;
const VERT=`varying vec3 vP;varying vec2 vUv;void main(){vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

/* Earth surface: real day map, normal map, ocean mask, clouds with shadows, city lights */
const EARTH=NOISE+`
varying vec3 vP;varying vec2 vUv;uniform sampler2D day,night,cloud,spec,norm;uniform vec3 uSun,uCam;uniform float uT,fPbr,fRefl,fLights;
void main(){vec3 N=normalize(vP),L=uSun,V=normalize(uCam-vP);float mu=dot(N,L);vec3 alb=texture2D(day,vUv).rgb;
 if(fPbr<.5&&fRefl<.5&&fLights<.5){gl_FragColor=vec4(alb*(max(mu,0.)*1.9+.05),1.);return;}
 vec3 T=normalize(vec3(N.z,0.,-N.x)+1e-5),B=cross(N,T);
 vec2 cu=vUv+vec2(uT*.00012,0.);float c=texture2D(cloud,cu).r;c=smoothstep(.12,.95,c)*fPbr;
 float cl=max(length(N.xz),.15);vec2 off=vec2(dot(L,T)/cl*.5,dot(L,B))*.0022/max(mu,.18);
 float cs=smoothstep(.12,.95,texture2D(cloud,cu+off).r)*fPbr;
 vec3 nm=texture2D(norm,vUv).xyz*2.-1.;vec3 n=normalize(N+(T*nm.x+B*nm.y)*1.5*fPbr);
 float sea=texture2D(spec,vUv).r;sea=smoothstep(.3,.7,sea);
 float am=1./(max(mu,0.)+.055);vec3 sunC=exp(-vec3(.046,.108,.264)*am)*smoothstep(-.02,.06,mu);
 float d=max(dot(n,L),0.);vec3 amb=vec3(.035,.06,.11)*smoothstep(-.12,.35,mu)+vec3(.0006,.0008,.0014);
 alb=mix(alb*vec3(1.1,1.02,.92),alb*vec3(.75,.9,.95),sea);
 vec3 col=alb*(1.-.72*cs)*(d*sunC*2.1+amb);
 if(fRefl>.5){vec3 wn=normalize(N+(vec3(vn(vP*900.),vn(vP*900.+7.),vn(vP*900.+13.))-.5)*.012);
  float s=ggx(wn,V,L,.36,.02)*1.0+ggx(wn,V,L,.2,.02)*.45;float fr=pow(1.-max(dot(N,V),0.),5.);
  col+=sea*(1.-cs)*(s*sunC*5.+fr*vec3(.10,.2,.36)*max(mu,0.));}
 float cd=max(mu*.92+.05,0.);float relief=1.+(c-cs)*.7;
 vec3 cc=vec3(.92)*(cd*sunC*1.9*relief+amb*1.4);col=mix(col,cc,c*.93);
 float nt=1.-smoothstep(-.16,.03,mu);float li=pow(smoothstep(.13,.9,texture2D(night,vUv).r),1.1);
 col+=fPbr*nt*(alb*vec3(.5,.7,1.)*.02*(1.-c)+c*vec3(.004,.0055,.008));col+=fLights*nt*li*(1.-c*.82)*mix(vec3(1.,.5,.17),vec3(1.,.82,.58),li)*4.6;
 gl_FragColor=vec4(col,1.);}`;

/* Volumetric light: ray-marched single scattering through the air shell.
   Shell height is stretched 2.8x (density cut by the same factor) so the band can be seen from far away. */
const ATMO=`
varying vec3 vP;uniform vec3 uSun,uCam;uniform float uSeed;const float R=1.,A=1.034,HR=.0036,HM=.0010;
const vec3 bR=vec3(13.2,30.7,75.4);const float bM=9.;
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e5,-1e5);h=sqrt(h);return vec2(-b-h,-b+h);}
void main(){vec3 d=normalize(vP-uCam);vec2 t=rs(uCam,d,A);float t0=max(t.x,0.),t1=t.y;vec2 g=rs(uCam,d,R);bool hit=g.x>0.&&g.x<1e4;if(hit)t1=g.x;
 float ds=(t1-t0)/float(NV);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);
 float oR=0.,oM=0.;vec3 sR=vec3(0.),sM=vec3(0.);
 for(int i=0;i<NV;i++){vec3 p=uCam+d*(t0+ds*(float(i)+.25+.5*j));float h=length(p)-R;float dR=exp(-h/HR)*ds,dM=exp(-h/HM)*ds;oR+=dR;oM+=dM;
  float b=dot(p,uSun),mn=length(p-uSun*b);float lit=b>0.?1.:smoothstep(R-.004,R+.006,mn);if(lit<=0.)continue;
  float sl=rs(p,uSun,A).y/float(NL),lR=0.,lM=0.;for(int k=0;k<NL;k++){float q=max(length(p+uSun*sl*(float(k)+.5))-R,0.);lR+=exp(-q/HR)*sl;lM+=exp(-q/HM)*sl;}
  vec3 at=exp(-(bR*(oR+lR)+vec3(bM*1.1)*(oM+lM)+vec3(2.2,4.4,.3)*(oR+lR)*.35))*lit;sR+=dR*at;sM+=dM*at;}
 float m=dot(d,uSun);float pR=.0597*(1.+m*m),gg=.76,pM=.1194*(1.-gg*gg)*(1.+m*m)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*m,1.5));
 vec3 col=(sR*bR*pR+sM*bM*pM)*(hit?8.5:15.);float tr=hit?exp(-dot(bR,vec3(.33))*oR*.55):1.;gl_FragColor=vec4(col,1.-tr);}`;

/* Eclipse, seen from the ground. Unit = radius of the Sun's disc. */
const ECL=NOISE+`
varying vec2 vUv;uniform vec2 uHalf,uShift;uniform float uMx,uMr,uCov,uT,uTot,fPbr,fVol,fCin;uniform sampler2D moon;
void main(){vec2 p=(vUv*2.-1.)*uHalf-uShift;vec2 mc=vec2(uMx,uMx*.05);float r=length(p);vec2 q=p-mc;float ma=atan(q.y,q.x);
 float limb=fCin*((vn(vec3(cos(ma)*22.,sin(ma)*22.,3.))-.5)*.011+(vn(vec3(cos(ma)*70.,sin(ma)*70.,9.))-.5)*.005);
 float mr=uMr*(1.+limb),px=fwidth(r)*1.2;float mk=1.-smoothstep(mr-px,mr+px,length(q));float sk=1.-smoothstep(1.-px,1.+px,r);
 if(fCin<.5){vec3 c=vec3(.25,.45,.75);c=mix(c,vec3(1.,.85,.3),sk);c=mix(c,vec3(.12),mk);gl_FragColor=vec4(c,1.);return;}
 float dark=pow(1.-uCov,.55);vec3 sky=mix(vec3(.0045,.008,.018),vec3(.10,.22,.46),dark);
 sky*=1.+.25*(p.y/uHalf.y)*-1.;
 vec3 col=sky;
 float a=atan(p.y,p.x);vec3 dir=vec3(cos(a),sin(a),0.);
 float st=fbm(dir*3.1+vec3(0.,0.,uT*.01));float fine=fbm(vec3(dir.xy*16.,r*.5+uT*.012));float eq=.5+.5*cos(2.*a-.5);
 float reach=mix(3.3,1.9,smoothstep(.25,.72,st*.75+eq*.3));float cr=pow(max(r,1.),-reach*2.1)*(.45+1.1*fine);cr+=.55*exp(-(r-1.)*9.);
 float vis=pow(uTot,1.5);col+=fVol*cr*vis*vec3(.92,.96,1.05)*1.05*step(.98,r);
 float pr=smoothstep(.62,.8,vn(vec3(dir.xy*5.5,4.)))*exp(-max(r-1.,0.)*38.);float ch=exp(-max(r-1.,0.)*130.);
 col+=vec3(1.,.16,.22)*(pr*9.+ch*3.)*vis*step(.99,r);
 float ld=sqrt(max(1.-r*r,0.));col=mix(col,vec3(1.,.9,.72)*(.45+.55*ld)*mix(26.,9.,uCov),sk);
 vec2 mu=q/mr;float mz=sqrt(max(1.-dot(mu,mu),0.));vec3 mn=vec3(mu,mz);vec2 uv=vec2(.5+atan(mn.x,mn.z)/6.2832,.5+asin(clamp(mn.y,-1.,1.))/3.1416);
 vec3 es=texture2D(moon,uv).rgb*vec3(.55,.75,1.)*.016*vis*fPbr;
 col=mix(col,sky*.75+es,mk);gl_FragColor=vec4(col,1.);}`;

/* Saturn and rings. Unit = equatorial radius, 60 268 km. */
const SAT=NOISE+`
varying vec3 vP;uniform vec3 uSun,uCam;uniform sampler2D ring;uniform float fPbr,fSh;
void main(){vec3 N=normalize(vec3(vP.x,vP.y/(.902*.902),vP.z));float lat=vP.y/.902;
 float w=(fbm(vec3(vP.x*3.,lat*26.,vP.z*3.))-.5)*.030*fPbr;float y=lat+w;
 float b=.5+.22*sin(y*21.)+.16*sin(y*43.+1.3)+.10*sin(y*88.+.4)+.05*sin(y*171.);b+=(fbm(vec3(vP.xz*2.2,y*60.))-.5)*.28*fPbr;
 vec3 c=mix(vec3(.60,.43,.25),vec3(.93,.80,.58),clamp(b,0.,1.));c=mix(c,vec3(.62,.60,.50),smoothstep(.72,.98,abs(lat)));
 float mu=dot(N,uSun);if(fPbr<.5&&fSh<.5){gl_FragColor=vec4(c*(max(mu,0.)*.9+.08),1.);return;}
 float d=smoothstep(-.05,1.,mu)*max(mu*1.05+.03,0.);float sh=1.;
 if(fSh>.5){float t=-vP.y/uSun.y;if(t>0.){float r=length((vP+uSun*t).xz);if(r>1.2&&r<2.3)sh=1.-texture2D(ring,vec2((r-1.2)/1.1,.5)).a*.94;}}
 vec3 V=normalize(uCam-vP);float rim=pow(1.-max(dot(N,V),0.),3.);
 vec3 col=c*c*(d*sh*1.25+.003)+vec3(.5,.42,.3)*rim*max(mu,0.)*.18*sh;
 gl_FragColor=vec4(col,1.);}`;
const RING=NOISE+`
varying vec3 vP;uniform vec3 uSun,uCam;uniform sampler2D ring;uniform float fPbr,fSh,uLow;
void main(){float r=length(vP.xz);if(r<1.2||r>2.3)discard;vec4 t=texture2D(ring,vec2((r-1.2)/1.1,.5));
 vec3 V=normalize(uCam-vP);float g=dot(V,uSun);float ph=fPbr>.5?.62+.75*pow(max(g,0.),6.)+.25*max(-g,0.):.9;float sh=1.;
 if(fSh>.5){vec3 s=vec3(1.,1./.902,1.);vec3 o=vP*s,d=uSun*s;float a=dot(d,d),b=dot(o,d),c=dot(o,o)-1.;float h=b*b-a*c;sh=(b<0.)?1.-smoothstep(-.01,.012,h):1.;}
 float dist=length(uCam-vP);float nr=exp(-dist*2.2)*fPbr;float gr=1.+((vn(vec3(r*420.,1.,2.))-.5)*.9+(vn(vec3(r*1900.,4.,2.))-.5)*.6)*nr;
 float gz=clamp(abs(V.y)*5.,0.,1.);float al=1.-pow(1.-t.a,1./max(abs(V.y),.08));
 vec3 col=t.rgb*t.rgb*(ph*1.05*sh*gr+.004)*mix(.8,1.,gz);gl_FragColor=vec4(col,mix(t.a,al,fPbr)*(1.-uLow*smoothstep(.035,.16,abs(V.y))));}`;
/* Instanced ice boulders. Box is in metres and wraps around the camera. */
const ICEV=`attribute vec3 iP;attribute vec4 iS;uniform vec3 uOff,uBox;uniform float uT,uNear;varying vec3 vN,vW,vO;varying float vD;
mat3 rot(vec3 a,float t){a=normalize(a);float s=sin(t),c=cos(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+a.z*s,k*a.x*a.z-a.y*s,k*a.x*a.y-a.z*s,k*a.y*a.y+c,k*a.y*a.z+a.x*s,k*a.x*a.z+a.y*s,k*a.y*a.z-a.x*s,k*a.z*a.z+c);}
void main(){vec3 c=iP-uOff;c.xz=mod(c.xz+uBox.xz*.5,uBox.xz)-uBox.xz*.5;mat3 m=rot(iS.yzw,iS.w*40.+uT*(.15+.3*iS.y)*.4);
 float f=1.-smoothstep(uBox.x*.36,uBox.x*.5,length(c.xz));f*=smoothstep(uNear,uNear*1.8+3.,length(c)-iS.x);
 vec3 p=m*(position*vec3(1.,.8+.3*iS.z,.9))*iS.x*f;vN=m*normal;vO=position+iS.yzw*9.;vW=c+p;vD=length(c);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const ICEF=NOISE+`varying vec3 vN,vW,vO;varying float vD;uniform vec3 uSun;uniform float fPbr;
void main(){vec3 N=normalize(vN),V=normalize(-vW);float n=fbm(vO*4.);if(fPbr>.5){vec3 g=vec3(vn(vO*7.),vn(vO*7.+5.),vn(vO*7.+11.))-.5;N=normalize(N+g*.95);}
 float d=max(dot(N,uSun),0.);vec3 alb=mix(vec3(.34,.26,.18),vec3(.86,.82,.75),smoothstep(.25,.65,n));
 vec3 sat=vec3(-1.,.12,0.);vec3 col=alb*(d*1.15+fPbr*max(dot(N,sat)*.5+.5,0.)*vec3(.10,.075,.045)+.012);
 col+=fPbr*ggx(N,V,uSun,mix(.28,.6,n),.05)*2.2;
 float back=pow(max(dot(-V,uSun),0.),4.);col+=fPbr*alb*back*.35*pow(1.-max(dot(N,V),0.),2.);
 gl_FragColor=vec4(col,1.);}`;

/* post */
const QV=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i==1||i==3)?-1.:1.);vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.));float k=i==0?2.:1.;
 if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);k/=1.+l*.15;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const UP=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,vUv).rgb*4.;
 s+=2.*(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb);
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(s/16.,1.);}`;
const COMP=`varying vec2 vUv;uniform sampler2D t,b;uniform float fBloom,fGrade,uExp,uT,uAsp;uniform vec3 uLo,uHi;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*fBloom;
 if(fGrade>.5){vec2 q=(vUv-.5)*vec2(min(uAsp,1.),1.);c*=uExp*(1.-dot(q,q)*.75);c=aces(c*.82);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uLo,uHi,smoothstep(0.,.55,l));c=mix(vec3(l),c,1.08);
  c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;}
 else c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`;
