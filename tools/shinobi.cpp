// Bind-space, millimetre-scale pigments shared by the close hands and hero GLB.
#include "airbrush.h"
#include <vector>
#include <cassert>
struct RGB{uint8_t r,g,b;};
RGB encode(C c){
 auto chan=[](float v){return uint8_t(clamp(v+.5f,0.f,255.f));};
 return {chan(c.r),chan(c.g),chan(c.b)};
}
float stroke(float x,float y,float a,float b,float c,float d){
 float t=sat(((x-a)*(c-a)+(y-b)*(d-b))/(sq(c-a)+sq(d-b)));
 return hypotf(x-a-t*(c-a),y-b-t*(d-b));
}
float grain(float x,float y){
 return 14*(noise(.19*x,.22*y)-.5)+21*(noise(2*x,2*y)-.5)+
  18*(noise(6*x,6*y)-.5)+11*(noise(x*.62,y*.64)-.5);
}
C palm(float u,float h,float lateral,int side){
 float s=grain(u,h),n=noise(.66*u,.5*h)-.5;
 float y=h-711, x=u-13.f-.064*y;
 float rim=h+.135*(u-9)+1.3*n;
 if(rim<712){
  float weave=sin(u*16+sin(h*.69))*sin(h*15.7);
  C cloth=C{26,27,36}+(.41*s+5*weave+6*sin(h*.22+.024*u)+11*cos(.069*u+.086*h));
  if(rim<613)return cloth;
  float t=rim-653;
  float thread=cos(.973*(t+.7*sin(u*.14f)+.085*u));
  float fibre=8*sin(9*h+u*.8)+9*sin(u*6.92-h*.97);
  C wrap=C{21,21,28}*(1+.56*thread)+(.35*s+.6*fibre+17*g((thread-.45)/.21));
  wrap=mix(wrap,C{144,102,57}+(s*1.28f+37*cos(.13*u)+52*g((abs(t)-4.7)/.57)),fade(6.45,5.8,abs(t)));
  return mix(cloth,wrap,fade(613,617,rim));
 }
 C c=C{155,102,81}+(s+9*sin(.09*x+.08*y)+5*cos(.45*u-h*.032));
 c=c+C{-11,0,4}*g((x-6*sin(y*.105)-3*sin(.21*y)-.47*n)/.73);
 for(int i=0;i<4;i++){
  float d=u-(-12.f+i*21.f+(i-1.4f)*.035f*(h-805)+1.6*sinf(y*.042+i));
  float tip=side==0?float((int[]){893,912,921,910}[i]):float((int[]){888,910,921,913}[i]);
  float tendon=d+(.075*i-.205)*(805-h);
  c=c+g((h-775)/39)*(-19*g(tendon/3.9)+13*g((tendon+4)/2.45));
  float dx=u-(-12.f+i*21.45f);
  c=c+C{7,-12,-13}*(g(dx/9.5f)*g((h-804)/14.f));
  for(float k:{802.f,tip-43,tip-21}){
   float p=h-k+.029*sq(dx)+n*.69;
   c=c+g(dx/10.f)*(-29*g(p/.47)+11*g((p-.84)/.58)-18*g((p+2.2)/.45)-14*g((p-2.5)/.44));
  }
  if(h>835&&lateral>0){
   float border=sqrt(sq(dx/6.52f)+sq((h-tip+10)/8.12f));
   c=mix(c,C{198,142,127}+(s*.52f+20*g((h-tip+4)/2)+21*g((dx-2)/.77f)),fade(1.03,.84,border));
   c=c+(-34*g((border-1.04f)/.12f));
  }
  if(i>=2){
   float l=h-(i==2?856:842)+dx*.19+sin(dx*.27);
   if(abs(l)<7&&abs(dx)<11.45){
    float cord=cos(l*2.094);
    c=mix(c,C{111,9,15}*(.91+.47*cord)+(s*.34f+9*sin(8*dx+2*l)+23*g((cord-.84)/.105f)),fade(6,4.7,abs(l)));
   }
  }
 }
 if(lateral>0&&y<96){
  float X=x-.17*y+5+n*.74f,Y=y-42+s*.022;
  float a=stroke(X,Y,-21,-16,19,16);
  a=min(a,stroke(X,Y,-20,17,20,-17));a=min(a,stroke(X,Y,-13,-21,-6,21));
  a=min(a,stroke(X,Y,-13,-13,21,2));a=min(a,stroke(X,Y,8,-22,11,22));
  a=min(a,stroke(X,Y,-19,1,10,12));a=min(a,stroke(X,Y,1,7,0,29));
  float dot=min(hypotf(X+6,Y-23),hypotf(X-1,Y+18));
  c=mix(c,C{27,25,32}+s*.33f,max(fade(1.42,.23,a),fade(1.96,.95,dot))*.88f);
 }
 return c;
}
// Repaint in millimetres on the native scan. Distance from the eyes,
// brow and the mouth drive independent layers across split UV islands.
C head(C base,float x,float h,float z){
 const float u=x+8,a=abs(u),eye=a-29.6f,v=h-1611.4f;
 const float face=fade(48,88,z)*fade(1505,1521,h)*fade(1696,1675,h)*fade(68,51,a);
 const float skin=fade(4,24,base.r-base.b)*fade(50,131,base.r);
 float s=grain(x+z*.43,h),r=noise(x*1.58,h*1.29);
 C hair=C{base.r*.28f,base.g*.348f,base.b*.433f}+s*.34f;
 C c=mix(hair,C{base.r*.822f,base.g*.779f,base.b*.765f}+s*.58f,skin);
 c=c*(1-.46f*g((h-1500)/23)*fade(116,68,z)*skin);
 if(z<28||face<=0)return mix(base,c,fade(1400,1470,h));
 float t=fade(1,13,base.r-base.b)*fade(41,91,base.r);
 C p=mix(c,C{163,120,103}+s,.24*t);
 float arch=v-10.3f-4.7f*g((eye-7)/14)-.17f*eye;
 float line=v-.12f*eye-.65f;
 float arc=sat(1-sq(eye/15.f));
 p=p+(-31*g(eye/22)*g((v-2)/10)-21*g((a-12)/5)*g((v+12)/19)
     +9*g((a-38)/16)*g((v+18)/9)-16*g((a-47)/14)*g((v+42)/16))*t;
 p=p+C{-13,-23,-15}*(g(eye/19)*g((v+6)/6)*t);
 p=p+(-18*g((line+6+arc*1.1)/1.7)+7*g((line+8)/1.4))*g(eye/14)*t;
 float brow=fade(26,17,abs(eye))*g((arch+.48*sin(3*u+v*.92))/(1.46+1.09*arc));
 p=mix(p,C{22,17,22}+s,.77*brow);
 p=p+(-29*g((line-4.6*arc)/1.25)-35*g((line-2.65*arc)/.78))*g(eye/15);
 if(arc>0){
  float lens=fade(-.9,.33,line+2.98*arc)*fade(-.3,.93,3.11*arc-line);
  float rad=hypotf(eye+.43,line-.6);
  C iris=mix(C{132,112,108},C{48,31,24}+s*.77f,fade(6.5,5.2,rad));
  iris=iris+(-16*g((rad-5.1)/.75)-28*g(rad/3)-24*g((line-2.9*arc)/1.38));
  iris=iris+184*g((eye+.97)/1.08)*g((line-1.26)/.97);
  p=mix(p,iris,lens);
 }
 p=p+C{-3,-17,-18}*(g(eye/25)*g((v+8)/8));
 p=p+(-23*g((a-4-.21*v)/1.17)*g((v-11)/9)+13*g((v+9)/2)*g(eye/12))*t;
 float nose=h-1573;
 p=p+(-25*g((nose+5.7)/3)*g(u/16)-52*g((a-9)/3.1)*g((nose+4.4)/1.5)
      +37*g(u/4)*g(nose/5)+17*g((u+4)/2)*g((nose-18)/13)-18*g((a-14)/2.5)*g(nose/7))*t;
 float lip=h-1548+.005*sq(u)-.88*g((a-5)/3.9);
 float m=fade(24,15,a);
 p=mix(p,C{115,56,61}+s*.8f+17*g((lip+3)/1.55),.65*m*g(lip/6));
 p=p+(-55*g(lip/1.03)-20*g((lip+9.4)/3.4)+21*g((lip+3)/1.2))*m;
 float beard=fade(1566,1529,h)*fade(1504,1518,h)+.65*g((h-1557)/5)*g(a/22);
 p=mix(p,C{52,46,49},beard*(.22*fade(.56,.79,r)+.079)*t);
 // Fine rain tracks and separated wet locks, tapered to individual tips.
 p=p+39*fade(.84,.94,r)*t;
 // Sweep from the part above the left brow. Thin tips end independently.
 for(int i=0;i<22;i++){
  float j=i-10.5f,tip=1615+10*sin(1.37*i)+8*cos(2.65*i);
  float q=(h-tip)/62,root=9+1.7*j;
  float end=4.62*j+6*sin(i*2.17);
  float dx=u-(end+(root-end)*sq(sat(q)) + (4+4*sin(i*.58))*sin(q*4.3+i*.31));
  float strand=fade(0,.16,q)*fade(1686,1665,h);
  float w=.16+.73*sat(q)+2.73*sq(sat(q));
  p=mix(p,C{12,12,17}+s*.45f,strand*g(dx/w));
  p=p+strand*18*g((dx-w)/.37);
 }
 p=mix(p,hair,fade(1622,1656,h)*fade(157,109,z)*.75);
 return mix(c,p,face);
}
struct Point{float u,v,x,h,z;};
int main(int argc,char**argv){
 const int N=W*W;
 vector<RGB> raw(N),out(N),maps(N);vector<float>depth(N,-5);
 FILE* b=fopen(argv[1],"rb");assert(b&&fread(raw.data(),3,N,b)==N);fclose(b);out=raw;
 Point q[3];
 while(fread(q,sizeof(Point),3,stdin)==3){
  auto [a,b,c]=q;float U=b.u-a.u,V=b.v-a.v,S=c.u-a.u,T=c.v-a.v,det=U*T-S*V;
  if(abs(det)<1e-7)continue;
  float e0=abs(det)/hypotf(S-U,T-V),e1=abs(det)/hypotf(S,T),e2=abs(det)/hypotf(U,V);
  for(int j=max(0,int(min({a.v,b.v,c.v}))-4);j<min(W,int(max({a.v,b.v,c.v}))+5);j++)
   for(int i=max(0,int(min({a.u,b.u,c.u}))-4);i<min(W,int(max({a.u,b.u,c.u}))+5);i++){
    float r=((i-a.u)*T-(j-a.v)*S)/det,s=((j-a.v)*U-(i-a.u)*V)/det,p=1-r-s;
    int k=j*W+i;float f=min({e0*p,e1*r,e2*s});
    if(f< -4||f<depth[k])continue;
    depth[k]=f;
    float x=p*a.x+r*b.x+s*c.x,h=p*a.h+r*b.h+s*c.h,z=p*a.z+r*b.z+s*c.z;
    C src={(float)raw[k].r,(float)raw[k].g,(float)raw[k].b};
    int side=x<0;
    if(abs(x)>600){
     float y=h-(side?1348:1361)+.071*(abs(x)-800);
     src=mix(src,palm(z+94*side,abs(x),y,side),fade(602,623,abs(x)));
    }else if(h>1400)src=head(src,x,h,z);
    out[k]=encode(src);
    float rough=abs(x)>704||h>1510?140.f:192.f;
    bool brass=abs(abs(x)-653+.135*(z+94*side-9))<6;
    maps[k]=encode(C{255,brass?87.f:rough+grain(h,x+z),brass?209.f:0.f});
   }
 }
 auto write=[](const char* path,vector<RGB>& a){
  auto f=fopen(path,"wb");assert(f&&fwrite(a.data(),3,a.size(),f)==a.size());fclose(f);
 };
 write("body.rgb",out);write("finish.rgb",maps);
}
