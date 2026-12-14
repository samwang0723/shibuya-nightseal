"""blender -b -t 5 --python-exit-code 1 -P tools/rescue.py"""
import bpy as B, sys, os, math
from math import sin,cos,pi
from mathutils import Vector
B.ops.wm.read_factory_settings(use_empty=True)
sc=B.context.scene
palette=[0xe6e5df,0x192947,0xeb431c,0xd6ae63,0x152839,0x191d26,0x777d84,0xeeaf22,0xff3326]
materials=[]
for i,c in enumerate(palette):
    m=B.data.materials.new(str(i));m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=[(((c>>k)&255)/255)**2.2 for k in [16,8,0]]+[1]
    b.inputs['Roughness'].default_value=.105 if i==4 else .29
    b.inputs['Metallic'].default_value=.74 if i in [4,6] else .23
    materials.append(m)
def tag(obj,color,g=0):
    obj.data.materials.append(materials[color]);obj['part']=g
    return obj
def make(v,f,col,g=0):
    me=B.data.meshes.new('hull');me.from_pydata(v,[],f);me.update()
    ob=B.data.objects.new('Rescue',me);sc.collection.objects.link(ob)
    for p in me.polygons:p.use_smooth=True
    return tag(ob,col,g)
def box(p,d,col,g=0,rad=.013):
    B.ops.mesh.primitive_cube_add(size=1,location=p)
    o=tag(B.context.object,col,g)
    for v in o.data.vertices:v.co=Vector([a*b for a,b in zip(v.co,d)])
    m=o.modifiers.new('soft','BEVEL');m.width=rad;m.segments=3
    return o
def rod(p,q,r,col,g=0,r2=None):
    a=Vector(p);b=Vector(q)
    B.ops.mesh.primitive_cone_add(vertices=16,radius1=r,radius2=r if r2==None else r2,depth=(a-b).length,location=(a+b)*.5)
    o=tag(B.context.object,col,g)
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return o
def ball(p,d,col):
    B.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=14,location=p)
    o=tag(B.context.object,col);o.scale=d
    for poly in o.data.polygons:poly.use_smooth=True
# Fuselage stations. A rounded rectangular cabin transitions into the boom.
stations=[(-3.35,.03,1.21,.06),(-3.27,.47,1.22,.35),(-3.04,.78,1.32,.61),(-2.68,.98,1.44,.83),(-2.16,1.09,1.57,1.04),(-1.63,1.14,1.62,1.15),(-1.23,1.17,1.62,1.18),(-.68,1.18,1.62,1.18),(-.57,1.18,1.62,1.18),(.16,1.18,1.62,1.18),(.27,1.18,1.62,1.18),(.97,1.18,1.62,1.18),(1.11,1.17,1.62,1.18),(1.42,1.14,1.64,1.15),(1.88,1.02,1.68,1.02),(2.44,.82,1.8,.79),(2.99,.59,1.9,.56),(3.57,.35,1.98,.36),(6.98,.15,2.12,.18)]
def power(x):return math.copysign(abs(x)**.73,x)
def pt(i,k,side):
    x,w,z,h=stations[i]
    ang=pi*(k/40-.5)
    return (x,side*w*power(cos(ang)),z+h*power(sin(ang)))
for side in [-1,1]:
    parts={}
    for i in range(len(stations)-1):
        for k in range(40):
            low=[4,6,8,9,10,10,10,10,10,10,10,10,10,11,12,15,18,38][i]
            color=1 if k<low else 3 if k==low else 2 if k<=low+2 else 0
            if i==17:color=1
            if 1<=i<=4 and 14<=k<35:color=4
            if i in (5,6,8,10) and 19<=k<30:color=4
            if i==0:color=0
            door=side==-1 and 7<=i<=11 and 8<=k<32
            vv,ff=parts.setdefault((color,3 if door else 0),([],[]))
            n=len(vv);vv.extend([pt(i,k,side),pt(i,k+1,side),pt(i+1,k+1,side),pt(i+1,k,side)])
            ff.append(list(range(n,n+4))[::side])
    for (color,part),(v,f) in parts.items():make(v,f,color,part)
    for i in [2,5,7,8,9,10,11,12]:
        for k in range(14 if i<=5 else 18,35 if i<=5 else 30):
            rod(pt(i,k,side),pt(i,k+1,side),.019 if i<=5 else .011,5,3 if side==-1 and 7<=i<=12 else 0)
    for i in [6,10]:
        box((stations[i][0],1.18*side,1.31),(.19,.052,.045),6,3 if i==10 and side==-1 else 0)
    ball((.49,.42*side,2.78),(1.63,.43,.43),0)
    rod((1.72,.44*side,2.75),(2.43,.46*side,2.77),.28,6,0,.21)
    rod((2.438,.46*side,2.77),(2.45,.46*side,2.77),.189,5)
    for i in range(8):box((.62+.068*i,.837*side,2.839),(.037,.043,.181),5)
    for x in [-1.49,1.12]:rod((x,side*.64,.73),(x+.32,side*1.22,.12),.056,5)
    rod((-2.21,1.22*side,.1),(2,1.22*side,.1),.073,5)
    rod((-2.21,1.22*side,.1),(-2.54,1.22*side,.27),.073,5)
    box((4.93,side*.81,2.08),(.63,1.47,.078),1)
    box((4.93,side*1.52,2.17),(.58,.041,.28),2)
    for i,segments in enumerate(['abcdef','abc']):
        x=3.84+.37*i
        for k,(a,b,c,d) in zip('abcdef',[(0,1,1,1),(1,1,1,.5),(1,.5,1,0),(1,0,0,0),(0,0,0,.5),(0,.5,0,1)]):
            if k in segments:rod((x+.19*a,.36*side,1.83+.33*b),(x+.19*c,.36*side,1.83+.33*d),.026,0)
