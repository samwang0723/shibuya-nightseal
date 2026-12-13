"""blender -b -noaudio --python-exit-code 1 -P tools/check-oda.py -- production/oda-review"""
from pathlib import Path
import bpy, sys, zipfile, tempfile, struct, json
base=Path(sys.argv[-1]).absolute()
src=base/'oda-clay.glb'
raw=src.read_bytes()
magic,ver,n,size,tag=struct.unpack_from('<4sIII4s',raw)
assert (magic,ver,n,tag)==(b'glTF',2,len(raw),b'JSON')
g=json.loads(raw[20:20+size])
assert not g.get('images') and not g.get('textures') and 'uri' not in g['buffers'][0]
bundle=base/'Oda-White-Model.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as f:
    f.write(src,src.name)
with tempfile.TemporaryDirectory() as d,zipfile.ZipFile(bundle) as f:
    copy=Path(f.extract(src.name,d))
    assert copy.read_bytes()==raw
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(copy))
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    tri=sum(len(o.data.polygons) for o in objs)
    print(len(objs),'mesh objects',tri,'triangles',len(raw),'GLB bytes',bundle.stat().st_size,'archive bytes')
    assert len(objs)>8 and tri>100000
