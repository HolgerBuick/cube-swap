// Named parts inside a picture (lungs, kidneys, eye, the head scans): what they are called, where they lie, which text of the
// Baukasten is about them. A grid of numbers over the finished cube says which part is where (0 = none, 1.. = place in the list).
// The cubes carry their home place with them (attribute aUVW), so a part stays marked wherever its pieces are.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, SP, GRID } from './consts.js';
import { cutLook } from './motifs.js';

const part = (key, name, bk, color) => ({key, name, bk, color});
const N = 'nervous-system/', S = 'skin-and-senses/', R = 'respiratory-system/', U = 'urinary-system/';
// the head scans: same order as in tools/make_labels.py (the colours of these are only used for the buttons)
const HEAD = [
  part('cerebrum', 'Cerebrum', N+'cerebrum', [.86,.55,.55]), part('cerebellum', 'Cerebellum', N+'cerebellum', [.65,.5,.85]),
  part('brainstem', 'Brainstem', N+'brainstem', [.8,.85,.6]), part('corpus_callosum', 'Corpus callosum', N+'corpus_callosum', [.95,.95,.95]),
  part('thalamus', 'Thalamus', N+'thalamus', [.45,.8,.65]), part('basal_ganglia', 'Basal ganglia', N+'basal_ganglia', [.4,.65,.9]),
  part('hippocampus', 'Hippocampus', N+'hippocampal_formation', [.95,.7,.3]), part('lateral_ventricles', 'Lateral ventricles', N+'lateral_ventricles', [.35,.75,.95]),
  part('third_ventricle', 'Third ventricle', N+'third_ventricle', [.3,.55,.95]), part('fourth_ventricle', 'Fourth ventricle', N+'fourth_ventricle', [.55,.45,.95]),
  part('eye', 'Eye', S+'eye', [.45,.85,.4])];
export const PARTS = {
  // surfaces from HumanMed: the order of tools/from_humanmed.py; the colours are those of the model
  lungs:[part('right_upper_lobe', 'Right upper lobe', R+'right_upper_lobe', [.93,.62,.62]), part('right_middle_lobe', 'Right middle lobe', R+'right_middle_lobe', [.95,.74,.5]),
    part('right_lower_lobe', 'Right lower lobe', R+'right_lower_lobe', [.82,.46,.55]), part('left_upper_lobe', 'Left upper lobe', R+'left_upper_lobe', [.86,.6,.74]),
    part('left_lower_lobe', 'Left lower lobe', R+'left_lower_lobe', [.68,.45,.66]), part('trachea', 'Trachea', R+'trachea', [.8,.88,.95]), part('bronchi', 'Bronchi', R+'lobar_bronchi', [.62,.8,.95])],
  kidneys:[part('kidney', 'Kidney', U+'kidney', [.7,.3,.25]), part('renal_pelvis', 'Renal pelvis', U+'renal_pelvis', [.95,.85,.5]), part('ureter', 'Ureter', U+'ureter', [.92,.78,.38]),
    part('adrenal', 'Adrenal gland', 'endocrine-system/adrenal_gland', [.93,.66,.25]), part('renal_artery', 'Renal artery', 'cardiovascular-system/renal_artery', [.9,.16,.16]),
    part('renal_vein', 'Renal vein', 'cardiovascular-system/renal_veins', [.22,.38,.88])],
  eye:[part('cornea', 'Cornea', S+'cornea', [.7,.9,1]), part('iris', 'Iris', S+'iris', [.25,.5,.62]), part('lens', 'Lens', S+'lens', [.98,.92,.55]),
    part('sclera', 'Sclera', S+'sclera', [.93,.91,.87]), part('retina', 'Retina', N+'retina', [.95,.55,.3]), part('optic_nerve', 'Optic nerve', S+'optic_nerve', [.95,.85,.45]),
    part('eye_muscles', 'Eye muscles', 'muscular-system/extraocular_muscles', [.75,.3,.3])],
  mrihead:HEAD,
  mni:HEAD.filter(p => p.key !== 'eye'),                              // the template brain has no eyes (the last number)
};

