// Close-up sheet shared by the cast. Retire the old split player
// palm strips, and allocate separate hand and facial charts to both rigs.
#include "airbrush.h"
#include <vector>
#include "satsuki-pigment.h"
struct RGB{unsigned char c[3];};
std::vector<RGB> read(const char* path,int n){
 FILE *f=fopen(path,"rb");
 std::vector<RGB>a(n);
 if(!f||fread(a.data(),3,n,f)!=size_t(n))abort();
 fclose(f);return a;
}
C complexion(float x,float y,bool oda){
 // Physical bind coordinates in mm, aligned to the open MPFB hand.
 float grain=rand2(int(8*x),int(9*y))-.5f;
 float n=noise(x*.39,y*.51)-.5f,w=noise(x*.097,y*.16)-.5f;
 float pores=n*8+w*13+16*grain+6*(noise(x*2,y*2)-.5f);
 C base=oda?C{170,126,107}:C{182,146,142};
 C c=base+pores+C{6,-5,-3}*g((y-93)/29);
 float tone=oda?1.f:.72f;
 for(int i=0;i<4;i++){
  float u=x-(i-1.5f)*18.5f+2*sin(i*3+y*.05f),p=y-(i==3?140:i==1?177:164);
  float line=u-.065f*y+.8f*w;
  c=c+(-13*g(line/2.2f)+8*g((line+3)/3.2f))*g((y-62)/31);
  c=c+C{13,-8,-6}*g(u/8.5f)*g((p+12)/18);
  for(float j:{-21.f,-45.f,-76.f}){
   float z=p-j+u*u*.028f+.46f*n+.3f*w;
   c=c+tone*g(u/9)*(-12*g(z/2)-21*g(z/.37f)+12*g((z+1)/.65f)-12*g((z-1.56f)/.38f));
  }
 }
 for(float j:{-3.f,2.3f,7.f}){
  float d=y-j-.005f*sq(x)+n*.54f;
  c=c+(-23*g(d/.49f)+8*g((d+.85f)/.75f))*g(x/26);
 }
 for(int i=0;i<6;i++){
  float t=y*.07f+i*5.53f;
  float d=x-(-28.f+i*10.f+5*sin(t)+.82f*w+.23f*n);
  float f=g((y-57)/36)*(1-.44f*cos(t))*tone;
  c=c+C{-10,-1,3}*(f*g(d/1.23f))+6*f*g((d-1.4f)/.69f);
 }
 if(!oda){
  for(int i=0;i<3;i++){
   float d=x+11.f-i*10.f+sin(y*.17f+i)*4+sin(y*.08f)*6+.81f*n+.42f*w;
   c=c+C{-57,-51,-38}*g(d/.37f)*g((y-55-i*13)/33);
  }
  c=c+C{-54,-61,-42}*fade(105,185,y);
 }
 return c;
}
int main(int argc,char **argv){
 const auto src=read(argv[1],W*H),s=read(argv[2],1254*1254),o=read(argv[3],1254*1254);
 std::vector<RGB> out=src;
 // The supplied, joined seal fits at 1:1 in the old palm column.
 // Offset both halves together so the contact line stays at x=426.
 const auto fire=read(argv[4],1254*1254);
 for(int j=0;j<1254;j++)for(int i=0;i<852;i++)
   out[j*W+i]=fire[j*1254+i+201];
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=854;i<3242;i++){
  bool oda=j>=1366; C c;
  if(i<2048){
   float x=clamp((i-880)/.9f,0.f,1252.99f),y=clamp((j-(oda?1417:51))/.9f,0.f,1252.99f);
   int u=x,v=y;
   const auto &ref=oda?o:s;
   auto get=[&](int a,int b){auto p=ref[b*1254+a];return C{float(p.c[0]),float(p.c[1]),float(p.c[2])};};
   c=mix(mix(get(u,v),get(u+1,v),x-u),mix(get(u,v+1),get(u+1,v+1),x-u),y-v);
   if(oda)c=c*1.095f+3.f;
   else c={pigmentSatsuki(c.r,x,y,0),pigmentSatsuki(c.g,x,y,1),pigmentSatsuki(c.b,x,y,2)};
  }else c=complexion((i-2720)/7.36f,((j%1366)-231)/5.93f,oda);
  int k=0;
  for(float a:{c.r,c.g,c.b})out[j*W+i].c[k++]=clamp(a,0.f,255.f);
 }
 fwrite(out.data(),3,out.size(),stdout);
}
