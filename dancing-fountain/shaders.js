const HIST=`uniform sampler2D tA,tC,tB;uniform float uT,uHead,uH,uN;
vec4 hist(float j,float age){float h=uHead-age*40.,f=floor(h),u=(j+.5)/uN;return mix(texture2D(tA,vec2(u,(mod(f,uH)+.5)/uH)),texture2D(tA,vec2(u,(mod(f+1.,uH)+.5)/uH)),h-f);}
vec4 colr(float j){return texture2D(tC,vec2((j+.5)/uN,.5));}vec4 base(float j){return texture2D(tB,vec2((j+.5)/uN,.5));}
vec3 glow(vec3 c,float y){return c*(.34+1.25*exp(-y*.17));}`;
/* drops: every drop flies the real parabola from the speed and tilt its nozzle had when it left */
const DROPV=HIST+`attribute vec4 aR,aS;uniform float uPx,uClip;varying vec2 vQ;varying vec3 vC;varying float vA,vM;
void main(){float j=aR.x,L=base(j).w,k=aS.z;vec3 b=base(j).xyz,p,v;vec4 C=colr(j);float sz,al;vM=0.;vQ=position.xy*2.;
 if(k<.5){float a=mod(uT+aR.y*L,L);vec4 h=hist(j,a);float n=h.y,sp=.016+.03*aR.z*aR.z;vec3 w=h.xyz+vec3(aR.z-.5,(aS.x-.62)*.5,aR.w-.5)*n*sp*2.6;p=b+w*a-vec3(0.,4.905*a*a,0.);v=w-vec3(0.,9.81*a,0.);float q=a/L;
  p.xz+=vec2(sin(aR.z*40.+a*3.),cos(aR.w*40.+a*2.6))*.05*a*a;sz=mix(.022,.062,q)*(.55+.9*aS.x);al=step(b.y-.02,p.y)*step(aS.y,h.w)*smoothstep(.7,1.6,n)*(1.-.45*q);}
 else if(k<1.5){float tt=.5,a=mod(uT+aR.y*tt,tt),f=.3;vec4 h;for(int i=0;i<3;i++){h=hist(j,a+f);f=min(h.y/4.905,4.2);}h=hist(j,a+f);float s=clamp(h.y*.16,.3,2.2);p=b+vec3(h.x,0.,h.z)*f+vec3(aR.z-.5,0.,aR.w-.5)*.5;p.y=0.;v=vec3((aR.z-.5)*2.4,1.1+1.9*aS.x,(aR.w-.5)*2.4)*s*.75;p+=v*a-vec3(0.,4.905*a*a,0.);v.y-=9.81*a;sz=.034;al=step(0.,p.y)*h.w*smoothstep(1.5,4.,h.y)*(1.-a/tt);}
 else{float a=mod(uT+aR.y*L,L);vec4 h=hist(j,a);p=b+h.xyz*a*vec3(1.,1.,1.)-vec3(0.,4.905*a*a,0.);float q=a/L;p+=vec3(aR.z-.5,.3*aS.x,aR.w-.5)*(1.+3.*q)*.8+vec3(.5*a,0.,-.2*a);p.y=max(p.y,.2);v=vec3(0.);sz=(.5+1.5*q)*(.7+.6*aS.x);al=.035*smoothstep(.2,.5,q)*(1.-smoothstep(.8,1.,q))*h.w*smoothstep(3.,8.,h.y);vM=1.;}
 vec4 A=viewMatrix*vec4(p,1.);float d=max(-A.z,.1);vec4 P=projectionMatrix*A;
 if(al<.002||p.y<uClip||d<.3){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(vM>.5){A.xy+=position.xy*2.*sz;gl_Position=projectionMatrix*A;}
 else{vec3 vv=(viewMatrix*vec4(v,0.)).xyz;vec2 m=vv.xy*.022;float l=length(m);vec2 t=l>1e-4?m/l:vec2(0.,1.),o=vec2(-t.y,t.x);float px=sz*uPx/d,w=sz;if(px<1.3){w=sz*1.3/px;al*=px/1.3;}A.xy+=o*position.x*2.*w+t*position.y*2.*(w+l);gl_Position=projectionMatrix*A;al*=w/(w+l*.55);}
 vC=(glow(C.rgb,p.y-b.y)*C.a+vec3(.02,.025,.035));vA=al;}`;
