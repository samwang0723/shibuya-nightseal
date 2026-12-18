"""Extract the original Silver Vein bust without applying modifiers or executing file scripts.

blender -b --factory-startup --disable-autoexec /path/to/Meshy_AI_Silver_Vein_20261217_texture.blend -P tools/silver-extract.py -- /tmp/silver
python3 tools/silver-mesh.py /tmp/silver/mesh.npz /tmp/silver/reduced.npz
python3 tools/silver-fit.py /tmp/silver
"""
import hashlib
from pathlib import Path
import sys
import bpy
import numpy as np

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
with open(bpy.data.filepath, 'rb') as src:
    assert hashlib.sha256(src.read()).hexdigest() == '722a38818f76be3e1e6d4dbff9a413b7016f3b79b59455459b374b82caba48ab'
mesh = bpy.data.objects['Mesh_0'].data
assert len(mesh.vertices) == 831651 and len(mesh.loops) == len(mesh.polygons) * 3
diffuse = bpy.data.images['Image_0']
assert tuple(diffuse.size) == (4096, 4096) and diffuse.colorspace_settings.name == 'sRGB'
(out / 'Image_0.raw').write_bytes(diffuse.packed_file.data)


def read(rows, name, width, dtype='f4'):
    data = np.empty((len(rows), width), dtype=dtype)
    rows.foreach_get(name, data.ravel())
    return data


np.savez(out / 'mesh.npz', v=read(mesh.vertices, 'co', 3),
         f=read(mesh.loops, 'vertex_index', 1, 'i4').reshape(-1, 3),
         uv=read(mesh.uv_layers[0].data, 'uv', 2).reshape(-1, 3, 2))
