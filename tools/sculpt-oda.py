"""blender -b production/02/oda-base.blend --python-exit-code 1 --python tools/sculpt-oda.py
The editable base is the original MPFB cage from oda.py. Work in eye-local
millimetres, convert back to metres. Oda's right and left are distinct.
"""
import bpy
from pathlib import Path
from math import exp, sin, cos, sqrt
from struct import pack
root=Path(__file__).resolve().parents[1]
obj=bpy.data.objects['Officer Oda']
bpy.context.view_layer.objects.active=obj
bpy.ops.object.shape_key_remove(all=True)
sub=obj.modifiers.new('Facial edge loops','SUBSURF')
sub.levels=1
bpy.ops.object.modifier_apply(modifier=sub.name)
geo=obj.data
# Refine only the visible orbital, nasal and lip loops. Do not spend
# another level on the posterior skull hidden under the service cap.
import bmesh
bm=bmesh.new()
bm.from_mesh(geo)
central=[e for e in bm.edges if all(v.co.z>.072 and abs(v.co.x)<.057 and -.084<v.co.y<.029 for v in e.verts)]
bmesh.ops.subdivide_edges(bm,edges=central,cuts=1,use_grid_fill=True,smooth=.21)
bm.to_mesh(geo)
bm.free()
geo.update()
assert len(geo.vertices)<65536
def gauss(q):return exp(-q*q)
def sat(q):return min(1,max(0,q))
def mix(a,b,t):return a+(b-a)*sat(t)
attrs=[]
for v in geo.vertices:
    x,y,z=[a*1000 for a in v.co]
    a=abs(x)
    s=1 if x>0 else -1
    mask=sat((z-44)/28)
    def b(u,h,w,d):return gauss((a-u)/w)*gauss((y-h)/d)
    # The original cut contains the beginning of the shoulders. Pull
    # these loops into a neck socket that stays inside the coat as he nods.
    collar=sat((-y-89)/46)*sat((69-z)/29)
    collar=collar*collar*(3-2*collar)
    x*=1-.53*collar
    z=mix(z,z*.496+4,collar)
    a=abs(x)
    # Slightly broken bridge, stronger zygomatic arch, fuller lower jaw.
    x*=1-.094*b(51,-76,26,29)+.018*b(40,-94,14,17)
    x+=mask*(.87*b(0,-29,16,24)+.72*b(0,-80,30,19))
    a=abs(x)
    z+=mask*(2.25*b(42,-21,19,16)-2.6*b(45,-51,16,17)+1.9*b(2,-85,21,12)
             -1.5*b(15,-59,21,11)+2.1*b(10,-35,6,4)-2.7*b(8,-39,4,2.2)
             -1.1*b(0,-51,2.1,6)-1.36*b(19,-48,3,8)+3.4*b(24,12,24,8)-1.3*b(5,19,2,8)+1.65*b(37,-14,19,4)-1.65*b(32,-10,17,2.2)-1.6*b(18-0.39*(y+41),-51,2.5,13)+1.7*b(15,-37,5,5))
    # Break up the smooth midface with a shaped alar rim, philtrum,
    # frown furrows, asymmetric brow pads and the nasolabial fold.
    z+=mask*(1.53*b(0,-31,7,11)+2.13*b(12,-36,5.1,3.8)
             -3.42*b(8.8,-38.3,3.36,1.65)-1.44*b(15,-35,1.54,6)
             +.87*b(4.5,-51,2,7)-.71*b(4.5-.21*(y-12),16,1.1,7)
             +1.39*b(27,12+1.08*s,18,4.6)-.91*b(21-.41*(y+54),-53,2.2,9)
             -.91*b(0,-75,17,2.25)+.73*b(14,-85,14,9))
    # Recess the old planar eye cuts. Eyelids meet the curved inset
    # sclera continuously, including when the character is blinking.
    r=(a-31.2)/15
    q=(y-.74*r-.41*s)/6
    socket=exp(-.57*(r*r+q*q))
    z=mix(z,91.86-3.3*r+.64*q,mask*min(1,2.28*socket))
    z+=mask*(.97*b(33,-8,12,3)-1.2*b(11,13,3,7))
    lid=y-.74*r-.41*s
    z+=mask*gauss(r*.98)*(.72*gauss((lid+5)/1.82)-.63*gauss((lid+7.1)/1.1)
        -.85*gauss((lid-6.14+3.1*r*r)/.95)+.53*gauss((lid-8.37+2.77*r*r)/1.71))
    # Upper and lower vermilion, depress the labial commissures.
    seam=y+65+.74*(a/22)**2-.79*gauss((a-5)/4)+.64*s
    z+=mask*((1.42*gauss((seam-2.4)/1.65)+1.91*gauss((seam+2.71)/2.12)
              -1.9*gauss(seam/1.22))*gauss(a/20)-.86*b(24,-65,3,4))
    # Round the silhouette underneath the chin, keeping the crease under
    # the lower lip anchored. Deepen natural shadow underneath the bill.
    y+=mask*gauss(a/29)*sat((-y-79)/29)*3.8
    z-=mask*1.26*b(22,-65.8,2.9,2.25)
    uv=((1024+10*x)/4096,(1170-10*y)/2732)
    # Unwrap back of head into a quiet part of the skin, not across an eye.
    if z<41:uv=(.465-.02*sin(.047*z),.39-.0015*y)
    jaw=sat((3-seam)/6)*mask*gauss((y+79)/42)*gauss(a/52)
    brow=gauss((a-18)/17)*mask*gauss((y-14)/8)
    attrs.append((*uv,jaw,brow))
    v.co=(.001*x,.001*y,.001*z)
geo.update()
uv=geo.uv_layers.active
for loop in geo.loops:
    u,v=attrs[loop.vertex_index][:2]
    uv.data[loop.index].uv=(u,1-v)
obj.shape_key_add(name='Neutral')
jaw=obj.shape_key_add(name='Speaking')
brow=obj.shape_key_add(name='Concern')
geo.calc_loop_triangles()
with (root/'docs/oda.bin').open('wb') as stream:
    stream.write(pack('<II',len(geo.vertices),len(geo.loop_triangles)))
    for i,v in enumerate(geo.vertices):
        u,w,j,b=attrs[i]
        nx,ny,nz=v.normal
        x,y,z=v.co
        # A bit of ambient occlusion near the jaw and under the visor.
        value=.99+.05*nz+.084*ny-.052*nx
        value*=.74+.26*sat((y+.104)/.037)
        value*=1-.41*sat((y-.005)/.038)
        jaw.data[i].co.y-=.010*j
        jaw.data[i].co.z-=.004*j
        brow.data[i].co.y+=.0037*b
        stream.write(pack('<8f',x,y,z,u,w,value,j,b))
    for tri in geo.loop_triangles:stream.write(pack('<3H',*tri.vertices))
print('Sculpt',len(geo.vertices),len(geo.loop_triangles))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'production/02/oda.blend'),compress=True)