const DROPF=`varying vec2 vQ;varying vec3 vC;varying float vA,vM;uniform float uGain;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(vC*vA*uGain*(vM>.5?k*k*k:k*k*1.5),1.);}`;
/* the solid stream near the nozzle */
const RIBV=HIST+`attribute float aJ;uniform float uClip;varying vec2 vQ;varying vec3 vC;varying float vA;
void main(){float j=aJ,L=base(j).w,y=position.y+.5,a=y*L*.72;vec4 h=hist(j,a);vec3 b=base(j).xyz,p=b+h.xyz*a-vec3(0.,4.905*a*a,0.),v=h.xyz-vec3(0.,9.81*a,0.);if(length(v)<.3)v.x+=.3;vec3 s=normalize(cross(v,cameraPosition-p));
 float w=.05+.2*y+.02*h.y*y;p+=s*position.x*w*2.;vA=h.w*smoothstep(1.,3.,h.y)*(1.-smoothstep(.3,1.,y))*step(b.y-.05,p.y)*step(uClip,p.y+.02);vQ=vec2(position.x*2.,a*9.-uT*9.);vec4 C=colr(j);vC=glow(C.rgb,p.y-b.y)*C.a;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const RIBF=`varying vec2 vQ;varying vec3 vC;varying float vA;uniform float uGain;void main(){float r=abs(vQ.x),k=exp(-r*r*7.)*(1.-r),s=.72+.28*sin(vQ.y*3.+sin(vQ.x*5.+vQ.y)*1.6);gl_FragColor=vec4(vC*k*s*vA*uGain,1.);}`;
/* top-down map of the coloured light the fountain throws around */
const LMV=HIST+`attribute float aJ;uniform vec4 uBox;varying vec2 vQ;varying vec3 vC;void main(){vec4 h=hist(aJ,.02),h2=hist(aJ,.5),b=base(aJ),C=colr(aJ);float e=(h.w*h.y+h2.w*h2.y)*.5;vC=C.rgb*C.a*(.008+e*.0135);vQ=position.xy*2.;vec2 p=b.xz+h2.xz*.5+position.xy*2.*(13.+e*.5);gl_Position=vec4((p-uBox.xy)/uBox.zw*2.-1.,0.,1.);}`;
const LMF=`varying vec2 vQ;varying vec3 vC;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vC*(1./(1.+r*14.)-.0667)*1.07,1.);}`;
const LMU=`uniform sampler2D uLM;uniform vec4 uBox;vec3 lm(vec2 p){return texture2D(uLM,clamp((p-uBox.xy)/uBox.zw,.01,.99)).rgb;}`;
/* night lighting shared by everything solid: fountain colours and the lanterns */
const ENVP=LMU+`uniform vec3 uLan[NL];uniform float uLanK,uFK,uClip,fRefl;uniform sampler2D rT;uniform mat4 tM;varying vec3 vWp,vGN;`;
const ENVL=`{vec3 n=normalize(vGN);if(!gl_FrontFacing)n=-n;vec3 q=vec3(clamp(vWp.x,-15.,15.)*.75,4.5,0.)-vWp;float dd=length(q);q/=dd;vec3 c=lm(vWp.xz*vec2(.86,.72));float w=.3+.7*max(0.,dot(n,q));vec3 add=c*w*uFK;
 for(int i=0;i<NL;i++){vec3 l=uLan[i]-vWp;float d2=dot(l,l);add+=vec3(1.,.55,.2)*uLanK*(.25+.75*max(0.,dot(n,l)/sqrt(d2)))/(1.+d2*.9);}
 reflectedLight.indirectDiffuse+=add*material.diffuseColor;}`;
const ENVR=`if(fRefl>.5&&vGN.y>.7){vec2 j=(normal.xy-normalize(vNormal).xy);vec4 r=tM*vec4(vWp,1.);vec2 u=r.xy/r.w+j*.05;vec3 V=normalize(cameraPosition-vWp);float fr=.03+.6*pow(1.-max(V.y,0.),4.);vec3 R=vec3(0.);float h0=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<5;i++){float a=(float(i)+h0)/5.-.5;R+=min(texture2D(rT,u+vec2(a*.006,a*.075*(.4+roughnessFactor))).rgb,vec3(3.))*.2;}outgoingLight+=R*fr*(1.-roughnessFactor*.55)*WET*(1.-smoothstep(21.,36.,vWp.z)*.85);}`;
const LAKEV=`varying vec3 vWp;varying vec4 vS;uniform mat4 tM;void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;vS=tM*w;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LAKEF=LMU+`varying vec3 vWp;varying vec4 vS;uniform sampler2D rT,tN;uniform float uT,fRefl,fPbr;uniform vec3 uLan[NL];
void main(){vec2 p=vWp.xz;vec3 L=lm(p);float e=clamp(dot(L,vec3(.33))*1.1,0.,1.),d=distance(cameraPosition,vWp);
 vec2 n=(texture2D(tN,p*.11+uT*vec2(.011,.016)).xy+texture2D(tN,p*.27-uT*vec2(.03,.019)).xy+texture2D(tN,p*.73+uT*vec2(-.05,.07)).xy*(.5+e)*exp(-d*.03)-vec2(1.+.5*(.5+e)*exp(-d*.03)))*2.;if(fPbr<.5)n*=0.;
 float k=(.045+.16*e)*(.35+.65*exp(-d*.022));vec3 N=normalize(vec3(n.x*k,1.,n.y*k)),V=normalize(cameraPosition-vWp);float c=max(dot(N,V),0.),F=.025+.975*pow(1.-c,4.2);
 vec2 u=vS.xy/vS.w;vec3 R=fRefl>.5?vec3(0.):vec3(.012,.016,.035);if(fRefl>.5){vec2 o=vec2(N.x,N.z)*vec2(.16,.55)/(1.+d*.012);R=texture2D(rT,u+o).rgb*.6+texture2D(rT,u+o*1.7+vec2(0.,.006)).rgb*.25+texture2D(rT,u+o*.4).rgb*.15;}
 vec3 w=vec3(.002,.008,.016)+L*(.13+.16*(1.-c))*vec3(.9,1.,1.1);float sp=pow(max(0.,N.x*.6+N.z*.5),3.)*e;
 gl_FragColor=vec4(mix(w,R,clamp(F*1.25+.06,0.,.95))+L*sp*.3,1.);}`;
