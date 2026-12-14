"""Bake only a hand from the CC0 MPFB base. Run in a clean Blender process.
Install MPFB 2.0.18 as an extension, or pass the checkout's src path after --.
Use a disposable Blender profile for the latter. No scene is overwritten.
"""
import addon_utils
import bpy
from importlib import import_module
from math import radians, isfinite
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
officer='--officer' in sys.argv
human = HumanService.create_human()
for k, v in [('asian', 1.), ('gender', float(officer)), ('african', 0.), ('caucasian', 0.), ('age', .59 if officer else .48)]:
    props.set_value(k, v, entity_reference=human)
TargetService.reapply_macro_details(human)
rig = HumanService.add_builtin_rig(human, 'default')
bones = rig.data.bones
origin = bones['wrist.L'].head_local.copy()
distal = bones['finger3-3.L'].tail_local - origin
outer = bones['finger5-1.L'].head_local - bones['finger2-1.L'].head_local
side = (outer - outer.project(distal)).normalized()
up = -distal.normalized()
out = side.cross(up)
scale = (.192 if officer else .18) / distal.length

def local(p):
    d = (p - origin) * scale
    return (d.dot(side), d.dot(up), d.dot(out))

def sample(amt):
    for i in range(1, 6):
        # Spread the index and little finger as the antagonist reaches out.
        bend = (8, 20, 18) if i == 1 else (17 + i * 1.9, 48 + 2 * i, 24 + i)
        if officer:bend=(12,18,29) if i==1 else (26+i*1.2,53+i*1.5,28+i)
        for j, angle in enumerate(bend, 1):
            digit = rig.pose.bones[f'finger{i}-{j}.L']
            digit.rotation_mode = 'XYZ'
            digit.rotation_euler.x = radians(amt * angle - (3 if i != 1 else 0))
            digit.rotation_euler.z = radians(((0,-4,-1,3,7) if officer else (0, -7, -2, 4, 11))[i-1] * (1-amt) if j == 1 else 0)
    bpy.context.view_layer.update()
    ev = human.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    xyz = [local(v.co) for v in m.vertices]
    shade = [.73 + .24*v.normal.dot(out) + .12*v.normal.dot(side) + .16*v.normal.dot(up)
             for v in m.vertices]
    faces = [tuple(f.vertices) for f in m.polygons]
    ev.to_mesh_clear()
    return xyz, shade, faces

rest, light, polygons = sample(0)
ids = {i for i, (x, y, z) in enumerate(rest)
       if -.215 < y < .04 and abs(x) < .117 and abs(z) < .1}
faces = [f for f in polygons if ids.issuperset(f)]
ids = sorted({i for f in faces for i in f})
assert 300 < len(ids) < 3000
remap = {i: n for n, i in enumerate(ids)}
faces = [tuple(remap[i] for i in f) for f in faces]
# Use the same diagonals for every shape to prevent topology flicker.
triangles = [(f[0], f[i-1], f[i]) for f in faces for i in range(2, len(f))]
shapes = [(rest, light)]
for amount in [.50, 1.]:
    xyz, shade, check = sample(amount)
    assert check == polygons
    shapes.append((xyz, shade))

# Check deformation on the rig before disposing of the complete mannequin.
def evaluate_face():
    ev = human.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    positions = [v.co.copy() for v in m.vertices]
    ev.to_mesh_clear()
    return positions
base = evaluate_face()
for name in ('jaw', 'oris04.L', 'oculi02.L'):
    bone = rig.pose.bones[name]
    bone.rotation_mode = 'XYZ'
    bone.rotation_euler.x = .18
    bpy.context.view_layer.update()
    displacement = [(v-w).length for v, w in zip(base, evaluate_face())]
    print(name, 'moved vertices', sum(d > .00001 for d in displacement))
    bone.rotation_euler.x = 0
print('MPFB', len(bones), 'bones, isolated hand', len(ids), 'vertices', len(triangles), 'tris')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.outliner.orphans_purge(do_recursive=True)
geo = bpy.data.meshes.new('Wrist to fingertips')
geo.from_pydata([rest[i] for i in ids], [], faces)
geo.update()
obj = bpy.data.objects.new('Crimson', geo)
bpy.context.collection.objects.link(obj)
for name, (pose, _) in zip(('Reach', 'Hook', 'Clutch'), shapes):
    key = obj.shape_key_add(name=name, from_mix=False)
    for j, i in enumerate(ids):
        key.data[j].co = pose[i]
uv = geo.uv_layers.new(name='Crimson')
def skin(i):
    x, y, z = rest[i]
    return .356 + x * 2.6 + .47*z, .899 - .428*y
for loop in geo.loops:
    u, v = skin(ids[loop.vertex_index])
    uv.data[loop.index].uv = (u, 1-v)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
assert len(bpy.context.scene.objects) == 1
if officer or '--satsuki' in sys.argv:
    # Bake a second, smoother surface for Oda. The MPFB core hand contains
    # separate loops for the nail plate and cuticle of each digit.
    bpy.context.view_layer.objects.active=obj
    sub=obj.modifiers.new('Finger pads and cuticles','SUBSURF')
    sub.levels=1
    sub.render_levels=1
    for key in obj.data.shape_keys.key_blocks:key.value=0
    samples=[]
    for which in range(3):
        for i,key in enumerate(obj.data.shape_keys.key_blocks):key.value=1. if i==which and i>0 else 0.
        bpy.context.view_layer.update()
        ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m=ev.to_mesh()
        m.calc_loop_triangles()
        samples.append([(*v.co,.83+.12*v.normal.z+.045*v.normal.x) for v in m.vertices])
        if not which: triangles=[tuple(f.vertices) for f in m.loop_triangles]
        ev.to_mesh_clear()
    for key in obj.data.shape_keys.key_blocks:key.value=0
    obj.name=('Oda' if officer else 'Satsuki')+' | articulated hand'
    uv.name='Nails and palm'
    for loop in geo.loops:
        x,y,z=geo.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(.356+x*2.6+.47*z,1-(.899-.428*y))
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02'/('oda-hand.blend' if officer else 'satsuki-hand.blend')),compress=True)
    with (root/'docs'/('oda-hand.bin' if officer else 'satsuki-hand.bin')).open('wb') as out:
        out.write(pack('<II',len(samples[0]),len(triangles)))
        for k,(x,y,z,_) in enumerate(samples[0]):
            out.write(pack('<14f',.356+x*2.6+.47*z,.899-.428*y,*[t for pose in samples for t in pose[k]]))
        for tri in triangles:out.write(pack('<3H',*tri))
    print('Subdivided hand',len(samples[0]),len(triangles))
else:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02/crimson-hand.blend'), compress=True)
    with (root/'docs/crimson-hand.bin').open('wb') as file:
        file.write(pack('<II', len(ids), len(triangles)))
        for i in ids:
            values = [*skin(i)]
            for xyz, shade in shapes:
                values.extend([*xyz[i], shade[i]])
            assert all(map(isfinite, values))
            assert 0 < values[0] < .744 and .879 < values[1] < .995
            file.write(pack('<14f', *values))
        for t in triangles:
            file.write(pack('<3H', *t))
