"""Run after tools/master.py with the same Grey Sentinel GLB.
Bake the source normal field into a welded, articulated surface. No atlas resize.
"""
import hashlib, io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix, eye
from scipy.sparse.linalg import cg

raw = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(raw).hexdigest() == '2a01851b2f174e5579ff245455a0374d44ceb460d91f58ee4accdec938434298'
length = struct.unpack_from('<I',raw,12)[0]
doc = json.loads(raw[20:20+length])
tex = doc['materials'][0]['normalTexture']['index']
view = doc['bufferViews'][doc['images'][doc['textures'][tex]['source']]['bufferView']]
start = 28+length+view.get('byteOffset',0)
normal_map = np.asarray(Image.open(io.BytesIO(raw[start:start+view['byteLength']])))
assert normal_map.shape == (4096,4096,3)
path = Path('docs/master.bin')
with path.open('rb') as f:
    count,parts,n,*clips = struct.unpack('<7I', f.read(28))
    assert (count,parts,n)==(4996,1,52), 'Run tools/master.py first'
    motion = f.read(sum(clips)*48*n)
    xyz = np.fromfile(f,'<i2',count*4).reshape(-1,4)[:,:3]/16.
    skin = np.fromfile(f,'u1',count*8).reshape(-1,8)
    _,nv,ni = struct.unpack('<3I',f.read(12))
    chart = np.fromfile(f,'<u2',nv*3).reshape(-1,3)
    tri = np.fromfile(f,'<u2',ni).reshape(-1,3)
    faces = chart[tri,0].astype(int)
    uv = chart[tri,1:]/65535.
weights = np.zeros((count,n))
np.add.at(weights,(np.arange(count)[:,None],skin[:,:4]),skin[:,4:])
weights /= weights.sum(1,keepdims=True)

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)

def normals():
    a,b,c=xyz[faces].transpose(1,0,2)
    fn=np.cross(b-a,c-a)
    out=np.zeros_like(xyz)
    for j in range(3):
        np.add.at(out,faces[:,j],fn)
    return unit(out)

# Adaptive split by physical length. Each edge has one position, one skin,
# and independent UVs wherever it meets a chart boundary.
for level in range(8):
    edges,ids=np.unique(np.sort(np.stack([faces,np.roll(faces,-1,1)],2),2).reshape(-1,2),axis=0,return_inverse=True)
    a,b=edges.T
    x,y,z=((xyz[a]+xyz[b])*.5).T
    detail=(np.abs(x)<68)&(y>1642)&(y<1827)&(z>60)
    priority=np.linalg.norm(xyz[b]-xyz[a],axis=1)/np.select(
        [detail,(y>1620)&(np.abs(x)<123),y>1490,(np.abs(x)>620)&(y>1250)],
        [1.36,4.2,9.,9.5],default=32.)
    selected=np.flatnonzero(priority>1)
    remaining=min([13000,16000,12000,8000,5000,5000,5000,5000][level],58551-len(xyz))
    if not remaining or not len(selected): break
    if len(selected)>remaining:
        selected=selected[np.argsort(-priority[selected],kind='stable')[:remaining]]
    ind=np.full(len(edges),-1)
    ind[selected]=np.arange(len(xyz),len(xyz)+len(selected))
    ids=ind[ids].reshape(-1,3)
    a,b=edges[selected].T
    normal=normals()
    d=xyz[b]-xyz[a]
    # Curved edge interpolation, damped on sharp fabric creases.
    bend=np.sum(d*(normal[b]-normal[a]),axis=1)
    mid=(xyz[a]+xyz[b])*.5+.09*bend[:,None]*unit(normal[a]+normal[b])
    xyz=np.vstack([xyz,mid])
    weights=np.vstack([weights,.5*(weights[a]+weights[b])])
    pts=np.column_stack([faces,ids])
    coords=np.concatenate([uv,.5*(uv+np.roll(uv,-1,1))],axis=1)
    new,charts=[],[]
    for bits in range(8):
        take=((ids>=0)@[1,2,4])==bits
        if not take.any(): continue
        if bits==0: pattern=[[0,1,2]]
        elif bits==7: pattern=[[0,3,5],[3,1,4],[5,4,2],[3,4,5]]
        else:
            a={1:0,2:1,4:2,3:0,6:1,5:2}[bits]
            b,c=(a+1)%3,(a+2)%3
            pattern=[[a,a+3,c]]
            pattern+=([[a+3,b,b+3],[a+3,b+3,c]] if bits in (3,5,6) else [[a+3,b,c]])
        new.append(pts[take][:,pattern].reshape(-1,3))
        charts.append(coords[take][:,pattern].reshape(-1,3,2))
    faces,uv=np.vstack(new),np.vstack(charts)
    print(level,len(xyz),len(faces))