const SKYV=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
const SKYF=`varying vec3 vD;uniform float uT;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(vec3(.020,.020,.044),vec3(.003,.006,.019),pow(y,.4));c+=vec3(.10,.050,.030)*exp(-y*9.)*.55;
 vec3 m=normalize(vec3(-.40,.33,-.86));float a=dot(d,m);c+=vec3(.9,.92,1.)*smoothstep(.99955,.9997,a)*2.2*(.75+.25*n3(d*60.))+vec3(.10,.12,.17)*(pow(max(a,0.),260.)*.9+pow(max(a,0.),18.)*.12);
 float cl=smoothstep(.5,.86,n3(d*vec3(3.,9.,3.)+uT*.01)*.65+n3(d*vec3(8.,22.,8.))*.35);c=mix(c,c*1.3+vec3(.012,.012,.02)*(1.+6.*pow(max(a,0.),10.)),cl*.7*smoothstep(0.,.2,y));
 vec3 g=d*150.,i=floor(g);float s=h(i);if(s>.985&&y>.03)c+=vec3(.8,.9,1.)*smoothstep(.16,.02,length(fract(g)-.5))*(s-.985)*40.*(.6+.4*sin(uT*2.+s*900.))*smoothstep(.03,.3,y)*(1.-cl*.8);gl_FragColor=vec4(c,1.);}`;
