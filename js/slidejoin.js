// The 27 pieces put together again to the whole picture (for slice and cut mode, js/slide.js): all triangles in picture coordinates,
// without the lids of the old cuts, sorted by the block they lie in. Plain arrays only, so a background thread can do it (slideworker.js).
export const BINS = 6;                                       // blocks per edge: a cube only draws the blocks that reach into its box

// an attribute as plain numbers: where point i starts is offset + i*stride (normals and colours lie packed together in one array)
const plain = a => { if (!a) return a; const array = a.isInterleavedBufferAttribute ? a.data.array : a.array;
  return {array, stride:a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, offset:a.offset || 0, count:a.count,
    unit:a.normalized ? 1/({Int8Array:127, Uint8Array:255, Int16Array:32767, Uint16Array:65535}[array.constructor.name] || 1) : 1}; };
// what join() needs of the pieces; centres: where each piece sits in the whole picture
export const pieces = (geoms, centres, width) => ({width, list:geoms.flatMap((g, i) => { if (!g) return []; const A = g.attributes;
  return [{c:centres[i], position:plain(A.position), normal:plain(A.normal), color:plain(A.color), aUVW:plain(A.aUVW), aCut:plain(A.aCut), index:g.index && g.index.array}]; })});

export function join({width:w, list}){
  const cells = BINS**3, count = new Uint32Array(cells), found = [];
  for (const g of list){
    const P = g.position, ix = g.index, n = ix ? ix.length : P.count, c = g.c, bin = new Int16Array(n/3);
    for (let t=0;t<n;t+=3){
      const a = ix ? ix[t] : t, b = ix ? ix[t+1] : t+1, d = ix ? ix[t+2] : t+2;
      if (g.aCut && g.aCut.array[g.aCut.offset + a*g.aCut.stride]*g.aCut.unit > .5){ bin[t/3] = -1; continue; }
      let key = 0; for (let k=0;k<3;k++) key = key*BINS + Math.max(0, Math.min(BINS-1, Math.floor(((P.array[P.offset+a*P.stride+k] + P.array[P.offset+b*P.stride+k] + P.array[P.offset+d*P.stride+k])*P.unit/3 + c[k])/w*BINS + BINS/2)));
      bin[t/3] = key; count[key]++;
    }
    found.push(bin);
  }
  const next = new Uint32Array(cells); let total = 0; for (let k=0;k<cells;k++){ next[k] = total; total += count[k]; }
  const n = total*3, pos = new Float32Array(n*3), nor = new Float32Array(n*3), col = new Float32Array(n*3), tex = list[0]?.aUVW ? new Float32Array(n*3) : null;
  const arrays = tex ? [pos, nor, col, tex] : [pos, nor, col];
  const bins = []; for (let k=0;k<cells;k++) if (count[k]) bins.push({key:k, start:next[k]*3, count:count[k]*3, lo:[1e9,1e9,1e9], hi:[-1e9,-1e9,-1e9]});
  const blockOf = []; for (const B of bins) blockOf[B.key] = B;
  const copy = (to, at, A, i) => { for (let k=0;k<3;k++) to[at+k] = A.array[A.offset + i*A.stride + k]*A.unit; };
  let flux = 0;
  list.forEach((g, gi) => {
    const bin = found[gi], ix = g.index;
    for (let t=0;t<bin.length;t++){
      if (bin[t] < 0) continue;
      const B = blockOf[bin[t]], first = next[bin[t]]++*9;
      for (let j=0;j<3;j++){
        const i = ix ? ix[t*3+j] : t*3+j, at = first + j*3;
        copy(pos, at, g.position, i); copy(nor, at, g.normal, i); copy(col, at, g.color, i); if (tex) copy(tex, at, g.aUVW, i);
        for (let k=0;k<3;k++){ const x = pos[at+k] += g.c[k]; if (x < B.lo[k]) B.lo[k] = x; if (x > B.hi[k]) B.hi[k] = x; }
      }
      // the inside of a cut body is seen through its back faces: so every triangle has to turn its front the way its normals point
      const ux = pos[first+3]-pos[first], uy = pos[first+4]-pos[first+1], uz = pos[first+5]-pos[first+2], vx = pos[first+6]-pos[first], vy = pos[first+7]-pos[first+1], vz = pos[first+8]-pos[first+2];
      let x = uy*vz - uz*vy, y = uz*vx - ux*vz, z = ux*vy - uy*vx;
      if (x*(nor[first]+nor[first+3]+nor[first+6]) + y*(nor[first+1]+nor[first+4]+nor[first+7]) + z*(nor[first+2]+nor[first+5]+nor[first+8]) < 0){
        for (const arr of arrays) for (let k=0;k<3;k++){ const s = arr[first+3+k]; arr[first+3+k] = arr[first+6+k]; arr[first+6+k] = s; }
        x = -x; y = -y; z = -z;
      }
      flux += x*pos[first] + y*pos[first+1] + z*pos[first+2];
    }
  });
  if (flux < 0){                                             // a scan stored inside out
    for (let i=0;i<nor.length;i++) nor[i] = -nor[i];
    for (const arr of arrays) for (let t=0;t<n*3;t+=9) for (let k=0;k<3;k++){ const s = arr[t+3+k]; arr[t+3+k] = arr[t+6+k]; arr[t+6+k] = s; }
  }
  const attributes = {position:pos, normal:nor, color:col}; if (tex) attributes.aUVW = tex;
  return {attributes, bins};
}
