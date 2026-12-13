// First-person material. No raster inputs. The artist's loft coordinates are
// design units only. Skin, fibres, pigment, rain and metal are sampled at 4K.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <cstdint>
using namespace std;
using F=float;
F sat(F t){return clamp(t,0.f,1.f);}
F sq(F a){return a*a;}
F mix(F a,F b,F t){return a+(b-a)*t;}
F smooth(F a){a=sat(a);return a*a*(3-2*a);}
F seed(int i,int j){
 uint32_t a=uint32_t(i)*16261189u+uint32_t(j)*182939227u;
 a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;
 return float(a>>8)/16777216.f;
}
F noise(F x,F y){
 int i=floorf(x),j=floorf(y);F a=smooth(x-i),b=smooth(y-j);
 return mix(mix(seed(i,j),seed(i+1,j),a),mix(seed(i,j+1),seed(i+1,j+1),a),b)-.5f;
}
F spot(F x,F y,F w,F h){return expf(-sq(x/w)-sq(y/h));}
struct RGB{
 F r,g,b;
 RGB operator*(F a)const{return {r*a,g*a,b*a};}
 RGB operator+(RGB c)const{return {r+c.r,g+c.g,b+c.b};}
 RGB operator+(F f)const{return {r+f,g+f,b+f};}
};
RGB blend(RGB a,RGB b,F t){return a*(1-t)+b*t;}
F line(F x,F y,F a,F b,F c,F d,F w,F e){
 F u=sat(((x-a)*(c-a)+(y-b)*(d-b))/(sq(c-a)+sq(d-b)));
 F dist=sqrtf(sq(x-mix(a,c,u))+sq(y-mix(b,d,u)));
 return smooth((mix(w,e,u)+.52f-dist)*1.6f);
}
F mark(F x,F y){
 // Split central spine, two interlocking diagonals and four tapered forks.
 F t=0;
 auto pen=[&](F a,F b,F c,F d,F w,F e){t=max(t,line(x,y,a,b,c,d,w,e));};
 pen(-5,-76,2,-13,.15,3.1);pen(2,-13,-3,31,3.1,2.6);pen(-3,31,4,70,2.6,.8);
 pen(-66,-19,13,-3,.4,3.2);pen(13,-3,69,-15,3.2,.4);
 pen(-50,-50,8,22,.2,3);pen(8,22,47,54,3,.3);
 pen(55,-46,-12,25,.3,3);pen(-12,25,-45,51,3,.35);
 pen(-43,-42,-36,-6,.2,2.3);pen(-36,-6,-39,39,2.3,.6);
 pen(46,-40,39,-4,.4,2.2);pen(39,-4,39,44,2.2,.6);
 pen(-35,36,0,46,.7,2.4);pen(0,46,35,38,2.4,.6);
 pen(-1,-29,12,-49,2.2,0);pen(-36,18,-53,7,2.1,0);pen(37,11,56,2,2.1,0);
 pen(2,56,14,65,2,.3);pen(1,55,-10,67,1.6,.1);return t;
}
RGB material(F u,F v){
 F x=u*1536,y=v*1024;
 F dust=noise(x*2.1,y*2.1),p=noise(x*.88,y*.91),s=noise(x*.27,y*.28),m=noise(x*.053,y*.067),l=noise(x*.016,y*.016);
 if(y>=836){
  if(x>966){
   F q=y-936,j=noise(x*.013,y*.15),a=x*.017f;
   F refl=.73+.22*sin(a)+.15*sin(3.28*a)+.51*exp(-sq((x-1250)/26))+.28*exp(-sq((x-1130)/12));
   F patina=smooth((s*.18+m*.32+l-.19)*5);
   return blend(RGB{153,126,90},RGB{102,91,60},patina)*refl+ (dust*13+p*13+j*29+18*noise(x*.02,q*1.9)+34*noise(x*.002,y*.37));
  }
  // Staggered warp and weft, directional creases, and damp fibres.
  F a=sin((x+y*.22)*4.5),b=sin((y-.04*x)*5.2),st=noise(x*.08,y*.7);
  F grain=8*a*b+3*a+5*b+14*dust+7*p+12*st+7*s;
  F folds=1+.22*sin(y*.11+sin(x*.021))+m*.42+l*.48+.16*noise(x*.63,y*.02);
  return (x<470?RGB{34,39,47}:RGB{44,53,71})*folds+grain;
 }
 bool right=x>768;
 F tone=22*l+20*m+16*s+16*p+13*dust;
 tone+=6*noise(x*.21+y*.1,y*.76)+5*noise(x*.8,y*.115-x*.37);
 tone-=51*smooth((s+.52*p-.47)*8);
 tone+=33*smooth((s-.51*p-.43)*8);
 F warmth=noise(x*.024,y*.027);
 RGB c=RGB{149+warmth*14,112+warmth*8,101+warmth*6}+tone;
 F dx=right?x-1178-(y-657)*.26:x-396+(y-477)*.32,dy=right?y-657:y-477;
 // Raised tendons and cool, broken veins.
 for(int j=-2;j<=2;j++){
  F d=dx-j*(36-.056*dy)+sin(dy*.03+j*2)*4;
  c=c+(17*exp(-sq((d-6)/10))-14*exp(-sq((d+7)/6)))*spot(dx,dy-8,117,137);
  d+=16*sin(dy*.031+j*8)+5*sin(dy*.089+j)+4*m;
  c=blend(c,{69,98,106},.27*spot(d,dy-18,2.9,82));
 }
 if(!right&&y<379&&x>312&&x<545){
  bool index=x>472-(y-140)*.208;
  F tx=index?494-(y-161)*.18:456-(y-120)*.238;
  F a=x-tx,b=y-(index?140:120);
  c=c+(21*exp(-sq((a+5)*.09))-34*sat(sq(a/24)) + 17*spot(a+10,b-87,4,80));
  for(float k:{38.f,117.f}){
   F h=b-k+.014*a*a+.086*a+s*.85+m;
   c=c+RGB{13,-9,-11}*spot(a,h,24,16);
   for(int i=-2;i<=2;i++){
    F r=h+4.7*i+1.6*sin(.19*a+i*8);
    c=c+(35*exp(-sq((r+1.4)/1.1))-62*exp(-sq(r/1.2)))*spot(a,r,17,18);
   }
  }
  F nail=sq((a+1)/13.1)+pow(abs((b-12)/17),3);
  c=c+(-41*exp(-sq((nail-1)/.21)));
  c=blend(c,RGB{176,135,126}+3*p+25*noise(a*1.2,b*.09)+28*spot(a+6,b-4,2,12)+26*spot(a,b-23,10,3),smooth((1-nail)*8));
 }
 if(!right&&x>263&&y>363){
  // Flexed ring and little fingers, and thumb wrapping inwards.
  F edge=y-405+(x-529)*.72+sin(x*.083)*4;
  c=c+(-64*spot(x-519,edge,35,5)-37*spot(x-513,edge-10,37,14)+28*spot(x-518,edge-32,28,10));
  for(int i=0;i<3;i++){
   F k=329+i*42, d=x-k+.28*(y-404);
   c=c+(38*spot(d,y-413+i*26,16,20)-27*spot(d-18,y-428+i*26,6,26));
  }
 }else if(right&&x<1300){
  F f=x-1113+(y-662)*.64;
  c=c+(-65*spot(f,y-650,6,46)+32*spot(f+17,y-648,13,46)-50*spot(x-1081,y-565,45,19));
  c=c+22*spot(x-1034,y-579,27,28);
  for(int i=0;i<3;i++)c=c+21*spot(x-1136-i*40,y-544-i*29,25,18);
 }
 if(!right && x>258 && x<556){
  for(int j=0;j<3;j++){
   F a=x-(330+57*j),b=y-(430-41*j);
   c=c+(47*spot(a,b,15,14)-31*spot(a+11,b-19,9,14));
   c=c+RGB{15,-5,-12}*spot(a,b,25,22);
  }
  F d=x-485+(y-479)*.63;
  c=c+(-49*spot(d,y-489,9,45)+26*spot(d-21,y-486,11,37));
 }
 if(x>38&&x<242&&y<318){
  // Skin patch for the curled digits; y increases from tip to knuckle.
  F a=x-136,b=y-93;
  F nail=sq(a/21)+pow(abs(b/27),3);
  c=c+(-40*exp(-sq((nail-1)/.21)));
  c=blend(c,RGB{172,134,124}+3*p+22*noise(a*1.2,b*.09)+32*spot(a+9,b-4,3,15)+26*spot(a,b-23,18,4),smooth((1-nail)*8));
  for(int j=-2;j<=2;j++){
   F h=y-157+.008*a*a+sin(.2*a+j)*1.1+j*6+2.5*s;
   c=c+(16*exp(-sq((h+1.7)/1.75))-32*exp(-sq(h/1.33)))*spot(a,h,24,16);
  }
  c=c+RGB{8,-6,-4}*spot(a,y-160,36,30);
  if(y>200&&y<230){
   F h=(y-200)/30;
   c=RGB{132,16,28}*(.66+.28*sin(h*3.14)+.27*sin(h*18+x*.063)+.22*sin(a*1.6+h*34))+dust*18;
  }
 }
 if(abs(dx)<80&&abs(dy)<85){
  F ink=mark(dx*(right?1.18:1.04)+1.9*m+.9*s,dy*(right?1.20:1.06)+1.2*s+.3*p);
  c=blend(c,RGB{26,29,32}+tone,ink*(.93+s*.14+p*.07));
 }
 // Small beads of moisture with an upper-left catchlight.
 for(float scale:{8.f,19.f}){
  F ax=x/scale,ay=y/scale;int i=floor(ax),j=floor(ay);
  if(seed(i+106,j)>.61){
   F a=(ax-i-.25-.48*seed(i,j))*scale,b=(ay-j-.25-.5*seed(i,j-42))*scale;
   F r=(.04+.09*seed(i,j+4))*scale;
   c=c+(137*spot(a+r*.29,b+r*.38,r*.49,r*.32)-54*spot(a-r*.1,b-r*.32,r*.85,r*.44)+26*spot(a,b-r*.72,r*.7,r*.2));
  }
 }
 return c;
}
int main(){
 constexpr int W=4096,H=2732;
 printf("P6\n%d %d\n255\n",W,H);
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  RGB v=material((i+.5)/W,(j+.5)/H);
  for(F k:{v.r,v.g,v.b})putchar(clamp(int(k+.5),2,255));
 }
}
