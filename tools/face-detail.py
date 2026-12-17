"""Offline portrait mesh bake. Pass the docs/ folder from v53, write to docs/.
The armatures, animation records, vertex displacements and costume UVs are
preserved. All modelling coordinates below are in millimetres.
"""
import hashlib
import io
import runpy
import struct
import sys
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix

# source digest, mouth height, eye height and spacing, near plane, point budget
roles = {
    'satsuki':   ('d3ebb43833055a', 579, 640, 29, 58, 64600),
    'passenger': ('617ff844ed08e8', 559, 626, 33, 55, 58552),
    'abbot':     ('ae6c65a47ecc02', 1709, 1786, 36, 46, 58551),
    'rainbound': ('350d1cc49d0eca', 665, 745, 32, 92, 45900),
    'hospital/commuter': ('1f538e9c270fa9', 1588, 1659, 31, 34, 19300),
    'hospital/student':  ('66ac224ce35cf9', 1407, 1473, 30, 34, 19300),
    'hospital/staff':    ('e574ab1c424910', 1458, 1525, 30, 48, 19300),
}


def smooth(x):
    x = np.clip(x, 0, 1)
    return x*x*(3-2*x)


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9)


def read_mesh(name, src):
    assert hashlib.sha256(src).hexdigest().startswith(roles[name][0]), name
    f = io.BytesIO(src)

    def take(n, dtype='<u4'):
        return np.frombuffer(f.read(n*np.dtype(dtype).itemsize), dtype)

    count, batches = map(int, take(2))
    if name == 'abbot':
        bones, *frames = map(int, take(5))
        f.seek(48*bones*sum(frames), 1)
        stride, scale = 4, 16
    elif name.startswith('hospital/'):
        bones = int(take(1)[0])
        f.seek(44+32*bones, 1)
        stride, scale = 4, 16
    elif name == 'rainbound':
        stride, scale, bones = 3, .001, 0
    else:
        f.seek(960, 1)
        stride, scale, bones = 7, 30, 15
    prefix = src[8:f.tell()]
    points = take(count*stride, '<f4' if stride == 3 else '<i2').reshape(-1, stride).astype(float)
    points[:, :3] /= scale
    if bones:
        skin = take(count*8, 'u1').reshape(-1, 8)
        weights = np.zeros((count, bones))
        np.add.at(weights, (np.arange(count)[:, None], skin[:, :4]), skin[:, 4:])
        weights /= weights.sum(1, keepdims=True)
        points = np.column_stack((points, weights))
    faces, mats, charts = [], [], []
    for batch in range(batches):
        kind, n, k = map(int, take(3))
        chart = take(n*3, '<u2').reshape(-1, 3)
        tri = take(k, '<u2').reshape(-1, 3)
        faces.append(chart[tri, 0].astype(int))
        charts.append(chart[tri, 1:].astype(float)/65535)
        mats.append(np.full(len(tri), batch if name == 'rainbound' else kind))
        f.seek(-f.tell() % 4, 1)
    assert f.tell() == len(src)
    return (points, np.vstack(faces), np.vstack(charts), np.concatenate(mats)), (prefix, stride, scale)


def normals(p, faces):
    a, b, c = p[faces, :3].transpose(1, 0, 2)
    n = np.cross(b-a, c-a)
    out = np.zeros_like(p[:, :3])
    for j in range(3):
        np.add.at(out, faces[:, j], n)
    return unit(out)


def relax(p, f, strength, steps):
    a, b = f.ravel(), np.roll(f, -1, 1).ravel()
    g = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(p),)*2).tocsr()
    g += g.T
    degree = np.maximum(1, g.sum(axis=1).A)
    xyz = p[:, :3]
    for _ in range(steps):
        xyz += (g@xyz/degree-xyz)*strength[:, None]


