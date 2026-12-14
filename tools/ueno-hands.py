"""blender -b --disable-autoexec INPUT.blend -P tools/ueno-hands.py -- kotodama|prajna"""
import bpy,sys,math,struct,subprocess,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from palm_light import lighting
name=sys.argv[-1]
assert name in ('kotodama','prajna')
o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=o
o.select_set(True)
# The Marked Hands source presents the PALMS to -Y. Rotate the entire pair,
# preserving left/right chirality and keeping the ink marks facing the player.
if name=='prajna':
    from mathutils import Matrix
    o.data.transform(Matrix.Rotation(math.pi,4,"Z"))
    o.data.update()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mod=o.modifiers.new('runtime','DECIMATE')
mod.ratio=46600/len(o.data.polygons)
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.separate(type='LOOSE')
bpy.ops.object.mode_set(mode='OBJECT')
hands=sorted([o.data for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.polygons)>1000],key=lambda m:sum(v.co.x for v in m.vertices)/len(m.vertices))
print(name,[len(m.polygons) for m in hands],flush=True)
assert len(hands)==2
with Path('docs/'+name+'.bin').open('wb') as f:
    f.write(b'THR1')
    for j,m in enumerate(hands):
        uv=m.uv_layers.active.data
        light=lighting(m)
        verts={}
        idx=[]
        for tri in m.loop_triangles:
            for vid,loop in zip(tri.vertices,tri.loops):
                x,y,z=m.vertices[vid].co
                u,v=uv[loop].uv
                val=lambda v: min(65535,max(0,round(v*65535)))
                key=(x,z,-y,val(u),val(1-v),round(light[vid]*32767))
                idx.append(verts.setdefault(key,len(verts)))
        assert len(verts)<65536
        tip=max(verts,key=lambda v:v[0] if name=='kotodama' and not j else v[1])
        if name=="prajna":assert tip[2]<0,"Ink must face the player, fingertips beyond the wrists"
        print('hand',j,len(verts),'tip',tip[:3],[(min(x),max(x)) for x in list(zip(*verts))[:3]],flush=True)
        f.write(struct.pack('<III',len(verts),len(idx),verts[tip]))
        for vert in verts:f.write(struct.pack('<fffHHH',*vert))
        f.write(struct.pack('<%dH'%len(idx),*idx))
        f.write(bytes(-f.tell()%4))
im=bpy.data.images['Image_0']
assert tuple(im.size)==(4096,4096)
with tempfile.NamedTemporaryFile(suffix='.jpg') as fp:
    fp.write(im.packed_file.data)
    fp.flush()
    for path,w,q in [('chapter05/',4096,96),('mobile/',2048,92),('',1024,90)]:
        subprocess.run(['magick',fp.name,'-resize',str(w)+'x','-quality',str(q),'docs/art/'+path+name+'.webp'],check=True)
