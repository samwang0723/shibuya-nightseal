"""blender -b --disable-autoexec -t 3 --python-exit-code 1 -P tools/infected-actions.py -- /path/to/uploads
Evaluate the original armatures, undo Blender's bone roll and return local
tracks in the same order and axes as tools/infected.py. No mesh/material edits.
"""
import bpy, json, math, struct, sys
from pathlib import Path
from mathutils import Matrix, Euler, Quaternion
import numpy as np

folder=Path(sys.argv[sys.argv.index('--')+1]).resolve()
docs=Path(__file__).resolve().parents[1]/'docs'
convert=Matrix.Rotation(-math.pi/2,4,'X')
back=convert.inverted()

def collapse(tag, names, base):
    # Add a short stagger, alternating knee bend and shoulder roll to a planted
    # pose. The runtime settles the lowest skinned vertex against the pavement.
    side={'suited':1,'female':-1,'overalls':.65}[tag]
    act=bpy.data.actions.new(tag+'-collapse')
    out=np.repeat(base[None],25,axis=0)
    for name,keys in {
        'Hips':[(0,0,0),(-.09,.04,.06),(-.31,.10,.23),(-.88,.24,.39),(-1.48,.25,.23),(-1.53,.26,.21)],
        'Spine':[(0,0,0),(-.27,.1,.16),(-.34,.22,.20),(-.19,.27,.16),(.12,.18,.05),(.03,.17,.04)],
        'Head':[(0,0,0),(-.16,0,.05),(.08,.16,.04),(.23,.24,.12),(.34,.25,.09),(.20,.36,.07)],
        'LeftUpLeg':[(0,0,0),(-.05,0,0),(-.63,.1,-.12),(-.72,.1,-.08),(-.34,0,-.07),(-.26,0,-.07)],
        'RightUpLeg':[(0,0,0),(-.08,0,0),(-.34,-.1,.07),(-.55,-.1,.13),(-.23,0,.11),(-.15,0,.11)],
        'LeftLeg':[(0,0,0),(.08,0,0),(.89,0,0),(1.03,0,0),(.68,0,0),(.46,0,0)],
        'RightLeg':[(0,0,0),(.09,0,0),(.69,0,0),(.75,0,0),(.34,0,0),(.24,0,0)],
        'LeftArm':[(0,0,0),(-.4,0,.14),(-.43,0,.49),(-.16,0,.63),(-.1,0,.48),(-.05,0,.43)],
        'RightArm':[(0,0,0),(-.26,0,-.1),(-.55,0,-.29),(-.21,0,-.55),(-.1,0,-.46),(-.07,0,-.34)]}.items():
        i=names.index('mixamorig:'+name)
        curves=[]
        for d in range(3):
            c=act.fcurves.new('pose.bones["'+names[i]+'"].rotation_euler',index=d)
            for frame,v in zip([0,4,10,15,21,24],keys):
                key=c.keyframe_points.insert(frame,v[d]*(side if d and name in ('Hips','Spine','Head') else 1))
                key.handle_left_type=key.handle_right_type='AUTO_CLAMPED'
            c.update()
            curves.append(c)
        q=Quaternion(tuple(base[i,[6,3,4,5]]))
        for k in range(len(out)):
            delta=Euler([c.evaluate(k) for c in curves],'YXZ').to_quaternion()
            r=delta@q
            out[k,i,3:]=[r.x,r.y,r.z,r.w]
    return out

def bake(tag):
    path=next(folder.glob('Meshy_AI_zombie_'+tag+'*animate.glb'))
    with path.open('rb') as f:
        size=struct.unpack('<5I',f.read(20))[3]
        data=json.loads(f.read(size))
    names=[data['nodes'][i]['name'] for i in data['skins'][0]['joints']]
    raw=(docs/('infected-'+tag+'.bin')).read_bytes()
    _,_,n,count=struct.unpack_from('<4I',raw)
    assert n==len(names)
    parents=np.frombuffer(raw,'<i4',n,44)
    bind=[Matrix(m.T.tolist()).inverted() for m in np.frombuffer(raw,'<f4',16*n,80+4*n).reshape(n,4,4)]
    original=np.frombuffer(raw,'<f4',7*n*(count+1),80+68*n).reshape(count+1,n,7)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=30
    bpy.ops.import_scene.gltf(filepath=str(path),import_pack_images=False)
    obj=next(o for o in scene.objects if o.type=='ARMATURE')
    bones=[obj.pose.bones[name] for name in names]
    fix=[b.bone.matrix_local.inverted()@back@bind[i] for i,b in enumerate(bones)]
    actions={}
    for tr in obj.animation_data.nla_tracks:
        tr.mute=True
        actions[tr.name]=tr.strips[0].action
    def sample(key):
        action=actions[key]
        obj.animation_data.action=action
        frames=round(action.frame_range.y)+1
        track=np.empty((frames,n,7),'<f4')
        for t in range(frames):
            scene.frame_set(t)
            glob=[convert@b.matrix@fix[i] for i,b in enumerate(bones)]
            for i,m in enumerate(glob):
                if i:m=glob[parents[i]].inverted()@m
                p,q,scale=m.decompose()
                assert max(abs(v-1) for v in scale)<.001
                track[t,i]=[*p,q.x,q.y,q.z,q.w]
        return track
    walk=sample('Walking')
    assert walk.shape==original[1:].shape
    assert np.max(abs(walk[:,:,:3]-original[1:,:,:3]))<.001
    assert np.min(abs((walk[:,:,3:]*original[1:,:,3:]).sum(2)))>.999
    accent=sample('Walking_Scan_with_Sudden_Look_Back' if tag=='overalls' else 'Zombie_Scream')
    if tag=='overalls':
        # Keep turning and glances but let the lane controller own travel.
        accent[:,0,[0,2]]=np.mean(walk[:,0,[0,2]],axis=0)
    # Never inherit a lifted toe from the running or walking cycle.
    stance=walk[4].copy()
    for i,name in enumerate(names):
        if not i or any(part in name for part in ('Leg','Foot','Toe')):
            stance[i]=original[0,i]
    clips=[sample('Running'),accent,sample('Attack') if tag=='female' else [],collapse(tag,names,stance)]
    print(tag,n,[len(c) for c in clips],flush=True)
    return struct.pack('<5I',n,*map(len,clips))+b''.join(c.tobytes() for c in clips if len(c))

payload=b''.join(bake(tag) for tag in ('suited','female','overalls'))
(docs/'infected-motion.bin').write_bytes(payload)
