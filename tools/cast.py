"""Convert the two supplied rigged GLBs to the train and platform performance rig.
Run from the checkout: python tools/cast.py /path/to/uploads [--mesh-only].
"""
import struct,json,sys,hashlib,runpy,tempfile
import numpy as np
import scipy.sparse as sp
from scipy.interpolate import RBFInterpolator
from pathlib import Path
from subprocess import run

fit=runpy.run_path('tools/mesh-fit.py')
smooth=fit['smooth']
sources={'satsuki':('Crimson_Coat','e0dabd9def75920761f0a54f644d7c1b2af06bdf1004b44eef5afa5352881bdd'),
         'officer':('Rainy_Police','2bb69dba5d9263cbbc7feb187bc78e100abf8a4750eb11608d6a3e505dfbdacc')}
def decode(path,source):
    file,digest=source
    raw=next(path.glob('Meshy_AI_'+file+'*animate*.glb')).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==digest
    n=struct.unpack_from('<I',raw,12)[0]
    j=json.loads(raw[20:n+20]);b=raw[n+28:]
    def view(i):
        v=j['bufferViews'][i];a=v.get('byteOffset',0)
        return memoryview(b)[a:a+v['byteLength']]
    def acc(i):
        a=j['accessors'][i]
        return np.frombuffer(view(a['bufferView']),dtype={5126:'<f',5121:'B',5123:'<u2',5125:'<u4'}[a['componentType']],
            offset=a.get('byteOffset',0)).reshape(a['count'],-1)
    return j,acc,view

def load(path,name):
    j,acc,view=decode(path,sources[name])
    prim=j['meshes'][0]['primitives'][0];p=prim['attributes']
    pos,tc,ids,skin=[acc(p[k]) for k in ['POSITION','TEXCOORD_0','JOINTS_0','WEIGHTS_0']]
    sk=j['skins'][0]
    bones=np.linalg.inv(acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))[:,:3,3].astype(float)
    names=[j['nodes'][i]['name'].split(':')[-1] for i in sk['joints']]
    if name=='passenger':
        assert len(names)==52 and [names[i] for i in (5,7,13,26,44,50)]==['Head','LeftArm','LeftHandIndex1','RightArm','LeftUpLeg','RightFoot']
    else:assert len(names)==34 and [names[i] for i in (0,5,7,18,26,32)]==['Hips','Head','LeftArm','RightForeArm','LeftUpLeg','RightFoot']
    weights=np.zeros((len(pos),len(names)))
    np.add.at(weights,(np.arange(len(pos))[:,None],ids),skin)
    v,keep,idx=np.unique(pos,axis=0,return_index=True,return_inverse=True)
    tri=acc(prim['indices']).reshape(-1,3)
    print(name,len(v),'points',len(tri),'triangles',len(names),'bones',[a['name'] for a in j['animations']])
    images=[view(j['images'][i]['bufferView']) for i in (1,0)]
    return v.astype(float),idx.ravel()[tri],tc[tri].astype(float),weights[keep],bones,images

def subdivide(v,q,uv,w,select):
    # Remesh the head, cloth and cuffs at different densities. Adjacent
    # coarse triangles also split at selected edges, avoiding T junctions.
    pairs=np.sort(np.stack((q,np.roll(q,-1,1)),axis=2),axis=2)
    edges,ind=np.unique(pairs.reshape(-1,2),axis=0,return_inverse=True)
    chosen=select(v)[edges].any(1) if select else np.linalg.norm(v[edges[:,0]]-v[edges[:,1]],axis=1)>.039
    a,b=edges[chosen].T
    mid=np.where(chosen,np.cumsum(chosen)+len(v)-1,-1)[ind].reshape(-1,3)
    u=np.concatenate([uv,(uv+np.roll(uv,-1,1))*.5],axis=1)
    t=np.c_[q,mid];parts=[];charts=[]
    for mask in range(8):
        ids=np.flatnonzero((mid>=0)@[1,2,4]==mask)
        if not len(ids):continue
        if mask==0:cut=[[0,1,2]]
        elif mask==7:cut=[[0,3,5],[1,4,3],[2,5,4],[3,4,5]]
        else:
            k=next(i for i in range(3) if (mask>>i)&1 and not (mask>>((i+2)%3))&1)
            a0,b0,c0=k,(k+1)%3,(k+2)%3
            cut=([[a0,3+a0,c0],[3+a0,b0,c0]] if mask==1<<k else
                 [[a0,3+a0,c0],[3+a0,b0,3+b0],[3+a0,3+b0,c0]])
        parts.append(t[ids][:,cut].reshape(-1,3))
        charts.append(u[ids][:,cut].reshape(-1,3,2))
    return np.vstack([v,(v[a]+v[b])*.5]),np.vstack(parts),np.vstack(charts),np.vstack([w,(w[a]+w[b])*.5])