def split(mesh, chosen, edges, reverse, curve):
    p, f, uv, mat = mesh
    a, b = edges[chosen].T
    mid = (p[a]+p[b])*.5
    if curve:
        n = normals(p, f)
        bend = np.sum((p[b,:3]-p[a,:3])*(n[b]-n[a]), axis=1)
        mid[:, :3] += unit(n[a]+n[b])*np.clip(.085*bend,-1.6,1.6)[:,None]
    ids = np.full(len(edges), -1)
    ids[chosen] = np.arange(len(p), len(p)+len(chosen))
    ix = ids[reverse].reshape(-1,3)
    mask = (ix >= 0)@[1,2,4]
    base = np.column_stack([f,ix])
    tc = np.concatenate([uv,(uv+np.roll(uv,-1,axis=1))*.5],axis=1)
    fs, maps, mats = [], [], []
    # One physical midpoint per welded edge, one UV midpoint per chart.
    for bits in range(8):
        take = mask == bits
        if not take.any():
            continue
        if bits == 0:
            patch = [[0,1,2]]
        elif bits == 7:
            patch = [[0,3,5],[3,1,4],[5,4,2],[3,4,5]]
        else:
            a = {1:0,2:1,4:2,3:0,6:1,5:2}[bits]
            b,c = (a+1)%3, (a+2)%3
            patch = [[a,a+3,c]]
            patch += [[a+3,b,b+3],[a+3,b+3,c]] if bits in (3,5,6) else [[a+3,b,c]]
        fs.append(base[take][:,patch].reshape(-1,3))
        maps.append(tc[take][:,patch].reshape(-1,3,2))
        mats.append(np.repeat(mat[take], len(patch)))
    return np.vstack([p,mid]), np.vstack(fs), np.vstack(maps), np.concatenate(mats)


def subdivide(name, mesh):
    _, mouth, eyes, span, front, budget = roles[name]
    p, f, uv, mat = mesh
    for level in range(12):
        if len(p) >= budget:
            break
        pair = np.sort(np.stack([f,np.roll(f,-1,1)],2),2)
        edges, reverse = np.unique(pair.reshape(-1,2),axis=0,return_inverse=True)
        a, b = edges.T
        x,y,z = (.5*(p[a,:3]+p[b,:3])).T
        x = np.abs(x)
        lip = (x < 28) & (abs(y-mouth)<12)
        lid = (abs(x-span)<19) & (abs(y-eyes)<12)
        core = (x<58)&(y>mouth-32)&(y<eyes+26)&(z>front-1)
        near = (x<76)&(y>mouth-49)&(y<eyes+48)&(z>front-12)
        target = np.select([core&(lip|lid), core, near], [.76,1.68,3.3], default=np.inf)
        if name == 'passenger':
            target = np.minimum(target, np.where(y>507,5.2,np.inf))
        priority = np.linalg.norm(p[a,:3]-p[b,:3],axis=1)/target
        # Do not spend the complete budget on one pass over long edges.
        threshold = 6 if name == "passenger" else 1
        chosen = np.flatnonzero(priority > max(1., threshold/2**level))
        if not len(chosen) and threshold > 2**level:
            continue
        if not len(chosen):
            break
        room = budget-len(p)
        if len(chosen)>room:
            chosen = chosen[np.argsort(-priority[chosen],kind='stable')[:room]]
        p,f,uv,mat = split((p,f,uv,mat),chosen,edges,reverse,True)
        x,y,z = p[:,:3].T
        if level < 3 and name != 'passenger':
            region = (y>mouth-39)&(y<eyes+36)&(z>front-6)&(abs(x)<70)
            relax(p,f,.29*region,2)
    return p, f, uv, mat


def bell(t):
    return np.exp(-t*t)