export const HIGHLIGHT = new THREE.Color(1, .82, .1);
const texture = (n, data) => { const x = new THREE.Data3DTexture(data, n, n, n); x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.format = THREE.RedFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.NearestFilter; x.unpackAlignment = 1; x.needsUpdate = true; return x; };
export const uLab = {value:texture(1, new Uint8Array(1))}, uSel = {value:0};        // shared by the materials of surfaces and scans
let grid = null;                                                                  // {n, data} of the picture on the screen
export function useGrid(g){ uSel.value = 0; if (grid === g) return; grid = g; uLab.value.dispose(); uLab.value = g ? (g.tex ||= texture(g.n, g.data)) : texture(1, new Uint8Array(1)); }

// The surfaces: like the other scans, and with a part picked that one glows while the rest turns into a thin veil, so inner parts show.
export const partsMat = cutLook(new THREE.MeshPhongMaterial({vertexColors:true, specular:0x444444, shininess:30, side:THREE.DoubleSide}));
const cut = partsMat.onBeforeCompile;
partsMat.onBeforeCompile = sh => {
  cut(sh); sh.uniforms.lab = uLab; sh.uniforms.uSel = uSel;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aUVW;\nvarying vec3 vUVW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUVW = aUVW;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nprecision highp sampler3D;\nuniform sampler3D lab;\nuniform int uSel;\nvarying vec3 vUVW;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (uSel > 0){
        if (int(texture(lab, vUVW).r * 255.0 + 0.5) == uSel) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.82, 0.1), 0.85);
        else { if (mod(floor(gl_FragCoord.x) + 2.0*floor(gl_FragCoord.y), 4.0) > 0.5) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.68, 0.8), 0.6); }
      }`);
};
partsMat.customProgramCacheKey = () => 'parts';

// every cube gets the place in the finished picture of each of its points
export function addPlaces(geoms, slots){
  geoms.forEach((g, i) => {
    if (!g || g.attributes.aUVW) return;
    const P = g.attributes.position, uvw = new Float32Array(P.count*3), c = slots[i].clone().multiplyScalar(SIZE/SP), w = GRID*SIZE;
    for (let k=0;k<P.count;k++){ uvw[k*3] = (c.x + P.getX(k))/w + .5; uvw[k*3+1] = (c.y + P.getY(k))/w + .5; uvw[k*3+2] = (c.z + P.getZ(k))/w + .5; }
    g.setAttribute('aUVW', new THREE.BufferAttribute(uvw, 3));
  });
}

export async function unpackGrid(buf){                        // models/*.lab: gzip of uint32 n and n*n*n numbers
  const raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(raw, 0, 1)[0]; return {n, data:new Uint8Array(raw, 4, n*n*n).slice()};
}
const at = (u, v, w) => { const n = grid.n, x = Math.floor(u*n), y = Math.floor(v*n), z = Math.floor(w*n); return x < 0 || y < 0 || z < 0 || x >= n || y >= n || z >= n ? 0 : grid.data[x + n*(y + n*z)]; };
// the number of the part under the finger (0: none). hits: what the ray meets among the cubes' contents; shift: how far a scan is slid
export function partAt(ray, hits, shift){
  if (!grid) return 0; const w = GRID*SIZE, v = new THREE.Vector3(), d = new THREE.Vector3();
  for (const h of hits){
    const mesh = h.object, c = mesh.parent.userData, uvw = mesh.geometry.attributes.aUVW, P = mesh.geometry.attributes.position; if (!uvw) continue;
    const home = new THREE.Vector3((uvw.getX(0) - .5)*w - P.getX(0), (uvw.getY(0) - .5)*w - P.getY(0), (uvw.getZ(0) - .5)*w - P.getZ(0));
    const p = mesh.worldToLocal(h.point.clone());
    if (!mesh.geometry.userData.volume){ const k = at((home.x+p.x)/w + .5, (home.y+p.y)/w + .5, (home.z+p.z)/w + .5); if (k) return k; continue; }
    // a scan: go on into the little box until something with a name comes (the first one, as you see it)
    d.copy(ray.ray.direction).transformDirection(mesh.matrixWorld.clone().invert());
    for (let s=0;s<60;s++){
      v.copy(p).addScaledVector(d, s*SIZE/40 + .002);
      if (Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > SIZE*.5) break;
      const wrap = (q, o) => ((q/w + .5 - o) % 1 + 1) % 1;
      const k = at(wrap(home.x+v.x, shift.x), wrap(home.y+v.y, shift.y), wrap(home.z+v.z, shift.z)); if (k) return k;
    }
  }
  return 0;
}