# Round the original low-poly silhouette and the bridges between nose,
# forehead and cheeks before restoring surface detail. Smooth in welded
# space with less movement on the ears, coat and hair.
a=faces.ravel()
b=np.roll(faces,-1,1).ravel()
graph=coo_matrix((np.ones(len(a)),(a,b)),shape=(len(xyz),)*2).tocsr()
graph=graph+graph.T
degree=np.maximum(1,graph.sum(axis=1).A)
x,y,z=xyz.T
rate=np.where((np.abs(x)<69)&(z>64)&(y>1632),.52,
              np.where((np.abs(x)<120)&(y>1610),.17,.012))
for _ in range(15):
    xyz+=(graph@xyz/degree-xyz)*rate[:,None]

# Recover residual relief in millimetres from the original tangent-space
# map. Integrate slopes over the welded graph so UV seams cannot open.
normal=normals()
a,b,c=xyz[faces].transpose(1,0,2)
p,q,r=uv.transpose(1,0,2)
du,dv=(q-p).T
eu,ev=(r-p).T
sign=np.sign(du*ev-dv*eu)[:,None]
tangent=unit(sign*(ev[:,None]*(b-a)-dv[:,None]*(c-a)))
bitangent=unit(sign*(du[:,None]*(c-a)-eu[:,None]*(b-a)))
start=faces.ravel()
end=np.roll(faces,-1,1).ravel()
delta=xyz[end]-xyz[start]
sample=.5*(uv+np.roll(uv,-1,1))
u,v=np.clip((sample.reshape(-1,2)*4096).astype(int),0,4095).T
# glTF UVs count down from the top, green points up on the normal map.
nx,ny,nz=(normal_map[v,u].astype(float)/127.5-1).T
slope=(-nx[:,None]*tangent.repeat(3,0)+ny[:,None]*bitangent.repeat(3,0))/np.maximum(.65,nz[:,None])
scale=np.maximum(.8,np.linalg.norm(delta,axis=1))
grad=np.clip(np.sum(slope*delta,axis=1),-1.5,1.5)
m=len(start)
D=coo_matrix((np.r_[-1/scale,1/scale],(np.tile(np.arange(m),2),np.r_[start,end])),shape=(m,len(xyz))).tocsr()
relief,info=cg(D.T@D+eye(len(xyz))*.31,D.T@(grad/scale),rtol=1e-5)
assert info==0
xyz+=normal*np.clip(relief[:,None],-.9,.9)*.72

# Sculpt the expression in bind space. Work in millimetres, preserving
# the UV layout, hairline and silhouette of the supplied character.
x,y,z=xyz.T
x=np.abs(x)
y=y-1689
def bell(t):
    return np.exp(-t*t)
def hill(cx,cy,w,h):
    return bell((x-cx)/w)*bell((y-cy)/h)
rim=72+.048*(x-33)
lip=.8*bell((x-8)/5)
depth=(2.3*hill(33,89+.20*(x-32),26,7)-2.2*hill(32,72,22,12)
    +2.4*hill(33,rim,12,5)+1.2*hill(33,rim+4.6,14,2.1)
    -.62*hill(33,rim+7.8,14,1.5)+.95*hill(33,rim-5,16,2.8)
    -.7*hill(33,rim-10,16,1.9)+2.6*hill(43,48,21,16)
    +2.3*hill(0,55,8,24)+1.15*hill(0,31,10,8)+1.6*hill(13,27,5,4)
    -1.4*hill(9,23,4,2.4)-1.15*hill(26-.36*y,7,2.8,19)
    +1.15*hill(8,lip+3.2,14,3.1)+1.8*hill(0,-4.1,18,3.3)
    -.87*hill(0,lip,23,1.6)-1.1*hill(0,-12,17,4)+2*hill(0,-26,21,10))
xyz[:,2]+=depth*np.clip((z-64)/16,0,1)

# Keep each chart batch below the engine's 16-bit index ceiling.
joints=np.argsort(-weights,axis=1,kind='stable')[:,:4]
w=np.take_along_axis(weights,joints,axis=1)
w=np.rint(w/w.sum(1,keepdims=True)*255).astype(int)
w[:,0]+=255-w.sum(1)
assert w.min()>=0 and w.max()<=255
packed=np.column_stack([joints,w]).astype('u1')
table=np.dstack([faces,np.rint(uv*65535)]).astype('<u2')
groups=np.array_split(table,2)
with path.open('wb') as f:
    f.write(struct.pack('<7I',len(xyz),len(groups),n,*clips))
    f.write(motion)
    np.rint(np.column_stack([xyz,np.zeros(len(xyz))])*16).astype('<i2').tofile(f)
    packed.tofile(f)
    for group in groups:
        chart,idx=np.unique(group.reshape(-1,3),axis=0,return_inverse=True)
        assert len(chart)<65000
        print('batch',len(chart),idx.size)
        f.write(struct.pack('<3I',0,len(chart),idx.size))
        chart.tofile(f)
        idx.astype('<u2').tofile(f)
        f.write(bytes((-f.tell())%4))
