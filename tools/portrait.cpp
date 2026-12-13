// Original 4096 x 2732 digital airbrush painting. No bitmap inputs.
// Coordinates in the portrait frame (centre x=0, pupils at y=454).
// Each soft brush, filament and droplet is evaluated on the output grid.
#include "airbrush.h"
constexpr float U=2.3;
C raster[H][W];
C skin(float X,float Y){
 float m=noise(.052*X,.043*Y)-.5, s=noise(.34*X,.4*Y)-.5;
 float a=noise(.017*X,.014*Y)-.5;
 float x=abs(X)+s*.52+m*1.5,y=Y+a*3+m*1.6+s*.43+(X<0?.0038*X:0);
 float film=rand2(X*U+2048,Y*U+110)-.5;
 float pores=9*film+15*s+9*m+5*a+5*(noise(.135*X,.157*Y)-.5);
 auto b=[=](float h,float k,float w,float r){return g((x-h)/w)*g((y-k)/r);};
 C c={163,132,122};
 c=c+18*b(23,230,182,183)+16*b(247,591,114,83)+20*b(0,978,98,51);
 c=c+(-38*b(435,446,122,460)-21*b(300,844,152,120)-16*b(190,744,64,126)-34*fade(967,1111,y));
 c=c+C{14,-4,1}*(b(242,585,142,145)+b(0,671,74,93))+C{15,7,3}*a;
 c=c+C{0,7,16}*b(160,540,145,74)+(.028*X)+pores;
 // orbit, subtle lower eyelid swelling and infraorbital shadow
 c=c+(-33*b(139,427,80,68)-31*b(212,448,132,72)-19*b(139,504,100,53)+8*b(227,377,113,40));
 c=c+C{4,-16,-13}*b(198,479,132,70);
 float r=x-184,t=r/93;
 float up=470-10*t-44*(1-t*t)-3*t*(1-t*t);
 float low=486-9*t-16*t*t+5*g((r+63)/30);
 float lid=up-14-5*g(r/45);
 float ew=fade(110,81,abs(r));
 float spec=noise(X*.38,Y*.29);
 if(x<344&&y>300&&y<607){
  float z=y-lid;
  c=c+ew*(-36*g(z/3)-18*g(z/11)+12*g((z-7)/5)-21*g((y-up)/15));
  c=c+ew*(-20*g((y-low-10)/9)+12*g((y-low-18)/12)-13*g((y-low-35)/6));
  float h=fade(0,10,low-up)*fade(-1,1.2,y-up)*fade(-2,1,low-y);
  float rr=hypot(x-181,y-452);
  C e=C{156,135,135}+(-33*sq(t)-39*g((y-up)/23)-20*g((y-low)/6)+4*film);
  e=e+C{5,-17,-15}*(g((x-103)/21)+g((x-259)/19));
  e=e+C{7,-18,-14}*(g((noise(X*.026,Y*.081)-.48)*30)*sq(t));
  float iris=atan2(y-452,x-181);
  float fi=noise(iris*71,rr*.17)+.8*noise(iris*38,rr*.045);
  C brown=C{27,21,25}+C{35,24,13}*(fi*g((rr-24)/9)*fade(431,473,y));
  brown=mix(brown,{11,10,15},fade(30,34,rr)+fade(16,11,rr));
  e=mix(e,brown,fade(36,33,rr));
  e=e+(-17*g((y-up)/17));
  float rx=X<0?x-164:x-195;
  e=e+C{7,17,27}*(g((rx-5)/22)*g((y-443)/11));
  e=e+(148*g(rx/4)*g((y-444)/3)+173*g((rx+7)/1.7)*g((y-442)/2)+74*g((rx-16)/2)*g((y-449)/3));
  c=mix(c,e,h);
  c=mix(c,{24,14,19},fade(105,74,abs(r))*g((y-up)/(6+t*2))*.94);
  c=mix(c,{55,23,30},g((y-low)/3)*ew*.72);
  c=c+ew*pow(spec,3)*(125*g((y-low-3)/1.36)+75*g((y-low-18)/2.25));
 }
 // Soft straight brows with lifted outer thirds.
 float brow=358+.00076*sq(x-214)+6*g((x-92)/32);
 c=c+(-39*g((y-brow)/22)*fade(51,109,x)*fade(321,239,x));
 // nose bridge, alae, nostrils and philtrum
 c=c+(-27*b(64,559,36,123)-14*b(91,658,26,44)+15*b(0,559,37,169)
      +27*b(0,657,50,38)+13*b(71,695,23,25)-21*b(84,721,25,17)
      -41*b(0,726,88,27)+16*b(0,723,21,17)+13*b(32,772,15,43)-13*b(0,775,22,36));
 float na=718-.132*(x-46)+.018*sq(x-47);
 c=c+(-73*g((y-na)/8.2)*g((x-47)/16)-25*g((y-na-5)/11)*g((x-47)/19));
 c=c+(-14*g((x-91+.023*sq(y-701))/3.4)*g((y-701)/26)-21*b(0,749,33,5));
 c=c+(14*b(7,511,6,90)+17*b(11,670,12,7)+48*spec*b(11,670,23,14));
 // Two lips. A separate inner line opens onto the teeth.
 if(y>742&&y<1004){
  float v=x/130,corner=fade(150,106,x);
  float mid=860+6*v*v-3*g((x-65)/28);
  float p=fade(1.04,.10,v);
  float upper=mid-(41+13*g((x-39)/21))*(1-pow(min(v,1.f),1.85f));
  float lower=mid+65*(1-v*v);
  float ink=fade(14,-9,upper-y)*fade(14,-9,y-lower)*corner;
  float fold=15*(noise(X*.27+sin(Y*.03)*1.6,Y*.046)-.6);
  c=c+(-29*b(122,870,24,18)-25*b(0,931,70,19)+9*b(0,807,72,6));
  C rouge=C{137,66,71}+(-36*g((y-mid+12)/21)+20*g((y-mid-33)/15)+pores+fold-31*sq(v));
  rouge=rouge+pow(spec,3)*(138*b(31,884,57,5)+72*b(34,819,41,6));
  c=mix(c,rouge,ink);
  float gap=6.1*p+1.5;
  c=mix(c,{25,10,16},fade(gap+3,gap-2,abs(y-mid))*corner);
  float cut=mid+4-3.7*pow(sin((X+4)*.07854+1.57),12);
  c=mix(c,C{121,94,93}+(-54*g((y-mid+8)/5)-.48*x),fade(cut+1,cut-1,y)*fade(mid-9,mid-4,y)*fade(84,41,x));
 }
 // glistening water and raised pores along the cheekbones
 c=c+max(0.f,s-.315f)*300*(.72*b(222,555,117,51)+.8*b(24,665,48,57)+.26*b(179,202,189,232));
 return c;
}
float dice(){static mt19937 rng(843);return rng()*0x1p-32f;}
struct Pt{float x,y;};
void dot(Pt p,float r,C color,float density){
 float x=2048+U*p.x,y=110+U*p.y,s=r*U+.45f;
 for(int j=max(0,int(y-s));j<=min(H-1,int(y+s));j++)
 for(int i=max(0,int(x-s));i<=min(W-1,int(x+s));i++){
  raster[j][i]=mix(raster[j][i],color,density*sat(s-hypotf(i-x,j-y)));
 }
}
void strand(Pt a,Pt b,Pt c,float size,C color,float alpha){
 int n=hypotf(a.x-b.x,a.y-b.y)*3+hypotf(c.x-b.x,c.y-b.y)*3+3;
 for(int i=0;i<=n;i++){
  float t=float(i)/n,h=1-t;
  dot({a.x*h*h+b.x*2*h*t+c.x*t*t,a.y*h*h+b.y*2*h*t+c.y*t*t},size*(1-t*.88f),color,alpha);
 }
}
void fissure(Pt a,float dx,float dy,float length,float size,int depth){
 float phase=0;
 for(int i=0;i<length;i++){
   phase+=dice()*.88-.44;
   phase*=.93;
   Pt b={a.x+dx+phase*.82f,a.y+dy+.72f*phase};
   float w=size*(1-i/length*.82f);
   dot(a,2.6*w,{40,22,37},.067);dot(a,w,{21,16,24},.64);
   if(depth&&dice()<.032)fissure(a,dx+1.6f*dice()-.8f,dy-.26f*dice(),length*.42,w*.5,depth-1);
   a=b;
 }
}
void details(){
 for(float s:{-1.f,1.f}){
  for(int i=0;i<520;i++){
   float x=60+232*dice(),d=(x-180)/115,spread=14-5*d;
   float y=358+.00076*sq(x-214)+(dice()-.5)*spread*1.44;
   strand({s*x,y},{s*(x+6+12*dice()),y-13+7*d},{s*(x+18+30*dice()),y-11+16*d+4*dice()},.54+.56*dice(),{24,17,18},.038+dice()*.16);
  }
  for(int i=0;i<124;i++){
   float t=dice()*1.62f-.65f,r=93*t,x=184+r;
   float y=470-10*t-44*(1-t*t)-3*t*(1-t*t);
   strand({s*x,y},{s*(x+8+t*5),y-3},{s*(x+6+16*t+8*dice()),y-6-13*dice()},1.1,{24,15,19},.44);
   y=489-9*t-16*t*t+5*g((r+63)/30);
   strand({s*x,y},{s*(x+3),y+7},{s*(x+5+7*t),y+5+13*dice()},.55,{42,20,23},.23);
  }
 }
 fissure({145,1050},.57,-1,388,3.1,3);fissure({217,962},.46,-1,404,2.4,4);
 fissure({196,962},.22,-1,212,1.9,3);
 for(int i=0;i<635;i++){
  float x=240*dice()+67,y=490+dice()*282;
  if(dice()<.48)x=-x;
  float r=.21+1.75*pow(dice(),6);
  dot({x,y},1.45*r,{48,25,29},.39);dot({x,y+r*.46f},r,{235,228,235},.36+.59*dice());
 }
 // Tear film catching the phone light on her left cheek.
 for(int i=0;i<535;i++){
   float t=i/534.f,y=485+228*t,x=195+4*sin(5*t)+7*t+noise(t*25,30);
   float w=2.2+1.0*sin(t*11)+4*pow(t,22);
   dot({x,y},w,{76,48,46},.046);dot({x-w*.74f,y},.68,{236,219,199},.64*dice());
   dot({x+w*.93f,y},.63,{249,233,233},.58*dice());
 }
 dot({199,716},8,{80,42,40},.61);dot({199,714},7,{214,189,179},.64);
 dot({196,718},3,{255,254,242},.97);dot({202,709},1,{245,243,241},.87);
}
#include "fire-palm.h"
int main(){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float x=(i-2048)/U,y=(j-110)/U;
  raster[j][i]=abs(x)<530?skin(x,y):palm(x,y);
 }
 details();
 printf("P6\n%d %d\n255\n",W,H);
 for(auto &line:raster)for(C c:line)for(float f:{c.r,c.g,c.b})putchar(int(clamp(f,0.f,255.f)));
}