def diffuse(q,n):
    a=q.ravel();b=np.roll(q,1,1).ravel()
    t=sp.coo_matrix((np.ones(len(a)),(a,b)),shape=(n,n)).tocsr()
    t=t+t.T+sp.eye(n)*5
    return sp.diags(1/t.sum(axis=1).A1)@t

def portrait(v,oda):
    # Ray landmarks measured on the front of each new bind pose. The
    # artist's reference is in its own coordinates, independent of GLB UVs.
    x,y,z=v.T
    u=400+x*2500;d=(1.91-y)*2500
    if oda:
        old=fit['landmarks'](np.c_[x,-z,y-.95])
        coords=old[:,:2]
        mask=(d>400)&(d<754)&(z>.051)&(abs(x)<.073)
        mask&=(d<776-(u-400)**2*.0019)
        mask&=(d>401-.00022*(u-400)**2)
        mask&=(coords[:,0]>235)&(coords[:,0]<1038)&(coords[:,1]<1155)
        return coords,mask
    pins=np.array([[400,154,265,48],[300,225,190,90],[492,218,332,84],
        [268,350,139,152],[306,340,175,148],[366,345,229,154],[430,344,296,155],[495,335,344,146],[539,344,383,149],
        [268,394,146,197],[311,374,188,179],[314,389,190,192],[315,404,190,203],[351,396,224,201],
        [445,397,305,201],[483,374,342,179],[486,389,341,192],[486,403,341,204],[529,393,382,197],
        [400,469,264,268],[364,508,232,299],[382,510,246,301],[400,515,265,308],[420,510,287,301],[439,505,302,297],
        [343,566,216,364],[400,547,267,343],[400,565,267,362],[400,582,267,383],[459,564,321,362],
        [400,667,265,450],[301,606,177,398],[495,606,353,401],[260,478,136,261],[539,478,395,262],
        [268,545,144,336],[530,541,387,336]])
    f=(d>80)&(d<710)&(abs(x)<.089)&(z>.012)
    coords=np.zeros((len(x),2))
    coords[f]=RBFInterpolator(pins[:,:2],pins[:,2:]*1254/525,smoothing=22)(np.c_[u[f],d[f]])
    # Carry the portrait past the parting and into the two dark locks.
    # Keep the landmarks below the brow fixed for the lid and mouth shapes.
    forehead=smooth((341-d)/131)
    coords[:,0]+=forehead*(-32+.27*(u-400))
    coords[:,1]=coords[:,1]*(1-forehead)+forehead*(12+1.88*(d-182))
    coords[:,1]=np.maximum(11,coords[:,1])
    # Fan the outer triangles out to the hair on the portrait. The outer
    # edge sits in the hair rather than cutting off a lock at the cheek.
    side=smooth((abs(u-400)-100)/68)
    coords[:,0]+=np.sign(u-400)*side*(88+26*forehead)
    coords[:,0]=np.clip(coords[:,0],178,1074)
    mask=f&(z>.042)&(d>148+.26*abs(u-408))&(d<672-.0027*(u-397)**2)
    mask&=abs(u-400)<175-22*smooth((d-481)/65)
    return coords,mask

