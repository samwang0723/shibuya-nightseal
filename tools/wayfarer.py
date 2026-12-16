"""Bind the Shadow Wayfarer A pose to Nightseal's 24-joint performance.

At repository root:
blender -b --factory-startup -Y SOURCE.blend --python-exit-code 1 --python tools/wayfarer_extract.py -- CACHE
python3 tools/wayfarer.py CACHE

The input hero.bin supplies only the existing animation and bind matrices.
Works against both the previous skeleton and the current release.
"""
from pathlib import Path
from subprocess import run
import struct
import sys

import numpy as np
from cast import diffuse,fit,smooth
from wayfarer_digits import hands, _FRAME, _WRIST


def ease(a,b,x):
    return smooth((x-a)/(b-a))


def mix(a,b,k):
    return a+(b-a)*k[:,None]


def skeleton(path):
    with path.open('rb') as f:
        size,parts,bones,frames = struct.unpack('<4I',f.read(16))
        assert (bones,frames)==(24,32)
        f.seek(8)
        body = f.read((2+7+bones+9+16*bones+7*bones*(frames+1))*4)
    inv = np.frombuffer(body,'<f',16*bones,(2+7+bones+9)*4).reshape(-1,4,4)
    return body,np.linalg.inv(inv.transpose(0,2,1))[:,:3,3]


def bind(v,q,joints):
    # Unroll each sleeve separately. Keep the wrist / hand frame rigid so
    # the finger poses undergo exactly the same change of basis as the palm.
    x,depth,z = v.T
    s = np.where(x>0,1,-1)
    a = abs(x)
    along = (a-z)/np.sqrt(2.)
    across = (a+z)/np.sqrt(2.)
    arm = ease(.133,.274,a)*ease(.34,.432,across)*ease(.69,.56,z)
    # Disambiguate the upper sleeves from the adjacent fabric at the armpit.
    arm = np.maximum(arm,ease(.183,.248,a)*ease(.36,.423,across)*ease(.48,.36,z))
    arm = np.maximum(arm,ease(.285,.365,a)*ease(-.08,.0,z))
    hand = np.where(s>0,11,15)
    wrist = joints[hand]
    elbow = joints[hand-1]
    shoulder = joints[hand-2]
    # Separate the soles from each other before aligning to the foot pivots.
    h = (z+.951307)*.913
    base = np.c_[.91*x-.005,h,-.91*depth-.01]
    leg = ease(.91,.45,h)
    base[:,0] -= leg*(.021*s-.005)
    base[:,2] -= .052*ease(.53,.18,h)
    base[:,1] += .002*ease(.18,.06,h)
    # The new boots have a flatter heel and a higher rounded toe.
    boot = ease(.29,.145,h)
    base[:,2] += boot*(.005+.004*s)
    # Rotate the A-pose into the motion clip's T-pose in each limb's
    # oblique cross section, keeping the original volume of the folded cuff.
    line = np.interp(along,[-.4,-.234,.03,.228],[.51,.51,.48,.452])
    zline = np.interp(along,[-.4,-.234,.03,.228],[-.025,-.024,-.016,.055])
    sy,sz = across-line,-depth-zline
    roll = .12+1.00*ease(-.21,.24,along)
    local = np.c_[s*0,sy*np.cos(roll)+sz*np.sin(roll),-sy*np.sin(roll)+sz*np.cos(roll)]
    fore = ease(-.045,.12,along)
    armpos = mix(shoulder+(elbow-shoulder)*((along+.226)/.261)[:,None],
                 elbow+(wrist-elbow)*((along-.035)/.19)[:,None],fore)+local*.91
    def to_hand(src):
        basis = (src*np.c_[s,np.ones((len(v),2))]-_WRIST)@_FRAME
        u,d,p = basis.T
        return wrist + .905*np.c_[s*d,-p,-u]
    armpos = mix(armpos,to_hand(v),ease(.09,.204,along))
    rest = mix(base,armpos,arm)
    # Fade on connected vertices, not the distance to the other leg or bag.
    w = np.zeros((len(v),24))
    def band(lo,hi):
        return ease(lo,hi,h)
    spine = band(1.024,1.16)
    chest = band(1.169,1.275)
    ribs = band(1.28,1.416)
    neck = band(1.427,1.484)
    head = band(1.45,1.513)
    hip = band(.756,.963)
    w[:,0] = hip-spine
    w[:,1] = spine-chest
    w[:,2] = chest-ribs
    w[:,3] = ribs*(1-neck)
    w[:,4] = neck*(1-head)
    w[:,5] = head
    knee = band(.382,.608)
    shin = band(.192,.282)
    for side,i in [(1,16),(-1,20)]:
        inside = ease(-.063,.063,side*x)
        weight = mix((x*side>0)[:,None].astype(float),inside[:,None],band(.698,.826))[:,0]
        w[:,i] = weight*(knee-hip)
        w[:,i+1] = weight*(shin-knee)
        w[:,i+2] = weight*(1-shin)
    # Clavicle, shoulder, elbow and wrist each have their own blend band.
    w *= (1-arm)[:,None]
    upper = ease(.162,.252,a)
    lower = ease(-.055,.109,along)
    palm = ease(.18,.248,along)
    for side,i in [(1,8),(-1,12)]:
        weight = arm*(s==side)
        w[:,i] = weight*(1-upper)
        w[:,i+1] = weight*upper*(1-lower)
        w[:,i+2] = weight*upper*lower*(1-palm)
        w[:,i+3] = weight*upper*lower*palm
    graph = diffuse(q,len(v))
    # Regularize shoulder transitions and skin weights without relaxing the face.
    shoulder_band = ease(.125,.215,a)*ease(.37,.44,z)*ease(.67,.56,z)
    for _ in range(4):
        w = graph@w
        rest = mix(rest,graph@rest,shoulder_band*.66)
    ids = np.argsort(-w,axis=1)[:,:4]
    blend = np.take_along_axis(w,ids,axis=1)
    blend /= blend.sum(1)[:,None]
    skin = np.c_[ids,np.rint(255*blend)].astype('u1')
    # Only store the small set of affected vertices. Every UV split, even
    # at the fingertip, is driven by the same welded vertex in all poses.
    poses = [to_hand(key)-to_hand(v) for key in hands(v,q)]
    delta = np.rint(np.hstack(poses)*32000)
    moving = np.flatnonzero(abs(delta).max(1)>0)
    assert (a[moving]>.39).all() and (arm[moving]>.99).all()
    morph = np.c_[moving,delta[moving]].astype('<i2')
    return rest,skin,morph


