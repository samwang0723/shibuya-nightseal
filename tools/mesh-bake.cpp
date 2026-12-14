// Surface shader for the UV-unwrapped Meshy meshes. Inputs are RGB8,
// face-varying attributes are computed on the 3D mesh in mesh-fit.py.
#include <algorithm>
#include <cmath>
#include "satsuki-pigment.h"
#include <cstdio>
#include <vector>
#include <string>
#include <cassert>
using namespace std;
struct Color {unsigned char c[3];};
struct Vertex {float u,v,x,y,alpha,skin;};
constexpr int size4k=4096;
static float clamp01(float a){return clamp(a,0.f,1.f);}
static float smooth(float a,float b,float x){
 float k=clamp01((x-a)/(b-a));
 return k*k*(3-2*k);
}
static vector<Color> readRGB(int w,int h,const char *name){
 vector<Color> rgb(w*h);
 FILE *f=fopen(name,"rb");
 assert(f && fread(rgb.data(),3,w*h,f)==size_t(w*h));fclose(f);
 return rgb;
}
#include "infected-material.cpp"
int main(int argc,char **argv){
 bool passenger=argc==4 && string(argv[1])=="passenger";
 int infected=string(argv[1])=="suited"?0:string(argv[1])=="female"?1:string(argv[1])=="overalls"?2:-1;
 assert(passenger || infected>=0 || argc==5);
 bool car=string(argv[1])=="sedan", red=string(argv[1])=="satsuki";
 const int w=car?4096:1254,h=car?2732:1254;
 auto diffuse=readRGB(size4k,size4k,argv[2]);
 auto normals=readRGB(size4k,size4k,argv[3]);
 auto ref=(passenger||infected>=0)?vector<Color>():readRGB(w,h,argv[4]);
 auto output=diffuse;
 auto sample=[&](float x,float y,int k){
  x=clamp(x,0.f,w-1.01f);y=clamp(y,0.f,h-1.01f);
  int u=x,v=y;
  float a=x-u,b=y-v;
  auto line=[&](int j){return (1-a)*ref[j*w+u].c[k]+a*ref[j*w+u+1].c[k];};
  return (1-b)*line(v)+b*line(v+1);
 };
 // Conservative UV coverage + gutter, so the lighting of the chart edges
 // remains consistent under trilinear filtering and across the UV splits.
 vector<float> depth(size4k*size4k,-4);
 Vertex q[3];
 while(fread(q,sizeof(Vertex),3,stdin)==3){
  auto [A,B,C]=q;
  float a=B.u-A.u,b=B.v-A.v,c=C.u-A.u,d=C.v-A.v,det=a*d-b*c;
  if(abs(det)<1e-6)continue;
  int x0=max(0,(int)floor(min({A.u,B.u,C.u}))-3),x1=min(size4k-1,(int)ceil(max({A.u,B.u,C.u}))+3);
  int y0=max(0,(int)floor(min({A.v,B.v,C.v}))-3),y1=min(size4k-1,(int)ceil(max({A.v,B.v,C.v}))+3);
  float e0=abs(det)/hypotf(c-a,d-b),e1=abs(det)/hypotf(c,d),e2=abs(det)/hypotf(a,b);
  for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
   int t=j*size4k+i;
   float r=((i-A.u)*d-(j-A.v)*c)/det,s=((j-A.v)*a-(i-A.u)*b)/det,p=1-r-s;
   float edge=min({e0*p,e1*r,e2*s});
   if(edge< -3 || edge<depth[t])continue;
   depth[t]=edge;
   r=max(r,0.f);s=max(s,0.f);p=max(p,0.f);
   float sum=p+r+s;
   auto interp=[&](float l,float m,float n){return (p*l+r*m+s*n)/sum;};
   float x=interp(A.x,B.x,C.x),y=interp(A.y,B.y,C.y);
   float f=interp(A.alpha,B.alpha,C.alpha),skin=interp(A.skin,B.skin,C.skin);
   auto albedo=diffuse[t];
   float bump=(normals[t].c[1]-128)*.19f-(normals[t].c[0]-128)*.12f;
   if(infected>=0){
    if(f>.5)for(int k=0;k<3;k++)
     output[t].c[k]=infection(infected,x,y,albedo.c[k],bump,k);
   }else if(passenger){
    // Native 4096 UV atlas. The hand chart uses millimetres measured
    // across the metacarpals, along the fingers and above the palm.
    if(f>100){
     float across=x,along=y,height=f-300;
     auto bell=[](float a,float b){return expf(-a*a/(b*b));};
     float warmth=smooth(9,34,albedo.c[0]-albedo.c[2])*smooth(84,156,albedo.c[0]);
     if(warmth<.01)continue;
     float dorsal=smooth(-14,10,height),fade=smooth(-165,-72,along);
     float fold=0,ridge=0,bed=0,tip=0,root=0,joint=0;
     const float axis[]={-48,-23,2,28,63},length[]={167,181,189,181,128};
     for(int k=0;k<5;k++){
      float l=length[k]-(skin<0&&k==0?3:0),u=along/l;
      float line=axis[k]*(.61f+.39f*smooth(42,l,along))+(k==3?6*smooth(150,l,along):0)-(skin<0?1:0);
      float h=across-line;
      ridge+=(bell(h,3.1)*5-bell(h+4,2.5)*5)*bell(along-57,41)*dorsal;
      float width=k==0?5.0f:k==4?7.f:5.7f;
      float w=h/width,v=(l-along-9.8f)/6.2f;
      float nail=smooth(1.28,.75,powf(fabsf(w),2.6)+powf(fabsf(v),2.5));
      float back=smooth(-23,-11,height)*(k==4?.22:1);
      bed+=nail*back;tip+=nail*smooth(-.4,-.86,v)*back;
      root+=bell(v-.78+.17*w*w,.17)*bell(w,.99)*back;
      for(float j:{.54f,.746f,.868f}){
       float r=along-j*l+.024*h*h+1.05*sin(h*.35+k);
       float span=bell(h,7.9f);
       fold+=span*(bell(r,.81)+.54*bell(r+2.12,.65)+.44*bell(r-1.94,.58));
       joint+=span*bell(r,6.4);
      }
     }
     float pores=1.45f*sinf(6.92f*along+7.19f*across)*cosf(3.24f*height-4.9f*along);
     for(int c=0;c<3;c++){
      float old=albedo.c[c],tone=old*(c==0?.936f:c==1?.885f:.848f);
      tone+=ridge-21*fold+(c==0?1:-8)*joint+pores+.86*bump;
      tone+=bed*(c==0?14:8)+20*tip-23*root;
      output[t].c[c]=clamp(old+warmth*fade*(tone-old),0.f,255.f);
     }
     continue;
    }
    // Signed face coordinates in 0.4 mm increments. Shade across the UV
    // seams, while excluding wet bangs, the ear and underside of the jaw.
    float side=x>398?1:-1,ox=x;
    float a=abs(x-398),d=y;
    auto bell=[](float d,float r){return expf(-d*d/(r*r));};
    float active=f*smooth(182,127,a)*smooth(276,372,d)*smooth(740,674,d+.0018f*a*a);
    if(active<=0)continue;
    x=side>0?(ox-441)/94:(351-ox)/99;
    y=d-(side>0?445:448);
    float k=clamp01(x),arc=4*k*(1-k);
    float v=y-4+7*k-9*arc+.7f*sinf(k*5+side);
    float blend=smooth(-.29,.03,x)*smooth(1.27,.98,x)*smooth(-45,-19,y)*smooth(46,19,y);
    float strand=sin(133*k+v*.57f+side*2.1f)+.74f*sin(251*k+v*.33f);
    float crease=bell(v+8+4*arc,1.9)*arc;
    float shade=8*arc-24*bell(v+23,15)-12*crease-13*bell(v-4,6)-9*k
               +4*bell(v-11,5)-6*bell(v-20,6);
    float lash=bell(v,1.06f+.8f*arc)*(.64f+.14f*k)+.14f*bell(v-1.4,3.6)
       +smooth(.25,1.4,v)*smooth(6+3*k,1.6,v)*(.156f+.112f*strand)*(.53f+k);
    lash=clamp01(lash)*smooth(-.015,.12,x)*smooth(1.01,.84,x);
    float warm=smooth(1,22,albedo.c[0]-albedo.c[2]);
    float cheek=bell(a-100,51)*bell(d-526,44);
    float socket=bell(a-92,67)*bell(y-14,33);
    float nose=bell(a-35,15)*bell(d-517,58);
    float lip=bell(a,57)*bell(d-617,17);
    float glint=bell(a-5,12)*bell(d-518,36)+bell(d-485,9)*bell(a-94,35);
    float brow=bell(a-88,71)*bell(y+53+.19*(a-93),13);
    for(int c=0;c<3;c++){
     float old=albedo.c[c],lid=(c==0?177:c==1?132:110)+shade+bump*.64f+strand*.81f;
     float color=lid*(1-lash)+(25-4*c)*lash;
     float skinTone=old*(c==0?.934f:c==1?.923f:.918f)+bump*.34f;
     skinTone+=-10*socket-8*nose+8*glint-13*brow+(c? -7:3)*cheek-(c?13:3)*lip;
     float paint=old+warm*(skinTone-old)+warm*(c==1?2:-1);
     paint+=blend*(color-paint);
     output[t].c[c]=clamp(old+active*(paint-old),0.f,255.f);
    }
   }else if(car){
    // Restore the damaged lettering of the right rear door from the
    // game's Japanese 4K signage material. Keep the panel seam intact.
    float ink=smooth(.36,.34,x)*smooth(.075,.086,x)*smooth(-.139,-.122,y)*smooth(-.039,-.052,y);
    float u=2112+((.321f-x)/.221f)*493,v=1698+(-.060f-y)*2430;
    float mask=smooth(85,190,sample(u,clamp(v,1681.f,1841.f),0));
    for(int k=0;k<3;k++){
     float old=albedo.c[k],target=11+mask*218;
     output[t].c[k]=clamp(old+ink*f*(target-old),0.f,255.f);
    }
   }else{
    // Matched colour distribution for cheeks, jaw, neck, ears and hands.
    // Re-light the face using landmark-space pigmentation, retaining
    // micro relief from the original native tangent-space material.
    float warm=smooth(3,21,albedo.c[0]-albedo.c[2]);
    float skinMask=skin*warm;
    if(y<416)f*=smooth(5,27,albedo.c[0]-albedo.c[2]);
    for(int k=0;k<3;k++){
     float old=albedo.c[k]*(1-skinMask*(.19f+.046f*k));
     if(red){
      // Recover the red twill in the low-key train scene. The normal
      // map shares the unmodified UVs, including lapels and seams.
      float hair=1-smooth(20,55,float(albedo.c[0]));
      float coat=smooth(19,59,float(albedo.c[0]-albedo.c[1]));
      float face=skin*smooth(82,175,float(albedo.c[1]));
      old=(albedo.c[k]+(5.f+4.f*k)*hair)*(1+coat*.39f);
      old*=1-face*(.24f+.027f*k);
      old+=bump*(.78f+.66f*coat);
     }
     float pigment=.25f*(sample(x-.53f,y-.53f,k)+sample(x+.53f,y+.53f,k)
                         +sample(x-.53f,y+.53f,k)+sample(x+.53f,y-.53f,k));
     float target=(red?pigmentSatsuki(pigment,x,y,k):pigment*1.095f+3)+bump*.48f;
     output[t].c[k]=clamp(old+f*(target-old),0.f,255.f);
    }
   }
  }
 }
 fwrite(output.data(),3,output.size(),stdout);
}
