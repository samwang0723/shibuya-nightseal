// Original evacuation train miniature. Metres, +Z along the gangway.
// Rendered directly at UHD. No input frames, textures or bitmap assets.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>
using namespace std;
using F=float;
constexpr int W=3840,H=2160,TOP=250;
constexpr F Pi=3.14159265f;
struct V{
 F x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(F a)const{return {x*a,y*a,z*a};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 F dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V dir()const{return *this*(1.f/sqrtf(dot(*this)+1.e-16f));}
};
F sq(F t){return t*t;}
F clamp1(F x){return clamp(x,0.f,1.f);}
F smooth(F x){x=clamp1(x);return sq(x)*(3-2*x);}
V white={1,1,1},X={1,0,0},Y={0,1,0},Z={0,0,1};
V steel={69,80,82},coal={15,21,24},rubber={8,16,19},ivory={166,157,137},wall={128,137,127},seat={123,45,53};
V cam,viewAxis,right,up,buffer[H][W];
F depth[H][W],focal,t,power,red,torch;
unsigned char bytes[H][W][3];
struct Node{V p,c;};
Node point(V p,V c){
 V a=p-cam;F d=a.dot(viewAxis);
 if(d<.022)return {{0,0,-1},c};
 return {{W*.5f+focal*a.dot(right)/d,H*.5f-focal*a.dot(up)/d,1/d},c};
}
void tri(Node a,Node b,Node c){
 if(min({a.p.z,b.p.z,c.p.z})<0)return;
 V l=b.p-a.p,r=c.p-a.p;F det=l.x*r.y-l.y*r.x;if(fabs(det)<.001)return;
 F inv=1/det;
 int x0=max(0,(int)floor(min({a.p.x,b.p.x,c.p.x}))),x1=min(W-1,(int)ceil(max({a.p.x,b.p.x,c.p.x})));
 int y0=max(TOP,(int)floor(min({a.p.y,b.p.y,c.p.y}))),y1=min(H-TOP-1,(int)ceil(max({a.p.y,b.p.y,c.p.y})));
 if(x0>x1||y0>y1)return;
 V dc=b.c-a.c,de=c.c-a.c;
 for(int y=y0;y<=y1;y++){
  F j=y-a.p.y;
  for(int x=x0;x<=x1;x++){
   F i=x-a.p.x,u=(i*r.y-j*r.x)*inv,v=(l.x*j-l.y*i)*inv;
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   F z=a.p.z+u*l.z+v*r.z;
   if(z>depth[y][x]){depth[y][x]=z;buffer[y][x]=a.c+dc*u+de*v;}
  }
 }
}
void quad(Node a,Node b,Node c,Node d){tri(a,b,c);tri(a,c,d);}
V light(V p,V n,V base,F gloss=0){
 V eye=(cam-p).dir(),r=n*(2*n.dot(eye))-eye;
 F warm=power*(.83+.14*cosf(p.z*2.9f)+.054*cosf(p.z*6.2f)),frac=fabs(p.x);
 F exposure=(.56+.24*n.y+.1*abs(n.x))*(.88+.1*cosf(6.28*p.y/2.4));
 F s=clamp1(1-abs(n.dot(eye)));
 F glint=(powf(max(0.f,r.y*.97f+abs(r.x)*.24f),45)*1.48+powf(max(0.f,r.y),85)*1.84+powf(s,5)*.51)*gloss;
 V indoor=base*(exposure+.11)+white*(glint*130);
 F amber=red*(.1+.9/(1+sq((p.z-8.15f)*.69f)+sq((p.y-2.0f)*.9)));
 return indoor*(V{.88,.967,1.03}*warm+V{.044,.117,.159}*(.88-.36*power)+V{1.24,.096,.027}*amber);
}
void panel(V p,V w,V h,V base,F k=1,bool emissive=false){
 V n=w.cross(h).dir();if(n.dot(cam-p)<0)n=n*-1;
 auto a=[&](F x,F y){V pt=p+w*x+h*y;return point(pt,emissive?base:light(pt,n,base)*k);};
 quad(a(-.5,-.5),a(-.5,.5),a(.5,.5),a(.5,-.5));
}
void rod(V a,V b,F rad,V base,F gloss=.64,int steps=18){
 V d=(b-a).dir(),u=d.cross(abs(d.x)<.9f?X:Y).dir(),v=d.cross(u);
 Node last{},prev{};
 for(int i=0;i<=steps;i++){
  F q=Pi*2*i/steps;V n=u*cosf(q)+v*sinf(q);V p=a+n*rad,e=b+n*rad;
  Node x=point(p,light(p,n,base,gloss)),y=point(e,light(e,n,base,gloss));
  if(i)quad(last,prev,y,x);
  last=x;prev=y;
 }
}
void grip(V o,int i,int side){
 F dt=max(0.f,t-2.04f),ang=.024*sin(4*t+i*.37)+.56*sin(dt*(5.46+.032*i))*exp(-dt*.57);
 F yaw=.2*cos(1.22*t+.12*i)+side*.48+.39*sin(dt*4+i*.21)*exp(-dt*.67);
 V A={0,-cosf(ang),sinf(ang)},B=X*cosf(yaw)+V{0,sinf(ang),cosf(ang)}*sinf(yaw);
 V C=A.cross(B).dir();
 // Flexible webbing with a pressed seam and two metal studs.
 panel(o+A*.094,B*.037,A*.188,{89,85,76});
 for(int j:{-1,1})rod(o+B*(j*.018),o+B*(j*.018)+A*.18,.002,{130,119,92},.13,7);
 for(F r:{.046f,.133f}){
  V p=o+A*r;rod(p-C*.004,p+C*.004,.006,steel,1);
 }
 rod(o+B*(-.023),o+B*.023,.023,coal);
 V top=o+A*.173;
 // A seamless rounded triangular handle swept on three quadratic corners.
 V corners[]={top,top+A*.129+B*.072,top+A*.129-B*.072,top};
 auto mix=[](V a,V b,F r){return a+(b-a)*r;};
 vector<V> path;
 for(int j=0;j<3;j++){
  V p=corners[j],before=mix(p,corners[(j+2)%3],.26),after=mix(p,corners[j+1],.26);
  for(int k=0;k<=9;k++){
   F q=k/9.f;path.push_back(mix(mix(before,p,q),mix(p,after,q),q));
  }
 }
 Node rings[2][25];int count=path.size();
 for(int j=0;j<=count;j++){
  V loc=path[j%count],n=(path[(j+1)%count]-path[(j+count-1)%count]).dir().cross(C).dir();
  for(int k=0;k<=24;k++){
   F a=Pi*2*k/24;V v=n*cosf(a)+C*sinf(a),p=loc+v*.0122;
   auto& ring=rings[j%2];auto& prev=rings[1-j%2];
   ring[k]=point(p,light(p,v,ivory,.37));
   if(j&&k)quad(ring[k-1],ring[k],prev[k],prev[k-1]);
  }
 }
}
void draw(){
 F dt=max(0.f,t-2.04f),shake=dt?exp(-dt*2.4):0;
 power=1-smooth((t-3.45)*9);red=smooth((t-4.07)*1.8);
 torch=smooth((t-6.22)*6);
 V aim;
 if(t<3.58){
  cam={-.415f+.052f*sinf(t*.87f),1.736f+.011f*sinf(t*3),.044f+t*.146f};
  aim={-.821f,1.953f,1.468f+t*.086f};
  focal=3360;
 }else{
  cam={.062f*cosf(t*1.5f),1.50f+.015f*sinf(t*2),.373f+.085f*(t-4)};
  aim={-.16f+.08f*sinf(t*1.7f),1.24f+.074f*sinf(t*1.58f),7.67f};
  focal=2510+68*(t-4);
 }
 cam=cam+V{.024f*sinf(dt*19),-.038f*sinf(dt*22),.183f*sinf(dt*6)}*shake;
 viewAxis=(aim-cam).dir();right=Y.cross(viewAxis).dir();
 right=(right+Y*(.007f*sinf(t*3)+.059f*shake*sinf(dt*11))).dir();up=viewAxis.cross(right);
 fill_n(&depth[0][0],W*H,0.f);fill_n(&buffer[0][0],W*H,V{3,6,8});
 auto sidewall=[](int side,F x,F y,F z,F w,F h,V c,F k=1,bool emit=false){panel({x*side,y,z},Z*w,Y*h,c,k,emit);};
 auto front=[](F x,F y,F z,F w,F h,V c,F k=1,bool emit=false){panel({x,y,z},X*w,Y*h,c,k,emit);};
 for(int i=-3;i<18;i++){
  F z=i*.57+.285;
  panel({0,0,z},X*3,Z*.571,{78,77,70});
  panel({0,2.39,z},X*3,Z*.571,wall);
  for(int d:{-1,1}){
   sidewall(d,1.407,1.18,z,.571,2.48,wall);
   panel({d*.574f,2.364f,z},X*.26,Z*.57,coal);
   panel({d*.574f,2.35f,z},X*.183,Z*.556,V{396,391,312}*power+V{7,13,17},1,true);
   for(int j=0;j<6;j++)panel({d*(.038f+j*.029f),2.38f,z},X*.014,Z*.557,rubber);
   if(i%3==0)rod({d*.734f,2.38f,z},{d*.734f,2.175f,z},.015,steel);
   if(i<1||i>=14)continue;
   grip({d*.734f,2.182f,z},i,d);
  }
 }
 for(int d:{-1,1}){
  for(int j=0;j<4;j++){
   F z=.52+2.29*j;
   for(int k=0;k<4;k++){
    F y=.46+k*.013;
    panel({1.137f*d,y,z},X*(.46-.03*k),Z*2.24,seat,.69+k*.12);
   }
   sidewall(d,.894,.236,z,2.27,.423,coal);
   sidewall(d,.886,.416,z,2.26,.096,seat);
   sidewall(d,1.337,.77,z,2.25,.56,seat);
   for(int k=0;k<6;k++)sidewall(d,1.326,.77,z+(k-2.5)*.362,.007,.54,seat,.32);
   for(int k=0;k<4;k++){
    F w=2.215-k*.032,h=.832-k*.032;
    sidewall(d,1.397-k*.009,1.458,z,w,h,k==0?steel:k==1?ivory:k==2?coal:V{8,18,24});
   }
   F dlight=fmodf(z+min(2.68f,t)*6.4f,5.f);
   if(dlight<1.84)sidewall(d,1.358,1.531,z+dlight-.92,.147,.54,V{46,88,118}*(1-smooth(t-1.72)),1,true);
   sidewall(d,1.36,1.715,z,1.91,.026,V{72,74,65}*power,1,true);
   sidewall(d,1.36,1.67,z,1.87,.009,V{35,38,41}*power,1,true);
   F s=z+1.146;
   for(int g=0;g<3;g++){
    sidewall(d,1.348,1.215+g*.012,z,1.93,.002,V{29,40,49}*power,1,true);
    sidewall(d,1.345,1.603,z-.66+g*.68,.011,.54,V{24,29,28}*power,1,true);
   }
   sidewall(d,1.34,1.385,z+.78,.233,.117,ivory);
   sidewall(d,1.335,1.417,z+.78,.21,.024,seat);
   for(int m=0;m<3;m++)sidewall(d,1.33,1.39-.016*m,z+.78,.18-.028*m,.006,coal);
   rod({d*.897f,.0f,s},{d*.897f,2.13f,s},.016,steel,1.3);
   rod({d*.897f,.80f,s},{d*1.353f,.80f,s},.013,steel,1);
   for(int k=0;k<3;k++){
    F v=z+.73*(k-1);sidewall(d,1.385,2.125,v,.66,.324,coal);
    sidewall(d,1.376,2.125,v,.634,.30,k%2?V{41,77,87}:V{147,55,39});
    sidewall(d,1.371,2.076,v,.62,.129,{185,185,160});
    for(int h=0;h<8;h++){
     sidewall(d,1.366,2.056+.007*(h%3),v-.25+.07*h,.032,.059,k%2?steel:seat);
     sidewall(d,1.366,2.1,v-.25+.07*h,.054,.015,coal);
    }
    for(int h=0;h<5;h++)sidewall(d,1.369,2.14+h*.02,v,.45-.023*h,.009,ivory);
   }
  }
  for(int j=-2;j<10;j++){
   F z=j;
   for(int k=0;k<5;k++)rod({d*(.925f+.087f*k),2.07f,z},{d*(.925f+.087f*k),2.07f,z+1},.01,steel,1.3,10);
   rod({d*.734f,2.182f,z},{d*.734f,2.182f,z+1},.018,steel,1.6);
   rod({d*.883f,2.067f,z},{d*1.4f,2.067f,z},.013,steel);
   rod({d*.899f,2.07f,z},{d*.899f,2.07f,z+1},.018,steel,1.3);
   for(int k=0;k<3;k++)panel({d*(.75f+.06f*k),.012f,z+.5f},X*.017,Z*1.01,coal);
  }
 }
 front(0,1.2,8.763,3,2.45,wall);
 for(int i=0;i<5;i++)front(0,1.063f,8.75-.013*i,1.21-.044*i,2.207-.03*i,i%2?steel:coal);
 front(0,1.06,8.68,.96,2.1,{117,123,115});
 front(0,1.456,8.65,.77,1.12,rubber);
 front(0,1.453,8.64,.71,1.06,{10,18,24});
 front(0,1.86,8.63,.121,.018,V{223,162,92}*power+V{91,6,2}*red,1,true);
 front(0,1.53,8.629,.05,.176,{16,30,36});
 for(int d:{-1,1}){
  front(d*.943,1.43,8.731,.5,1.12,coal);front(d*.943,1.43,8.712,.445,1.04,steel);
  front(d*.943,1.43,8.701,.41,.97,{11,22,26});
  for(int j=0;j<14;j++)front(d*.981,.354+j*.025,8.715,.44,.012,coal);
  rod({d*.595f,.06f,8.54f},{d*.595f,2.09f,8.54f},.016,steel);
 }
 front(-.747,2.117,8.64,.186,.163,coal);
 front(-.75,2.17,8.63,.131,.017,ivory);
 for(int g=0;g<2;g++){
  front(-.69,2.112+g*.042,8.63,.016,.051,ivory);
  front(-.808,2.112+g*.042,8.63,.016,.051,ivory);
  front(-.75,2.061+g*.054,8.63,.13,.015,ivory);
 }
 for(int j=0;j<8;j++)front(0,2.196+.012*j,8.718,.48,.006,steel);
 front(-.176,1.17,8.61,.303,.108,ivory);front(-.176,1.199,8.59,.29,.028,seat);
 for(int j=0;j<3;j++)front(-.176,1.172-.014*j,8.58,.242-j*.026,.006,coal);
 rod({.376,1.13,8.573},{.376,.84,8.573},.019,steel);
 front(.744,2.12,8.682,.2,.13,coal);
 front(.744,2.12,8.645,.162,.087,V{590,58,11}*red+V{97,34,19}*power,1,true);
}
constexpr int R=16;
V gl[H/R][W/R],temp[H/R][W/R];
void printframe(int frame){
 for(int y=0;y<H/R;y++)for(int x=0;x<W/R;x++){
  V sum={};
  for(int j=0;j<R;j++)for(int i=0;i<R;i++){
   V c=buffer[y*R+j][x*R+i];
   sum=sum+c*clamp1((c.x+c.y+c.z-380)*.003);
  }
  gl[y][x]=sum*(.32/(R*R));
 }
 for(int pass=0;pass<2;pass++){
  for(int y=0;y<H/R;y++)for(int x=0;x<W/R;x++){
   V b={};for(int j=-4;j<=4;j++)b=b+gl[y][clamp(x+j,0,W/R-1)];temp[y][x]=b*(1.f/9);
  }
  for(int y=0;y<H/R;y++)for(int x=0;x<W/R;x++){
   V b={};for(int j=-3;j<=3;j++)b=b+temp[clamp(y+j,0,H/R-1)][x];gl[y][x]=b*(1.f/7);
  }
 }
 F fade=smooth(t*2.8)*smooth((9.5-t)*2);
 F fx=.412+.12*sin(t*2.033),fy=.539+.103*cos(t*3.62);
 #pragma omp parallel for num_threads(5)
 for(int j=TOP;j<H-TOP;j++){
  uint32_t rng=2027u*j+1013u*frame;
  F y=j*1.f/H,d=sq(y-.5f);int b=j/R;F w=(j%R)/F(R);
  for(int i=0;i<W;i++){
   F x=i*1.f/W,dist=sq(x-.5f)*1.65f+d*1.9f;
   V c=buffer[j][i];int a=min(i/R,W/R-2);F u=i/F(R)-a;
   V blur=(gl[b][a]*(1-u)+gl[b][a+1]*u)*(1-w)+(gl[b+1][a]*(1-u)+gl[b+1][a+1]*u)*w;
   F beam=sq((x-fx)*6.3)+sq((y-fy)*3.7);
   F spot=torch*(1.3f/(1+sq(beam))+.89f/(1+2*beam));
   V base=V{5,9,12}+c+blur;
   F luminance=c.x*.32+c.y*.45+c.z*.23;
   base=base+V{.71,1.57,2.16}*((luminance+9)*spot);
   if(t<3.58){
    F glint=.5+.5*cosf(t*13);
    base=base+V{21,70,86}*((.3+.7*glint)*expf(-sq((x-.25)/.33)-sq((y-.62)/.36)))
       +V{154,74,32}*(expf(-sq((x+.11f-.12f*glint)/.19f)-sq((y-.19f)/.28f)));
   }
   if(t>3.5){
    F lamp=sq((x-.565)*23)+sq((y-.387)*13);
    base=base+V{118,13,3}*(red/(1+lamp*1.69));
   }
   rng=rng*1664525u+1013904223u;
   F grain=((rng>>17)*(1.f/32768)-.5f)*6;
   V f=base*(1.03f-.94f*dist)+white*grain;
   auto tone=[&](F k){return int(clamp((k>200?200+55*(k-200)/(k-145):k)*fade,0.f,255.f));};
   bytes[j][i][0]=tone(f.x);bytes[j][i][1]=tone(f.y);bytes[j][i][2]=tone(f.z);
  }
 }
 fwrite(bytes,1,sizeof bytes,stdout);
}
int main(int argc,char**argv){
 for(int n=argc>1?atoi(argv[1]):0;n<(argc>2?atoi(argv[2]):228);n++){
  t=n/24.f;draw();printframe(n);if(n%24==0)fprintf(stderr,"Frame %d\n",n);
 }
}
