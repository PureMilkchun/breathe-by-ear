const wind=(()=>{let epoch=1;const pigments=files,artKeys={Ca:"15",Cb:"24",Cc:"41",Ea:"51",Eb:"15",Ec:"33"};
const clamp=q=>Math.max(0,Math.min(1,q)),ease=q=>clamp(q)**2*(3-2*clamp(q)),swell=q=>clamp(q)**2*(.79*(6-8*clamp(q)+3*clamp(q)**2)+.21*(2-clamp(q)));
const sources={"common": "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n\nuniform float phaseT;\n\nconst float pi = 3.14159265359, tau=6.28318530718;\nuniform float t;\nuniform float size;\nuniform float test;\nfloat sat(float a){return clamp(a,0.,1.);}\nfloat ease(float x){x=sat(x);return x*x*(3.-2.*x);}\nfloat ramp(float a,float b,float v){return ease((v-a)/(b-a));}\nfloat sq(float x){return x*x;}\nfloat ga(float v){return exp(-v*v);}\nfloat bell(float a,float b,float c,float d,float x){return ramp(a,b,x)*ramp(d,c,x);}\n// Integrated asymmetric velocity. Units in seconds. Pressure travels along the cloth after onset.\nuniform float strain;\nfloat drift(){return phaseT*tau*.1;}\nuniform sampler2D pressureMap;\nuniform vec4 envelope;\nuniform float lipFactor;\nvec4 channel(float riseLag,float blowLag){\n vec2 st=clamp(vec2(blowLag,riseLag),0.,1.)*48.;\n #ifdef MANUAL_BILERP\n ivec2 lo=ivec2(st),hi=min(lo+ivec2(1),ivec2(48));\n vec2 f=fract(st);\n return mix(mix(texelFetch(pressureMap,lo,0),texelFetch(pressureMap,ivec2(hi.x,lo.y),0),f.x),\n mix(texelFetch(pressureMap,ivec2(lo.x,hi.y),0),texelFetch(pressureMap,hi,0),f.x),f.y);\n #else\n return textureLod(pressureMap,(st+.5)/49.,0.);\n #endif\n}\nfloat loaded(float a,float b){return channel(a,b).r;}\nfloat volume(float z){return loaded(.12,.016);}\nfloat push(float d){return channel(0.,d).g;}\nfloat exhaust(float d){return channel(0.,d).a;}\nvec2 limitTravel(){return envelope.xy;}\nfloat spin(){return 1.58*volume(t)+.64*push(.03);}\n\nfloat frac1(float p) {\n    p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);\n}\nfloat hash(vec2 p){\n vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));\n h+=dot(h,h.yzx+19.19);\n return fract((h.x+h.y)*h.z);\n}\nfloat hash3(vec3 p){\n vec3 h=fract(p*vec3(.1031,.11369,.13787));\n h+=dot(h,h.yzx+19.19);\n return fract((h.x+h.y)*h.z);\n}\nfloat noise(vec2 p){\n vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);\n}\nfloat noise3(vec3 p){\n vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),\n mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);\n}\nmat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}\nfloat fbm(vec2 uv){\n float f=0.,w=.52;\n for(int i=0;i<6;i++){f+=w*noise(uv);uv=mat2(1.67,1.21,-1.21,1.67)*uv+2.37;w*=.49;}\n return f;\n}\nfloat fb3(vec3 q){\n float f=0.,w=.52;\n for(int i=0;i<5;i++){f+=w*noise3(q);q=2.035*q.yzx+vec3(8.23,2.,127.4);w*=.49;}\n return f;\n}\nvec3 tilt(vec3 p,float a){p.yz=rot(a)*p.yz;return p;}\nfloat len2(vec2 p){return dot(p,p);}\n", "quad": "out vec2 v;\nvoid main(){\n vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);\n v=q*2.-1.;gl_Position=vec4(v,0.,1.);\n}", "screen": "in vec2 v;\nlayout(location=0) out vec4 result;\nuniform sampler2D tex;\nuniform sampler2D aux;\nuniform sampler2D extra;\nuniform sampler2D zbuf;\nvec4 fetch(vec2 p,float lod){return textureLod(tex,p*.5+.5,lod);}\n", "sheet": "in vec2 uv;\nout vec3 pos;\nout vec2 st;\nout vec3 normal;\nout vec3 detail;\n", "material": "in vec3 pos;\nin vec2 st;\nin vec3 normal;\nin vec3 detail;\nlayout(location=0) out vec4 outc;\n", "shapes": {"A": ["", "", "vec3 body(vec2 a,out vec3 extra){\n float u=a.x,w=a.y;\n float wide=pow(max(.00001,1.-u*u*u*u),.49);\n float dist=w*wide;\n // A laminated surface opens from its foot. A release starts at its crest and reaches the foot last.\n float layer=.5+.5*w;\n float b=volume(t);\n float lag=.43*layer+.15*abs(u);\n float delay=.35*(1.-layer)+.18*abs(u-.18);\n float ff=loaded(lag,delay);\n float ex=push(delay);\n float drop=exhaust(delay);\n float T=1.86*ff+.38*ex;\n float x=u*(.738+.115*b)*(.97+.057*w)+.068*dist-.056*ff;\n float z=-dist*(.381+.192*ff)+.079*sin(3.*u+.78*T)*(.66+.26*b);\n float loc=u+.189*dist-.108*w*w;\n float ridge=cos(3.63*loc-1.26*ff+1.38-.55*dist-.25*w+.26*ex);\n float hill=ga((u-.29+.24*dist)/.62);\n float hollow=ga((loc-.23+.49*drop-.17*w)/.429);\n float y=(.101+.134*ff)*ridge\n   +(.076+.183*ff)*hill*(1.-dist*dist*.52)\n   -.115+.066*dist+.191*ff-.119*ex*hollow;\n y+=.028*ex*sin(4.58*u-1.35*dist-1.7*drop)-.011*ex;\n z+=.11*hollow*ex-.08*hill;\n float phase=layer*tau*21.+1.4*cos(u*2.14+T)*sin(2.75*w)+1.3*u*w+.41*sin(drift()*2.+3.68*u+.95*w);\n float ripple=.50+.50*sin(3.15*u-1.55*w-.28-T);\n float amp=wide*(.60+.31*ripple+.18*ff)*(.012+.018*ff+.009*ex);\n y+=amp*(cos(phase)+.18*cos(phase*2.));\n z+=amp*.37*sin(phase);\n float wind=drift();\n y+=.014*cos(4.83*u+wind*2.+1.74*w)+.008*sin(6.27*dist-3.*wind+2.33*u)+strain*.73;\n z+=.012*sin(wind*2.+4.12*u-.66*dist);\n extra=vec3(cos(phase),ff,ex);\n vec3 r=tilt(vec3(x,y,z),.57);\n r.xy=rot(.026-.073*ff)*r.xy;\n vec2 travel=limitTravel();\n // The crown stretches more than the anchored bottom ribs.\n float sink=travel.y*(1.+.063*lipFactor);\n r.y+=(.108*travel.x-.176*sink)*(.39+.61*ramp(-.96,.94,w))*(1.-.35*u*u);\n return r;\n}\n\nvoid main(){\n vec3 other;\n pos=body(uv,detail);st=uv;\n vec2 d=vec2(.00015,0.);\n vec3 du=body(uv+d,other)-body(uv-d,other);\n vec3 dv=body(uv+d.yx,other)-body(uv-d.yx,other);\n normal=normalize(cross(du,dv));\n gl_Position=vec4(pos.xy,-pos.z*.62,1.);\n}\n", "void main(){\n vec3 n=normalize(normal);\n float facing=gl_FrontFacing?1.:-1.;\n n*=facing;\n float b=detail.y;\n float l=dot(n,normalize(vec3(-.46,.84,.33)));\n float k=dot(n,normalize(vec3(.70,.25,.55)));\n float rib=detail.x*.5+.5;\n float rim=pow(1.-max(.0,n.z),2.);\n float light=.12+.23*l+.10*k+.52*rib+.17*rim+.065*b;\n light+=.05*pow(sat(-l),3.);\n float inside=ramp(-.58,.82,st.y+.20*sin(3.*st.x));\n vec3 glaze=mix(vec3(.126,.34,.40),vec3(.51,.635,.65),inside);\n vec3 ivory=vec3(1.,.985,.936);\n vec3 c=mix(glaze,ivory,sat(light*.92+.038+.221*b));\n float hot=ga((st.x-.2+.33*st.y+.23*cos(spin()+.38*sin(2.*drift())))/.47)*ga((st.y-.24)/.68)*b;\n c+=hot*vec3(.107,.042,.004);\n c+=vec3(.055,.042,.023)*b*(.42+.58*inside);\n c+=.032*vec3(.35,.89,.78)*ga((pos.x+.42)*2.85);\n c=mix(c,vec3(.1,.2,.23),.11*pow(1.-rib,3.)*(1.-rim));\n\n c+=vec3(.048,.052,.060)*pow(sat(dot(n,normalize(vec3(-.36,.34,1.)))),18.);\n c+=detail.z*vec3(.21,.18,.13)*ga((st.y-.99+2.3*exhaust(.013))/.198);\n c+=.082*ga((st.y-.43*sin(2.*drift()+1.84*st.x))/.321)*vec3(.88,.86,.66)*(.36+.64*rib);\n c+=.005*(hash(st*1265.)-.5);\n if(facing<0.)c=mix(c,vec3(.33,.463,.451),.56);\n outc=vec4(c,1.);\n}\n", "\nvec4 pearl(vec2 p){\n float z=(.5-texture(zbuf,p*.5+.5).r)/.31;\n if(z<-1.3)z=.14;\n float lod=log2(1.+size*(.006*sq(z-.22)+.004*pow(abs(p.x),4.)));\n vec4 d=fetch(p,lod);\n vec3 hue=clamp(d.rgb/max(.0001,d.a),0.,1.12);\n float lum=dot(hue,vec3(.29,.58,.13));\n hue=mix(hue,vec3(.99,.996,.93),.12*volume(t)*ramp(.56,.99,lum));\n hue+=vec3(.008,.012,-.011);\n hue=mix(hue,vec3(.026,.197,.154),.095*sq(1.-lum));\n float edges=ramp(.03,.25,d.a);\n return vec4(hue,1.)*(d.a*.998);\n}\n\nuniform float fsize;\nvec4 materialAt(vec2 p){\n float px=.5/fsize;\n vec4 color=(pearl(p+vec2(-px,-px))+pearl(p+vec2(px,-px))+pearl(p+vec2(-px,px))+pearl(p+vec2(px,px)))*.25;\n float grain=(hash(p*fsize+21.)+hash(p*fsize+57.)-1.);\n color.rgb+=grain*.01*color.a;\n color.rgb=clamp(color.rgb,vec3(0.),vec3(color.a));\n color*=ramp(1.,.969,max(abs(p.x),abs(p.y)));\n return color;\n}\nvoid main(){result=materialAt(v);}\n"], "B": ["", "", "vec3 drape(vec2 uv0,out vec3 other){\n float u=uv0.x,w=uv0.y;\n float clock=drift();\n float edge=ga((w+.96)/.21);\n float x0=u+.047*w+.019*sin(2.4*w+clock);\n float k=x0-.027+.051*w;\n float r=sqrt(k*k+.0016);\n float s=k/r;\n float d=.49*r+.052*(1.+w);\n float l=.551*r+.088*(1.+w);\n float b=loaded(l,d);\n float q=exhaust(d);\n float v=exhaust(0.);\n float pulse=push(d);\n float eddy=sin(clock*2.-4.7*u+1.1*w);\n float base=sin(4.65*u+2.01*w-2.*clock)+.61*sin(6.2*w-2.2*u+3.*clock)+.31*cos(8.5*u+w+clock);\n float breath=.013*base+.0055*sin(6.*u-4.*w+clock*3.);\n // A narrow gather lifts the warp, leaving both tails trailing below it.\n float focus=ga(k/(.552-.168*b));\n float gather=ga(k/.58);\n float lifted=b*(.235+.405*focus+.038*w+.022*eddy);\n float loose=1.-b*.66;\n float pleat=14.*k+3.2*w+.73*sin(clock+4.*u);\n float wake=6.5*u+2.83*w-clock+1.6*b;\n float fold=.064*loose*sin(4.62*u-.82*w+.51)+.041*loose*cos(3.87*w+3.*u+1.16);\n fold+=.029*loose*sin(wake)+.009*loose*sin(2.*wake+1.5*w+clock);\n fold+=b*(.048*sin(pleat+.52)+.019*cos(24.*k+5.8*w-.39*sin(2.*clock)))*(.3+.7*gather);\n float x=.819*u+.052*w+.028*sin(3.21*w+1.23*u+.41*sin(clock));\n x-=.249*b*k*gather;\n x+=.021*loose*sin(3.58*w+2.42*u+clock);\n float y=-.186+lifted+fold+breath+.044*u+.038*b*ga((w+.54)/.38)*cos(7.*k+clock*2.);\n float z=-w*(.365+.132*b)+.093*sin(u*4.6-1.23*w+.8*b+.22*eddy)+.041*sin(w*4.94+2.84*u+clock);\n z+=.049*b*gather*sin(pleat-1.14)+.024*cos(wake-1.26);\n // The jet hits the centre first. A rolling crease runs outward, converting depth into width.\n float jet=envelope.z/max(.001,1.-v);\n float hit=envelope.z;\n float nose=ga(k/(.167+.395*v));\n float band=(r-.094-.93*v+.046*w)/.172;\n float roll=ga(band)*jet*(1.-ramp(.19,.77,v));\n float fan=channel(0.,d).b;\n x+=(.168+.034*ga(k/.55))*s*fan*(1.-ga(k/.118))+.05*s*roll;\n y-=hit*nose*(.430+.038*w);\n y+=.088*roll+.087*pulse*(1.-nose)+.033*fan*sin(15.*r-8.3*v+2.7*w);\n z+=.215*hit*nose-.206*roll+.092*fan*sin(6.*r-5.83*v-2.11*w);\n float curl=13.2*r+3.4*w-9.8*v-.45*sin(2.*clock);\n y+=edge*(.015*sin(7.*k+clock)+.046*fan*sin(curl));\n z+=edge*(.020*cos(7.*k+clock)-.064*fan*cos(curl));\n y+=strain*(.42+.58*gather);\n vec3 p=tilt(vec3(x,y,z),.385+.081*b-.128*fan);\n p.xy=rot(-.033*b+.056*fan)*p.xy;\n vec2 travel=limitTravel();\n // Leave the edges loose as the central warp pulls tight.\n p.y+=(.135*travel.x-.153*travel.y)*(.405+.595*ga(k/.46));\n other=vec3(b,fan,focus);\n return p;\n}\n\nvoid main(){\n vec3 dummy;\n pos=drape(uv,detail);st=uv;\n vec2 d=vec2(.00035,0.);\n vec3 du=drape(uv+d,dummy)-drape(uv-d,dummy);\n vec3 dv=drape(uv+d.yx,dummy)-drape(uv-d.yx,dummy);\n normal=normalize(cross(du,dv));\n gl_Position=vec4(pos.xy,-pos.z*.62,1.);\n}\n", "void main(){\n vec3 n=normalize(normal);\n float ang=max(.001,abs(n.z));\n float inside=1.-ramp(.43,1.05,st.y);\n float nearEdge=1.-ramp(-1.,-.967,st.y);\n float longSide=1.-ramp(-1.,-.84,st.y);\n float shortSide=ramp(.95,1.,abs(st.x));\n float diffuse=fbm(st*vec2(5.,3.1)+.2*n.xy);\n float pack=.74+.39*diffuse;\n pack*=1.+.028*(noise(st*vec2(270.,5.))-.5)+.031*(noise(st*vec2(12.,550.))-.5);\n float dye=.63-.32*st.y-.21*st.x+.237*(diffuse-.5);\n float base=.177+.218*pow(sat(dye),2.)+.158*longSide+.918*nearEdge+.022*shortSide;\n base+=detail.y*.17*ga((st.y+.67)/.082);\n float threads=ga((st.y+.852)/.018)+.49*ga((st.y+.796)/.008);\n base+=.137*threads+.058*ga((st.y+.56)/.048);\n float a=pow(.927/(.165+ang),.89)*base*pack;\n a*=.27+.73*inside;\n a*=.53+.47*ramp(1.04,.71,st.x);\n a*=.52+.48*ramp(1.03,.82,abs(st.x));\n vec3 ink=mix(vec3(.385,.538,.606),vec3(.012,.228,.278),sat(dye*.68+.24*longSide+.32*nearEdge+.15*diffuse));\n float fire=detail.z*(.33+.53*detail.x);\n ink-=.16*(fb3(vec3(st*vec2(4.,7.),2.4))-.4)+.09*(fbm(st*vec2(8.,33.))-.5);\n float glaze=pow(sat(dot(n,normalize(vec3(-.51,.51,.81)))),5.);\n ink+=vec3(.092,.091,.105)*glaze;\n ink+=vec3(.144,.087,.04)*fire;\n float wav=ga((st.x-.19*sin(2.*drift()+st.y))/.39);\n ink+=vec3(.46,.329,.164)*threads*(.42+.58*wav);\n ink+=vec3(.12,.105,.070)*pow(sat(1.-ang),3.)*(.32+wav);\n ink-=vec3(.066,.093,.082)*nearEdge;\n ink+=vec3(.25,.20,.13)*detail.y*ga((st.y+.74)/.15);\n outc=vec4(max(vec3(.0),ink)*a,a);\n}\n", "\nvec4 pearl(vec2 p){\n float k=volume(t);\n float T=spin()+.48*sin(drift()*2.);\n vec2 q=p-vec2(.085*sin(T),.065*k-.027);\n float warm=ga((q.x-.025)/.42)*ga((q.y-.25*k)/(.23+.09*k));\n float z=ramp(-.5,.94,p.x+.37*p.y);\n float lod=log2(1.+size*(.00066+.014*pow(z,2.)+.004*sq(p.y+.09))*.58);\n vec4 cloth=mix(fetch(p,lod),fetch(p,lod+1.13),.125);\n float cov=cloth.a;\n float a=1.-exp(-cov*1.65);\n vec3 ink=cloth.rgb/max(.00001,cov);\n float fold=sat(1.-ink.r*1.32);\n ink=mix(ink,vec3(.02,.211,.198),.23*fold);\n vec3 yarn=ink+vec3(.317,.111,.051)*warm*k;\n float veil=ramp(1.2,.10,cov);\n yarn=mix(yarn,vec3(1.,.97,.89),veil*(.14+.16*k+.22*warm));\n yarn+=vec3(.23,.21,.148)*warm*veil*(.44+.53*k);\n yarn-=vec3(.055,.055,.05)*ramp(.48,1.22,cov);\n return vec4(yarn,1.)*a;\n}\n\nuniform float fsize;\nvec4 materialAt(vec2 p){\n float px=.5/fsize;\n vec4 color=(pearl(p+vec2(-px,-px))+pearl(p+vec2(px,-px))+pearl(p+vec2(-px,px))+pearl(p+vec2(px,px)))*.25;\n float grain=(hash(p*fsize+21.)+hash(p*fsize+57.)-1.);\n color.rgb+=grain*.01*color.a;\n color.rgb=clamp(color.rgb,vec3(0.),vec3(color.a));\n color*=ramp(1.,.969,max(abs(p.x),abs(p.y)));\n return color;\n}\nvoid main(){result=materialAt(v);}\n"], "C": ["", "float swell(){return loaded(.07,.026);}\nfloat gust(){return push(.016);}\nfloat depthJet(){return envelope.w;}\nfloat radiusJet(){return .058+.514*exhaust(.0);}\nvec2 center(float b){return vec2(.117*b-.038+.009*sin(drift()*2.),.021*b+.01);}\nfloat height(vec2 x){\n float T=spin()+.111*sin(drift()*2.);\n float b=swell();\n float g=gust();\n vec2 k=x-center(b);\n float r=length(k*vec2(.935-.038*g,1.07+.023*g));\n float angle=4.12*k.x+3.4*k.y;\n float profile=r+.024*g*sin(k.x*11.-k.y*6.+4.*T)+.015*sin(angle*2.-T)*sin(5.5*k.y-3.*T)+.014*cos(6.*k.x+T);\n float lens=length(x*vec2(.94,1.09));\n float m=1.-ramp(.59,.86,lens);\n float y=.091*ga(lens*2.5);\n y+=.709*loaded(.06+.41*r,.019+.51*r)*ga((profile)/(.457+.006*g));\n float d=radiusJet();\n float rim=ga((profile-d)/(.122+.046*g));\n float punch=1.-ramp(d-.18,d+.055,profile);\n y*=1.-.798*depthJet()*punch;\n y+=(.119+.034*sin(k.x*7.9+k.y*5.6-4.*T))*rim*g;\n y+=.019*g*ga((profile-d-.19)/.139)*sin(18.*k.x+9.*k.y-T*4.);\n y+=.021*b*sin(3.9*x.x-2.*T+3.*x.y);\n y+=.009*cos(x.y*11.+3.*x.x-2.*T)*sin(6.*x.x+T);\n y+=.0035*sin(39.*x.y+7.*x.x+2.*T)*sin(34.*x.x-21.*x.y-.4*cos(T));\n y+=strain*.72+.015*sin(7.32*k.x-2.*drift()+4.12*k.y)+.006*cos(11.3*k.y+4.8*k.x+drift()*3.);\n return max(.0,y*m);\n}\nvec3 basePoint(vec2 x,float h){\n vec3 world=vec3(x.x,h,x.y);\n vec3 p=tilt(world,.373+.129*volume(t)+.154*gust());\n p.y-=.148+.012*swell();\n p.y+=min(0.,strain)*.56*(.62+.38*exp(-dot(x,x)*3.55));\n vec2 travel=limitTravel();\n // Carry grains with the bed, preserving their local trajectories.\n p.y+=(.177*travel.x*(.38+.62*exp(-dot(x,x)*3.55))-.161*travel.y*(.75+.25*exp(-dot(x,x)*3.55)));\n return p;\n}\nvec3 gradNormal(vec2 x,float h){\n vec2 d=vec2(.0032,0.);\n return normalize(vec3(h-height(x+d),d.x,h-height(x+d.yx)));\n}\nvec3 shade(vec2 x,float h,vec3 n){\n    float b=swell();\n    float j=gust();\n    float rad=length(x-center(b));\n    float inHole=(1.-ramp(radiusJet()-.133,radiusJet()+.009,rad))*depthJet();\n    float ed=1.-ramp(.512,.918,length(x*vec2(.946,1.127)));\n    vec3 L=normalize(vec3(-.78, .61, -.68));\n    float day=sat(.2+.80*dot(n,L));\n    float upper=ramp(.035,.65,h);\n    float shoulder=ga((rad-radiusJet())/.074)*j;\n    float rim=pow(1.-sat(dot(n,normalize(vec3(.0,.47,.88)))),4.);\n    float value=(day*.81+.09+.21*upper+.118*shoulder+.048*rim);\n    vec3 cobalt=vec3(.035,.107,.158);\n    vec3 teal=vec3(.107,.399,.427);\n    vec3 surf=vec3(.676,.833,.759);\n    vec3 c=mix(cobalt,teal,sat(value*1.27));\n    c=mix(c,surf,ramp(.425,1.12,value));\n    c+=vec3(.16,.082,.021)*sat((value-.90)*4.);\n    c+=vec3(.083,.103,.091)*rim;\n    c*=1.-.60*inHole;\n    return c*ed;\n}\n", "void main(){\n st=uv;\n float h=height(uv);\n pos=basePoint(uv,h);\n normal=gradNormal(uv,h);\n detail=shade(uv,h,normal);\n gl_Position=vec4(pos.xy,-pos.z*.62,1.);\n}\n", "void main(){\n float edge=1.-ramp(.70,.92,length(st*vec2(.95,1.09)));\n if(edge<.0001)discard;\n float grain=mix(.45,.91,hash(st*9817.));\n outc=vec4(detail*grain*edge,edge);\n}\n", "\nvec4 pearl(vec2 p){\n float z=(.5-texture(zbuf,p*.5+.5).r)/.31;\n if(z< -1.3)z=-.53;\n float b=volume(t);\n float focus=.145+.307*b+.133*push(.016);\n float lod=log2(1.+size*(.017*sq(z-focus)+.00066*sq(p.x)));\n vec4 surf=fetch(p,lod);\n vec4 glow=fetch(p,max(lod,5.35));\n float a=sat(surf.a);\n vec3 v=max(vec3(0.),surf.rgb/max(.018,a));\n vec3 clr=vec3(1.)-exp(-1.63*(v+.086*glow.rgb));\n clr=clr*vec3(1.004,1.04,.888)+vec3(.01,.052,.028);\n float bright=sat(pow(max(.0,v.r),1.41));\n clr+=vec3(.255,.172,.077)*bright;\n float weight=ramp(.08,.32,a);\n a=mix(a,pow(a,.8),.48);\n return vec4(clr,1.)*a;\n}\n\nuniform float fsize;\nvec4 materialAt(vec2 p){\n float px=.5/fsize;\n vec4 color=(pearl(p+vec2(-px,-px))+pearl(p+vec2(px,-px))+pearl(p+vec2(-px,px))+pearl(p+vec2(px,px)))*.25;\n float grain=(hash(p*fsize+21.)+hash(p*fsize+57.)-1.);\n color.rgb+=grain*.01*color.a;\n color.rgb=clamp(color.rgb,vec3(0.),vec3(color.a));\n color*=ramp(1.,.969,max(abs(p.x),abs(p.y)));\n return color;\n}\nvoid main(){result=materialAt(v);}\n", "out vec4 attr;\nout vec2 flash;\nuint rand32(uint x){x^=(x>>16u); x*=0x7feb352du;x^=(x>>15u);x*=0x846ca68bu;x^=(x>>16u);return x;}\nfloat rng(inout uint x){x=rand32(x);return float(x)/4294967296.;}\nvoid main(){\n uint i=uint(gl_VertexID)+1492345u;\n float phi=tau*rng(i);\n vec2 k=vec2(cos(phi),sin(phi));\n float dist=.972*sqrt(rng(i));\n float zz=rng(i);\n float al=rng(i);\n float irregular=rng(i);\n float type=rng(i);\n float sizing=rng(i);\n float T=spin()+.25*sin(drift()*2.);\n float b=swell();float g=gust();\n float whorl=.046*sin(2.*phi+T)*dist;\n vec2 origin=center(b);\n vec2 x=k*dist;\n x+=.008*vec2(sin(drift()*2.+3.5*x.y-4.*x.x),cos(7.*x.x+drift()*2.));\n vec2 dir=x-origin;\n float rr=length(dir);\n dir/=max(.00001,rr);\n x-=.33*dir*b*rr*ga(rr/.69);\n x+=.235*depthJet()*dir*(1.-ramp(.07,.67,rr));\n x+=.034*b*vec2(dir.y,-dir.x)*ga(rr/.6)*sin(T*2.+phi);\n float r=length(x-origin);\n float jet=radiusJet();\n float time=fract(exhaust(.0)*(2.52+1.03*al)+zz);\n float sprout=ga((r-jet-.012)/.103);\n float fling=pow(irregular,7.)*sprout*sq(sin(time*pi))*g;\n float level=height(x);\n float tall=.148*fling;\n vec3 normal=gradNormal(x,level);\n vec3 clr=shade(x,level,normal);\n x+=fling*(dir*.142+vec2(-dir.y,dir.x)*.064*al);\n float grainheight=.0005+.012*pow(zz,2.)+.005*al+.0039*irregular;\n vec3 p=basePoint(x,level+tall+grainheight);\n float sz=.0025+.0038*pow(sizing,3.);\n float gold=step(.962,type);\n sz+=gold*.00047;\n float m=.47+.68*al+.185*pow(zz,3.);\n vec3 color=mix(clr*m,vec3(.985,.646,.297)*(.44+.84*al)*(.46+.74*clr.g),gold);\n float glint=pow(sat((sin(16.*phi+4.*T+2.*drift()+zz*24.)*.5+.5)),16.)*pow(al,5.);\n color+=vec3(.69,.73,.705)*glint;\n float edge=ramp(.975,.718,length(x*vec2(.96,1.12)));\n float life=1.-ramp(.815,.966,length(x));\n color+=fling*vec3(.18,.21,.13);\n attr=vec4(color*edge,edge);\n flash=vec2(gold,glint);\n gl_Position=vec4(p.xy,-p.z*.62,1.);\n gl_PointSize=max(.77,sz*size*(1.+fling*.13)*life);\n}\n", "in vec4 attr;\nin vec2 flash;\nlayout(location=0) out vec4 outc;\nvoid main(){\n vec2 s=gl_PointCoord*2.-1.;\n float r=dot(s,s);\n if(r>1.||attr.a<.01)discard;\n float v=sqrt(1.-r);\n float f=dot(vec3(s,v),vec3(-.68,-.68,.24));\n vec3 c=attr.rgb*(.86+.60*f)+attr.a*vec3(.55,.55,.51)*pow(sat(f),12.)*(.36+flash.x);\n outc=vec4(c,attr.a);\n}\n"]}};
class Loom{
 constructor(el){
  const g=this.g=el.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!g||!g.getExtension('EXT_color_buffer_float'))throw Error('floating point WebGL 2 not present')
  this.el=el
  this.linear=!!g.getExtension('OES_texture_float_linear')
  this.pressure=g.createTexture()
  g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,this.pressure)
  g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,SIDE,SIDE)
  for(const mode of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,mode,this.linear?g.LINEAR:g.NEAREST)
  for(const mode of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,mode,g.CLAMP_TO_EDGE)
  g.activeTexture(g.TEXTURE0)
  const info=g.getExtension('WEBGL_debug_renderer_info')
  this.sw=info&&/swiftshader|llvmpipe|software/i.test(g.getParameter(info.UNMASKED_RENDERER_WEBGL))
  this.compact=innerWidth<680||el.dataset.compact==="1"
  this.small=this.sw||this.compact
  this.out=el.width=el.height=this.sw?370:this.compact?640:900
  this.size=this.sw?440:this.compact?960:1350
  let n=this.size
  const tex=(unit,type,depth=false)=>{
    let tx=g.createTexture()
    g.activeTexture(g.TEXTURE0+unit)
    g.bindTexture(g.TEXTURE_2D,tx)
    g.texStorage2D(g.TEXTURE_2D,depth?1:8,type,n,n)
    for(let d of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,d,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,depth?g.NEAREST:g.LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,depth?g.NEAREST:g.LINEAR_MIPMAP_LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,depth?0:7)
    return tx
  }
  this.texture=tex(0,g.RGBA16F)
  this.depth=tex(3,g.DEPTH_COMPONENT24,true)
  this.fbo=g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER,this.fbo)
  for(let [slot,tx] of [[g.COLOR_ATTACHMENT0,this.texture],[g.DEPTH_ATTACHMENT,this.depth]])g.framebufferTexture2D(g.FRAMEBUFFER,slot,g.TEXTURE_2D,tx,0)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('FBO')
  g.activeTexture(g.TEXTURE0)
  this.grids=new Map();this.effects=new Map()
 }
 program(vert,frag){
  const g=this.g,p=g.createProgram()
  for(let [type,code] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
   const s=g.createShader(type)
   g.shaderSource(s,(this.linear?sources.common:sources.common.replace('precision highp float;', '#define MANUAL_BILERP 1\nprecision highp float;'))+code)
   g.compileShader(s)
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(this.k+' '+g.getShaderInfoLog(s))
   g.attachShader(p,s);g.deleteShader(s)
  }
  g.bindAttribLocation(p,0,'uv')
  g.linkProgram(p)
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  const loc={}
  g.useProgram(p)
  for(const k of ['size','t','phaseT','pressureMap','envelope','lipFactor','strain','fsize','tex','zbuf'])loc[k]=g.getUniformLocation(p,k)
  g.uniform1i(loc.pressureMap,6);g.uniform1i(loc.tex,0);g.uniform1i(loc.zbuf,3)
  g.uniform1f(loc.size,this.size);g.uniform1f(loc.fsize,this.out)
  return (t,phaseT,rel)=>{g.useProgram(p);g.uniform4fv(loc.envelope,breath.live,BASE,4);g.uniform1f(loc.lipFactor,breath.live[lip]);g.uniform1f(loc.t,t);g.uniform1f(loc.phaseT,phaseT);g.uniform1f(loc.strain,this.strain||0)}
 }
 grid(x,y){
  let key=x+'-'+y
  if(this.grids.has(key))return this.grids.get(key)
  const g=this.g,vao=g.createVertexArray()
  g.bindVertexArray(vao)
  const uv=new Float32Array((x+1)*(y+1)*2),idx=new Uint32Array(x*y*6)
  let n=0,m=0
  for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
   uv[n++]=2*i/x-1;uv[n++]=2*j/y-1
   if(i<x&&j<y){
    const k=j*(x+1)+i
    idx[m++]=k;idx[m++]=k+1;idx[m++]=k+x+1;idx[m++]=k+x+1;idx[m++]=k+1;idx[m++]=k+x+2
   }
  }
  for(let [target,data] of [[g.ARRAY_BUFFER,uv],[g.ELEMENT_ARRAY_BUFFER,idx]]){
   g.bindBuffer(target,g.createBuffer());g.bufferData(target,data,g.STATIC_DRAW)
  }
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  g.bindVertexArray(null)
  const geo={vao,count:idx.length}
  this.grids.set(key,geo);return geo
 }
 select(k){
  this.k=k
  if(!this.effects.has(k)){
   const [head,bed,vs,fs,filter,ps,pf]=sources.shapes[k]
   const shape=this.program(head+bed+sources.sheet+vs,head+bed+sources.material+fs)
   const light=this.program(head+sources.quad,head+sources.screen+filter)
   const points=ps?this.program(bed+ps,pf):null
   let g={A:[182,432],B:[276,225],C:[154,154],D:[112,148],E:[104,114]}[k]
   if(this.sw)g={A:[71,214],B:[93,72],C:[74,74],D:[53,68],E:[34,42]}[k]
   if(!this.sw&&this.compact)g={A:[118,328],B:[190,153],C:[131,131],D:[94,118],E:[70,86]}[k]
   this.effects.set(k,{shape,light,points,grid:this.grid(...g)})
  }
  this.e=this.effects.get(k)
 }
 paint(t,rel=0,phaseT=t,start=4){
  this.start=start
  const g=this.g,k=this.k,{shape,light,points,grid}=this.e
  g.activeTexture(g.TEXTURE6)
  g.bindTexture(g.TEXTURE_2D,this.pressure)
  g.texSubImage2D(g.TEXTURE_2D,0,0,0,SIDE,SIDE,g.RGBA,g.FLOAT,breath.grid)
  g.activeTexture(g.TEXTURE0)
  g.bindFramebuffer(g.FRAMEBUFFER,this.fbo);g.viewport(0,0,this.size,this.size)
  g.disable(g.BLEND);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  if(k=='B'||k=='E'){g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE)}
  else g.enable(g.DEPTH_TEST)
  shape(t,phaseT,rel)
  g.bindVertexArray(grid.vao)
  g.drawElementsInstanced(g.TRIANGLES,grid.count,g.UNSIGNED_INT,0,k=='D'?2:k=='E'?26:1)
  g.bindVertexArray(null)
  if(points){points(t,phaseT,rel);g.drawArrays(g.POINTS,0,this.sw?38000:this.compact?177000:345000)}
  g.disable(g.DEPTH_TEST);g.disable(g.BLEND)
  g.bindFramebuffer(g.FRAMEBUFFER,this.intermediate);g.viewport(0,0,this.out,this.out)
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.texture)
  g.generateMipmap(g.TEXTURE_2D)
  light(t,phaseT,rel)
  g.drawArrays(g.TRIANGLES,0,3)
 }
}

