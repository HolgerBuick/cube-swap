"""Writes a model with named parts, small: gzip of uint32 counts of points and triangles, int16 places (differences, 65534 = the longest side),
uint16 triangles (differences), uint8 number of the part of every point. js/scanmesh.js (unpackBody) reads it."""
import gzip, os, sys, numpy as np

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def save(name, V, F, ID, parts):
    lost = [p for i, p in enumerate(parts) if not (ID == i + 1).any()]
    if lost: sys.exit(f'{name}: nothing found for {lost}')
    first = np.full(len(V), len(F) * 3, int); np.minimum.at(first, F.ravel(), np.arange(F.size)); order = np.argsort(first, kind='stable'); order = order[first[order] < F.size]
    new = np.empty(len(V), int); new[order] = np.arange(len(order)); V, ID, F = V[order], ID[order], new[F]          # points in the order the triangles need them: small differences
    if len(V) > 65535: sys.exit(f'{name}: {len(V)} points are too many')
    lo, hi = V.min(0), V.max(0); Q = np.rint((V - (lo + hi) / 2) / (hi - lo).max() * 65534).astype(int)
    d = lambda a: np.diff(a, axis=0, prepend=0)
    raw = np.array([len(V), len(F)], '<u4').tobytes() + d(Q).astype('<i4').astype('<i2').tobytes() + (d(F.ravel()) & 65535).astype('<u2').tobytes() + ID.astype('u1').tobytes()
    with open(f'{here}/models/{name}.body', 'wb') as o: o.write(gzip.compress(raw, 9, mtime=0))
    print(f'{name}: {len(V)} points, {len(F)} triangles, {os.path.getsize(f"{here}/models/{name}.body") // 1000} kB, size', np.round(hi - lo, 1), flush=True)
def share(areas, size): a = np.maximum(np.asarray(areas, float), 1e-9) ** .7; return size * a / a.sum()                # how many triangles each piece gets
def thin(v, f, target):
    target = max(int(target), 60)
    if len(f) > target:
        import fast_simplification; v, f = fast_simplification.simplify(np.ascontiguousarray(v, 'f4'), np.ascontiguousarray(f, 'i4'), target_reduction=1 - target / len(f))
    return np.asarray(v, float), np.asarray(f, int)
