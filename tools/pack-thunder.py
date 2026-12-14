"""Export the exact two hand meshes in player view, splitting vertices only at UV seams."""
import bpy, sys, struct, math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def lighting(m):
    # Sample soft visibility against the hand itself, so shadows do not
    # stick to a knuckle as the opposite palm moves away.
    verts=[v.co.copy() for v in m.vertices]
    tree=BVHTree.FromPolygons(verts,[tuple(t.vertices) for t in m.loop_triangles],all_triangles=True)
    dome=[Vector((math.cos(k*2.4)*math.sqrt(1-z*z),math.sin(k*2.4)*math.sqrt(1-z*z),z)) for k in range(64) for z in [(k+.5)/32-1]]
    key=Vector((.38,-.79,.54)).normalized()
    rim=Vector((-.84,.15,.54)).normalized()
    light=[]
    for v in m.vertices:
        n=v.normal.normalized()
        pt=v.co+n*.001
        occlusion=0
        for d in dome:
            dot=n.dot(d)
            if dot>0:
                distance=tree.ray_cast(pt,d,.35)[3]
                if distance is not None: occlusion+=dot*(1-distance/.35)/16
        form=.685+.326*max(0,n.dot(key))+.24*max(0,n.dot(rim))+.054*max(0,n.z)
        edge=max(0,1-abs(n.y))
        brightness=(form+.144*edge**4)*(1-.675*min(1,occlusion))
        light.append(brightness)
    return light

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