const landscape="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nuniform vec2 dimsOut;\nuniform float energy;\nuniform sampler2D terrain;\nuniform sampler2D detailImg;\nuniform sampler2D motif;\nuniform float motifSize;\nuniform sampler2D chrome;\nuniform sampler2D words0;\nuniform sampler2D words1;\nuniform float t;\nuniform int style;\nuniform int family;\nuniform int showType;\nout vec4 rgbout;\nconst vec2 dims=vec2(390.,844.);\nconst float tau=6.28318530718;\nvec2 p;\nfloat x,y,v,ph,u;\nbool lot,dark;\nvec3 bg,sky,deep,water,rose,lamp;\nfloat sat(float a){return clamp(a,0.,1.);}\nfloat S(float a,float b,float v){float q=sat((v-a)/(b-a));return q*q*(3.-2.*q);}\nfloat g(float a){return exp(-a*a);}\nfloat lens(vec2 c,vec2 w){vec2 z=(p-c)/w;return exp(-dot(z,z));}\nfloat hash(vec2 uv){vec3 q=fract(uv.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}\nvec3 plate(vec2 z,float blur){return textureLod(terrain,z,blur).rgb;}\nvec3 nearPlate(vec2 z,float blur){return textureLod(detailImg,z,blur).rgb;}\nvec4 form(vec2 c,vec2 wh,float a,float b){\n vec2 z=(p-c)*vec2(1.,-2.1641);\n z=mat2(cos(a),sin(a),-sin(a),cos(a))*z;\n z=z/(wh*motifSize)+.5;\n return textureLod(motif,z,b)*S(.501,.479,max(abs(z.x-.5),abs(z.y-.5)));\n}\nvec3 through(vec4 m){return m.rgb/max(.001,m.a);}\nfloat luma(vec3 m){return dot(m,vec3(.27,.59,.14));}\nvec3 glow(vec3 c,vec3 col,float a){return mix(c,col,sat(a));}\nfloat pp(float z){return 1.-abs(z-.5)*2.;}\n// Continuous background in screen coordinates. Never sample the foreground.\n// The two spatial frequencies drift independently of the breathing clock.\nuniform float lightTime;\nuniform float lightMix;\nfloat poolAt(vec2 uv,vec2 c,vec2 size){\n vec2 a=(uv-c)/size;return exp(-dot(a,a));\n}\nvec3 tint;\nfloat gleam,shade,veil,focusBlur;\nvoid spread(){\n float s=lightTime;\n vec2 z=vec2(x,(y-.5)*1.54+.5);\n vec2 warp=.162*sin(vec2(4.21*z.y+1.7*z.x+.367*s,3.72*z.x-1.16*z.y-.312*s+.7));\n z+=warp+.066*sin(4.35*z.yx+2.6*z+vec2(-.227,.186)*s+warp.yx*3.1);\n vec2 a=vec2(.45+.49*sin(.278*s-.86),.4+.53*cos(.242*s+1.96));\n vec2 b=vec2(.5+.57*cos(.331*s+.12),.47+.56*sin(.238*s-.51));\n vec2 c=vec2(.55+.55*sin(.221*s+1.08),.58+.65*cos(.278*s+.34));\n vec2 d=vec2(.48+.51*cos(.229*s+3.1),.56+.68*sin(.344*s-.23));\n float wa=poolAt(z,a,vec2(.44,.46)),wb=poolAt(z,b,vec2(.52,.44));\n float wc=poolAt(z,c,vec2(.44,.51)),wd=poolAt(z,d,vec2(.52,.44));\n float turn=sin(3.75*z.x-2.48*z.y-.405*s+1.3*wa-.87*wc);\n float ribbon=sin(5.*z.y+2.3*z.x+sin(z.x*3.6-.19*s)+.338*s);\n float light=wa+.45*wd-.8*wb+.465*turn+.225*ribbon;\n gleam=S(.06,1.32,light);shade=S(.05,1.05,wb+.65*wc-.61*wa-.3*turn);\n float panel=(style==1?S(.84,.54,y):S(.14,.43,y));\n float guard=mix(.715,1.,panel)*(.78+.22*S(.03,.18,y));\n veil=lightMix*guard;\n focusBlur=lightMix*(.15+2.05*gleam+.75*S(.3,1.,wc));\n // Broad, heavily defocused samples of the very same background plates.\n vec3 pig=plate(vec2(.5)+.411*sin(z.xy*2.18+vec2(.22,-.18)*s),7.);\n vec3 bloom=nearPlate(vec2(.5)+.395*cos(z.yx*1.8+vec2(.15,-.24)*s),7.);\n vec3 warm=lot?vec3(1.,.525,.698):vec3(1.,.805,.342);\n vec3 cool=lot?vec3(.244,.492,.986):vec3(.016,.518,.471);\n vec3 accent=lot?vec3(.302,.821,.677):vec3(.621,.756,.196);\n vec3 pale=lot?vec3(.987,.965,1.):vec3(1.,.994,.88);\n float sum=.14+wa+wb+wc+wd;\n tint=(.14*sky+wa*mix(warm,pale,.2)+wb*cool+wc*accent+wd*pale)/sum;\n tint=mix(tint,mix(pig,bloom,.42+.34*turn),.245);\n tint+=.48*(tint-vec3(luma(tint)));\n}\nvec3 illuminate(vec3 base){\n float key=.5+.5*cos(4.7*x-3.82*y+1.66*sin(4.4*y+.33*lightTime)-.29*lightTime);\n vec3 warmed=base+.49*(tint-sky)+vec3(.056);\n warmed+=.068*(key-.5);\n warmed+=vec3(.078,.045,.041)*gleam;\n warmed+=vec3(.018,.06,.058)*shade;\n warmed=mix(warmed,base,.22*S(.12,.31,abs(luma(base)-.8)));\n vec3 shadeInk=lot?vec3(.137,.476,.746):vec3(.019,.322,.243);\n warmed=mix(warmed,warmed*(.74+.36*shadeInk),.81*shade);\n warmed=mix(warmed,lamp,(.395+.12*v)*gleam);\n return mix(base,clamp(warmed,0.,1.),veil);\n}\nvec3 shell(){\n // A wide porcelain ridge forms the bank. The overhanging branch is on its own focal plane.\n vec2 xy=lot?vec2(x*.91+.042,y*.829+.024):vec2(x*.933-.037,y*.986+.114);\n vec3 air=plate(xy,focusBlur+1.22+1.5*S(.49,.6,y));\n air=mix(air,sky,lot?.12:.08);\n air=mix(air,sky,S(.59,.73,y)*.93);\n float sun=lens(vec2(.69,.51-.093*v),vec2(.45,.148));\n air=mix(air,lamp,sun*(.24+.31*v));\n if(lot){\n  vec3 buds=nearPlate(vec2(.921-.581*x,.589+.92*(y-.469)),.52);\n  float alpha=lens(vec2(.269,.459),vec2(.25,.105));\n  buds=mix(buds,vec3(.989,.639,.705),S(.005,.175,buds.r-buds.g)*.61);\n  air=mix(air,buds,.96*alpha);\n }\n vec2 c=vec2(.464,.687-.033*v);\n vec2 d=vec2(1.88,1.63);\n vec4 f=form(c,d,.035,.44);\n vec4 fog=form(c+vec2(.017,.063),d,.035,5.75);\n float l=luma(through(f));\n vec3 glaze=mix(lot?vec3(.20,.47,.63):vec3(.146,.305,.20),lot?vec3(.72,.906,.965):vec3(.7,.792,.536),S(.29,.89,l));\n glaze=mix(glaze,vec3(1.,.996,.904),S(.83,1.02,l));\n if(lot)glaze=mix(glaze,vec3(1.,.877,.87),.79*g((x-.72+.21*sin(2.8*v))/.29)*g((y-.58)/.23)*S(.65,1.,l));\n vec3 body=mix(through(f),glaze,.78);\n float sh=S(.615,.799,y);\n air=illuminate(air);\n vec3 c0=mix(air,deep,.42*fog.a);\n c0=mix(c0,body,f.a);\n vec3 sea=mix(lot?vec3(.58,.805,.886):vec3(.334,.475,.244),water,S(.676,.97,y));\n c0=mix(c0,sea,S(.64,.88,y)*(1.-f.a*.77));\n vec2 r=vec2(x,.84-y);\n vec4 reflected=form(vec2(c.x,c.y+1.78*r.y),d,.035,4.95);\n c0=mix(c0,through(reflected),S(.77,.86,y)*reflected.a*.19);\n c0=mix(c0,mix(water,illuminate(water),.62),S(.69,.96,y)*.75);\n float tide=.816+.013*sin(3.78*x+2.3*v+.29*sin(ph*2.));\n c0+=vec3(.09,.091,.073)*g((y-tide)/.012)*g((x-.46)/.47);\n return c0;\n}\nvec3 silk(){\n // Transmitted light on the far side of a twisting two-sided sheet.\n vec2 xy=lot?vec2(.99-x*.91,y*.90+.026):vec2(x*.939+.035,y*.864+.042);\n vec3 scene=plate(xy,focusBlur+0.42+2.73*S(.56,.83,y));\n if(lot)scene=mix(scene,vec3(.94,.53,.682),S(.003,.18,scene.r-scene.g)*.5);\n scene=mix(scene,sky,.04+.76*S(.51,.83,y));\n vec2 c=vec2(.504,.431-.034*v);\n vec2 d=vec2(2.12,1.73);\n float a=lot?.153:-.158;\n vec4 silk=form(c,d,a,.65);\n vec4 soft=form(c,d,a,4.3);\n vec4 back=form(vec2(.503,.472-.055*v),vec2(2.18,1.80),a+.09,3.92);\n vec3 g0=through(silk);\n float lum=luma(g0);\n float edge=sat(.17+.83*v)*g((x-.55-.16*cos(2.6*v))/.31);\n vec3 sheen=mix(lot?vec3(.08,.35,.52):vec3(.075,.203,.143),lot?vec3(.68,.914,.889):vec3(.757,.84,.603),S(.093,.77,lum));\n sheen=mix(sheen,lot?vec3(1.,.85,.876):vec3(1.,.98,.84),S(.691,1.,lum));\n vec3 cloth=mix(g0,sheen,.81);\n scene=illuminate(scene);\n scene=mix(scene,sky,.67*back.a);\n scene+=lamp*.16*back.a*(1.-silk.a);\n vec3 seen=illuminate(plate(xy,3.9));\n cloth+=.32*(seen-vec3(.665))*S(.88,.3,silk.a);\n cloth+=.075*edge*vec3(1.,.763,.54)*S(.07,.44,lum);\n float irid=S(.37,.95,lum)*(.72+.28*cos(11.*x-4.*y+2.9*v));\n cloth=mix(cloth,lot?vec3(.93,.632,.764):vec3(.98,.808,.549),irid*(lot?.64:.416));\n vec3 rgb=mix(scene,cloth,silk.a*.99);\n rgb+=vec3(.057,.041,.035)*soft.a*edge;\n float w=g((x-.84)/.42)*g((y-.76)/.25);\n vec3 ground=lot?vec3(.73,.896,.976):vec3(.79,.867,.675);\n rgb=mix(rgb,mix(ground,illuminate(ground),.64),S(.566,.731,y)*(.73+.25*(1.-x)));\n vec3 garden=nearPlate(vec2(.7-.65*x,.47+.59*(y-.7)),3.55);\n return mix(rgb,illuminate(garden),.70*S(.632,.931,y)*S(.44,.96,x));\n}\nvec3 pollen(){\n // The grain field traces the topography of the existing garden.\n vec2 z=lot?vec2(.025+.83*x,.97*y+.082):vec2(.94-.817*x,.943*y+.049);\n vec3 land=plate(z,focusBlur+0.25+.84*S(.4,.64,y));\n land=mix(land,sky,.08+.72*S(.376,.266,y));\n float glint=lens(vec2(.312,.471),vec2(.4,.22));\n land=mix(land,lamp,glint*.5*v);\n vec2 c=vec2(.419,.661-.034*v);\n vec2 d=vec2(1.84,1.59);\n vec4 f=form(c,d,-.04,.065);\n vec4 haze=form(c,d,-.04,4.77);\n float lum=luma(through(f));\n vec3 body=mix(lot?vec3(.063,.29,.438):vec3(.055,.153,.094),lot?vec3(.286,.72,.74):vec3(.312,.51,.285),S(.10,.60,lum));\n body+=.205*vec3(1.,1.,.91)*S(.386,.73,lum);\n body=mix(body,lot?vec3(1.,.785,.806):vec3(1.,.877,.65),S(.638,.92,lum));\n body=mix(body,vec3(1.,.995,.89),S(.855,1.,lum));\n body+=.47*(lum-luma(body))*vec3(.92,.964,.98);\n body=mix(body,through(f),.21);\n vec3 pool=mix(lot?vec3(.44,.72,.80):vec3(.24,.375,.178),water,S(.724,.93,y));\n land=mix(land,pool,S(.565,.793,y));\n land+=lamp*.13*g((y-.762)/.024);\n land=illuminate(land);\n vec3 col=mix(land,body,f.a);\n float waterline=.771+.009*sin(5.*x+2.1*v+.3*sin(ph*2.));\n col=mix(col,mix(water,illuminate(water),.61),S(.721,.84,y)*.86);\n col+=lamp*.102*g((y-waterline)/.026)*g((x-.59)/.52);\n vec2 shore=lot?vec2(.14+.73*x,.631+.90*(y-.77)):vec2(.86-.783*x,.66+.81*(y-.73));\n vec3 fore=nearPlate(shore,1.2+2.*S(.715,.91,y));\n col=mix(col,fore,.96*S(.604,.835,y)*S(.66,.078,x));\n col=mix(col,fore,.6*S(.71,.853,y)*S(.47,1.04,x));\n return col;\n}\nvec3 split(){\n // Light flows through opening walls. The central cut remains readable in the text gap.\n vec2 uv=lot?vec2(x*.814+.186,.923*y+.019):vec2(x*.85+.09,.96*y+.046);\n vec3 field=plate(uv,.5);\n vec2 c=vec2(.5,.476-.006*v);\n vec2 size=vec2(1.845,2.18);\n vec4 f=form(c,size,0.,.12);\n vec4 h=form(c,size,0.,4.7);\n float l=luma(through(f));\n float k=abs(x-.5);\n vec3 sky2=lot?vec3(.804,.918,1.):vec3(.05,.129,.109);\n vec3 pearl=lot?vec3(.94,.995,1.):vec3(1.,.946,.686);\n vec3 shade=lot?vec3(.197,.558,.62):vec3(.045,.134,.102);\n vec3 door=mix(shade,lot?vec3(.499,.811,.90):vec3(.185,.355,.24),S(.16,.74,l));\n door=mix(door,pearl,S(.69,1.0,l));\n if(lot)door=mix(door,rose,S(.32,.86,l)*.56*(x>.50?1.:.16));\n door+=.12*(through(f)-.58);\n field=mix(field,sky2,.26);\n vec3 rgb=mix(field,door,f.a*(lot?.74:.805));\n rgb=mix(rgb,plate(uv,1.69),.375*S(.25,.51,k));\n rgb+=pearl*(.202*v)*g(k/(.025+.06*v))*g((y-.35)/.37);\n float r=.31*g((y-.762)/.23)*g(k/.19)*v;\n rgb+=r*vec3(1.,.75,.49);\n float mist=g((y-.512)/.147);\n rgb=mix(rgb,lot?vec3(.927,.974,.989):vec3(.027,.129,.122),mist*(lot?.66:.833));\n rgb=mix(rgb,sky2,S(.269,.01,y)*.80);\n rgb=mix(rgb,sky2,S(.787,.968,y)*.85);\n if(lot){\n   vec3 pond=nearPlate(vec2(.092+.848*x,.321+.866*(y-.402)),.56);\n   rgb=mix(rgb,pond,.78*g((y-.69)/.121)*g((x-.622)/.343));\n }else{\n   rgb=mix(rgb,shade,.61*g((y-.899)/.066));\n }\n return rgb;\n}\nvec3 sumi(){\n // Translucent dye suspended in the same water as the silhouettes.\n vec2 base=lot?vec2(.135+.839*x,.896*y+.115):vec2(.80-.77*x,.825*y+.132);\n vec3 land=plate(base,1.6);\n vec3 mul=mix(sky,water,S(.20,.98,y));\n vec3 col=mix(land,mul,.55);\n vec4 large=form(vec2(.622,.61),vec2(3.21,3.92),.76,4.91);\n vec4 under=form(vec2(.982,.546),vec2(2.93,2.98),1.89,2.58);\n float smudge=.22+.55*S(.531,.94,x);\n col=mix(col,lot?vec3(.415,.736,.90):vec3(.45,.607,.234),large.a*smudge);\n col=mix(col,lot?vec3(.921,.70,.775):vec3(.22,.442,.28),under.a*(.35+.28*v)*S(.472,.91,x));\n vec2 center=vec2(.532+.051*sin(ph*2.),.348+.084*(1.-v));\n vec2 shape=vec2(1.73,1.875);\n vec4 m=form(center,shape,lot?.79:.677,.164);\n vec4 mist=form(center,shape,lot?.79:.677,5.86);\n vec3 dye=through(m);\n float lum=luma(dye);\n vec3 wash=mix(lot?vec3(.07,.252,.53):vec3(.015,.156,.124),lot?vec3(.282,.673,.821):vec3(.124,.371,.242),S(.161,.55,lum));\n wash=mix(wash,lot?vec3(1.,.652,.714):vec3(.747,.796,.395),S(.435,.848,lum));\n wash=mix(wash,rose,S(.05,.42,dye.r-dye.g));\n wash=mix(wash,dye,lot?.20:.089);\n col=mix(col,lot?vec3(.91,.658,.742):vec3(.569,.679,.258),mist.a*.571);\n col=mix(col,wash,m.a);\n col+=lamp*.105*mist.a*(1.-m.a);\n vec2 zz=lot?vec2(.109+.81*x,.508+(y-.51)*.85):vec2(.054+.939*x,.598+(y-.632)*.74);\n vec3 fore=nearPlate(zz,1.07+3.11*S(.69,.91,y));\n col=mix(col,fore,.986*S(.39,.82,y)*S(.375,.834,x));\n vec4 echo=form(vec2(.282,.334),vec2(1.66,2.15),-2.73,3.09);\n col=mix(col,lot?vec3(.403,.724,.78):vec3(.229,.476,.198),echo.a*(.24+.21*v)*S(.74,.09,x));\n col=mix(col,sky,S(.521,.768,y)*.86*S(.80,.14,x));\n return col;\n}\nvoid main(){\n\n p=gl_FragCoord.xy/dimsOut;p.y=1.-p.y;x=p.x;y=p.y;\n lot=family==1;dark=!lot&&style==3;\n ph=t*tau*.1;\n float a0=sat(t*.25),a1=max(0.,t-4.);\n float force=sat(a1/.94);\n float remain=sat(1.-(.94*force*force*force*(1.-.5*force)+max(0.,a1-.94))/5.53);\n v=a0*a0*(.79*(6.-8.*a0+3.*a0*a0)+.21*(2.-a0))*remain*(.155+.845*pow(remain,1.31));\n u=t*.1;v=energy;\n sky=lot?vec3(.841,.920,.995):vec3(.918,.943,.819);\n deep=lot?vec3(.116,.281,.350):vec3(.10,.238,.134);\n water=lot?vec3(.656,.901,.839):vec3(.763,.837,.589);\n lamp=lot?vec3(1.,.944,.932):vec3(1.,.973,.834);\n rose=lot?vec3(1.,.60,.677):vec3(.894,.446,.075);\n spread();\n vec3 col;\n if(style==0)col=shell();\n else if(style==1)col=silk();\n else if(style==2)col=pollen();\n else if(style==3)col=split();\n else col=sumi();\n float r=lens(vec2(.26+.47*v,.62-.22*v),vec2(.45,.365));\n col=glow(col,deep,(1.-v)*(.105+.082*r));\n col+=lamp*(.025*r+.008)*v;\n if(style==2||style==4){\n  float dense=style==4&&!lot?1.:.52;\n  float band=S(.11,.23,y)*S(.934,.783,y);\n  col=mix(col,deep,(.078+.113*band)*(1.-v)*dense);\n  float grainLight=style==2?lens(vec2(.5,.576),vec2(.51,.22)):lens(vec2(.506,.37),vec2(.69,.368));\n  vec3 daylight=lot?vec3(.87,.966,1.):vec3(.937,1.,.752);\n  col=mix(col,daylight,(.084+.176*grainLight)*v*dense*S(.006,.265,luma(col)));\n }\n if(style==4||style==1)col=mix(col,sky,(style==4?.49:.31)*S(.185,.061,y));\n col+=(hash(floor(gl_FragCoord.xy))+hash(gl_FragCoord.yx+1.)-1.)*.018;\n \n rgbout=vec4(col,1.);\n}\n";
class Print extends Loom {
 constructor(el){
   super(el)
   const g=this.g, out=this.out, w=this.sw?350:(this.compact?496:720)
   el.width=w;el.height=Math.round(w*844/390);
   const tex=this.sheet=g.createTexture()
   g.activeTexture(g.TEXTURE1)
   g.bindTexture(g.TEXTURE_2D,tex)
   g.texStorage2D(g.TEXTURE_2D,8,g.RGBA8,out,out)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
   for(let p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)
   this.intermediate=g.createFramebuffer()
   g.bindFramebuffer(g.FRAMEBUFFER,this.intermediate)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0)
   this.plates=new Map()
   const prog=this.prog=g.createProgram()
   for(let [type,src] of [[g.VERTEX_SHADER,'#version 300 es\nprecision highp float;\n'+sources.quad],[g.FRAGMENT_SHADER,landscape]]){
    const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s)
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
    g.attachShader(prog,s);g.deleteShader(s)
   }
   g.linkProgram(prog)
   if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
   g.useProgram(prog)
   this.loc={}
   for(const k of ['t','style','family','terrain','detailImg','motif','energy','dimsOut','lightTime','lightMix','motifSize'])this.loc[k]=g.getUniformLocation(prog,k)
   g.uniform1i(this.loc.terrain,4);g.uniform1i(this.loc.detailImg,5);g.uniform1i(this.loc.motif,1);
   g.uniform2f(this.loc.dimsOut,el.width,el.height)
   g.activeTexture(g.TEXTURE0)
 }
 async plate(key){
    const g=this.g
    if(this.plates.has(key))return this.plates.get(key)
    const image=new Image();image.src=pigments[key];await image.decode()
    const tex=g.createTexture()
    g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,tex)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
    for(let p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.generateMipmap(g.TEXTURE_2D)
    g.activeTexture(g.TEXTURE0);this.plates.set(key,tex)
    return tex
 }
 async pick(i,f,ticket){
   let j=f+'abcde'[i], pair=artKeys[j]
   const loaded=await Promise.all([this.plate(f+pair[0]),this.plate(f+pair[1])])
   if(ticket!==epoch)return;this.select('ABCDE'[i]);this.paper=loaded;this.id=i;this.family=f
 }
 draw(t,rel,phase,cap,power){
   const g=this.g
   this.paint(t,rel,phase,cap)
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.el.width,this.el.height)
   g.useProgram(this.prog)
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.sheet);g.generateMipmap(g.TEXTURE_2D)
   g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.paper[0])
   g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.paper[1])
   g.uniform1i(this.loc.style,this.id);g.uniform1i(this.loc.family,this.family==='C'?0:1)
   g.uniform1f(this.loc.motifSize,tune.size/100);g.uniform1f(this.loc.lightTime,this.lightTime||0);g.uniform1f(this.loc.lightMix,this.lightMix||0);g.uniform1f(this.loc.t,phase);g.uniform1f(this.loc.energy,power)
   g.drawArrays(g.TRIANGLES,0,3)
 }
}

