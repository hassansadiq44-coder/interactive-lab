/* Shaders. Everything outputs linear HDR; COMP does the final grade. Sky, lens and post come from بيت أبو رسول. */
const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
/* sky: day, dusk and night from the sun's real height */
const SKYV=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
const SKYF=NOISE+`varying vec3 vD;uniform vec3 uSun;uniform float uT,uDim,uDisk;
void main(){vec3 d=normalize(vD);float e=uSun.y,h=max(d.y,0.),day=smoothstep(-.06,.28,e),dusk=exp(-pow((e+.03)/.15,2.)),s=dot(d,uSun)*.5+.5;
 vec3 zen=mix(vec3(.007,.013,.036),vec3(.15,.27,.50),day),hor=mix(vec3(.022,.034,.075),vec3(.64,.69,.73),day);
 vec3 c=mix(hor,zen,pow(h,.45));c+=dusk*(vec3(1.35,.42,.12)*pow(s,4.)*exp(-h*5.)+vec3(.30,.13,.22)*exp(-h*3.)*(.35+.65*s));
 vec2 p=d.xz/(d.y+.16);float n=fbm(vec3(p*.9,uT*.008)),k=smoothstep(.58,.9,n)*.45*smoothstep(.02,.25,d.y);
 vec3 cc=mix(vec3(.02,.026,.045),vec3(1.05),day)+dusk*vec3(1.1,.36,.20)*pow(s,2.);c=mix(c,cc,k*.62);
 if(uDisk>.5){c+=vec3(30.,22.,13.)*smoothstep(.99985,.99995,dot(d,uSun))*step(0.,d.y)*(1.-k*.8);c+=vec3(1.,.62,.3)*pow(max(dot(d,uSun),0.),180.)*.9*step(-.08,e);
  vec3 g=d*120.,gi=floor(g);float sh=h13(gi),st=step(.982,sh)*smoothstep(.16,.03,length(fract(g)-.5+(vec3(h13(gi+7.),h13(gi+3.),h13(gi+5.))-.5)*.5))*(1.-day)*(1.-dusk*.8)*(1.-k);c+=st*vec3(.8,.9,1.)*(.4+60.*(sh-.982))*smoothstep(.03,.25,d.y);}
 c=mix(mix(vec3(.10,.09,.08)*.12,vec3(.34,.29,.22),day),c,smoothstep(-.06,.01,d.y));gl_FragColor=vec4(c*uDim,1.);}`;
/* indirect light from the baked volumes. bK: sky, bL: lanterns. rgb = where it comes from, a = how much */
const GI_PARS=`varying vec3 vGN;varying vec3 vWp;uniform highp sampler3D bK,bL;uniform vec3 uBo,uBz,uSky,uBnc,uLc,uP0,uP1,uTintB;uniform float uSc,uLs,uNight,uDeep,uCut,uGain,uGi,uPw,uSSS,uLift;`;
const CLIP=`if(vWp.z>uCut)discard;`;
const GI_MAIN=`{vec3 gn=normalize(vGN);if(!gl_FrontFacing)gn=-gn;vec3 q=(vWp+gn*.15-uBo)/uBz;if(vWp.y<-14.)q.y=max(q.y,.02);vec4 K=vec4(.5,.74,.5,.66),L=vec4(.5,.5,.5,0.);bool in_=all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.)));
 if(in_){K=texture(bK,q);L=texture(bL,q);K.a*=K.a*uSc;L.a*=L.a*uLs;}else{vec3 q0=clamp(q,.012,.988);float d=length((q-q0)*uBz);L=texture(bL,q0);L.a*=L.a*uLs*exp(-d*.9);vec4 k0=texture(bK,q0);k0.a*=k0.a*uSc;K=mix(k0,K,smoothstep(0.,2.5,d));}if(!in_&&vWp.x>21.9&&vWp.x<32.3&&vWp.z>1.&&vWp.y<6.5)K=vec4(.5,.5,.72,.16);
 float sk=K.a*max(0.,1.+2.*dot(K.rgb*2.-1.,gn)),la=L.a*max(0.,1.+2.*dot(L.rgb*2.-1.,gn))*mix(uNight,uDeep,smoothstep(-.2,-1.2,vWp.y));/* eyes adapt to shade: lift the darkest rooms, keep the order of dark and bright */sk=.5*pow(sk/.5+.002,.52)+uLift*(1.-smoothstep(0.,.09,K.a))*step(-.1,vWp.y)*(.7+.3*gn.y+.25*gn.z);sk*=smoothstep(-8.,-6.3,vWp.y);if(uGi<.5){sk=.3;la=.12;}
 vec3 E=sk*uSky*mix(vec3(1.),vec3(1.06,.98,.86),.6)+sk*uBnc+la*uLc*3.;
 /* the sunlit patch on the sirdab floor lights the room again */
 if(uPw>0.&&uGi>.5&&vWp.y<-2.3&&vWp.y>-6.2&&vWp.x<7.05&&vWp.z>2.95&&vWp.z<11.05)for(int i=0;i<2;i++){vec3 l=(i==0?uP0:uP1)+vec3(0.,.12,0.)-vWp;float d2=dot(l,l);l/=sqrt(d2);E+=uPw*vec3(1.,.86,.62)*max(dot(l,gn)*.8+.2,0.)*max(-l.y,.12)/(d2+.35);}
 reflectedLight.indirectDiffuse=E*material.diffuseColor;reflectedLight.indirectSpecular*=min(1.,sk*1.6);
 /* soft sheen from the lanterns on glazed and metal things */
 reflectedLight.indirectSpecular+=la*uLc*material.specularColor*pow(1.-material.roughness,2.)*3.;}`;
