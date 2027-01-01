/* Shaders. Everything outputs linear HDR; COMP does the final grade. */
const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
/* sky: day, dusk and night from the sun's real height */
const SKYV=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
const SKYF=NOISE+`varying vec3 vD;uniform vec3 uSun;uniform float uT,uDim,uDisk;
void main(){vec3 d=normalize(vD);float e=uSun.y,h=max(d.y,0.),day=smoothstep(-.06,.28,e),dusk=exp(-pow((e+.03)/.15,2.)),s=dot(d,uSun)*.5+.5;
 vec3 zen=mix(vec3(.007,.013,.036),vec3(.13,.24,.46),day),hor=mix(vec3(.022,.034,.075),vec3(.56,.64,.74),day);
 vec3 c=mix(hor,zen,pow(h,.45));c+=dusk*(vec3(1.35,.42,.12)*pow(s,4.)*exp(-h*5.)+vec3(.30,.13,.22)*exp(-h*3.)*(.35+.65*s));
 vec2 p=d.xz/(d.y+.16);float n=fbm(vec3(p*.9,uT*.008)),k=smoothstep(.47,.78,n)*smoothstep(.02,.25,d.y);
 vec3 cc=mix(vec3(.02,.026,.045),vec3(1.05),day)+dusk*vec3(1.1,.36,.20)*pow(s,2.);c=mix(c,cc,k*.62);
 if(uDisk>.5){c+=vec3(30.,22.,13.)*smoothstep(.99985,.99995,dot(d,uSun))*step(0.,d.y)*(1.-k*.8);c+=vec3(1.,.62,.3)*pow(max(dot(d,uSun),0.),180.)*.9*step(-.08,e);
  vec3 g=d*120.,gi=floor(g);float sh=h13(gi),st=step(.982,sh)*smoothstep(.16,.03,length(fract(g)-.5+(vec3(h13(gi+7.),h13(gi+3.),h13(gi+5.))-.5)*.5))*(1.-day)*(1.-dusk*.8)*(1.-k);c+=st*vec3(.8,.9,1.)*(.4+60.*(sh-.982))*smoothstep(.03,.25,d.y);}
 c=mix(mix(vec3(.10,.09,.08)*.12,vec3(.34,.29,.22),day),c,smoothstep(-.06,.01,d.y));gl_FragColor=vec4(c*uDim,1.);}`;