const CITYV=`attribute vec3 aC;varying vec3 vP,vN,vW;varying vec3 vI;void main(){vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(instanceMatrix)*normal;vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=position*s;vI=aC;gl_Position=projectionMatrix*viewMatrix*w;}`;
const CITYF=LMU+`varying vec3 vP,vN,vW,vI;uniform float uT;uniform vec3 uBeat;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 n=normalize(vN),c=vec3(.010,.012,.022)*(1.+.6*n.z);if(abs(n.y)<.5){vec2 q=vec2(abs(n.x)>.5?vP.z:vP.x,vP.y)/vec2(2.3,3.3)+200.,i=floor(q),f=fract(q);float r=h2(i+floor(vI.x*997.+.5)),on=step(.66+.2*vI.y,r),w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.82);
  float tw=step(.985,h2(i+floor(uT*.35+r*9.)));vec3 k=mix(vec3(1.,.62,.28),mix(vec3(1.,.85,.65),vec3(.55,.75,1.),step(.8,h2(i.yx+3.))),step(.45,h2(i+7.)));c+=k*w*abs(on-tw*.6)*(.05+.42*h2(i+5.)*h2(i+5.));
  float e=vI.z;if(e>.5){float top=smoothstep(.5,.1,abs(vP.y-e));c+=uBeat*top*1.6;}}
 c=mix(c,vec3(.040,.030,.050),clamp((length(vW)-90.)/240.,0.,.8)*(.45+.55*exp(-vW.y*.03)));gl_FragColor=vec4(c,1.);}`;
const QV=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
/* coloured light in the wet air over the lake, marched at half size */
const VOL=LMU+`varying vec2 vUv;uniform sampler2D dT;uniform mat4 iV;uniform vec3 cP;uniform float uT,uDen;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float z=texture2D(dT,vUv).r;vec4 w=iV*vec4(vec3(vUv,z)*2.-1.,1.);vec3 e=w.xyz/w.w,d=e-cP;float L=length(d);d/=L;vec3 b0=(vec3(-24.,0.,-12.)-cP)/d,b1=(vec3(24.,20.,11.)-cP)/d,mn=min(b0,b1),mx=max(b0,b1);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,L));vec3 a=vec3(0.);
 if(t1>t0){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),s=(t1-t0)/float(VN);for(int i=0;i<VN;i++){vec3 p=cP+d*(t0+s*(float(i)+j));float k=exp(-p.y*.2)*(.35+1.1*n3(p*.34+vec3(uT*.16,-uT*.1,0.)));a+=lm(p.xz)*k*s;}a*=uDen;}gl_FragColor=vec4(a,1.);}`;
const DOWN=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first,uEx;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i==1||i==3)?-1.:1.);vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.));float k=i==0?2.:1.;
 if(first>.5){c*=uEx;float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,2.4,l);k/=1.+l*.12;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const UP_=`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,vUv).rgb*4.;
 s+=2.*(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb);
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(s/16.,1.);}`;
const COMP=`varying vec2 vUv;uniform sampler2D t,b,v;uniform vec2 px;uniform float fBloom,fGrade,uExp,uT,uAsp;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 k=vec3(0.);for(int i=0;i<4;i++)k+=texture2D(v,vUv+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.9).rgb*.25;
 vec3 c=(texture2D(t,vUv).rgb+k)*uExp+texture2D(b,vUv).rgb*fBloom;
 if(fGrade>.5){vec2 q=(vUv-.5)*vec2(min(uAsp,1.),1.);c*=1.-dot(q,q)*.6;float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),smoothstep(2.,14.,m)*.55);c=aces(c*.85);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(.9,.98,1.12),vec3(1.04,1.,.95),smoothstep(0.,.5,l));
  c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.2);c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.018;}
 else c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`;
