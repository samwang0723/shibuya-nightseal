"""Neutral clay proof of the untextured runtime model. No image textures."""
import bpy, bmesh, json, sys, math
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
model=json.load(open(args[0]))
out=Path(args[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
S=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.device='CPU'
S.cycles.samples=8
S.cycles.max_bounces=2
S.cycles.diffuse_bounces=1
S.cycles.glossy_bounces=1
S.cycles.use_denoising=False
S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.083
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
S.render.image_settings.compression=18
S.render.resolution_x=3840
S.render.resolution_y=2160
S.render.resolution_percentage=100
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.world=bpy.data.worlds.new('Cool fill')
S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.126,.162,.211,1.)
def material(name,tone):
 m=bpy.data.materials.new(name);m.diffuse_color=(*tone,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*tone,1)
 bs.inputs['Roughness'].default_value=.62
 return m
mat=material('Porcelain | no maps',(.64,.621,.596))
wire=material('Triangle edges',(.65,.67,.71))
nodes=wire.node_tree.nodes
graph=wire.node_tree.links
edge=nodes.new('ShaderNodeWireframe')
edge.use_pixel_size=True
edge.inputs[0].default_value=.92
mix=nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value=(.55,.58,.61,1)
mix.inputs[2].default_value=(.006,.021,.036,1)
graph.new(edge.outputs[0],mix.inputs[0])
graph.new(mix.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
coll=bpy.data.collections.new('Oda | runtime capture')
S.collection.children.link(coll)
source=[]
for name,data in model.items():
 me=bpy.data.meshes.new(name)
 p,q=data['p'],data['q']
 v=[(p[j],-p[j+2],p[j+1]) for j in range(0,len(p),3)]
 me.from_pydata(v,[],[q[j:j+3]for j in range(0,len(q),3)])
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 me.update()
 for poly,flat in zip(me.polygons,data['flat']):poly.use_smooth=not flat
 me.materials.append(mat)
 ob=bpy.data.objects.new(name,me);coll.objects.link(ob);source.append(ob)
print('dimensions',[(a.name,len(a.data.vertices),len(a.data.polygons)) for a in source],flush=True)
def add(name,data,pos):
 o=bpy.data.objects.new(name,data);S.collection.objects.link(o);o.location=pos;return o
def aim(o,pt):
 o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,pos,power,w,tint):
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=w;l.color=tint
 o=add(name,l,pos);aim(o,(0,0,1.27))
lamp('Silk | key',(-2.9,-3.8,3.25),334,2.63,(1,.956,.889))
lamp('Softbox | fill',(3.72,-3.74,1.84),137,2.56,(.82,.9,1.))
lamp('Cool rim',(1.35,2.7,3.65),498,2.23,(.72,.856,1))
cam=add('Study',bpy.data.cameras.new('Orthographic'),(0,-6,1.04));S.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=3.48
aim(cam,(0,0,.88))
floor=material('Charcoal',(.024,.034,.05))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002))
ground=bpy.context.object;ground.name='Ground';ground.data.materials.append(floor)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,6,0),rotation=(math.pi/2,0,0))
wall=bpy.context.object;wall.name='Wall';wall.data.materials.append(floor)
bpy.context.preferences.filepaths.save_version=0
if 'save' in args:
 for obj in bpy.context.selected_objects:obj.select_set(False)
 for obj in source:obj.select_set(True)
 bpy.context.view_layer.objects.active=source[0]
 bpy.ops.export_scene.gltf(filepath=str(out/'oda-clay.glb'),use_selection=True,export_format='GLB',export_materials='EXPORT',export_texcoords=False,export_normals=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'oda-clay.blend'),compress=True)
copies=[]
def layout(name,angles,xs,width,at,pitch=.14):
 for obj in source:obj.hide_render=name=='hand' and not obj.name.startswith('Hand 1')
 for obj in copies:bpy.data.objects.remove(obj,do_unlink=True)
 copies.clear()
 for i,(angle,x) in enumerate(zip(angles,xs)):
  for original in source:
   if i:
    obj=original.copy();S.collection.objects.link(obj);copies.append(obj)
   else:obj=original
   obj.rotation_euler[2]=math.radians(angle);obj.location.x=x
   if name=='hand':
    a=math.radians(angle)
    obj.location.x-=.273*math.cos(a)+.148*math.sin(a)
   obj.material_slots[0].link='OBJECT'
   obj.material_slots[0].material=wire if name.startswith('wire') and i==0 else mat
 cam.location=(0,-6,at+pitch);aim(cam,(0,0,at));cam.data.ortho_scale=width
 S.render.filepath=str(out/(name+'4k.png'))
 bpy.ops.render.render(write_still=True)
shots={
 'full':([0,48,90,143,180],[-1.326,-.628,-.055,.514,1.218],3.49,.896,.255),
 'bust':([0,43,102,174],[-.93,-.25,.283,.89],2.64,1.252,.08),
 'head':([0,-59],[-.171,.192],.683,1.605,.13),
 'wire':([12,12],[-.351,.351],1.423,1.416,.06),
 'hand':([0,-53,157],[-.157,0,.156],.46,.753,.035),
 'brim':([40,103],[-.165,.172],.665,1.635,-.95),
 'front':([0],[0],3.55,.885,.13),
 'inspect':([3,-50,174],[-.626,.015,.664],1.99,1.317,.12)}
for name in args[2:]:
 if name=='preview':
  S.render.resolution_percentage=34
  S.cycles.samples=3
 elif name in shots:layout(name,*shots[name])
