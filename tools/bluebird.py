"""blender -b --disable-autoexec path/to/Bluebird.blend -P tools/bluebird.py
Preserve Meshy's packed albedo and seam UVs. Separate rotor, fan and
copy the port door skin across the model's open starboard door frame.
"""
import bpy, numpy as np, subprocess, tempfile, struct
from pathlib import Path
docs=Path(__file__).resolve().parents[1]/'docs'
o,=[o for o in bpy.context.scene.objects if o.type=='MESH']
img=next(n.image for n in o.active_material.node_tree.nodes if n.type=='TEX_IMAGE' and any(l.to_socket.name=='Base Color' for l in n.outputs[0].links))
assert img.size[:]==(4096,4096)
base=docs/'art/chapter04/bluebird.webp'
with tempfile.TemporaryDirectory() as tmp:
    raw=Path(tmp)/'input.jpg'
    raw.write_bytes(img.packed_file.data)
    subprocess.run(['magick',raw,'-quality','96',base],check=True)
    for path,w in [('mobile/',2048),('',1024)]:
        subprocess.run(['magick',base,'-resize',str(w),'-quality','94',docs/'art'/(path+base.name)],check=True)
bpy.context.view_layer.objects.active=o
m=o.modifiers.new('Flight','DECIMATE')
o.data.calc_loop_triangles()
m.ratio=68500/len(o.data.loop_triangles)
m.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier=m.name)
d=o.data
d.calc_loop_triangles()
uv=d.uv_layers.active.data
v=np.array([a.co[:] for a in d.vertices])
parts=[{} for _ in range(4)]
ix=[[] for _ in parts]
def tri(t,part):
    lookup=parts[part]
    for i in (tuple(t.loops)[::-1] if part==3 else t.loops):
        u,w=uv[i].uv
        key=(d.loops[i].vertex_index,round(u*65535),round((1-w)*65535))
        ix[part].append(lookup.setdefault(key,len(lookup)))
for t in d.loop_triangles:
    x,y,z=t.center
    if z>.212 and x<.52 or z>.175 and x<.62 and (abs(y)>.119 or x<-.365 or x>.06):
        tri(t,1)
    elif (x-.801)**2+(z-.007)**2<.087**2:
        tri(t,2)
    else:
        tri(t,0)
        if -.414<x<-.119 and -.189<z<.05 and y>.111:
            tri(t,3)
with (docs/'bluebird.bin').open('wb') as f:
    for part,lookup in enumerate(parts):
        data=np.array(list(lookup))
        p=v[data[:,0]].copy()
        if part==3:p[:,1]=-np.maximum(p[:,1],.144)
        origin=[(-.27,0,-.317),(-.201,0,.224),(.801,0,.007),(-.27,0,-.317)][part]
        p=(p-origin)[:,[1,2,0]]*8.65
        print(part,len(p),len(ix[part]),p.min(0),p.max(0))
        f.write(struct.pack('<II',len(p),len(ix[part])))
        f.write(np.c_[p,data[:,1:]/65535,np.ones(len(p))].astype('<f').tobytes())
        f.write(np.array(ix[part],'<u4').tobytes())
