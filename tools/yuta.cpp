// Yuta. A separate face, hands and cloth atlas. All brush strokes are
// evaluated on the final canvas, including the fine thread and raindrops.
#include "airbrush.h"
C skin(float x,float y,float grain){
 float u=abs(x),t=(u-28)/15;
 auto b=[&](float X,float Y,float w,float h){return g((u-X)/w)*g((y-Y)/h);};
 C c=C{173,134,114}+grain+13*b(0,33,52,24)+16*b(34,-17,17,15);
 c=c+C{10,-5,-4}*(b(38,-20,15,17)+b(0,-31,12,8));
 c=c+(-31*b(65,-26,15,52)-19*b(28,1,22,15)-19*b(16,-39,6,9)-36*fade(-79,-104,y));
 // Closed eyelids. The iris never shows as the head rises.
 float line=1+.009*sq(u-25),w=fade(1.2,.77,abs(t));
 c=c+C{0,-13,-11}*b(26,2,18,8);
 c=c+w*(11*g((y-line-3)/2)-16*g((y-line-5)/1)-58*g((y-line)/1.5)-68*g((y-line)/.47));
 c=c+(-18*b(30,-6,14,2)+9*b(33,-8,15,1));
 float lash=noise(u*3+y*.97,y*.13);
 c=mix(c,{37,24,21},w*fade(0,-.8,y-line)*fade(-3,0,y-line)*lash);
 float brow=y-16+.016*sq(u-29)+.16*(u-29);
 float hair=noise(u*1.75-.87*y,u*.17);
 c=mix(c,{27,22,21},fade(7,17,u)*fade(50,34,u)*fade(5.2,1.44,abs(brow)+2.9*hair)*(.72+.28*hair));
 c=c+(-27*b(0,-38,11,2)-48*b(6,-35,3,1.38)+18*b(0,-29,4,3)-15*b(0,-44,4,4));
 float lip=y+65-1.1*sq(u/22)+.4*g(u/3);
 c=mix(c,C{132,80,74}+grain+19*g((lip+2)/1.7),fade(23,13,u)*fade(7,3,abs(lip)+u*.083));
 c=c+fade(24,17,u)*(-77*g(lip/.94)+12*g((lip+3)/1.1)-15*g((lip+8)/2.5));
 c=c+(-80*g((x-38)/.94)*g((y+10)/.88));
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
  return C{12,13,19}+21*l*l+grain*.44+23*g((y+136+7*sin(x*.1))/5)*l;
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
 if(j<2030)return cloth(i,j,{139,28,22},1.7);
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
