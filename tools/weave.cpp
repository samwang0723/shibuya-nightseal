// Procedural costume material. Compile with c++ -O3 tools/weave.cpp -o /tmp/weave
// /tmp/weave | magick ppm:- -quality 94 docs/art/chapter02/crimson.webp
// 4096 x 2732, no image inputs. A rain-soaked twill and UV islands
// for clumped hair and pallid fingers. Colour values in display space.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
using namespace std;
constexpr int W=4096,H=2732;
static float rnd(int i,int j){
 uint32_t x=(uint32_t)i*0x87a592d1u+(uint32_t)j*0x719cfb65u;
 x^=x>>15;x*=0x1073af31u;x^=x>>16;x*=0x53a63eebu;x^=x>>15;
 return float(x>>8)/16777216.f;
}
static float mix(float a,float b,float f){return a+(b-a)*f*f*(3-2*f);}
static float noise(float x,float y){
 int u=floor(x),v=floor(y);
 return mix(mix(rnd(u,v),rnd(u+1,v),x-u),mix(rnd(u,v+1),rnd(u+1,v+1),x-u),y-v);
}
static float sq(float t){return t*t;}
static float bell(float t){return exp(-sq(t));}
static unsigned char bytef(float t){return int(max(0.f,min(255.f,t+.5f)));}
// Independent palm map for the street characters. MPFB rest space is
// in metres. Every wrinkle is bound to the undeformed hand's UVs.
void clawMap(){
 constexpr int L=4096;
 printf("P6\n%d %d\n255\n",L,L);
 for(int y=0;y<L;y++){
  unsigned char row[L*3];
  for(int x=0;x<L;x++){
   const float u=float(x)/L,v=float(y)/L;
   const float X=(u-.52f)/.0047f,Y=(.808f-v)/.00407f;
   float low=noise(x*.0031,y*.0035),mid=noise(x*.009,y*.014);
   float warp=noise(x*.033,y*.024),high=noise(x*.082,y*.074);
   float pores=(rnd(x,y)-.5f)*25+(high-.5f)*27;
   float q=Y+2.1*mid+warp*.87+high*.24;
   float vein=bell((low+.25*mid+.08*warp-.65)*45);
   float dark=bell((low+.08*mid+.16*high-.52)*14);
   float crease=bell((q-61-X*.33)*2.2)+bell((q-52+X*.36+X*X*.008)*2);
   if(Y>88){
    float fold=q+.01*X*X+4*sin(X*.17);
    for(auto pos:{99.f,127.f,153.f}){
     float l=fold-pos;
     crease+=bell(l*1.4)+.68*bell(2*(l+1.68))+.55*bell(2*(l-1.33));
    }
   }
   float tip=clamp((q+.013f*X*X-143.f)/32.f,0.f,1.f);
   float z=pores+(mid-.45f)*38+(warp-.49f)*49-29*dark-43*crease;
   float mottled=clamp((.7f-low-.12f*mid)*2.f,0.f,1.f);
   if(x>=3072){
    // Unwrapped sleeves in the unused strip to the right of the palm.
    // Independent linen and denim weaves keep folds going around the elbow.
    bool blue=y>=2048;
    float t=(y%2048)/2048.f,s=(x-3072)/1024.f;
    float lint=7*cos((x+y*.57)*2.8)+5*cos((y-.54*x)*2.2);
    float weft=lint+pores*.62;
    float warp2=s*6.283185f+.22*sin(t*21.f);
    float folds=sin(warp2*5)+.44*sin(warp2*11+1.3*sin(t*17));
    float crease2=sin(87*t+4.2*sin(2*warp2+3*t)+1.2*mid);
    float dirt=clamp(.97f-1.6f*low+.47f*mid-.4f*warp,0.f,1.f);
    float band=bell((s-.49)*84)-bell((s-.483)*112);
    float sewn=bell((s-.5)*162)*bell(((y%19)-10)*.17);
    float stress=bell((t-.59)*9)*31*crease2+16*folds;
    float l=stress+weft+22*band+34*sewn+23*(mid-.5)+19*(high-.5);
    float stain=clamp(.76f+.27f*mid-.53f*dirt-.36f*dark,0.f,1.f);
    float blood=clamp((low+.68f*mid+.2f*high-1.18f)*3.5f,0.f,1.f);
    float c=blue?.59f:1.f;
    row[3*x]=bytef((blue?53:179)*stain+c*l+13*blood);
    row[3*x+1]=bytef((blue?65:170)*stain+c*l-(blue?24:54)*blood);
    row[3*x+2]=bytef((blue?78:157)*stain+c*l-(blue?31:61)*blood);
    continue;
   }
   row[3*x]=bytef(159+z-34*vein-47*mottled-89*tip);
   row[3*x+1]=bytef(143+z-22*vein-61*mottled-93*tip);
   row[3*x+2]=bytef(124+z-11*vein-31*mottled-66*tip);
  }
  fwrite(row,1,sizeof row,stdout);
 }
}
int main(int argc,char**argv){
 if(argc==2){clawMap();return 0;}
 printf("P6\n%d %d\n255\n",W,H);
 for(int y=0;y<H;y++){
  unsigned char scan[W*3];
  for(int x=0;x<W;x++){
   float a=noise(x*.004,y*.003),b=noise(x*.017,y*.014),c=noise(x*.061,y*.057);
   float grain=rnd(x,y)-.5f,r,g,blue;
   if(x<3072 && y>=2380){
    // Sallow, marbled skin. The fingertips darken towards the end of V.
    float v=(y-2380)/352.f;
    float tip=clamp((v-.58f)*3.6f,0.f,1.f);
    float vein=bell(23*(a+.16*b+.08*c-.56));
    float pores=10*grain+21*(b-.5)+15*(c-.5)+3*sin(y*.93+x*.53+11*c);
    float bruise=max(0.f,.74f-1.2f*a+.14f*b)*.85;
    r=188+pores-30*vein-84*bruise-42*tip;
    g=158+pores-19*vein-82*bruise-88*tip;
    blue=160+pores-8*vein-58*bruise-78*tip;
   }else if(x<3072){
    float thread=.065*sin(x*2.5+a*7)+.037*sin(2.7*y+3*c)+.036*sin((x-y)*1.27+b*2);
    float warp=x+45*a+12*b+1.2*c;
    float fold=.049*sin(.026*warp)+.116*noise(.015*warp,.0041*y);
    float wet=max(0.f,.76f-a*.63f-b*.28f-c*.1f);
    float br=.76+fold+grain*.118+c*.13+thread-.32*wet;
    float h=23*bell((.65-a-.32*b)*15)*c+11*noise(.39*x,y*.07)+.18*grain;
    // Scattered small beads of water and top stitching on the placket.
    int u=x/32,v=y/32;
    float dx=x%32-7-17*rnd(u,v),dy=y%32-8-14*rnd(u+1,v+1);
    float radius=.62+3.5*pow(rnd(u-3,v+42),6);
    if(rnd(u,1-v)<.28){
      br-=.23*bell((sqrt(dx*dx+dy*dy*.8)-radius)*1.65);
      h+=107*bell((dx+radius*.35)*1.32)*bell((dy+radius*.55)*1.23);
    }
    float seam=abs(x-1536.);
    br-=.32*bell(seam*.175);
    h+=27*bell((seam-6)*.5)+42*bell((seam-19)*.88)*bell((y%13-5)*.2);
    r=142*br+h;g=24*br+h*.68;blue=33*br+h*.75;
   }else{
    float k=x+17*sin(y*.006+x*.0018)+33*noise(x*.004,y*.0015)+4*noise(x*.017,y*.0034);
    float fibre=noise(k*.84,y*.006),locks=noise(k*.074,y*.0008);
    float h=(.23+.77*locks)*(.23+.95*fibre)*(.85+.2*c);
    float shine=(21+78*bell((y-568-202*locks)*.0055)+35*bell((y-1611+179*locks)*.006))*h;
    r=5+.65*shine;g=5+.81*shine;blue=9+1.06*shine;
   }
   scan[x*3]=bytef(r);scan[x*3+1]=bytef(g);scan[x*3+2]=bytef(blue);
  }
  fwrite(scan,1,sizeof scan,stdout);
 }
}
