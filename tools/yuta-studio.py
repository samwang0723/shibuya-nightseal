"""Native UHD studio pose of the in-game Yuta meshes, no image-plane backdrop."""
import sys,bpy,numpy as np
from pathlib import Path
from mathutils import Vector
scene=bpy.context.scene
dest=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24 if 'proof' not in sys.argv else 3
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.render.resolution_x=4096;scene.render.resolution_y=4096
scene.render.resolution_percentage=100 if "proof" not in sys.argv else 19
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Soft gray')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.37,.38,.41,1)
src=np.load(dest/'mesh.npz')
geo=bpy.data.meshes.new('Meshy • Rainbound Resolve')
geo.from_pydata(src['v'].tolist(),[],src['q'].tolist())
geo.update()
obj=bpy.data.objects.new('Yuta',geo)
scene.collection.objects.link(obj)
geo.polygons.foreach_set('use_smooth',[True]*len(geo.polygons))
geo.uv_layers.new().data.foreach_set('uv',src['uv'].astype('f').ravel())
mat=bpy.data.materials.new('Yuta • studio')
geo.materials.append(mat)
mat.use_nodes=True
nodes=mat.node_tree.nodes
link=mat.node_tree.links.new
shader=nodes['Principled BSDF']
shader.inputs['Roughness'].default_value=.61
color=nodes.new('ShaderNodeTexImage')
link(color.outputs[0],shader.inputs['Base Color'])
normal=nodes.new('ShaderNodeTexImage')
normal.image=bpy.data.images.load(str(dest/'normal.png'))
normal.image.colorspace_settings.name='Non-Color'
bump=nodes.new('ShaderNodeNormalMap')
bump.inputs[0].default_value=.57
link(normal.outputs[0],bump.inputs['Color'])
link(bump.outputs['Normal'],shader.inputs['Normal'])
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(at,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=at);o=bpy.context.object
    o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color
    point(o,(0,0,1.14))
area((-1.64,-2.22,3.23),178,2.9,(1,.88,.78))
area((1.83,-1.63,2.21),96,2.34,(.75,.88,1))
area((-.72,.83,2.64),138,1.41,(.68,.81,1))
bpy.ops.object.camera_add(location=(0,-5,.854));scene.camera=bpy.context.object
point(scene.camera,(0,0,.854))
scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=1.932
def render(name):
    scene.render.filepath=str(dest/(name+'.png'))
    bpy.ops.render.render(write_still=True)

if 'closed' not in sys.argv:
    color.image=bpy.data.images.load(str(dest/'base.png'))
    render('Yuta-open')
if 'open' not in sys.argv:
    color.image=bpy.data.images.load(str(Path('docs/art/chapter02/passenger.webp').resolve()))
    render('Yuta-closed')
