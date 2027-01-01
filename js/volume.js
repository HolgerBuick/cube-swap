import * as THREE from 'three';
import { SP, SIZE, GRID, cutZ, cutBall, look } from './consts.js';
import { uLab, uSel } from './parts.js';
import { uMark, uMute } from './markcolour.js';

export function scanTexture(buf){
  const N = new Uint32Array(buf, 0, 1)[0], col = buf.byteLength >= 4 + N*N*N*4, tex = new THREE.Data3DTexture(new Uint8Array(buf, 4, N*N*N*(col ? 4 : 1)).slice(), N, N, N);
  tex.format = col ? THREE.RGBAFormat : THREE.RedFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping; tex.needsUpdate = true;
  return tex;
}
// Real scan slices: every cell is a box whose faces show the scan itself (3D texture), so cut faces are genuine CT / MRI slices
export function makeVolume(buf, {win, seeMode, stepsU, slots}){
  const N = new Uint32Array(buf, 0, 1)[0], col = buf.byteLength >= 4 + N*N*N*4, data = new Uint8Array(buf, 4, N*N*N*(col ? 4 : 1)).slice();   // colour volumes (RGBA) or grey (1 byte)
  const tex = scanTexture(buf);
  const samples = [];                             // some colours of what there is to see, for the colour of a marked part (js/markcolour.js)
  for (let o = 0, ch = col ? 4 : 1; o < data.length; o += ch*97) if (Math.max(data[o], col ? data[o+1] : 0, col ? data[o+2] : 0) > 40) samples.push([data[o]/255, data[col ? o+1 : o]/255, data[col ? o+2 : o]/255]);
  let far = 0;                                    // how far from the middle there is something to see (for the ball of sphere mode), in units of the cube
  for (let z = 0, ch = col ? 4 : 1; z < N; z += 2) for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2){ const o = (x + N*(y + N*z))*ch;
    if (Math.max(data[o], col ? data[o+1] : 0, col ? data[o+2] : 0) > 30) far = Math.max(far, (x+.5-N/2)**2 + (y+.5-N/2)**2 + (z+.5-N/2)**2); }
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{vol:{value:tex}, uShift:{value:new THREE.Vector3()}, uMode:{value:seeMode === 6 ? 3 : seeMode % 3}, uRainbow:{value:seeMode >= 3 && seeMode < 6 ? 1 : 0}, uLook:look, uBall:cutBall, uHalf:{value:SIZE*0.996/2}, uUVWScale:{value:1/(GRID*SIZE)}, uDense:{value:18/GRID}, uSteps:stepsU, lab:uLab, uSel:uSel, uMark:uMark, uMute:uMute, uCut:cutZ, uWin:{value:new THREE.Vector2(...(win || [0.1, 0.75]))}},
    vertexShader:'attribute vec3 aUVW; varying vec3 vUVW; varying vec3 vN; varying vec3 vP; varying vec3 vRo; varying vec3 vL; varying float vZ; varying vec3 vZn; varying vec3 vQ; varying mat3 vM; void main(){ vQ = (modelViewMatrix * vec4(position, 1.0)).xyz; vM = mat3(modelViewMatrix); vZ = vQ.z; vZn = vec3(modelViewMatrix[0][2], modelViewMatrix[1][2], modelViewMatrix[2][2]); vUVW = aUVW; vP = position; vL = normalize((inverse(modelMatrix) * vec4(-0.55, 0.65, 0.55, 0.0)).xyz); vRo = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`precision highp sampler3D; uniform sampler3D vol; uniform vec3 uShift; uniform int uMode; uniform int uRainbow; uniform float uHalf; uniform float uUVWScale; uniform float uDense; uniform vec2 uWin; uniform int uSteps; uniform sampler3D lab; uniform int uSel; uniform vec3 uMark; uniform float uMute; varying vec3 vL; varying vec3 vUVW; varying vec3 vN; varying vec3 vP; varying vec3 vRo; uniform float uCut; varying float vZ; varying vec3 vZn; uniform vec4 uBall; uniform vec4 uLook; varying vec3 vQ; varying mat3 vM;
      vec3 rainbow(float t){ float h = clamp(t, 0.0, 1.0) * 0.78; vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return k * mix(0.25, 1.0, smoothstep(0.0, 0.2, t)); }   // red, orange, yellow, green, blue, indigo, violet
      vec3 tint(vec3 c){
        if (uMode == 3){ float l = dot(c, vec3(0.3, 0.55, 0.15)); return mix(c, rainbow(fract(l + uLook.z - 0.5)) * mix(0.35, 1.0, smoothstep(0.0, 0.5, l)), uLook.w); }
        return uRainbow == 1 ? rainbow(dot(c, vec3(0.3, 0.55, 0.15))) : c; }
      vec3 rest(vec3 c){ vec3 k = tint(c); return uSel > 0 ? mix(k, vec3(dot(k, vec3(0.3, 0.55, 0.15))), uMute) : k; }     // beside a marked part colours step back
      vec3 samp(vec3 u){ vec3 q = clamp(u - uShift, 0.002, 0.998); ${col ? 'return texture(vol, q).rgb;' : 'return texture(vol, q).rrr;'} }
      int partAt(vec3 u){ return int(texture(lab, clamp(u - uShift, 0.002, 0.998)).r * 255.0 + 0.5) ; }     // lab repeats like the scan
      void main(){
        // the stretch of this line of sight that lies in the box, in the picture (slid out, it does not come back) and behind the screen plane
        vec3 d = normalize(vP - vRo); vec3 inv = 1.0 / d; vec3 tb = (sign(d) * uHalf - vP) * inv; float tIn = 0.0; float tEx = max(min(tb.x, min(tb.y, tb.z)), 0.0);
        vec3 ud = d * uUVWScale; ud = mix(ud, vec3(1e-7), vec3(lessThan(abs(ud), vec3(1e-7)))); vec3 ta = (uShift - vUVW) / ud; vec3 tc = (uShift + 1.0 - vUVW) / ud; vec3 lo = min(ta, tc); vec3 hi = max(ta, tc);
        tIn = max(tIn, max(lo.x, max(lo.y, lo.z))); tEx = min(tEx, min(hi.x, min(hi.y, hi.z)));
        float over = vZ - uCut; float dz = dot(vZn, d); bool face = false;      // face: the line of sight starts on the cut itself
        if (over > 0.0){ if (dz > -1e-6) discard; float t = over / -dz; face = t >= tIn; tIn = max(tIn, t); } else if (dz > 1e-6) tEx = min(tEx, -over / dz);
        if (uBall.w < 1e8){   // the stretch inside the ball; where the line of sight enters it, one looks at the cut
          vec3 o = vQ - uBall.xyz; vec3 v = vM * d; float a = dot(v, v); float b = dot(o, v); float disc = b * b - a * (dot(o, o) - uBall.w * uBall.w);
          if (disc <= 0.0) discard; float t0 = (-b - sqrt(disc)) / a; tEx = min(tEx, (-b + sqrt(disc)) / a); if (t0 >= tIn){ face = true; tIn = t0; } }
        if (tEx <= tIn + 1e-4) discard;
        if (uMode == 0 && uSel == 0){ float l = tIn > 1e-3 ? 1.0 : 0.8 + 0.2 * max(dot(normalize(vN), normalize(vec3(0.3, 0.5, 0.8))), 0.0); gl_FragColor = vec4(tint(samp(vUVW + ud * (tIn + 1e-4))) * vec3(0.97, 0.98, 1.0) * l, 1.0); return; }
        // see-through: march through this little box; the darkest (or brightest) tissue is clear, the rest becomes translucent
        float dt = (tEx - tIn) / float(uSteps); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));      // every pixel starts a little deeper or shallower: no wood grain
         vec3 L = normalize(vL) * 0.016; vec3 acc = vec3(0.0); float A = 0.0;
        if (face){   // on the cut the scan shows its true section, the air around the body stays clear
          vec3 c = samp(vUVW + ud * (tIn + 1e-4)); float lum = dot(c, vec3(0.3, 0.55, 0.15)); A = uMode == 3 ? smoothstep(uLook.x - 0.06, uLook.x + 0.06, lum) * min(1.0, uLook.y * 2.0) : smoothstep(0.04, 0.16, lum);
          bool marked = uSel > 0 && partAt(vUVW + ud * (tIn + 1e-4)) == uSel; acc = A * (marked ? mix(vec3(lum), uMark, 0.8) : rest(c));
        }
        for (int s = 0; s < uSteps && A < 0.98; s++){
          float t = tIn + (float(s) + j) * dt; vec3 c = samp(vUVW + d * t * uUVWScale); float lum = dot(c, vec3(0.3, 0.55, 0.15));
          float o = uMode == 3 ? smoothstep(uLook.x - 0.06, uLook.x + 0.2, lum) * pow(144.0, uLook.y - 0.5) : uMode == 1 ? smoothstep(uWin.x, uWin.y, lum) : 1.0 - smoothstep(0.25, 0.9, lum);
          bool marked = false; if (uSel > 0){ marked = partAt(vUVW + d * t * uUVWScale) == uSel; o = marked ? 0.9 : o * 0.22; if (marked) c = mix(vec3(lum), uMark, 0.8); }
          if (o < 0.01) continue;
          float slope = (lum - dot(samp(vUVW + d * t * uUVWScale + L), vec3(0.3, 0.55, 0.15))) * (uMode == 2 ? -1.0 : 1.0);     // tissue that thins out towards the light is lit, the other side lies in shadow
          float a = 1.0 - exp(-o * dt * uDense); acc += (1.0 - A) * a * (marked ? c * 1.15 : rest(c)) * clamp(0.92 + slope * 3.2, 0.3, 1.5); A += (1.0 - A) * a;
        }
        if (A < 0.004) discard; gl_FragColor = vec4(acc / A, A);
      }`});
  material.userData.samples = samples;
  material.userData.radius = Math.sqrt(far)/N*GRID*SIZE;
  const geoms = slots.map(s => {
    const g = new THREE.BoxGeometry(SIZE*0.996, SIZE*0.996, SIZE*0.996), P = g.attributes.position, uvw = new Float32Array(P.count*3), c = s.clone().multiplyScalar(SIZE/SP);
    for (let k=0;k<P.count;k++){ uvw[k*3] = (c.x + P.getX(k))/(GRID*SIZE) + .5; uvw[k*3+1] = (c.y + P.getY(k))/(GRID*SIZE) + .5; uvw[k*3+2] = (c.z + P.getZ(k))/(GRID*SIZE) + .5; }
    g.setAttribute('aUVW', new THREE.BufferAttribute(uvw, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count*3), 3));
    g.userData.volume = g.userData.keep = true; return g;
  });
  return {material, geoms};
}
