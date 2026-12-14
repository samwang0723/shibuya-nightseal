"""Bake Yuta’s head and separate tapping hand from the CC0 MPFB base. Run in a clean Blender process.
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
for k, v in [('asian', 1.), ('gender', 1.), ('african', 0.), ('caucasian', 0.), ('age', .32)]:
    props.set_value(k, v, entity_reference=human)
TargetService.reapply_macro_details(human)
rig = HumanService.add_builtin_rig(human, 'default')
bones = rig.data.bones
origin = bones['wrist.L'].head_local.copy()
distal = bones['finger3-3.L'].tail_local - origin
outer = bones['finger2-1.L'].head_local - bones['finger5-1.L'].head_local
side = -(outer - outer.project(distal)).normalized()
up = -distal.normalized()
out = side.cross(up)
def hand(p):
    d = (p - origin) * (.185 / distal.length)
    return (d.dot(side), d.dot(up), d.dot(out))

def sample(bend):
    # Extend just the index. Other fingers rest on the floor.
    for i in range(1,6):
        for j in range(1,4):
            bone = rig.pose.bones[f'finger{i}-{j}.L']
            bone.rotation_mode = 'XYZ'
            bone.rotation_euler.x = radians((bend if i==2 else [0,0,0,3,4,5][i])*(1 if j==1 else .36))
            bone.rotation_euler.z = radians((0,-4,-2,4,9)[i-1] if j==1 else 0)
    bpy.context.view_layer.update()
    ev = human.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    points = [v.co.copy() for v in m.vertices[:13380]]
    normals = [v.normal.copy() for v in m.vertices[:13380]]
    faces = [tuple(f.vertices) for f in m.polygons if max(f.vertices)<13380]
    ev.to_mesh_clear()
    return points,normals,faces

rest,normals,faces=sample(0)
tapped,_,_=sample(28)
pick=[i for i,v in enumerate(rest) if v.x>.34 and v.y<-.18 and hand(v)[0]<-.009 and hand(v)[1]<-.143]
if sum(hand(tapped[i])[2]-hand(rest[i])[2] for i in pick)<0:
    tapped,_,_=sample(-28)

def head(v,n):
    x,y,z = v
    # The eyes are closed, so project the sockets onto the lids.
    if y<-.108 and abs(abs(x)-.028)<.021 and abs(z-1.351)<.013:
        y=min(y,-.132+.22*(abs(x)-.026)+6*(z-1.35)**2)
    x1=(x, z-1.35, -y-.048)
    u=(1024+x*10000)/4096
    t=(1170-(z-1.35)*10000)/2732
    if y>-.09 or z<1.243:
        u=.453
        t=.45+(1.35-z)
    light=.65-.32*n.y+.16*n.z+.057*n.x
    return tuple(1.125*a for a in x1)+(u,t,light,0,0,0)

def wrist(v,n,i):
    x,y,z=hand(v)
    delta=tuple(a-b for a,b in zip(hand(tapped[i]),(x,y,z)))
    # The hand rests palm down. Relax the thumb pad up against the
    # floor plane and untwist the forearm where it meets the cuff.
    x -= .23*max(y,0)
    z += .49*max(y,0)+.035*min(1,max(0,(-x-.034)/.026))*min(1,max(0,(y+.13)/.032))
    z += .019*min(1,max(0,(y+.17)/.11))
    return (x,y,z,.872+x*1.5,.189-y*2.14,.75+.32*n.dot(out)+.06*n.dot(up),*delta)

def portion(allowed,is_hand=False):
    ff=[f for f in faces if allowed.issuperset(f)]
    ids=sorted({i for f in ff for i in f})
    remap={v:i for i,v in enumerate(ids)}
    pts=[wrist(rest[i],normals[i],i) if is_hand else head(rest[i],normals[i]) for i in ids]
    ff=[tuple(remap[i] for i in f) for f in ff]
    return pts,ff

parts=[portion({i for i,v in enumerate(rest) if v.z>1.197 and abs(v.x)<.085}),
       portion({i for i,v in enumerate(rest) if v.x>.28 and -.218<hand(v)[1]<.083 and abs(hand(v)[0])<.073 and abs(hand(v)[2])<.064},True)]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.outliner.orphans_purge(do_recursive=True)
mat=bpy.data.materials.new('Yuta')
mat.use_nodes=True
tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(root/'docs/art/chapter02/yuta.webp'))
tex.image.filepath='//../../docs/art/chapter02/yuta.webp'
mat.node_tree.links.new(tex.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
with (root/'docs/yuta.bin').open('wb') as stream:
    for (pts,ff),name in zip(parts,['Yuta','Tap']):
        geo=bpy.data.meshes.new(name)
        geo.from_pydata([p[:3] for p in pts],[],ff)
        geo.materials.append(mat)
        geo.update()
        obj=bpy.data.objects.new(name,geo)
        bpy.context.collection.objects.link(obj)
        obj.location.x=0 if name=='Yuta' else .27
        uv=geo.uv_layers.new(name='Portrait')
        for loop in geo.loops:
            u,v=pts[loop.vertex_index][3:5]
            assert 0<u<1 and 0<v<1,(u,v)
            uv.data[loop.index].uv=(u,1-v)
        for f in geo.polygons:
            f.use_smooth=True
        if name=='Tap':
            obj.shape_key_add(name='Rest')
            index=obj.shape_key_add(name='Lift')
            for i,p in enumerate(pts):
                index.data[i].co=[a+b for a,b in zip(p,p[6:])]
        # Keep UVs and the independent index displacement on the smooth
        # surface. The wrist and all stationary fingers retain zero deltas.
        for label,slot in [('PortraitUV',3),('TapDelta',6)]:
            layer=geo.attributes.new(label,'FLOAT_VECTOR','POINT')
            for i,pt in enumerate(pts):layer.data[i].vector=pt[slot:slot+3]
        mod=obj.modifiers.new('Smooth lid and finger loops','SUBSURF')
        mod.levels=1
        mod.render_levels=1
        bpy.context.view_layer.update()
        deps=bpy.context.evaluated_depsgraph_get()
        ev=obj.evaluated_get(deps)
        geo=ev.to_mesh(preserve_all_data_layers=True,depsgraph=deps)
        rest_uv=geo.attributes['PortraitUV'].data
        tap=geo.attributes['TapDelta'].data
        pts=[(*v.co,*rest_uv[i].vector,*tap[i].vector) for i,v in enumerate(geo.vertices)]
        geo.calc_loop_triangles()
        print(name,len(pts),len(geo.loop_triangles),[tuple(round(n,4) for n in (min(row),max(row))) for row in zip(*pts)])
        stream.write(pack('<II',len(pts),len(geo.loop_triangles)))
        for p in pts:
            stream.write(pack('<9f',*p))
        for tri in geo.loop_triangles:
            stream.write(pack('<3H',*tri.vertices))
        ev.to_mesh_clear()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02/yuta.blend'),compress=True)
