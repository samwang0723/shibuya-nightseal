"""Fit the reduced bust to the Grey Sentinel bind skeleton. See silver-extract.py."""
from pathlib import Path
import struct
import subprocess
import sys
import numpy as np

source = Path(sys.argv[1])
dest = Path(__file__).resolve().parents[1] / 'docs'
with np.load(source / 'reduced.npz') as mesh:
    vertices, faces, uv = mesh['v'].astype(float), mesh['f'], mesh['uv'].astype(float)
# Register the centre line and the lip and iris rows. Bend only the bottom
# edge into the existing coat, overlapping the original collar by 18 mm.
x, y, z = vertices.T
xyz = np.column_stack(((x+.00134)*.220, 1.712+z*.206, .014-y*.220))
keep = xyz[faces, 1].max(axis=1) > 1.610
used, remap = np.unique(faces[keep], return_inverse=True)
xyz, faces, uv = xyz[used], remap.reshape(-1, 3), uv[keep]
t = np.clip((1.645-xyz[:, 1])/.033, 0, 1)
taper = 1-.206*t*t
xyz[:, 0] *= taper
xyz[:, 2] = (xyz[:, 2]+.019)*taper-.019
assert len(xyz) <= 65535
# Preserve a single point and skin transform across every UV island.
uv[..., 1] = 1-uv[..., 1]
atlas = np.rint(np.clip(uv, 0, 1)*65535).astype('<u2')
parts = []
batch = len(faces) if len(np.unique(np.column_stack((faces.ravel(), atlas.reshape(-1, 2))), axis=0)) <= 65535 else 20000
for i in range(0, len(faces), batch):
    corners = np.column_stack((faces[i:i+batch].ravel(), atlas[i:i+batch].reshape(-1, 2)))
    chart, ids = np.unique(corners, axis=0, return_inverse=True)
    parts.append((chart, ids.ravel()))
with (dest / 'silver.bin').open('wb') as out:
    out.write(struct.pack('<II', len(xyz), len(parts)))
    xyz.astype('<f4').tofile(out)
    for chart, ids in parts:
        out.write(struct.pack('<III', 0, len(chart), len(ids)))
        chart.astype('<u2').tofile(out)
        ids.astype('<u2').tofile(out)
        out.write(bytes(-out.tell() % 4))
print(len(xyz), 'points,', len(faces), 'triangles,', len(parts), 'batches')
if '--mesh-only' not in sys.argv:
    # Both levels come directly from the original 4096 x 4096 packed JPEG.
    for folder, resize, quality in [('chapter04', [], '89'), ('mobile', ['-resize', '2048x2048'], '92')]:
        subprocess.run(['magick', 'jpeg:'+str(source/'Image_0.raw'), '-strip', *resize, '-define',
                        'webp:method=5', '-quality', quality, str(dest/'art'/folder/'silver.webp')], check=True)
