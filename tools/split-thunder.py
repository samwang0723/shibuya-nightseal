"""Build two independent, closed, rigid hands from the paired Bound Ritual source."""
from pathlib import Path
import sys, math, bpy, bmesh
from mathutils.bvhtree import BVHTree
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(exist_ok=True,parents=True)
ob,=[o for o in bpy.context.scene.objects if o.type=='MESH']
source=ob.active_material.node_tree.nodes['Image Texture'].image
assert source.packed_file and tuple(source.size)==(4096,4096)
assert source.packed_file.data.startswith(b'\xff\xd8')
(out/'thunder.jpg').write_bytes(source.packed_file.data)
bpy.context.view_layer.objects.active=ob
bpy.ops.object.select_all(action='DESELECT')
ob.select_set(True)
if len(ob.data.polygons)>100000:
    dec=ob.modifiers.new('Game topology','DECIMATE')
    dec.ratio=48000/len(ob.data.polygons)
    dec.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=dec.name)
print('reduced',len(ob.data.vertices),len(ob.data.polygons),flush=True)
def ease(v):
    a=max(0,min(1,v))
    return a*a*(3-2*a)
for side,name in [(-1,'Left'),(1,'Right')]:
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],
        dist=0.000001,plane_co=(0,0,0),plane_no=(side,0,0),clear_inner=True)
    # Two bridges run through the upper knuckles and the folded finger
    # behind the thumbs. Keep the nails intact on the camera-facing side.
    edge=[e for e in bm.edges if e.is_boundary and all(abs(v.co.x)<.00001 for v in e.verts)]
    print('cut',name,len(edge),sum(e.is_boundary for e in bm.edges),flush=True)
    caps=bmesh.ops.holes_fill(bm,edges=edge,sides=0)['faces']
    print('caps',len(caps),flush=True)
    uv=bm.loops.layers.uv.active
    for f in caps:
        f.material_index=1
        for loop in f.loops:
            x,y,z=loop.vert.co
            loop[uv].uv=(.545+.047*(y-.29),.475+.045*(z-.58))
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3],ngon_method='BEAUTY')
    # Recess the web at the small lower bridge. Feather the rim of the
    # knuckles to the contact patch, leaving the original thumb endpoints.
    for v in bm.verts:
        x,y,z=v.co
        if abs(x)>.073 or z<.28 or y<.14: continue
        falloff=ease(1-abs(x)/.073)*ease((y-.14)/.042)
        r=math.hypot((y-.286)/.11,(z-.624)/.092)
        v.co.x+=side*falloff*(.014 if z<.50 else .008*ease((r-.55)/.53))
    # A few triangles in the narrow folds can cross after decimation.
    # Relax only the involved vertices, checking the full hand after each pass.
    bm.faces.ensure_lookup_table()
    for step in range(13):
        bv=BVHTree.FromBMesh(bm)
        intersections=[(a,b) for a,b in bv.overlap(bv) if a<b and
                       not set(bm.faces[a].verts).intersection(bm.faces[b].verts)]
        print(name,'intersections',len(intersections),flush=True)
        if not intersections: break
        assert step<12
        affected={v for pair in intersections for face in pair for v in bm.faces[face].verts}
        bmesh.ops.smooth_vert(bm,verts=list(affected),factor=.32,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    missing=sum(not e.is_manifold for e in bm.edges)
    print(name,'nonmanifold edges',missing,'area',sum(f.calc_area() for f in bm.faces),'volume',bm.calc_volume(signed=True),flush=True)
    assert not missing and all(v.is_manifold for v in bm.verts)
    assert all(e.is_contiguous for e in bm.edges) and bm.calc_volume(signed=True)>0
    obj=bpy.data.objects.new('Thunder.'+name,bpy.data.meshes.new(name))
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(ob.active_material)
    obj.data.materials.append(ob.active_material)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    print(name,len(obj.data.vertices),len(obj.data.polygons))
bpy.data.objects.remove(ob,do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hands.blend'))
