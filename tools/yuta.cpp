// Yuta. A separate face, hands and cloth atlas. All brush strokes are
// evaluated on the final canvas, including the fine thread and raindrops.
#include "airbrush.h"
C skin(float x,float y,float grain){
 float u=abs(x);
 auto b=[&](float X,float Y,float w,float h){return g((u-X)/w)*g((y-Y)/h);};
 C c=C{173,134,114}+grain+13*b(0,33,52,24)+16*b(34,-17,17,15);
 c=c+C{10,-5,-4}*(b(38,-20,15,17)+b(0,-31,12,8));
 c=c+(-31*b(65,-26,15,52)-19*b(28,1,22,15)-19*b(16,-39,6,9)-36*fade(-79,-104,y));
 // Yuta, eyes shut. Trace the tear duct and drooping upper lash arc
 // in millimetres. Fade both ends into the corners of the socket.
 float q=(u-13.3f)/30.2f;
 float along=fade(-.064,.12,q)*fade(1.06,.89,q);
 float line=1.57f-2.53f*sq(sin(3.14159f*q))+.45f*q-.65f*g(q/.056f)+.27f*sin(.37f*x);
 float d=y-line;
 float socket=fade(-.25,.23,q)*fade(1.21,.76,q);
 c=c+(-18*b(13,7,6.3,13)-12*b(28,-4,17,5)+11*b(29,6,12,5)-18*b(46,2,6,6));
 c=c+C{3,-6,-4}*b(28,0,20,8);
 c=c+socket*(12*g((y-5)/3.6)-15*g((y-4.5+.002*sq(u-30))/.52)+5*g((y-5.22)/.6)
    -26*g((d+.4)/2.15)-16*g((d+2.5)/2.16)+4*g((d+5.7)/1.2));
 c=mix(c,{39,24,23},along*(.85*g(d/.51f)+.27*g((d+.18)/.94)));
 // Separate fine tapered lashes, irregular lengths and outward angle.
 float hairline=u+d*(.14+.49*q)+.032*sq(d),h=noise(1.53*hairline,.18*hairline);
 float length=(1.04+3.68*h)*(.72+.37*q);
 float lash=fade(.32,.067,abs(sin(hairline*4.32+2.1*h)))*fade(-length,-.24,d)*fade(.24,-.31,d);
 c=mix(c,{29,19,21},along*lash*.92);
 float brow=y-17.35+.016*sq(u-32)-.094*(u-29);
 float hair=noise(u*1.83-y*(.46+q*.76),u*.15);
 float arch=fade(6,14,u)*fade(53,36,u);
 c=mix(c,{32,26,25},arch*(.34*g(brow/3.41)+fade(5.35,1.17,abs(brow)+2.4*hair)*(.48+.48*hair)));
 c=c+(-17*b(11,-24,3.72,8)+10*b(0,-19,4,11)-24*b(15,-34,3.5,3)+8*b(5,-45,2,6));
 c=c+(-27*b(0,-38,11,2)-48*b(6,-35,3,1.38)+18*b(0,-29,4,3)-15*b(0,-44,4,4));
 float lip=y+61.2-.76*sq(u/20)+.31*g(u/3)-.57*g((u-5)/4);
 c=mix(c,C{150,88,83}+grain+19*g((lip+2)/1.7),fade(23,13,u)*fade(8.5,3,abs(lip)+u*.12));
 c=c+fade(24,17,u)*(-61*g(lip/.61)-16*g(lip/1.6)+12*g((lip+3)/1.1)-15*g((lip+8)/2.5));
 c=c+(-99*g((x-38)/1.01)*g((y+11)/1.06)-18*b(20,-61,3,2));
 c=c+fade(22,12,u)*g((lip+3)/4)*(7*sin(x*5+.33*y)+5*noise(2*x,y*.3));
 // Softly broken capillaries, sun freckles and dew on the temples.
 float tint=noise(x*.161,y*.124);
 c=c+C{5,1,-2}*(tint-.5)+C{-24,-22,-19}*fade(.81,.98,noise(x*1.51,y*1.72))*b(43,-18,28,24);
 float water=noise(x*.67,y*.52);
 c=c+fade(.91,.996,water)*fade(26,47,u)*(23+46*noise(x*2,y*5));
 return c;
}
C cloth(int x,int y,C dye,float tight){
 float a=noise(x*.007,y*.014)-.5,b=noise(x*.052,y*.067)-.5,d=noise(x*.2,y*.31);
 float s=(x*.94+sin(y*1.38)+a)*tight;
 float folds=sin(y*.014+a+sin(.005*x)*2.6)+a*1.5+.5*sin(y*.06+x*.018+b);
 float weave=sin(s)*sin(y*1.28)+.61*cos(x*2.4+y*.63);
 float bead=noise(x*.144,y*.116);
 return dye*(1+.193*folds)+14*b+10*d+4.5*weave+7*(rand2(x,y)-.48)+34*fade(.81,1,bead);
}
C paint(int i,int j){
 float x=(i-1024)*.1,y=(1170-j)*.1;
 float s=noise(.28*i,.33*j),m=noise(.042*i,.036*j),f=noise(.008*i,.008*j);
 float grain=9*(rand2(i,j)-.5)+12*(s-.5)+10*(m-.5)+7*(f-.5);
 if(i<2048){
  if(j<2340)return skin(x,y,grain);
  float l=noise(.38*i+sin(.004*j)*2,.007*j);
  return C{11,12,16}+32*l*l+grain*.44+23*g((y+136+7*sin(x*.1))/5)*l;
 }
 if(i<3072){
  if(j<1450)return cloth(i,j,{20,29,44},1.23);
  if(j<2120)return cloth(i,j,{83,84,88},.85);
  return cloth(i,j,{22,20,21},1.08);
 }
 if(j<1730){
  float k=i-3584,r=j/9.f;
  float v=noise(i*.009,j*.006);
  return C{167,119,98}+grain+(13*f-9*g((v-.26)/.07)-12*g((r-95)/3)-7*g((r-138)/1.8))
      +C{-2,7,10}*g((v-.5)/.068)+C{9,0,1}*g((r-166)/13)+7*sin(k*.039);
 }
 if(j<2030){
  // Recessed rubber herringbone sole, with a separate heel and forefoot.
  float X=(i-3584)/500.f,Y=(j-1880)/145.f,rr=X*X+Y*Y;
  float h=Y*14+.94*abs(X),f=h-floor(h),d=abs(Y+.24);
  float tread=fade(.05,.17,f)*fade(.91,.72,f)*fade(.055,.12,d);
  float rim=fade(.83,.91,rr),dust=noise(i*.031,j*.042);
  return C{33,31,33}+grain+7*dust+fade(.84,.98,dust)*32+rim*15+(1-rim)*(27*tread+11*g((f-.2)/.09)-14*g((f-.97)/.08));
 }
 if(j<2220)return cloth(i,j,{171,151,126},.97);
 return cloth(i,j,{12,15,19},2.1);
}
static C image[H][W];
int main(){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)image[j][i]=paint(i,j);
 printf("P6\n%d %d\n255\n",W,H);
 for(auto &line:image)for(C c:line)for(float f:{c.r,c.g,c.b})putchar(int(clamp(f,0.f,255.f)));
}
