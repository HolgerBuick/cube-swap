#!/usr/bin/env python3
"""Lungs, kidneys and eye for the game, taken from the body model of HumanMed (github.com/HolgerBuick/humanmed,
Z-Anatomy / BodyParts3D, see the credit lines in index.html).

Usage: pip install numpy trimesh scipy
       python3 tools/from_humanmed.py path/to/humanmed/modelle

Writes models/lungs.bin, models/kidneys.bin, models/eye.bin: like tools/reduce_model.py, followed by one byte per point,
the number of the part (1.. in the order of PARTS below and in js/parts.js).
"""
import gzip, json, struct, sys, numpy as np, trimesh

def load(folder, system):
    b = gzip.open(f'{folder}/{system}.bin').read()
    n = struct.unpack('<I', b[:4])[0]; head = json.loads(b[4:4 + n]); a = b[4 + n:]; nv, ni = head['nv'], head['ni']
    pos = np.frombuffer(a[:nv * 6], '<i2').reshape(-1, 3) / 150
    idx = np.cumsum(np.frombuffer(a[nv * 12:nv * 12 + ni * 4], '<i4'))
    out, v, i = [], 0, 0
    for t in head['teile']:
        out.append((pos[v:v + t['v']], (idx[i:i + t['i']] - v).reshape(-1, 3))); v += t['v']; i += t['i']
    return out

# motif: [ (name of the part, [(system, numbers of the pieces in HumanMed)]) ]
PARTS = {
    'lungs': [('right_upper_lobe', [('organe', [112])]), ('right_middle_lobe', [('organe', [113])]), ('right_lower_lobe', [('organe', [111])]),
              ('left_upper_lobe', [('organe', [110])]), ('left_lower_lobe', [('organe', [109])]),
              ('trachea', [('organe', [108])]), ('bronchi', [('organe', [80, 81, *range(82, 108)])])],
    'kidneys': [('kidney', [('organe', [47, 53])]), ('renal_pelvis', [('organe', [46, 51])]), ('ureter', [('organe', [48, 50])]),
                ('adrenal', [('organe', [59, 63])]), ('renal_artery', [('kreislauf', [235, 237, 238, 242, 244, 246])]),
                ('renal_vein', [('kreislauf', [634, 635, 646, 647])])],
    'eye': [('cornea', [('nerven', [552])]), ('iris', [('nerven', [555])]), ('lens', [('nerven', [565])]), ('sclera', [('nerven', [564])]),
            ('retina', [('nerven', [570])]), ('optic_nerve', [('nerven', [343])]), ('eye_muscles', [('muskeln', [181, 185, 195, 198, 199, 200])])],
}
# the eye is shown as in a textbook, opened: the outer upper quarter of its coats is left away (right eye: outer = smaller x)
CENTRE = np.array([-3.1, 159.1, 6.3])
def keep(motif, part, c):
    if motif == 'eye' and part in ('cornea', 'sclera', 'retina'): return ~((c[:, 0] < CENTRE[0]) & (c[:, 1] > CENTRE[1]))
    if motif == 'kidneys' and part == 'ureter': return c[:, 1] > 103.0            # only the beginning, or the kidneys would be tiny
    return np.ones(len(c), bool)

bins = {s: load(sys.argv[1], s) for s in ('organe', 'nerven', 'muskeln', 'kreislauf')}
for motif, parts in PARTS.items():
    V, F, ID, n = [], [], [], 0
    total = sum(len(bins[s][k][1]) for _, src in parts for s, ks in src for k in ks)
    for num, (part, src) in enumerate(parts, 1):
        for system, pieces in src:
            for k in pieces:
                m = trimesh.Trimesh(*bins[system][k], process=True); m.merge_vertices()
                v, f = np.asarray(m.vertices), np.asarray(m.faces); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
                while len(f) * 4 ** 1 < 60000 * len(bins[system][k][1]) / total:      # round off the coarse model
                    s = trimesh.Trimesh(v, f, process=False)
                    try: v, f = trimesh.remesh.subdivide_loop(v, f)
                    except ValueError: v, f = trimesh.remesh.subdivide(s.vertices, s.faces)
                f = f[keep(motif, part, v[f].mean(1))]
                used = np.unique(f); re = np.full(len(v), -1); re[used] = np.arange(len(used))
                V.append(v[used]); F.append(re[f] + n); ID.append(np.full(len(used), num, np.uint8)); n += len(used)
    V, F, ID = np.concatenate(V), np.concatenate(F), np.concatenate(ID)
    lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi - lo).max()
    with open(f'models/{motif}.bin', 'wb') as o:
        o.write(struct.pack('<II', len(V), len(F))); o.write(V.astype('<f4').tobytes()); o.write(F.astype('<u4').tobytes()); o.write(ID.tobytes())
    print(motif, len(V), 'points', len(F), 'triangles', np.round(hi - lo, 1))
