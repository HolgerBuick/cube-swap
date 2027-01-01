#!/usr/bin/env python3
"""Cut one knee out of a CT of both legs (DICOM) and name its four bones by their shape.

Usage: python3 tools/cut_knee.py DICOM_DIR OUT_DIR right|left [--bone=HU]
The knee scan of the game: TCIA Soft-tissue-Sarcoma (CC BY 3.0), patient STS_043, right knee. Writes OUT_DIR/scan.nii.gz and OUT_DIR/masks/*.nii.gz. Then:
  python3 tools/volume_to_grid.py OUT_DIR/scan.nii.gz models/ctknee.vol --size=160 --lo=-200 --hi=500 --inset=0
  python3 tools/label_ct.py OUT_DIR/scan.nii.gz ctknee -200 500 OUT_DIR/masks --inset=0
Requires: pip install numpy scipy nibabel pydicom
"""
import glob, os, sys
import numpy as np, nibabel as nib, pydicom
from scipy import ndimage

args = [a for a in sys.argv[1:] if not a.startswith('--')]; opts = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
src, out, side = args
slices = [pydicom.dcmread(f) for f in glob.glob(f'{src}/*.dcm')]
slices.sort(key=lambda s: float(s.ImagePositionPatient[2]))
v = np.stack([s.pixel_array * float(s.RescaleSlope) + float(s.RescaleIntercept) for s in slices]).astype(np.float32)   # z, y (front->back), x (right->left)
sp = [float(np.median(np.diff([float(s.ImagePositionPatient[2]) for s in slices]))), *map(float, slices[0].PixelSpacing)]
v = v[:, :, :v.shape[2] // 2] if side == 'right' else v[:, :, v.shape[2] // 2:]
# the joint: where the bone is widest, in the middle part of the legs
area = (v > 300).sum(axis=(1, 2)); mid = len(area) // 2
z = max(range(mid // 2, mid + mid // 2), key=lambda i: area[i])
y, x = (int(a.mean()) for a in np.nonzero(v[z] > 300))
def span(c, mm, s, n): return slice(max(0, c - int(mm / s)), min(n, c + int(mm / s) + 1))
box = v[span(z, 80, sp[0], v.shape[0]), span(y, 75, sp[1], v.shape[1]), span(x, 70, sp[2], v.shape[2])]
box = ndimage.zoom(box, sp, order=1)                                   # 1 mm in every direction
box = box[:, ::-1, ::-1].transpose(2, 1, 0)                            # x towards the patient's right, y to the front, z up
smooth = ndimage.gaussian_filter(box.astype(np.float32), 0.7)
bone = smooth > float(opts.get('bone', 140))
# close the spongy ends: fill what is enclosed in any of the three cut directions (closing by 1 mm only, the joint space stays open)
bone = ndimage.binary_closing(bone, iterations=1)
for _ in range(2):
    for ax in (2, 1, 0):
        for k in range(bone.shape[ax]):
            i = (slice(None),) * ax + (k,); bone[i] = ndimage.binary_fill_holes(bone[i])
bone = ndimage.binary_opening(bone, iterations=1)
comp, n = ndimage.label(bone); bone = np.isin(comp, 1 + np.flatnonzero(ndimage.sum(bone, comp, range(1, n + 1)) > 500))
# one seed per bone, then a watershed: the borders run along the joint spaces, where the scan changes most
Z = bone.shape[2]; mark = np.zeros(bone.shape, np.int16)
mark[:, :, Z - 20:][bone[:, :, Z - 20:]] = 1                            # femur: what is left of the shaft at the top
low, n = ndimage.label(bone[:, :, :12])                                 # at the bottom: the big shaft is the tibia, the thin one the fibula
order = np.argsort(ndimage.sum(bone[:, :, :12], low, range(1, n + 1)))[::-1] + 1
mark[:, :, :12][low == order[0]] = 2; mark[:, :, :12][low == order[1]] = 3
up = bone.copy(); up[:, :, :Z // 2 + 10] = False; up[:, :, Z - 30:] = False
front = np.nonzero(up)[1].max(); up[:, :front - 8, :] = False           # patella: the foremost bone just above the joint
mark[up] = 4
mark[~ndimage.binary_dilation(bone)] = 5
edge = ndimage.gaussian_gradient_magnitude(box.astype(np.float32), 0.8)
lab = ndimage.watershed_ift(np.clip(edge / edge.max() * 65535, 0, 65535).astype(np.uint16), mark)
lab = np.where(bone & (lab < 5), lab, 0)
# bone the watershed gave to the surroundings (thin rims, spongy ends) joins its nearest neighbour
for _ in range(40):
    lab = np.where((lab == 0) & bone, ndimage.grey_dilation(lab, footprint=ndimage.generate_binary_structure(3, 1)), lab)
names = {1: 'femur', 2: 'tibia', 3: 'fibula', 4: 'patella'}
aff = np.diag([1.0, 1.0, 1.0, 1.0]); os.makedirs(f'{out}/masks', exist_ok=True)
nib.save(nib.Nifti1Image(box.astype(np.int16), aff), f'{out}/scan.nii.gz')
for i, name in names.items():
    m = lab == i
    nib.save(nib.Nifti1Image(m.astype(np.uint8), aff), f'{out}/masks/{name}.nii.gz')
    print(name, int(m.sum()), 'mm3, centre', [int(c) for c in ndimage.center_of_mass(m)])
print('box', box.shape)
