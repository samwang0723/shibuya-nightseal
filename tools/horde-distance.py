"""blender -b -t 4 --python tools/horde-distance.py
Make a small animated street variant of each existing rig. Keep the exact
skeleton, clip, material islands and jaw controls used by the full model.
"""
from pathlib import Path
import bpy, bmesh
import numpy as np
from struct import pack
from mathutils.kdtree import KDTree

docs=Path(__file__).resolve().parents[1]/'docs'
def build(tag):
    with (docs/f'infected-{tag}.bin').open('rb') as src:
        def read(fmt,n):
            return np.fromfile(src,fmt,int(n))
        n,m=map(int,read('<u4',2))
        joints,frames=map(int,read('<u4',2))
        src.seek(8)
        clip=src.read(4*(2+7+joints+9+joints*16+joints*(frames+1)*7))
        points=read('<i2',4*n).reshape(-1,4)
        skin=read('u1',8*n).reshape(-1,8)
        tris,uv,slots=[],[],[]
        for i in range(m):
            kind,split,count=map(int,read('<u4',3))
            v=read('<u2',3*split).reshape(-1,3)
            corners=v[read('<u2',count)]
            tris.extend(corners[:,0].reshape(-1,3).tolist())
            uv.extend(corners[:,1:])
            slots.extend([kind]*(count//3))
            src.seek((-src.tell())%4,1)
    mesh=bpy.data.meshes.new(tag)
    xyz=points[:,:3]/16000
    tree=KDTree(n)
    for j,pt in enumerate(xyz):
        tree.insert(pt,j)
    tree.balance()
    mesh.from_pydata(xyz.tolist(),[],tris)
    for i in range(m):
        mesh.materials.append(bpy.data.materials.new(str(i)))
    mesh.polygons.foreach_set('material_index',np.array(slots,dtype=np.int32))
    mesh.uv_layers.new().data.foreach_set('uv',np.asarray(uv,dtype=np.float32).ravel()/65535)
    obj=bpy.data.objects.new(tag,mesh)
    bpy.context.collection.objects.link(obj)
    mod=obj.modifiers.new('distance','DECIMATE')
    mod.ratio=min(1,2850/len(tris))
    mod.use_collapse_triangulate=True
    result=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    # Long skirt panels can collapse into half-metre edges across the knees.
    # Restore support along those edges before sampling the skin and jaw.
    result=result.copy()
    bm=bmesh.new()
    bm.from_mesh(result)
    for _ in range(3):
        long=[e for e in bm.edges if e.calc_length()>.23]
        if not long:break
        bmesh.ops.subdivide_edges(bm,edges=long,cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    bm.to_mesh(result)
    bm.free()
    result.calc_loop_triangles()
    layers=[({},[]) for _ in range(m)]
    coords=result.uv_layers.active.data
    for tri in result.loop_triangles:
        lut,index=layers[tri.material_index]
        for k in tri.loops:
            u,v=coords[k].uv
            key=(result.loops[k].vertex_index,min(65535,max(0,round(u*65535))),min(65535,max(0,round(v*65535))))
            index.append(lut.setdefault(key,len(lut)))
    ids=[tree.find(v.co)[1] for v in result.vertices]
    new=points[ids].copy()
    new[:,:3]=np.rint(np.array([tuple(v.co) for v in result.vertices])*16000).clip(-32768,32767)
    with (docs/f'wave-{tag}.bin').open('wb') as out:
        out.write(pack('<II',len(ids),m)+clip+new.tobytes()+skin[ids].tobytes())
        for slot,(lut,index) in enumerate(layers):
            assert index and len(lut)<65536
            out.write(pack('<III',slot,len(lut),len(index)))
            out.write(np.array(list(lut),dtype='<u2').tobytes())
            out.write(np.array(index,dtype='<u2').tobytes())
            out.write(bytes((-out.tell())%4))
    print(tag,len(ids),len(result.loop_triangles))
for tag in ['suited','female','overalls']:
    build(tag)
