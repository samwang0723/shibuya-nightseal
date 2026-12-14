"""Export the exact two hand meshes in player view, splitting vertices only at UV seams."""
import bpy, sys, struct, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from palm_light import lighting

out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
with out.open('wb') as f:
    f.write(b'THR1')
    for name in ('Thunder.Left','Thunder.Right'):
        m=bpy.data.objects[name].data
        uv=m.uv_layers.active.data
        light=lighting(m)
        verts={}
        idx=[]
        for tri in m.loop_triangles:
            for vid,loop in zip(tri.vertices,tri.loops):
                x,y,z=m.vertices[vid].co
                u,v=uv[loop].uv
                # Both hands share their origin in the little opening below
                # the touching knuckles. Blender +Z is up, -Y is towards us.
                key=(x,z-.49,.26-y,round(u*65535),round((1-v)*65535),round(light[vid]*32767))
                idx.append(verts.setdefault(key,len(verts)))
        assert len(verts)<65536 and len(idx)%6==0
        tip=min((abs(x),i) for (x,y,z,u,v,l),i in verts.items() if -.18<y<-.04 and z>.12)[1]
        print(name,len(verts),len(idx)//3,'thumb',list(verts)[tip])
        f.write(struct.pack('<III',len(verts),len(idx),tip))
        for vert in verts:
            f.write(struct.pack('<fffHHH',*vert))
        f.write(struct.pack('<%dH'%len(idx),*idx))
        f.write(bytes(-f.tell()%4))
