#!/usr/bin/env python3
"""Which structure lies where in an MRI head scan of the game: models/name.lab, the same box as models/name.vol.

Usage: pip install brainchop nibabel scipy numpy
       python3 tools/make_labels.py scan.nii.gz models/name.lab [--preview=eyes.png] [--no-eyes]
The brain is parcellated by BrainChop (MeshNet, MIT licence): 18 classes, the corpus callosum from the 104-class model.
The eyes are found as two dark balls in front of the brain (check them in the preview).
Output: gzip of uint32 N and N*N*N bytes, the number of the structure (0 = none, order as PARTS below and in js/parts.js).
"""
import gzip, os, struct, subprocess, sys, tempfile
import numpy as np, nibabel as nib
from scipy import ndimage, signal

PARTS = ['cerebrum', 'cerebellum', 'brainstem', 'corpus_callosum', 'thalamus', 'basal_ganglia', 'hippocampus', 'lateral_ventricles', 'third_ventricle', 'fourth_ventricle', 'eye']
FROM18 = {1: 'cerebrum', 2: 'cerebrum', 5: 'cerebellum', 6: 'cerebellum', 13: 'brainstem', 7: 'thalamus', 8: 'basal_ganglia', 9: 'basal_ganglia', 10: 'basal_ganglia', 14: 'hippocampus', 3: 'lateral_ventricles', 4: 'lateral_ventricles', 11: 'third_ventricle', 12: 'fourth_ventricle'}
CC104 = range(99, 104)
VOL_N, N, INSET = 160, 128, 0.12                             # as tools/volume_to_grid.py made the .vol (its defaults, --size=160)

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = dict((a[2:] + '=').split('=')[:2] for a in sys.argv[1:] if a.startswith('--'))
src, dst = args
img = nib.as_closest_canonical(nib.load(src)); vol = np.asarray(img.dataobj).astype(np.float32); sp = np.array(img.header.get_zooms()[:3], float)

with tempfile.TemporaryDirectory() as tmp:
    res = {}
    for model in ('mindmap', 'mindsnap'):
        out = os.path.join(tmp, model + '.nii.gz')
        subprocess.run(['brainchop', src, '-m', model, '-o', out], check=True, capture_output=True)
        res[model] = np.asarray(nib.as_closest_canonical(nib.load(out)).dataobj).astype(np.int16)
lab = np.zeros(vol.shape, np.uint8)
for k, name in FROM18.items(): lab[res['mindmap'] == k] = PARTS.index(name) + 1
lab[np.isin(res['mindsnap'], CC104) & np.isin(res['mindmap'], (0, 1, 2))] = PARTS.index('corpus_callosum') + 1

# eyes: balls of 11 mm radius that are much darker than the shell around them, in front of and below the middle of the brain
mm = 2.0
small = ndimage.zoom(vol, sp / mm, order=1); small /= np.percentile(small, 99)
brain = ndimage.zoom((res['mindmap'] > 0).astype(np.uint8), sp / mm, order=0)
r = np.arange(-9, 10) * mm; d = np.sqrt(sum(a * a for a in np.meshgrid(r, r, r, indexing='ij')))
ball, shell = (d <= 9).astype(float), ((d > 13) & (d <= 16)).astype(float)
score = signal.fftconvolve(small, shell / shell.sum(), 'same') - signal.fftconvolve(small, ball / ball.sum(), 'same')
c = np.argwhere(brain > 0); mid = c.mean(0); front = c[:, 1].max()
X, Y, Z = np.indices(small.shape)
score[~((np.abs(X - mid[0]) * mm > 18) & (np.abs(X - mid[0]) * mm < 50) & (Y > front - 30 / mm) & (Y < front + 25 / mm) & (Z < mid[2]) & (Z > mid[2] - 60 / mm))] = -1
eyes = []
for side in (X < mid[0], X > mid[0]):
    s = np.where(side, score, -1); p = np.array(np.unravel_index(np.argmax(s), s.shape)) * mm / sp
    eyes.append(p); print('eye at voxel', np.round(p).astype(int), 'contrast', round(float(s.max()), 2))
G = np.indices(vol.shape).astype(np.float32)
for p in (eyes if 'no-eyes' not in opts else []):     # a scan with the skull stripped off has none
    lab[sum(((G[i] - p[i]) * sp[i]) ** 2 for i in range(3)) <= 12.0 ** 2] = PARTS.index('eye') + 1

if 'preview' in opts and 'no-eyes' not in opts:
    from PIL import Image
    z = int(np.mean([p[2] for p in eyes])); g = np.clip(vol[:, :, z] / np.percentile(vol, 99.5) * 255, 0, 255)
    rgb = np.stack([g] * 3, -1); pal = np.random.RandomState(3).randint(60, 255, (20, 3))
    l = lab[:, :, z]; rgb[l > 0] = rgb[l > 0] * .5 + pal[l[l > 0]] * .5
    x = int(vol.shape[0] / 2); g2 = np.clip(vol[x] / np.percentile(vol, 99.5) * 255, 0, 255); rgb2 = np.stack([g2] * 3, -1); l2 = lab[x]; rgb2[l2 > 0] = rgb2[l2 > 0] * .5 + pal[l2[l2 > 0]] * .5
    a, b = np.rot90(rgb), np.rot90(rgb2); h = max(a.shape[0], b.shape[0])
    pad = lambda m: np.pad(m, ((0, h - m.shape[0]), (0, 0), (0, 0)))
    Image.fromarray(np.concatenate([pad(a), pad(b)], 1).astype(np.uint8)).save(opts['preview'])

# the same crop, turn and placing as the scan itself (volume_to_grid.py)
g = np.clip((vol - np.percentile(vol, 1)) / (np.percentile(vol, 99.5) - np.percentile(vol, 1)), 0, 1)
mask = ndimage.binary_opening(g > 0.12, iterations=2); comp, n = ndimage.label(mask)
if n > 1: mask = comp == 1 + int(np.argmax(ndimage.sum(mask, comp, range(1, n + 1))))
idx = np.where(mask); l = lab[tuple(slice(int(i.min()), int(i.max()) + 1) for i in idx)]
cut = [int(round(n * INSET)) for n in l.shape]
l = l[cut[0]:l.shape[0] - cut[0], cut[1]:l.shape[1] - cut[1], cut[2]:l.shape[2] - cut[2]]
a = np.transpose(l, (1, 2, 0))[:, :, ::-1]
a = ndimage.zoom(a, N / np.array(a.shape), order=0)
with gzip.open(dst, 'wb', compresslevel=9) as f: f.write(struct.pack('<I', N)); f.write(a.tobytes())
print(dst, os.path.getsize(dst), 'bytes;', {PARTS[k - 1]: int((a == k).sum()) for k in np.unique(a) if k})
