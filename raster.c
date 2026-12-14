// A small perspective-correct CPU rasterizer for the alley and foreground rigs.
// Invoked from JS in three passes: reflected street, opaque scene, hands.
typedef unsigned int U;
typedef unsigned char B;
typedef struct {float x,y,z,u,v,l;} V;
typedef struct {U *data;int w,h;} Mip;
typedef struct {Mip m[14];int last;} Tex;
static Tex textures[512];
static V verts[65536];
static float m[16],zbuf[3840*2160];
static U scene[3840*2160],refl[1920*1080],*buf;
static int W,H,cw,ch,pass;
static float F,T,haze;
static float power=-1,reserve,torch,aimX,aimY,glint;
__attribute__((export_name("cabin"))) void cabin(float l,float r,float b,float x,float y,float g){
  power=l;reserve=r;torch=b;aimX=x;aimY=y;glint=g;
}
// Reuse static geometry in both passes whenever the camera has not moved.
// Leave water, actors, transparent shadows and spells live in every frame.
#ifndef HOSPITAL
static U backColor[2650000];
static float backDepth[2650000];
__attribute__((export_name("cache"))) void cache(int save){
  int i=pass==0?2100000:0,len=cw*ch*4;
  if(W*H>2100000)return;
  if(save){
    __builtin_memcpy(backColor+i,buf,len);
    __builtin_memcpy(backDepth+i,zbuf,len);
  }else{
    __builtin_memcpy(buf,backColor+i,len);
    __builtin_memcpy(zbuf,backDepth+i,len);
  }
}
#endif
static float absf(float a){return __builtin_fabsf(a);}
static float min(float a,float b){return a<b?a:b;}
static float max(float a,float b){return a>b?a:b;}
static int sat(float v){return (int)min(255,max(0,v));}
static U rgb(int r,int g,int b){return 0xff000000|r|(g<<8)|(b<<16);}
static int red(U c){return c&255;}
static int green(U c){return (c>>8)&255;}
static int blue(U c){return (c>>16)&255;}
static U mix(U a,U b,int u){
  U mask=0xff00ff;
  return ((((a&mask)*(256-u)+(b&mask)*u)>>8)&mask)|
    (((((a>>8)&mask)*(256-u)+((b>>8)&mask)*u))&0xff00ff00);
}
__attribute__((export_name("frame"))) U* frame(){return scene;}
__attribute__((export_name("matrix"))) float* matrix(){return m;}
extern B __heap_base;
__attribute__((export_name("heap"))) U heap(){return (U)&__heap_base;}
__attribute__((export_name("texture"))) void texture(int no,int level,U*ptr,int w,int h){
  Tex *t=&textures[no];t->last=level;
  t->m[level]=(Mip){ptr,w,h};
}
__attribute__((export_name("begin"))) void begin(int w,int h,float f,float time,int p,float fog,int cached){
  pass=p;W=w;H=h;T=time;F=f;haze=fog;
  cw=p==0?w/2:w;ch=p==0?h/2:h;if(!p)F*=.5f;
  buf=p==0?refl:scene;
#ifndef HOSPITAL
  if(cached&&W*H<=2100000){cache(0);return;}
#endif
  __builtin_memset(zbuf,0,cw*ch*sizeof(float));
  if(p!=2)for(int i=0;i<cw*ch;i++)buf[i]=0xff33200f;
}
// Keep ordinary mip chains for distant surfaces. Six optional packed top
// levels are recycled between streets, shops and the evacuation train.
typedef unsigned short Packed;
typedef struct {Packed* pix;int w,h;} Detail;
static Detail detail[512];
static Packed large[4096*4096];
#ifndef HOSPITAL
static Packed normal[5][4096*2732];
#endif
static B stripe[4096*128*4];
__attribute__((export_name("stripe"))) B* transfer(){return stripe;}
__attribute__((export_name("material"))) Packed* material(int slot){
#ifdef HOSPITAL
 return large;
#else
 return slot?normal[slot-1]:large;
#endif
}
__attribute__((export_name("linkHD"))) void linkHD(int id,int slot,int w,int h){
 detail[id]=(Detail){slot<0?0:material(slot),w,h};
}
__attribute__((export_name("pack"))) void pack(int slot,int offset,int len,int cutout){
 Packed *p=material(slot)+offset;
 for(int i=0;i<len;i++){
  int r=stripe[4*i],g=stripe[4*i+1],b=stripe[4*i+2],m=r>b?r:b;
  if(cutout && g-m>46){p[i]=0;continue;}
  if(cutout && g>m+1)g=m+1;
  p[i]=((r&248)<<8)|((g&248)<<3)|((b&248)>>2)|1;
 }
}
static U unpack(Packed p){
 U c=((p>>8)&248)|((p&1984)<<5)|((p&62)<<18);
 return c|((c>>5)&0x070707)|((p&1)?0xff000000:0);
}
static U sampleHD(Detail mip,float u,float v){
 u=max(0,min(mip.w-1.01f,u*mip.w-.5f));v=max(0,min(mip.h-1.01f,v*mip.h-.5f));
 int ix=u,iy=v;int x=(u-ix)*256,y=(v-iy)*256;
 Packed *p=mip.pix+iy*mip.w+ix;
 return mix(mix(unpack(p[0]),unpack(p[1]),x),mix(unpack(p[mip.w]),unpack(p[mip.w+1]),x),y);
}
static U fetch(Mip mip,float u,float v){
  u=max(0,min(mip.w-1.01f,u*mip.w-.5f));v=max(0,min(mip.h-1.01f,v*mip.h-.5f));
  int ix=u,iy=v;int x=(u-ix)*256,y=(v-iy)*256;
  U *p=mip.data+iy*mip.w+ix;
  return mix(mix(p[0],p[1],x),mix(p[mip.w],p[mip.w+1],x),y);
}
static U water(int x,int y,U c,float d){
  int ww=W>>1,hh=H>>1;
  float wet=red(c)/255.f;
  int k=(green(c)-128),j=(blue(c)-128);
  float rough=(.5f+wet*wet*9.f)*H*.0013f;
  float xx=(x*.5f+k*.028f*rough),yy=(y*.5f+j*.135f*rough);
  if(k>28)yy+=__builtin_sqrtf(k)*(.25f+rough*.18f);
  float flow=T*3.5f;float phase=flow-(int)flow;
  if(((k*569+j*859)&63)<4)yy+=rough*4*phase;
  Mip ref={refl,ww,hh};
  U a=fetch(ref,xx/ww,yy/hh);
  U b=fetch(ref,(xx+.7f)/ww,(yy+rough*1.2f+.5f)/hh);
  U e=mix(a,b,93);
  float s=.08f+.59f*min(1,3.1f*d)+.34f*(1-wet);
  float shine=max(.07f,(s-wet*.3f+j*.0022f));
  float ice=max(0,wet-.685f)*260.f;
  float l=3+wet*14+ice;
  return rgb(sat(l*.68f+shine*red(e)),sat(l+shine*green(e)),sat(l*1.25f+shine*blue(e)));
}
static V project(V a){
  float k=1/a.z;
  return (V){cw*.5f+a.x*F*k,ch*.5f-a.y*F*k,k,a.u*k,a.v*k,a.l*k};
}
static void tri(V a,V b,V c,Tex *tx,int flags,float R,float G,float Bc,float opacity){
  float dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
  float det=dx*ey-dy*ex;
  if(absf(det)<.002f)return;
  float inv=1.f/det;
  int y0=(int)max(0,__builtin_ceilf(min(a.y,min(b.y,c.y))-.5f));
  int y1=(int)min(ch,__builtin_ceilf(max(a.y,max(b.y,c.y))-.5f));
  if(y0>=y1||min(a.x,min(b.x,c.x))>=cw||max(a.x,max(b.x,c.x))<=0)return;
#define DDA(N) float N##x=((b.N-a.N)*ey-(c.N-a.N)*dy)*inv,N##y=((c.N-a.N)*dx-(b.N-a.N)*ex)*inv;
  DDA(z) DDA(u) DDA(v) DDA(l)
  if(a.y>b.y){V v=b;b=a;a=v;}
  if(b.y>c.y){V v=c;c=b;b=v;}
  if(a.y>b.y){V v=b;b=a;a=v;}
  float ac=(c.x-a.x)/max(.00001f,c.y-a.y),ab=(b.x-a.x)/max(.00001f,b.y-a.y),bc=(c.x-b.x)/max(.00001f,c.y-b.y);
  float mw=tx->m[0].w,mh=tx->m[0].h;
  Detail hd=detail[tx-textures];
  for(int y=y0;y<y1;y++){
    float py=y+.5f,r=py-a.y;
    float x0=a.x+r*ac,x1=py<b.y?a.x+r*ab:b.x+(py-b.y)*bc;
    int start=max(0,__builtin_ceilf(min(x0,x1)-.5f)),end=min(cw,__builtin_ceilf(max(x0,x1)-.5f));
    float p=start+.5f-a.x;
    float iz=a.z+zx*p+zy*r,iu=a.u+ux*p+uy*r,iv=a.v+vx*p+vy*r,il=a.l+lx*p+ly*r;
    int idx=y*cw+start;
    for(int x=start;x<end;x++,idx++,iz+=zx,iu+=ux,iv+=vx,il+=lx){
      if(iz<=zbuf[idx]||iz<=0)continue;
      float depth=1/iz,u=iu*depth,v=iv*depth;
      U col=0xffffffff;
      if(flags&32){
        // Soft light pools have a transparent border and smooth gradients.
        // Skip the LOD derivative calculation for these radial sprites.
        float s=u-.5f,t=v-.5f;
        if(s*s+t*t>.25f)continue;
        col=fetch(tx->m[0],u,v);
        if((col>>24)*opacity<.75f)continue;
      }else if(mw){
        int lod=0;float dist=1;
        if(tx->last){
          dist=max((absf(ux-u*zx)+absf(uy-u*zy))*mw,(absf(vx-v*zx)+absf(vy-v*zy))*mh)*depth;
          union {float f;U bits;} level={max(1,dist*.69f)};
          lod=min(tx->last,(level.bits>>23)-127);
        }
        col=hd.pix&&dist<1.16f?sampleHD(hd,u,v):fetch(tx->m[lod],u,v);
      }
      if((flags&1)&&(col>>24)<112)continue;
      if(flags&2){
        buf[idx]=water(x,y,col,depth);zbuf[idx]=iz;continue;
      }
      float light=il*depth;
      float fog=(flags&16)?0:min(.88f,(depth*depth*haze)/(1.f+depth*depth*haze));
      float br=light*(1-fog);
      float rr=red(col)*br*R,gg=green(col)*br*G,bb=blue(col)*br*Bc;
      if(pass==1 && power>=0){
        if(flags&64){rr*=reserve;gg*=reserve;bb*=reserve;}
        else{
          float qx=(x-W*.5f)/F,qy=(H*.5f-y)/F,inv=1/max(.3f,depth-.21f);
          float dx=(qx*depth-.22f)*inv-aimX+.044f,dy=(qy*depth+.16f)*inv-aimY-.032f;
          float r2=dx*dx+dy*dy,t=min(1,max(0,(r2-.023f)/.056f));
          float beam=torch*((1-t*t*(3-2*t))*.86f+1.08f/(1+27*r2))/(1+.031f*depth*depth);
          float dl=absf(qx)*depth-1.15f,dh=(qy-.1f)*depth-.68f;
          float red=reserve*(.25f+1.23f/(1+2.25f*(dl*dl+dh*dh)));
          if(flags&128){
            float fill=.22f*power;
            rr*=.59f+fill+.15f*min(beam,.85f)+.24f*red;
            gg*=.61f+fill+.20f*min(beam,.85f);
            bb*=.71f+fill+.25f*min(beam,.85f);
          }else{
          rr=rr*(.014f+power*(.82f+.19f*glint)+red*1.08f+beam*.87f)+8*beam+5*red;
          gg=gg*(.021f+power*(.91f+.39f*glint)+red*.065f+beam*1.13f)+10*beam;
          bb=bb*(.033f+power*(1.05f+.5f*glint)+red*.043f+beam*1.42f)+13*beam;
          }
          fog=0;
        }
      }
      if(flags&4){
        U under=buf[idx];float alpha=opacity*(col>>24)*.00392157f;
        buf[idx]=rgb(sat(red(under)+rr*alpha),sat(green(under)+gg*alpha),sat(blue(under)+bb*alpha));
      }else{
        U shaded=rgb(sat(rr+fog*24),sat(gg+fog*67),sat(bb+fog*84));
        if(flags&8)buf[idx]=mix(buf[idx],shaded,opacity*(col>>24));
        else {buf[idx]=shaded;zbuf[idx]=iz;}
      }
    }
  }
}
static V intersect(V a,V b,float n){
  float p=(n-a.z)/(b.z-a.z);
  return (V){a.x+p*(b.x-a.x),a.y+p*(b.y-a.y),n,a.u+p*(b.u-a.u),a.v+p*(b.v-a.v),a.l+p*(b.l-a.l)};
}
__attribute__((export_name("draw"))) void draw(float *src,int count,U *indices,int length,int tex,int flags,float r,float g,float b,float alpha){
  for(int i=0;i<count;i++,src+=6){
    float x=src[0],y=src[1],z=src[2];
    verts[i]=(V){x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],-(x*m[2]+y*m[6]+z*m[10]+m[14]),src[3],src[4],src[5]};
  }
  float n=pass==2?.012f:.057f;
  for(int i=0;i<length;i+=3){
    V a=verts[indices[i]],q=verts[indices[i+1]],c=verts[indices[i+2]];
    if(a.z<n&&q.z<n&&c.z<n)continue;
    if(a.z>=n&&q.z>=n&&c.z>=n)tri(project(a),project(q),project(c),textures+tex,flags,r,g,b,alpha);
    else{
      V in[4]={a,q,c,a},clip[4];int num=0;
      for(int j=0;j<3;j++){
        V k=in[j],l=in[j+1];
        if(k.z>=n)clip[num++]=k;
        if((k.z<n)!=(l.z<n))clip[num++]=intersect(k,l,n);
      }
      for(int j=2;j<num;j++)tri(project(clip[0]),project(clip[j-1]),project(clip[j]),textures+tex,flags,r,g,b,alpha);
    }
  }
}
static U bloom[480*480],blur[480*480];
__attribute__((export_name("finish"))) void finish(float flash,float fr,float fg,float fb,float hurt){
  int w=W/8,h=H/8;
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
    int rr=0,gg=0,bb=0;
    for(int i=0;i<8;i+=2)for(int j=0;j<8;j+=2){
      U c=scene[(8*y+i)*W+x*8+j];
      int r=red(c),g=green(c),b=blue(c);
      float f=max(0,max(max(r,b),g)-146)*.016f;
      rr+=r*f;gg+=g*f;bb+=b*f;
    }
    bloom[y*w+x]=rgb(sat(rr*.058f),sat(gg*.058f),sat(bb*.058f));
  }
  for(int k=0;k<4;k++){
    U *a=k%2?blur:bloom,*b=k%2?bloom:blur;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
      int r=0,g=0,bl=0;
      for(int i=-3;i<=3;i++){
        int l=k%2?y*w+(int)min(w-1,max(0,x+i)):x+w*(int)min(h-1,max(0,y+i));
        U c=a[l];int s=4-(int)absf(i);
        r+=red(c)*s;g+=green(c)*s;bl+=blue(c)*s;
      }
      b[y*w+x]=rgb(r/16,g/16,bl/16);
    }
  }
  Mip glow={bloom,w,h};
  U seed=54978;
  for(int y=0;y<H;y++){
    float v=(y+.5f)/H,dy=v-.48f;
    for(int x=0;x<W;x++){
      float u=(x+.5f)/W,dx=u-.5f;
      U a=scene[y*W+x],b=fetch(glow,u,v);
      float dist=dx*dx+dy*dy, vig=1.02f-dist*dist*1.9f;
      float flashL=flash*(1-dist*2);
      seed=seed*1664525U+1013904223U;
      float grain=(seed>>29)-5.f;
      float r=(red(a)*1.075f+red(b)*.54f+grain+flashL*fr+hurt*dist*470)*vig;
      float g=(green(a)*1.045f+green(b)*.52f+grain+flashL*fg)*vig;
      float bl=(blue(a)*1.025f+blue(b)*.55f+grain+flashL*fb+2)*vig;
      scene[y*W+x]=rgb(sat(r),sat(g),sat(bl));
    }
  }
}
