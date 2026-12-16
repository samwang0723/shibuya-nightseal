"""Bake two grasp keys into the actual open Shadow Wayfarer hand surfaces."""
import numpy as np

# Mirroring X first makes both palms share the same local thumb-to-little
# axis, length along the digits, and depth into the palm. Units are mm.
_WRIST = [.477, -.055, .164]
_FRAME = np.array([[.64, .6, -.48], [.6, 0, .8], [.48, -.8, -.36]])


def _fade(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def _bend(y, z, center, depth, length, angle):
    # A finite radius at each hinge keeps both sides of each finger
    # continuous and tangential where the phalanges meet the knuckle.
    start = center - length/2
    dist = np.clip(y-start, 0, length)
    tail = y-start-dist
    theta = dist * angle / length
    r = length / angle - (z-depth)
    c, s = np.cos(theta), np.sin(theta)
    return start + r*s + tail*c, z + r*(1-c) + tail*s


def _curl(p, amount):
    x, y, z = p.T
    # Interpolate across shared webbing rather than splitting any faces.
    # The small and ring fingers lead the grip. The index follows last.
    def digit(*values):
        return np.interp(x, [-47, -20, 6, 31], values)
    k = np.deg2rad(amount)
    depth = digit(-27, -26, -22, -15)
    b, c = _bend(y, z, digit(146, 156, 150, 134), depth, 24,
                 k*digit(30, 33, 35, 37))
    b, c = _bend(b, c, digit(121, 125, 122, 111), depth, 32,
                 k*digit(66, 69, 71, 73))
    b, c = _bend(b, c, digit(83, 85, 83, 78), depth+2, 42,
                 k*digit(51, 54, 57, 60))
    # Oppose the thumb in a separate plane. Its tip first swings in from
    # the outer edge, then its base rolls towards the palm.
    weight = _fade((-x-18)/44)*_fade((y-6)/38)*_fade((z+29)/26)*_fade((110-y)/20)
    ty, tx = _bend(y, x, 54, -63, 41, k*30)
    ct, st = np.cos(k*32), np.sin(k*32)
    u = (tx+33)*ct + z*st - 33
    w = z*ct - (tx+33)*st
    return np.column_stack((x + (u-x)*weight, b + (ty-b)*weight,
                            c + (w-c)*weight))


def hands(v, q):
    """Return relaxed and loosely closed absolute positions in Blender space."""
    v = np.asarray(v, dtype=float)
    keys = (v.copy(), v.copy())
    for side in [-1, 1]:
        mask = (v[:, 0]*side > .39) & (v[:, 2] < .255)
        mirror = np.array([side, 1, 1])
        p = (v[mask]*mirror - _WRIST) @ _FRAME * 1000
        idx = np.flatnonzero(mask)[p[:, 1] > 6]
        p = p[p[:, 1] > 6]
        for dst, amount in zip(keys, (.42, 1.)):
            dst[idx] += ((_curl(p, amount)-p) @ _FRAME.T) * mirror * .001
    return keys