def bake(folder):
    path = Path('docs/hero.bin')
    header,joints = skeleton(path)
    g = np.load(folder/'rig.npz')
    v,q,uv = g['v'].astype(float),g['q'],g['uv']
    uv[:,:,1] = 1-uv[:,:,1]
    rest,skin,morph = bind(v,q,joints)
    assert len(v)<65536 and np.isfinite(rest).all()
    a,b,c = v[q].mean(1).T
    flags = ((c>.666)|((abs(a)>.387)&(c<.244))).astype(int)
    # A new eye line, measured on the scan at the pupils.
    eyes = np.array([-.037,1.594,.081,.027,1.594,.081,-.005,1.567,.102],'<f')
    header = header[:132]+eyes.tobytes()+header[168:]
    with path.with_suffix('.tmp').open('wb') as f:
        f.write(struct.pack('<2I',len(v),2))
        f.write(header)
        f.write(struct.pack('<I',len(morph)))
        f.write(morph.tobytes())
        if len(morph)%2:f.write(bytes(2))
        f.write(np.rint(np.c_[rest,np.zeros(len(v))]*16000).astype('<i2').tobytes())
        f.write(skin.tobytes())
        fit['batches'](f,q,uv,flags)
    path.with_suffix('.tmp').replace(path)
    print(len(v),'points,',len(morph),'articulated hand points')
    if '--mesh-only' not in sys.argv:
        for size,quality,dest in [(4096,94,'chapter01'),(2048,92,'mobile'),(960,90,'')]:
            run(['magick',folder/'albedo.jpg','-resize',f'{size}x{size}>','-strip',
                '-define','webp:method=6','-quality',str(quality),Path('docs/art')/dest/'hero.webp'],check=True)


if __name__ == '__main__':
    bake(Path(sys.argv[1]))
