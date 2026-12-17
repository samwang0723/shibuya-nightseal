// Direct colour bake in the same millimetre chart as face-detail.py.
// The old body scan is sampled only around the transition to ears, hair
// and neck. Facial features are evaluated analytically at each new texel.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
constexpr int N=4096;
struct Colour {
    float r,g,b;
    Colour operator+(Colour v) const {return {r+v.r,g+v.g,b+v.b};}
    Colour operator*(float f) const {return {r*f,g*f,b*f};}
};
Colour mix(Colour a,Colour b,float t){return a*(1-t)+b*t;}
float sq(float x){return x*x;}
float sat(float x){return min(1.f,max(0.f,x));}
float ease(float x){x=sat(x);return x*x*(3-2*x);}
float gauss(float x){return abs(x)>3.8f?0.f:expf(-x*x);}
float hill(float x,float y){return gauss(x)*gauss(y);}
float hash2d(int x,int y){
    uint32_t a=0x9e3779b1u*x+0x78ab341du*y;
    a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;
    return float(a>>8)/16777216.f;
}
float noise(float x,float y) {
    int i=floorf(x),j=floorf(y);
    float u=ease(x-i),v=ease(y-j);
    return ((1-u)*hash2d(i,j)+u*hash2d(i+1,j))*(1-v)+
           ((1-u)*hash2d(i,j+1)+u*hash2d(i+1,j+1))*v-.5f;
}
float follicle(float x,float y,float size){
    int i=floorf(x/size),j=floorf(y/size);
    float dx=x/size-(i+.21f+.58f*hash2d(i,j));
    float dy=y/size-(j+.21f+.58f*hash2d(j+311,i));
    return hill(dx/.154f,dy/.17f)*hash2d(i+21,j);
}
Colour skin(float x,float y,bool old){
    float a=abs(x),d=a-(old?36:33),e=y-(old?77:67);
    const float low=noise(x*.12f,y*.12f),mid=noise(x*.69f,y*.69f);
    float fine=noise(x*4,y*4),grain=noise(x*12,y*12);
    float pores=follicle(x,y,.39f);
    auto spot=[&](float u,float v,float w,float h){return hill((a-u)/w,(y-v)/h);};
    Colour c=old?Colour{207,154,125}:Colour{214,171,148};
    c=c+Colour{1.f,.95f,.91f}*((old?15:9)*low+11*mid+14*fine+13*grain-(old?38:28)*pores);
    c=c+Colour{3,-12,-9}*(spot(40,42,23,19)+.7f*spot(0,34,16,9));
    c=c+Colour{9,7,4}*(spot(1,84,9,36)+spot(0,31,8,5)+spot(0,-18,18,8));
    c=c+Colour{-21,-26,-23}*(spot(33,73,31,17)+.42f*spot(45,95,23,9));
    // Nasal ala, philtrum, nostril and nasolabial fold.
    float nx=old?18.4f:12.5f, nose=old?30.f:29.f;
    float side=a-nx-4+sq((y-nose)/5.8f);
    float groove=(old?38:29)-.58f*y+.004f*y*y;
    c=c+Colour{-22,-24,-22}*(spot(nx+1,44,7,21)+spot(0,22,14,4));
    c=c+Colour{15,11,10}*spot(0,49,6,22);
    c=c+Colour{-25,-17,-16}*(spot(24,63,11,5)+.37f*spot(0,13,11,6));
    c=c+Colour{-37,-38,-35}*((old?.97f:.24f)*spot(groove,11,2.2f,19)+.49f*hill(side/1.45f,(y-nose)/9));
    c=c+Colour{-21,-24,-25}*(spot(nx-2,24,8,3)+spot(0,22,10,2.8f)+.53f*spot(0,14,3.7f,5.8f));
    float slit=y-24.8f-.21f*(a-nx+3)+.039f*sq(a-nx+2);
    c=mix(c,{67,35,27},.83f*hill((a-nx+2.4f)/(old?5.7f:3.65f),slit/1.28f));
    c=c+Colour{12,10,7}*(spot(nx,30,5,3)+spot(4,13,1.4f,5));
    if(old){
        // Age spots and the close-shaven salt-and-pepper beard.
        c=c+Colour{-29,-27,-23}*(spot(groove+7,11,4,22)-.55f*spot(groove+4,10,4,23));
        c=c+Colour{-24,-20,-18}*spot(40+.25f*y,-3,2.6f,11);
        c=c+Colour{-25,-22,-18}*spot(27,44,20,11);
        c=c+Colour{12,9,7}*spot(43,49,17,12);
        float pigment=ease((noise(x*.31f,y*.31f)+mid*.28f-.21f)*6);
        c=c+Colour{-21,-22,-19}*(pigment*(spot(56,52,24,23)+.6f*spot(47,104,37,30)));
        float beard=spot(17,12-sq(a/10)*.38f,22,6)+.64f*spot(7,-23,32,12);
        c=c+Colour{-37,-22,-13}*beard+Colour{-81,-74,-69}*(beard*follicle(x+.15f*y,y*.55f,.51f));
        for(int i=0;i<3;i++){
            float w=y-113-i*7-.0023f*x*x-1.45f*noise(x*.039f,i*.8f)-.24f*mid;
            c=c+Colour{-19,-19,-17}*((gauss(w/.54f)-.54f*gauss((w-1)/.72f))*gauss(x/44));
        }
        c=c+Colour{-12,-15,-15}*spot(6+.018f*sq(y-94),97,1.1f,9);
        for(int i=0;i<4;i++){
            float q=d-14,dy=e+5+i*1.86f-(.32f-.19f*i)*q-.007f*q*q-.72f*mid;
            c=c+Colour{-30,-32,-26}*((gauss(dy/.41f)-.52f*gauss((dy+.75f)/.55f))*hill((q-6)/9,(e+5)/12));
        }
    } else {
        float dx=x-42.8f,dy=y-50.3f;
        c=mix(c,{46,26,23},.96f*ease((1.58f+mid*.34f-sqrtf(dx*dx+dy*dy))/.62f));
    }
    // Vermilion, independently curved corners, and lower lip highlight.
    float w=old?35:24,u=a/w,edge=ease((1.06f-u)*5);
    float ly=y-(old?2.4f:1.f)*u*u-.22f*mid-.42f*gauss((a-9)/5);
    float top=(old?4.6f:7.1f)*(1-.62f*u*u)+1.6f*gauss((a-7)/4)-.75f*gauss(a/2.8f);
    float bottom=(old?6.2f:8.3f)*(1-.83f*u*u);
    float coverage=edge*ease((top-ly+2)/3.8f)*ease((ly+bottom+1.5f)/3.4f);
    c=c+Colour{-27,-27,-23}*spot(0,-10,17,3.5f);
    float ridges=noise(x*3.4f+.06f*y,y*.28f);
    Colour lips=(old?Colour{185,111,90}:Colour{183,116,105})
        +Colour{1,1,1}*(17*ridges+11*grain+14*mid+23*gauss((ly+3.2f)/2.7f)-17*u);
    c=mix(c,lips,coverage);
    c=mix(c,{47,15,13},.62f*gauss(ly/.53f)*edge+.2f*gauss(ly/1.9f)*edge);
    c=c+Colour{-47,-39,-33}*spot(w,old?2:1,2.5f,1.8f);
    // Taper individual eyebrow hairs in the growth direction.
    float by=old?24.2f-.019f*sq(d+1):18.8f+.24f*d-.005f*d*d;
    float brow=e-by,limit=ease((a-7)/15)*ease(((old?68:60)-a)/12);
    float hair=noise(x*.47f,(brow+2.5f*gauss((a-10)/8))*5.6f);
    float mask=gauss((brow+.76f*mid)/(old?4.4f:3.6f))*limit;
    c=mix(c,old?Colour{57,47,44}:Colour{27,23,26},sat(mask*((old?.76f:.93f)+1.06f*hair-.41f*mid)));
    // Fine suborbital creases and diffuse lid shadow.
    float lower=e+8.9f-.014f*d*d-.33f*mid;
    c=c+Colour{-28,-29,-25}*((old?.84f:.38f)*hill(d/18,lower/.78f)+.59f*hill(d/19,(e+8)/5.3f));
    if(old){
        for(int i=0;i<3;i++){
            float v=e+8+i*2.8f-.013f*d*d-.38f*mid;
            c=c+Colour{-29,-29,-24}*((gauss(v/.72f)-.51f*gauss((v-1)/.91f))*gauss((d-4)/18));
        }
    }
    float aperture=1-sq(d/(old?16.3f:15.4f));
    float lash=old?e-(7.1f*aperture-3.35f):e-.0096f*d*d;
    c=c+Colour{-42,-41,-32}*(.62f*hill(d/17,(lash-2)/5.5f)+.59f*hill(d/17,(lash-3.65f+.3f*mid)/.48f));
    if(old){
        float bottom=e+3.35f+.55f*aperture;
        float fill=ease(-lash/.56f)*ease(bottom/.5f)*ease(aperture*18);
        float r=hypotf(d,e-.53f),arg=atan2f(e-.53f,d);
        Colour eye={171,142,130};
        eye=eye+Colour{1,1,1}*(22*aperture-31*gauss(lash/2.5f)-24*gauss(bottom/1.1f));
        float fibres=noise(43*arg,r*.72f)*26+noise(94*arg,r*.9f)*27;
        Colour iris=Colour{56,34,22}+Colour{1,.78f,.54f}*(fibres-19*gauss((r-5.45f)/.5f)-3.7f*e);
        eye=mix(eye,mix({12,9,10},iris,ease((r-1.9f)/.49f)),ease((6.18f-r)/.58f));
        eye=eye+Colour{165,169,177}*(hill((d*(x>0?1:-1)-1.37f)/.76f,(e-1.56f)/.54f)+.39f*hill((d+1.7f)/.37f,(e+.6f)/.4f));
        c=mix(c,eye,fill);
        c=c+Colour{-27,-32,-29}*hill(d/15,bottom/.48f);
    }
    float fringe=gauss((lash-.14f*mid)/.53f)*ease((17.4f-abs(d))/3.8f);
    c=mix(c,{28,18,17},(old?.78f:.65f)*fringe);
    if(!old){
        float flick=noise(2.9f*(a+.38f*lash),lash*.09f);
        c=mix(c,{45,28,23},.79f*ease((flick-.09f)*4)*gauss((lash+1.22f)/1.75f)*ease(-lash/.55f)*ease((16-abs(d))/4));
    }
    return c;
}

