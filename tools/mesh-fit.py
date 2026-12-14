"""Fit the supplied meshes, interpolate landmark-space material coordinates,
and export indexed game meshes. Run in the repository root after Blender."""
from pathlib import Path
import numpy as np
import scipy.sparse as sp
from scipy.interpolate import RBFInterpolator
from subprocess import run
import sys,struct

def smooth(x):
    a=np.clip(x,0,1)
    return a*a*(3-2*a)

def bake(base,name,guide,q,uv,attrs):
    shader=base/'bake'
    run(['g++','-O3','-std=c++17','tools/mesh-bake.cpp','-o',shader],check=True)
    materials=[]
    for i,p in enumerate([base/'albedo.jpg',base/'normal.png',guide]):
        out=base/('layer%d.rgb'%i)
        run(['magick',p,'-alpha','off','-depth','8','RGB:'+str(out)],check=True)
        materials.append(out)
    active=attrs[q,2:].max((1,2))>0
    command=np.dstack((uv[active]*4096-.5,attrs[q[active]])).astype('<f')
    dest=Path('docs/art')/('chapter02' if name=='officer' else 'chapter03')/(name+'.webp')
    with (base/'surface.rgb').open('wb') as dst:
        run([shader,name,*materials],input=command.tobytes(),stdout=dst,check=True)
    run(['magick','-size','4096x4096','-depth','8','RGB:'+str(base/'surface.rgb'),
         '-define','webp:method=5','-quality','96',dest],check=True)
    run(['magick',dest,'-resize','896x896','-quality','94',Path('docs/art')/dest.name],check=True)

def landmarks(v):
    x,y,z=v.T
    # Left columns are front-view coordinates on the actual 3D head.
    # Right columns refer to the approved character design, half-pixel units.
    anchors=np.array([
        [200,373,115,158],[400,362,319,151],[600,373,520,158],
        [236,436,154,217],[291,404,211,190],[362,417,293,210],
        [432,418,345,209],[501,403,420,188],[560,435,481,215],
        [253,471,179,258],[301,450,229,238],[304,463,233,248],
        [305,475,231,260],[353,472,276,257],[445,472,374,257],
        [486,449,411,237],[494,461,417,248],[494,474,417,260],[543,471,466,255],
        [207,531,123,319],[593,531,523,319],[396,520,325,314],
        [353,566,271,373],[369,573,300,375],[397,584,330,390],
        [428,572,365,372],[448,565,390,370],[399,549,328,351],
        [323,664,258,462],[395,654,330,457],[471,663,409,461],
        [395,676,330,489],[400,780,325,588],[246,711,163,493],
        [559,711,488,492],[218,643,137,426],[577,643,505,426],
        [275,743,195,535],[522,743,455,535]])
    u=400+2500*x;d=(.96-z)*2500
    face=(d>336)&(d<799)&(np.abs(u-400)<215)&(y<-.024)&(y>-.144)
    remap=RBFInterpolator(anchors[:,:2],2*anchors[:,2:],smoothing=36)
    mapped=np.zeros((len(x),2))
    mapped[face]=remap(np.c_[u[face],d[face]])
    # Break projection on the underside of the visor, sideburns and jaw.
    blend=face*smooth((d-368)/35)*smooth((793-d)/36)*smooth((.138+y)/.009)
    blend*=smooth((-y-.025)/.044)*smooth((199-abs(u-400))/36)
    blend*=smooth((mapped[:,0]-215)/54)*smooth((1064-mapped[:,0])/50)
    skin=smooth((z-.582)/.058)+smooth((abs(x)-.242)/.028)*smooth((.045-z)/.06)*smooth((z+.21)/.023)
    return np.c_[mapped,blend,skin]

def batches(f,q,uv,which):
    # An index belongs to the welded surface. Only split at actual UV seams
    # after weighting. The source vertex stays common to all draw batches.
    coord=np.rint(uv.clip(0,1)*65535).astype('u2')
    for kind in np.unique(which):
        faces=q[which==kind];uvs=coord[which==kind]
        corners=np.c_[faces.flatten(),uvs.reshape(-1,2)]
        ids,index=np.unique(corners,axis=0,return_inverse=True)
        print('material',kind,'vertices',len(ids),'triangles',len(faces),flush=True)
        assert len(ids)<65536
        f.write(struct.pack('<III',kind,len(ids),faces.size))
        f.write(ids.astype('<u2').tobytes())
        f.write(index.astype('<u2').tobytes())
        if (len(ids)+faces.size)%2:f.write(bytes(2))

