"""python tools/shinobi.py /path/to/uploads /path/to/cache [--mesh-only]
Keep the four clips and bind matrices. Only replace the base colour and ORM.
The FP pass also exports two welded, subdivided original palms and thumbs.
"""
import hashlib,json,struct,runpy,sys
from pathlib import Path
import numpy as np
from subprocess import run
cast=runpy.run_path("tools/cast.py")
source=("shinobi","1b1cda0401fb92a0dffee93bf00beab3140264c540b47c0e561dd51bf4646b69")
j,acc,view=cast['decode'](Path(sys.argv[1]),source)
tmp=Path(sys.argv[2]).resolve();tmp.mkdir(exist_ok=True,parents=True)
prim=j['meshes'][0]['primitives'][0];p=prim['attributes']
v,tc=[acc(p[k]) for k in ['POSITION','TEXCOORD_0']]
tri=acc(prim['indices']).reshape(-1,3)
assert len(j['skins'][0]['joints'])==24 and [x['name'] for x in j['animations']]==['Running','Walking','Block1','Block2']
def palms():
    with open('docs/shinobi.bin','wb') as out:
        for i in range(2):
            a,b,c=v.T*1000
            h=a*(1-2*i)
            u=c+94*i
            z=b-(1348 if i else 1361)+.071*(h-800)
            # The source bridges all four fingers up to the last joint.
            # Clip their common shell at the knuckle arc. Keep the entire thumb.
            retain=(h>493)&((h<815-abs(u-27)*.21)|((u>67)&(z<0)))
            selected=tri[(retain[tri]).all(1)]
            pos,idx=np.unique(np.c_[u,h,z][selected.ravel()],axis=0,return_inverse=True)
            q=idx.reshape(-1,3);dummy=np.zeros((len(q),3,2));skin=np.zeros((len(pos),1))
            for _ in range(2):
                pos,q,dummy,skin=cast['subdivide'](pos,q,dummy,skin,lambda v:v[:,1]>0)
                avg=cast['diffuse'](q,len(pos))
                for _ in range(2):pos+=.47*(avg@pos-pos)
            assert len(pos)<65536
            out.write(struct.pack('<II',len(pos),q.size))
            out.write(pos.astype('<f').tobytes());out.write(q.astype('<H').tobytes())
            if q.size%2:out.write(bytes(2))
            print('player palm',i,len(pos),len(q))
palms()
from infected import walking_mesh
walking_mesh(j,acc,'hero',[[-.04,1.611,.094],[.021,1.611,.098],[-.009,1.556,.11]])
if '--mesh-only' in sys.argv:sys.exit(0)
def command(*args,**options):
    run(args,cwd=tmp,check=True,**options)
(tmp/'original.png').write_bytes(view(j['images'][1]['bufferView']))
command('magick','original.png','-alpha','off','-depth','8','RGB:original.rgb')
shader=tmp/'brush'
command('g++','-O3','-fopenmp','-ffast-math',Path('tools/shinobi.cpp').resolve(),'-o',shader)
command(shader,'original.rgb',input=np.c_[tc*4096-.5,v*1000][tri].astype('<f').tobytes())
albedo=Path('docs/art/chapter01/hero.webp').resolve()
command('magick','-size','4096x4096','-depth','8','RGB:body.rgb','-quality','96',albedo)
command('magick',albedo,'-resize','960x960','-quality','94',Path('docs/art/hero.webp').resolve())
for key in ['body','finish','hands']:
    dst=Path('docs/art/chapter01/shinobi.webp').resolve() if key=='hands' else tmp/(key+'.jpg')
    command('magick','-size','4096x4096','-depth','8','RGB:'+key+'.rgb','-sampling-factor','4:4:4','-quality','96',dst)
command('magick',dst,'-resize','768x768','-quality','95',Path('docs/art/shinobi.webp').resolve())
# Repack just two image buffer views, preserving all nodes, channels, weights,
# the original 4K normal map and the GLTF sampler structure.
images={}
for i,key in [(1,'body'),(2,'finish')]:
    img=j['images'][i];img['mimeType']='image/jpeg'
    images[img['bufferView']]=(tmp/(key+'.jpg')).read_bytes()
blob=bytearray()
for i,desc in enumerate(j['bufferViews']):
    chunk=images.get(i,view(i))
    desc.update(byteOffset=len(blob),byteLength=len(chunk))
    blob+=chunk;blob+=bytes(-len(blob)%4)
j['buffers'][0]['byteLength']=len(blob)
data=json.dumps(j,separators=(',',':')).encode()
data+=b' '*(-len(data)%4)
file=Path('docs/hero/Shinobi.glb')
file.write_bytes(struct.pack('<4sIIII',b'glTF',2,len(data)+len(blob)+28,len(data),0x4E4F534A)+data+struct.pack('<II',len(blob),0x004E4942)+blob)
print(file,file.stat().st_size)
