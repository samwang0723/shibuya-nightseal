"""Save native Meshy skeletons, walking clips and the three Shibuya surfaces."""
from cast import Path,sys,decode,subdivide,diffuse,smooth,fit,run,np,struct,layer
import tempfile
sources={
 'suited':('235936c1cae66923c10991ee9d3789371fcedad45edd887552aab0ba53f9fe20',
           [[-.076,1.746,.157],[.001,1.748,.155],[-.033,1.66,.12]]),
 'female':('92c3062f4644469bcf9a3ea739025e3f7bb38efba1dd723c77482f6522d7e571',
           [[-.038,1.758,.1],[.036,1.758,.097],[.002,1.678,.055]]),
 'overalls':('7053084f44428054c7fdfbd661bb16e9868d502ec8994acc0d6f95d29693d4f8',
             [[-.036,1.774,.205],[.042,1.774,.21],[.001,1.686,.177]])}
def bake(path,tag,tmp):
    digest,markers=sources[tag]
    j,acc,view=decode(path,('zombie_'+tag,digest))
    model=walking_mesh(j,acc,tag,markers)
    if '--mesh-only' in sys.argv:return
    paint(j,view,tmp,tag,model)

def walking_mesh(j,acc,tag,markers):
    skin=j['skins'][0]
    joints=skin['joints']
    nodes=[j['nodes'][i] for i in joints]
    names=[n['name'].split(':')[-1] for n in nodes]
    parent=np.full(len(joints),-1,dtype='<i4')
    for i,n in enumerate(nodes):
        for child in n.get('children',[]):
            if child in joints:parent[joints.index(child)]=i
    assert np.all(parent<np.arange(len(joints))) and np.all(parent[1:]>=0)
    drivers=[names.index(k) for k in ['Hips','Spine','Head','RightArm','RightForeArm','LeftArm','LeftForeArm']]
    inverse=acc(skin['inverseBindMatrices'])
    walk=next(a for a in j['animations'] if a['name']=='Walking')
    times=acc(walk['samplers'][0]['input']).ravel()
    assert np.allclose(times,np.arange(len(times))/30,atol=1.e-4)
    frames=np.empty((1+len(times),len(joints),7),dtype='<f4')
    for i,n in enumerate(nodes):
        frames[:,i,:3]=n.get('translation',[0,0,0])
        frames[:,i,3:]=n.get('rotation',[0,0,0,1])
        assert np.allclose(n.get('scale',1),1,atol=1e-4)
    for c in walk['channels']:
        target=c['target']
        if target['node'] not in joints:continue
        i=joints.index(target['node'])
        a=walk['samplers'][c['sampler']]
        values=acc(a['output'])
        if target['path']=='rotation':frames[1:,i,3:]=values
        elif target['path']=='translation':frames[1:,i,:3]=values
        else:assert np.allclose(values,1,atol=1e-4)
    prim=j['meshes'][0]['primitives'][0];p=prim['attributes']
    pos,tc,ids,skin=[acc(p[k]) for k in ['POSITION','TEXCOORD_0','JOINTS_0','WEIGHTS_0']]
    weights=np.zeros((len(pos),len(joints)))
    np.add.at(weights,(np.arange(len(pos))[:,None],ids),skin)
    v,keep,idx=np.unique(pos,axis=0,return_index=True,return_inverse=True)
    tri=acc(prim['indices']).reshape(-1,3)
    q=idx.ravel()[tri];v=v.astype(float);uv=tc[tri].astype(float);weights=weights[keep]
    # Keep the full silhouette and subdivide at the face and fingers, with
    # extra support across coarse edges that bend at the shoulder and elbow.
    v,q,uv,weights=subdivide(v,q,uv,weights,lambda p:((p[:,1]>1.565)&(p[:,2]>0))|((abs(p[:,0])>.26)&(p[:,1]<1.064)&(p[:,1]>.736)))
    v,q,uv,weights=subdivide(v,q,uv,weights,None)
    if tag=='hero':
        v,q,uv,weights=subdivide(v,q,uv,weights,lambda p:(p[:,1]>1.508)&(p[:,2]>.022)&(abs(p[:,0])<.117))
    if tag=="female":
        # Additional loops across the torn sleeve / armpit boundary.
        v,q,uv,weights=subdivide(v,q,uv,weights,lambda v:(v[:,1]>1.119)&(v[:,1]<1.501)&(abs(v[:,0])>.086))
    filt=diffuse(q,len(v))
    for _ in range(2):
        v+=.32*(filt@v-v)
        weights=filt@weights
    ids=np.argsort(-weights,axis=1)[:,:4]
    blend=np.take_along_axis(weights,ids,axis=1);blend/=blend.sum(1)[:,None]
    assert len(v)<65536 and np.isfinite(blend).all()
    x,y,z=v.T
    a,b,c=markers[2]
    jaw=smooth((b+.018-y)/.034)*smooth((y-b+.094)/.037)*smooth((.069-abs(x-a))/.038)*smooth((z-c+.061)/.041)
    detail=(y>(1.455 if tag=='hero' else 1.564))&(abs(x)<.18)
    flags=detail[q].all(1).astype(int)
    print(tag,'bones',len(nodes),'vertices',len(v),'triangles',len(q),'max jaw',jaw.max())
    dest=tag if tag=='hero' else 'infected-'+tag
    with open('docs/'+dest+'.bin','wb') as f:
        f.write(struct.pack('<IIII7I',len(v),2,len(joints),len(times),*drivers))
        f.write(parent.tobytes());f.write(np.array(markers,'<f').tobytes())
        f.write(inverse.astype('<f').tobytes());f.write(frames.tobytes())
        f.write(np.rint(np.c_[v,jaw]*16000).astype('<i2').tobytes())
        f.write(np.c_[ids,np.rint(255*blend)].astype('u1').tobytes())
        fit['batches'](f,q,uv,flags)
    return v,q,uv,x,y,z,jaw,flags,prim,c,dest

def paint(j,view,tmp,tag,model):
    v,q,uv,x,y,z,jaw,flags,prim,c,dest=model
    material=j['materials'][prim['material']]
    def source(idx):
        img=j['images'][j['textures'][idx]['source']]
        content=view(img['bufferView'])
        assert struct.unpack_from('>II',content,16)==(4096,4096)
        return content
    albedo=source(material['pbrMetallicRoughness']['baseColorTexture']['index'])
    normal=source(material['normalTexture']['index'])
    src=tmp/'mesh.png';src.write_bytes(albedo)
    master=Path('docs/art/chapter01')/(dest+'.webp')
    depth=tmp/'normal.png';depth.write_bytes(normal)
    coords=np.c_[400+x*2500,(1.91-y)*2500,(z>c-.055).astype(float),jaw]
    commands=np.dstack((uv[flags>0]*4096-.5,coords[q[flags>0]])).astype('<f')
    with (tmp/'out').open('wb') as f:
        run([tmp/'shader',tag,layer(src,tmp/'albedo'),layer(depth,tmp/'normal')],
            input=commands.tobytes(),stdout=f,check=True)
    run(['magick','-size','4096x4096','-depth','8','RGB:'+str(tmp/'out'),'-quality','96',master],check=True)
    run(['magick',master,'-resize','768x768','-quality','94',master.parent.parent/master.name],check=True)
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        run(['g++','-O3','-std=c++17','tools/mesh-bake.cpp','-o',Path(tmp)/'shader'],check=True)
        for name in sources:bake(Path(sys.argv[1]),name,Path(tmp))
