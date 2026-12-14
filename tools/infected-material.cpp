// Mesh-space eye and mouth shading. All anchors follow the skinned UV
// islands, including when the head rolls toward the camera during a bite.
#include <algorithm>
#include <cmath>
using namespace std;
static float mouthShade(float u,float v,float r){
 return pow(abs(u),r)+pow(abs(v),r);
}
static float infection(int actor,float x,float y,float base,float bump,int channel){
 // Angular coordinates measured in the orthographic head projection.
 constexpr float landmarks[3][8]={
   {211,406,400,405,315,626,71,39},
   {324,376,502,376,414,581,52,51},
   {309,342,503,343,400,557,63,53}
 };
 const auto &L=landmarks[actor];
 int i=x<(L[0]+L[2])*.5f?0:2;
 float dx=x-L[i],dy=y-L[i+1],rr=dx*dx+dy*dy;
 float inside=expf(-rr/153.f),halo=expf(-(dx*dx+2.4f*dy*dy)/1060.f);
 float iris=1-smooth(8,17,sqrtf(rr));
 float emissive=(channel==0?225.f:channel==1?48.f:13.f)*iris+
              (channel==0?85.f:channel==1?112.f:61.f)*inside;
 float c=base*(1-.75f*iris)+emissive+halo*(channel==0?101.f:-24.f);
 if(abs(dy)<88||abs(x-L[4])>100||abs(y-L[5])>90)return clamp(c,0.f,255.f);
 float u=(x-L[4])/L[6],v=(y-L[5])/L[7];
 float seam=mouthShade(u,v,actor==0?5.f:2.72f);
 float cover=1-smooth(.74f,1.28f,seam);
 // Gum margin and curved enamel surfaces with gaps, different crown
 // lengths, contact shadows and a subtle wet highlight.
 float recess=7+max(0.f,v)*9+5*sin(6*v+3+1.1f*cos(3*u));
 float shade=(channel==0?1.f:.53f)*recess+base*.043f;
 for(int side:{-1,1}){
  float j=u*(side<0?3.19f:3.95f)+.06f*actor+.03f*cos(v*4);
  float id=floor(j),local=2*(j-id)-1;
  float l=sin(id*22.73f+side*8.16f+actor*21.06f);
  float h=side*v+.21f*u*u,tip=(side<0?.477f:.718f)+.105f*l+.079f*pow(abs(local),3.f);
  if(h<tip-.069f || (l<-.91f&&side>0))continue;
  float tooth=smooth(tip-.06f,tip+.047f,h)*(1-smooth(.756f,1.008f,abs(local)));
  float gloss=expf(-34*(local-.27f)*(local-.27f)-133*(h-tip-.101f)*(h-tip-.101f));
  float enamel=(148.f+24*l-35*local*local-51*u*u-63*smooth(.78f,1.05f,h)+43*gloss+bump*2.4f);
  float tint=channel==0?1.f:channel==1?.82f:.643f;
  shade+=tooth*(max(15.f,enamel)*tint-shade);
 }
 return clamp(c+(shade-c)*cover,0.f,255.f);
}
