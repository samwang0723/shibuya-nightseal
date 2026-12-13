// Native-resolution material pass for the Shibuya atlas set.
// Input is a group of uncompressed P6 colour, character and material studies.
// The three head portraits map onto the same animated jaw and eye landmarks.
#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;
using Byte=unsigned char;
static float sat(float a){return clamp(a,0.f,1.f);}
static float smooth(float f){f=sat(f);return f*f*(3-2*f);}
static float sq(float x){return x*x;}
static float noise(unsigned x,unsigned y){
 unsigned n=x*0x95689753u+y*0xab358875u;
 n=(n^(n>>15))*0x91e10da5u;n=(n^(n>>15))*0x66db80d7u;
 return ((n^(n>>16))&65535)/65535.f-.5f;
}
struct Color{
 float r,g,b;
 Color operator*(float s)const{return {r*s,g*s,b*s};}
 Color operator+(Color a)const{return {r+a.r,g+a.g,b+a.b};}
 float luma()const{return r*.3f+g*.59f+b*.11f;}
};
Color mix(Color a,Color b,float f){return a*(1-f)+b*f;}
struct Art{
 vector<Byte> rgb; int w,h;
 Art(string path){
  ifstream in(path+".ppm",ios::binary);
  string fmt;int maxv;
  if(!(in>>fmt>>w>>h>>maxv)||fmt!="P6"||maxv!=255)throw runtime_error(path);
  in.get();rgb.resize(w*h*3);
  if(!in.read((char*)rgb.data(),rgb.size()))throw runtime_error("incomplete "+path);
 }
 Color get(int x,int y)const{
  auto p=&rgb[(clamp(y,0,h-1)*w+clamp(x,0,w-1))*3];
  return {float(p[0]),float(p[1]),float(p[2])};
 }
 Color sample(float x,float y)const{
  // Bicubic lookup for the low frequencies only.
  int X=floorf(x),Y=floorf(y);
  auto cubic=[](Color a,Color b,Color c,Color d,float t){
   return b+((c+a*(-1))+(a*2+b*(-5)+c*4+d*(-1)+(b*3+c*(-3)+d+a*(-1))*t)*t)*(.5f*t);
  };
  Color row[4];
  for(int k=-1;k<3;k++)
   row[k+1]=cubic(get(X-1,Y+k),get(X,Y+k),get(X+1,Y+k),get(X+2,Y+k),x-X);
  return cubic(row[0],row[1],row[2],row[3],y-Y);
 }
};
enum Surface{Glass,Paint,Stone,Steel,Skin,Crackle,Silk,Weave};
struct Relief{
 static constexpr int dim=600;
 vector<float> height;
 void fill(const Art& scan,int quadrant){
  height.resize(dim*dim);
  for(int y=0;y<dim;y++)for(int x=0;x<dim;x++){
   int a=13+x+627*(quadrant%2),b=13+y+627*(quadrant/2);
   float l=scan.get(a,b).luma(),broad=0;
   for(int i=-6;i<=6;i+=2)for(int j=-6;j<=6;j+=2)broad+=scan.get(a+i,b+j).luma();
   height[y*dim+x]=l-broad/49;
  }
 }
 float sample(int x,int y)const{
  // Reflect at tile boundaries. Offset the cells with a low-frequency warp.
  auto mirror=[](int k){int n=(k+12000)%1200;return n<600?n:1199-n;};
  return height[mirror(y)*dim+mirror(x)];
 }
};
enum Atlas{mudra,creatures,claw,evacuees,store,distanceMap,aisle,arcade,surfaces,train,depot,car,spells,sky,vinyl};
const vector<string> names={"mudra","creatures","claw","evacuees","store","distance","aisle","arcade","surfaces","train","depot","car","spells","sky","vinyl"};
static Color portrait(const Art& faces,Color c,float x,float y){
 int i=x<500?0:x<1000?1:2;
 constexpr float u[]={278,778,1278},v[]={90,101,85},eyesX[]={398,1105,1817};
 float dx=x-u[i],dy=y-v[i];
 float mask=1-smooth((sq(dx/(i==1?46:48))+sq((dy-5)/76)-.62f)*2.2f);
 if(mask<=0||c.g-max(c.r,c.b)>40)return c;
 auto f=faces.sample(eyesX[i]+dx*(i==2?5.02f:4.77f),278+dy*(dy<0?4.15f:5.05f));
 return mix(c,{f.r*.89f,f.g*.89f,f.b*.96f},mask);
}
struct Layer{int id;float strength;};
static Layer material(int id,float u,float v,Color base){
 switch(id){
  case claw:return {Crackle,.52f};
  case mudra:
   if(u<.47f?v>.565f:v>.716f)return {Silk,.39f};
   if(u>.49f&&(v<.49f||u<.646f))return {Steel,.60f};
   return {Skin,.55f};
  case creatures:
   if(v<.169f||(u>.676f&&v<.5f&&(u<.755f||u>.899f)))return {Crackle,.35f};
   return {Weave,.52f};
  case evacuees:
   if(base.r>base.g*1.16f&&base.b>.34f*base.r)return {Skin,.27f};
   return {Weave,.33f};
  case store:
   if(u<.19f&&v>.57f)return {Paint,.55f};
   if((v<.44f&&fmodf(u,.2f)>.037f&&fmodf(u,.2f)<.166f)||
        (u>.408f&&u<.60f&&v>.64f))return {Glass,.19f};
   return {Paint,.33f};
  case aisle:return v>.5f?Layer{Glass,.19f}:Layer{Steel,.36f};
  case arcade:return {Paint,.30f};
  case surfaces:
   return u>.5f&&v<.5f?Layer{Paint,.25f}:Layer{Stone,.42f};
  case train:return {Steel,.56f};
  case car:
   if(v>.125f&&v<.31f)return {Steel,.22f};
   if(v>.32f&&v<.45f)return {Weave,.55f};
   return {Steel,.68f};
  case depot:return u>.5f&&v<.5f?Layer{Paint,.61f}:Layer{Steel,.48f};
  case distanceMap:return v>.72f?Layer{Stone,.28f}:Layer{Paint,.2f};
  default:return {Silk,.36f};
 }
}
// Periodic, wind-sheared cloud detail with a common zenith for the dome.
float cloudNoise(float x,float y,int period){
 int ix=floorf(x),iy=floorf(y);
 float a=smooth(x-ix),b=smooth(y-iy);
 auto row=[&](int j){return (1-a)*noise(ix%period,j)+a*noise((ix+1)%period,j);};
 return row(iy)*(1-b)+row(iy+1)*b;
}
Color storm(const Art &base,Color c,float u,float v,float px,float py){
 float seam=1-smooth(min(u,1-u)*22);
 if(seam>0)c=mix(c,base.sample(base.w-1-px,py),.5f*seam);
 float f=0;
 for(int i=0;i<5;i++){
  int n=256<<i;
  float x=u+.012f*v;
  f+=cloudNoise(x*n,v*n*(.43f-.32f*v*v),n)*(14.f/(i+1));
 }
 c=c+Color{.62f,.87f,1.f}*(f*sat(c.luma()/80.f));
 return mix({5,12,24},c,smooth(v*8));
}
int main(int argc,char**argv){
 if(argc!=2)return 1;
 auto pos=find(names.begin(),names.end(),argv[1]);
 if(pos==names.end())return 1;
 int id=pos-names.begin();
 Art base(*pos),city("masonry"),body("organic"),faces("faces");
 Relief layers[8];
 for(int i=0;i<8;i++)layers[i].fill(i<4?city:body,i%4);
 constexpr int W=4096;
 int H=roundf(float(W)*base.h/base.w);
 if(id==spells)H=1365;
 if(id==distanceMap)H=2304;
 vector<Byte> image(W*H*3);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=(x+.5f)/W,v=(y+.5f)/H,px=u*base.w-.5f,py=v*base.h-.5f;
  Color c=base.sample(px,py);
  if(id==creatures&&py<190)c=portrait(faces,c,px,py);
  if(id==sky)c=storm(base,c,u,v,px,py);
  else if(id==vinyl){
   // Embedded chips and fine raised stipple at the final texel pitch.
   int i=x/4,j=y/4;
   float dx=x%4-1.5f-noise(i,j)*1.2f,dy=y%4-1.5f-noise(j,i)*1.2f;
   float chip=noise(i+7,j)>.39f?sat(1.6f-dx*dx-dy*dy):0;
   float relief=chip*(noise(j+11,i)*62-dy*15)+noise(x,y)*17-noise(x+1,y+1)*7;
   c=c+Color{relief,relief,relief};
  }
  else if(id>evacuees||c.g-max(c.r,c.b)<44){
   auto m=material(id,u,v,c);
   const auto &map=layers[m.id];
   int a=x+(int)(8*sinf(.012f*y)+6*cosf(.022f*x)),b=y+(int)(3*sinf(.025f*x+.003f*y));
   if(m.id==Steel||m.id==Glass){a=x;b=y;}
   float height=map.sample(a,b),dx=map.sample(a+1,b)-map.sample(a-1,b);
   float dy=map.sample(a,b+1)-map.sample(a,b-1);
   float light=height*.89f-(dx+dy)*.17f;
   if(m.id==Weave||m.id==Silk){
    float threads=sinf((x+y*.41f)*2.35f)*cosf((y-x*.28f)*2.78f);
    light+=threads*14;
   }
   // Narrow specular lobe from the key light, occlusion from recessed detail.
   float spec=sq(sat((-dx-dy-38)*.013f));
   float shade=sat(c.luma()*.013f)*.88f+.12f;
   if(id==spells)shade=sat(c.luma()*.007f);
   float f=m.strength*shade*(light+noise(x,y)*6);
   c=c+Color{f,f,f}+Color{24,32,39}*(spec*m.strength*shade);
  }
  auto dst=image.data()+3*(y*W+x);
  auto out=[](float f){return Byte(clamp(f+.5f,0.f,255.f));};
  dst[0]=out(c.r);dst[1]=out(c.g);dst[2]=out(c.b);
 }
 cout<<"P6\n"<<W<<" "<<H<<"\n255\n";
 cout.write((const char*)image.data(),image.size());
}
