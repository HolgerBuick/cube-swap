// Surfaces of the named parts of a CT or MRI scan, for the parts puzzle (js/organ.js): the scans have no surfaces, only a grid
// that says which part lies where (models/*.lab). Every part is wrapped in a skin ("surface nets") and smoothed a little.
// Returns the same block as a packed body model: counts, points, triangles, number of the part of every point.
const THIN = 1.8;             // the little box, in steps of the grid
// onPart(k, points, triangles): part k is ready (the loading picture of the parts puzzle)
export function gridMesh({n, data}, count, onPart){
  const box = Array.from({length:count + 1}, () => [n, n, n, -1, -1, -1]);
  for (let z=0, i=0;z<n;z++) for (let y=0;y<n;y++) for (let x=0;x<n;x++, i++){
    const b = box[data[i]]; if (!data[i] || !b) continue;
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z;
  }
  const allP = [], allF = [], allIds = [];
  for (let k=1;k<=count;k++){
    const b = box[k]; if (b[3] < 0) continue;
    const P = [], F = [], ids = [];
    const lo = [b[0]-1, b[1]-1, b[2]-1], size = [b[3]-b[0]+3, b[4]-b[1]+3, b[5]-b[2]+3], [sx, sy, sz] = size, step = [1, sx, sx*sy];
    const mask = new Uint8Array(sx*sy*sz);
    for (let z=1;z<sz-1;z++) for (let y=1;y<sy-1;y++) for (let x=1;x<sx-1;x++) mask[x + sx*(y + sy*z)] = data[lo[0]+x + n*(lo[1]+y + n*(lo[2]+z))] === k;
    // half the voxel itself, half its neighbourhood: rounder than blocks, and nothing thin gets lost
    let soft = Float32Array.from(mask);
    for (let a=0;a<3;a++){ const next = soft.slice(), d = step[a]; for (let i=d;i<soft.length-d;i++) next[i] = (soft[i-d] + soft[i] + soft[i+d])/3; soft = next; }
    for (let i=0;i<soft.length;i++) soft[i] = (soft[i] + mask[i])/2 - .5;
    const cell = new Int32Array(sx*sy*sz).fill(-1), near = [];
    const corner = Array.from({length:8}, (_, c) => (c&1) + (c>>1&1)*sx + (c>>2)*sx*sy), edges = [];
    for (let c=0;c<8;c++) for (let a=0;a<3;a++) if (!(c >> a & 1)) edges.push([c, c | 1 << a]);
    for (let z=0;z<sz-1;z++) for (let y=0;y<sy-1;y++) for (let x=0;x<sx-1;x++){
      const i = x + sx*(y + sy*z); let inside = 0; for (let c=0;c<8;c++) if (soft[i + corner[c]] > 0) inside++;
      if (!inside || inside === 8) continue;
      let px = 0, py = 0, pz = 0, m = 0;
      for (const [c, d] of edges){ const u = soft[i + corner[c]], v = soft[i + corner[d]]; if (u > 0 === v > 0) continue; const f = u/(u - v);
        px += (c&1) + ((d&1) - (c&1))*f; py += (c>>1&1) + ((d>>1&1) - (c>>1&1))*f; pz += (c>>2) + ((d>>2) - (c>>2))*f; m++; }
      cell[i] = ids.length; ids.push(k); near.push([]);
      P.push((lo[0] + x + px/m + .5)/n - .5, (lo[1] + y + py/m + .5)/n - .5, (lo[2] + z + pz/m + .5)/n - .5);
    }
    // one square for every step from inside to outside, between the four cells around it
    for (let a=0;a<3;a++){
      const u = step[(a+1)%3], v = step[(a+2)%3];
      for (let z=0;z<sz-1;z++) for (let y=0;y<sy-1;y++) for (let x=0;x<sx-1;x++){
        const i = x + sx*(y + sy*z), here = soft[i] > 0; if (here === soft[i + step[a]] > 0) continue;
        const q = [cell[i-u-v], cell[i-v], cell[i], cell[i-u]]; if (!here) q.reverse();
        F.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        for (let e=0;e<4;e++){ near[q[e]].push(q[(e+1)%4], q[(e+3)%4]); }
      }
    }
    // smoothing that does not shrink the part (Taubin): a step towards the neighbours, a slightly larger one back
    for (let pass=0;pass<6;pass++){
      const f = pass & 1 ? -.53 : .5, from = P.slice();
      for (let j=0;j<near.length;j++){ const l = near[j]; if (!l.length) continue;
        for (let c=0;c<3;c++){ let s = 0; for (const o of l) s += from[o*3 + c]; P[j*3 + c] += f*(s/l.length - from[j*3 + c]); } }
    }
    const [Q, G, part] = thin(P, F, ids, n), first = allIds.length;
    for (const v of Q) allP.push(v); for (const i of G) allF.push(first + i); for (const i of part) allIds.push(i);
    onPart?.(k, new Float32Array(Q), new Uint32Array(G));
  }
  return pack(allP, allF, allIds);
}
// The skins have far more triangles than a phone likes: the points of a part that lie in the same little box become one.
function thin(P, F, ids, n){
  const size = THIN/n, at = new Map(), now = new Int32Array(ids.length), Q = [], many = [], part = [];
  for (let i=0;i<ids.length;i++){
    const key = ids[i] + ',' + Math.floor((P[i*3] + .5)/size) + ',' + Math.floor((P[i*3+1] + .5)/size) + ',' + Math.floor((P[i*3+2] + .5)/size);
    let m = at.get(key); if (m === undefined){ at.set(key, m = part.length); part.push(ids[i]); many.push(0); Q.push(0, 0, 0); }
    now[i] = m; many[m]++; for (let c=0;c<3;c++) Q[m*3+c] += P[i*3+c];
  }
  for (let i=0;i<Q.length;i++) Q[i] /= many[i/3 | 0];
  const G = [];
  for (let i=0;i<F.length;i+=3){ const a = now[F[i]], b = now[F[i+1]], c = now[F[i+2]]; if (a !== b && b !== c && c !== a) G.push(a, b, c); }
  return [Q, G, part];
}
function pack(P, F, ids){
  const nv = ids.length, nf = F.length/3, buf = new ArrayBuffer(8 + nv*12 + nf*12 + nv);
  new Uint32Array(buf, 0, 2).set([nv, nf]); new Float32Array(buf, 8, nv*3).set(P); new Uint32Array(buf, 8 + nv*12, nf*3).set(F); new Uint8Array(buf, 8 + nv*12 + nf*12).set(ids);
  return buf;
}
