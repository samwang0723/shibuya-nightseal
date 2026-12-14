"""blender -b -t 4 --python tools/sedan-distance.py
Generate a distant version of the patrol car while keeping the four material
slots, welded geometry and original atlas coordinates. No new texture.
"""
from pathlib import Path
import bpy
import numpy as np
from struct import pack
docs=Path(__file__).resolve().parents[1]/'docs'
def read(fmt,n):
    return np.fromfile(src,fmt,int(n))
with (docs/'sedan.bin').open('rb') as src:
    n,m=read('<u4',2)
    xyz=read('<f4',3*n).reshape(-1,3)
    tris,uv,slots=[],[],[]
    for i in range(m):
        kind,split,count=read('<u4',3)
        v=read('<u2',3*split).reshape(-1,3)
        corners=v[read('<u2',count)]
        tris.extend(corners[:,0].reshape(-1,3).tolist())
        uv.extend(corners[:,1:])
        slots.extend([int(kind)]*(int(count)//3))
        src.seek((-src.tell())%4,1)
mesh=bpy.data.meshes.new('patrol')
mesh.from_pydata(xyz.tolist(),[],tris)
for i in range(m):
    mesh.materials.append(bpy.data.materials.new(str(i)))
mesh.polygons.foreach_set('material_index',np.array(slots,dtype=np.int32))
mesh.uv_layers.new().data.foreach_set('uv',np.asarray(uv,dtype=np.float32).ravel()/65535)
obj=bpy.data.objects.new('distant',mesh)
bpy.context.collection.objects.link(obj)
mod=obj.modifiers.new('distance','DECIMATE')
mod.ratio=.185
mod.use_collapse_triangulate=True
result=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
result.calc_loop_triangles()
layers=[({},[]) for _ in range(m)]
coords=result.uv_layers.active.data
for tri in result.loop_triangles:
    lut,index=layers[tri.material_index]
    for k in tri.loops:
        u,v=coords[k].uv
        key=(result.loops[k].vertex_index,round(u*65535),round(v*65535))
        index.append(lut.setdefault(key,len(lut)))
with (docs/'sedan-far.bin').open('wb') as out:
    out.write(pack('<II',len(result.vertices),m))
    for p in result.vertices:
        out.write(pack('<fff',*p.co))
    for slot,(lut,index) in enumerate(layers):
        print(slot,len(lut),len(index)//3)
        assert index and len(lut)<65536
        out.write(pack('<III',slot,len(lut),len(index)))
        out.write(np.array(list(lut),dtype='<u2').tobytes())
        out.write(np.array(index,dtype='<u2').tobytes())
        out.write(bytes((-out.tell())%4))
