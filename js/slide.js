// Slice mode for the surfaces (the CT / MRI scans do it in their own shader, js/volume.js): the 27 pieces are put together
// again to the whole picture, and every cube shows the box of it that now lies there. The picture wraps around like the scans.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, SP, GRID } from './consts.js';

const BINS = 6;                                              // blocks per edge: a cube only draws the blocks that reach into its box

// all triangles of all pieces in picture coordinates (without the lids of the old cuts), sorted by the block they lie in
function join(geoms, slots){
  const w = GRID*SIZE, found = [];                           // [bin, geometry, corner 0, 1, 2, place of the piece]
  geoms.forEach((g, i) => {
    if (!g) return;
    const P = g.attributes.position, cut = g.attributes.aCut, ix = g.index, n = ix ? ix.count : P.count, c = slots[i].clone().multiplyScalar(SIZE/SP);
    for (let t=0;t<n;t+=3){
      const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t+1) : t+1, d = ix ? ix.getX(t+2) : t+2;
      if (cut && cut.getX(a) > .5) continue;
      let bin = 0; for (const [get, o] of [['getX', c.x], ['getY', c.y], ['getZ', c.z]]) bin = bin*BINS + Math.max(0, Math.min(BINS-1, Math.floor(((P[get](a) + P[get](b) + P[get](d))/3 + o)/w*BINS + BINS/2)));
      found.push([bin, g, a, b, d, c]);
    }
  });
  found.sort((p, q) => p[0] - q[0]);
  const n = found.length*3, uvw = !!found[0]?.[1].attributes.aUVW;
  const pos = new Float32Array(n*3), nor = new Float32Array(n*3), col = new Float32Array(n*3), tex = uvw ? new Float32Array(n*3) : null, bins = [];
  const copy = (to, at, A, i) => { to[at] = A.getX(i); to[at+1] = A.getY(i); to[at+2] = A.getZ(i); };
  let v = 0, flux = 0; const e = new THREE.Vector3(), f = new THREE.Vector3(), m = new THREE.Vector3();
  for (const [key, g, a, b, d, c] of found){
    const A = g.attributes; let B = bins[bins.length-1];
    if (!B || B.key !== key) bins.push(B = {key, start:v, count:0, lo:[1e9,1e9,1e9], hi:[-1e9,-1e9,-1e9]});
    const first = v*3;
    for (const i of [a, b, d]){
      copy(pos, v*3, A.position, i); pos[v*3] += c.x; pos[v*3+1] += c.y; pos[v*3+2] += c.z;
      copy(nor, v*3, A.normal, i); copy(col, v*3, A.color, i); if (tex) copy(tex, v*3, A.aUVW, i);
      for (let k=0;k<3;k++){ B.lo[k] = Math.min(B.lo[k], pos[v*3+k]); B.hi[k] = Math.max(B.hi[k], pos[v*3+k]); }
      v++;
    }
    B.count += 3;
    // the inside of a cut body is seen through its back faces: so every triangle has to turn its front the way its normals point
    e.fromArray(pos, first+3).sub(m.fromArray(pos, first)); f.fromArray(pos, first+6).sub(m); e.cross(f);
    if (e.x*(nor[first]+nor[first+3]+nor[first+6]) + e.y*(nor[first+1]+nor[first+4]+nor[first+7]) + e.z*(nor[first+2]+nor[first+5]+nor[first+8]) < 0){
      for (const arr of tex ? [pos, nor, col, tex] : [pos, nor, col]) for (let k=0;k<3;k++){ const x = arr[first+3+k]; arr[first+3+k] = arr[first+6+k]; arr[first+6+k] = x; }
      e.negate();
    }
    flux += e.x*pos[first] + e.y*pos[first+1] + e.z*pos[first+2];
  }
  if (flux < 0){                                             // a scan stored inside out
    for (let i=0;i<nor.length;i++) nor[i] = -nor[i];
    for (const arr of tex ? [pos, nor, col, tex] : [pos, nor, col]) for (let t=0;t<n*3;t+=9) for (let k=0;k<3;k++){ const x = arr[t+3+k]; arr[t+3+k] = arr[t+6+k]; arr[t+6+k] = x; }
  }
  const at = a => new THREE.BufferAttribute(a, 3), attributes = {position:at(pos), normal:at(nor), color:at(col)};
  if (tex) attributes.aUVW = at(tex);
  return {attributes, bins};
}

// the look of the piece, cut off at the walls of the cube; where a wall cuts a body one looks at its inside: flat and dull, so it looks solid
function slideLook(mat){
  const m = mat.clone(), before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  m.onBeforeCompile = (sh, renderer) => {
    before.call(m, sh, renderer); sh.uniforms.slideHalf = {value:SIZE/2};
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 slideOff;\nvarying vec3 vSlide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += slideOff; vSlide = transformed;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float slideHalf;\nvarying vec3 vSlide;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (max(abs(vSlide.x), max(abs(vSlide.y), abs(vSlide.z))) > slideHalf) discard;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), .3)*.72 + .04;');
  };
  m.customProgramCacheKey = () => 'slide|' + key;
  return m;
}

// view(): one group per place of the cube, to be put into the cube that belongs there; set([x, y, z]): how far the picture is slid (0 .. 1)
export function makeSlide(geoms, slots, mat){
  const data = join(geoms, slots), look = slideLook(mat), made = [], shift = [0, 0, 0], views = [];
  const piece = () => {
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 1; for (const k in data.attributes) g.setAttribute(k, data.attributes[k]);
    g.setAttribute('slideOff', new THREE.InstancedBufferAttribute(new Float32Array(3), 3));
    const m = new THREE.Mesh(g, [look]); m.frustumCulled = false; m.raycast = () => {}; made.push(g); return m;
  };
  const place = (group, i) => {
    const w = GRID*SIZE, h = SIZE/2, c = slots[i].clone().multiplyScalar(SIZE/SP).toArray();
    let used = 0;
    for (let wrap=0;wrap<8;wrap++){                          // the box may reach over one, two or three edges of the picture
      const off = shift.map((s, k) => (s - (wrap >> k & 1))*w), lo = c.map((x, k) => x - h - off[k]), hi = c.map((x, k) => x + h - off[k]);
      if (lo.some((x, k) => x >= w/2 || hi[k] <= -w/2)) continue;
      const runs = [];
      for (const b of data.bins){
        if (b.hi.some((x, k) => x < lo[k] || b.lo[k] > hi[k])) continue;
        const last = runs[runs.length-1]; if (last && last[0] + last[1] === b.start) last[1] += b.count; else runs.push([b.start, b.count]);
      }
      if (!runs.length) continue;
      const m = group.children[used] || group.add(piece()).children[used]; used++;
      const g = m.geometry, a = g.attributes.slideOff; a.setXYZ(0, off[0] - c[0], off[1] - c[1], off[2] - c[2]); a.needsUpdate = true;
      g.clearGroups(); for (const [start, count] of runs) g.addGroup(start, count, 0); m.visible = true;
    }
    for (let k=used;k<group.children.length;k++) group.children[k].visible = false;
  };
  return {
    view(){ const groups = slots.map(() => new THREE.Group()); views.push(groups); groups.forEach(place); return groups; },
    set(s){ s.forEach((v, k) => shift[k] = v); for (const groups of views) groups.forEach(place); },
    dispose(){ for (const groups of views) for (const g of groups) g.removeFromParent(); for (const g of made) g.dispose(); look.dispose(); }
  };
}
