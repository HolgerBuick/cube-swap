// The real scan inside the parts of the parts puzzle (js/organ.js), for CT and MRI scans: every part shows the voxels that carry its number,
// in the same views as outside (js/volume.js): solid, see-through, rainbow colours and the own settings of the thumb circles.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, look } from './consts.js';

export const labTexture = ({n, data}) => { const t = new THREE.Data3DTexture(data, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

// the colouring of both: as in the shader of the scans (js/volume.js)
const tint = rgb => `precision highp sampler3D; uniform sampler3D vol; uniform mat4 uToUVW; uniform int uMode; uniform int uRainbow; uniform vec4 uLook;
  vec3 rainbow(float t){ float h = clamp(t, 0.0, 1.0) * 0.78; vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return k * mix(0.25, 1.0, smoothstep(0.0, 0.2, t)); }
  float grey(vec3 c){ return dot(c, vec3(0.3, 0.55, 0.15)); }
  vec3 tint(vec3 c){ float l = grey(c);
    if (uMode == 3) return mix(c, rainbow(fract(l + uLook.z - 0.5)) * mix(0.35, 1.0, smoothstep(0.0, 0.5, l)), uLook.w);
    return uRainbow == 1 ? rainbow(l) : c; }
  vec3 samp(vec3 u){ return texture(vol, u).${rgb}; }`;

// geo: the surface of the part · toUVW: from the points of the part to the scan · part: its number in lab
// Two ways to draw it: the skin (solid slices) is the smooth surface with the scan on it, the fog (see-through) looks into the part through its box.
export function partScan({geo, toUVW, part, vol, lab, win}){
  const box = geo.boundingBox, size = box.getSize(new THREE.Vector3()).addScalar(.02), mid = box.getCenter(new THREE.Vector3());
  const cube = new THREE.BoxGeometry(size.x, size.y, size.z).translate(mid.x, mid.y, mid.z), rgb = vol.format === THREE.RGBAFormat ? 'rgb' : 'rrr';
  const shared = {vol:{value:vol}, uToUVW:{value:toUVW}, uMode:{value:0}, uRainbow:{value:0}, uLook:look};
  const skin = new THREE.ShaderMaterial({
    side:THREE.DoubleSide, uniforms:shared,
    vertexShader:'varying vec3 vP; varying vec3 vL; varying vec3 vN; void main(){ vP = position; vL = normal; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`${tint(rgb)} varying vec3 vP; varying vec3 vL; varying vec3 vN;
      void main(){ vec3 u = (uToUVW * vec4(vP, 1.0)).xyz - normalize(mat3(uToUVW) * vL) * 0.008;      // a little under the skin, so that it is the tissue and not its border
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(tint(samp(u)) * (0.72 + 0.35 * max(dot(n, normalize(vec3(0.3, 0.5, 0.8))), 0.0)), 1.0); }`});
  const fog = new THREE.ShaderMaterial({
    side:THREE.BackSide, transparent:true, depthWrite:false,          // one fragment for every line of sight, also when the eye is close
    uniforms:{...shared, lab:{value:lab}, uPart:{value:part}, uWin:{value:new THREE.Vector2(...(win || [0.1, 0.75]))}, uDense:{value:18*SIZE}, uMin:{value:mid.clone().addScaledVector(size, -.5)}, uMax:{value:mid.clone().addScaledVector(size, .5)}},
    vertexShader:'varying vec3 vP; varying vec3 vRo; void main(){ vP = position; vRo = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`${tint(rgb)} uniform sampler3D lab; uniform int uPart; uniform vec2 uWin; uniform float uDense; uniform vec3 uMin; uniform vec3 uMax; varying vec3 vP; varying vec3 vRo;
      void main(){
        vec3 d = normalize(vP - vRo); vec3 inv = 1.0 / d; vec3 a = (uMin - vRo) * inv; vec3 b = (uMax - vRo) * inv; vec3 lo = min(a, b); vec3 hi = max(a, b);
        float tIn = max(0.0, max(lo.x, max(lo.y, lo.z))); float tEx = min(hi.x, min(hi.y, hi.z));
        vec3 uo = (uToUVW * vec4(vRo, 1.0)).xyz; vec3 ud = mat3(uToUVW) * d; float per = length(ud);
        float dt = max((tEx - tIn) / 220.0, 0.006 / per); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec3 acc = vec3(0.0); float A = 0.0;
        for (float t = tIn + j * dt; t < tEx && A < 0.98; t += dt){
          vec3 u = uo + ud * t; if (int(texture(lab, u).r * 255.0 + 0.5) != uPart) continue;
          vec3 c = samp(u); float l = grey(c);
          float o = uMode == 3 ? smoothstep(uLook.x - 0.06, uLook.x + 0.2, l) * pow(144.0, uLook.y - 0.5) : uMode == 1 ? smoothstep(uWin.x, uWin.y, l) : 1.0 - smoothstep(0.25, 0.9, l);
          if (o < 0.01) continue;
          float al = 1.0 - exp(-o * dt * per * uDense); acc += (1.0 - A) * al * tint(c); A += (1.0 - A) * al;
        }
        if (A < 0.004) discard; gl_FragColor = vec4(acc / A, A);
      }`});
  return {geo, cube, skin, fog, dispose(){ cube.dispose(); skin.dispose(); fog.dispose(); }};
}
// mode: as chosen outside (0 solid … 6 own settings); 0 and 3 are solid
export function showAs(mesh, scan, mode, own){
  const solid = mode === 0 || mode === 3, u = scan.skin.uniforms;          // (both materials share these)
  u.uMode.value = mode === own ? 3 : mode % 3; u.uRainbow.value = mode >= 3 && mode < own ? 1 : 0;
  mesh.geometry = solid ? scan.geo : scan.cube; mesh.material = solid ? scan.skin : scan.fog;
}
