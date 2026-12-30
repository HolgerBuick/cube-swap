#!/usr/bin/env python3
"""Models with named parts, taken from the body model of HumanMed (github.com/HolgerBuick/humanmed,
Z-Anatomy / BodyParts3D, see the credit lines in index.html).

Usage: pip install numpy trimesh scipy networkx shapely fast_simplification
       python3 tools/from_humanmed.py path/to/humanmed/modelle [motif ...]        (without names: all of MOTIFS)

The parts and their order come from js/parts.js. HumanMed says in modelle/verweise.json which pieces belong to an id of the
Baukasten ("skeletal-system/femur"), so a part is found by its id; PIECES names other ids where one is not enough or too much.
Writes models/<motif>.bin: like tools/reduce_model.py, followed by one byte per point, the number of the part (1.. ).
The models of tools/bodies.txt (source hm) are written as models/<motif>.body (tools/meshfile.py), which is much smaller.
"""
import gzip, json, os, struct, subprocess, sys, numpy as np, trimesh

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, f'{here}/tools'); import bodies, meshfile
folder, only = sys.argv[1], sys.argv[2:]
PARTS = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import('{here}/js/parts.js').then(m => console.log(JSON.stringify(m.PARTS)))"], check=True, capture_output=True, text=True).stdout)
REFS = json.load(open(f'{folder}/verweise.json')); NAMES = json.load(open(f'{folder}/namen.json'))
C, K, M = 'cardiovascular-system/', 'skeletal-system/', 'muscular-system/'

def load(system):
    b = gzip.open(f'{folder}/{system}.bin').read()
    n = struct.unpack('<I', b[:4])[0]; head = json.loads(b[4:4 + n]); a = b[4 + n:]; nv, ni = head['nv'], head['ni']
    pos = np.frombuffer(a[:nv * 6], '<i2').reshape(-1, 3) / 150             # centimetres; x to the left of the body, y up, z to the front
    idx = np.cumsum(np.frombuffer(a[nv * 12:nv * 12 + ni * 4], '<i4'))
    out, v, i = [], 0, 0
    for t in head['teile']:
        out.append((pos[v:v + t['v']], (idx[i:i + t['i']] - v).reshape(-1, 3))); v += t['v']; i += t['i']
    return out
bins = {}
def piece(system, k):
    if system not in bins: bins[system] = load(system)
    return bins[system][k]
side = lambda system, k: (NAMES[system][k] + ['', '', ''])[2]