def writeCar(v,q,uv):
    x,y,z=v[q].mean(1).T
    # The original roof light is part of the body, with each half driven independently.
    window=(z>.077)&(z<.239)&(abs(y)>.265-abs(x)*.13)
    bar=(z>.266)&(abs(x-.161)<.105)
    material=np.select([bar&(y>0),bar,window],[1,2,3],0)
    p=v[:,[0,2,1]]*[2.59,2.52,-2.38]+[0,.93,0]
    with open('docs/sedan.bin','wb') as f:
        f.write(struct.pack('<II',len(v),len(np.unique(material))))
        f.write(p.astype('<f').tobytes())
        batches(f,q,uv,material)

def main():
    global band,tags
    base=Path(sys.argv[1])
    data=np.load(base/'game.npz')
    v=data['v'].astype('d');q=data['q'];uv=data['uv']
    uv[:,:,1]=1-uv[:,:,1]
    if v[:,0].max()>.8:
        x,y,z=v.T
        attrs=np.c_[x,z,smooth((y-.27)/.03),np.zeros_like(z)]
        name,guide='sedan','docs/art/chapter02/oda.webp'
        writeCar(v,q,uv)
    else:
        v,q,uv,band,tags=releaseSleeves(v,q,uv)
        attrs=landmarks(v)
        name,guide='officer','production/concepts/oda-v12/portrait.png'
        writeOfficer(v,q,uv,attrs,band,tags)
    if '--geometry' not in sys.argv:bake(base,name,guide,q,uv,attrs)
def releaseSleeves(v,q,uv):
    # Small accidental welded bridges run from sleeve to belt and radio.
    # Find the narrow cuts on the actual mesh below each armpit, keeping
    # the torso, both sleeves and the cuff outlines intact.
    x,y,z=v.T
    a=abs(x);n=len(v)
    band=(z[q].max(1)<.323)&(z[q].min(1)>-.215)
    e=q[band];l=e.ravel();r=np.roll(e,1,1).ravel()
    t=np.unique(l)
    src=t[a[t]>.259];dst=t[(a[t]<.149)|(a[t]<.238)&(z[t]<.115)]
    edges=sp.coo_matrix((np.ones(len(l),'i'),(l,r)),shape=(n+2,n+2)).tocsr()
    graph=edges+edges.T+sp.coo_matrix((np.full(len(src)+len(dst),1000,'i'),
        (np.r_[np.full(len(src),n),dst],np.r_[src,np.full(len(dst),n+1)])),shape=edges.shape)
    flow=sp.csgraph.maximum_flow(graph,n,n+1)
    reachable=sp.csgraph.breadth_first_order(graph-flow.flow,n,return_predecessors=False)
    tags=np.isin(np.arange(n),reachable)
    cut=band&(np.ptp(tags[q].astype('b'),1)>0)
    # Fill both open loops of each isolated bridge with jacket material.
    # The open edge that continues up to the shoulder is skinned normally.
    tri=q[cut]
    ids,k=np.unique(tri,return_inverse=True)
    m=sp.coo_matrix((np.ones(k.size),(k.ravel(),np.roll(k.reshape(-1,3),1,1).ravel())),shape=(len(ids),)*2)
    count,labels=sp.csgraph.connected_components(m,directed=False)
    extra=[];cap=[];mapping=[]
    for i in range(count):
        loop=ids[labels==i]
        if z[loop].max()>.302:continue
        faces=np.where(cut&np.isin(q[:,0],loop))[0]
        for arm in (0,1):
            boundary=loop[tags[loop]==arm]
            centre=v[boundary].mean(0)
            centre[0]+=np.sign(centre[0])*(.002 if not arm else -.002)
            for j in faces:
                tri=q[j]
                for r in range(3):
                    s=(r+1)%3
                    if tags[tri[r]]==tags[tri[s]]==arm:
                        cap.append([tri[r],tri[s],n+len(extra)])
                        mapping.append([uv[j,r],uv[j,s],(uv[j,r]+uv[j,s])*.5])
            extra.append(centre)
            tags=np.append(tags,arm)
        cut[faces]=False
        q[faces]=0
    keep=q.any(1)
    valid=np.zeros(len(tags),bool);valid[t]=True;valid[n:]=True
    return np.vstack((v,extra)),np.vstack((q[keep],cap)),np.vstack((uv[keep],mapping)),valid,tags

