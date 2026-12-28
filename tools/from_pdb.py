#!/usr/bin/env python3
"""Molecules from the Protein Data Bank (rcsb.org, public domain CC0) as models with named parts: a soft surface round the atoms of every part.

Usage: pip install numpy scipy scikit-image gemmi fast_simplification
       python3 tools/from_pdb.py folder/with/cif.gz/files [model ...]     (files: https://files.rcsb.org/download/<entry>.cif.gz)
The parts are described in tools/bodies.txt.
"""
import re, sys, numpy as np, gemmi
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bodies, meshfile

SIZE = 46000
def atoms(path):                                                    # chain, entity, residue number, residue name, place, is it a backbone-only model
    b = gemmi.cif.read(path).sole_block(); t = b.find('_atom_site.', ['auth_asym_id', 'label_entity_id', 'auth_seq_id', 'label_comp_id', 'Cartn_x', 'Cartn_y', 'Cartn_z', 'type_symbol', 'label_alt_id', 'label_atom_id', 'pdbx_PDB_model_num'])
    A = np.array([[x for x in r] for r in t], dtype=object); A = A[(A[:, 10] == A[0, 10]) & (A[:, 7] != 'H') & (A[:, 3] != 'HOH') & np.isin(A[:, 8], ['.', '?', 'A'])]
    return {'chain': A[:, 0].astype(str), 'ent': A[:, 1].astype(int), 'seq': np.array([int(x) if x.lstrip('-').isdigit() else 0 for x in A[:, 2]]), 'res': A[:, 3].astype(str), 'xyz': A[:, 4:7].astype(float), 'name': A[:, 9].astype(str)}

def pick(a, sels, special):
    hit = np.zeros(len(a['ent']), bool); last = None
    for s in sels:
        if s in special: hit |= special[s]; continue
        s, _, res = s.partition('/'); s, _, span = s.partition(':')
        if s.startswith('#') or (last == '#' and re.fullmatch(r'\d+(-\d+)?', s)):
            lo, _, hi = s.lstrip('#').partition('-'); m = (a['ent'] >= int(lo)) & (a['ent'] <= int(hi or lo)); last = '#'
        elif s == 'copy2': m = np.char.endswith(a['chain'], '-2')
        elif re.fullmatch('[A-Z]-[A-Z]', s): m = np.array([len(c) == 1 and s[0] <= c <= s[2] for c in a['chain']]); last = None
        else: m = a['chain'] == s; last = None
        if span: lo, hi = map(int, span.split('-')); m &= (a['seq'] >= lo) & (a['seq'] <= hi)
        if res: m &= a['res'] == res
        elif not s.startswith('#') and last is None: m &= a['poly']                       # a chain means its protein or nucleic acid, not the water and salt round it
        hit |= m
    return hit

def add(a, xyz, chain):                                             # the same atoms again somewhere else
    n = {k: v for k, v in a.items()}; n['xyz'] = xyz; n['chain'] = np.char.add(a['chain'], chain); return n
def join(parts): return {k: np.concatenate([p[k] for p in parts]) for k in parts[0]}

