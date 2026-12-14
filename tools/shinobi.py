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
# Rebuild the nasal tip in millimetres. Avoid the flat horizontal shelf
# between the bridge and the upper lip when seen from below in the rain.
nose=fore*hill(l-1,h-1574,21,17)
v[:,0]-=l*nose*.117*.001
v[:,1]+=nose*(-1.7+1.4*hill(l,h-1571,8,6))*.001
v[:,2]+=nose*(3.2*hill(l-1,h-1576,9,7)-1.75*hill(a-10,h-1570,6,6))*.001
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
# Each tapered lock is attached to the head joint. A triangular section
# keeps both edges visible at oblique angles. Reuse scalp UVs, choosing
# actual hair vertices in the crown rather than painting on the forehead.
locks=[
 ((-3,1699,121),(11,1685,166),(28,1644,160),(16,1622,135),4.6),
 ((1,1703,121),(34,1674,162),(15,1643,162),(28,1616,132),3.4),
 ((-2,1700,121),(34,1675,154),(39,1654,157),(31,1629,138),4.5),
 ((2,1698,118),(44,1673,164),(34,1633,148),(40,1613,122),3.4),
 ((-4,1708,117),(-9,1678,161),(-16,1652,145),(-4,1633,134),2.1),
 ((-10,1701,109),(-41,1689,151),(-41,1641,150),(-30,1618,124),2.9),
 ((-8,1704,114),(-39,1686,151),(-48,1641,141),(-42,1624,131),2.2),
 ((42,1688,87),(77,1651,120),(76,1608,92),(62,1576,90),3.55),
 ((46,1682,78),(86,1651,103),(81,1616,74),(72,1594,68),3.1),
 ((50,1681,68),(91,1663,88),(87,1613,71),(72,1589,78),2.7),
 ((-9,1704,108),(-33,1692,159),(-28,1648,154),(-11,1624,132),2.15),
 ((-6,1702,110),(-35,1685,169),(-29,1647,147),(-17,1634,131),1.18),
 ((-9,1699,119),(-23,1673,159),(-49,1672,141),(-49,1618,126),2.8),
 ((-15,1706,105),(-44,1683,146),(-65,1654,126),(-54,1599,111),1.9),
 ((-11,1699,117),(-44,1657,160),(-64,1654,119),(-45,1612,121),1.4),
 ((-31,1690,113),(-51,1680,119),(-73,1637,104),(-73,1608,82),1.65),
 ((-3,1691,123),(21,1681,159),(-4,1641,147),(12,1623,135),2.3),
 ((-2,1694,121),(28,1673,162),(13,1646,153),(23,1625,135),2.25),
 ((3,1693,123),(30,1669,151),(46,1652,139),(36,1613,130),1.55),
 ((7,1691,124),(42,1688,155),(74,1657,119),(57,1602,118),2.65),
 ((12,1690,112),(63,1685,144),(52,1642,136),(48,1616,124),2.3),
 ((26,1694,107),(72,1663,142),(79,1626,89),(65,1590,90),1.7),
]
rng=np.random.default_rng(44)
points=[];faces=[];samples=[]
crown=np.flatnonzero((h>1705)&(z>77)&(a<50))
for A,B,D,E,r in locks:
    for fine in range(2):
        start=len(v)+len(points)
        control=np.array([A,B,D,E],float)
        if fine:control+=rng.uniform([-6,-9,0],[5,7,4],(4,3))
        path=np.array([(1-t)**3*control[0]+3*t*(1-t)**2*control[1]+3*t*t*(1-t)*control[2]+t**3*control[3] for t in np.linspace(0,1,9)])
        anchor=tc[rng.choice(crown)]
        for k,(center,axis) in enumerate(zip(path,np.gradient(path,axis=0))):
            right=np.cross(axis,[0.,0.,1.]);right/=np.linalg.norm(right)
            up=np.cross(axis,right);up/=np.linalg.norm(up)
            width=(.93 if fine else r)*(1-.87*(k/8)**1.85)
            for i in range(3):
                angle=2*np.pi*i/3
                points.append((center+[-8.7,0,0]+width*(right*np.cos(angle)+.69*up*np.sin(angle)))*.001)
                samples.append(anchor+np.array([i-1,k-4])*.00017)
                if k:
                    u0=start+3*k+i;u1=start+3*k+(i+1)%3
                    faces.extend([(u0-3,u1-3,u0),(u1-3,u1,u0)])
newTri=np.vstack([tri,faces]).astype('<u2')
nv=np.vstack([v,points])
count=len(points)
extra={p['POSITION']:nv,p['TEXCOORD_0']:np.vstack([tc,samples]),
       p['JOINTS_0']:np.vstack([acc(p['JOINTS_0']),np.tile([5,0,0,0],(count,1))]),
       p['WEIGHTS_0']:np.vstack([acc(p['WEIGHTS_0']),np.tile([1.,0.,0.,0.],(count,1))]),
       prim['indices']:newTri.reshape(-1,1)}
from infected import walking_mesh
walking_mesh(j,lambda i:extra[i] if i in extra else acc(i),'hero',[[-.04,1.611,.094],[.021,1.611,.098],[-.009,1.556,.11]])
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
tri=newTri
lockNormals=normals(nv)[len(v):]
extra[p['NORMAL']]=np.vstack([n,lockNormals])
if 'TANGENT' in p:
    basis=np.cross(lockNormals,[0,1,0])
    basis/=np.maximum(1e-10,np.linalg.norm(basis,axis=1,keepdims=True))
    extra[p['TANGENT']]=np.vstack([tangents,np.c_[basis,np.ones(count)]])
for idx,values in extra.items():
    d=j['accessors'][idx]
    dtype={5126:'<f',5121:'B',5123:'<u2'}[d['componentType']]
    assert not d.get('byteOffset',0)
    d['count']=len(values)
    for op in ['min','max']:
        if op in d:d[op]=getattr(values,op)(axis=0).tolist()
    images[d['bufferView']]=np.asarray(values,dtype).tobytes()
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
