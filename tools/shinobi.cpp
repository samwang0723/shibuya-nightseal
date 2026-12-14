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
C head(C base,float x,float h,float z){
 float t=fade(6,43,base.r-base.b)*fade(70,178,base.r)*fade(1398,1452,h);
 float a=x+4,eye=abs(a)-29.f;
 float s=grain(x+z*.43,h);
 C c=C{base.r*.87f,base.g*.748f,base.b*.71f}+s*.74f;
 if(z>33){
  c=c+C{1,-11,-10}*(g(eye/21)*g((h-1596)/12)+g(a/17)*g((h-1573)/16));
  c=c+(-23*g(eye/20)*g((h-1614)/11)-11*g(a/17)*g((h-1548)/3));
  float jaw=fade(1571,1521,h)*fade(1485,1520,h)+.43*g((h-1551)/6);
  c=mix(c,C{52,46,49},jaw*(.16*fade(.56,.78,noise(x*2,h*.96))+.063));
  float r=noise(x*1.3,h*.55);
  c=c+43*fade(.89,.99,r)*g((h-1602)/67);
 }
 return mix(base,c,t);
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
 #pragma omp parallel for
 for(int j=0;j<W;j++)for(int i=0;i<W;i++)
  out[j*W+i]=encode(palm((i%2048)*.086f-58,950-j*.105f,1,i/2048));
 write("hands.rgb",out);
}
