"""Blender batch export. Run with -b -Y input.blend -P tools/mesh-officer.py -- OUT"""
from pathlib import Path
import bpy, numpy as np, sys
base=Path(sys.argv[sys.argv.index('--')+1])
base.mkdir(exist_ok=True,parents=True)
obj=bpy.data.objects['Mesh_0']
m=obj.data
for link in obj.active_material.node_tree.links:
 if link.to_socket.name=='Base Color':
  im=link.from_node.image
  assert list(im.size)==[4096,4096] and im.packed_file
  (base/'albedo.jpg').write_bytes(im.packed_file.data)
 if link.to_node.type=='NORMAL_MAP' and link.from_node.type=='TEX_IMAGE':
  (base/'normal.png').write_bytes(link.from_node.image.packed_file.data)
def coords(m):
 v=np.empty(len(m.vertices)*3,'f')
 m.vertices.foreach_get('co',v)
 return v.reshape(-1,3)
v=coords(m)
x,y,z=v.T
car=bool(obj.dimensions.x>1.6)
if car: print('Bounds',v.min(0),v.max(0),flush=True)
mask=(z>.628)|((abs(x)>.248)&(z<.026)&(z>-.21))
group=obj.vertex_groups.new(name='Preserve portrait and hands')
group.add(np.flatnonzero(mask).tolist(),0.56,'REPLACE')
group.add(np.flatnonzero(~mask).tolist(),1.,'REPLACE')
dec=obj.modifiers.new('Game topology','DECIMATE')
dec.ratio=.024 if car else .072
if not car: dec.vertex_group=group.name
dec.vertex_group_factor=.012
dec.use_collapse_triangulate=True
print('Starting simplification',len(v),len(m.polygons),flush=True)
bpy.context.view_layer.objects.active=obj
bpy.ops.object.modifier_apply(modifier=dec.name)
m=obj.data
v=coords(m)
q=np.empty(len(m.loops),'i')
m.loops.foreach_get('vertex_index',q)
uv=np.empty(len(m.loops)*2,'f')
m.uv_layers.active.data.foreach_get('uv',uv)
np.savez(base/'game.npz',v=v,q=q.reshape(-1,3),uv=uv.reshape(-1,3,2))
print('Mesh',len(v),len(q)//3,'Head',(v[:,2]>.63).sum(),flush=True)
