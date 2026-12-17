"""Rebuild the original abbot portrait from the v53 docs directory.

Run from the checkout: python3 tools/abbot-detail.py ../base/docs
"""
import runpy
import sys
from pathlib import Path

import numpy as np

helpers = runpy.run_path(str(Path(__file__).with_name('face-detail.py')))
read_mesh, split, relax, save = (helpers[k] for k in ('read_mesh', 'split', 'relax', 'save'))


def refine(mesh):
    points, faces, uv, material = mesh
    # These welded landmarks belong to the integrated rims, bridge and
    # temples of the digest-checked scan. Propagate the labels on the
    # original triangles, as the eyelids sit just behind the same outline.
    frame = [
        1768,1806,1810,1827,1831,1862,1870,1875,1897,1907,1931,1935,
        1954,1977,1981,2031,2045,2051,2091,2105,2129,2146,2155,
        2203,2221,2244,2271,2299,2303,2311,2318,2403,2406,2465,2470,
        2498,2514,2524,2537,2572,2586,2592,2611,2625,2651,2659,2667,2673,2709,
    ]
    assert not points[:,3].any()
    points[frame,3] = 1
    # Subdivide welded edges to the local target length in millimetres.
    # A shared midpoint seals UV borders and adaptive refinement boundaries.
    for level in range(10):
        pairs = np.stack((faces,np.roll(faces,-1,1)),axis=-1)
        edges, inverse = np.unique(np.sort(pairs,2).reshape(-1,2), axis=0, return_inverse=True)
        a, b = edges.T
        mid = (points[a,:3]+points[b,:3])*.5
        x,y,z = mid.T
        x = abs(x)
        close = (x<58)&(y>1676)&(y<1812)&(z>44)
        feature = ((abs(y-1786)<12)&(abs(x-36)<19)) | ((abs(y-1709)<12)&(x<38))
        target = np.select([close&feature, close, (y>1640)&(z>20), y>1620],
                           [1.58, 3.1, 4.4, 6.4], default=np.inf)
        length = np.linalg.norm(points[a,:3]-points[b,:3],axis=1)
        chosen = np.flatnonzero(length > target)
        if not chosen.size:
            break
        start = len(points)
        points, faces, uv, material = split((points,faces,uv,material),chosen,edges,inverse,True)
        # Retain the scan around the eyelids and lips. Allow more curvature
        # at the large triangular facets on the crown and jaw silhouette.
        new = points[start:]
        strength = np.where(close[chosen], .18, .86) * (1-.88*new[:,3])
        new[:,:3] = mid[chosen] + (new[:,:3]-mid[chosen])*strength[:,None]
        if level < 4:
            relax(points, faces, .12*(points[:,1]>1630)*(1-.8*points[:,3]), 1)
    # Keep the frame rigid on skull joint 5, with the original weights
    # blended in only below the jaw. Vertex slot 3 is the expression mask.
    y = points[:,1]
    relax(points, faces, .22*(y>1630)*(1-.75*points[:,3]), 4)
    skull = np.clip((y-1625)/55,0,1)
    skull = skull*skull*(3-2*skull)
    points[:,4:] *= 1-skull[:,None]
    points[:,9] += skull
    points[:,3] = points[:,3]>.95
    return points, faces, uv, material


if __name__ == '__main__':
    src = (Path(sys.argv[1])/'abbot.bin').read_bytes()
    mesh, meta = read_mesh('abbot', src)
    save(Path('docs/abbot.bin'), refine(mesh), meta)
