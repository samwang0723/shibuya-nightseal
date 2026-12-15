"""Run at the project root with the three original Meshy GLBs as arguments.
Use numpy, scipy, Pillow and ImageMagick. Only the game surfaces are published.
"""
import hashlib
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np
from scipy.spatial.transform import Rotation
from meshy import batches, decode

ASSETS = {
    '26aca09cfbe8430ebd8601ff4c85476af7c274bf675755e94e7086164b1d7fa2': 'commuter',
    'b61e004ed29a2f0583294cad01ec9c427b3808a619ae074b562978d8b074a858': 'student',
    'e845b70e411b7ef791b94688874bc00f8c62337162728bd626b1d6b2425fb8a0': 'staff',
}

def neutral(doc, read):
    """Average rotation over one walk cycle for relaxed shoulders, arms and hands.
    Express deltas in the model's bind axes so a live gesture can layer on top.
    Keep feet planted, with no walking translation or hip bob.
    """
    skin = doc['skins'][0]
    ids = skin['joints']
    nodes = [doc['nodes'][i] for i in ids]
    keys = [node['name'].split(':')[-1] for node in nodes]
    parents = np.full(len(ids), -1, dtype='<i4')
    for j,node in enumerate(nodes):
        for child in node.get('children', []):
            if child in ids:
                parents[ids.index(child)] = j
    assert parents[0] == -1 and all(0 <= p < j for j,p in enumerate(parents[1:], 1))
    inv = read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    pivots = np.linalg.inv(inv)[:,:3,3]
    walk = next(a for a in doc['animations'] if a['name']=='Walking')
    samples = {ch['target']['node']:read(walk['samplers'][ch['sampler']]['output'])
               for ch in walk['channels'] if ch['target']['path']=='rotation'}
    frames = len(next(iter(samples.values())))
    world,rest = [],[]
    for j,key in enumerate(keys):
        q = samples.get(ids[j], np.tile(nodes[j].get('rotation',[0,0,0,1]), (frames,1)))
        rot = Rotation.from_quat(q).as_matrix()
        world.append(world[parents[j]] @ rot if j else rot)
        if key.startswith(('LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand')):
            # The duplicate endpoint of a loop should not bias the wrist angle.
            pose = Rotation.from_matrix(world[j][:-1] @ inv[j,:3,:3]).mean().as_matrix()
        else:
            pose = rest[parents[j]] if j else np.eye(3)
        rest.append(pose)
    local = [rest[p].T @ rest[j] if j else rest[0] for j,p in enumerate(parents)]
    bind = np.c_[pivots, Rotation.from_matrix(np.array(local)).as_quat()]
    drivers = [keys.index(key) for key in ['Spine','Spine1','Spine2','Neck','Head',
                 'LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand']]
    return parents, np.asarray(drivers,'<u4'), bind.astype('<f4')

def bake(path):
    name = ASSETS[hashlib.sha256(path.read_bytes()).hexdigest()]
    doc,read,attr,tri,color = decode(path)
    assert color.size == (4096,4096) and color.mode == 'RGB'
    v,keep,remap = np.unique(attr['POSITION'],axis=0,return_index=True,return_inverse=True)
    remap=remap.ravel()
    parents,drivers,bind=neutral(doc,read)
    assert np.isfinite(bind).all() and len(v) < 65536 and abs(v).max()*16000 < 32767
    # Store a single deformed vertex at UV seams without losing any skin weights.
    weights = attr['WEIGHTS_0']
    ids = attr['JOINTS_0']
    assert ids.max() < len(parents) and len(parents)<256 and np.allclose(weights.sum(axis=1),1,atol=.001)
    influences = np.zeros((len(weights),len(parents)))
    np.add.at(influences, (np.arange(len(weights))[:,None],ids),weights)
    assert np.allclose(influences,influences[keep][remap],atol=.001)
    order = np.argsort(-weights[keep],axis=1)
    joints = np.take_along_axis(ids[keep],order,axis=1)
    w = np.rint(np.take_along_axis(weights[keep],order,axis=1)*255)
    w[:,0]+=255-w.sum(axis=1)
    assert np.all((0<=w)&(w<=255))
    with Path('docs/hospital',name+'.bin').open('wb') as out:
        out.write(struct.pack('<III',len(v),1,len(parents)))
        for array in (drivers,parents,bind):
            out.write(array.tobytes())
        out.write(np.rint(np.c_[v,np.zeros(len(v))]*16000).astype('<i2').tobytes())
        out.write(np.c_[joints,w].astype('u1').tobytes())
        batches(out,remap[tri],attr['TEXCOORD_0'][tri],np.zeros(len(tri),int))
    print(name,len(tri),'triangles',len(v),'welded',len(parents),'joints',flush=True)
    for folder,size,quality in [('chapter06',4096,94),('mobile',2048,92),('',1024,90)]:
        output = Path('docs/art',folder,name+'.webp')
        command = ['magick','-size','4096x4096','-depth','8','rgb:-']
        if size<4096:
            command += ['-filter','Lanczos','-resize',f'{size}x{size}']
        subprocess.run(command+['-strip','-quality',str(quality),str(output)],input=color.tobytes(),check=True)

if __name__ == '__main__':
    for arg in sys.argv[1:]:
        bake(Path(arg))
