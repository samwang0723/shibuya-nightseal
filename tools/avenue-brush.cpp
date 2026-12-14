// Draw the asphalt-side paving, bark, leaves and enamel directly in the 4k
// UV domain. No bitmap reference is read. Distances are in master texels.
#include "airbrush.h"
static unsigned char canvas[W][W][3];
float field(float u,float v){
 return noise(u,v)*.48+noise(2.11*u,2.11*v)*.237+noise(u*4.3,v*4.3)*.155+noise(9*u,9*v)*.128;
}
C bark(float x,float y,float grain){
 float t=x+37*field(.012*x,.006*y)+13*noise(x*.073,y*.018)+grain*.075;
 float d=field(.066*t,.0097*y);
 float fissure=fade(.28,.51,d);
 float edge=fade(.34,.72,noise(.12*t-.25,.032*y));
 float lichen=fade(.58,.79,field(.035*x,.032*y)+.099*noise(.46*x,.64*y));
 C c=mix({22,20,24},{102,78,56},fissure)+grain*.73;
 return mix(c+C{48,54,71}*edge*fissure*fade(.44,.82,d),C{113,116,77}+grain,lichen);
}
C stone(float x,float y,float grain){
 float yy=y/1364*12;int row=floor(yy);
 float xx=x/1364*6+.5*(row%2);
 float v=yy-row,u=xx-floor(xx),tile=rand2(floor(xx),row);
 float d=min(227*min(u,1-u),113*min(v,1-v))+.047f*grain;
 float n=field(.024*x,.023*y),layer=field(.004*x,.006*y);
 float water=fade(.4,.66,.28*n+.72*layer);
 float fleck=fade(.58,.77,noise(.41*x,.36*y));
 float wet=pow(fade(.35,.96,n),3)*(.15+water)*124;
 float lips=43*g((d-2.25)/.78)*((v<.5)?.25:1);
 C slab=C{69,73,81}+grain*.87+31*fleck+21*(tile-.5)+27*(n-.5)+lips;
 slab=slab+C{.78,.91,1.08}*wet;
 return mix(C{22,23,27}+grain*.34,slab,fade(.4,2,d));
}
C leaf(float x,float y,float grain){
 float k=floor(x/256);x=fmod(x,256)/256;y/=280;
 float b=(y-.5)*2,t=x+.185*abs(b)+.029*sin(12*x);
 float vein=exp(-sq(29*(t*8-round(t*8))));
 float lobe=.69+.22*sin(3.14*x)-.24*b+.12*noise(x*29,y*17);
 return mix({45,87,42},{148,170,63},k*.18+.18*noise(x*5,y*7))*lobe+
  62*g(b*45)+34*vein+grain*.48+47*fade(.55,.86,noise(12*x,13*y));
}
C beads(float x,float y,C col,float amt){
 float k=floor(x/21),m=floor(y/23),r=rand2(k,m);
 if(r<.66)return col;
 float dx=x-21*k-6-8*rand2(m,k),dy=y-23*m-6-10*rand2(k+15,m);
 float h=(dx*dx+dy*dy*.64)/(1.14+44*sq(r-.66));
 return col+amt*((dy<0?-36:58)*g((h-.68)/.43)+93*g((dx-.55)/.71)*g((dy+1)/.95));
}
C paint(int x,int y,C col){
 float grain=(rand2(x,y)-.5)*48+(noise(.46*x,.28*y)-.5)*38+(noise(.19*x,.2*y)-.5)*29;
 if(y>=2732){
  if(x<1364)return stone(x,y-2732,grain);
  if(x<2048)return bark(x-1364,y-2732,grain);
  if(y<3012){
   if(x<3072)return leaf(x-2048,y-2732,grain);
   return beads(x,y,C{24,31,42}+grain*.32+97*g((y-2794+grain*.08)/16)+22*g((y-2960)/36),1);
  }
  return beads(x,y,col+grain*.124,.43);
 }
 if(y<1344&&x<3040){
  float a=noise(.13*x,.163*y),b=noise(.004*x,.03*y);
  return beads(x,y,col*(.962+.072*b)+grain*.125+6*a,.23);
 }
 return col;
}
int main(){
 if(fread(canvas,1,sizeof canvas,stdin)!=sizeof canvas)return 1;
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){
  auto &i=canvas[y][x]; C c=paint(x,y,{float(i[0]),float(i[1]),float(i[2])});
  int k=0;for(float f:{c.r,c.g,c.b})i[k++]=int(clamp(f,0.f,255.f));
 }
 fwrite(canvas,1,sizeof canvas,stdout);
}
