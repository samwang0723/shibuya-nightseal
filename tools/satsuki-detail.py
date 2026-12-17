"""Rebuild the front of the Crimson Coat scan on its original 4096 x 2732 portrait.
Run from the repository root with the v53 docs directory as the first argument.
"""
from pathlib import Path
import runpy
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import Delaunay

bake = runpy.run_path(str(Path(__file__).with_name('face-detail.py')))
smooth = bake['smooth']


def boundaries(faces):
    edges = np.vstack([faces[:, [i, (i+1)%3]] for i in range(3)])
    _, ind, count = np.unique(np.sort(edges, 1), axis=0, return_index=True, return_counts=True)
    next_id = dict(edges[ind[count == 1]])
    loops = []
    while next_id:
        start = next(iter(next_id))
        i = start
        ring = [start]
        while (i := next_id.pop(i)) != start:
            ring.append(i)
        loops.append(np.array(ring))
    assert sorted(map(len, loops)) == [13,26,281]
    return sorted(loops, key=len, reverse=True)


def sculpt(x, y):
    # Millimetres from the centre of the lip line. Match the illustrated
    # orbital rims, tear troughs, nasal wings, cheeks and vermilion border.
    a = abs(x)
    def pad(cx, cy, w, h):
        return np.exp(-((a-cx)/w)**2-((y-cy)/h)**2)
    d = a-28
    eye = 60+.047*d
    lid = eye+4.85-.016*d*d
    lip = -.58*(a/20)**2
    z = 85.4-.0049*x*x-7.2*(a/56)**6
    z += 5.7*pad(0,88,49,30)-.0028*np.maximum(y-98,0)**2
    z += 5.6*pad(37,40,21,18)+1.7*pad(31,23,17,20)-3.8*pad(47,2,13,21)
    z += 2.3*pad(26,76+.083*d,24,7)-4.8*pad(27,eye,20,11)
    z += 3.75*pad(28,eye,13.6,7.6)+.8*pad(28,lid,14,1.9)-.52*pad(28,lid+3.1,14,1.6)
    z += .78*pad(27,eye-5+.012*d*d,15,2.6)-.55*pad(21,eye-9+.009*d*d,14,2.8)
    z += 5.1*pad(0,60,9,21)+8.8*pad(0,44,8.8,17)+16*pad(0,29,10.1,10.1)
    z += 6.8*pad(10.9,24,5.2,5.5)-2.2*pad(7.5,20,3,2.2)+3.2*pad(0,20,3.8,5)
    z += 1.7*pad(0,16,18,10)+.6*pad(3.1,12,2.3,5)-.66*pad(0,12,2,5)
    z += 3.6*pad(0,1,22,13)+1.65*pad(6,lip+3.3,11,3.3)+2.3*pad(0,lip-4.2,15,3.6)
    z -= 1.46*pad(0,lip,19,1.45)+1.35*pad(19,.1,3.8,3.1)+1.05*pad(0,-11,17,4)
    z += 1.45*pad(0,-21,19,8)-.008*np.maximum(-y,0)**2-.042*np.maximum(-y-20,0)**2
    return z


def chart(x,y):
    # Original landmarks in the face island, including the slight
    # asymmetry at the centre of the painted lips.
    a = abs(x)
    u = 384+x*5.79+7.8*np.exp(-((y-579)/15)**2-(x/26)**2)
    u += np.sign(x)*smooth((a-43)/16)*32
    v = 678-(y-579)*6.19
    # Blend into the hair at the centre part and turn the lower edge
    # under the jaw before reaching the portrait's last row.
    u += np.sign(x)*smooth((y-684)/27)*np.minimum(70,abs(x)*3.5)
    v += 17*smooth((y-693)/18)-31*smooth((567-y)/21)
    return np.stack([1065+np.clip(u,-23,780),153+np.clip(v,-91,864)],1)/[4096,2732]