# the motifs this tool builds; triangles: about how many
MOTIFS = {m: 60000 for m in ('lungs', 'kidneys', 'eye', 'heartparts', 'digestion', 'ribcage', 'shoulder', 'hands', 'knee', 'feet', 'pelvis', 'neckspine', 'face')} | {'brainparts': 80000, 'skullparts': 80000}
NEW = {m for m, b in bodies.read().items() if b['source'] == ['hm']}; MOTIFS |= {m: 48000 for m in NEW}
RIGHT = {'armmuscles', 'forearm', 'handmuscles', 'hipmuscles', 'hipjoint', 'elbow', 'thigh', 'lowerleg', 'footmuscles', 'eyesocket', 'ear', 'spinaltracts'}          # one side is enough, it can be larger then
# the pieces of a part: other ids than its own, or numbers of pieces {system: [...]}
PIECES = {
    'lungs': {'right_upper_lobe': {'organe': [112]}, 'right_middle_lobe': {'organe': [113]}, 'right_lower_lobe': {'organe': [111]}, 'left_upper_lobe': {'organe': [110]}, 'left_lower_lobe': {'organe': [109]},
              'trachea': {'organe': [108]}, 'bronchi': {'organe': [80, 81, *range(82, 108)]}},
    'kidneys': {'renal_artery': {'kreislauf': [235, 237, 238, 242, 244, 246]}, 'renal_vein': {'kreislauf': [634, 635, 646, 647]}},
    'eye': {'cornea': {'nerven': [552]}, 'iris': {'nerven': [555]}, 'lens': {'nerven': [565]}, 'sclera': {'nerven': [564]}, 'retina': {'nerven': [570]}, 'optic_nerve': {'nerven': [343]}, 'eye_muscles': {'muskeln': [181, 185, 195, 198, 199, 200]}},
    'heartparts': {'aorta': [C+'ascending_aorta', C+'aortic_arch', C+'descending_thoracic_aorta'], 'pulmonary_trunk': [C+'pulmonary_trunk', C+'left_pulmonary_artery', C+'right_pulmonary_artery'], 'inferior_vena_cava': {'kreislauf': [622]},
                   'coronary_vessels': [C+'left_coronary_artery', C+'lad_artery', C+'circumflex_artery', C+'right_coronary_artery'], 'coronary_sinus': [C+'coronary_sinus', C+'middle_cardiac_vein', C+'great_cardiac_vein']},
    'digestion': {'small_intestine': ['digestive-system/jejunum']},
    'hipjoint': {'labrum': {'baender': [113]}},
    'liver': {'right_liver_lobe': {'organe': [6, 8, 10, 11]}, 'left_liver_lobe': {'organe': [5, 9]}, 'quadrate_lobe': {'organe': [4]}, 'caudate_lobe': {'organe': [7]}},
    'ear': {'malleus': {'skelett': [133]}, 'incus': {'skelett': [129]}, 'stapes': {'skelett': [134]}, 'vestibule_ear': {'nerven': [578]}},
    'spinaltracts': {'dorsal_horn': {'nerven': [277]}, 'ventral_horn': {'nerven': [282]}},
    'neckspine': {'spinal_cord': {'nerven': [262]}},              # its outside; the 27 tracts lie inside
}
# what is left away. c: centres of the triangles, s: 'r', 'l' or '' for the side of the body
EYE = np.array([-3.1, 159.1, 6.3])
DEEP = ('corpus_callosum', 'fornix', 'thalamus', 'basal_ganglia', 'hippocampus', 'amygdala', 'lateral_ventricles', 'hypothalamus', 'pituitary', 'midbrain', 'pons', 'medulla', 'cerebellum')
def keep(motif, part, c, s):
    x, y, z = c.T; every = np.ones(len(c), bool)
    if motif == 'eye' and part in ('cornea', 'sclera', 'retina'): return ~((x < EYE[0]) & (y > EYE[1]))      # opened as in a textbook: the outer upper quarter of the coats (right eye: outer = smaller x)
    if motif == 'brainparts' and part not in DEEP: return every & (s != 'l')        # the left half of the cortex is away, so the inner parts show
    if motif in RIGHT: return every & (s != 'l')
    if motif in ('shoulder', 'hands', 'knee'): return every & (s == 'r')            # one is enough, it can be larger then
    return every
# clean cuts: (axis, from, to) in cm, for a whole motif or for single parts of it
CUTS = {
    'kidneys': {'ureter': [(1, 103, None)]},                     # only the beginning, or the kidneys would be tiny
    'heartparts': {'aorta': [(1, 127, None)], 'inferior_vena_cava': [(1, 121, None)], 'superior_vena_cava': [(1, None, 139)], **{k: [(0, -4, 7), (1, 126, 142)] for k in ('pulmonary_veins', 'pulmonary_trunk')}},
    'digestion': {'oesophagus': [(1, None, 125)]}, 'shoulder': [(1, 119, None)], 'hands': [(1, None, 88)], 'knee': [(1, 34, 54)], 'feet': [(1, None, 14)],
    'pelvis': [(1, 76, None)], 'neckspine': {'occipital_bone': [(1, 154, None)], '': [(1, 141, None)]}, 'face': [(1, 141, None)],
    'hipjoint': [(1, 74, None)], 'hipmuscles': {'femur': [(1, 68, None)]}, 'elbow': [(1, 99, 121)], 'spinaltracts': [(1, 146.4, 148.4)], 'cranialnerves': [(1, 149, None)], 'brainvessels': [(1, 150, None)], 'legplexus': [(1, 68, None)],
}
# very thin vessels and nerves of the whole body would hardly be seen: so much thicker (cm)
THICK = {'arteries': .3, 'veins': .3, 'nerves': .4, 'lymph': .45, 'cranialnerves': .04, 'legplexus': .25}
def cut(motif, part, v, f):
    r = CUTS.get(motif, []); r = r.get(part, r.get('', [])) if isinstance(r, dict) else r
    for axis, lo, hi in r:
        for at, way in ((lo, 1), (hi, -1)):
            if at is None or not len(f): continue
            n, o = np.zeros(3), np.zeros(3); n[axis], o[axis] = way, at
            m = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(v, f, process=False), n, o); v, f = np.asarray(m.vertices), np.asarray(m.faces)
    return v, f

