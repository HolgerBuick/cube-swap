#!/usr/bin/env python3
"""Cut one region out of a subject of the TotalSegmentator dataset (CC BY 4.0, zenodo.org/records/10047263; the parts come already named).

Usage: python3 tools/cut_totalseg.py SUBJECT_DIR OUT_DIR BOX [--margin=MM] [--x=MM] [--y=LOW,HIGH]
  BOX   regular expression over the names of the masks: the box around these structures is cut out
  --margin  space around the box (default 10)   --x  instead: this much to each side of the middle   --y  instead: back and front of the box (mm beyond it)
Writes OUT_DIR/scan.nii.gz and OUT_DIR/masks/*.nii.gz. Then:
  python3 tools/volume_to_grid.py OUT_DIR/scan.nii.gz models/name.vol --lo=LO --hi=HI --inset=0
  python3 tools/label_ct.py OUT_DIR/scan.nii.gz name LO HI OUT_DIR/masks --inset=0
"""
import glob, os, re, sys
import numpy as np, nibabel as nib

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
src, out, box = args
img = nib.as_closest_canonical(nib.load(f'{src}/ct.nii.gz')); sp = np.array(img.header.get_zooms()[:3], float)
masks = {os.path.basename(f)[:-7]: np.asarray(nib.as_closest_canonical(nib.load(f)).dataobj) > 0 for f in sorted(glob.glob(f'{src}/segmentations/*.nii.gz'))}
inside = np.any([m for n, m in masks.items() if re.fullmatch(box, n)], axis=0)
idx = np.where(inside); margin = float(opts.get('margin', 10))
lo = [int(i.min() - margin / s) for i, s in zip(idx, sp)]; hi = [int(i.max() + margin / s) + 1 for i, s in zip(idx, sp)]
if 'x' in opts:
    mid = int(np.median(idx[0])); half = int(float(opts['x']) / sp[0]); lo[0], hi[0] = mid - half, mid + half
if 'y' in opts:
    back, front = (float(v) for v in opts['y'].split(','))
    lo[1], hi[1] = int(idx[1].min() - back / sp[1]), int(idx[1].max() + front / sp[1]) + 1
sl = tuple(slice(max(0, a), min(n, b)) for a, b, n in zip(lo, hi, inside.shape))
aff = img.affine.copy(); aff[:3, 3] = (img.affine @ [sl[0].start, sl[1].start, sl[2].start, 1])[:3]
os.makedirs(f'{out}/masks', exist_ok=True)
nib.save(nib.Nifti1Image(np.asarray(img.dataobj)[sl], aff), f'{out}/scan.nii.gz')
n = 0
for name, m in masks.items():
    if m[sl].any(): nib.save(nib.Nifti1Image(m[sl].astype(np.uint8), aff), f'{out}/masks/{name}.nii.gz'); n += 1
print(f'cut {[s.stop - s.start for s in sl]} voxels = {[round((s.stop - s.start) * v) for s, v in zip(sl, sp)]} mm, {n} masks')