def rebuild(mesh):
    p,f,uv,mat = mesh
    rim,*loose = boundaries(f[mat==1])
    old_uv = np.zeros((len(p),2))
    old_uv[f[mat==1]] = uv[mat==1]
    keep = mat!=1
    f,uv,mat = f[keep],uv[keep],mat[keep]
    # Close the small disconnected end of a lock and the ear tuft. Neither
    # should be welded into the moving lower cheek of the new patch.
    body_uv = np.zeros_like(old_uv)
    body_uv[f] = uv
    for loop in loose:
        tri = np.stack([loop,np.roll(loop,-1),np.full(len(loop),len(p))],1)
        p = np.vstack([p,p[loop].mean(0)])
        body_uv = np.vstack([body_uv,body_uv[loop].mean(0)])
        f = np.vstack([f,tri])
        uv = np.concatenate([uv,body_uv[tri]])
        mat = np.r_[mat,np.full(len(loop),2)]

    # The edges of the old patch run under both side locks. Preserve all
    # 281 welds while matching them to a non-intersecting oval in order.
    n = len(rim)
    edge = p[rim,:3]
    theta = np.unwrap(np.arctan2((edge[:,1]-630)/85,edge[:,0]/58))
    phase = np.arange(n)*2*np.pi/n
    theta = phase + gaussian_filter1d(theta-phase,4,mode='wrap')
    steps = np.maximum(.005,np.diff(np.r_[theta,theta[0]+2*np.pi]))
    theta = theta[0]+np.r_[0,np.cumsum(steps[:-1])]*(2*np.pi/steps.sum())
    total = 64600-len(np.unique(f))
    count = total-2*n
    # Use one consistently wound, nearly uniform triangulation with extra
    # samples in the eye sockets and either side of the future lip cut.
    i = np.arange(count)
    angles = i*np.pi*(3-np.sqrt(5))
    radii = np.sqrt((i+.5)/count)*.987
    xy = np.vstack([np.stack([np.cos(theta),np.sin(theta)],1),
                    radii[:,None]*np.stack([np.cos(angles),np.sin(angles)],1)])
    x,y = xy.T
    faces = Delaunay(xy*np.array([58,84])).simplices
    assert len(faces)==2*len(xy)-n-2
    y = 630+84*y
    x = 58.8*x*(1-.177*smooth((620-y)/66))
    z = sculpt(x,y-579)
    lower = smooth((616-y)/51)
    z -= smooth((np.hypot(*xy.T)-.9)/.1)*lower*4.5
    # A continuous return along the underside of the chin rounds the
    # silhouette without stretching the portrait to meet the neck.
    w = lower[:n]
    wrap_x = x[:n]*(1-.048*w)
    wrap_y = y[:n]+w*(552-y[:n])*.16
    wrap_z = z[:n]-w*9
    shell = np.stack([wrap_x,wrap_y,wrap_z],1)
    shell = shell*(.55+.45*w[:,None])+edge*(.45-.45*w[:,None])
    wrap_uv = chart(x[:n],y[:n]+2*w)
    x,y,z = np.vstack([np.stack([x,y,z],1),shell]).T
    rows = np.zeros((total,p.shape[1]))
    rows[:,:3] = np.stack([x,y,z],1)
    rows[:,9] = 1
    # The expression controller moves the upper and lower lips, including
    # the seam vertices. Never add the old scan's second jaw displacement.
    rows[:,5] = -59*np.exp(-((abs(x)-26)/16)**2-((y-657)/7)**2)
    p[rim,3:6] = 0
    ring = np.arange(n)+len(p)
    wrap = np.arange(n)+len(p)+total-n
    border = np.concatenate([np.stack([rim,np.roll(rim,-1),wrap],1),
                             np.stack([wrap,np.roll(rim,-1),np.roll(wrap,-1)],1),
                             np.stack([wrap,np.roll(wrap,-1),ring],1),
                             np.stack([ring,np.roll(wrap,-1),np.roll(ring,-1)],1)])
    face = np.vstack([faces+len(p),border])
    coords = np.vstack([old_uv,np.zeros((len(loose),2)),chart(x,y)])
    coords[-n:] = wrap_uv
    p = np.vstack([p,rows])
    f = np.vstack([f,face])
    uv = np.concatenate([uv,coords[face]])
    mat = np.r_[mat,np.ones(len(face),int)]
    used,rev = np.unique(f,return_inverse=True)
    assert len(used)==64600
    return p[used],rev.reshape(-1,3),uv,mat


if __name__ == '__main__':
    src = Path(sys.argv[1])/'satsuki.bin'
    raw,meta = bake['read_mesh']('satsuki',src.read_bytes())
    bake['save'](Path('docs/satsuki.bin'),rebuild(raw),meta)