# where a piece is put: pairs are pushed together, so the cube is well filled
def place(motif, v, s):
    d = {'r': -1, 'l': 1}.get(s, 0)
    if motif == 'feet': return v + [-4 * d, 0, 0]
    return v

def pieces(motif, part):
    src = PIECES.get(motif, {}).get(part['key'], [part['bk']])
    if isinstance(src, dict): return [(s, k) for s, ks in src.items() for k in ks]
    return [(s, k) for i in src for s, ks in REFS[i][1].items() for k in ks]
def smooth(v, f, target):                      # round off a coarse piece, thin out a very fine one
    while len(f) * 4 < target:
        s = trimesh.Trimesh(v, f, process=False)
        try: v, f = trimesh.remesh.subdivide_loop(v, f)
        except ValueError: v, f = trimesh.remesh.subdivide(s.vertices, s.faces)
    if len(f) > target * 1.6 and len(f) > 400:
        import fast_simplification; v, f = fast_simplification.simplify(np.asarray(v, 'f4'), np.asarray(f, 'i4'), target_reduction=1 - target * 1.6 / len(f))
    return np.asarray(v, float), np.asarray(f)

for motif, size in MOTIFS.items():
    if only and motif not in only: continue
    parts = PARTS[motif]; mine = [pieces(motif, p) for p in parts]; owner = {}
    for num in sorted(range(len(parts)), key=lambda n: -len(mine[n])):          # a piece that two parts name belongs to the smaller one (atlas, not cervical vertebrae)
        for q in mine[num]: owner[q] = num
    todo = []
    for (system, k), num in owner.items():
        m = trimesh.Trimesh(*piece(system, k), process=True); m.merge_vertices(); s = side(system, k)
        v, f = np.asarray(m.vertices), np.asarray(m.faces); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
        size_of = lambda v, f: np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)
        key = parts[num]['key']; f2 = f[keep(motif, key, v[f].mean(1), s)]; seen = size_of(*cut(motif, key, v, f2)).sum() if len(f2) else 0
        if seen: todo.append((num, v, f, s, seen, size_of(v, f).sum()))
    area = sum(t[4] ** .7 for t in todo); V, F, ID, n = [], [], [], 0
    for num, v, f, s, seen, whole in todo:                                      # the triangles go where there is something to see
        v, f = smooth(v, f, size * seen ** .7 / area * whole / seen)
        v, f = cut(motif, parts[num]['key'], v, f[keep(motif, parts[num]['key'], v[f].mean(1), s)])
        if not len(f): continue
        if motif in THICK: v = v + trimesh.Trimesh(v, f, process=False).vertex_normals * THICK[motif]
        used = np.unique(f); re = np.full(len(v), -1); re[used] = np.arange(len(used))
        V.append(place(motif, v[used], s)); F.append(re[f] + n); ID.append(np.full(len(used), num + 1, np.uint8)); n += len(used)
    V, F, ID = np.concatenate(V), np.concatenate(F), np.concatenate(ID)
    if motif in NEW: meshfile.save(motif, V, F, ID, [p['key'] for p in parts]); continue
    lost = [p['key'] for i, p in enumerate(parts) if not (ID == i + 1).any()]
    if lost: sys.exit(f'{motif}: nothing found for {lost}')
    lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi - lo).max()
    with open(f'{here}/models/{motif}.bin', 'wb') as o:
        o.write(struct.pack('<II', len(V), len(F))); o.write(V.astype('<f4').tobytes()); o.write(F.astype('<u4').tobytes()); o.write(ID.tobytes())
    print(motif, len(V), 'points', len(F), 'triangles', np.round(hi - lo, 1), flush=True)