def locomotion(path,v,w):
    # Export both original local TRS tracks and the full skin, keeping
    # the point order of the subdivided performance mesh. No retargeting.
    j,acc,_=decode(path,sources['officer'])
    skeleton=j['skins'][0]
    joints=skeleton['joints']
    n=len(joints)
    parent=np.full(n,-1,dtype='<i4')
    for i,k in enumerate(joints):
        for child in j['nodes'][k].get('children',[]):
            if child in joints:parent[joints.index(child)]=i
    assert parent[0]==-1 and np.all(parent[1:]>=0) and np.all(parent<np.arange(n))
    def motion(name):
        clip=next(a for a in j['animations'] if a['name']==name)
        times=acc(clip['samplers'][0]['input']).ravel()
        assert np.allclose(times,np.arange(len(times))/30,atol=1.e-5)
        frames=np.full((len(times),n,7),np.nan,dtype='<f4')
        for ch in clip['channels']:
            samp=clip['samplers'][ch['sampler']]
            assert np.array_equal(times,acc(samp['input']).ravel())
            key=ch['target'];i=joints.index(key['node'])
            a=acc(samp['output'])
            if key['path']=='translation':frames[:,i,:3]=a
            elif key['path']=='rotation':frames[:,i,3:]=a
            else:assert np.allclose(a,1,atol=1.e-4)
        assert np.isfinite(frames).all()
        return frames
    run,walk=motion('Running'),motion('Walking')
    ids=np.argsort(-w,axis=1)[:,:4]
    weights=np.take_along_axis(w,ids,axis=1)
    weights/=weights.sum(1)[:,None]
    with open('docs/officer-motion.bin','wb') as out:
        out.write(struct.pack('<4I',len(v),n,len(run),len(walk)))
        for a in (parent,acc(skeleton['inverseBindMatrices']),run,walk,
                  np.rint(v*16000).astype('<i2'),np.c_[ids,np.rint(255*weights)].astype('u1')):
            out.write(a.tobytes())