/* room lighting: a map of the plan tells every point which room it is in, so a lamp never leaks through a wall */
const RL_MAIN=`{vec3 gn=normalize(vGN);if(!gl_FrontFacing)gn=-gn;vec3 q=vL+gn*.09;float fl=step(3.25,q.y),ins=step(0.,q.x)*step(q.x,19.)*step(0.,-q.z)*step(-q.z,20.)*step(q.y,6.5)*(1.-step(5.9,vL.y)*step(.5,gn.y));bool indoor=false;
 if(ins>.5){vec2 uv=vec2((clamp(q.x,.03,18.97)/19.+fl)*.5,-q.z/20.);vec4 A=texture2D(mA,uv),C=texture2D(mC,uv);/* the toilet under the stairs has its own lamp */if(fl<.5&&q.x>2.05&&q.x<5.&&-q.z>13.5&&-q.z<14.75&&q.y<1.27+max(0.,q.x-3.02)*.7)A=vec4(4.6,14.13,4.,2.05);/* open air above the low bathroom and toilet roofs */if(fl<.5&&q.y>2.1&&((q.x>6.3&&q.x<8.7&&-q.z>17.34)||(q.y>2.38&&((q.x>7.66&&q.x<9.18&&-q.z<1.17)||(q.x>17.5&&-q.z>13.7&&-q.z<17.2))))){C=vec4(.8,0.,C.b,0.);A.z=0.;}float ind=step(.5,C.g);indoor=ind>.5;float yl=q.y-fl*3.3,up=abs(gn.y);
  float ao=mix(1.-1.5*max(C.b-.40,0.),1.-1.05*C.b,up)*(1.-.34*(1.-up)*(exp(-max(yl,0.)*4.5)+exp(-max(3.1-yl,0.)*4.5)));
  bool bk=uBake>.5&&indoor;float ct=gn.y>.5&&yl<.14?1.-(uBake>.5?.5:.72)*C.a:1.;ao=mix(mix(1.,ao,.4),ao,ind*(bk?.45:1.))*ct;float sk=mix(ct,C.r*ao,ind);vec3 gi=vec3(0.);
  if(bk){vec3 pc=(vL+gn*.14)*vec3(1.,1.,-1.)/vec3(19.,6.4,20.);vec4 p=texture(bP,pc),pd=texture(bD,pc);vec2 ps=texture(bS,pc).rg;p*=p;gi=p.rgb*uBs*max(0.,1.+2.*dot(pd.rgb*2.-1.,gn));vec3 sd=vec3(pd.a,ps)*2.-1.;float se=p.a*max(0.,1.+2.*dot(sd,gn));sk=se*ao;
#ifdef USE_ENVMAP
   reflectedLight.indirectDiffuse=se*ao*1.35*getIBLIrradiance(normalize((viewMatrix*vec4(sd+vec3(0.,.55,0.),0.)).xyz))*BRDF_Lambert(material.diffuseColor);
#endif
  }else reflectedLight.indirectDiffuse*=sk;
  reflectedLight.indirectSpecular*=mix(1.,.06+.6*min(sk,1.),ind);
  float lv=mix(uOut,uIn,ind)*A.z;if(lv>0.){vec3 l=vec3(A.x,A.w,-A.y)-vL;float d2=dot(l,l);l/=sqrt(d2);vec3 vl=normalize((viewMatrix*vec4(l,0.)).xyz);float nl=saturate(dot(geometryNormal,vl)),n0=nl;float vs=uBake>.5?texture(bV,(vL+gn*.07)*vec3(1.,1.,-1.)/vec3(19.,6.4375,20.)).r:1.;
#ifdef TR
   nl+=fSSS*.5*saturate(-dot(geometryNormal,vl));
#endif
   vec3 rad=uLc*lv*vs*nl/(d2+.5)*(bk?mix(1.,ao,.5):mix(1.,ao,.6));
   reflectedLight.directDiffuse+=rad*BRDF_Lambert(material.diffuseColor);if(n0>0.)reflectedLight.directSpecular+=rad*n0/nl*BRDF_GGX(vl,geometryViewDir,geometryNormal,material)*.6;
   if(bk)reflectedLight.indirectDiffuse+=gi*uLc*uIn*ao*material.diffuseColor;else reflectedLight.indirectDiffuse+=uLc*vec3(1.,.95,.88)*lv*mix(.02,.075,ind)*ao*BRDF_Lambert(material.diffuseColor);}}
 /* street lamp: blocked by the front fence */
 if(!indoor&&uOut>.01){vec3 L0=vec3(20.1,5.6,3.4),l=L0-vL;bool bh=vL.z<-.2&&vL.x<18.98;float t=bh?(-.1-vL.z)/(L0.z-vL.z):1.,sh=bh?smoothstep(2.2,2.35,mix(vL.y,L0.y,t)):1.;float d2=dot(l,l);l/=sqrt(d2);vec3 vl=normalize((viewMatrix*vec4(l,0.)).xyz);float nl=saturate(dot(geometryNormal,vl))*sh;vec3 rad=vec3(1.,.70,.40)*uOut*nl*75./(d2+2.)*smoothstep(24.,10.,sqrt(d2));reflectedLight.directDiffuse+=rad*BRDF_Lambert(material.diffuseColor);reflectedLight.directSpecular+=rad*BRDF_GGX(vl,geometryViewDir,geometryNormal,material);}}`;