def writeOfficer(v,q,uv,attrs,band,tags):
    x,y,z=v.T
    a=abs(x)
    # Rest space is relative to the pelvis, Y up and Z toward the player.
    pos=v[:,[0,2,1]]*[.961,.963,-.961]+[0,.008,.021]
    core=np.array([0,.654,.014])
    arm=smooth((a-.136-.067*smooth((.456-z)/.12))/.080)
    arm*=smooth((.601-z)/.098)*smooth((z+.225)/.034)
    arm[band]=tags[band]
    neck=smooth((z-.592)/.081)*smooth((.133-a)/.047)
    neck=np.maximum(neck,smooth((z-.667)/.039))
    spine=smooth((z-.025)/.179)
    legs=smooth((.034-z)/.165)
    legs=np.maximum(legs,smooth((-.069-z)/.119))
    shin=smooth((-.361-z)/.166)
    foot=smooth((-.803-z)/.099)
    elbows=smooth((.316-z)/.154)
    hand=smooth((.049-z)/.068)
    w=np.zeros((len(v),15))
    torso=(1-arm)*(1-legs)
    w[:,0]=torso*(1-spine)
    w[:,1]=torso*spine*(1-neck)
    w[:,2]=torso*neck
    bind=[np.eye(4),np.eye(4)]
    def bone(c,d=None,length=None):
        b=np.eye(4)
        if d is not None:
            up=c-d
            by=up/np.linalg.norm(up)
            bx=np.cross(by,[0,0,1]);bx/=np.linalg.norm(bx)
            b[:3,:3]=[bx,by*length/np.linalg.norm(up),np.cross(bx,by)]
        b[:3,3]=-b[:3,:3]@c
        bind.append(b)
    bone(core)
    for start,s in [(3,-1),(9,1)]:
        shoulder=np.array([.206*s,.477,-.027])
        elbow=np.array([.269*s,.238,-.032])
        wrist=np.array([.313*s,.012,.033])
        bone(shoulder,elbow,.262);bone(elbow,wrist,.25);bone(wrist)
        hip=np.array([.103*s,0,0])
        knee=np.array([.134*s,-.424,-.004])
        ankle=np.array([.168*s,-.831,-.046])
        bone(hip,knee,.436);bone(knee,ankle,.399);bone(ankle)
        side=(x*s>0)
        outer=arm*side
        lower=legs*(1-arm)*side
        w[:,start:start+6]=np.array([outer*(1-elbows),outer*(elbows-hand),outer*hand,
                lower*(1-shin),lower*(shin-foot),lower*foot]).T
    # Diffuse on the welded surface, never across disconnected UV islands.
    edges=sp.coo_matrix((np.ones(q.size),(q.ravel(),np.roll(q,1,axis=1).ravel())),shape=(len(v),)*2).tocsr()
    edges=edges+edges.T+sp.eye(len(v))*4
    filt=sp.diags(1/edges.sum(1).A1)@edges
    for i in range(12):w=filt@w
    ids=np.argsort(-w,axis=1)[:,:3]
    weights=np.take_along_axis(w,ids,axis=1)
    weights/=weights.sum(1)[:,None]
    assert np.isfinite(weights).all()
    # Jaw opening, lids, brow tension, hand curl. Deltas use bind-space mm.
    u=400+x*2500;d=(.96-z)*2500
    face=attrs[:,2]
    center=655+.0018*(u-396)**2
    mouth=face*smooth((d-center+4)/13)*smooth((114-abs(u-397))/60)
    jaw=.4*smooth((d-631)/80)*smooth((794-d)/38)*smooth((-y-.003)/.089)
    eye=u-np.where(u<400,303,494)
    lid=smooth((60-abs(eye))/32)*face
    line=465+.00175*eye**2
    blink=lid*smooth((46-abs(d-line))/30)*np.clip(d-line-3,-19,18)*.365
    brow=face*np.exp(-((d-419)/21)**2-((abs(u-400)-62)/75)**2)
    grip=hand*arm*smooth((-z-.059)/.110)
    movement=np.c_[np.maximum(mouth*.011,jaw*.015),blink*.001,brow*.003,grip*.043]
    material=np.select([(z[q].mean(1)>.805),(z[q].mean(1)>.637)|((hand[q]*arm[q]).mean(1)>.53),
                        z[q].mean(1)<-.832],[2,1,3],0)
    with open('docs/officer.bin','wb') as f:
        f.write(struct.pack('<II',len(v),len(np.unique(material))))
        f.write(np.asarray(bind,dtype='<f').transpose(0,2,1).tobytes())
        f.write(np.rint(np.c_[pos,movement]*30000).astype('<i2').tobytes())
        f.write(np.c_[ids,np.rint(255*weights)].astype('u1').tobytes())
        batches(f,q,uv,material)
    print(len(v),'welded vertices;',len(q),'triangles;',sum(neck>.9),'head;',sum(hand*arm>.75),'hands')

if __name__=="__main__":main()