B.ops.mesh.primitive_torus_add(major_radius=.72,minor_radius=.117,major_segments=48,minor_segments=10,location=(7.35,0,2.14),rotation=(pi/2,0,0))
tag(B.context.object,1)
for k in range(10):
    a=k*pi/5;rod((7.35,0,2.14),(7.35+.64*cos(a),0,2.14+.64*sin(a)),.054,5,2,.032)
rod((7.35,-.15,2.14),(7.35,.15,2.14),.177,6)
for i,(z,h,col) in enumerate([(3.32,1.13,1),(3.99,.21,2),(4.21,.22,0),(1.14,.48,1)]):
    box((7.4+(z-2.8)*.31,0,z),(.87 if i==0 else .74,.19,h),col).rotation_euler.y=.3
ball((7.81,0,4.34),(.062,.062,.077),8)
rod((0,0,2.93),(0,0,3.64),.118,6)
ball((0,0,3.64),(.42,.42,.129),0)
for i in range(4):
    a=i*pi/2+.51
    for length,width,col in [(2.98,5.77,5),(5.98,.23,7)]:
        box((length*cos(a),length*sin(a),3.59),(width,.235,.048),col,1).rotation_euler.z=a
    rod((0,0,3.59),(.66*cos(a),.66*sin(a),3.59),.066,6,1)
# Clear opening, seat pans, folding step, headrests and sliding rail.
for x in [-.24,.62]:
    box((x,.54,.836),(.71,.63,.39),5)
    box((x,.42,1.055),(.68,.59,.127),1,0,.056)
    box((x,.74,1.48),(.661,.124,.88),1,0,.054)
    box((x,.74,2.05),(.403,.18,.31),5,0,.060)
    for d in [-1,1]:
        rod((x+d*.21,.62,1.85),(x+d*.17,.61,1.14),.03,6)
        box((x+d*.34,.44,1.27),(.057,.48,.065),5)
box((.21,.02,.69),(1.945,1.95,.066),5)
box((.216,-1.304,.37),(1.88,.476,.079),6)
for i in range(22):box((-.645+.081*i,-1.3,.414),(.025,.42,.019),5)
for x in [-.68,1.11]:
    box((x,-.965,1.63),(.063,.074,1.75),5)
    rod((x,-1.07,.715),(x,-1.07,2.44),.029,7)
for h in [.702,2.532]:
    box((1.04,-1.013,h),(3.59,.092,.078),6)
box((.19,-.136,2.526),(1.864,.21,.045),0)
def aim(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
B.ops.object.camera_add(location=(-10,-21,7.1))
cam=B.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=15.1;aim(cam,(1.15,0,2.23))
B.ops.mesh.primitive_plane_add(size=600,location=(0,0,0));tag(B.context.object,0)
for pos,size,energy in [((-4,-6,11),7,1450),((4,6,9),6,1650),((2,-8,3),6,550)]:
    B.ops.object.light_add(type='AREA',location=pos)
    o=B.context.object;aim(o,(0,0,1));o.data.energy=energy;o.data.shape='DISK';o.data.size=size
sc.world=B.data.worlds.new('Stage');sc.world.color=(.45,.5,.61)
sc.render.engine='CYCLES';sc.cycles.samples=9;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.render.resolution_x=3840;sc.render.resolution_y=2160;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=97
for i,label in [(1,'Main rotor'),(2,'Tail fan'),(3,'Cabin door')]:
    hub=B.data.objects.new(label,None);sc.collection.objects.link(hub)
    hub.location=[(0,0,3.59),(7.35,0,2.14),(0,0,0)][i-1]
    B.context.view_layer.update()
    for ob in list(sc.objects):
        if ob.get('part')==i:
            ob.parent=hub;ob.matrix_parent_inverse=hub.matrix_world.inverted()
door=hub
for frame,x,y in [(1,0,0),(6,0,-.18),(31,1.88,-.18)]:
    door.location=(x,y,0);door.keyframe_insert(data_path='location',frame=frame)
sc.frame_end=31;sc.frame_set(31)
B.ops.object.light_add(type='POINT',location=(.2,-.29,2.41));B.context.object.data.energy=24
sc.render.filepath=os.path.abspath('production/proof/rescue-open4k.jpg')
sc.render.use_file_extension=True;B.context.preferences.filepaths.save_version=0
B.ops.wm.save_as_mainfile(filepath=os.path.abspath('production/proof/Rescue07.blend'),compress=True)
B.ops.render.render(write_still=True)

sc.frame_set(1)
sc.render.filepath=os.path.abspath('production/proof/rescue4k.jpg')
B.ops.render.render(write_still=True)
