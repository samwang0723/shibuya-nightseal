"""Extract supplied Meshy actions and original albedo, without resampling up."""
from cast import Path,sys,decode,fit,np,struct,run
from scipy.spatial.transform import Rotation
j,acc,view=decode(Path(sys.argv[1]),('Golden_Stillness','956584a7d2ade4af1487234266481e29bd3ee63e14b957ebc2723c4cd39b7779'))
prim=j['meshes'][0]['primitives'][0]
skin=j['skins'][0]
joints=skin['joints']
nodes=[j['nodes'][i] for i in joints]
parents=np.full(len(nodes),-1)
for i,node in enumerate(nodes):
    for child in node.get('children',[]):
        if child in joints:parents[joints.index(child)]=i
assert np.all(parents<np.arange(len(joints)))
inv=acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
v,uv,idx,weights=[acc(prim['attributes'][k]) for k in ('POSITION','TEXCOORD_0','JOINTS_0','WEIGHTS_0')]
tri=acc(prim['indices']).reshape(-1,3)
pts,keep,ids=np.unique(v,axis=0,return_index=True,return_inverse=True)
faces=ids.ravel()[tri]
assert len(pts)<65536
clips=[]
for name in ['Walking','Formal_Bow','Listening_Gesture','Depressed_Full_Turn_Left']:
    a=next(a for a in j['animations'] if a['name']==name)
    times=acc(a['samplers'][0]['input']).ravel()
    assert np.allclose(times,np.arange(len(times))/30,atol=1e-4)
    M=np.broadcast_to(np.eye(4),(len(times),len(joints),4,4)).copy()
    for channel in a['channels']:
        s=a['samplers'][channel['sampler']]
        t=channel['target']
        bone=joints.index(t['node'])
        val=acc(s['output'])
        if t['path']=='rotation':M[:,bone,:3,:3]=Rotation.from_quat(val).as_matrix()
        elif t['path']=='translation':M[:,bone,:3,3]=val
        else:assert np.allclose(val,1,atol=1e-4)
    print(name,len(times),M[:,0,:3,3].min(0),M[:,0,:3,3].max(0))
    # Walk in place; let the supplied bow and listening gesture retain their root motion.
    if name=='Walking':M[:,0,0,3]=M[:,0,2,3]=0
    for i,p in enumerate(parents):
        if p>=0:M[:,i]=M[:,p]@M[:,i]
    print('head trajectory at 1s intervals',np.round(M[::30,5,:3,3],3))
    clips.append((M@inv)[:,:,:3].astype('<f'))
with open('docs/abbot.bin','wb') as f:
    f.write(struct.pack('<7I',len(pts),1,len(joints),*map(len,clips)))
    for clip in clips:f.write(clip.tobytes())
    f.write(np.rint(np.c_[pts,pts[:,0]*0]*16000).astype('<i2').tobytes())
    f.write(np.c_[idx[keep],np.rint(weights[keep]*255)].astype('u1').tobytes())
    fit['batches'](f,faces,uv[tri],np.zeros(len(faces),dtype=int))
mat=j['materials'][0]['pbrMetallicRoughness']
img=j['textures'][mat['baseColorTexture']['index']]['source']
pixels=view(j['images'][img]['bufferView'])
assert struct.unpack_from('>II',pixels,16)==(4096,4096)
out='docs/art/chapter05/abbot.webp'
run(['magick','png:-','-quality','97',out],input=pixels,check=True)
for folder,w in [('',1024),('mobile/',2048)]:
    run(['magick',out,'-resize',str(w),'-quality','92','docs/art/'+folder+'abbot.webp'],check=True)
