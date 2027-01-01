#!/usr/bin/env python3
"""Which structure lies where in a CT scan of the game: models/name.lab, the same box as models/name.vol.

First let TotalSegmentator (github.com/wasserth/TotalSegmentator, Apache 2.0; use only its freely licensed tasks) name the scan:
  pip install TotalSegmentator
  TotalSegmentator -i scan.nii.gz -o total.nii.gz --ml --fast --device cpu           (--ta other_task for more names)
Then: python3 tools/label_ct.py scan.nii.gz name LO HI total.nii.gz [task=other.nii.gz ...] [--inset=0.12]
  Instead of total.nii.gz also a folder with one mask per class, CLASS.nii.gz (the TotalSegmentator dataset, tools/cut_totalseg.py).
  LO HI: the window models/name.vol was made with (ctabdomen -900 500, ctbelly -160 240, cthead -200 1150)
The parts and their order come from js/parts.js, CLASSES says which classes belong to one; a later file wins over an earlier one.
Output: gzip of uint32 N and N*N*N bytes, the number of the part (0 = none), like tools/make_labels.py.
"""
import glob, gzip, json, os, re, struct, subprocess, sys
import numpy as np, nibabel as nib
from scipy import ndimage

N = 128
INSET = float(next((a.split('=')[1] for a in sys.argv if a.startswith('--inset=')), 0.12))   # as given to volume_to_grid.py
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, name, lo, hi, *segs = [a for a in sys.argv[1:] if not a.startswith('--')]; lo, hi = float(lo), float(hi)
PARTS = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import('{here}/js/parts.js').then(m => console.log(JSON.stringify(m.PARTS)))"], check=True, capture_output=True, text=True).stdout)[name]
CLASSES = {                                   # key of a part: classes of TotalSegmentator (whole names); others are called like the part, with or without _left/_right
    'pulmonary_veins': 'pulmonary_vein', 'right_upper_lobe': 'lung_upper_lobe_right', 'right_middle_lobe': 'lung_middle_lobe_right', 'right_lower_lobe': 'lung_lower_lobe_right', 'left_upper_lobe': 'lung_upper_lobe_left', 'left_lower_lobe': 'lung_lower_lobe_left',
    'heart': 'heart|atrial_appendage_left', 'oesophagus': 'esophagus', 'small_intestine': 'small_bowel', 'large_intestine': 'colon', 'kidney': 'kidney_(right|left)|kidney_cyst_.*', 'adrenal': 'adrenal_gland_.*',
    'thoracic_vertebrae': r'vertebrae_T\d+', 'lumbar_vertebrae': r'vertebrae_L\d', 'cervical_vertebrae': 'vertebrae_C[3-7]', 'atlas': 'vertebrae_C1', 'axis': 'vertebrae_C2', 'ribs': 'rib_.*', 'costal_cartilage': 'costal_cartilages', 'erector_spinae': 'autochthon_.*',
    'bladder': 'urinary_bladder', 'portal_vein': 'portal_vein_and_splenic_vein', 'iliac_artery': 'iliac_artery_.*', 'iliac_vein': 'iliac_vena_.*', 'hip_bone': 'hip_.*', 'sacrum': 'sacrum|vertebrae_S1',
    'teeth': 'teeth_.*', 'lens': 'eye_lens_.*', 'eye': 'eye_(left|right)', 'laryngopharynx': 'hypopharynx', 'outer_ear': 'auditory_canal_.*', 'hyoid_bone': 'hyoid', 'internal_carotid': 'internal_carotid_artery_.*'}

img = nib.as_closest_canonical(nib.load(src)); vol = np.asarray(img.dataobj).astype(np.float32); lab = np.zeros(vol.shape, np.uint8)
def read(file): return np.asarray(nib.as_closest_canonical(nib.load(file)).dataobj).astype(int)
for s in segs:
    task, file = s.split('=') if '=' in s else ('total', s)
    if os.path.isdir(file):
        classes = {os.path.basename(f)[:-7]: (f, 1) for f in sorted(glob.glob(f'{file}/*.nii.gz'))}
    else:
        from totalsegmentator.map_to_binary import class_map
        classes = {c: (file, k) for k, c in class_map[task].items()}
    seg = None if os.path.isdir(file) else read(file)
    for num, p in enumerate(PARTS, 1):
        rx = re.compile(CLASSES.get(p['key'], re.escape(p['key']) + '(_left|_right)?'))
        for c, (f, k) in classes.items():
            if rx.fullmatch(c): lab[(read(f) if seg is None else seg) == k] = num
# the same crop, turn and placing as the scan itself (volume_to_grid.py)
g = np.clip((vol - lo) / (hi - lo), 0, 1)
mask = ndimage.binary_opening(g > 0.12, iterations=2); comp, n = ndimage.label(mask)
if n > 1: mask = comp == 1 + int(np.argmax(ndimage.sum(mask, comp, range(1, n + 1))))
l = lab[tuple(slice(int(i.min()), int(i.max()) + 1) for i in np.where(mask))]
cut = [int(round(n * INSET)) for n in l.shape]
l = l[cut[0]:l.shape[0] - cut[0], cut[1]:l.shape[1] - cut[1], cut[2]:l.shape[2] - cut[2]]
a = np.transpose(l, (1, 2, 0))[:, :, ::-1]
a = ndimage.zoom(a, N / np.array(a.shape), order=0)
count = {p['key']: int((a == k).sum()) for k, p in enumerate(PARTS, 1)}; print(name, count)
small = [k for k, c in count.items() if c < 60]
if small: sys.exit(f'too small to be tapped, leave out of js/parts.js: {small}')
with gzip.open(f'{here}/models/{name}.lab', 'wb', compresslevel=9) as f: f.write(struct.pack('<I', N)); f.write(a.tobytes())
