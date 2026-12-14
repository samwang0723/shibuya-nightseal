"""Blender 4.3. Run blender -b -t 6 -P tools/hospital/case.py from the repository root."""
import bpy as b, math, os, struct
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=24
sc.cycles.max_bounces=3
sc.cycles.use_denoising=False
sc.render.resolution_x=4096
sc.render.resolution_y=2304
sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=b.data.worlds.new('Pearl')
sc.world.color=(.42,.48,.55)
items=[]
def surface(name,col,metal=.1,rough=.32):
 m=b.data.materials.new(name);m.use_nodes=True
 nt=m.node_tree;p=nt.nodes['Principled BSDF']
 base=tuple((i/255)**2.2 for i in bytes.fromhex(col))
 p.inputs['Base Color'].default_value=(*base,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=165;n.inputs['Detail'].default_value=3
 bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.21;bump.inputs['Distance'].default_value=.00019
 nt.links.new(n.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 if name=='light':
  p.inputs['Emission Color'].default_value=(.02,.78,1,1)
  p.inputs['Emission Strength'].default_value=2
 m['hex']=col
 return m
shell=surface('Bone','eee9df');edge=surface('Graphite','393d44',.27,.51);dark=surface('Gasket','171c21',0,.61)
metal=surface('Latch','aab5be',.87,.25);orange=surface('Vermilion','f16021');teal=surface('Teal','007c7b')
led=surface('light','42e7ff')
def block(m,x,y,z,w,d,h,r=.002,rot=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=b.context.object;o.dimensions=(w,d,h)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.name=m.name;o.data.materials.append(m)
 if r:
  mo=o.modifiers.new('Fillet','BEVEL');mo.width=min(r,min(w,d,h)*.49);mo.segments=6 if r>.005 else 3;mo.harden_normals=True
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 o.rotation_euler.y=rot
 items.append(o)
 return o
def pin(x,y,z,axis=False):
 b.ops.mesh.primitive_cylinder_add(vertices=14,radius=.0032,depth=.001,location=(x,y,z),rotation=(0 if axis else math.pi/2,0,0))
 o=b.context.object;o.name='Recess';o.data.materials.append(metal);items.append(o)
 if axis:block(dark,x,y,z+.0006,.004,.001,.0004,0)
 else:block(dark,x,y-.0006,z,.004,.0004,.001,0)
for z,h in [(.079,.148),(.203,.096)]:
 block(shell,0,0,z,.55,.361,h,.02)
 block(orange,.133,0,z,.041,.3628,h+.001,.004)
block(dark,0,0,.154,.548,.357,.011,.005)
block(metal,0,0,.159,.544,.355,.002)
for a in [-1,1]:
 for c in [-1,1]:
  for k in [.032,.222]:
   block(edge,a*.244,c*.151,k,.076,.073,.065,.018)
   if c==-1:pin(a*.249,-.188,k)
  block(dark,a*.237,c*.147,.007,.07,.057,.014,.006)
  pin(a*.083,c*.064,.255,True)
 for i in range(3):block(edge,a*.275,.032*(i-1),.091,.003,.022,.06,.001)
 x=.177*a
 block(dark,x,-.181,.145,.071,.009,.084,.004)
 block(metal,x,-.187,.145,.067,.008,.082,.003)
 block(edge,x,-.192,.145,.04,.005,.071)
 block(metal,x,-.2,.148,.036,.013,.075,.006)
 for z in [.116,.184]:block(metal,x,-.205,z,.046,.014,.012,.005)
 for c in [-1,1]:
  for z in [.123,.169]:pin(x+c*.027,-.1915,z)
 block(metal,.081*a,-.191,.121,.035,.025,.022,.007)
 block(orange,.081*a,-.206,.096,.021,.02,.059,.007)
 block(orange,.073*a,-.206,.071,.021,.02,.035,.006,.77*a)
 block(metal,.173*a,.185,.156,.073,.019,.032,.008)
block(orange,0,-.206,.061,.144,.02,.02,.007)
block(shell,0,0,.252,.184,.146,.005,.002)
block(teal,0,0,.255,.033,.098,.002)
block(teal,0,0,.255,.098,.033,.002)
block(metal,0,-.182,.201,.109,.009,.028,.004)
block(dark,0,-.188,.201,.084,.006,.021,.003)
block(led,0,-.191,.201,.076,.005,.012,.002)
for c in [-1,1]:pin(.047*c,-.187,.201)
b.context.view_layer.update()
deps=b.context.evaluated_depsgraph_get()
groups={}
for obj in items:
 ob=obj.evaluated_get(deps);me=ob.data;me.calc_loop_triangles()
 col=me.materials[0]['hex'];v,idx=groups.setdefault(col,([],[]))
 start=len(v)//6
 for vt in me.vertices:
  x,y,z=ob.matrix_world@vt.co;n=ob.matrix_world.to_3x3()@vt.normal
  v.extend((x,z,-y,(x+.33)*1.5,(z+.07)*2.6,.87+.28*n.z-.12*n.x-.09*n.y))
 for tri in me.loop_triangles:idx.extend(i+start for i in tri.vertices)
with open('docs/hospital/case.bin','wb') as f:
 for col,(v,idx) in groups.items():
  f.write(struct.pack('<III',int(col,16),len(v),len(idx)))
  f.write(struct.pack('<%df'%len(v),*v));f.write(struct.pack('<%dI'%len(idx),*idx))
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('production/06/Seven.blend'),compress=True)
block(surface('Ground','c9cfd6',.0,.8),0,0,-.012,20,20,.02,0)
def aim(o):o.rotation_euler=(Vector((0,-.012,.123))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,size,energy in [((-.55,-.63,1.21),.96,19),((.56,-.22,.85),.58,9),((.1,1,.63),.71,28)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o)
b.ops.object.camera_add(location=(.68,-1.96,.935));cam=sc.camera=b.context.object;cam.data.lens=91;aim(cam)
sc.render.filepath=os.path.abspath('docs/hospital/Seven-4K.png')
b.ops.render.render(write_still=True)
