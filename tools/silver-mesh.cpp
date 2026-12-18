// Endpoint-only quadric simplification of the Silver Vein scan. Kept points
// retain their original positions and UVs. Chart splits live on corners and
// never split the geometric adjacency used for normals or the facial rig.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <tuple>
#include <vector>

using namespace std;
struct Vec {
    float x,y,z;
    Vec operator-(Vec b) const {return {x-b.x,y-b.y,z-b.z};}
    Vec cross(Vec b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    double dot(Vec b) const {return double(x)*b.x+double(y)*b.y+double(z)*b.z;}
    double length2() const {return dot(*this);}
};
struct UV {
    float u,v;
    bool operator==(UV b) const {return u==b.u && v==b.v;}
};
using Face=array<int,3>;
using Chart=array<UV,3>;
static_assert(sizeof(Face)==12 && sizeof(Vec)==12 && sizeof(Chart)==24);
struct Quadric {
    // Symmetric outer product of the plane equation, weighted by area.
    double m[10]={},area=0;
    void add(Vec a,Vec b,Vec c) {
        Vec n=(b-a).cross(c-a);
        double weight=sqrt(n.length2());
        if(!weight)return;
        double p[]={n.x,n.y,n.z,-n.dot(a)};
        int k=0;
        for(int i=0;i<4;i++)for(int j=i;j<4;j++)
            m[k++]+=p[i]*p[j]/weight;
        area+=weight;
    }
    void absorb(const Quadric &q) {
        for(int i=0;i<10;i++)m[i]+=q.m[i];
        area+=q.area;
    }
    double error(Vec p) const {
        double x=p.x,y=p.y,z=p.z;
        return max(0.,x*(m[0]*x+2*(m[1]*y+m[2]*z+m[3]))
                       +y*(m[4]*y+2*(m[5]*z+m[6]))+z*(m[7]*z+2*m[8])+m[9]);
    }
};
struct Vertex {
    Quadric q;
    vector<int> fan;
    float importance=1;
    int touched=0;
    bool boundary=false;
};
struct Edge {
    float cost;
    int from,to;
    bool operator<(Edge b) const {return tie(cost,from,to)<tie(b.cost,b.from,b.to);}
};
vector<Vec> p;
vector<Face> faces;
vector<Chart> uv;
vector<Vertex> nodes;

double smooth(double x) {
    x=clamp(x,0.,1.);
    return x*x*(3-2*x);
}
float importance(Vec v) {
    // Distances in the original Blender space. Retain the eyelid and
    // vermilion outlines that the runtime cuts and animates separately.
    double x=abs(v.x),z=v.z;
    double front=smooth((-.17-v.y)/.12)*smooth((.347-x)/.09)
                *smooth((z+.32)/.10)*smooth((.46-z)/.10);
    double eyes=smooth((.108-abs(x-.142))/.04)*smooth((.066-abs(z-.23))/.04);
    double lips=smooth((.17-x)/.05)*smooth((.075-abs(z+.113))/.04);
    double factor=.86+.14*smooth((z+.48)/.36)+front*(.75+.92*max(eyes,lips));
    return factor*factor;
}
double signedArea(UV a,UV b,UV c) {
    return double(b.u-a.u)*(c.v-a.v)-double(b.v-a.v)*(c.u-a.u);
}
int locate(Face f,int a) {return f[0]==a?0:f[1]==a?1:2;}
void removeIncident(int a,int f) {
    auto &fan=nodes[a].fan;
    *find(fan.begin(),fan.end(),f)=fan.back();
    fan.pop_back();
}

// Collapse a onto b only if their link is a disk. Both sides of a chart
// boundary must map one-to-one. A third chart means an anchored junction.
bool collapse(int a,int b) {
    Vertex &src=nodes[a],&dst=nodes[b];
    if(src.boundary || src.fan.size()+dst.fan.size()>29)return false;
    int shared=0,opposite[2];
    UV from[2],to[2];
    for(int fi:src.fan){
        Face f=faces[fi];
        int k=locate(f,a),l=(k+1)%3,r=(k+2)%3;
        if(f[l]!=b && f[r]!=b)continue;
        if(shared==2)return false;
        if(f[r]==b)swap(l,r);
        from[shared]=uv[fi][k];to[shared]=uv[fi][l];
        opposite[shared++]=f[r];
    }
    if(shared!=2 || opposite[0]==opposite[1] ||
       (from[0]==from[1])!=(to[0]==to[1]))return false;
    for(int fi:src.fan){
        Face f=faces[fi];
        int k=locate(f,a),l=(k+1)%3,r=(k+2)%3;
        if(f[l]==b || f[r]==b)continue;
        if(f[l]!=opposite[0] && f[l]!=opposite[1]){
            for(int j:dst.fan){
                Face g=faces[j];
                if(g[0]==f[l] || g[1]==f[l] || g[2]==f[l])return false;
            }
        }
        const Chart &u=uv[fi];
        int c=(u[k]==from[0])?0:1;
        if(!(u[k]==from[c]))return false;
        Vec x=p[f[l]],y=p[f[r]],base=y-x;
        Vec n=base.cross(p[a]-x),m=base.cross(p[b]-x);
        double d=n.dot(m),A=n.length2(),B=m.length2();
        if(d<=0 || d*d<.28*A*B)return false;
        // Bound triangle aspect and the change in texel area density.
        double L=(p[b]-x).length2()+(p[b]-y).length2()+base.length2();
        if(12*B<.0324*L*L)return false;
        double U=signedArea(u[k],u[l],u[r]),V=signedArea(to[c],u[l],u[r]);
        if(V<=0)return false;
        if(U>0 && (U*U*B>6.25*V*V*A || V*V*A>6.25*U*U*B))return false;
    }
    for(int fi:src.fan){
        Face &f=faces[fi];
        int k=locate(f,a),l=(k+1)%3,r=(k+2)%3;
        if(f[l]==b || f[r]==b){
            removeIncident(f[l],fi);removeIncident(f[r],fi);
            f[0]=-1;
        }else{
            uv[fi][k]=to[uv[fi][k]==from[0]?0:1];
            f[k]=b;
            dst.fan.push_back(fi);
        }
    }
    src.fan.clear();
    dst.q.absorb(src.q);
    return true;
}

template<class T> void readBlock(vector<T> &v,int n){
    v.resize(n);
    if(fread(v.data(),sizeof(T),v.size(),stdin)!=v.size())exit(1);
}
int main(){
    int header[3];
    if(fread(header,sizeof(int),3,stdin)!=3)return 1;
    int n=header[0],t=header[1],goal=header[2];
    readBlock(p,n);readBlock(faces,t);readBlock(uv,t);
    nodes.resize(n);
    int alive=0;
    // Each neighbour of an interior vertex occurs twice in its fan.
    // Freeze the single-sided edges left by cropping the closed scan.
    vector<int> winding(n);
    for(int i=0;i<t;i++){
        Face f=faces[i];
        for(int k=0;k<3;k++){
            int a=f[k];
            winding[a]^=f[(k+1)%3]^f[(k+2)%3];
            auto &v=nodes[a];
            if(v.fan.empty()){alive++;v.importance=importance(p[a]);}
            v.fan.push_back(i);
            v.q.add(p[f[0]],p[f[1]],p[f[2]]);
        }
    }
    for(int i=0;i<n;i++)nodes[i].boundary=winding[i]!=0;
    vector<int> active(t);
    for(int i=0;i<t;i++)active[i]=i;
    vector<Edge> choices;
    // Disjoint pairs per pass keep sampling regular on the smooth cheeks.
    double ceiling=0.0035*0.0035;
    for(int pass=1;alive>goal && pass<=60;pass++){
        choices.clear();
        for(int i:active){
            Face f=faces[i];
            for(int k=0;k<3;k++){
                int a=f[k],b=f[(k+1)%3];
                if(a>=b)continue;
                const auto &u=nodes[a],&v=nodes[b];
                double len=(p[a]-p[b]).length2(),weight=(u.importance+v.importance)*.5;
                if(weight*len>ceiling)continue;
                double d=u.q.error(p[b])+v.q.error(p[b]);
                double e=u.q.error(p[a])+v.q.error(p[a]);
                // The edge-length term prevents flat areas collapsing
                // to a few elongated triangles across painted features.
                double cost=weight*(len+45*min(d,e)/(u.q.area+v.q.area+1e-18));
                if(cost>ceiling)continue;
                if(d>e)swap(a,b);
                choices.push_back({float(cost),a,b});
            }
        }
        sort(choices.begin(),choices.end());
        int initial=alive;
        for(auto [cost,a,b]:choices){
            if(nodes[a].touched==pass || nodes[b].touched==pass)continue;
            if(collapse(a,b) || collapse(b,a)){
                nodes[a].touched=nodes[b].touched=pass;
                if(--alive==goal)break;
            }
        }
        active.erase(remove_if(active.begin(),active.end(),[](int i){return faces[i][0]<0;}),active.end());
        fprintf(stderr,"Pass %2d: %d vertices\n",pass,alive);
        if(initial==alive && ceiling>1.)break;
        if(initial-alive<.30*initial)ceiling*=1.72;
    }
    if(alive>goal){fprintf(stderr,"Cannot reach budget while preserving seams\n");return 1;}
    t=int(active.size());
    fwrite(&t,sizeof(int),1,stdout);
    for(int i:active)fwrite(&faces[i],sizeof(Face),1,stdout);
    for(int i:active)fwrite(&uv[i],sizeof(Chart),1,stdout);
}
