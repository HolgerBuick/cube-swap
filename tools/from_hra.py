#!/usr/bin/env python3
"""Organs of the HuBMAP Human Reference Atlas (3D Reference Object Library, CC BY 4.0) as models with named parts.

Usage: pip install numpy trimesh scipy shapely networkx fast_simplification
       python3 tools/from_hra.py folder/with/glb/files [model ...]      (files: github.com/hubmapconsortium/ccf-releases, models/)
The parts are described in tools/bodies.txt: each names pieces of the file by a bit of their name ($ = the name ends there).
"""
import sys, numpy as np, trimesh
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bodies, meshfile

SIZE = 48000
# coats that would hide everything else are opened: (axis, side that stays, where: share of the way through the whole model)
OPEN = {
    'placenta': {'amnion': (0, -1, .5)},
    'breast': {'fat': (0, -1, .5), 'ligaments': (0, -1, .5)},
    'lymphnode': {'capsule': (2, -1, .5), 'node_paracortex': (2, -1, .5), 'vessels': (2, -1, .62), 'lymphoid_follicle': (2, -1, .62)},
    'kidneyinside': {'renal_capsule': (2, -1, .5), 'renal_cortex': (2, -1, .5), 'renal_columns': (2, -1, .62)},
    'heartinside': {k: (2, -1, .55) for k in ('right_atrium', 'left_atrium', 'right_ventricle', 'left_ventricle', 'interventricular_septum')},
    'prostate': {'prostate_peripheral_zone': (0, -1, .5), 'prostate_transition_zone': (0, -1, .5), 'central': (0, -1, .5), 'stroma': (0, -1, .5), 'bladder_body': (0, -1, .5)},
}
for name, m in bodies.read().items():
    if m['source'][0] != 'hra' or sys.argv[2:] and name not in sys.argv[2:]: continue
    pieces = {}
    for file in m['source'][1:]:
        sc = trimesh.load(f'{sys.argv[1]}/{file}.glb', process=False)
        for node in sc.graph.nodes_geometry:
            mat, geo = sc.graph[node]; g = sc.geometry[geo]; v = trimesh.transform_points(g.vertices, mat) * 100          # centimetres
            x = trimesh.Trimesh(v, g.faces, process=False); x.merge_vertices(merge_tex=True, merge_norm=True); pieces[node] = (np.asarray(x.vertices), np.asarray(x.faces))
    todo, lo, hi = [], np.min([v.min(0) for v, _ in pieces.values()], 0), np.max([v.max(0) for v, _ in pieces.values()], 0); used = set()
    for num, p in enumerate(m['parts']):
        for node, (v, f) in pieces.items():
            if not any(node.endswith(s[:-1]) if s[-1] == '$' else s in node for s in p['sel']): continue
            used.add(node); cut = OPEN.get(name, {}).get(p['key'])
            if cut:
                axis, side, at = cut; n, o = np.zeros(3), np.zeros(3); n[axis] = side; o[axis] = lo[axis] + at * (hi - lo)[axis]
                c = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(v, f, process=False), n, o); v, f = np.asarray(c.vertices), np.asarray(c.faces)
            f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
            if len(f): t = v[f]; todo.append((num, v, f, np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1).sum()))
    V, F, ID, n = [], [], [], 0
    for (num, v, f, _), want in zip(todo, meshfile.share([t[3] for t in todo], SIZE)):
        while len(f) * 4 < want: v, f = trimesh.remesh.subdivide(v, f)
        v, f = meshfile.thin(v, f, want); u = np.unique(f); re = np.full(len(v), -1); re[u] = np.arange(len(u)); V.append(v[u]); F.append(re[f] + n); ID.append(np.full(len(u), num + 1)); n += len(u)
    print('  not used:', ' '.join(sorted(set(pieces) - used)) or '-')
    meshfile.save(name, np.concatenate(V), np.concatenate(F), np.concatenate(ID), [p['key'] for p in m['parts']])