def write(name,data,source_path=None):
    v,q,uv,w,bones,_=data
    oda=name=='officer'
    # Detach the short accidental bridges from the uniform to the radio.
    # Keep exact GLB joint influence on both sides of every release.
    if oda:
        xyz=v[:,[0,2,1]]*[1,-1,1]-[0,0,.95]
        xyz,q,uv,band,tags=fit['releaseSleeves'](xyz,q,uv)
        from scipy.spatial import cKDTree
        extra=xyz[len(v):]*[1,-1,1]+[0,0,.95]
        w=np.vstack((w,w[cKDTree(v).query(extra[:,[0,2,1]])[1]]))
        v=(xyz+[0,0,.95])[:,[0,2,1]]*[1,1,-1]
        bad=band&(tags!=(w[:,6:26].sum(1)>.5))
        x,y,z=v.T
        m=bad&(y<1.243)
        w[m]=0
        w[m,np.where(tags[m],np.where(x[m]>0,8,18),np.where(y[m]<1.08,0,1))]=1
        # Four-way influences on a belt pouch can include a nearby cuff.
        # Prune those *before* reducing the number of weights per vertex.
        belt=band&(y<1.244)
        w[belt&~tags,6:26]=0
        w[belt&tags,:6]=0
        w[belt&tags,26:]=0
        w/=np.maximum(1e-7,w.sum(1)[:,None])
    v,q,uv,w=subdivide(v,q,uv,w,lambda v:v[:,1]>0)
    v,q,uv,w=subdivide(v,q,uv,w,lambda v:(v[:,1]>1.51)|((abs(v[:,0])>.224)&(v[:,1]>.965)))
    v,q,uv,w=subdivide(v,q,uv,w,lambda v:(v[:,1]>1.585)&(v[:,1]<1.82)&(v[:,2]>.026))
    v,q,uv,w=subdivide(v,q,uv,w,None)
    x,y,z=v.T
    # Replace the glued finger clusters at the actual sleeve openings.
    cuff=(y-.966-(abs(x)-.318)*.23+.19*z if oda else y-1.055-(abs(x)-.451)*.61+.16*z)
    removed=(abs(x)>(.244 if oda else .36))&(cuff<0)
    keep=~removed[q].any(1)
    keep&=np.ptp(q,1)>0
    used,q=np.unique(q[keep],return_inverse=True)
    q=q.reshape(-1,3);uv=uv[keep];w=w[used];v=v[used]
    filt=diffuse(q,len(v))
    # Preserve tangential bind coordinates on the lettering and safety
    # stripe. Smoothing these uneven triangles slides the UVs by up to
    # several strokes. Blend out across the plain cloth near the sleeves.
    smoothing=.57
    if oda:
        x,y,z=v.T
        back=(smooth((.218-abs(x))/.041)*smooth((-.043-z)/.041)*
              smooth((y-1.288)/.05)*smooth((1.549-y)/.043))
        smoothing=.57*(1-back[:,None])
    for _ in range(3):v+=smoothing*(filt@v-v)
    assert len(v)<65536,len(v)
    x,y,z=v.T
    if oda:
        # Reattach orphaned seam vertices to their adjacent sleeve ring.
        for _ in range(4):
            missing=w.sum(1)<1.e-7
            if not np.any(missing):break
            w[missing]=(filt@w)[missing]
        assert np.all(w.sum(1)>0)
        locomotion(source_path,v,w)
    guide,patch=portrait(v,oda)
    detail=patch[q].all(1)
    # Direct surface UVs. Portrait channels get separate islands on the
    # paired close-up sheet, so they no longer share texels with the hair.
    uv[detail]=(guide[q[detail]]*.90+[880,1417 if oda else 51])/[4096,2732]
    # Retarget the 34 GLB channels onto the scene rig. Fingers are bound
    # independently by grasp.js. Clavicle and toes follow chest and boot.
    target=np.array([0,1,1,1,1,2]+[1,9]+[10]*8+[1,3]+[4]*8+[12,13,14,14,6,7,8,8])
    weight=np.stack([w[:,target==i].sum(1) for i in range(15)],1)
    scale=1 if oda else .859
    def world(v):return (v-bones[0])*scale
    pos=world(v)
    bind=[np.eye(4),np.eye(4)]
    def bone(c,d=None,length=None):
        b=np.eye(4)
        if d is not None:
            up=c-d;by=up/np.linalg.norm(up)
            bx=np.cross(by,[0,0,1]);bx/=np.linalg.norm(bx)
            b[:3,:3]=[bx,by*length/np.linalg.norm(up),np.cross(bx,by)]
        b[:3,3]=-b[:3,:3]@c
        bind.append(b)
    bone(world(bones[5]))
    head=smooth((y-(1.51 if oda else 1.522))/.096)
    if not oda:head*=smooth((y-1.48)/.14)
    # Lock hair and jaw above the ear, without pulling the jacket on turns.
    m=y>1.524
    weight[m]=0
    weight[m,1]=1-head[m];weight[m,2]=head[m]
    for s,start,arm,leg in [(-1,3,17,30),(1,9,7,26)]:
        a,b,c=world(bones[arm:arm+3])
        bone(a,b,np.linalg.norm(a-b) if oda else .238)
        bone(b,c,np.linalg.norm(b-c) if oda else .235);bone(c)
        h,k,f=world(bones[leg:leg+3]);bone(h,k,np.linalg.norm(h-k) if oda else .38);bone(k,f,np.linalg.norm(k-f) if oda else .35);bone(f)
        # The coat is a single closed surface over two moving knees. Mix
        # both thighs at the centre seam, then turn the hem over the shins.
        if not oda:
            lower=(y<.982)&(abs(x)<.327)
            part=smooth((s*x+.081)/.162)
            calf=smooth((.595-y)/.183)
            toe=smooth((.17-y)/.088)
            if s<0:weight[lower]=0
            weight[lower,start+3:start+6]=(np.c_[1-calf,calf-toe,toe]*part[:,None])[lower]
        # Stabilize the wrist all the way around its circumference.
        outer=(s*x>(.254 if oda else .365))&(y<(1.107 if oda else 1.17))
        outer&=(weight[:,start]+weight[:,start+1])>.66
        weight[outer]=0;weight[outer,start+1]=1
    for _ in range(5):weight=filt@weight
    if oda:
        weight*=1-back[:,None]
        weight[:,1]+=back
    ids=np.argsort(-weight,axis=1)[:,:4];blend=np.take_along_axis(weight,ids,axis=1)
    blend/=blend.sum(1)[:,None]
    assert np.isfinite(blend).all()
    # Independent mouth, upper lid and brow deformations in bind space.
    u,d=400+x*2500,(1.91-y)*2500
    line=655 if oda else 565
    e=u-np.where(x<0,303 if oda else 313,494 if oda else 485)
    eyelid=d-(465 if oda else 389)-.00175*e**2
    mask=smooth((.085-abs(x))/.032)*smooth((z-.032)/.032)
    jaw=mask*smooth((d-line+6)/14)*smooth((97-abs(u-400))/49)*smooth((line+131-d)/68)
    blink=mask*smooth((62-abs(e))/34)*smooth((43-abs(eyelid))/27)*np.clip(eyelid-3,-17,16)*.00034
    brow=mask*np.exp(-((d-(416 if oda else 342))/24)**2-((abs(u-400)-57)/66)**2)
    # Side locks and lower hem retain secondary motion during the lunge.
    locks=smooth((1.71-y)/.23)*smooth((y-1.31)/.16)*smooth((-z-.052)/.051)
    hem=smooth((.73-y)/.34)*smooth((y-.316)/.059)
    delta=np.c_[jaw*.012,blink,brow*(.003 if oda else -.004),np.zeros(len(y)) if oda else locks*.085-hem*.085]
    material=np.select([detail,y[q].mean(1)>1.534,y[q].mean(1)<.19],[1,2,3],0)
    print(name,len(v),'welded points',len(q),'triangles')
    with open('docs/'+name+'.bin','wb') as out:
        out.write(struct.pack('<II',len(v),4))
        out.write(np.asarray(bind,dtype='<f').transpose(0,2,1).tobytes())
        out.write(np.rint(np.c_[pos,delta]*30000).astype('<i2').tobytes())
        out.write(np.c_[ids,np.rint(255*blend)].astype('u1').tobytes())
        fit['batches'](out,q,uv,material)