def special(name, a):
    if name == 'insulin':                                           # the crystal: three times the same pair round the zinc on the z axis
        out = []
        for k in range(3): c, s = np.cos(k * 2 * np.pi / 3), np.sin(k * 2 * np.pi / 3); out.append(add(a, a['xyz'] @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]), '' if not k else f'-{k + 1}'))
        return join(out), {}
    if name == 'tau':                                               # the fibril goes on and on: the next layers by the step from one layer to the next
        ch = sorted(set(a['chain'])); ca = {c: a['xyz'][(a['chain'] == c) & (a['name'] == 'CA')] for c in ch}
        near = min((c for c in ch if c != 'A'), key=lambda c: np.linalg.norm(ca[c] - ca['A'], axis=1).max()); s = gemmi.superpose_positions([gemmi.Position(*x) for x in ca[near]], [gemmi.Position(*x) for x in ca['A']])
        M, t = np.array(s.transform.mat.tolist()), np.array(s.transform.vec.tolist()); one = {'A'}; grown = True
        while grown: new = {c for c in ch for o in one if np.linalg.norm(ca[c] - ca[o], axis=1).max() < 8}; grown = new != one; one = new
        layers, x = [], a['xyz']; step = len(one)
        for k in range(5):
            layers.append(add(a, x, '' if not k else f'-{k + 1}'))
            for _ in range(step): x = x @ M.T + t
        b = join(layers); base = np.array([c.split('-')[0] in one for c in b['chain']]); return b, {'strand1': base, 'strand2': ~base}
    if name == 'hivcapsid':                                         # rings of five and six: how many neighbours stand in one ring
        ch, inv = np.unique(a['chain'], return_inverse=True); n = np.bincount(inv); c = np.stack([np.bincount(inv, a['xyz'][:, k]) / n for k in range(3)], 1)
        from scipy.spatial import cKDTree; nt = a['seq'] <= 145; lim = lambda lo, hi: np.stack([np.bincount(inv, a['xyz'][:, k] * ((a['seq'] >= lo) & (a['seq'] <= hi)), len(ch)) / np.maximum(1, np.bincount(inv, (a['seq'] >= lo) & (a['seq'] <= hi), len(ch))) for k in range(3)], 1)
        tip = lim(18, 18); tree = cKDTree(tip); ring = np.zeros(len(ch), int); label = -np.ones(len(ch), int); k = 0                     # residue 18 (arginine) of one ring all stand round its pore
        for i in range(len(ch)):
            if label[i] >= 0: continue
            g = tree.query_ball_point(tip[i], 24); g = [j for j in g if label[j] < 0]
            for j in g: label[j] = k; ring[j] = len(g)
            k += 1
        print('  rings:', dict(zip(*np.unique(ring[np.unique(label, return_index=True)[1]], return_counts=True)))); return a, {'hex': ring[inv] == 6, 'pent': ring[inv] == 5}
    if name == 'ferritin':                                          # an eighth away, so one looks inside
        x = a['xyz'] - a['xyz'].mean(0); return {k: v[~((x > 0).all(1) & (a['ent'] == 1))] for k, v in a.items()}, {}
    return a, {}

def surface(P, h, sigma, level):
    lo = P.min(0) - 4 * sigma - 2 * h; n = np.ceil((P.max(0) + 4 * sigma + 2 * h - lo) / h).astype(int) + 1; g = np.zeros(n, 'f4'); q = (P - lo) / h; i = np.floor(q).astype(int); f = q - i
    for c in range(8): k = np.array([c >> 2 & 1, c >> 1 & 1, c & 1]); np.add.at(g, tuple((i + k).T), np.prod(np.where(k, f, 1 - f), axis=1))
    g = gaussian_filter(g, sigma / h, truncate=3.5) / h ** 3
    v, f, _, _ = marching_cubes(g, level); return v * h + lo, f[:, ::-1]

if __name__ == '__main__':
    for name, m in bodies.read().items():
        if m['source'][0] != 'pdb' or sys.argv[2:] and name not in sys.argv[2:]: continue
        a = atoms(f"{sys.argv[1]}/{m['source'][1]}.cif.gz"); big = {(c, e) for c, e in zip(a['chain'], a['ent'])}
        mono = {(c, e) for c, e, s in {(c, e, s) for c, e, s in zip(a['chain'], a['ent'], a['name']) if s in ('CA', 'P')}}; size = {}
        for k in zip(a['chain'], a['ent']): size[k] = size.get(k, 0) + 1
        a['poly'] = np.array([size[k] > 90 and k in mono for k in zip(a['chain'], a['ent'])]); a, sp = special(name, a)
        groups = [a['xyz'][pick(a, p['sel'], sp)] for p in m['parts']]; everything = np.concatenate(groups); L = np.ptp(everything, axis=0).max(); h = max(L / 190, .45)
        coarse = np.isin(a['name'], ['CA', 'P']).mean() > .8; todo = []
        for num, (p, P) in enumerate(zip(m['parts'], groups)):
            if not len(P): sys.exit(f"{name}: no atoms for {p['key']}")
            sigma = max(1.5 if not coarse else 4.5, 1.25 * h); one = (2 * np.pi) ** -1.5 / sigma ** 3; few = len(P) < 500 and not coarse and not a['poly'][pick(a, p['sel'], sp)].any()
            v, f = surface(P, h, sigma, .4 * one if few else (.0022 if coarse else .018)); t = v[f]; todo.append((num, v, f, np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1).sum()))
        V, F, ID, n = [], [], [], 0
        for (num, v, f, _), want in zip(todo, meshfile.share([t[3] for t in todo], SIZE)):
            v, f = meshfile.thin(v, f, want); V.append(v); F.append(f + n); ID.append(np.full(len(v), num + 1)); n += len(v)
        meshfile.save(name, np.concatenate(V), np.concatenate(F), np.concatenate(ID), [p['key'] for p in m['parts']])