const SSS=`
#if NUM_DIR_LIGHTS > 0
 {float b=saturate(-dot(geometryNormal,directLight.direction)),g=pow(saturate(dot(geometryViewDir,-directLight.direction)),5.);reflectedLight.directDiffuse+=uSSS*directLight.color*(b*.55+g*.3)*BRDF_Lambert(material.diffuseColor);}
#endif
`;
const GAIN=`outgoingLight*=mix(1.,uGain,smoothstep(.0,-2.6,vWp.y));`;
/* the cut face: soil layers, brick and wood from a mask of the real solids. Shown at a steady brightness at any exposure */
const CAPV=`varying vec3 vWp;void main(){vWp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const CAPF=`varying vec3 vWp;uniform sampler2D uMask,uBr,uNo;uniform vec4 uR;uniform float uLev,uExp,uPlain;
void main(){vec2 p=vWp.xy,u=(p-uR.xy)/uR.zw;vec4 m=texture2D(uMask,clamp(u,.004,.996));if(m.r<.5)discard;
 vec3 n1=texture2D(uNo,p*.021+vec2(.25,.85)).grb,n2=texture2D(uNo,p*.21).rgb,n3=texture2D(uNo,p*.8).rgb;float w=(n1.r-.5)*.7+(n2.r-.5)*.22,y=p.y+w*.5*step(p.y,-.3);
 vec3 fill=mix(vec3(.33,.245,.165),vec3(.43,.33,.22),n2.r);fill=mix(fill,vec3(.60,.46,.29),smoothstep(.64,.7,n2.g)*.55);fill=mix(fill,vec3(.20,.15,.11),smoothstep(.7,.78,n1.g+.1*n3.r)*.5);
 vec3 gyp=mix(vec3(.60,.50,.36),vec3(.74,.66,.52),smoothstep(.35,.7,n2.r));gyp=mix(gyp,vec3(.86,.82,.74),smoothstep(.66,.74,n2.g)*.7);
 vec3 has=mix(vec3(.55,.37,.20),vec3(.66,.47,.27),n2.g)*(.9+.2*texture2D(uNo,vec2(p.x*.03,p.y*.9)).r);
 vec3 sin_=mix(vec3(.20,.17,.15),vec3(.33,.29,.25),n3.g);
 vec3 tar=mix(vec3(.50,.39,.25),vec3(.62,.50,.34),texture2D(uNo,vec2(p.x*.05,p.y*.5)).g);vec3 zag=mix(vec3(.52,.44,.31),vec3(.60,.52,.39),n2.r);
 vec3 c=mix(fill,gyp,smoothstep(-6.95,-7.05,y));c=mix(c,has,smoothstep(-10.95,-11.05,y));c=mix(c,tar,smoothstep(-14.28,-14.34,y));c=mix(c,sin_,smoothstep(-13.98,-14.02,y)*smoothstep(-14.34,-14.28,y));c=mix(c,zag,smoothstep(-17.2,-17.4,y));
 c*=.86+.28*n3.b;
 vec3 br=texture2D(uBr,p/.96).rgb;br*=br;vec3 bk=br*vec3(.86,.60,.34)*1.15,wd=vec3(.34,.19,.10)*(.8+.5*n3.r),nb=vec3(.22,.185,.15)*(.92+.16*n2.r);nb*=.9+.1*step(.5,fract((p.x+p.y)*1.4));vec3 con=vec3(.56,.54,.50)*(.9+.2*n3.r);
 if(uPlain>.5){bk=vec3(.62,.46,.28);c=mix(vec3(.42,.32,.21),vec3(.55,.44,.30),step(y,-7.));}
 float g=m.g,b=m.b;c=mix(c,bk,smoothstep(.75,.95,g)*(1.-smoothstep(.2,.6,b)));c=mix(c,wd,smoothstep(.75,.95,b)*(1.-smoothstep(.15,.3,g)));float h=smoothstep(.3,.45,g)*(1.-smoothstep(.55,.7,g))*smoothstep(.3,.45,b);c=mix(c,nb,h);c=mix(c,con,smoothstep(.75,.95,g)*smoothstep(.75,.95,b));
 /* a dark rim where solid meets air, so the cut reads clearly */
 float e=smoothstep(.5,.72,m.r);c*=mix(.45,1.,e);gl_FragColor=vec4(c*uLev/uExp,1.);}`;
/* air threads: colour is temperature, the bright beads move with the flow */
const AIRV=`attribute float aT,aS,aR,aG;varying float vT,vS,vR,vG;varying vec3 vP;void main(){vT=aT;vS=aS;vR=aR;vG=aG;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const RAMP=`vec3 ramp(float t){t=clamp((t-24.)/22.,0.,1.);vec3 a=vec3(.05,.28,1.),b=vec3(.02,.78,.95),c=vec3(1.,.80,.18),d=vec3(1.,.13,.04);return t<.27?mix(a,b,t/.27):t<.5?mix(b,c,(t-.27)/.23):t<.72?mix(c,vec3(1.,.42,.05),(t-.5)/.22):mix(vec3(1.,.42,.05),vec3(1.,.05,.03),(t-.72)/.28);}`;
const AIRF=RAMP+`varying float vT,vS,vR,vG;varying vec3 vP;uniform float uT,uExp,uCut,uLev;uniform vec4 uW,uV;
void main(){if(vP.z>uCut)discard;int g=int(vG+.5);float w=g==0?uW.x:g==1?uW.y:g==2?uW.z:uW.w,v=g==0?uV.x:g==1?uV.y:g==2?uV.z:uV.w;if(w<.01)discard;float f=fract(vS*.42-v+vR),k=.20+1.25*smoothstep(.0,.62,f)*smoothstep(1.,.86,f);
 gl_FragColor=vec4(ramp(vT)*k*w*uLev/uExp,1.);}`;
const ZONEF=RAMP+`varying vec3 vWp;uniform float uTp,uA;void main(){gl_FragColor=vec4(ramp(uTp),uA);}`;
/* dust in the beam */
const DUSTV=`attribute float aS;varying vec3 vC;uniform vec3 uC,uB,uSc_,uSd;uniform float uT,uPx,uK,uCut;uniform sampler2D sM;uniform mat4 sX;
void main(){vec3 p=position*uB+vec3(sin(uT*.13+aS*40.)*.25,-uT*.02*(.4+aS)+sin(uT*.21+aS*90.)*.06,cos(uT*.11+aS*70.)*.25);p=uC+mod(p-uC+uB*.5,uB)-uB*.5;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 vec3 q=(sX*vec4(p,1.)).xyz;float d=dot(texture2D(sM,q.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.)),l=step(q.z-.0008,d);vec3 v=normalize(p-cameraPosition);vC=uSc_*l*(.35+1.6*pow(max(dot(v,uSd),0.),4.))*.16*step(p.z,uCut);
 float z=-mv.z;vC*=uK*smoothstep(.25,.7,z)*(.4+aS);gl_PointSize=clamp(uPx*(.0035+.004*aS)/z,1.2,uPx*.006);}`;
const DUSTF=`varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.1,r),1.);}`;
/* pool: mirror image of the sky and walls over blue tile, with ripples from the small fall */
const POOLV=`varying vec3 vWp;void main(){vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.);}`;
const POOLF=NOISE+`varying vec3 vWp;uniform sampler2D rT,sM;uniform mat4 tM,sX;uniform float uT,fR,uCut;uniform vec3 uSc_,uSky,uSd,uLc;uniform float uNight;
float H(vec2 p){float r=length(p-vec2(8.6,6.05));return sin(r*26.-uT*7.)*.0035*exp(-r*1.5)+(vn(vec3(p*5.,uT*.9))-.5)*.006+(vn(vec3(p*13.,uT*1.6))-.5)*.0018;}
void main(){if(vWp.z>uCut)discard;vec2 p=vWp.xz;float e=.02,h=H(p);vec3 n=normalize(vec3(-(H(p+vec2(e,0.))-h)/e,1.,-(H(p+vec2(0.,e))-h)/e)),V=normalize(cameraPosition-vWp);float fr=.02+.98*pow(1.-max(dot(V,n),0.),5.);
 vec4 c=sX*vec4(vWp,1.);float d=dot(texture2D(sM,c.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.)),l=step(c.z-.0008,d);
 vec2 g=p+n.xz*.3;vec2 t=abs(fract(g*8.)-.5);float j=smoothstep(.5,.46,max(t.x,t.y)),ca=pow(.5+.5*sin(vn(vec3(p*9.,uT*.8))*9.),5.);vec3 bed=vec3(.045,.16,.17)*(.6+.4*j)*(uSky*.5+uSc_*l*(.3+1.5*ca)+uLc*uNight*.05);
 vec4 r=tM*vec4(vWp,1.);vec2 u=r.xy/r.w+n.xz*.09;vec3 re=fR>.5?min(texture2D(rT,u).rgb,vec3(12.)):uSky*.25;vec3 R=reflect(-V,n);
 gl_FragColor=vec4(mix(bed,re,clamp(fr*1.3+.12,0.,1.))+uSc_*l*pow(max(dot(R,uSd),0.),600.)*40.,1.);}`;
/* half-resolution pass: light through the air in rgb, ambient occlusion in alpha */
const VOL=NOISE+`varying vec2 vUv;uniform sampler2D dT,sM;uniform mat4 iV,sX,uPM,iP;uniform vec3 cP,uSd,uSc_,uLc;uniform float fVol,fAO,uT,uCut,uGain,uD0,uD1,uNight,uDeep,uExp;uniform vec4 uGlow[NG];uniform vec2 px;
float lit(vec3 p){vec4 c=sX*vec4(p,1.);vec3 q=c.xyz/c.w;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float d=dot(texture2D(sM,q.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.));return step(q.z-.0008,d);}
vec3 vp(vec2 u){vec4 w=iP*vec4(vec3(u,texture2D(dT,u).r)*2.-1.,1.);return w.xyz/w.w;}
void main(){float z=texture2D(dT,vUv).r;vec4 w=iV*vec4(vec3(vUv,z)*2.-1.,1.);vec3 e=w.xyz/w.w,d=e-cP;float L=length(d);d/=L;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=vec3(0.);
 float s0=cP.z>uCut?max(0.,(uCut-cP.z)/min(d.z,-1e-4)):0.;
 if(fVol>.5&&L>s0){float S=min(L-s0,24.),ds=S/float(VN),ph=.3+1.9*pow(max(dot(d,uSd),0.),6.);
  if(uSc_.r>.01)for(int i=0;i<VN;i++){vec3 p=cP+d*(s0+ds*(float(i)+j));float u=smoothstep(-.3,-1.6,p.y),k=mix(uD0,uD1,u);if(k>0.&&p.y>-6.1)a+=min(lit(p),1.)*(.55+.9*vn(p*1.3+vec3(uT*.05,-uT*.04,0.)))*uSc_*ph*ds*k*mix(1.,uGain,u);}
  for(int i=0;i<NG;i++){vec3 c=uGlow[i].xyz;float pw=uGlow[i].w*(c.y<-.5?uDeep*uGain:uNight);if(pw<.001||c.z>uCut)continue;vec3 q=c-cP;float t0=dot(q,d),h=sqrt(max(dot(q,q)-t0*t0,.0030));a+=uLc*pw*.0075*(atan((L-t0)/h)-atan((s0-t0)/h))/h;}}
 float o=0.;if(fAO>.5&&z<.99999){vec3 p=vp(vUv),nx=vp(vUv+vec2(px.x,0.))-p,nx2=p-vp(vUv-vec2(px.x,0.)),ny=vp(vUv+vec2(0.,px.y))-p,ny2=p-vp(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(nx.z)<abs(nx2.z)?nx:nx2,abs(ny.z)<abs(ny2.z)?ny:ny2));
  float R=.45;vec2 sc=R*.5*vec2(uPM[0][0],uPM[1][1])/max(-p.z,.2);for(int i=0;i<AN;i++){float r=(float(i)+j)/float(AN),t=float(i)*2.4+j*6.283;vec3 v=vp(vUv+vec2(cos(t),sin(t))*r*sc)-p;float l=dot(v,v);o+=max(dot(v,n)-.012-.004*-p.z,0.)/(l+.012)*max(0.,1.-l/(R*R));}o=clamp(o*.42/float(AN)*1.6,0.,.8);}
 gl_FragColor=vec4(a,1.-o);}`;
/* lens */
const PRE=`varying vec2 vUv;uniform sampler2D t,v;uniform vec2 px;void main(){vec4 k=vec4(0.);for(int i=0;i<4;i++)k+=texture2D(v,vUv+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.9)*.25;gl_FragColor=vec4(texture2D(t,vUv).rgb*k.a+k.rgb,1.);}`;
const DOF=`varying vec2 vUv;uniform sampler2D t,dT;uniform mat4 iP;uniform vec2 px;uniform float uF,uK;
float vz(vec2 u){vec4 w=iP*vec4(vec3(u,texture2D(dT,u).r)*2.-1.,1.);return -w.z/w.w;}
float coc(float z){return clamp(uK*abs(1.-uF/z),0.,1.)*MAXR;}
void main(){float z0=vz(vUv),c0=coc(z0);vec3 s=min(texture2D(t,vUv).rgb,vec3(30.));float n=1.,r=RS,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
 for(float a=0.;a<400.;a+=2.39996){if(r>MAXR)break;vec2 u=vUv+vec2(cos(a+j),sin(a+j))*px*r;float z=vz(u),c=coc(z);if(z>z0)c=clamp(c,0.,c0*2.);float m=smoothstep(r-.5,r+.5,c);s+=mix(s/n,min(texture2D(t,u).rgb,vec3(30.)),m);n+=1.;r+=RS/r;}gl_FragColor=vec4(s/n,1.);}`;
/* post */
const QV=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first,uEx;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i==1||i==3)?-1.:1.);vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(60.));float k=i==0?2.:1.;
 if(first>.5){c*=uEx;float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,3.2,l);k/=1.+l*.12;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const UP_=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,vUv).rgb*4.;
 s+=2.*(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb);
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(s/16.,1.);}`;
const COMP=`varying vec2 vUv;uniform sampler2D t,b,v;uniform vec2 px;uniform float fBloom,fGrade,uExp,uT,uAsp;uniform vec3 uLo,uHi;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 k=vec4(0.);for(int i=0;i<4;i++)k+=texture2D(v,vUv+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.9)*.25;
 vec3 c=(texture2D(t,vUv).rgb*k.a+k.rgb)*uExp+texture2D(b,vUv).rgb*fBloom;
 if(fGrade>.5){vec2 q=(vUv-.5)*vec2(min(uAsp,1.),1.);c*=1.-dot(q,q)*.7;c=aces(c*.8);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uLo,uHi,smoothstep(0.,.55,l));c=mix(vec3(l),c,1.06);
  c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.02;}
 else c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`;