def layer(src,p):
    run(['magick',src,'-alpha','off','-depth','8','RGB:'+str(p)],check=True)
    return p
def encode(tmp,name,height):
    dest=Path('docs/art/chapter02')/(name+'.webp')
    run(['magick','-size','4096x'+str(height),'-depth','8','RGB:'+str(tmp/'out'),
         '-quality','96',dest],check=True)
    run(['magick',dest,'-resize','896x896','-quality','94',dest.parent.parent/dest.name],check=True)

def materials(tmp,path):
    refs=[layer('production/concepts/'+s+'.png',tmp/(s.split('/')[0]+'.rgb')) for s in ['satsuki','oda-v12/portrait']]
    shader=tmp/'cast'
    run(['g++','-O3','-fopenmp','-std=c++17','tools/cast-skin.cpp','-o',shader],check=True)
    palm=layer('docs/art/chapter02/portrait.webp',tmp/'palm')
    seal=layer('production/concepts/fire-approved.webp',tmp/'seal.rgb')
    with open(tmp/'out','wb') as f:run([shader,palm,*refs,seal],stdout=f,check=True)
    encode(tmp,'cast',2732)
    if '--portraits-only' in sys.argv:return
    run(['g++','-O3','-std=c++17','tools/mesh-bake.cpp','-o',shader],check=True)
    for name,ref in zip(sources,refs):
        v,q,uv,_,_,images=load(path,name)
        layers=[]
        for i,img in enumerate(images):
            assert struct.unpack_from('>II',img,16)==(4096,4096)
            dest=tmp/str(i);dest.write_bytes(img)
            layers.append(layer(dest,tmp/(str(i)+'.rgb')))
        # Cover chart borders in the base atlas using the same landmarks
        # as the close-up pass. Do not project into the visor or the fringe.
        x,y,z=v.T
        if name=='officer':
            attrs=fit['landmarks'](np.c_[x,-z,y-.95])
        else:
            coords,patch=portrait(v,False)
            d=(1.91-y)*2500
            mask=smooth((d-189)/126)*smooth((685-d)/36)*smooth((z-.021)/.053)
            mask*=smooth((.078-abs(x))/.02)*smooth((d-113-abs(x-.009)*2380)/122)
            attrs=np.c_[coords,np.maximum(mask,patch),smooth((y-1.42)/.16)]
        commands=np.dstack((uv*4096-.5,attrs[q])).astype('<f')
        with (tmp/'out').open('wb') as f:
            run([shader,name,*layers,ref],input=commands.tobytes(),stdout=f,check=True)
        encode(tmp,name,4096)

if __name__=='__main__':
    path=Path(sys.argv[1])
    if '--textures-only' not in sys.argv:
        for name in sources:write(name,load(path,name),path)
    if '--mesh-only' not in sys.argv:
        with tempfile.TemporaryDirectory() as tmp:materials(Path(tmp),path)