def model(name, mesh):
    p, f, uv, mat = mesh
    _, mouth, eyes, span, front, _ = roles[name]
    boy = name=='passenger'
    x,y,z = p[:,:3].T
    focus = smooth((z-front+10)/22)*smooth((y-mouth+45)/17)*smooth((eyes+43-y)/16)*smooth((70-abs(x))/17)
    if boy:
        relax(p, f, .39*focus, 3)
    else:
        relax(p, f, .43*focus, 6)
    x = abs(x+(1 if name.startswith('hospital/') else 0))
    y = y-mouth
    eye = eyes-mouth
    dx = x-span
    line = eye+.045*dx
    def mound(cx, cy, width, height):
        return bell((x-cx)/width)*bell((y-cy)/height)

    if boy:
        centre, tip = 91, 32
        base = (centre-.0052*x*x
                +6*mound(0,eye+26,50,19)-4*mound(span,eye,19,10)
                +2.2*mound(span,eye-19,17,14)+9*mound(0,eye-7,9,24)
                +16*mound(0,tip+5,11,17)+5*mound(0,tip,10,7)
                +7*mound(13,tip-3,6,5)+6*mound(0,5,22,13)
                -5*mound(0,-19,30,14))
        z += (base-z)*focus*.55

    # Preserve the closed lids in the passenger scan.
    lid = line + 5.1 - .016*dx**2
    lip = (x/24)**2 if boy else 0
    nose = 32 if boy else 26
    detail = (1.7*mound(span, eye+16+.1*dx, 24, 6)
              -1.5*mound(span, line, 22, 11)
              +2.45*mound(span, line, 13, 6.4)
              +1.18*mound(span, lid, 14, 2.2)
              -.64*mound(span, lid+3.1, 15, 1.5)
              +1.05*mound(span, line-4.7+.014*dx**2, 14, 2.6)
              -.38*mound(span, line-9+.013*dx**2, 17, 1.8)
              +1.8*mound(span+8,eye-22,19,15)
              +1.25*mound(0,nose+10,7.5,18)+1.55*mound(0,nose,9,6)
              +1.2*mound(14,nose-2,5,4)-1.6*mound(10,nose-5,4,2.5)
              -.45*mound(0,13,3.2,6)+.43*mound(4,12,2.1,7)
              +1.55*mound(7,lip+3.8,14,3.4)+2.1*mound(0,lip-4,18,3.2)
              -.94*mound(0,lip,22,1.6)-1.2*mound(0,-11,17,4)
              +1.7*mound(0,-24,20,9))
    z += focus*detail
    if boy:
        # A dedicated material uses a frontal unwrap in bind coordinates.
        # Keep the original body UVs on all other triangles.
        kind = 4
        inside = (z>53) & (x<62)
        inside &= (y > -35) & (y < 117)
        patch = inside[f].all(1) | (mat==kind)
        mat[patch] = kind
        u = 0.5-p[:,0]/200
        v = 0.5-(y-56)/240
        uv[patch] = np.stack((u,v),axis=1)[f[patch]]
    return p,f,uv,mat


def save(path, mesh, meta):
    p, f, uv, mat = mesh
    prefix, stride, scale = meta
    body = p[:,:stride].copy()
    body[:,:3] *= scale
    if stride == 3:
        packed = body.astype('<f4').tobytes()
    else:
        assert np.abs(body).max() <= 32767
        w = p[:,stride:]
        ids = np.argsort(-w,axis=1,kind='stable')[:,:4]
        weights = np.take_along_axis(w,ids,axis=1)
        weights = np.rint(weights/weights.sum(1,keepdims=True)*255).astype(int)
        weights[:,0] += 255-weights.sum(1)
        assert weights.min()>=0 and weights.max()<=255
        packed = np.rint(body).astype('<i2').tobytes()+np.c_[ids,weights].astype('u1').tobytes()
    assert stride != 7 or len(p)%2 == 0, '32-bit batch alignment'
    assert np.isfinite(p).all() and len(p)<65000 and f.max()<len(p)
    assert uv.min()>=0 and uv.max()<=1
    with path.open('wb') as out:
        out.write(struct.pack('<II', len(p), len(np.unique(mat))))
        out.write(prefix)
        out.write(packed)
        for kind in np.unique(mat):
            select = mat==kind
            table = np.dstack([f[select],np.rint(uv[select]*65535)]).astype('<u2')
            chart,idx = np.unique(table.reshape(-1,3),axis=0,return_inverse=True)
            assert len(chart)<64500, (path, kind, len(chart))
            out.write(struct.pack('<III',0 if stride == 3 else kind,len(chart),idx.size))
            chart.tofile(out)
            idx.astype('<u2').tofile(out)
            out.write(bytes(-out.tell()%4))
    print(path,len(p),len(f),flush=True)


if __name__ == '__main__':
    for name in sys.argv[2:] or roles:
        path = Path(name+'.bin')
        mesh, meta = read_mesh(name,(Path(sys.argv[1])/path).read_bytes())
        if name in ('satsuki','abbot'):
            module = runpy.run_path(str(Path(__file__).with_name(name+'-detail.py')))
            mesh = module['rebuild' if name=='satsuki' else 'refine'](mesh)
        else:
            mesh = model(name,subdivide(name,mesh))
        save('docs'/path, mesh, meta)
