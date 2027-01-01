// The colour of a marked part depends on how the rest is coloured at the moment: of a few strong colours the one that
// occurs least. Where the rest is colourful itself, it also steps back towards grey (mute), or no colour would stand out.
import * as THREE from '../vendor/three.module.min.js';

export const uMark = {value:new THREE.Vector3(.1, .85, 1)}, uMute = {value:0};      // shared by the materials of surfaces and scans
const CHOICE = [[.1,.85,1], [1,.86,.05], [1,.15,.72], [.25,1,.25]];                // turquoise (the usual one), yellow, pink, green
const grey = c => c[0]*.3 + c[1]*.55 + c[2]*.15, clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v)*f);
const rainbow = t => { const h = clamp(t)*.78, f = smooth(0, .2, t); return [0, 4, 2].map(o => clamp(Math.abs((h*6 + o) % 6 - 3) - 1)*(.25 + .75*f)); };
// how the shader of the scans colours a point (js/volume.js: tint)
export function tinted(c, mode, rain, look){
  const l = grey(c);
  if (mode === 3){ const f = .35 + .65*smooth(0, .5, l); return mix(c, rainbow((l + look.z + .5) % 1).map(v => v*f), look.w); }
  return rain ? rainbow(l) : c;
}
const chroma = c => { const l = grey(c); return [c[0]-l, c[1]-l, c[2]-l]; };
// shown: colours as they are on the screen now
export function markFor(shown){
  const all = shown.map(chroma), colourful = all.reduce((s, c) => s + Math.hypot(...c), 0)/(all.length || 1);
  const mute = colourful > .12 ? .65 : 0, rest = mute ? all.map(c => c.map(v => v*(1 - mute))) : all;
  // how much of the rest looks like this colour: the hue counts, how strong or bright it is hardly
  const like = choice => { const h = chroma(choice), n = Math.hypot(...h); return rest.reduce((s, c) => { const m = Math.hypot(...c); if (m < .03) return s; const cos = (c[0]*h[0] + c[1]*h[1] + c[2]*h[2])/(m*n); return s + Math.max(0, cos)**4*Math.min(1, m*4); }, 0)/(rest.length || 1); };
  const score = CHOICE.map(like); let best = 0;
  for (let i=1;i<CHOICE.length;i++) if (score[i] < score[best] - (best ? 0 : .04)) best = i;
  return {colour:CHOICE[best], mute};
}
export function setMark(shown){ const {colour, mute} = markFor(shown); uMark.value.set(...colour); uMute.value = mute;
  document.documentElement.style.setProperty('--mark', `rgb(${colour.map(v => Math.round(v*255))})`); }     // the name of the marked part, in the same colour
