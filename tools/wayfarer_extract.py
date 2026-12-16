"""Extract the authored UVs and 4K paint with Blender. Never save the source scene."""
from pathlib import Path
import sys
import bpy
import numpy as np

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
actor = bpy.data.objects['Mesh_0']
bpy.context.view_layer.objects.active = actor
material = actor.data.materials[0]
albedo = material.node_tree.nodes['Image Texture'].image
assert tuple(albedo.size) == (4096,4096) and albedo.colorspace_settings.name == 'sRGB'
(out/'albedo.jpg').write_bytes(albedo.packed_file.data)

# Preserve topology for the fingers and face while simplifying the coat.
group = actor.vertex_groups.new(name='Articulation')
for amount,region in [
    (.03, lambda p: p.z < -.72),
    (.67, lambda p: p.z > .68),
    (1., lambda p: p.z > .68 and p.z < .87 and p.y < -.047),
    (.34, lambda p: abs(p.x) > .42 and p.z < .21)
]:
    group.add([v.index for v in actor.data.vertices if region(v.co)],amount,'REPLACE')
mod = actor.modifiers.new('Web','DECIMATE')
mod.ratio = .108
mod.use_collapse_triangulate = True
mod.vertex_group = group.name
mod.vertex_group_factor = .003
mod.invert_vertex_group = True
bpy.ops.object.modifier_apply(modifier=mod.name)
m = actor.data
v = np.empty(len(m.vertices)*3,'f')
q = np.empty(len(m.loops),'i')
uv = np.empty(len(q)*2,'f')
m.vertices.foreach_get("co",v)
m.loops.foreach_get("vertex_index",q)
m.uv_layers.active.data.foreach_get("uv",uv)
np.savez(out/'rig.npz',v=v.reshape(-1,3),q=q.reshape(-1,3),uv=uv.reshape(-1,3,2))
print('vertices',len(v)//3,'faces',len(q)//3)
