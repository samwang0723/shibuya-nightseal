"""python tools/shinobi.py /path/to/uploads /path/to/cache [--mesh-only]
Keep the four clips and bind matrices. Rebuild the prologue mesh, base colour and ORM.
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
# Shape the temples, wet hair, brow and jaw in bind space. Keep the old
# coordinates as the painter's landmarks so the atlas follows the sculpt.
src=v
v=v.copy()
x,h,z=src.T*1000
l=x+8
a=abs(l)
def fade(lo,hi,d):return cast['smooth']((d-lo)/(hi-lo))
def hill(dx,dy,sx,sy):return np.exp(-((dx/sx)**2+(dy/sy)**2))
head=fade(1470,1535,h)*fade(149,97,a)
fore=head*fade(51,96,z)
hair=fade(1630,1692,h)*head
v[:,0]-=l*(.113*hair+.064*fore*hill(a-55,h-1554,31,40))*.001
v[:,1]+=(fore*(-2*hill(a-29,h-1624,23,5)-3.6*hill(l,h-1518,27,13))-hair*11)*.001
v[:,2]+=(-.124*hair*z+fore*(3*hill(a-27,h-1621,20,7)-3*hill(a-30,h-1611,19,6)+
            3.7*hill(a-40,h-1594,19,11)-4*hill(l,h-1576,13,17)+3*hill(l,h-1522,17,15)))*.001
images={}
def patch(key,values):
    d=j['accessors'][p[key]]
    assert d.get('byteOffset',0)==0 and len(view(d['bufferView']))==values.size*4
    images[d['bufferView']]=values.astype('<f').tobytes()
    for op in ['min','max']:
        if op in d:d[op]=getattr(values,op)(axis=0).tolist()
patch('POSITION',v)
# Preserve the source artist's split normals, applying only the delta
# between the area-weighted normals before and after sculpting.
def normals(points):
    a,b,c=points[tri].transpose(1,0,2)
    n=np.zeros_like(points)
    np.add.at(n,tri,np.cross(b-a,c-a)[:,None,:])
    return n/np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True))
n=acc(p['NORMAL'])+normals(v)-normals(src)
n/=np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True))
patch('NORMAL',n)
if 'TANGENT' in p:
    tangents=acc(p['TANGENT']).copy()
    t=tangents[:,:3];t-=np.sum(t*n,axis=1,keepdims=True)*n
    t/=np.maximum(1e-10,np.linalg.norm(t,axis=1,keepdims=True))
    patch('TANGENT',tangents)
from infected import walking_mesh
walking_mesh(j,lambda i:v if i==p['POSITION'] else acc(i),'hero',[[-.04,1.611,.094],[.021,1.611,.098],[-.009,1.556,.11]])
if '--mesh-only' in sys.argv:sys.exit(0)
def command(*args,**options):
    run(args,cwd=tmp,check=True,**options)
(tmp/'original.png').write_bytes(view(j['images'][1]['bufferView']))
command('magick','original.png','-alpha','off','-depth','8','RGB:original.rgb')
cast['layer']('production/concepts/hero-scan.png',tmp/'portrait.rgb')
shader=tmp/'brush'
command('g++','-O3','-fopenmp','-ffast-math',Path('tools/shinobi.cpp').resolve(),'-o',shader)
command(shader,'original.rgb',input=np.c_[tc*4096-.5,src*1000][tri].astype('<f').tobytes())
albedo=Path('docs/art/chapter01/hero.webp').resolve()
command('magick','-size','4096x4096','-depth','8','RGB:body.rgb','-quality','96',albedo)
command('magick',albedo,'-resize','960x960','-quality','94',Path('docs/art/hero.webp').resolve())
for key in ['body','finish']:
    dst=tmp/(key+'.jpg')
    command('magick','-size','4096x4096','-depth','8','RGB:'+key+'.rgb','-sampling-factor','4:4:4','-quality','96',dst)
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
