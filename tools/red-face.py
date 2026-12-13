"""blender -b --factory-startup --python tools/red-face.py

Build an editable portrait mesh, UVs and performance keys. Export only mesh
data and shape deltas for the web renderer. The game reuses the evacuee atlas.
"""
from pathlib import Path
from math import sin, cos, pi, sqrt, exp
import bpy
from mathutils import Vector
import struct

base = Path(__file__).resolve().parents[1]
docs = base / 'docs'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y = 3840, 2160
scene.render.resolution_percentage = 100
scene.unit_settings.system = 'METRIC'
def smooth(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)
def bump(u,v):
    return exp(-u*u-v*v)
# Cranial planes, temple, orbit, cheek, jaw and chin radii. Y in portrait UV.
profile = [(39,2,7),(43,46,61),(50,72,78),(60,87,90),(70,94,98),
           (82,96,100),(91,94,98),(96,92,95),(101,93,96),(108,94,98),
           (115,92,97),(123,89,95),(128,85,93),(133,82,92),(135,81,92),
           (137,80,91),(139,78,90),(141,76,88),(143,73,87),(147,68,85),
           (151,59,82),(155,47,78),(159,34,68),(163,21,48),(165,2,6)]
verts, faces = [], []
N=56
for row,(v,w,d) in enumerate(profile):
    for k in range(N):
        a = 2*pi*k/N
        x = w*.001*sin(a)
        z = (99-v)*.00191
        y = -.01-d*.001*cos(a)
        i = len(verts)
        verts.append((x,y,z))
        if row:
            j = i+1 if k+1<N else i+1-N
            faces.append((i-N,i,j,j-N))
mesh=bpy.data.meshes.new('Portrait | contour cage')
mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('Car 01 | woman in red',mesh)
scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
sub=obj.modifiers.new('Orbital and mouth loops','SUBSURF')
sub.levels=1
bpy.ops.object.modifier_apply(modifier=sub.name)
mesh=obj.data
uvs=mesh.uv_layers.new(name='Passengers')
data=[]
for vert in mesh.vertices:
    x,y,z=vert.co
    v=99-z/.00191
    u=x/.00219
    front=smooth(-y/.067)
    r=abs(u)
    eye=bump((r-16)/10,(v-99)/6)
    brow=bump((r-15)/16,(v-91+.23*r)/4)
    cheek=bump((r-23)/12,(v-110)/9)
    nose=bump(u/5,(v-117)/6)+.47*bump(u/5,(v-105)/13)
    nostril=bump((r-6)/3,(v-119)/3)
    philtrum=bump(u/4,(v-126)/5)
    lip=bump(u/14,(v-136)/5)+.57*bump(u/11,(v-142)/3)
    mouth=bump(u/12,(v-138)/1.75)
    cheek_hollow=bump((r-26)/9,(v-125)/8)
    p=.008*brow-.006*eye+.007*cheek+.021*nose+.007*nostril-.002*philtrum
    p+=.007*lip-.011*mouth-.004*cheek_hollow+.005*bump(u/12,(v-154)/7)
    vert.co.y-=p*front
    shade=(.69+.25*front-.32*eye-.16*brow-.14*cheek_hollow-.46*mouth-.18*lip)
    # Slope the painted brows toward the bridge of the nose.
    data.append(((1430+u)/1706,(v+brow*(r-18)*.5)/922,shade,front,v,u,lip,eye))
for poly in mesh.polygons:
    poly.use_smooth=True
    for idx in poly.loop_indices:
        u,v=data[mesh.loops[idx].vertex_index][:2]
        uvs.data[idx].uv=(u,1-v)
basis=obj.shape_key_add(name='Rest')
jaw=obj.shape_key_add(name='Cry')
sneer=obj.shape_key_add(name='Snarl')
for k, (u,v,shade,front,row,x,lip,eye) in enumerate(data):
    gape=smooth((row-136)/4)*front
    jaw.data[k].co+=Vector((x*.00032*lip, .009*gape, -.034*gape*(.36+.64*exp(-abs(x/17)**3))))
    f=bump((abs(x)-11)/8,(row-130)/6)
    sneer.data[k].co+=Vector((0,-.005*f*front,front*(.007*f+.0035*lip-.003*eye)))
for frame,j,s in [(1,0,0),(13,.14,.6),(24,1,1),(42,0,0)]:
    for key,weight in [(jaw,j),(sneer,s)]:
        key.value=weight;key.keyframe_insert('value',frame=frame)
scene.frame_end=42
scene.frame_set(1)
mat=bpy.data.materials.new('Evacuees | existing 4096 x 2214')
mat.use_nodes=True
nodes=mat.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(docs/'art/4k/evacuees.webp'))
tex.image.filepath='//../../docs/art/4k/evacuees.webp'
tex.location=(-460,340)
mat.node_tree.links.new(tex.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
obj.data.materials.append(mat)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_distance=.52
        space.region_3d.view_rotation=(.707107,.707107,0,0)
        space.shading.color_type='TEXTURE'
scene.tool_settings.use_keyframe_insert_auto=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'production/02/red-face.blend'),relative_remap=False,compress=True)
def xyz(co):
    return co.x,co.z,-co.y
mesh.calc_loop_triangles()
with (docs/'red-face.bin').open('wb') as out:
    out.write(struct.pack('<2I',len(mesh.vertices),len(mesh.loop_triangles)))
    for k,p in enumerate(mesh.vertices):
        out.write(struct.pack('<12f',*xyz(p.co),*data[k][:3],*xyz(jaw.data[k].co-p.co),*xyz(sneer.data[k].co-p.co)))
    for tri in mesh.loop_triangles:
        out.write(struct.pack('<3H',*tri.vertices))
