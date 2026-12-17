// GPU path for high-DPI displays. Positions arrive in camera space so a
// single indexed draw can cover many objects sharing a texture.
// Camera-space spell hands share the warm key even across the centre line.
export const WARM_HANDS=1<<20
const cameraVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in vec4 tint;
layout(location=3) in vec3 normal;
out vec3 surfaceNormal;
uniform vec3 projection;
uniform mat4 localToEye;
uniform vec4 instanceColor;
uniform highp int flags;
uniform bool resident;
out vec3 eye;
out vec2 vUV;
out vec4 vTint;
void main(){
 eye=pos;
 surfaceNormal=normal;
 vUV=uv;
 vTint=tint;
 if(resident){
   eye=(localToEye*vec4(pos,1.)).xyz*vec3(1.,1.,-1.);
   surfaceNormal=mat3(localToEye)*normal;
   vTint=vec4(instanceColor.rgb*tint.x,instanceColor.a);
   if((flags&1073741824)!=0)vTint.rgb=pos;
 }
 gl_Position=vec4(eye.xy*projection.xy,eye.z-2.*projection.z,eye.z);
}`
const cameraFS=`#version 300 es
precision highp float;
uniform sampler2D diffuse;
uniform sampler2D reflected;
uniform vec2 resolution;
uniform float fog;
uniform bool focusData;
uniform highp int flags;
uniform vec4 instanceColor;
in vec3 eye;
in vec3 surfaceNormal;
uniform mat3 basis;
uniform vec3 lamps;
uniform vec2 aisle;
uniform vec3 torch;
uniform float handSide;
in vec2 vUV;
in vec4 vTint;
out vec4 color;
float roadDamp(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec4 s=dot(i,vec2(41.71,89.37))+vec4(0.,41.71,89.37,131.08);
 vec4 n=fract(sin(s)*4721.43);
 return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
}
void main(){
 vec4 sampleColor=texture(diffuse,vUV);
 if((flags&1073741824)!=0){
   // Spectral gold on the original hand. Work in bind space so the
   // filaments, lotus and glowing creases follow the palm as it turns.
   if(!gl_FrontFacing)discard;
   vec3 p=vTint.rgb;
   vec2 uv=vec2(.465-p.x,p.y-.236);
   vec3 N=normalize(surfaceNormal);
   vec3 V=normalize(vec3(-eye.xy,eye.z));
   float rim=1.-abs(dot(N,V));
   float t=instanceColor.r-1.28;
   float strike=exp(-abs(t-.685)*12.);
   float cloud=roadDamp(uv*9.+p.z*3.-vec2(.6,1.8)*t);
   float leaf=roadDamp(uv*63.+p.z*6.)*.32+roadDamp(uv*147.)*.18;
   float flow=roadDamp(uv*22.+.43*cloud-t*.5+leaf*.38);
   float vein=1.-smoothstep(.006,.065,abs(flow-.49));
   float crease=1.-smoothstep(.25,.76,sampleColor.g);
   float key=dot(N,normalize(vec3(-.42,.64,.77)));
   float melt=.08+.24*cloud+.21*key+.22*leaf-.21*crease+.051*strike;
   float edge=smoothstep(.12,.79,rim);
   vec3 gold=mix(vec3(.41,.074,.009),vec3(1.14,.84,.195),melt);
   gold+=vec3(.48,.32,.115)*vein*(.10+.46*cloud);
   gold+=vec3(.87,.8,.55)*edge;
   gold+=vec3(.23,.176,.082)*pow(max(0.,dot(N,normalize(V+vec3(-.56,.66,.22)))),16.);
   float r=length(uv);
   float a=atan(uv.y,uv.x);
   float wheel=abs(r-.135);
   float petals=abs(r-.088-.031*cos(8.*a+1.7*t));
   float sigil=exp(-310.*min(wheel,petals))+.54*exp(-385.*abs(r-.146));
   float sun=exp(-14.*r);
   float rays=pow(max(0.,cos(39.*a+1.6*sin(8.*a)+t)),8.)*exp(-9.*r);
   gold+=vec3(1.,.88,.42)*(.60*sigil+(.55+.45*strike)*sun+.81*rays);
   float base=smoothstep(-.04,.105,p.y+.05*cloud+.04*leaf);
   float alpha=vTint.a*base*clamp(.56+.22*cloud+.61*rim+.34*sigil+.1*strike,0.,1.);
   color=vec4(gold,alpha);
   return;
 }
 if((flags & 1)!=0 && sampleColor.a<.45)discard;
 if((flags&268435456)!=0){
   vec2 leaf=(vUV-vec2(.75,.241))*4.04;
   float contour=.73+.31*roadDamp(vUV*44.)+.16*roadDamp(vUV*212.);
   if(dot(leaf,leaf)>contour)discard;
 }
 if((flags&262144)!=0){
  vec2 p=fract(vUV*2.);
  vec2 edge=min(p,1.-p);
  if(min(edge.x,edge.y)<.012+.064*roadDamp(42.*p)+.044*roadDamp(11.*p))discard;
 }
 if((flags & 8192)!=0 && sampleColor.g<.42)discard;
 float d=1./gl_FragCoord.w;
 if((flags & 2)!=0){
   vec2 coord=gl_FragCoord.xy/resolution;
   float wet=sampleColor.r;
   float roughness=.5+wet*wet*9.;
   vec2 shift=(sampleColor.gb-.5)*vec2(.009,-.081)*roughness;
   vec2 offset=vec2(.001,-.002*roughness);
   vec3 light=mix(texture(reflected,coord+shift).rgb,texture(reflected,coord+shift+offset).rgb,.39);
   float shine=max(.07,.08+min(1.,d*3.1)*.59+.34*(1.-wet)-wet*.3+(sampleColor.b-.5)*.54);
   float base=(3.+wet*14.+max(0.,wet-.685)*260.)/255.;
   if((flags&134217728)!=0){
     // The shrine uses the scan itself as a paving relief map. Preserve the
     // seams under grazing reflections and break the gold up along the joints.
     float grit=roadDamp(vUV*738.);
     float puddle=smoothstep(.16,.61,roadDamp(vUV*6.)+.2*(grit-.5));
     vec2 slope=vec2(dFdx(wet),dFdy(wet));
     vec2 ripple=vec2(1.3,3.1)*(.00085*(grit-.5)+.025*slope);
     vec3 sky=texture(reflected,coord+ripple).rgb;
     sky+=texture(reflected,coord+ripple*-.67+vec2(.0,.001)).rgb*.58;
     sky+=texture(reflected,coord+vec2(-.0007,.004)*(1.-puddle)).rgb*.47;
     vec3 stone=vec3(.12,.181,.245)*wet*(.68+.62*grit);
     color=vec4(stone+(sky/2.05)*(.28+.46*puddle)*smoothstep(.0,.099,wet),1.);
     return;
   }
   if((flags&8388608)!=0){
     float film=roadDamp(vUV*vec2(8.,11.))*.64+roadDamp(vUV*vec2(34.,46.))*.36;
     float grit=roadDamp(vUV*vec2(593.,927.));
     float puddle=smoothstep(.24,.71,film+.29*(grit-.5));
     shine*=.34+.57*puddle+.13*grit;
     base+=.046*grit*(1.-puddle);
   }
   color=vec4(base*vec3(.68,1.,1.25)+shine*light,1.);
   return;
 }
 if((flags&33554432)!=0){
   // Fragment-level wear so wet asphalt still shows through the paint.
   vec2 st=vUV*vec2(7.,1.);
   float grain=.57*roadDamp(36.*st)+.43*roadDamp(9.*st);
   float edge=min(vUV.y,1.-vUV.y);
   if(grain<.28+.31*(1.-smoothstep(.0,.12,edge)))discard;
   vec2 at=gl_FragCoord.xy/resolution+vec2(.002,.017)*(grain-.5);
   color=vec4(vTint.rgb*(.26+.43*grain)*sampleColor.r+.36*texture(reflected,at).rgb,1.);
   return;
 }
 float m=(flags & 16)!=0?0.:min(.88,1.-1./(1.+d*d*fog));
 vec3 c=sampleColor.rgb*vTint.rgb;
 if((flags&536870912)!=0){
  // Dissolve the top of the cedar panorama into the night sky.
  c=mix(vec3(.06,.125,.2),c,smoothstep(.0,.215,vUV.y));
 }

 if((flags&67108864)!=0){
   // Along-span stains and oxide at the flange. Use the concrete scan
   // as the low-frequency colour layer and retain the lamp bounce.
   vec2 st=vUV*vec2(44.,1.);
   float stain=roadDamp(st*vec2(11.,1.6));
   float drip=roadDamp(st*vec2(41.,3.));
   float wear=roadDamp(st*vec2(3.,7.))*.6+drip*.4;
   float rust=smoothstep(.42,.91,wear*.65+.35*stain+.24*pow(vUV.y,6.));
   c*=mix(vec3(.48,.65,.72),vec3(.79,.32,.13),rust)*(.53+.69*stain+.51*drip);
 }
 if((flags&16384)!=0){
  vec2 screen=gl_FragCoord.xy/resolution;
  float rough=sampleColor.b-1.22*sampleColor.r;
  vec2 tile=vUV*vec2(4.25,5.48);
  float wet=.54*roadDamp(tile)+.31*roadDamp(tile*3.9)+.15*roadDamp(tile*13.5);
  float water=smoothstep(.24,.65,wet-1.5*(rough-.261));
  float stone=dot(sampleColor.rg,vec2(.61,.39));
  vec2 jitter=vec2(sampleColor.r-sampleColor.g+.02,stone-.28);
  vec2 uv=screen+vec2(.057,.081)*jitter*(1.-.83*water);
  vec2 spread=vec2(.002,.014)*(1.-.92*water);
  vec3 reflectedShop=texture(reflected,uv).rgb*.5+
      (texture(reflected,uv+spread).rgb+texture(reflected,uv-spread).rgb)*.25;
  c=stone*vTint.rgb*vec3(.9,.92,.97)*(1.-.47*water)+
      reflectedShop*(.149+.38*water)*smoothstep(.02,.26,screen.y);
 }
 if((flags&131072)!=0){
  vec3 dir=normalize(eye);
  float side=abs(dir.x);
  float band=sin(vUV.x*43.+dir.x*12.+dir.y*.4);
  float strip=pow(max(0.,band),16.);
  c=c*(.87-.27*side)+vec3(.046,.106,.145)*(.4+side+strip);
  c+=vec3(.12,.161,.19)*pow(max(0.,sin(dir.y*8.+vUV.x*.67+.061)),115.)*strip;
 }
 // Character key, soft fill and cool rim. Normals and half vectors
 // are in camera space. Keep lighting independent of the phone cone.
 if((flags&7936)!=0){
  vec3 V=normalize(vec3(-eye.xy,eye.z));
  vec3 N=surfaceNormal*inversesqrt(max(1e-7,dot(surfaceNormal,surfaceNormal)));
  if(dot(N,V)<0.)N=-N;
  // Mirror the key with the mesh so the light stays on the same knuckles
  // even when a fingertip crosses the centre of the frame.
  float side=(flags&${WARM_HANDS})!=0?handSide:1.;
  vec3 L=normalize(vec3(-.57*side,.85,.67));
  vec3 H=normalize(V+L);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float gloss=clamp(dot(N,H),0.,1.);
  float key=dot(N,L);
  if((flags&32768)!=0){
   // The scanned uniform and face share one atlas. Blend cloth and skin
   // response continuously at the hairline, visor, collar and wrists.
   float skin=smoothstep(.01,.13,sampleColor.r-sampleColor.b);
   float fill=smoothstep(-.57,1.,key);
   if((flags&524288)!=0)fill=.34+.66*fill;
   float fibre=pow(gloss,39.)+.26*pow(gloss,8.);
   vec3 cloth=c*(.75+.51*fill)+vec3(.059,.083,.118)*fibre+vec3(.1,.15,.19)*rim;
   vec3 face=c*mix(vec3(.56,.56,.65),vec3(1.06,1.03,1.01),fill)
             +vec3(.072,.056,.041)*pow(gloss,47.)+vec3(.085,.135,.19)*rim;
   c=mix(cloth,face,skin);
  }else if((flags&256)!=0){
   float fill=smoothstep(-.56,1.,key);
   // Her portrait already has nose and lip occlusion. Lift only the
   // bounce term so inclining the head cannot put a stripe on her jaw.
   if((flags&65536)!=0)fill=.61+.39*fill;
   if((flags&2097152)!=0)fill=.43+.57*fill;
   float oils=(.55+sampleColor.r*.43)*((flags&2097152)!=0?.48:1.);
   c*=mix(vec3(.56,.56,.65),vec3(1.13,1.105,1.09),fill);
   c+=vec3(.13,.109,.095)*(pow(gloss,36.)*.52+pow(gloss,117.)*.52)*oils;
   c+=vec3(.12,.2,.29)*rim*((flags&65536)!=0?.22:(flags&2097152)!=0?.45:1.);
  }else if((flags&512)!=0){
   c*=.64+.56*smoothstep(-.56,1.,key);
   c+=vec3(.089,.117,.145)*(pow(gloss,38.)+.36*pow(gloss,8.));
   c+=vec3(.104,.174,.217)*rim;
  }else{
   // Reflections of the windows, street lamps and skyline on curved panels.
   vec3 R=reflect(-V,N);
   float line=sin(R.x*19.+R.z*8.+eye.z*.51)*.5+.5;
   float shop=smoothstep(.04,.21,R.y)*(1.-smoothstep(.32,.45,R.y));
   float rail=exp(-abs(R.y-.39)*70.);
   float sky=smoothstep(.36,.87,R.y);
   float glass=(flags&2048)!=0?1.:0.;
   float chrome=(flags&4096)!=0?1.:0.;
   vec3 env=vec3(.108,.19,.24)*sky+shop*(.27+.7*line)*vec3(.336,.237,.145)
          +vec3(.44,.62,.78)*rail+vec3(.13,.165,.21)*rim;
   if(glass>.5 && vUV.y>0.){
    // Window mullions and wet glass. Raindrops stay attached to the
    // surface when the camera turns. Fade small details in the distance.
    float facade=R.x*12.+R.z*6.+R.y*2.1;
    float seam=smoothstep(.039,.083,abs(fract(facade)-.5));
    float strip=1.-smoothstep(.014,.045,abs(R.y-.288));
    float edge=smoothstep(.0,.08,min(min(vUV.x,1.-vUV.x),min(vUV.y,1.-vUV.y)));
    env=env*(.44+.32*seam)+vec3(.155,.122,.087)*seam*strip;
    env+=vec3(.052,.082,.099)*smoothstep(.29,.78,R.y)*sin(facade*6.28);
    env*=.48+.52*edge;
    vec2 cells=vUV*vec2(151.,58.);
    vec2 h=fract(floor(cells)*vec2(.1031,.1317));
    float wet=fract(dot(h,h.yx+31.37)*17.47);
    vec2 delta=fract(cells)-.2-.6*h;
    float bead=(1.-smoothstep(.042,.182,length(delta)))*step(.73,wet);
    env+=vec3(.24,.33,.41)*bead*(1.-smoothstep(7.,14.,d));
   }
   c=c*(.53+.4*smoothstep(-.67,.92,key)+.07*max(N.y,0.))
       +env*(.53+.41*glass+.82*chrome)+vec3(.69,.8,.91)*pow(gloss,127.);
  }
 }
 vec3 haze=((flags & 4)!=0)?vec3(0.):vec3(.094,.263,.33);
 c=mix(c,haze,m);
 if(lamps.x>=0.){
   if((flags&64)!=0)c*=lamps.y;
   else{
    // Reconstruct a ray from the phone lens to each fragment. A hand-held
    // source falls off with depth and has different parallax at every seat.
    vec3 q=basis*vec3(eye.xy,-eye.z);
    q.x+=aisle.x;
    q.z-=aisle.y;
    float side=abs(q.x);
    float phase=fract((q.z-.81)/3.16+.5)-.5;
    vec3 delta=vec3(side-1.15,q.y-.68,phase*3.16);
    float nearLamp=1./(1.+dot(delta,delta)*2.25);
    vec3 end=vec3(q.xy-vec2(0.,.54),mod(q.z+6.36+6.9,13.8)-6.9);
    float pool=.192+1.35*nearLamp+1.04/(1.+dot(end,end)*2.6);
    vec2 ray=(eye.xy-vec2(.22,-.16))/max(.3,eye.z-.21)-torch.xy+vec2(.044,-.032);
    float r2=dot(ray,ray);
    float spot=(1.-smoothstep(.023,.079,r2))*.86+1.08/(1.+r2*27.);
    float spill=lamps.z*spot/(1.+.031*d*d);
    vec3 red=lamps.y*pool*vec3(1.08,.069,.057);
    vec3 base=vec3(.014,.021,.033)+lamps.x*(vec3(.82,.91,1.05)+torch.z*vec3(.19,.39,.5));
    vec3 cold=vec3(.87,1.13,1.42)*spill;
    if((flags&128)!=0){
     // A white bounce from the phone, a thin emergency rim and a soft
     // ceiling on specular light. Keep the iris legible at arm's length.
     vec3 fill=vec3(.59,.61,.71)+lamps.x*.22+min(spill,.85)*vec3(.15,.20,.25);
     float edge=smoothstep(.09,.42,abs(eye.x)/d);
     c*=fill+red*(.14+.44*edge);
    }else c=c*(base+red+cold)+cold*.036+red*.015;
   }
 }
 if((flags&524288)!=0){
  // Keep the cold/warm split on the actors, never between the two hands.
  float red=(flags&${WARM_HANDS})!=0?1.:smoothstep(-.14,.09,eye.x);
  c*=mix(vec3(.69,.85,1.04),vec3(1.03,.89,.84),red);
 }
 if((flags&32768)!=0){
  vec3 shoulder=max(c-.67,vec3(0.));
  c=min(vec3(.67),c)+shoulder/(1.+shoulder*3.25);
 }
 if((flags&65536)!=0){
  // Iris reflectance follows the two UV landmarks through eyelid motion.
  vec2 pixel=(vUV*vec2(4096.,2732.)-vec2(880.,51.))/.9;
  vec2 eyePoint=pixel-(pixel.x<633.?vec2(453.,455.):vec2(815.,456.));
  float r=length(eyePoint);
  float pupil=(1.-smoothstep(18.,30.,r))*smoothstep(4.,17.,r);
  c+=vTint.a*(vec3(.38,.039,.018)*pupil + vec3(.099,.008,.006)*exp(-r*r/1800.));
  // Wet highlights stay on Satsuki's cornea, tear and lower lip through
  // both the red-eye transition and the seated, unpossessed exchange.
  vec3 n=surfaceNormal*inversesqrt(max(1e-7,dot(surfaceNormal,surfaceNormal)));
  vec3 viewDir=normalize(vec3(-eye.xy,eye.z));
  vec2 lean=clamp(n.xy+viewDir.xy,vec2(-1.),vec2(1.));
  vec2 glint=(eyePoint-vec2(5.,-8.)+lean*8.)/vec2(3.1,2.3);
  float eyeLight=exp(-dot(glint,glint));
  vec2 drop=(pixel-vec2(832.,715.))/vec2(10.,14.);
  float bead=1.-smoothstep(.71,1.13,length(drop));
  vec2 flash=(drop-vec2(-.22,.31)+lean*.55)*3.2;
  float wet=bead*(.13+.63*exp(-dot(flash,flash)));
  vec2 lip=(pixel-vec2(633.,887.))/vec2(102.,22.);
  float shine=exp(-dot(lip,lip))*pow(max(0.,dot(n,normalize(viewDir+vec3(.2,.64,.73)))),37.);
  c+=vec3(.72,.85,1.)*(eyeLight*.72+wet*.65)+vec3(.16,.12,.13)*shine;
  color=vec4(c,1.);
 }else color=vec4(c,sampleColor.a*vTint.a);
 if((flags&16777216)!=0){
  // Coordinates on the 4096 x 2304 plate, independent of the camera and mip.
  // Warm the illuminated steel only. Leave the beacon, sky and gaps between
  // girders alone, and reserve headroom for the subsequent bloom pass.
  vec2 px=vUV*vec2(4096.,2304.);
  float axis=2591.+.008*(px.y-660.);
  float width=5.+.055*max(0.,px.y-733.)+.24*max(0.,px.y-1190.);
  width+=12.*smoothstep(1140.,1165.,px.y)*(1.-smoothstep(1200.,1220.,px.y));
  float edge=6.+.19*width;
  float mask=(1.-smoothstep(width-.4*edge,width+edge,abs(px.x-axis)))*
    smoothstep(707.,737.,px.y)*(1.-smoothstep(1380.,1486.,px.y));
  float luma=dot(c,vec3(.30,.57,.13));
  float lit=mask*smoothstep(.33,.67,luma);
  vec3 night=c*vec3(.95,.99,1.08);
  vec3 bright=max(night-.62,vec3(0.));
  night-=bright-bright/(1.+bright*2.3);
  vec3 amber=mix(c,vec3(luma),.42)*vec3(.81,.55,.265);
  color.rgb=mix(night,amber,lit);
 }
 if((flags&12)==0&&focusData)color.a=clamp(d*.0625,0.,1.);
 if((flags&4194304)!=0){
  float tower=smoothstep(.11,.31,c.r-c.b);
  color.a*=max(tower,smoothstep(.37,.85,vUV.y));
  color.rgb=mix(c,vec3(.075,.169,.213),(.23+.58*smoothstep(.73,1.,vUV.y))*(1.-tower));
 }
}`
const postVS=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const bloomFS=`#version 300 es
precision highp float;
uniform sampler2D screen;
uniform vec2 stepUV;
in vec2 uv;
out vec4 color;
void main(){
 vec3 glow=vec3(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec3 a=texture(screen,uv+vec2(x,y)*stepUV).rgb;
   glow+=a*max(0.,max(max(a.r,a.g),a.b)-.578);
 }
 color=vec4(glow*.42,1.);
}`
const finishFS=`#version 300 es
precision highp float;
uniform sampler2D screen;
uniform sampler2D glow;
uniform vec2 stepUV;
uniform vec3 flash;
uniform float hurt;
uniform float focus;
uniform vec4 pressure;
in vec2 uv;
out vec4 color;
void main(){
 vec2 lens=uv;
 float crest=0.;
 if(pressure.w>0.){
  // A compression followed by rarefaction bends the underlying scene
  // in opposite directions on the two sides of the pressure front.
  float aspect=stepUV.y/stepUV.x;
  vec2 p=vec2(uv.x*aspect,1.-uv.y)-pressure.xy;
  float d=length(p);
  float width=.012+.075*pressure.z;
  float phase=(d-pressure.z)/width;
  float response=exp(-phase*phase*.64)*pressure.w;
  float trailing=(d-pressure.z*.68)/width;
  vec2 direction=p/max(d,.0001)*vec2(1./aspect,-1.);
  lens+=direction*(.043*phase*response+.014*pressure.w*trailing*exp(-trailing*trailing));
  crest=response;
 }
 vec4 center=texture(screen,lens);
 vec3 c=center.rgb;
 if(focus>0.){
  // Circle of confusion from the opaque pass distance. Near silhouettes
  // mask out taps from the background and hands stay sharp in camera space.
  float blur=smoothstep(focus+.42,focus+2.8,center.a*16.);
  if(blur>.02){
   vec3 accum=c;float weight=1.;
   for(int i=0;i<18;i++){
    float a=float(i)*2.399963;
    vec2 dt=stepUV*vec2(cos(a),sin(a))*sqrt(float(i)+1.)*.315*blur;
    vec4 t=texture(screen,lens+dt);
    float v=smoothstep(focus+.23,focus+.84,t.a*16.);
    accum+=t.rgb*v;weight+=v;
   }
   c=accum/weight;
  }
 }
 vec3 b=texture(glow,uv).rgb*.22;
 for(int i=0;i<8;i++){
   float a=float(i)*.785398;
   vec2 delta=stepUV*vec2(cos(a),sin(a));
   b+=texture(glow,uv+delta).rgb*.063;
   b+=texture(glow,uv+delta*2.13).rgb*.034;
 }
 vec2 v=uv-vec2(.5,.52);
 float d=dot(v,v);
 float vignette=1.02-d*d*1.9;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))*.014-.011;
 vec3 source=c*vec3(1.075,1.045,1.025)+b*.477+grain+vec3(hurt*d*1.843,0.,.0078);
 if(focus>=0.){
  source=source*vec3(.989,.977,1.022)+vec3(.0,.006,.012);
  source=(source-.16)*1.045+.16;
  source+=vec3(.018,.042,.068)*(1.-smoothstep(.06,.58,c.r))*(.4+uv.y);
  source*=1.-.44*d;
 }
 source+=vec3(.014,.157,.055)*crest;
 color=vec4((source+flash*(1.-d*2.))*vignette,1.);
}`
export function createGPU(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
 if(!gl||Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))<4096)return null
 const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')
 const tex2=gl.TEXTURE_2D
 function program(vs,fs){
  const p=gl.createProgram()
  for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(kind)
   gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const out={program:p}
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const {name}=gl.getActiveUniform(p,i)
   out[name]=gl.getUniformLocation(p,name)
  }
  return out
 }
 const world=program(cameraVS,cameraFS),lights=program(postVS,bloomFS),finish=program(postVS,finishFS)
 const textures=[],baseLevels=[],animated=[]
 const anisotropyLevel=anisotropy?Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1
 const bind=(slot,texture)=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(tex2,texture)}
 function createTexture(){
  const t=gl.createTexture();bind(0,t)
  gl.texParameteri(tex2,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(tex2,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(tex2,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(tex2,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  return t
 }
 function upload(n,w,h,bytes,live=false){
  if(textures[n])gl.deleteTexture(textures[n])
  textures[n]=createTexture()
  const packed=bytes instanceof Uint16Array
  gl.texImage2D(tex2,0,packed?gl.RGB5_A1:gl.RGBA8,w,h,0,gl.RGBA,packed?gl.UNSIGNED_SHORT_5_5_5_1:gl.UNSIGNED_BYTE,bytes)
  if(live){animated.push([n,w,h,bytes]);return}
  baseLevels[n]=textures[n]
  finishTexture()
 }
 function finishTexture(){
  gl.generateMipmap(tex2);gl.texParameteri(tex2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  if(anisotropy)gl.texParameterf(tex2,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,anisotropyLevel)
 }
 function demote(n){
  if(textures[n]!==baseLevels[n])gl.deleteTexture(textures[n])
  textures[n]=baseLevels[n]
 }
 async function promote(n,w,h,bytes,valid){
  const next=createTexture()
  let done=false
  try{
   gl.texStorage2D(tex2,1+Math.floor(Math.log2(Math.max(w,h))),gl.RGB5_A1,w,h)
   if(gl.getError()!==gl.NO_ERROR)return false
   // At most 2 MiB of pixel transfers per frame. Rebind because the game
   // uses the same texture unit while this upload is suspended.
   for(let y=0;y<h;y+=256){
    await new Promise(r=>requestAnimationFrame(r))
    if(!valid()||gl.isContextLost())return false
    const rows=Math.min(256,h-y)
    bind(0,next)
    gl.texSubImage2D(tex2,0,0,y,w,rows,gl.RGBA,gl.UNSIGNED_SHORT_5_5_5_1,bytes.subarray(y*w,(y+rows)*w))
   }
   finishTexture()
   if(gl.getError()!==gl.NO_ERROR)return false
   textures[n]=next;done=true
   return true
  }finally{if(!done)gl.deleteTexture(next)}
 }
 upload(0,1,1,new Uint8Array([255,255,255,255]))
 function target(depth=true){
  const fb=gl.createFramebuffer(),color=createTexture(),z=depth&&gl.createRenderbuffer()
  let w=0,h=0
  return {color,activate(x,y){
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   gl.viewport(0,0,x,y)
   if(w===x&&h===y)return
   w=x;h=y;bind(0,color)
   gl.texImage2D(tex2,0,gl.RGBA8,x,y,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex2,color,0)
   if(z){
    gl.bindRenderbuffer(gl.RENDERBUFFER,z)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,x,y)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('GPU surface unavailable')
  }}
 }
 const reflection=target(),scene=target(),bloom=target(false)
 const vbo=gl.createBuffer(),ibo=gl.createBuffer(),vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
 for(const [id,size,start] of [[0,3,0],[1,2,12],[2,4,20],[3,3,36]]){
  gl.vertexAttribPointer(id,size,gl.FLOAT,false,48,start)
  gl.enableVertexAttribArray(id)
 }
 let verts=new Float32Array(12*65536),indices=new Uint32Array(180000)
 let v=0,j=0,lastTex=-1,lastFlags=-1
 const batches=[]
 // Keep immutable local vertices on the GPU. A moving tree crown and
 // multiple cars can reuse a buffer across both views and every frame.
 const resident=new WeakMap()
 let frameId=0
 function geometry(o){
  const key=o.resident?o.geometryKey??o:o
  let cached=resident.get(key)
  if(cached){
   if(!o.resident&&cached.frame!==frameId){
    cached.frame=frameId
    gl.bindBuffer(gl.ARRAY_BUFFER,cached.buffer)
    gl.bufferData(gl.ARRAY_BUFFER,o.vertices,gl.STREAM_DRAW)
    if(o.normals){
     gl.bindBuffer(gl.ARRAY_BUFFER,cached.normal)
     gl.bufferData(gl.ARRAY_BUFFER,o.normals,gl.STREAM_DRAW)
    }
   }
   return cached.layout
  }
  const layout=gl.createVertexArray()
  gl.bindVertexArray(layout)
  function store(target,data){
   const buffer=gl.createBuffer()
   gl.bindBuffer(target,buffer)
   gl.bufferData(target,data,target===gl.ELEMENT_ARRAY_BUFFER||o.resident?gl.STATIC_DRAW:gl.STREAM_DRAW)
   return buffer
  }
  cached={layout,frame:frameId,buffer:store(gl.ARRAY_BUFFER,o.vertices)}
  for(const [id,size,start] of [[0,3,0],[1,2,12],[2,1,20]]){
   gl.vertexAttribPointer(id,size,gl.FLOAT,false,24,start)
   gl.enableVertexAttribArray(id)
  }
  if(o.normals){
   cached.normal=store(gl.ARRAY_BUFFER,o.normals)
   gl.vertexAttribPointer(3,3,gl.FLOAT,false,12,0)
   gl.enableVertexAttribArray(3)
  }
  store(gl.ELEMENT_ARRAY_BUFFER,o.indices)
  gl.bindVertexArray(vao)
  resident.set(key,cached)
  return layout
 }
 function begin(pass,w,h,f,fog,ride=null,m=null,avenue=false,lightMirror=false,focusData=false){
  if(gl.isContextLost())throw Error('GPU context lost')
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
  if(pass===0){const divisor=lightMirror?4:2;reflection.activate(w/divisor,h/divisor)}
  if(pass===1)scene.activate(w,h)
  if(!avenue&&(pass===0||pass===1))for(const [n,x,y,b] of animated){
   bind(0,textures[n]);gl.texSubImage2D(tex2,0,0,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,b)
  }
  gl.bindVertexArray(vao)
  gl.useProgram(world.program)
  gl.uniform3f(world.projection,2*f/w,2*f/h,pass===2?.012:.057)
  gl.uniform1f(world.fog,fog)
  gl.uniform1i(world.focusData,focusData||pass===2)
  if(ride){
   gl.uniformMatrix3fv(world.basis,false,[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]])
   gl.uniform2f(world.aisle,ride.lateral||0,ride.depth||0)
   gl.uniform3f(world.lamps,ride.light,ride.red,ride.beam)
   gl.uniform3f(world.torch,ride.aimX,ride.aimY,ride.travelLight)
  }else gl.uniform3f(world.lamps,-1,0,0)
  gl.uniform2f(world.resolution,w,h)
  gl.uniform1i(world.reflected,1)
  bind(1,pass===1?reflection.color:textures[0])
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  gl.clearColor(.06,.125,.2,1)
  gl.clear(gl.DEPTH_BUFFER_BIT|(pass===2?0:gl.COLOR_BUFFER_BIT))
  lastTex=lastFlags=-1;v=j=batches.length=0
 }
 function push(o,m,r,g,b){
  if(!o.vertexTint&&(o.resident||o.streamLocal)){
   batches.push([o.tex,o.flags,j,geometry(o),o.count,new Float32Array(m),r,g,b,o.possession??o.opacity,o.handSide])
   lastTex=lastFlags=-1
   return
  }
  const data=o.vertices,base=v/12,colors=o.vertexTint
  if(v+12*o.n>verts.length){const a=new Float32Array((v+12*o.n)*2);a.set(verts);verts=a}
  if(j+o.count>indices.length){const a=new Uint32Array((j+o.count)*2);a.set(indices);indices=a}
  if(o.tex!==lastTex||o.flags!==lastFlags){
   lastTex=o.tex;lastFlags=o.flags
   batches.push([lastTex,lastFlags,j])
  }
  for(let k=0;k<data.length;k+=6){
   const x=data[k],y=data[k+1],z=data[k+2],l=data[k+5]
   verts[v++]=x*m[0]+y*m[4]+z*m[8]+m[12]
   verts[v++]=x*m[1]+y*m[5]+z*m[9]+m[13]
   verts[v++]=-(x*m[2]+y*m[6]+z*m[10]+m[14])
   verts[v++]=data[k+3];verts[v++]=data[k+4]
   if(colors){
    const i=k>>1
    verts[v++]=colors[i]*r/128;verts[v++]=colors[i+1]*g/128;verts[v++]=colors[i+2]*b/128
   }else{
    verts[v++]=l*r;verts[v++]=l*g;verts[v++]=l*b
   }
   verts[v++]=o.coverage?o.coverage[k/6]*o.opacity:o.possession??o.opacity
   const normals=o.normals
   if(normals){
    const a=k>>1,nx=normals[a],ny=normals[a+1],nz=normals[a+2]
    verts[v++]=nx*m[0]+ny*m[4]+nz*m[8]
    verts[v++]=nx*m[1]+ny*m[5]+nz*m[9]
    verts[v++]=nx*m[2]+ny*m[6]+nz*m[10]
   }else v+=3
  }
  for(let i=0;i<o.count;i++)indices[j++]=base+o.indices[i]
 }
 function draw(){
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,v),gl.STREAM_DRAW)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,j),gl.STREAM_DRAW)
  let state=-1,fixed=false
  gl.uniform1i(world.resident,0)
  for(let i=0;i<batches.length;i++){
   const [n,flag,start]=batches[i],end=batches[i+1]?.[2]??j
   if(state!==flag){
    state=flag
    gl.uniform1i(world.flags,flag)
    if(flag&12){
     gl.depthMask(false);gl.enable(gl.BLEND)
     // Keep the projection in focus without writing distance as coverage.
     if(flag&1073741824)gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA)
     else gl.blendFunc(gl.SRC_ALPHA,(flag&4)?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
    }else{gl.depthMask(true);gl.disable(gl.BLEND)}
   }
   bind(0,textures[n])
   const batch=batches[i],layout=batch[3]
   if(fixed!==!!layout){
    fixed=!!layout
    gl.uniform1i(world.resident,+fixed)
    if(!fixed)gl.bindVertexArray(vao)
   }
   if(layout){
    gl.bindVertexArray(layout)
    gl.uniformMatrix4fv(world.localToEye,false,batch[5])
    gl.uniform4f(world.instanceColor,batch[6],batch[7],batch[8],batch[9])
    if(flag&WARM_HANDS)gl.uniform1f(world.handSide,batch[10])
    gl.drawElements(gl.TRIANGLES,batch[4],gl.UNSIGNED_INT,0)
   }else gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_INT,start*4)
  }
 }
 function post(ctx,w,h,amount,tint,hurt,focus,wave){
  frameId++
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(null)
  bloom.activate(w/8,h/8)
  gl.useProgram(lights.program);bind(0,scene.color)
  gl.uniform2f(lights.stepUV,2.75/w,2.75/h)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h)
  gl.useProgram(finish.program);bind(0,scene.color);bind(1,bloom.color)
  gl.uniform1i(finish.glow,1)
  gl.uniform2f(finish.stepUV,.011*h/w,.011)
  gl.uniform3f(finish.flash,...tint.map(c=>c*amount/255))
  gl.uniform1f(finish.hurt,hurt)
  gl.uniform1f(finish.focus,focus)
  if(wave)gl.uniform4f(finish.pressure,wave.x,wave.y,wave.radius,wave.power*wave.flight)
  else gl.uniform4f(finish.pressure,0,0,0,0)
  gl.drawArrays(gl.TRIANGLES,0,3)
  ctx.drawImage(canvas,0,0)
 }
 return {begin,push,draw,post,upload,promote,demote}
}
