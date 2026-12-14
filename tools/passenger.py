"""Bake Yuta from the supplied 52-joint Meshy asset. Inputs stay untouched."""
from cast import (Path,sys,np,run,struct,sources,load,fit,subdivide,diffuse,smooth,layer,encode)
sources['passenger']=('Rainbound_Resolve','c085220afe277a424555010b99b224c3b588e0fbe058b1add671897910ea03ae')

def prepare(data,tmp):
    v,q,uv,w,bones,images=data
    target=np.array([0,1,1,1,1,2,1,9,10]+[11]*16+[1,3,4]+[5]*16+[12,13,14,14,6,7,8,8])
    weights=np.stack([w[:,target==i].sum(1) for i in range(15)]+[w[:,13:16].sum(1)],1)
    for rule in [lambda p:p[:,1]>=0,lambda p:((p[:,1]>1.56)&(p[:,1]<1.81)&(p[:,2]>.022))|((abs(p[:,0])>.36)&(p[:,1]<1.1)),
                 lambda p:((p[:,1]>1.664)&(p[:,1]<1.765)&(p[:,2]>.053)&(abs(p[:,0])<.065))|((p[:,0]>.38)&(p[:,1]<.951)),None]:
        v,q,uv,weights=subdivide(v,q,uv,weights,rule)
    filt=diffuse(q,len(v))
    for _ in range(3):v+=.52*(filt@v-v)
    x,y,z=v.T
    # Soften the ridge of the open eye sockets under the closed lids.
    # Keep the brow, tear duct, nose bridge, cheeks and wet hair intact.
    lids=smooth((z-.044)/.024)*np.exp(-((abs(x)-.035)/.019)**4-((y-1.729)/.014)**4)
    for _ in range(7):z+=.44*lids*(filt@z-z)
    head=smooth((y-1.535)/.082)
    m=y>1.535
    weights[m]=0;weights[m,1]=1-head[m];weights[m,2]=head[m]
    for _ in range(4):weights=filt@weights
    flex=weights[:,15]*smooth((.932-y)/.105)*.026
    weights=weights[:,:15]
    scale=.9
    pos=(v-bones[0])*scale
    def frame(idx,down=None):
        A=np.eye(4)
        if down:
            up=bones[idx]-bones[down]
            ey=up/np.linalg.norm(up)
            ex=np.cross(ey,[0.,0.,1.]);ex/=np.linalg.norm(ex)
            A[:3,:3]=[ex,ey,np.cross(ex,ey)]
        A[:3,3]=-A[:3,:3]@((bones[idx]-bones[0])*scale)
        return A
    bind=[np.eye(4),np.eye(4),frame(5)]
    wrist=np.zeros((len(pos),4))
    stage=np.zeros_like(pos)
    for sign,arm,leg,start in [(-1,26,48,3),(1,7,44,9)]:
        bind.extend([frame(arm,arm+1),frame(arm+1,arm+2),frame(arm+2,arm+3),
                     frame(leg,leg+1),frame(leg+1,leg+2),frame(leg+2)])
        # Work in each wrist's local frame (mm), unifying the left/right
        # dorsal surfaces without mirroring the cord on the left wrist.
        handframe=bind[start+2]
        hx,hy,hz=((pos@handframe[:3,:3].T+handframe[:3,3])*1000).T
        hx=hx*sign
        region=(x*sign>.25)&(y<1.25)
        width=.84*hz-.543*hx
        rear=.84*hx+.543*hz
        wrist[region]=np.c_[width,-hy,300+rear,sign*np.ones(len(hy))][region]
        pivot=(bones[arm]-bones[0])*scale
        turn=np.array([[0.,-sign,0.],[sign,0.,0.],[0.,0.,1.]])
        for j in range(3):
            R=bind[start+j]
            stage+=((pos@R[:3,:3].T+R[:3,3])@turn.T+pivot)*weights[:,start+j,None]
            pivot=pivot+[sign*scale*np.linalg.norm(bones[arm+j+1]-bones[arm+j]),0,0]
    stage+=pos*weights[:,[0,1,2,6,7,8,12,13,14]].sum(1)[:,None]
    stage[:,1]+=bones[0,1]*scale
    print('Studio limits',stage.min(0),stage.max(0),'points',len(v),'triangles',len(q))
    np.savez(tmp/'mesh.npz',v=stage[:,[0,2,1]]*[1,-1,1],q=q,uv=uv*[1,-1]+[0,1])
    assert len(v)<65536 and np.max(abs(pos))<1.08
    ids=np.argsort(-weights,axis=1)[:,:4];blend=np.take_along_axis(weights,ids,axis=1)
    blend/=blend.sum(1)[:,None]
    assert np.isfinite(blend).all()
    # The native hair, eyes, hoodie and threads all use a single UV atlas.
    face=(y>1.587)&(y<1.823)&(z>.036)&(abs(x)<.084)
    hand=(abs(x)>.32)&(y<1.123)
    material=np.select([face[q].all(1)|hand[q].all(1),y[q].mean(1)>1.534,y[q].mean(1)<.19],[1,2,3],0)
    delta=np.zeros((len(v),4));delta[:,3]=flex
    with open('docs/passenger.bin','wb') as f:
        f.write(struct.pack('<II',len(v),4))
        f.write(np.asarray(bind,dtype='<f').transpose(0,2,1).tobytes())
        f.write(np.rint(np.c_[pos,delta]*30000).astype('<i2').tobytes())
        f.write(np.c_[ids,np.rint(255*blend)].astype('u1').tobytes())
        fit['batches'](f,q,uv,material)
    if '--mesh-only' in sys.argv:return
    src=[]
    for i,img in enumerate(images):
        assert struct.unpack_from('>II',img,16)==(4096,4096)
        p=tmp/('base.png' if i==0 else 'normal.png')
        p.write_bytes(img);src.append(layer(p,tmp/(str(i)+'.rgb')))
    # Parameterize both lids in face space, with their inner corners
    # toward u=0. Eyelid shading remains continuous across UV seams.
    u=400+x*2500;d=(1.91-y)*2500
    coords=np.c_[u,d,smooth((z-.032)/.027),z]
    detail=(d>262)&(d<752)&(abs(x)<.09)&(z>.025)
    t=detail[q].any(1)
    def commands(mask,space):
        return np.dstack((uv[mask]*4096-.5,space[q[mask]])).astype('<f')
    commands=np.vstack([commands(t,coords),commands((wrist[q,2]>100).all(1),wrist)])
    shader=tmp/'shader'
    run(['g++','-O3','-std=c++17','tools/mesh-bake.cpp','-o',shader],check=True)
    with (tmp/'out').open('wb') as f:
        run([shader,'passenger',*src],input=commands.tobytes(),stdout=f,check=True)
    encode(tmp,'passenger',4096)
if __name__=='__main__':
    tmp=Path(sys.argv[2]);tmp.mkdir(exist_ok=True,parents=True)
    prepare(load(Path(sys.argv[1]),'passenger'),tmp)