// Material coordinates: each lag responds to its own air load and travelling front.
// Position and derivative are captured at the input timestamp, independently of frame rate.
// Nominal times only. Local wind, inertia and micro-motion keep wall time.
// Reparameterise only the main travel. Fast lead-in, long diminishing tail.
let IN_TIME=8, OUT_TIME=12
function distanceClock(x,blowing){
 return x+(blowing?.97:.68)*x*(1-x)**5
}
// Start the extra extension inside the main envelope. Positive speed through
// the nominal endpoint, then increasing resistance with no timed hold state.
function extension(s,span,blowing){
 const shoulder=blowing?.65:.71
 const x=Math.max(0,(s-shoulder*span)/((1-shoulder)*span+.75))
 return (blowing?.123:.087)*(x/(.65+x))**2
}
const SIDE=49, STRIDE=4*SIDE, BASE=STRIDE*SIDE;
const upper=BASE,lower=BASE+1,jet=BASE+2,dent=BASE+3,stretchY=BASE+4,air=BASE+5,lip=BASE+6;
const values=()=>new Float32Array(BASE+7);
const at=(q,a,b)=>ease((q-a)/(b-a))
function travel(q,lead,n){
 let k=clamp(q),x=clamp(k/lead);
 return 1-(1-(lead*x*x*x*(1-.5*x)+Math.max(0,k-lead))/(1-.5*lead))**n
}
function expelled(s,lag){
 const t=Math.max(0,s-lag),a=clamp(t/.94)
 const x=clamp(1-(.94*a*a*a*(1-.5*a)+Math.max(0,t-.94))/(5.53-lag))
 return 1-x*(.155+.845*x**1.31)
}
// Closed-form damped response. Velocity carry is local. Its displacement is
// bounded even when input reverses at maximum jet speed.
function coast(t,k){return (1+k*t)*Math.exp(-k*t)}
function carry(t,k){return t*Math.exp(-k*t)}
class Breath {
 constructor(){
   this.a=values();this.v=values();this.live=values();this.l=values();this.r=values()
   this.grid=this.live.subarray(0,BASE);this.reset()
 }
 reset(){
   this.a.fill(0);this.a[lower]=1;this.v.fill(0);this.span=IN_TIME;this.out=false
 }
 turn(out,elapsed){
   const h=.002, t=Math.max(0,elapsed), left=Math.max(0,t-h)
   this.sample(left,this.l);this.sample(t+h,this.r);this.sample(t,this.live)
   for(let i=0;i<this.v.length;i++)this.v[i]=(this.r[i]-this.l[i])/(t+h-left)
   this.a.set(this.live)
   this.out=out
   const p=this.a[air]
   const leftWork=1-.87*p-.13*this.a[upper]
   this.span=out?OUT_TIME:Math.max(1.16,IN_TIME*Math.sqrt(Math.max(0,leftWork)))
 }
 sample(sec,z=this.live){
   const out=this.out,a=this.a,v=this.v, s=Math.max(0,sec)
   const t=Math.min(this.span,s), f=distanceClock(t/this.span,out)
   const clock=f*4,windTime=f*6
   const fade=1-at(f,.58,1)
   const charge=out?0:swell(f), empty=out?expelled(windTime,0):0
   const velocity=carry(t,out?12:21)*fade
   const energy=a[air], bb=out?energy*(1-empty):energy+(1-energy)*charge
   z[air]=clamp(bb+velocity*v[air])
   const lift=travel((clock-.82)/3.18,.46,1.65)
   const sink=travel((windTime-1.42)/4.58,.30,1.57)
   const u=out?a[upper]*(1-at(windTime,.32,1.67)):a[upper]+(1-a[upper])*lift
   const d=out?a[lower]+(1-a[lower])*sink:a[lower]*(1-at(clock,.035,1.61))
   z[upper]=clamp(u+velocity*v[upper]);z[lower]=clamp(d+velocity*v[lower])
   z[lip]=out?at(windTime,4.2,5.6)*(1-at(windTime,5.6,6)):0
   z[lip]+=fade*(a[lip]*coast(t,7)+v[lip]*carry(t,14))
   // Re-pressing during a long extension carries any displacement already
   // in the target direction, including after a very short interruption.
   const sign=out?-1:1, offset=sign*a[stretchY], room=out?.123:.087
   const keep=Math.max(0,offset)
   const opposite=Math.min(0,offset)*(out?Math.exp(-((t/1.52)**2)):coast(t,3.2)*fade)
   z[stretchY]=sign*(keep+opposite+(1-clamp(keep/room))*extension(s,this.span,out))+velocity*v[stretchY]
   // Lift a dent first. The wider fold remains in contact a little longer.
   const hit=out?energy*at(empty,0,.236)*(1-empty):0
   const sand=out?(.2+.8*energy)*at(empty,0,.193)*(1-at(empty,.33,.985)):0
   const rebound=fade*coast(t,out?6:5.35)
   z[jet]=clamp(hit+(1-hit)*(a[jet]*rebound)+v[jet]*carry(t,32)*fade)
   z[dent]=clamp(sand+(1-sand)*(a[dent]*rebound)+v[dent]*carry(t,32)*fade)
   for(let j=0;j<SIDE;j++){
     const delay=j/(SIDE-1)
     const q=out?expelled(windTime,delay):0, k=j*4
     const front=out?at(t,.015,.86):at(f,.53,.98)
     const radius=a[k+3]+v[k+3]*carry(t,14)
     const rr=out && a[k+3]===0?q:clamp(radius+(q-radius)*front)
     // Texture z/w keep the fan and its distance independent, so relaxing
     // pressure cannot play the travelling wave backwards through the cloth.
     const p=(.12+.88*energy)*at(q,0,.216)*(1-at(q,.135,.986))
     const fan=(.19+.81*energy)*at(q,.006,.31)*(1-at(q,.245,1))
     const wind=fade*coast(t,(out?6.5:5.4)/(1+.91*delay))
     const inertia=fade*carry(t,22-9*delay)
     const flow=clamp(p+(1-p)*a[k+1]*wind+v[k+1]*inertia)
     const flare=clamp(fan+(1-fan)*a[k+2]*wind+v[k+2]*inertia)
     z[k+1]=flow;z[k+2]=flare;z[k+3]=rr
     for(let i=k;i<BASE;i+=STRIDE)z[i]=q
   }
   for(let j=0;j<SIDE;j++){
     const lag=j/(SIDE-1), gain=out?0:swell((clock-lag)/(4-lag))
     const glide=fade*carry(t,out?13-6*lag:29-21*lag)
     for(let i=j*STRIDE;i<(j+1)*STRIDE;i+=4){
       const h=out?a[i]*(1-z[i]):a[i]+(1-a[i])*gain
       z[i]=clamp(h+v[i]*glide)
     }
   }
   return z
 }
}
const breath=new Breath()

