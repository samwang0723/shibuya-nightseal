#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
using namespace std;
struct C{
 float r,g,b;
 C operator*(float v) const{return {r*v,g*v,b*v};}
 C operator+(C q)const{return {r+q.r,g+q.g,b+q.b};}
 C operator+(float v)const{return {r+v,g+v,b+v};}
};
float sat(float t){return clamp(t,0.f,1.f);}
float ease(float t){t=sat(t);return t*t*(3-2*t);}
float sq(float t){return t*t;}
float g(float t){return expf(-t*t);}
float fade(float a,float b,float v){return ease((v-a)/(b-a));}
float rand2(int x,int y){
 uint32_t h=x*0x625faa37u+y*0xaaa413d9u;
 h^=h>>13;h*=0x8da6b343u;h^=h>>15;h*=0xd8163841u;h^=h>>16;
 return (h>>8)*0x1p-24f;
}
float noise(float x,float y){
 int i=floor(x),j=floor(y);float a=ease(x-i),b=ease(y-j);
 return ((1-a)*rand2(i,j)+a*rand2(i+1,j))*(1-b)+((1-a)*rand2(i,j+1)+a*rand2(i+1,j+1))*b;
}
C mix(C a,C b,float t){t=sat(t);return a*(1-t)+b*t;}
constexpr int W=4096,H=2732;
