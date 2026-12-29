// Slice mode for the surfaces (the CT / MRI scans do it in their own shader, js/volume.js): the 27 pieces are put together
// again to the whole picture, and every cube shows the box of it that now lies there. Also used for the cut along
// the screen plane: what is nearer than that plane is left away. Slid out on one side, the picture does not come back on the other.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, SP, GRID, cutZ, cutBall } from './consts.js';
import { join, pieces } from './slidejoin.js';

// Starts putting the picture together (in the background where possible). done: the promise of the data; stop(): not wanted any more.
export function prepareSlide(geoms, slots){
  const job = pieces(geoms, slots.map(c => c.clone().multiplyScalar(SIZE/SP).toArray()), GRID*SIZE);
  let worker = null, stopped = false;
  const here = () => new Promise(r => setTimeout(r, 60)).then(() => join(job));      // without a thread: after the message had the chance to appear
  const done = new Promise((good, bad) => {
    const fallback = () => { worker?.terminate(); worker = null; if (!stopped) here().then(good, bad); };
    try { worker = new Worker('js/slideworker.js', {type:'module'}); } catch { return fallback(); }
    worker.onerror = fallback;
    worker.onmessage = e => { worker.terminate(); worker = null; e.data.error ? fallback() : good(e.data.data); };
    worker.postMessage(job);
  });
  return {done, stop(){ stopped = true; worker?.terminate(); worker = null; }};
}

// the inside of a cut body; on a cut through the ball it is shaded as the ball is, where the line of sight enters it
export const SECTION = `if (!gl_FrontFacing){ gl_FragColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), .3)*.72 + .04;
  if (cutBall.w < 1e8){ vec3 v = normalize(vSeen); float b = dot(v, cutBall.xyz); vec3 n = normalize(v*(b - sqrt(max(0.0, b*b - dot(cutBall.xyz, cutBall.xyz) + cutBall.w*cutBall.w))) - cutBall.xyz);
    gl_FragColor.rgb *= .55 + .65*max(0.0, dot(n, vec3(.4, .5, .76))); } }`;
// the look of the piece, cut off at the walls of the cube; where a wall cuts a body one looks at its inside: flat and dull, so it looks solid
function slideLook(mat){
  const m = mat.clone(), before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  m.onBeforeCompile = (sh, renderer) => {
    before.call(m, sh, renderer); sh.uniforms.slideHalf = {value:SIZE/2}; sh.uniforms.cutZ = cutZ; sh.uniforms.cutBall = cutBall;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 slideOff;\nvarying vec3 vSlide;\nvarying vec3 vSeen;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += slideOff; vSlide = transformed;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSeen = mvPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float slideHalf;\nuniform float cutZ;\nuniform vec4 cutBall;\nvarying vec3 vSlide;\nvarying vec3 vSeen;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (max(abs(vSlide.x), max(abs(vSlide.y), abs(vSlide.z))) > slideHalf || vSeen.z > cutZ || distance(vSeen, cutBall.xyz) > cutBall.w) discard;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + SECTION);
  };
  m.customProgramCacheKey = () => 'slide|' + key;
  return m;
}

// view(): one group per place of the cube, to be put into the cube that belongs there; set([x, y, z]): how far the picture is slid (0 .. 1)
export function makeSlide(data, slots, mat){
  const attributes = Object.fromEntries(Object.entries(data.attributes).map(([k, a]) => [k, new THREE.BufferAttribute(a, 3)])), look = slideLook(mat), made = [], shift = [0, 0, 0], views = [];
  const piece = () => {
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 1; for (const k in attributes) g.setAttribute(k, attributes[k]);
    g.setAttribute('slideOff', new THREE.InstancedBufferAttribute(new Float32Array(3), 3));
    const m = new THREE.Mesh(g, [look]); m.frustumCulled = false; m.raycast = () => {}; made.push(g); return m;
  };
  const place = (group, i) => {
    const w = GRID*SIZE, h = SIZE/2, c = slots[i].clone().multiplyScalar(SIZE/SP).toArray();
    let used = 0;
    const off = shift.map(s => s*w), lo = c.map((x, k) => x - h - off[k]), hi = c.map((x, k) => x + h - off[k]), runs = [];
    if (!lo.some((x, k) => x >= w/2 || hi[k] <= -w/2)) for (const b of data.bins){
      if (b.hi.some((x, k) => x < lo[k] || b.lo[k] > hi[k])) continue;
      const last = runs[runs.length-1]; if (last && last[0] + last[1] === b.start) last[1] += b.count; else runs.push([b.start, b.count]);
    }
    if (runs.length){
      const m = group.children[0] || group.add(piece()).children[0]; used = 1;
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
