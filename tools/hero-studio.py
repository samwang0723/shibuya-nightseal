"""Render the retextured character from its delivery GLB at native resolution."""
import bpy,sys
from mathutils import Vector
from pathlib import Path
folder=Path('docs/hero').resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'Shinobi.glb'))
actor=next(a for a in bpy.context.scene.objects if a.type=='ARMATURE')
assert len(actor.data.bones)==24 and len(bpy.data.actions)>=4
actor.data.pose_position='REST'
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=14
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=97
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Slate')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.078,.097,.126,1)
def point(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def softbox(x,y,z,power,size,col):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=col
    point(o,(0,0,1.33))
softbox(-1.46,-2.12,3.1,208,1.64,(1,.85,.78))
softbox(1.9,-1.62,2.1,113,1.71,(.63,.78,1))
softbox(-.77,.96,2.12,189,1.3,(.33,.74,1))
bpy.ops.object.camera_add(location=(0,-5,.86));scene.camera=bpy.context.object
cam=scene.camera;cam.data.type='ORTHO'
for name,pos,at,width,h in [('full',(0,-5,.86),(0,0,.86),2.04,4096),('face',(-1.16,-4,1.66),(0,0,1.588),.53,2304)]:
    cam.location=pos;point(cam,at)
    cam.data.ortho_scale=width
    scene.render.resolution_x=4096;scene.render.resolution_y=h
    scene.render.filepath=str(folder/(name+'.jpg'))
    bpy.ops.render.render(write_still=True)
