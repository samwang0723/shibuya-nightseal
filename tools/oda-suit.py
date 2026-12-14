"""Fit the MakeHuman CC0 suit. Run with -- MPFB_SRC DIRECTORY_WITH_MHCLO in a disposable Blender profile."""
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
# Fit a CC0 suit to the same male used by oda.py. The thin skinning stream
# retains the two principal influences per vertex, in local bone coordinates.
from mathutils import Vector
from math import atan2,pi,sqrt
path=Path(sys.argv[-1])
suit=HumanService.add_mhclo_asset(str(next(path.glob('*.mhclo'))),human,subdiv_levels=0)
bpy.context.view_layer.update()
ev=suit.evaluated_get(bpy.context.evaluated_depsgraph_get())
m=ev.to_mesh()
pieces=list(range(len(m.vertices)))
def component(i):
    while i!=pieces[i]: i=pieces[i]
    return i
for f in m.polygons:
    for i in f.vertices[1:]: pieces[component(i)]=component(f.vertices[0])
from collections import Counter
parts=Counter(component(i) for i in range(len(m.vertices))).most_common()
print('components',parts)
tags={key:tag for (key,_),tag in zip(parts,['jacket','pants','tie','shirt','knot'])}
def game(p):return Vector((p[0],p[2],-p[1]))
def frame(origin,end,span):
    p=game(bones[origin].head_local)
    axis=game(bones[end].head_local)-p
    unit=axis.normalized()
    turn=unit.rotation_difference(Vector((0,-1,0)))
    def local(v):
        a=turn@(v-p)
        return a.x*1.025,a.y*span/axis.length,a.z*1.025
    return local
frames=[lambda p:(p.x*1.058,(p.y-.85)*1.06,p.z*1.075)]
for side in ['.R','.L']:
    frames.extend(frame(k+side,l+side,d)for k,l,d in [('upperarm01','lowerarm01',.29),('lowerarm01','wrist',.277),('upperleg01','lowerleg01',.436),('lowerleg01','foot',.399)])
def garment_vertex(v,tag):
    p=game(v.co)
    pair=Counter()
    for g in v.groups:
        name=suit.vertex_groups[g.group].name
        if g.weight<=.001:continue
        chan=0
        for i,key in enumerate(('upperarm','lowerarm','upperleg','lowerleg')):
            if name.startswith(key):chan=i+1
        if name.startswith(('wrist','finger','metacarpal')):chan=2
        if name.startswith('foot'):chan=4
        if chan:chan+=4*(name.endswith('.L'))
        pair[chan]+=g.weight
    (a,aa),(b,bb)=(pair.most_common(2)+[(0,0),(0,0)])[:2]
    if tag in ['shirt','knot','tie']:a=b=0
    t=bb/max(aa+bb,1e-5)
    if a%4 in (1,2) and a>0 and (b!=0 or t<.34) and abs(p.x)>.186:
        u=2090+min(1,abs(p.x)/.52)*874
        r=61+((p.z+.14)*1906+p.y*478)%1492
    elif tag=='jacket':
        u=3584+min(1,max(-1,p.x/.245))*475
        r=12+max(0,min(1,(1.428-p.y)/.71))*1580
    elif tag=='pants':
        u=2100+(p.x+.26)*1690
        r=100+min(1,max(0,1-p.y))*1472
    elif tag=='shirt':
        u,r=2906,780+p.z*2110
    else:
        u,r=3021,149+880*p.y
    return a,b,t,*frames[a](p),*frames[b](p),u/4096,r/2732,.96 if p.z>0 else .82
verts=[];ids={}
for v in m.vertices:
    tag=tags.get(component(v.index))
    if tag:
        ids[v.index]=len(verts)
        verts.append(garment_vertex(v,tag))
m.calc_loop_triangles()
tris=[tuple(ids[i] for i in f.vertices) for f in m.loop_triangles if f.vertices[0] in ids]
with (root/'docs/oda-suit.bin').open('wb') as stream:
    stream.write(pack('<II',len(verts),len(tris)))
    for v in verts:stream.write(pack('<12f',*v))
    for f in tris:stream.write(pack('<3H',*f))
ev.to_mesh_clear()
# Store only the fitted CC0 clothing, not the extension or the mannequin.
bpy.context.view_layer.update()
skel=suit.copy()
skel.data=bpy.data.meshes.new_from_object(suit.evaluated_get(bpy.context.evaluated_depsgraph_get()))
skel.modifiers.clear()
skel.parent=None
skel.name='Oda | tailored suit'
skel.data.materials.clear()
bpy.context.collection.objects.link(skel)
for ob in list(bpy.data.objects):
    if ob!=skel:bpy.data.objects.remove(ob,do_unlink=True)
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02/oda-suit.blend'),compress=True)
