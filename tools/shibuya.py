"""Build three clothed, articulated street characters in Blender.
blender -b --factory-startup --python-exit-code 1 --python tools/shibuya.py
"""
import bpy, json, struct
from math import sin, cos, exp, pi, sqrt
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'production/01'
profiles=json.loads((out/'profiles.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.resolution_x=3840
sc.render.resolution_y=2160
sc.render.resolution_percentage=100
sc.unit_settings.system='METRIC'
def ease(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
def gauss(x,y):
    return exp(-x*x-y*y)
def midpoint(row):
    return ((row[1]+row[2])/2,row[0])
def dense(rows,n):
    for lo,hi in zip(rows, rows[1:]):
        for k in range(n):
            yield [x+(y-x)*k/n for x,y in zip(lo,hi)]
    yield rows[-1]

# Ring cross sections are fitted to the approved first-chapter paintings.
# The back of the garment uses the same fabric, pulled in at the seams.
def part(name, origin, rows, depth, parent, surface='cloth', offset=0):
    face=surface=='face'
    torso=surface=='torso'
    N=56 if face else 32 if torso else 24
    verts=[];uv=[];faces=[];weights=[];light=[]
    for j,row in enumerate(dense(rows,4 if face else 3)):
        y,lo,hi=row[:3]
        radius=(hi-lo)*.5
        for k in range(N):
            a=k*2*pi/N
            side,fw=sin(a),cos(a)
            u=(lo+hi)*.5+side*radius
            x=u-origin[0]
            z=radius*fw*depth+offset
            if len(row)>3:z+=row[3]
            if face:
                # Nose bridge, nostrils, recessed sockets, zygomatic arc,
                # pursed lips, teeth line and sunken temples.
                mid=sum(p[0] for p in d['eyes'])/2
                mouthY=[140,148,136][kind]
                eyeY=origin[1]
                q=(x-mid)
                g=max(0,fw)**2
                nose=gauss(q/9,(y-eyeY-19)/17)
                brow=gauss((abs(q)-20)/17,(y-eyeY+8)/5)
                sockets=gauss((abs(q)-20)/13,(y-eyeY)/8)
                cheek=gauss((abs(q)-32)/12,(y-eyeY-17)/8)
                lips=gauss(q/18,(y-mouthY)/13)
                chin=gauss(q/16,(y-mouthY-17)/9)
                z+=g*(nose*13+brow*5-6*sockets+cheek*6-11*lips+chin*7)
                occlusion=(1-g*(sockets*.31+lips*.33)+g*(.13*cheek+.09*nose))
                # Keep the hair of the second character out of the mandible.
                w=ease((y-mouthY+7)/17)*ease((fw-.16)*2.5)*ease((mouthY+53-y)/26)
                weights.append(w)
            else:
                w=ease((y-184)/49)*ease((544-y)/28) if torso else .7
                fabric=w*(.83*sin(12*a+.056*y)+1.7*cos(.107*y+3*a)+.53*sin(5*a+.164*y))
                x+=side*fabric
                z+=fw*fabric
                if torso:
                    z+=fw*8*gauss((y-240)/81,0)
                    z-=max(fw,0)*8*gauss((y-351)/45,0)
                occlusion=.98+fabric*.038
            verts.append((x*.001,-z*.001,(origin[1]-y)*.001))
            uv.append((u/1536,1-y/1024))
            light.append((.77+.22*fw-.035*side)*occlusion)
            if j:
                i=len(verts)-1;b=j*N+(k+1)%N
                faces.append((i-N,i,b,b-N))
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.update()
    obj=bpy.data.objects.new(name,me)
    sc.collection.objects.link(obj)
    obj.parent=parent
    obj.location=((origin[0]-d['x'])*.001,-.033 if face else 0,(490-origin[1])*.001)
    layer=me.uv_layers.new(name='Shibuya')
    for loop in me.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
    for f in me.polygons:f.use_smooth=True
    if face:
        obj.shape_key_add(name='Quiet')
        key=obj.shape_key_add(name='Bite')
        for i,w in enumerate(weights):
            key.data[i].co.y+=.008*w
            key.data[i].co.z-=.023*w
    me.calc_loop_triangles()
    stream.write(struct.pack('<II',len(verts),len(me.loop_triangles)))
    for i,v in enumerate(me.vertices):
        x,y,z=v.co
        data=[x,z,-y,uv[i][0],1-uv[i][1],light[i]]
        if face:
            delta=key.data[i].co-v.co
            data.extend([delta.z,-delta.y])
        stream.write(struct.pack('<'+'f'*len(data),*data))
    for t in me.loop_triangles:stream.write(struct.pack('<3H',*t.vertices))
    print(name,len(verts),len(me.loop_triangles))

def arm(side,forearm,parent):
    rows=d['arms'][side]
    shoulder,elbow=midpoint(rows[0]),midpoint(rows[3])
    wrist=([[62,464],[579,958],[1071,1473]][kind][side],483 if kind==2 else 501)
    a,b=(elbow,wrist) if forearm else (shoulder,elbow)
    length=b[1]-a[1]
    w=[34,30,31][kind]
    profile=([(-24,.26),(-14,.74),(1,.93),(18,1.01),(.37*length,1.02),(.54*length,.86),
             (.72*length,.72),(.82*length,.78),(.925*length,.74),(length-.5,.69),
             (length+1,.55),(length+7,.52),(length+13,.39),(length+15,.04)]
             if forearm else [(-23,.08),(-13,.66),(1,.93),(19,1.1),(length*.29,1.12),
                            (.52*length,1.04),(.78*length,.93),(length,.99),(length+12,.81),
                            (length+24,.33),(length+25,.03)])
    name='Forearm' if forearm else 'Sleeve'
    n=24
    pts=[];tex=[];faces=[];shades=[]
    for j,(dist,r) in enumerate(dense(profile,2)):
        t=max(0,min(1,dist/length))
        x=(b[0]-a[0])*t
        u=(a[1]-shoulder[1]+dist+25)/(wrist[1]-shoulder[1]+45)
        for k in range(n+1):
            phase=k/n
            angle=2*pi*phase+pi
            weave=sin(5*angle+u*9)+.49*sin(11*angle+u*4)
            wrinkles=sin(56*u+3.2*sin(2*angle+3*u))
            strength=gauss((u-.59)*7,0)
            radius=r*w*(1+(.018 if kind==2 else .037)*weave+.066*strength*wrinkles)
            z=radius*cos(angle)*.95
            pts.append(((x+sin(angle)*radius)*.001,-z*.001,-dist*.001))
            l=.76+.18*cos(angle)+.07*sin(angle)+.06*weave+.15*strength*wrinkles
            if kind==2:
                # Uncovered forearm. Keep the skin inside the neutral area of the atlas.
                tex.append((.09+.41*phase,1-(.39+.34*u)))
            else:
                tex.append((.755+.239*phase,1-(.004+.49*u+.5*kind)))
            shades.append(l)
            if j and k:
                i=len(pts)-1
                faces.append((i-n-2,i-1,i,i-n-1))
    me=bpy.data.meshes.new(name)
    me.from_pydata(pts,[],faces)
    me.update()
    obj=bpy.data.objects.new(name,me)
    sc.collection.objects.link(obj)
    obj.parent=parent
    obj.location=((a[0]-d['x'])*.001,0,(490-a[1])*.001)
    layer=me.uv_layers.new(name='Woven')
    for loop in me.loops:layer.data[loop.index].uv=tex[loop.vertex_index]
    for f in me.polygons:f.use_smooth=True
    me.calc_loop_triangles()
    stream.write(struct.pack('<II',len(pts),len(me.loop_triangles)))
    for i,v in enumerate(me.vertices):
        x,y,z=v.co
        stream.write(struct.pack('<6f',x,z,-y,tex[i][0],1-tex[i][1],shades[i]))
    for t in me.loop_triangles:stream.write(struct.pack('<3H',*t.vertices))
    return wrist

with (root/'docs/shibuya.bin').open('wb') as stream:
    for kind,d in enumerate(profiles):
        rig=bpy.data.objects.new(('Night shift','Commuter','Mechanic')[kind],None)
        sc.collection.objects.link(rig)
        rig.location=((kind-1)*1.35,0,.99)
        rig.scale=(1.76 if kind==1 else 1.91,)*3
        part('Coat',(d['x'],490),d['torso'],.59,rig,'torso')
        part('Head',d['head'],d['face'],.81 if kind==1 else 1.02,rig,'face',12)
        for i,rows in enumerate(d['legs']):
            part('Thigh',midpoint(rows[0]),rows[:3],1.,rig)
            part('Shin',midpoint(rows[2]),[r+[43 if j>=4 else 0] for j,r in enumerate(rows[2:])],.9,rig)
        d['wrists']=[]
        for side in range(2):
            arm(side,False,rig)
            d['wrists'].append(arm(side,True,rig))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'shibuya.blend'),compress=True)
# Runtime hinge positions and arm ring paths, in calibrated atlas coordinates.
bones=[{k:p[k] for k in ('x','head','eyes','arms','wrists')} | {'legs':[r[:3] for r in p['legs']]} for p in profiles]
(root/'docs/street-bones.js').write_text('// Generated by tools/shibuya.py\nexport const defs=[\n  '+',\n  '.join(json.dumps(v,separators=(',',':')) for v in bones)+'\n]\n')
