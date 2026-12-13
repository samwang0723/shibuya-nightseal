// Oda's texture sheet. Coordinates in mm, relative to his eye line.
// Full-size brush functions. No raster artwork is used as an input.
#include "airbrush.h"
C skin(float X,float Y,float grain){
 float x=abs(X),y=Y-.009*X;
 float u=noise(X*.75,Y*.65),m=noise(X*.13,Y*.14);
 float side= X>0 ? 1 : -1;
 auto b=[&](float a,float b,float w,float h){return g((x-a)/w)*g((y-b)/h);};
 C c=C{155,111,90}+grain+20*b(0,27,45,22)+19*b(0,-22,5,22);
 c=c+C{19,5,1}*b(39,-21,16,11)+C{14,2,3}*b(0,-35,12,6)+C{9,-4,-2}*m;
 c=c+(-24*b(67,-26,14,53)-16*b(11,-23,5,15)-29*b(50,-46,12,17)-34*fade(-92,-117,y));
 c=c+(-36*b(28,4,21,10)-14*b(6,10,6,11)-8*b(26,-9,13,10));
 c=c+C{4,-13,-12}*b(28,-3,17,8)+C{0,5,14}*b(30,-10,11,6);
 float r=x-29,t=r/15;
 float low=-3.7f+.014*r*r+.058*r+.16*side,high=4.63f-.017*r*r+.105*r+.26*side;
 float h=fade(.1,.45,y-low)*fade(0,.49,high-y);
 float rr=hypot(x-29-.44*side,y-.8);
 float theta=atan2(y-.8,x-29-.44*side);
 float iris=noise(theta*65,rr*1.1);
 C eye=C{139,114,108}+(-37*sq(t)-57*g((y-high)/1.8)+grain*.37);
 eye=eye+C{6,-15,-13}*g((r+12)/3);
 eye=mix(eye,C{21,15,14}+C{48,30,12}*(iris*g((rr-3.8)/1.43)*fade(2,-3,y)),fade(5.7,5.1,rr));
 eye=mix(eye,{7,7,8},fade(2.86,2.36,rr));
 eye=eye+C{14,21,32}*g((rr-3)/1.98)*g((y-2)/1.88);
 float f=r+2.33*side;
 eye=eye+(161*g(f/.92)*g((y-2.37)/.44)+142*g((f-1.4)/.44)*g((y-2.18)/.42)+82*g((r-3)/.37)*g((y+.96)/.31));
 c=mix(c,eye,h);
 float w=fade(1.31,.8,abs(t));
 c=c+w*(-56*g((y-high)/.75)-33*g((y-high-2.9)/.66)-20*g((y-low)/.57)+12*g((y-low+.9)/.64)-19*g((y-low+3.5)/.89)+9*g((y-low+4.96)/1.12));
 c=c+105*w*g((y-low+.7)/.27)*pow(u,4);
 for(int i=0;i<3;i++)c=c+(-15*g((y+1.6*i+.34*i*(x-45)-1.1)/.56)*g((x-48)/6));
 float brow=14.7-3.87*exp(-sq((x-12)/8))-.012*sq(x-29)+side*1.33;
 float q=y-brow;
 float hair=noise(2.8*x-1.5*y+1.8*u,y*.81);
 c=c+(-23*g(q/6)*fade(5,14,x)*fade(55,39,x));
 c=mix(c,{24,19,20},fade(6,13,x)*fade(55,39,x)*fade(6.1,1.9,abs(q)+2.6*hair)*(.68+.42*hair));
 for(float a:{4.f,8.f})c=c+(-24*g((x-a-.33*(y-17)+.46*m)/.74)*g((y-17)/6));
 for(float a:{25.f,31.f,38.f})c=c+(-14*g((y-a+.0024*sq(x-9)-.6*m)/.57)*g(x/31));
 c=c+(-35*b(0,-40,13,2)-63*b(7,-37,3.6,1.93)+21*b(0,-33,5,3)-18*b(0,-47,3,6));
 float fold=x-13-.482*(-y-40)+.006*sq(y+40);
 c=c+(-19*g(fold/1.82)*g((y+51)/16)+9*g((fold-3)/2.1)*g((y+52)/18));
 float lip=y+65+2.37*sq(x/23)-.76*g((x-5)/4);
 c=mix(c,C{114,62,56}+grain*.75+29*g((lip+3)/1.7),fade(25,14,x)*fade(7,3,abs(lip)+x*.08));
 c=c+fade(26,18,x)*(-79*g(lip/1.1)+12*g((lip+3)/.89)-22*g((lip+11)/2.5));
 float field=fade(-21,-72,y)*fade(68,42,x);
 float beard=field*(.75*fade(39,54,x)+.92*fade(-72,-89,y)+.8*b(13,-55,13,5)+.77*b(26,-69,5,11));
 float whisker=noise(X*4+Y*1.22,Y*1.54);
 c=mix(c,C{31,27,26}+grain*.5,beard*(.22+fade(.64,.99,whisker)));
 float z=X+40+1.5*sin(.18*y);
 c=c+g(z/.57)*g((y+23)/15)*(8+44*u);
 c=c+(-50*g((z+.4)/1.1)*g((y+35)/1.5)+152*g(z/.51)*g((y+35.6)/.49));
 return c;
}
C paint(int i,int j){
 float a=noise(.31*i,.38*j)-.5,b=noise(.074*i,.063*j)-.5,m=noise(.017*i,.021*j)-.5;
 float grain=13*(rand2(i,j)-.5)+16*a+12*b+8*m;
 float drops=fade(.82,.972,noise(.21*i,.23*j))*fade(-.29,.45,b);
 if(i<2048)return skin((i-1024)*.1,(1170-j)*.1,grain+62*drops);
 float p=i+sin(j*.038+4*m)*11;
 float t=sin(.037*p+.008*j)+.37*sin(.05*j+p*.012)+2.22*m;
 float weave=cos(.91*p+1.54*j)*4+sin(2.27*p-1.12*j)*2.2;
 if(j>1620)return C{31,48,53}+grain*.17;
 C cloth=i<3120?C{29,45,66}:i<3720?C{66,89,127}:C{21,25,31};
 return cloth*(1+.19*t)+weave+grain*.86+107*drops+18*pow(fade(.08,.53,b),3);
}
static C image[H][W];
int main(){
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)image[y][x]=paint(x,y);
 printf("P6\n%d %d\n255\n",W,H);
 for(auto &line:image)for(C c:line)for(float f:{c.r,c.g,c.b})putchar(int(clamp(f,0.f,255.f)));
}
