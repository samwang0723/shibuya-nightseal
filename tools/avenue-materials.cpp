// Use 8K spherical photos and native surface scans for material bakes.
#include <algorithm>
#include <string>
#include <random>
#include <cstdio>
#include <cassert>
#include <cmath>
#include <vector>
using namespace std;
using U=unsigned char;
float sat(float t){return clamp(t,0.f,1.f);}
U val(float t){return clamp(t,0.f,255.f);}
struct Px{U r=0,g=0,b=0,a=0;};
struct Image{
 int w,h; vector<Px> p;
 Image(int w=4096,int h=4096):w(w),h(h),p(w*h){}
 Px &operator()(int x,int y){return p[y*w+x];}
 void load(string name){
  auto f=popen(("magick "+name+" -depth 8 rgba:-").c_str(),"r");
  assert(fread(p.data(),4,w*h,f)==size_t(w*h));assert(!pclose(f));
 }
 void save(string name,int q=94){
  auto f=popen(("magick -size "+to_string(w)+"x"+to_string(h)+" -depth 8 rgba:- -quality "+to_string(q)+" "+name+".webp").c_str(),"w");
  assert(fwrite(p.data(),4,w*h,f)==size_t(w*h));assert(!pclose(f));
 }
 void quarter(Image &img,int x,int y){
  for(int j=0;j<2048;j++)for(int i=0;i<2048;i++){
   int s=0,r=0,g=0,b=0;
   for(int k=0;k<4;k++){auto c=img(i*2+k%2,j*2+k/2);if(c.a>=108){r+=c.r;g+=c.g;b+=c.b;s++;}}
   if(s>0)(*this)(x+i,y+j)={(U)(r/s),(U)(g/s),(U)(b/s),255};
  }
 }
};
mt19937 seed(7003);
float rnd(){return seed()/4294967296.f;}
void shops(){
 Image output;
 string tag[]={"comfy_cafe","decor_shop","warm_restaurant_night","newman_lobby"};
 float pan[]={.751,.129,.492,.752};
 for(int k=0;k<4;k++){
  Image src(8192,4096);src.load(tag[k]+".jpg");Image window(4096,2160);
  for(int y=0;y<2160;y++)for(int x=0;x<4096;x++){
   float u=(x-2048)/1110.f,v=(y-1230)/1110.f;
   int a=(int)(8192*(pan[k]+atanf(u)/6.2831853f)+8192)%8192;
   int b=(int)(4096*(.5+atanf(v/sqrtf(1+u*u))/3.1415926));
   auto c=src(a,b);
   float light=(1.22+.1*cosf(u*8+k*3))*(1-.117*u*u)*(.84+.16*sat(1-abs(v)));
   if(k==2)light*=.89;
   auto l=[&](float q,float warmth){return val(255*(1-exp(-powf(q/198.f,1.76f)*1.89*warmth*light))+3);};
   auto p=Px{l(c.r,1.15),l(c.g,.95),l(c.b,.79),255};
   window(x,y)=p;
   if(y%2==0&&y>=56&&y<2104)output(x,1024*k+(y-56)/2)=p;
  }
  window.save("interior-"+to_string(k),92);
 }
 output.save("showcase");
}
void paving(){
 Image slab,norm,rough;
 slab.load("concrete_pavement_03-Diffuse.jpg");norm.load("concrete_pavement_03-nor_gl.jpg");
 rough.load("concrete_pavement_03-Rough.jpg");
 for(int i=0;i<4096*4096;i++){
  auto c=slab.p[i],n=norm.p[i];
  float l=(c.r*.43+c.g*.41+c.b*.16)*1.36+(n.g-n.r)*.32;
  float m=rough.p[i].r;
  slab.p[i]={val(l*.87),val(l*.94),val(l*1.06+3+(m-132)*.62)};
  slab.p[i].a=255;
 }
 slab.save("paving",93);
}
void bark(Image &page){
 Image tree,n,ao;
 tree.load("japanese_zelkova_bark-Diffuse.jpg");n.load("japanese_zelkova_bark-nor_gl.jpg");
 ao.load("japanese_zelkova_bark-arm.jpg");
 for(int i=0;i<4096*4096;i++){
  Px &p=tree.p[i];auto v=n.p[i];
  float c=min(1.36f,.82f+(v.g-v.r)/199.f)*(.23f+.79f*ao.p[i].r/255);
  p={val(p.r*c),val(p.g*c*1.01),val(p.b*c*1.027),255};
 }
 tree.save("bark");page.quarter(tree,0,2048);
}
void grove();
int main(int argc,char**argv){
 string mode=argv[1];
 if(mode=="shop")shops();
 if(mode=="pave")paving();
 if(mode=="tree")grove();
}
struct Plant{
 Image out,leaf,alpha;
 void line(float x,float y,float x1,float y1,float r,float t,float light){
  int n=int(hypot(x1-x,y1-y))+1;
  for(int j=0;j<=n;j++){
   float f=j/float(n),s=r+(t-r)*f;
   int u=x+(x1-x)*f,v=y+(y1-y)*f;
   for(int b=max(0,int(v-s));b<=min(4095,int(v+s));b++)
    for(int a=max(0,int(u-s));a<=min(4095,int(u+s));a++){
     if((b-v)*(b-v)+(a-u)*(a-u)>s*s)continue;
     float l=light*(.9f+.27f*(a-u)/s+.17f*rnd());
     out(a,b)={val(l*81),val(l*73),val(l*54),255};
    }
  }
 }
 void blade(float x,float y,float angle,float len,float bright){
  float a=cosf(angle),b=sinf(angle),wide=len*(.27+.46*rnd());
  const float pin[][5]={{.245,.352,.30,.036,.172},{.637,.336,.644,.014,.15},{.422,.69,.408,.398,.135}};
  auto p=pin[int(rnd()*3)];float du=p[2]-p[0],dv=p[3]-p[1],r=p[4]/hypot(du,dv);
  int rad=len*1.18;float glint=pow(rnd(),5)*bright;
  for(int j=max(0,int(y-rad));j<=min(4095,int(y+rad));j++)for(int i=max(0,int(x-rad));i<=min(4095,int(x+rad));i++){
   float u=((i-x)*a+(j-y)*b)/len,v=(-(i-x)*b+(j-y)*a)/wide;
   if(u<0||u>1||abs(v)>.99)continue;
   int l=(p[0]+du*u-dv*v*r)*4096,m=(p[1]+dv*u+du*v*r)*4096;
   if(unsigned(l)>4095||unsigned(m)>4095||alpha(l,m).r<123)continue;
   auto c=leaf(l,m);
   float k=bright*(.68f+.3f*u+.19f*v),sh=glint*78*max(0.f,1-abs(v-.16f)*3.2f);
   out(i,j)={val(c.r*.67*k+sh*.76),val(c.g*.91*k+sh),val(c.b*.91*k+sh*1.16),255};
  }
 }
 void branch(float x,float y,float angle,float len,int degree,float br){
  float u=x+cosf(angle)*len,v=y+sinf(angle)*len;
  float r=1.67*powf(1.78f,degree);line(x,y,u,v,r,r*.58,br);
  if(degree>0){
   for(int j=-1;j<=1;j++)branch(u,v,angle+j*(.55+.57*rnd())+.22*(rnd()-.5),len*(.51+.32*rnd()),degree-1,br*(.71+.6*rnd()));
  }else{
   for(int j=0;j<8;j++){
    float t=.13+.13*j;
    blade(x+(u-x)*t,y+(v-y)*t,angle+(j%2?-1:1)*(.48+rnd()*1.32),76+104*rnd(),br*(.6+.72*rnd()));
   }
  }
 }
 void draw(Image &page){
  leaf.load("shrub_01-Diffuse.jpg");alpha.load("shrub_01-Alpha.jpg");
  // Four transparent sprays with a common stem pivot. Leave air between
  // leaflets, since each twig is seen against several others from below.
  for(int k=0;k<4;k++){
   fill(out.p.begin(),out.p.end(),Px{});
   for(int j=-1;j<=1;j++)
    branch(2048,4020,-1.57+(.38+.04*k)*j,950+195*rnd(),k==3?3:4,.68+.28*rnd());
   if(k==1)out.save("bough",93);
   for(int y=0;y<1024;y++)for(int x=0;x<1024;x++){
    int r=0,g=0,b=0,n=0;
    for(int j=0;j<16;j++){
     Px c=out(4*x+j%4,4*y+j/4);
     if(c.a){r+=c.r;g+=c.g;b+=c.b;n++;}
    }
    if(n>=5)page(x+1024*(k%2),y+1024*(k/2))={val(r/n),val(g/n),val(b/n),255};
   }
  }
  fill(out.p.begin(),out.p.end(),Px{});
  for(int j=0;j<300;j++){
   float x=315+3440*rnd(),y=3790-2770*rnd()+powf((x-2050)/1750,2)*306;
   branch(x,y,-1.57+(rnd()-.5)*.9,191+134*rnd(),2,(1.38-y*.000237)*(.51+.88*rnd()));
  }
  out.save("azalea",93);page.quarter(out,2048,0);
 }
};
void grove(){
 Image page,flags;flags.load("banner.png");page.quarter(flags,2048,2048);
 bark(page);Plant p;p.draw(page);page.save("grove",93);
}
