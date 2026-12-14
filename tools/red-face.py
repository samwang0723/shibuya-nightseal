"""blender -b --factory-startup --python tools/red-face.py

Build an editable portrait mesh, UVs and performance keys. Export only mesh
data and shape deltas for the web renderer. See portrait.cpp for the original face material.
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
# Portrait-space y, lateral radius, depth radius, sagittal centre, in mm.
# The jaw curves forward to the chin. Preserve enough clearance for a neck.
profile = [(-244,2,4,-2),(-225,32,43,-2),(-185,53,67,-3),(-103,69,84,-4),(-46,74,90,-6),
           (50,78,95,-6),(165,80,96,-4),(300,80,96,-3),(374,79,94,-2),
           (436,79,92,0),(482,79,92,1),(545,81,94,2),(610,80,95,3),
           (700,76,89,8),(775,72,81,14),(842,66,72,21),(900,59,64,27),
           (971,47,49,39),(1035,31,32,56),(1070,18,18,67),(1084,2,3,72)]
verts, faces = [], []
N=64
for row,(v,w,d,o) in enumerate(profile):
    for k in range(N):
        a = 2*pi*k/N
        x = w*.001*sin(a)
        z = (454-v)*.000176
        ca=cos(a)
        y = -.001*(o+d*ca*(1+.267*sin(a)**2))
        i = len(verts)
        verts.append((x,y,z))
        if row:
            j = i+1 if k+1<N else i+1-N
            faces.append((i-N,i,j,j-N))
mesh=bpy.data.meshes.new('Satsuki | cheek volumes')
mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('Satsuki | car 1',mesh)
scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
sub=obj.modifiers.new('Orbital and mouth loops','SUBSURF')
sub.levels=2
bpy.ops.object.modifier_apply(modifier=sub.name)
mesh=obj.data
uvs=mesh.uv_layers.new(name='Satsuki')
data=[]
for vert in mesh.vertices:
    x,y,z=vert.co
    v=454-z/.000176
    u=x/.000176
    front=smooth((-y-.025)/.045)*smooth((v+14)/188)
    r=abs(u)
    eye=bump((r-177)/98,(v-447)/44)
    brow=bump((r-175)/149,(v-363)/43)
    cheek=bump((r-247)/109,(v-563)/95)
    nose=bump(u/59,(v-668)/55)+.73*bump(u/57,(v-572)/127)
    nostril=bump((r-65)/27,(v-694)/28)
    lip=bump(u/119,(v-843)/28)+.94*bump(u/101,(v-892)/22)
    mouth=bump(u/118,(v-861)/10)
    side=bump((r-308)/95,(v-776)/126)
    p=.0035*brow-.0035*eye+.006*cheek+.016*nose+.006*nostril-.001*bump(u/26,(v-778)/33)
    p+=.004*lip-.003*mouth-.003*side+.006*bump(u/96,(v-1000)/61)
    # Eye rims, nasal wings, alar notches, philtrum and lip roll.
    t=(r-184)/93
    arc=470-10*t-44*(1-t*t)-3*t*(1-t*t)
    low=486-9*t-16*t*t+5*exp(-((u+63)/30)**2)
    p+=.00165*bump(t/.91,(v-453)/38)+.00135*bump(t,(v-arc)/10)
    p-=.00086*bump(t,(v-arc+17)/6)
    p+=.0011*bump(t,(v-low-7)/10)-.00072*bump(t,(v-low-25)/10)
    p+=.0021*bump((r-67)/23,(v-695)/22)-.00259*bump((r-46)/17,(v-718)/10)
    p+=.00123*bump((r-19)/13,(v-782)/38)-.00133*bump((r-127)/20,(v-862)/21)
    vert.co.y-=p*front
    shade=.69+front*(.32-.16*(r/440)**3+.069*cheek-.13*side-.061*eye-.19*mouth+.072*lip)
    # The back of the cranium stays neutral under the hair.
    px=u*front+405*(1-front)
    py=min(1122,max(-35,v))*front+186*(1-front)
    data.append(((2048+2.3*px)/4096,(110+2.3*py)/2732,shade,front,v,u,lip,eye))
for poly in mesh.polygons:
    poly.use_smooth=True
    for idx in poly.loop_indices:
        u,v=data[mesh.loops[idx].vertex_index][:2]
        uvs.data[idx].uv=(u,1-v)
basis=obj.shape_key_add(name='Rest')
jaw=obj.shape_key_add(name='Catch breath')
sneer=obj.shape_key_add(name='Recognition')
for k, (u,v,shade,front,row,x,lip,eye) in enumerate(data):
    gape=smooth((row-852)/21)*front
    jaw.data[k].co+=Vector((x*.000008*lip, .003*gape, -.008*gape*(.24+.76*exp(-abs(x/102)**3))))
    smirk=bump((abs(x)-114)/62,(row-862)/50)
    furrow=bump((abs(x)-92)/104,(row-374)/68)
    sneer.data[k].co+=Vector((.000019*x*smirk*front,-.002*smirk*front,front*(.0049*smirk*(1+x*.003)-.006*furrow-.0007*eye)))
for frame,j,s in [(1,0,0),(13,.14,.6),(24,1,1),(42,0,0)]:
    for key,weight in [(jaw,j),(sneer,s)]:
        key.value=weight;key.keyframe_insert('value',frame=frame)
scene.frame_end=42
scene.frame_set(1)
mat=bpy.data.materials.new('Satsuki | 4096 x 2732')
mat.use_nodes=True
nodes=mat.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(docs/'art/chapter02/portrait.webp'))
tex.image.filepath='//../../docs/art/chapter02/portrait.webp'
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
