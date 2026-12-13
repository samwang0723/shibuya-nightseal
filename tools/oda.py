"""Bake Oda's head for the platform and his partner arc from the CC0 MPFB base. Run in a clean Blender process.
Install MPFB 2.0.18 as an extension, or pass the checkout's src path after --.
Use a disposable Blender profile for the latter. No scene is overwritten.
"""
import addon_utils
import bpy
from importlib import import_module
from math import radians, exp
from pathlib import Path
from struct import pack
import sys

root = Path(__file__).resolve().parents[1]
if '--' in sys.argv:
    source = Path(sys.argv[sys.argv.index('--') + 1]).resolve() / 'mpfb'
    assert (source / 'blender_manifest.toml').exists()
    repo = next(r for r in bpy.context.preferences.extensions.repos if r.module == 'user_default')
    link = Path(repo.directory) / 'mpfb'
    link.parent.mkdir(parents=True, exist_ok=True)
    if not link.exists():
        link.symlink_to(source)
    assert link.resolve() == source
    addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
package = next(k for k in sys.modules if k.endswith('.mpfb'))
HumanService = import_module(package + '.services.humanservice').HumanService
props = import_module(package + '.entities.objectproperties').HumanObjectProperties
TargetService = import_module(package + '.services.targetservice').TargetService
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
human = HumanService.create_human()
for k, v in [('asian', 1.), ('gender', 1.), ('african', 0.), ('caucasian', 0.), ('age', .59)]:
    props.set_value(k, v, entity_reference=human)
TargetService.reapply_macro_details(human)
rig = HumanService.add_builtin_rig(human, 'default')
bones = rig.data.bones
bpy.context.view_layer.update()
ev=human.evaluated_get(bpy.context.evaluated_depsgraph_get())
m=ev.to_mesh()
points=[v.co.copy() for v in m.vertices[:13380]]
normals=[v.normal.copy() for v in m.vertices[:13380]]
keep={i for i,v in enumerate(points) if v.z>1.337 and abs(v.x)<.099}
faces=[tuple(f.vertices) for f in m.polygons if keep.issuperset(f.vertices)]
ids=sorted({i for f in faces for i in f})
remap={i:k for k,i in enumerate(ids)}
ev.to_mesh_clear()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.outliner.orphans_purge(do_recursive=True)

def g(x):
    return exp(-x*x)

def sculpt(i):
    x,depth,z=points[i]
    n=normals[i]
    y=z-1.511
    a=abs(x)
    front=max(0,min(1,(-depth-.084)*45))
    b=lambda u,v,w,h:g((a-u)/w)*g((y-v)/h)
    # Broad masseter, asymmetrical brow line, projection of nose and cheeks
    cheek=b(.045,-.021,.02,.016)
    brow=b(.026,.016,.021,.008)
    nose=b(0,-.032,.011,.013)
    fold=b(.021,-.052,.004,.009)
    x1=x*(1.039+.101*g((y+.081)/.026))
    z1=-depth-.039+front*(.003*cheek+.004*brow+.006*nose-.0013*fold)
    f=.712-.321*n.y+.104*n.x+.136*n.z+front*(.066*cheek-.071*fold+.053*brow)
    uv=((1024+10000*x)/4096,(1170-10000*y)/2732)
    if depth>-.095 or y<-.114:
        uv=(.45,.39-y)
    if abs(a-.029)<.022 and depth<-.113 and abs(y)<.012:
        z1=min(z1,.097-.17*(a-.03))
    mouth=max(0,min(1,(-.063-y)*125))*front
    weight=mouth*g(a/.049)*g((y+.079)/.042)
    worry=g((a-.021)/.021)*front*g((y-.016)/.009)
    return (x1,y,z1,*uv,f,weight,worry)

pts=[sculpt(i) for i in ids]
geo=bpy.data.meshes.new('Oda')
geo.from_pydata([p[:3] for p in pts],[],[tuple(remap[v] for v in f) for f in faces])
geo.update()
obj=bpy.data.objects.new('Officer Oda',geo)
bpy.context.collection.objects.link(obj)
uv=geo.uv_layers.new(name='Oda')
for loop in geo.loops:
    u,v=pts[loop.vertex_index][3:5]
    assert 0<u<.5 and 0<v<1
    uv.data[loop.index].uv=(u,1-v)
for polygon in geo.polygons:
    polygon.use_smooth=True
obj.shape_key_add(name='Neutral')
jaw=obj.shape_key_add(name='Speaking')
brow=obj.shape_key_add(name='Concern')
for i,p in enumerate(pts):
    jaw.data[i].co.y-=p[6]*.011
    jaw.data[i].co.z-=p[6]*.005
    brow.data[i].co.y+=p[7]*.0033
mat=bpy.data.materials.new('Night shift')
mat.use_nodes=True
tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(root/'docs/art/chapter02/oda.webp'))
tex.image.filepath='//../../docs/art/chapter02/oda.webp'
mat.node_tree.links.new(tex.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
geo.materials.append(mat)
geo.calc_loop_triangles()
with (root/'docs/oda.bin').open('wb') as stream:
    stream.write(pack('<II',len(pts),len(geo.loop_triangles)))
    for p in pts:
        stream.write(pack('<8f',*p))
    for tri in geo.loop_triangles:
        stream.write(pack('<3H',*tri.vertices))
print('Oda',len(pts),len(geo.loop_triangles))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02/oda-base.blend'),compress=True)