let prompted=false,fg,ready=false,failed=false,frame=0,dt=0,elapsed=0,last=0,loading=false
const now=()=>performance.now()*.001
function reset(k){
 IN_TIME=durations[9];OUT_TIME=durations[10];sent=0;prompted=false;breath.reset();elapsed=dt=0;last=now()
 if(k===8){breath.turn(true,IN_TIME);elapsed=IN_TIME;dt=freeze?3.4:0}
 else if(freeze)elapsed=dt=5.3
}
function update(){
 let t=now(),d=Math.max(0,t-last);last=t
 if(!freeze){elapsed+=d;dt+=d}
}
function turn(out){
 prompted=false;update();sent=0
 IN_TIME=durations[9];OUT_TIME=durations[10]
 breath.turn(out,dt)
 if(!live&&!manual)breath.span=out?OUT_TIME:IN_TIME
 dt=0
}
function draw(){
 const motion=breath.sample(dt),power=motion[air],out=breath.out
 sendPhase(out,dt,breath.span,power)
 if((manual||live)&&!out&&dt>=breath.span&&id===9){
 $('.type h1').textContent=zh?'轻轻吹气。':'Blow gently.'
 if(!prompted)promptForBlow()
 prompted=true
 }
 const split=IN_TIME/(IN_TIME+OUT_TIME)
 const progress=out?split+(1-split)*clamp(dt/OUT_TIME):split*clamp(dt/breath.span)
 const clock=$('#ui .remaining')
 if(clock)clock.textContent=(manual||live?dt:Math.max(0,breath.span-dt)).toFixed(1)+' s'
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('.type').style.transform='translateY('+((.5-power)*15.19)+'px)'
 $('main').style.setProperty('--cursor',progress*360+'deg')
 if(fg&&ready){
 fg.lightTime=still?0:elapsed*tune.drift/100;fg.lightMix=tune.glow/100
 fg.strain=motion[stretchY];fg.draw(out?4+dt:4*progress/split,0,still?0:elapsed%10,4,power)
 $('canvas').classList.add('ready')
 }else if(failed){$('#art').style.setProperty('--lift',-power*157+'px')}
}
function tick(){
 if(![9,10].includes(id)||tools.open||!auto)return
 update();draw();frame=requestAnimationFrame(tick)
}
function stop(){cancelAnimationFrame(frame)}
// Compile and draw once offscreen before the first cue. Some mobile drivers
// defer program compilation until the very first draw. A fence waits for that
// work without making the WebView synchronously read pixels on every frame.
let built=''
function styleKey(){return design+tune.shape}
function prepared(){return built===styleKey()&&(ready||failed)}
function prepare(){
 if(loading&&built===styleKey())return loading
 const job=++epoch
 built=styleKey();ready=false;failed=false
 $('#art').classList.remove('fallback')
 $('canvas').classList.remove('ready')
 loading=(async()=>{
  try{
   if(!fg)fg=new Print($('canvas'))
   await fg.pick(tune.shape,design,job)
   if(epoch!==job)return
   breath.sample(0)
   fg.draw(0,0,0,4,0)
   const g=fg.g
   const fence=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
   g.flush()
   if(fence){
    const deadline=performance.now()+9000
    try{
     while(true){
      const state=g.clientWaitSync(fence,0,0)
      if(state===g.CONDITION_SATISFIED||state===g.ALREADY_SIGNALED)break
      if(state===g.WAIT_FAILED||performance.now()>=deadline)throw Error('Scene warmup unavailable')
      await new Promise(done=>setTimeout(done,36))
     }
    }finally{g.deleteSync(fence)}
   }
   if(g.isContextLost())throw Error('WebGL unavailable')
   if(epoch===job)ready=true
  }catch(e){if(epoch===job)fail(e)}
 })()
 return loading
}
function start(){
 stop()
 if(!prepared()){
  const task=prepare();task.then(()=>{if(task===loading&&!tools.open&&[9,10].includes(id))start()})
  return
 }
 last=now();draw()
 if(!freeze&&auto&&!tools.open&&[9,10].includes(id))frame=requestAnimationFrame(tick)
}
function fail(e){failed=true;console.warn(String(e).slice(0,110));$('#art').classList.add('fallback')}
function seek(seconds){
 dt=Math.max(0,seconds)
 elapsed=(breath.out?IN_TIME:0)+dt
 last=now()
}
return {prepare,prepared,reset,turn,start,stop,seek,waiting:()=>prompted,info:()=>[ready,failed,dt,elapsed,fg?.g.getError()]}

})();