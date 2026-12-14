// Face painted in millimetres. The eyelids sample the skin; only the moving
// eyeball uses the separate sclera and iris at the bottom of the sheet.
#include "airbrush.h"
C cornea(float x,float y,float grain){
 float r=hypot(x,y),a=atan2(y,x);
 float fibers=noise(a*68+sin(2*r),r*.88);
 C c=C{158,144,139}+C{16,-17,-23}*fade(6,14,abs(x))+(grain*.16-36*sq(x/15));
 C brown=C{23,15,13}+C{83,53,31}*((.35+fibers)*g((r-3.96)/1.46)*fade(3,-2,y));
 brown=mix(brown,{8,11,14},fade(4.72,5.85,r));
 c=mix(c,brown,fade(6.04,5.61,r));
 c=mix(c,{6,7,9},fade(2.64,2.26,r));
 c=c+C{28,39,52}*g((y-2.02)/1.67)*g(x/5.42);
 c=c+226*g((x+2.26)/.97)*g((y-1.91)/.31)+194*g((x+1.14)/.32)*g((y-1.76)/.31)+90*g((x-2.98)/.28)*g((y+.6)/.28);
 return c;
}
C skin(float X,float Y,float grain){
 float x=abs(X),y=Y;
 float u=noise(.86*X,Y*.71),m=noise(X*.13,Y*.14)-.5;
 float side= X>0 ? 1 : -1;
 auto b=[&](float a,float v,float w,float h){return g((x-a)/w)*g((y-v)/h);};
 float pore=noise(3.8*X,3.7*Y);
 float sheen=.68*b(8,18,48,22)+1.06*b(0,-31,7,17)+.83*b(36,-17,17,9)+.7*b(4,-77,17,7);
 C c=C{154,109,85}+C{11,4,-1}*m+grain*.69;
 c=c+C{24,7,6}*b(40,-24,16,14)+C{20,4,6}*b(0,-35,13,6)+C{12,7,4}*b(5,25,28,22);
 c=c+(-17*b(62,-31,11,48)-22*b(12,-23,5,18)-29*b(51,-46,14,17)-39*fade(-91,-115,y));
 c=c+C{25,32,38}*((.27+.53*u+1.24*pow(pore,7))*sheen);
 c=c+C{6,36,67}*(b(60,-31,9,34)*fade(-12,-30,X));
 // Soft shadow under the brow bone and vascular colour in the lower lid.
 c=c+(-45*b(31,5,22,10)-28*b(9,7,7,11)-18*b(26,-7,15,7)-11*b(50,2,10,15));
 c=c+C{16,-3,-4}*b(26,-1,22,5)+C{-6,1,8}*b(30,-9,16,8);
 float r=(x-31.2)/15, lid=y-.74*r-.41*side;
 float high=3.79*(1-r*r),low=-3.26*(1-r*r),w=fade(1.31,.83,abs(r));
 c=c+w*(-32*g((lid-high-2.58)/.63)-15*g((lid-low)/.61)+19*g((lid-low+1.45)/1.01)-27*g((lid-low+4.5)/.92)+17*g((lid-low+5.6)/1.19));
 for(int i=0;i<3;i++)c=c+(-24*g((lid+1.54*i+.19*i*(x-46)+.4*m)/.48)*g((x-50)/6));
 float brow=13.42-3.51*g((x-14)/10)-.014*sq(x-30)+side*1.16;
 float q=y-brow;
 float strand=noise(3.45*x-(1.14+.046*x)*y+.54*u,y*.64);
 float taper=fade(6,16,x)*fade(56,42,x);
 c=c+(-37*g(q/6)*taper);
 float scar=1-.46*fade(-28,-34,X)*g((X+43+q*.37)/.64);
 c=mix(c,{21,19,21},taper*fade(6.2,1.9,abs(q)+2.2*strand)*(.69+.39*strand)*scar);
 for(float a:{3.8f,8.2f})c=c+(-31*g((x-a-.29*(y-16)+.63*m)/.74)*g((y-16)/6));
 for(float a:{24.f,30.f,36.f})c=c+(-19*g((y-a+.0026*sq(x-11)-1.3*m)/.51)*g(x/31));
 // Alar wings and the philtrum.
 c=c+(-31*b(0,-41,15,3)-96*b(8.1,-38.3,3.9,1.74)+27*b(1,-34,5,2)-21*b(0,-48,3,5)-35*b(15,-34,1.4,5));
 float fold=x-14-.54*(-y-39)+.006*sq(y+40);
 c=c+(-29*g(fold/1.61)*g((y+53)/14)+12*g((fold-3)/1.91)*g((y+52)/17));
 float lip=y+65+.74*sq(x/22)-.79*g((x-5)/4)+.64*side;
 float gap=fade(25.3,16.5,x);
 c=mix(c,C{116,60,55}+grain*.62+35*g((lip+3)/1.96),gap*fade(6.12,2.63,abs(lip)+x*.077));
 c=c+gap*(-74*g(lip/.84)+23*g((lip+3)/.63)-27*g((lip+11)/2.5));
 c=c+(-36*b(23,-66,3,4)-7*b(25,-73,7,6));
 // Tear trough, lower lid redness and a faint lid crease.
 c=c+(-21*g((y+10+.42*(x-25))/1.3)*b(19,-6,10,9)+11*b(41,-12,12,2.7));
 c=c+C{16,-5,-7}*b(24,-5,16,1.7)+C{11,3,1}*b(32,-25,14,12);
 c=c+(-12*b(16,-39,2,4)-9*b(19,-46,4,8)-18*b(26,-54,2,8));
 // Fine irregular hair and skin colour break-up at the hairline.
 c=c+(-fade(32,52,y)*(20+43*noise(x*3,y*.36)));

 float beard=fade(-22,-54,y)*fade(68,49,x)*(.77*fade(30,44,x)+.92*fade(-71,-85,y)+.97*b(11,-55,14,6)+.69*b(26,-69,8,14));
 float whisker=noise(4.71*X+1.74*side*Y,1.01*Y);
 c=mix(c,C{24,32,35}+grain*.76,beard*(.335+fade(.59,.82,whisker)*.73));
 // Right edge of the portrait study, on his left cheek.
 c=mix(c,C{62,42,34},.93*g((X-51.4)/1.05)*g((y+55.6)/1.25));
 c=c+(-16*b(11,17,1.1,8)-12*b(37,-8,14,2.1)+13*b(34,-12,12,2.2));
 c=c+C{9,-3,-2}*b(36,-2,16,3);
 float z=X+40+1.36*sin(.182*y);
 c=c+g(z/.49)*g((y+22)/14)*(11+57*u);
 c=c+(-47*g((z+.42)/.96)*g((y+35)/1.5)+161*g(z/.46)*g((y+35.6)/.49));
 return c;
}
C paint(int i,int j){
 float a=noise(.31*i,.38*j)-.5,b=noise(.074*i,.063*j)-.5,m=noise(.017*i,.021*j)-.5;
 float grain=13*(rand2(i,j)-.5)+16*a+12*b+8*m;
 float drops=fade(.82,.972,noise(.21*i,.23*j))*fade(-.29,.45,b);
 if(i<2048)return skin((i-1024)*.1,(1170-j)*.1,grain+29*drops);
 float p=i+sin(j*.038+4*m)*11;
 float t=sin(.037*p+.008*j)+.37*sin(.05*j+p*.012)+2.22*m;
 float weave=cos(.91*p+1.54*j)*4+sin(2.27*p-1.12*j)*2.2;
 if(j>2641&&i>2970)return cornea((i-3500)*.061,(2686-j)*.157,grain);
 if(j>1620)return C{31,48,53}+grain*.17;
 C cloth=i>2890&&i<2930?C{95,114,135}:i>2960&&i<3080?C{15,21,29}:C{32,44,61};
 // Raincoat pocket flaps, stitch lines, name tape and centre placket.
 if(i>=3090){
   float x=abs(i-3584),y=j;
   float pocket=fade(108,115,x)*fade(321,313,x);
   float flap=y-647+.19*abs(x-216);
   cloth=cloth+(-14*g((x-92)/4)*g((y-475)/297)-18*g((x-12)/8)
     +pocket*(-25*g(flap/5)+12*g((flap+6)/4)-16*g((y-782)/4))
     +g((x-214)/111)*fade(536,544,y)*fade(568,563,y)*124
     +fade(84,76,x)*(-13*g((y-837)/362)+24*g((x-4)/2)*g((y-817)/326)));
   cloth=cloth+pocket*fade(630,656,y)*fade(792,780,y)*(-13*g((x-123)/5)-16*g((x-306)/6));
   for(float h:{827.f,1044.f,1261.f}){
    float r=hypot(float(i)-3558,h-y);
    cloth=mix(cloth,{19,24,29},fade(21,17,r))+g((r-16)/2)*31;
   }
 }
 // Rain held by the ripstop weave, with the highlights on one edge
 // of the bead only. The leather and woven shirt have less water.
 float dx=fmod(i+2.,20.)-10,dy=fmod(j+3.,21.)-10;
 float seed=rand2(i/20,j/21),radius=.92+2.9*seed;
 dx+=3.2*sin(seed*23);dy+=4.9*cos(seed*14);
 float bead=(dx*dx+.69*dy*dy)/(radius*radius);
 float gleam=seed>.74?(dy<0?-22:53)*g((bead-.86)/.29)+121*g((dx-.54)/.85)*g((dy+.74)/.95):0;
 return cloth*(1+.075*t)+weave+grain*.44+30*drops+gleam*(i<3120?.83:.17)+12*pow(fade(.08,.53,b),3);
}
static C image[H][W];
int main(){
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)image[y][x]=paint(x,y);
 printf("P6\n%d %d\n255\n",W,H);
 for(auto &line:image)for(C c:line)for(float f:{c.r,c.g,c.b})putchar(int(clamp(f,0.f,255.f)));
}
