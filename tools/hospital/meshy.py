"""From project root: python tools/hospital/meshy.py path/to/Nightseal-*.glb
Preserve the original two Meshy exports outside the public game tree.
"""
import json,struct,io,sys,hashlib,runpy
from pathlib import Path
import numpy as np
from PIL import Image

batches=runpy.run_path('tools/mesh-fit.py')['batches']
assets={
    '0586557a19b7c5dfed6232badef3ddea5fba287bd463b5f268253a628c3da0e9':'patient',
    '50df7c6a6bf08f5c90de28a615c36199cf24f3f5760b50113b16fb8ee32c6e25':'coldcase'
}
def decode(path):
    raw=Path(path).read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    j=json.loads(raw[20:n+20]);buf=memoryview(raw)[n+28:]
    def view(i):
        v=j['bufferViews'][i];a=v.get('byteOffset',0)
        return buf[a:a+v['byteLength']]
    def acc(i):
        a=j['accessors'][i]
        return np.frombuffer(view(a['bufferView']),dtype={5126:'<f',5121:'B',5123:'<u2',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
    p=j['meshes'][0]['primitives'][0]
    attrs={k:acc(i) for k,i in p['attributes'].items()}
    base=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    color=Image.open(io.BytesIO(view(j['images'][j['textures'][base]['source']]['bufferView'])))
    return j,acc,attrs,acc(p['indices']).reshape(-1,3),color

def skeleton(f,j,acc,attrs,keep,v):
    skin=j['skins'][0]
    joints=skin['joints']
    n=len(joints)
    nodes=[j['nodes'][i] for i in joints]
    parent=np.full(n,-1,'<i4')
    for i,node in enumerate(nodes):
        for child in node.get('children',[]):
            if child in joints:parent[joints.index(child)]=i
    assert n==52 and np.all(parent<np.arange(n)) and np.all(parent[1:]>=0)
    assert nodes[0]['name'].endswith(':Hips') and nodes[5]['name'].endswith(':Head')
    sequences={a['name']:a for a in j['animations']}
    clips=[]
    for name in ('Walking','Running','Zombie_Scream','Attack','Charged_Ground_Slam','dying_backwards'):
        a=sequences[name]
        size=len(acc(a['samplers'][0]['input']))
        clip=np.empty((size,n,7),'<f4')
        for i,node in enumerate(nodes):
            clip[:,i,:3]=node.get('translation',[0,0,0])
            clip[:,i,3:]=node.get('rotation',[0,0,0,1])
            assert np.allclose(node.get('scale',1),1,atol=1e-4)
        for ch in a['channels']:
            target=ch['target']
            if target['node'] not in joints:continue
            i=joints.index(target['node'])
            sm=a['samplers'][ch['sampler']]
            values=acc(sm['output'])
            assert np.allclose(acc(sm['input']).ravel(),np.arange(size)/30,atol=1e-5)
            if target['path']=='rotation':clip[:,i,3:]=values
            elif target['path']=='translation':clip[:,i,:3]=values
            else:assert np.allclose(values,1,atol=1e-4)
        assert np.isfinite(clip).all()
        clips.append(clip)
    f.write(struct.pack('<7I',n,*map(len,clips)))
    f.write(parent.tobytes())
    f.write(acc(skin['inverseBindMatrices']).astype('<f4').tobytes())
    for clip in clips:f.write(clip.tobytes())
    # Surface loader reads four signed shorts per bind vertex, last one reserved.
    assert np.max(abs(v))*16000<32767
    f.write(np.rint(np.c_[v,np.zeros(len(v))]*16000).astype('<i2').tobytes())
    weights=attrs['WEIGHTS_0'][keep]
    order=np.argsort(-weights,axis=1)
    ids=np.take_along_axis(attrs['JOINTS_0'][keep],order,axis=1)
    blend=np.take_along_axis(weights,order,axis=1)
    assert np.allclose(blend.sum(1),1,atol=.001) and ids.max()<n
    f.write(np.c_[ids,np.rint(blend*255)].astype('u1').tobytes())

def bake(path):
    name=assets[hashlib.sha256(path.read_bytes()).hexdigest()]
    j,acc,attrs,tri,color=decode(path)
    v,keep,idx=np.unique(attrs['POSITION'],axis=0,return_index=True,return_inverse=True)
    q=idx.ravel()[tri]
    uv=attrs['TEXCOORD_0'][tri]
    assert color.size==(4096,4096) and len(v)<65536 and len(q)==30000
    assert uv.min()>=-1e-4 and uv.max()<=1.0001
    with (Path('docs/hospital')/(name+'.bin')).open('wb') as f:
        f.write(struct.pack('<II',len(v),1))
        if name=='patient':
            skeleton(f,j,acc,attrs,keep,v)
        else:
            # Preserve the original aspect. Centre the feet at the table origin.
            v-=(v.max(0)+v.min(0))*.5
            v[:,1]-=v[:,1].min()
            v*=.60/np.ptp(v[:,0])
            print(name,'metres',np.ptp(v,axis=0))
            f.write(v.astype('<f4').tobytes())
        batches(f,q,uv,np.zeros(len(q),int))
    # Source is the native base-colour map from the GLB, never the concept art.
    color.save('docs/art/chapter06/'+name+'.webp',quality=96,method=5)
    color.resize((2048,2048),Image.Resampling.LANCZOS).save('docs/art/mobile/'+name+'.webp',quality=94)
    color.resize((1024,1024),Image.Resampling.LANCZOS).save('docs/art/'+name+'.webp',quality=94)

if __name__=='__main__':
    for arg in sys.argv[1:]:bake(Path(arg))
