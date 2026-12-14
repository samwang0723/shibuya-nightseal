// Native scan samples in the top half. The lower charts are authored at
// final texel size. No screen-space highlights baked into the ticket lane.
#include "airbrush.h"
#include <vector>
#include <cassert>
C operator-(C color,float value){return color+(-value);}
using Byte=unsigned char;
struct RGB{Byte r,g,b;};
vector<RGB> scan(const char* path){
 vector<RGB> s(W*W);
 FILE* f=fopen(path,"rb");assert(f&&fread(s.data(),3,s.size(),f)==s.size());fclose(f);return s;
}
auto glaze=scan("long_white_tiles.rgb"),slab=scan("grey_tiles.rgb"),chips=scan("terrazzo_tiles.rgb");
float lum(RGB c){return .34*c.r+.48*c.g+.18*c.b;}
float seam(float x,float period){return abs(remainderf(x,period));}
float joint(float d){return -63*g(d/2.1f)-22*g(d/5)+18*g((d-4)/1.4f);}
float stud(float x,float y){
 float r=hypot(x,y);
 return 36*g((r-5)/1.1)-46*g((r-7)/1.3)-64*g(r/3.8)+15*g((r-3)/.8);
}
C paint(int i,int j){
 float x=i%2048,y=j%2048;
 float n=rand2(i,j)-.5,n2=noise(x/61,y/68)-.5;
 float grit=lum(chips[(i+71)%4096+4096*j])-119;
 if(j<2048){
  if(i<2048){
   float l=lum(glaze[2*j+8192*i]);
   float pigment=clamp((l-105)/102,.19f,1.32f);
   float edge=abs(y-963);
   C c=mix(C{163,178,176},C{19,101,91},fade(73,64,edge));
   c=mix(c,C{53,65,72},fade(1904,1910,y));
   float falloff=.71+.25*g((y-711)/805)+.14*g((y-280)/233);
   float grime=fade(1690,2000,y)*noise(x*.17,y*.017);
   return c*(falloff*pigment)+joint(edge-72)+22*g((edge-49)/4)
     +22*g((y-411-7*n2)/21)*g((x-1024)/713)+n*4-37*grime;
  }
  float l=lum(slab[2*int(x)+8192*j]);
  float d=min(seam(x,512),seam(y,512));
  float lamp=g((x-512)/128)+g((x-1536)/128);
  return C{66,77,81}*(.86+.22*lamp)+(l-85)*.74+grit*.43+joint(d)*.59+6*n+11*n2;
 }
 if(i<2048){
  if(y<1024){
   float d=min(seam(x,512),seam(y,512));
   float di=hypot(seam(x,10),seam(y,10));
   float lamp=abs(y-512);
   C c=C{146,153,149}+8*n2+5*n;
   if(d>20)c=c + (-87*g(di/2.5));
   if(lamp<152&&x>84&&x<938)c=C{58,69,75}+joint(seam(y,14))+13*g((seam(y,14)-5)/1.6);
   return c+joint(d)*1.4-36*g((d-9)/3)-21*g((d-3)/2);
  }
  if(y<1536){
   y-=1024;
   float s=seam(y-64,128),e=seam(x,512);
   float bar=max(s-25,35-e);
   return C{197,147,46}+n*14+n2*14+joint(min(e,min(y,512-y)))+
       26*fade(4,-6,bar)-48*g((bar-5)/5)+30*g((bar+4)/3)*sin(y*.049);
  }
  float d=y-1536;
  C c=C{113,122,123}+grit*.84+11*n2+joint(seam(x,512))*.57;
  if(d<60)c=C{192,181,149}+10*n+joint(seam(d,15))*.55;
  if(d>=60&&d<130)c=C{46,49,49}+12*n+joint(seam(d,12))*.41;
  return c*(.71+.29*fade(514,219,d));
 }
 float grain=10*n+17*(noise(x*.014,y)-.5)+6*n2;
 if(y<1024){
  float d=min(min(seam(x-115,907),abs(x-1830)),min(abs(y-887),abs(y-85)));
  float l=114+32*cos(y*.006-.81)+14*sin(x*.005)+51*g((y-136)/96)-57*fade(644,1024,y);
  C c=C{l*.87f,l*.973f,l*1.04f}+grain;
  if(y<83||y>887)c=C{32,42,51}+grain*.43;
  if(y>215&&y<237)c=C{10,108,90}+grain*.23;
  if(x>1367&&x<1662&&y>662&&y<790)c=c+joint(seam(y,16));
  if(d<12)c=c+joint(d)*1.36;
  return c+stud(seam(x-152,833),min(abs(y-124),abs(y-849)));
 }
 y-=1024;
 if(x<384){
  float a=abs(x-192);
  float d=min(192-a,min(1024-y,y));
  C c=C{106,124,129}+32*cos(x*.014)+grain+33*g((a-172)/5)-60*g((a-187)/6);
  if(y<303||y>908)c=C{24,32,41}+grain*.51+14*g((a-160)/5);
  if(y>289&&y<310)c=C{12,116,94};
  if(y<287&&a<151){
   float dy=y-144;
   float pix=hypot(seam(x,6),seam(y,6));
   float arrow=min(max(a-14,abs(dy)-80),max(abs(dy-a+80)-20,a-78));
   c=C{9,21,25}+C{66,243,174}*(fade(4,0,arrow)*fade(3.1,2.1,pix)+.32*g((arrow+6)/22));
  }
  return c+joint(d)*.62+stud(a-131,y-370)+stud(a-131,y-854);
 }
 if(x<896){
  float u=x-640,v=y-515;
  C c=C{19,28,36}+grain*.25+16*g((u+v*.31)/66);
  float r=hypot(u,v);
  c=mix(c,C{12,133,176}+31*g((u+v*.44)/74),fade(194,188,r));
  c=c+118*g((r-181)/5)+64*g((r-210)/4);
  if(abs(v)<63&&(abs(u+59)<11||(abs(hypot(u-34,v)-54)<10&&u<73)))c=C{219,247,247};
  return c;
 }
 return C{31,44,55}+grain*.55+joint(seam(x,281))+22*g((seam(x,281)-21)/7)+42*g((y-82)/39);
}
int main(){
 auto channel=[](float v){return Byte(clamp(v,0.f,255.f));};
 vector<RGB> out(W*W);
 #pragma omp parallel for
 for(int j=0;j<W;j++)for(int i=0;i<W;i++){
  auto c=paint(i,j);out[j*W+i]={channel(c.r),channel(c.g),channel(c.b)};
 }
 fwrite(out.data(),3,out.size(),stdout);
}
