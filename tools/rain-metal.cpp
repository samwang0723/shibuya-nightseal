// Weathered blue-black lacquer, scratched edge trim, flash and smoke sprites.
#include "airbrush.h"
#include <vector>
int main(){
 const int h=2160;
 std::vector<unsigned char> pixels(W*h*3);
 #pragma omp parallel for
 for(int y=0;y<h;y++)for(int x=0;x<W;x++){
  float u=x/4096.f,v=y/1080.f;
  C c;
  if(y<1080){
   float n=noise(x*.004,y*.004),fine=noise(.3*x,.32*y),brush=noise(.013*x,.38*y);
   float q=.37f+.46*brush+.14*fine+.47*n;
   float a=fmodf(y*.176f,1.f);
   float edge=expf(-min(y,1080-y)/23.f);
   float X=x*.057,Y=y*.057;
   float r=rand2(X,Y),d=hypotf(X-int(X)-.5f,Y-int(Y)-.5f);
   float drops=r>.87?g((d-.184f)/.068f)*(Y-int(Y)-.52f)*185:0;
   c=C{40,48,57}*q+(14*(a-.5f)+edge*102*(.5f+fine)+drops+43*powf(brush,31));
  }else{
   float X=(x%1080-540)/540.f,Y=(y-1620)/540.f,t=atan2f(Y,X),r=hypotf(X,Y);
   float f=0;
   for(int k=0;k<6;k++)f+=ldexpf(noise(ldexpf(X,k+2),ldexpf(Y,k+2))-.5,-k);
   if(x<1080){
    float rays=powf(.5f+.5f*cosf(7*t+.9f*sinf(11*t)),4.f);
    float ray=(.164+.32*rays+.057*cosf(t*19)+.091*f);
    float core=2.2f*expf(-sq(r/.16f));
    float haze=expf(-r*4.46f);
    float burst=2.48f*sat(.81f+.93f*f)*expf(-sq(r/ray));
    c=(C{255,107,24}*(burst+haze)+C{255,236,193}*core)*fade(1,.74,r);
   }else if(x<2160){
    float smoke=fade(1,.18,r)*(.45f+.78f*f+.35*g(f/.121f));
    c=C{185,197,209}*smoke;
   }else{
    float w=expf(-abs(x-3128)/427.f)*expf(-abs(y-1620)/15.f);
    c=C{255,194,112}*w;
   }
  }
  int k=(x+y*W)*3;
  for(auto val:{c.r,c.g,c.b})pixels[k++]=clamp(val,0.f,255.f);
 }
 fwrite(pixels.data(),1,pixels.size(),stdout);
}
