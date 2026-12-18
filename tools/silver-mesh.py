"""Reduce an extracted Silver Vein mesh without repacking its Blender UVs.

python3 tools/silver-mesh.py mesh.npz reduced.npz [--vertices 49500]
Requires NumPy and a C++17 compiler. Arrays use Z up, forward -Y, and
Blender's original V direction until the final game asset is packed.
"""
import argparse
from pathlib import Path
import os
import subprocess
import tempfile
import numpy as np


def boundary(edges):
    edges, count = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    if (count > 2).any():
        raise ValueError("Non-manifold edge in scan")
    return edges[count == 1]


def verify(v, f, uv, cut):
    # Work in the original welded index space, before compacting the result.
    edges = np.stack((f, np.roll(f, -1, axis=1)), axis=2).reshape(-1, 2)
    if not np.array_equal(boundary(edges), cut):
        raise ValueError("Changed neck boundary or opened a seam")
    a, b, c = v[f].transpose(1, 0, 2)
    if (~np.cross(b-a, c-a).any(axis=1)).any():
        raise ValueError("Collapsed triangle")
    u, w = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    if (u[:, 0]*w[:, 1] <= u[:, 1]*w[:, 0]).any():
        raise ValueError("Inverted or degenerate UV triangle")


def reduce(source, destination, target):
    with np.load(source) as mesh:
        v = np.ascontiguousarray(mesh["v"], dtype=np.float32)
        f = np.ascontiguousarray(mesh["f"], dtype=np.int32)
        uv = np.ascontiguousarray(mesh["uv"], dtype=np.float32)
    if v.shape != (len(v), 3) or f.shape != (len(f), 3) or uv.shape != (len(f), 3, 2):
        raise ValueError("Expected vertices, triangles and UVs per triangle corner")
    if not len(f) or not np.isfinite(v).all() or not np.isfinite(uv).all() or f.min() < 0 or f.max() >= len(v):
        raise ValueError("Invalid coordinates or indices")
    inside = v[f, 2] >= -.59
    # In a closed bust, exposed edges are precisely those opposite a
    # discarded vertex, excluding pairs with both incident faces removed.
    partial = inside.sum(axis=1) == 2
    cut = boundary(f[partial][inside[partial]].reshape(-1, 2))
    keep = inside.all(axis=1)
    f, uv = f[keep], uv[keep]
    if not len(f) or target < 4:
        raise ValueError("Empty crop or invalid target")
    if (np.diff(np.sort(f, axis=1), axis=1) == 0).any():
        raise ValueError("Repeated index in source triangle")
    with tempfile.TemporaryDirectory() as d:
        exe = Path(d) / "reduce"
        cpp = Path(__file__).with_suffix(".cpp")
        subprocess.run([os.environ.get("CXX", "c++"), "-std=c++17", "-O3",
                        "-ffp-contract=off", str(cpp), "-o", str(exe)], check=True)
        with tempfile.TemporaryFile() as src, tempfile.TemporaryFile() as dst:
            for arr in (np.array([len(v), len(f), target], np.int32), v, f, uv):
                arr.tofile(src)
            src.seek(0)
            subprocess.run([str(exe)], stdin=src, stdout=dst, check=True)
            dst.seek(0)
            count, = np.fromfile(dst, np.int32, 1)
            f = np.fromfile(dst, np.int32, 3*count).reshape(count, 3)
            uv = np.fromfile(dst, np.float32, 6*count).reshape(count, 3, 2)
    verify(v, f, uv, cut)
    used, indices = np.unique(f, return_inverse=True)
    np.savez(destination, v=v[used], f=indices.reshape(-1, 3).astype(np.int32), uv=uv)
    print(f"{len(used)} vertices, {len(f)} triangles")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--vertices", type=int, default=49500)
    args = parser.parse_args()
    reduce(args.source, args.destination, args.vertices)
