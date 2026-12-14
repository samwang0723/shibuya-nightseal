"""blender -b --disable-autoexec -t 3 -P tools/avenue-vehicles.py -- /path/to/uploads [name]
Use the original packed sRGB atlas, preserving the authored loop UVs on both LODs.
"""
import bpy, sys, subprocess
from pathlib import Path
from struct import pack
import numpy as np
from tempfile import TemporaryDirectory
docs=Path(__file__).resolve().parents[1]/'docs'
args=sys.argv[sys.argv.index('--')+1:]
source=Path(args[0]).resolve()
def write(mesh,tag,lo,mid,scale):
    mesh.calc_loop_triangles()
    pts=np.empty((len(mesh.vertices),3),np.float32)
    mesh.vertices.foreach_get('co',pts.ravel())
    pts=(pts-[mid[0],mid[1],lo[2]])*scale
    # Z-up -> Y-up, keeping a right handed coordinate frame.
    pts=pts[:,[0,2,1]]*[1,1,-1]
    uv=mesh.uv_layers.active.data
    lookup={};idx=[]
    for tri in mesh.loop_triangles:
        for i in tri.loops:
            u,v=uv[i].uv
            key=(mesh.loops[i].vertex_index,max(0,min(65535,round(u*65535))),max(0,min(65535,round((1-v)*65535))))
            idx.append(lookup.setdefault(key,len(lookup)))
    corners=np.array(list(lookup))
    assert corners.min()>=0 and corners.max()<=65535 and len(pts)<65536 and len(lookup)<65536
    print(tag,len(pts),len(lookup),len(idx)//3,pts.min(0),pts.max(0),flush=True)
    with (docs/(tag+'.bin')).open('wb') as f:
        f.write(pack('<II',len(pts),1))
        f.write(np.asarray(pts,'<f').tobytes())
        f.write(pack('<III',0,len(lookup),len(idx)))
        f.write(corners.astype('<u2').tobytes())
        f.write(np.asarray(idx,'<u2').tobytes())
        f.write(bytes(-f.tell()%4))
def vehicle(name,stem,length):
    tag='traffic-'+name
    src=next(source.glob('Meshy_AI_'+stem+'*texture.blend'))
    bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
    obj,=[o for o in bpy.context.scene.objects if o.type=='MESH']
    img,=[i for i in bpy.data.images if i.colorspace_settings.name=='sRGB' and i.packed_file]
    assert img.size[:]==(4096,4096)
    with TemporaryDirectory() as tmp:
        raw=Path(tmp)/'paint.png'
        raw.write_bytes(img.packed_file.data)
        full=docs/'art/chapter03'/(tag+'.webp')
        subprocess.run(['magick',raw,'-quality','94',full],check=True)
        subprocess.run(['magick',full,'-resize','512x512','-quality','92',docs/'art'/full.name],check=True)
    box=np.array(obj.bound_box)
    lo=box.min(0);mid=(box.max(0)+lo)*.5;scale=length/obj.dimensions.x
    mod=obj.modifiers.new('street','DECIMATE')
    mod.use_collapse_triangulate=True
    obj.data.calc_loop_triangles()
    mod.ratio=26000/len(obj.data.loop_triangles)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    write(obj.data,tag,lo,mid,scale)
    mod=obj.modifiers.new('street-far','DECIMATE')
    mod.use_collapse_triangulate=True
    mod.ratio=.177
    bpy.ops.object.modifier_apply(modifier=mod.name)
    write(obj.data,tag+'-far',lo,mid,scale)
for row in [('kei','Minty_Microvan',3.4),('taxi','Tokyo_Taxi_Van',4.43),('sedan','Crimson_Executive_Sedan',4.79),('van','White_Cargo_Van',3.79)]:
    if len(args)==1 or row[0]==args[1]:vehicle(*row)
