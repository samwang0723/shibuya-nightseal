import math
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
