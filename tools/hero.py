"""Blender sculpt pass for the illustrated wrist cages. Use tools/hand-model.py."""
from pathlib import Path
from math import sin, cos, pi, exp, hypot
from struct import unpack, pack
import sys, json, bpy, bmesh

base=Path(__file__).resolve().parents[1]
raw=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.resolution_x,scene.render.resolution_y=3840,2160
scene.render.resolution_percentage=100
chains=json.loads((base/'docs/hand-bones.js').read_text().split('fingers=')[1])
layout=[(16,12,391,961),(960,12,466,963),(1880,12,546,1128),(2800,12,461,896),
        (16,1820,331,853),(1880,1820,552,854),(1880,12,546,1128)]
names=['Trace','Sword seal','Talisman','Release','Gather L','Gather R','Light']
def ridge(x,span):
    return exp(-(x/span)**2)

def sculpt(src,dst,k):
    n,f,lo,hi=unpack('<4h',src.read(8))
    samples=[unpack('<7h',src.read(14)) for _ in range(n)]
    tris=[unpack('<3H',src.read(6)) for _ in range(f)]
    ox,oy,wx,wy=layout[k]
    # All projected contact points and UV silhouettes stay fixed. Work in
    # the two depth layers so that tightly folded fingers cannot pick up
    # an adjacent finger's UV, even under a 90 degree wrist rotation.
    side=1 if k in (1,2,3,5,6) else -1
    bm=bmesh.new()
    for x,y,front,back,*rest in samples:
        bm.verts.new((x,y,front))
    bm.verts.ensure_lookup_table()
    for a,b,c in tris:
        bm.faces.new((bm.verts[a],bm.verts[b],bm.verts[c]))
    bm.verts.index_update()
    for v in bm.verts:
        x,y,z,back,bone,along,influence=samples[v.index]
        if v.is_boundary or z-back<18 or y>=1510 or k in (2,6) and y<919:
            continue
        neighbors=[samples[e.other_vert(v).index] for e in v.link_edges]
        adjacent=[w[2] for w in neighbors if w[4]==bone and abs(z-w[2])<21]
        avg=(sum(adjacent)/len(adjacent)-z) if adjacent else 0
        weight=influence/1000
        t=along/1000
        # Extensor ridges, nail rim, creases below the intermediate and
        # distal joints. The four tendon lines converge towards the wrist.
        joint=ridge(t-1,.19)+.79*ridge(t-2,.145)
        groove=ridge(t-.80,.053)+.81*ridge(t-1.82,.064)
        nail=3.7*ridge(t-2.66,.27)-1.8*ridge(t-2.39,.055)
        finger=weight*(9.7*joint-3.7*groove+nail+1.4*cos(t*pi*2))
        dx=side*(x-wx)
        pull=(wy-y)
        tendon=sum(ridge(dx-(1.5-i)*(42+.17*pull)+.122*pull,12) for i in range(4))
        hand=(1-weight)*ridge(pull-211,154)*(7*tendon+4.8*cos(.018*dx))
        cuff=ridge(pull+96,73)*(4*sin(.14*pull+.008*dx)+3*cos(.025*dx))
        v.co.z+=.31*avg+finger+hand+cuff
    top=[max(s[3]+1,round(v.co.z)) for v,s in zip(bm.verts,samples)]
    # Add local edge loops at knuckles, keeping crease details on mobile
    # without uniformly subdividing the sleeve and paper.
    mid={}
    for e in bm.edges:
        a,b=sorted(v.index for v in e.verts)
        v,w=samples[a],samples[b]
        if e.is_boundary or v[4]<0 or v[4]!=w[4] or min(v[6],w[6])<210:continue
        if hypot(w[0]-v[0],w[1]-v[1])<12 or abs(v[5]-w[5])>490:continue
        if min(abs((v[5]+w[5])*.5-i) for i in (980,2020,2610))>220:continue
        row=[(i+j)//2 for i,j in zip(v,w)]
        row[2]=round((top[a]+top[b])*.5+1.25)
        mid[(a,b)]=len(samples)
        top.append(row[2]);samples.append(row)
    bm.free()
    front=[]
    for a,b,c in tris:
        edge=lambda i,j:mid.get(tuple(sorted((i,j))))
        ab,bc,ca=edge(a,b),edge(b,c),edge(c,a)
        count=sum(x is not None for x in (ab,bc,ca))
        if not count:front.append((a,b,c));continue
        while ab is None or count==2 and bc is None:
            a,b,c=b,c,a;ab,bc,ca=bc,ca,ab
        if count==1:front.extend([(a,ab,c),(ab,b,c)])
        if count==2:front.extend([(a,ab,c),(ab,bc,c),(ab,b,bc)])
        if count==3:front.extend([(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)])
    n=len(samples)
    points=[]
    for reverse in (False,True):
        for i,(x,y,_,back,*attrs) in enumerate(samples):
            points.append(((x-wx)*.00021,-(back if reverse else top[i])*.00021,(wy-y)*.00021))
    boundary=set()
    for a,b,c in front:
        for edge in [(a,b),(b,c),(c,a)]:
            if edge[::-1] in boundary:boundary.remove(edge[::-1])
            else:boundary.add(edge)
    faces=[(a,c,b) for a,b,c in front]+[(a+n,b+n,c+n) for a,b,c in front]
    faces.extend((a,b,b+n,a+n) for a,b in sorted(boundary))
    geo=bpy.data.meshes.new(names[k])
    geo.from_pydata(points,[],faces)
    geo.update()
    obj=bpy.data.objects.new(names[k],geo)
    scene.collection.objects.link(obj)
    obj.location=((k%4-1.5)*.235,0,-.43*(k//4))
    uv=geo.uv_layers.new(name='Mudra')
    for loop in geo.loops:
        x,y=samples[loop.vertex_index%n][:2]
        u,v=(1774-y,x) if k in (4,5) else (x,y)
        uv.data[loop.index].uv=((ox+u+.5)/4096,1-(oy+v+.5)/2732)
    for poly in geo.polygons:poly.use_smooth=True
    if k<6:
        for j,chain in enumerate(chains[k]):
            for m in range(3):
                group=obj.vertex_groups.new(name='Digit %d joint %d'%(j+1,m+1))
                for i,row in enumerate(samples):
                    if row[4]==j and row[6] and min(2,row[5]//1000)==m:
                        group.add([i,n+i],row[6]/1000,'REPLACE')
    assert len(front)<32768 and n<32768
    dst.write(pack('<4H',n,len(front),lo,hi))
    for i,(x,y,_,back,bone,t,w) in enumerate(samples):
        z=round(-geo.vertices[i].co.y/.00021)
        dst.write(pack('<7h',x,y,z,back,bone,t,w))
    for tri in front:dst.write(pack('<3H',*tri))
    print(names[k],n,len(front))
for file,poses in [('hand-mesh.bin',range(6)),('phone-grip.bin',[6])]:
    with (raw/file).open('rb') as src,(base/'docs'/file).open('wb') as dst:
        for k in poses:sculpt(src,dst,k)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'production/01/mudra.blend'),compress=True)