/* thin leaves and cloth: sunlight that enters the far side and leaves on this one */
const TR_MAIN=`
#if NUM_DIR_LIGHTS > 0
 {float b=saturate(-dot(geometryNormal,directLight.direction)),g=pow(saturate(dot(geometryViewDir,-directLight.direction)),5.);reflectedLight.directDiffuse+=fSSS*directLight.color*(b*.62+g*.35)*BRDF_Lambert(material.diffuseColor*TR);}
#endif
`;
/* dust: each grain asks the sun's shadow map and the room's lamp map whether it is lit */
const DUSTV=`precision highp sampler3D;attribute float aS;varying vec3 vC;uniform vec3 uC,uB,uSc,uSd,uLc;uniform float uT,uPx,uIn,uK,uBake,uLk;uniform sampler2D sM,mA,mC;uniform mat4 sX;uniform highp sampler3D bV;
void main(){vec3 p=position*uB+vec3(sin(uT*.13+aS*40.)*.25,-uT*.018*(.4+aS)+sin(uT*.21+aS*90.)*.06,cos(uT*.11+aS*70.)*.25);p=uC+mod(p-uC+uB*.5,uB)-uB*.5;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 vec3 q=(sX*vec4(p,1.)).xyz;float d=dot(texture2D(sM,q.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.)),l=all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xy,vec2(1.)))?step(q.z-.0006,d):0.;
 vec3 v=normalize(p-cameraPosition);float ph=.35+1.9*pow(max(dot(v,uSd),0.),4.);vC=uSc*l*ph*.16;
 if(p.x>0.&&p.x<19.&&p.z<0.&&p.z>-20.&&p.y>0.&&p.y<6.4){float f=step(3.25,p.y);vec2 u=vec2((p.x/19.+f)*.5,-p.z/20.);vec4 A=texture2D(mA,u);float ind=step(.5,texture2D(mC,u).g);vec3 r=vec3(A.x,A.w,-A.y)-p;float vs=uBake>.5?texture(bV,p*vec3(1.,1.,-1.)/vec3(19.,6.4375,20.)).r:1.;vC+=uLc*min(A.z*mix(uLk*.35,uIn,ind)*vs*.012/(dot(r,r)+.5),.07);}
 float z=-mv.z;vC*=uK*smoothstep(.25,.7,z)*smoothstep(.5,.3,max(max(abs(p.x-uC.x)/uB.x,abs(p.y-uC.y)/uB.y),abs(p.z-uC.z)/uB.z))*(.4+aS);gl_PointSize=clamp(uPx*(.0035+.004*aS)/z,1.3,uPx*.006);}`;
const DUSTF=`varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.1,r),1.);}`;
/* camera lens: blur grows with distance from the focused point */
const PRE=`varying vec2 vUv;uniform sampler2D t,v;uniform vec2 px;void main(){vec4 k=vec4(0.);for(int i=0;i<4;i++)k+=texture2D(v,vUv+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.9)*.25;gl_FragColor=vec4(texture2D(t,vUv).rgb*k.a+k.rgb,1.);}`;
const DOF=`varying vec2 vUv;uniform sampler2D t,dT;uniform mat4 iP;uniform vec2 px;uniform float uF,uK;
float vz(vec2 u){vec4 w=iP*vec4(vec3(u,texture2D(dT,u).r)*2.-1.,1.);return -w.z/w.w;}
float coc(float z){return clamp(uK*abs(1.-uF/z),0.,1.)*MAXR;}
void main(){float z0=vz(vUv),c0=coc(z0);vec3 s=min(texture2D(t,vUv).rgb,vec3(30.));float n=1.,r=RS,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
 for(float a=0.;a<400.;a+=2.39996){if(r>MAXR)break;vec2 u=vUv+vec2(cos(a+j),sin(a+j))*px*r;float z=vz(u),c=coc(z);if(z>z0)c=clamp(c,0.,c0*2.);float m=smoothstep(r-.5,r+.5,c);s+=mix(s/n,min(texture2D(t,u).rgb,vec3(30.)),m);n+=1.;r+=RS/r;}gl_FragColor=vec4(s/n,1.);}`;