struct Vertex {float x,y,z,u,v;};
static unsigned char atlas[N*N*3],pixels[N*N*3];
static float depth[N*N];
int main(int argc,char **argv){
    if(argc!=3) return 1;
    bool old=atoi(argv[1]);
    FILE *f=fopen(argv[2],"rb");
    if(!f || fread(atlas,1,sizeof atlas,f)!=sizeof atlas)return 2;
    fclose(f);
    // Orthographic projection for the narrow overlap with the body atlas.
    Vertex t[3];
    while(fread(t,sizeof(Vertex),3,stdin)==3){
        for(auto &p:t){
            p.x=N*(.5f-p.x/200)-.5f;
            p.y=N*(.5f-(p.y-(old?1770:615))/240)-.5f;
        }
        auto [a,b,c]=t;
        if(max({a.z,b.z,c.z})<20)continue;
        float det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
        if(abs(det)<.00001f)continue;
        int x0=max(0,int(ceil(min({a.x,b.x,c.x})))),x1=min(N-1,int(max({a.x,b.x,c.x})));
        int y0=max(0,int(ceil(min({a.y,b.y,c.y})))),y1=min(N-1,int(max({a.y,b.y,c.y})));
        for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
            float u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/det;
            float v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/det,w=1-u-v;
            if(min({u,v,w})<0)continue;
            int i=y*N+x;
            float z=a.z*u+b.z*v+c.z*w;
            if(z<=depth[i])continue;
            depth[i]=z;
            int s=clamp(int(N*(u*a.u+v*b.u+w*c.u)),0,N-1),r=clamp(int(N*(u*a.v+v*b.v+w*c.v)),0,N-1);
            for(int k=0;k<3;k++)pixels[3*i+k]=atlas[3*(r*N+s)+k];
        }
    }
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<N;j++)for(int i=0;i<N;i++){
        int k=j*N+i;
        float x=200*(.5f-(i+.5f)/N),a=abs(x),y=240*(.5f-(j+.5f)/N)+(old?61:56);
        float f=old ? ease((73-a)/22)*ease((y+35)/22)*ease((128-y)/29):
            ease((59-a)/14)*ease((y+30)/16)*ease((111-y)/16)*ease((depth[k]-54)/13);
        if(f<=0)continue;
        auto p=pixels+3*k;
        Colour original={float(p[0]),float(p[1]),float(p[2])};
        Colour layer=skin(x,y,old);
        // Bring the source complexion through, shielding the former wire
        // frame on the older scan and the parted eyelid on the younger one.
        float base=old?.49f*ease((54-y)/22)+.43f*ease((y-99)/13):.58f;
        if(old)base*=1-.88f*hill((a-15)/22,(y-31)/10);
        else base*=1-.93f*hill((a-33)/18,(y-67)/5);
        if(old && y>57 && y<88 && a>56) {
            float cover=ease((y-57)/11)*ease((88-y)/8)*ease((92-a)/15);
            f=max(f,cover);
        }
        Colour result=mix(original,mix(layer,original,base),f);
        p[0]=clamp(int(result.r+.5f),0,255);
        p[1]=clamp(int(result.g+.5f),0,255);
        p[2]=clamp(int(result.b+.5f),0,255);
    }
    return fwrite(pixels,1,sizeof pixels,stdout)==sizeof pixels?0:3;
}
