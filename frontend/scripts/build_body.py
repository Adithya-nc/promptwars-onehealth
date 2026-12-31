"""Rebuild the original symptom-map mannequin with numpy, scipy, scikit-image
and fast-simplification. Run manually, not required by the frontend build.
Coordinates in cm, Y up, positive X is the patient's left.
"""
from pathlib import Path
import numpy as np
import fast_simplification
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

step = .32
origin = np.array([-51, -2, -19])
axes = [np.arange(a, b, step, dtype=np.float32) for a, b in zip(origin, [51, 183, 26])]
field = np.full(tuple(map(len, axes)), 20, dtype=np.float32)


def sculpt(rows, soften=2, paired=False, shape=None):
    """Blend elliptical sections (height, X, Z, horizontal and depth radius)."""
    rows = np.array(rows)
    limits = [(0 if paired else -max(rows[:, 3]), max(rows[:, 1] + rows[:, 3])),
              (rows[0, 0], rows[-1, 0]),
              (min(rows[:, 2] - rows[:, 4]), max(rows[:, 2] + rows[:, 4]))]
    for sign in ([1, -1] if paired else [1]):
        bounds = limits.copy()
        if sign < 0:
            bounds[0] = (-limits[0][1], 0)
        slices = tuple(slice(*axis.searchsorted([lo - 4, hi + 4]))
                       for axis, (lo, hi) in zip(axes, bounds))
        x, y, z = np.ix_(*(a[s] for a, s in zip(axes, slices)))
        x = x * sign
        height = y.clip(*limits[1])
        cx, cz, rx, rz = PchipInterpolator(rows[:, 0], rows[:, 1:])(height).astype('f').T
        rx, rz = np.maximum(.05, rx), np.maximum(.05, rz)
        dx, dz = (x - cx) / rx, (z - cz) / rz
        d = (np.sqrt(dx**2 + dz**2) - 1) * np.minimum(rx, rz)
        d = np.maximum(d, np.maximum(limits[1][0] - y, y - limits[1][1]))
        if shape:
            d = shape(d, x, y, z, cx, cz)
        old = field[slices]
        h = np.maximum(0, soften - abs(old - d))
        old[:] = np.minimum(old, d) - h*h / (4*soften)


def bump(x, y, sx, sy):
    return np.exp(-((x/sx)**2 + (y/sy)**2))


def torso(d, x, y, z, cx, cz):
    a = abs(x)
    front = np.clip((z-cz)/6, 0, 1)
    # Clavicles, sternum, rib cage and abdominal contours.
    relief = (.7*bump(a-8, y-142-.16*a, 8, 1.2)
              + 1.55*bump(a-8, y-134-.18*a, 7, 5.2)
              - .4*bump(x, y-135, 1.65, 7)
              - .42*bump(a-7, y-128-.12*a, 7, 1.3)
              - .5*bump(x, y-117, .85, 11)
              - .3*bump(a-7, y-114, 1.1, 10))
    for level in [124, 117, 110]:
        relief += .52*bump(a-3.8, y-level, 3.6, 3.1)
    back = 1.2*bump(a-9, y-135, 6, 9) - .82*bump(x, y-128, 1.8, 20)
    return d - relief*front - back*np.clip((cz-z)/6, 0, 1)


sculpt([
    (84,0,0,2,4), (86,0,0,10,8), (91,0,-1,15,11), (96,0,-1,16,11.6),
    (102,0,0,15,10), (109,0,0,13.6,9.4), (116,0,0,14.3,9.9),
    (126,0,0,16.8,11.1), (136,0,0,18.6,11.4), (142,0,-1,19,9),
    (146,0,-1.3,17.5,7.1), (149,0,-1.5,10,6), (152,0,-1.3,5.8,5.7),
    (158,0,-.7,5.4,5.5), (163,0,-1,4,4), (165,0,-1,0,0)
], shape=torso)


def face(d, x, y, z, cx, cz):
    a = abs(x)
    # Abstract facial planes, with closed eyes and a neutral expression.
    relief = (1.35*bump(x, y-165, 1.24, 3.4) + 1.64*bump(x, y-163.8, 1.2, 1.05)
              + .6*bump(a-1.1, y-163.5, .8, .6)
              - .93*bump(a-3.3, y-167, 2.1, 1.45)
              + .45*bump(a-3.1, y-169, 2.6, .85)
              + .48*bump(a-4.1, y-164.4, 2, 1.3)
              + .45*bump(x, y-161.45, 2.2, .57)
              + .33*bump(x, y-160.55, 1.7, .43)
              - .3*bump(x, y-161, 2, .27))
    return d - relief*np.clip((z-3)/4, 0, 1)