/* polished and wet floors: planar reflection */
const RF_PARS=`uniform sampler2D rT;uniform mat4 tM;uniform float uMY,fRefl,uWet;varying vec3 vWp;`;
const RF_MAIN=`if(fRefl>.5&&abs(vWp.y-uMY)<.075&&vGN.y>.5){vec4 r=tM*vec4(vWp,1.);vec2 u=r.xy/r.w+(normal.xy-normalize(vNormal).xy)*.035;vec3 V=normalize(cameraPosition-vWp);float fr=.04+.96*pow(1.-saturate(V.y),5.),ro=roughnessFactor,b=.0015+ro*.022;vec3 q=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.785,k=i<4?.45:1.;q+=min(texture2D(rT,u+vec2(cos(a),sin(a)*1.7)*b*k).rgb,vec3(9.));}outgoingLight+=q/8.*(fr*1.15+.075)*mix(1.,.12,smoothstep(.12,.75,ro));}`;
/* half-resolution pass: light through the air (marched against the sun's shadow map) in rgb, ambient occlusion in alpha */
const VOL=NOISE+`varying vec2 vUv;uniform sampler2D dT,sM;uniform mat4 iV,sX,uVM,uPM,iP;uniform vec3 cP,uSd,uSc,uLc;uniform float fVol,fAO,uDen,uT,uGl;uniform vec4 uGlow[NG];uniform vec2 px;
float lit(vec3 p){vec4 c=sX*vec4(p,1.);vec3 q=c.xyz/c.w;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float d=dot(texture2D(sM,q.xy),(255./256.)/vec4(256.*256.*256.,256.*256.,256.,1.));return step(q.z-.0008,d);}
vec3 vp(vec2 u){vec4 w=iP*vec4(vec3(u,texture2D(dT,u).r)*2.-1.,1.);return w.xyz/w.w;}
void main(){float z=texture2D(dT,vUv).r;vec4 w=iV*vec4(vec3(vUv,z)*2.-1.,1.);vec3 e=w.xyz/w.w,d=e-cP;float L=length(d);d/=L;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=vec3(0.);
 if(fVol>.5){float S=min(L,38.),ds=S/float(VN),ph=.25+2.2*pow(max(dot(d,uSd),0.),6.);
  if(uSc.r>.01)for(int i=0;i<VN;i++){vec3 p=cP+d*ds*(float(i)+j);a+=lit(p)*(.6+.8*vn(p*1.1+vec3(uT*.05,-uT*.03,0.)))*uSc*ph*ds*uDen;}
  if(uGl>.01)for(int i=0;i<NG;i++){vec3 q=uGlow[i].xyz-cP;float t0=dot(q,d),h=sqrt(max(dot(q,q)-t0*t0,.0025));a+=uLc*uGlow[i].w*uGl*(atan((L-t0)/h)-atan(-t0/h))/h*uDen*1.6;}}
 float o=0.;if(fAO>.5&&z<.99999){vec3 p=vp(vUv),nx=vp(vUv+vec2(px.x,0.))-p,nx2=p-vp(vUv-vec2(px.x,0.)),ny=vp(vUv+vec2(0.,px.y))-p,ny2=p-vp(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(nx.z)<abs(nx2.z)?nx:nx2,abs(ny.z)<abs(ny2.z)?ny:ny2));
  float R=.42;vec2 sc=R*.5*vec2(uPM[0][0],uPM[1][1])/max(-p.z,.2);for(int i=0;i<AN;i++){float r=(float(i)+j)/float(AN),t=float(i)*2.4+j*6.283;vec3 v=vp(vUv+vec2(cos(t),sin(t))*r*sc)-p;float l=dot(v,v);o+=max(dot(v,n)-.012-.004*-p.z,0.)/(l+.012)*max(0.,1.-l/(R*R));}o=clamp(o*.42/float(AN)*1.6,0.,.85);}
 gl_FragColor=vec4(a,1.-o);}`;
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
