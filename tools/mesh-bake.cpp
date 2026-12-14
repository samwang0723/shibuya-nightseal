// Surface shader for the two UV-unwrapped Meshy meshes. Inputs are RGB8,
// face-varying attributes are computed on the 3D mesh in mesh-fit.py.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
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
int main(int argc,char **argv){
 assert(argc==5);
 bool car=argv[1][0]=='s';
 const int w=car?4096:1254,h=car?2732:1254;
 auto diffuse=readRGB(size4k,size4k,argv[2]);
 auto normals=readRGB(size4k,size4k,argv[3]);
 auto ref=readRGB(w,h,argv[4]);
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
   if(car){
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
    float pbr=clamp(1+(albedo.c[0]-212)*.00065f,.95f,1.03f);
    for(int k=0;k<3;k++){
     float old=albedo.c[k]*(1-skinMask*(.19f+.046f*k));
     float pigment=.25f*(sample(x-.53f,y-.53f,k)+sample(x+.53f,y+.53f,k)
                         +sample(x-.53f,y+.53f,k)+sample(x+.53f,y-.53f,k));
     float target=pigment*pbr*1.07f+bump;
     output[t].c[k]=clamp(old+f*(target-old),0.f,255.f);
    }
   }
  }
 }
 fwrite(output.data(),3,output.size(),stdout);
}