sculpt([
    (156.5,0,7,0,0), (157,0,6.6,2.4,2.5), (158,0,4.9,3.8,4.8),
    (160.2,0,2.6,5.4,6.9), (164,0,1,6.7,8.5), (168,0,.7,7.3,9.35),
    (172,0,.3,7.8,9.85), (175,0,.2,7.2,9.1), (178,0,.2,5.3,6.7),
    (179.6,0,.2,2.4,3), (180,0,.2,0,0)
], 1.5, shape=face)
sculpt([(163.3,7,0,0,0), (165,7.4,0,1,1.4), (168,7.6,0,1.1,1.6),
        (169.3,7,0,0,0)], .55, True)


def limb(d, x, y, z, cx, cz):
    # Patella, tibia and quadriceps.
    offset = x-cx
    return d - np.clip((z-cz)/4, 0, 1) * (
        .85*bump(offset, y-50, 3.1, 3.1) + .46*bump(offset, y-31, 1.2, 14)
        + .97*bump(offset+3, y-59, 3, 6) + .9*bump(offset-2, y-73, 4, 11))


sculpt([
    (3,12,-1,.2,.2), (7,12,-1,3.3,4), (12,12,-1,2.95,3.7),
    (20,11.9,-1.65,3.9,4.65), (32,11.4,-2.3,5.7,6.6), (37,11,-2,5.6,6.2),
    (45,10.7,-.2,4.5,5.2), (50,10.5,.5,5,5.45), (55,10.3,0,5.1,5.8),
    (65,10.1,0,6.7,7.5), (78,9.3,.1,8.3,9.5), (86,8.8,-.6,8.6,10.4),
    (92,8.2,-1,8.3,10.3), (98,7.5,0,7,7), (102,7,0,0,0)
], 3, True, limb)
sculpt([
    (0,13,6,3.8,11.2), (.7,13,6,4.65,12.1), (2.7,13,6,4.8,12.1),
    (4.2,12.9,4,4.45,10), (6.7,12.2,.4,3.55,5.8), (10.1,12,-1,2.7,3.4),
    (12,12,-1,0,0)
], .9, True)

sculpt([
    (93,37,4,0,0), (96,36,3,2.65,2.4), (101,34.5,2,3,2.9),
    (111,30.6,.5,4.4,4.55), (116,28.5,-.8,4.4,4.6), (119,27.4,-1,4,4.15),
    (124,25.7,-.65,4.65,5.7), (130,23.8,0,5.25,6.35), (135,22.1,-.3,5.35,6.3),
    (140,20.7,-.7,6.3,7.45), (143,19.5,-.9,6,7.1), (146,18,-1.2,4.3,5),
    (147.8,16,-1.3,0,0)
], 3.2, True)
sculpt([(86,39,5,0,0), (88,38.6,4.7,3.85,1.7), (91,37.9,4.4,4,2.15),
        (96,36,3,2.7,2.15), (98,36,3,0,0)], 1.1, True)
for i, length in enumerate([8.6, 9.4, 8.6, 6.8]):
    x = 35.7 + 1.93*i
    end = x + 1.75 + .41*i
    sculpt([(88-length,end,6,0,0), (88.8-length,end,5.8,.78,.8),
            (85,x+.73,5,.89,1), (88,x,4.6,.97,1.2), (90,x-.5,4,0,0)], .45, True)
sculpt([(84,32.7,7,0,0), (85.3,32.8,6.9,.97,1), (89,33.7,6,1.35,1.4),
        (92,35.8,5,1.6,1.65), (94,36,4,0,0)], .95, True)

field = gaussian_filter(field, .85)
points, faces, _, _ = marching_cubes(field, 0)
points, faces = fast_simplification.simplify(points, faces, target_count=28500)
gradient = np.stack([map_coordinates(np.gradient(field, axis=i), points.T, order=1)
                     for i in range(3)], axis=1)
normals = gradient / np.linalg.norm(gradient, axis=1, keepdims=True)
# Pack the mesh as a count, six signed shorts per vertex, then uint16 triangle indices.
assert len(points) < 65536 and np.isfinite(normals).all()
data = np.column_stack(((points * step + origin) * 128, normals * 32767))
output = Path(__file__).resolve().parents[1] / 'src/assets/mannequin.bin'
output.write_bytes(np.array(len(points), '<u4').tobytes() +
                   data.round().astype('<i2').tobytes() + faces.astype('<u2').tobytes())
print(len(points), len(faces), output.stat().st_size)
