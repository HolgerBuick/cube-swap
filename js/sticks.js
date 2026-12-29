// Two thumb circles (like joysticks, but they stay where you leave them): each sets two values of the own look of the scans.
// The knob moves in a circle, the values fill a square: stretched outwards, so that every pair of values can be reached.
const KEY = 'cubeswap-look';

export function initSticks(box, values, changed){
  const first = {...values};
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in first) if (s[k] >= 0 && s[k] <= 1) values[k] = s[k]; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(values)); } catch {} };
  for (const stick of box.querySelectorAll('.stick')){
    const pad = stick.querySelector('.pad'), knob = pad.firstElementChild, {x:kx, y:ky} = stick.dataset, REACH = 33;      // REACH: percent of the pad from its middle
    const paint = () => { const x = values[kx]*2 - 1, y = values[ky]*2 - 1, f = Math.max(Math.abs(x), Math.abs(y))/(Math.hypot(x, y) || 1);
      knob.style.left = 50 + x*f*REACH + '%'; knob.style.top = 50 - y*f*REACH + '%'; };
    let finger = null, last = 0;
    const move = e => { const r = pad.getBoundingClientRect(), reach = r.width*REACH/100; let x = (e.clientX - r.left - r.width/2)/reach, y = (r.top + r.height/2 - e.clientY)/reach;
      const len = Math.hypot(x, y); if (len > 1){ x /= len; y /= len; }
      const f = Math.hypot(x, y)/(Math.max(Math.abs(x), Math.abs(y)) || 1), put = v => Math.max(0, Math.min(1, (v*f + 1)/2));
      values[kx] = put(x); values[ky] = put(y); paint(); changed(); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (finger !== null) return;
      if (e.timeStamp - last < 320){ values[kx] = first[kx]; values[ky] = first[ky]; last = 0; paint(); changed(); save(); return; }      // twice: back to the start
      last = e.timeStamp; finger = e.pointerId; try { pad.setPointerCapture(finger); } catch {} move(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === finger){ if (e.movementX || e.movementY) last = 0; move(e); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (e.pointerId === finger){ finger = null; save(); } });
    paint();
  }
}
