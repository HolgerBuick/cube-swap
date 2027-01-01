// Puzzle from the real parts: a body model is taken apart into the parts it knows (cerebellum, frontal lobe …), and each one is
// dragged to its place, as in HumanMed (src/puzzle.js there). A screen of its own with its own picture, the cube stays as it is.
// The loose part hangs on the camera: it does not turn when the body is turned. The places not yet filled show as a faint shape.
// With turned pieces a short tap on the loose part changes what the thumb does with it: move it, or turn it in all directions.
// A CT or MRI scan can show the scan itself in its parts, in the views of outside (button "Scan view", js/partscan.js).
// Two fingers stick to what they lie on, as with the cube (pinch, twist, slide): on the loose part they turn and drag it, elsewhere the body.
import * as THREE from '../vendor/three.module.min.js';
import { t } from './i18n.js';
import { partScan, showAs, labTexture } from './partscan.js';

const START = [.35, .18];          // first look: a little from the side and from above (angle round, angle up)
const rand = n => Math.random()*n | 0;
const shuffle = l => { for (let i=l.length-1;i>0;i--){ const j = rand(i+1); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// buf: counts, points, triangles, number of the part of every point (as in models/*.bin and unpackBody). One mesh per part, the whole
// body of size 1 about the middle.
// (a generator: one part at a time, so that loading can show them one after the other)
export function* takeApart(buf, rot, parts){
  const [nv, nf] = new Uint32Array(buf, 0, 2), P = new Float32Array(buf.slice(8, 8 + nv*12)), F = new Uint32Array(buf, 8 + nv*12, nf*3), ids = new Uint8Array(buf, 8 + nv*12 + nf*12, nv);
  const all = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3));
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));
  all.applyMatrix4(turn); all.computeBoundingBox();
  const size = all.boundingBox.getSize(new THREE.Vector3()), mid = all.boundingBox.getCenter(new THREE.Vector3()), k = 1/Math.max(size.x, size.y, size.z); all.center(); all.scale(k, k, k);
  // back from a point of a part to the scan it was made from (the middle of the scan is 0, its width 1)
  const back = turn.clone().invert().multiply(new THREE.Matrix4().makeTranslation(mid.x, mid.y, mid.z)).multiply(new THREE.Matrix4().makeScale(1/k, 1/k, 1/k));
  const tris = parts.map(() => []);
  for (let i=0;i<nf*3;i+=3){ const l = tris[ids[F[i]] - 1]; if (l) l.push(F[i], F[i+1], F[i+2]); }
  const total = tris.filter(l => l.length).length;
  for (const [n, p] of parts.entries()){
    if (!tris[n].length) continue;
    const now = new Map(), pos = [], index = tris[n].map(v => { let m = now.get(v); if (m === undefined){ now.set(v, m = now.size); pos.push(P[v*3], P[v*3+1], P[v*3+2]); } return m; });
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingBox();
    const home = g.boundingBox.getCenter(new THREE.Vector3()), ext = g.boundingBox.getSize(new THREE.Vector3()); g.translate(-home.x, -home.y, -home.z);
    const toUVW = new THREE.Matrix4().makeTranslation(.5, .5, .5).multiply(back).multiply(new THREE.Matrix4().makeTranslation(home.x, home.y, home.z));
    yield {key:p.key, name:p.name, number:n + 1, toUVW, color:new THREE.Color().setRGB(...p.color, THREE.SRGBColorSpace), geo:g, home, mass:Math.max(ext.x, ext.y, ext.z*.6, .02), total};
  }
}

// models: [{id, name}] · load(id, report): {buf, rot, parts, credit} · first: the model to start with
// report(how far 0..1, what is being done, piece): piece = {P, F, rot, color} of a part that has just been worked out
// A CT or MRI scan also gives {win, grid:{n, data}, volume: () => promise of the scan as a texture}
// views: the scan views of outside, {names, own, mode, choose(k, change), enter(id), leave()}
export function initOrgan({models, load, views}){
  const el = document.createElement('div'); el.id = 'organ'; el.hidden = true; el.dataset.hbZurueck = '#oclose';
  el.innerHTML = `<canvas></canvas>
    <div id="ohead"><select id="omodel" aria-label="${t('Model')}"></select><button type="button" id="oclose" class="hb-zu" aria-label="${t('Close')}">✕</button>
      <div id="oinfo"><b id="oname" aria-live="polite"></b><span id="ocount"></span></div>
      <div id="oload" role="status" hidden><div id="oline" role="progressbar" aria-label="${t('Loading …')}" aria-valuemin="0" aria-valuemax="100"><i></i></div><span id="owhat"></span></div></div>
    <div id="ospin" hidden><svg viewBox="-50 -50 100 100"><circle r="40"/><path d="M-6-46L4-40-6-34M6 46L-4 40 6 34M-46 6L-40-4-34 6M46-6L40 4 34-6"/></svg></div>
    <div id="oteach" role="status" hidden><p>${t('Tap the part briefly: then your thumb turns it in all directions. Tap it again to move it.')}</p><button type="button" id="oteachok">${t('Got it')}</button></div>
    <div id="osee" role="group" aria-label="${t('Scan view')}" hidden></div>
    <div id="ofoot"><div id="obar">
      <button type="button" id="oview" aria-expanded="false" hidden>${t('Scan view')}</button>
      <button type="button" id="ohint">${t('Hint')}</button><button type="button" id="olater">${t('Later')}</button><button type="button" id="oput">${t('Put in')}</button>
      <button type="button" id="ohard" aria-pressed="false">${t('Turned pieces')}</button><button type="button" id="onew">${t('Start over')}</button>
    </div><div id="ocredit"></div></div>`;
  document.body.append(el);
  const q = id => el.querySelector('#' + id), canvas = el.querySelector('canvas');
  for (const m of models) q('omodel').append(new Option(m.name, m.id));

  let renderer = null, camera, scene, body, ghost, shadow, hand, build, parts = [], sel = null, drag = null, model = null, wanted = 0, hard = false;
  let turning = false, taught = false;          // turning: the thumb turns the loose part instead of moving it
  try { taught = !!localStorage.getItem('cubeswap-parts-turnhint'); } catch {}
  const view = {yaw:START[0], pitch:START[1], dist:3, fit:3, roll:0, x:0, y:0};     // roll: leant over with two fingers; x, y: slid aside (to the right, down)
  try { hard = localStorage.getItem('cubeswap-parts-hard') === '1'; } catch {}
  // scan: what this model has of its scan; shown: the scan is shown instead of the colours of the parts; tex: the two textures
  let scan = null, shown = false, tex = null, fetching = false;

  function setup(){
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({canvas, antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0x0b0f1a);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(35, 1, .01, 50);
    scene.add(camera, new THREE.HemisphereLight(0xe2ecff, 0x8a7a6a, 1.4));
    const sun = new THREE.DirectionalLight(0xfff6ea, 1.8); sun.position.set(1, 1.5, 2); camera.add(sun);                // the light comes along with the eye
    body = new THREE.Group(); ghost = new THREE.Group(); shadow = new THREE.Group(); hand = new THREE.Group(); build = new THREE.Group(); scene.add(ghost, body, shadow, build); camera.add(hand);
  }
  let queued = false;
  function draw(){ if (queued || el.hidden || !renderer) return; queued = true; requestAnimationFrame(() => { queued = false; if (!el.hidden){ renderer.render(scene, camera); ring(); } }); }
  // the ring round the loose part shows that it is being turned
  function ring(){ const r = q('ospin'); r.hidden = !turning || !sel?.loose; if (r.hidden) return; r.classList.toggle('ok', isStraight(sel)); const s = looseAt(), o = el.getBoundingClientRect(); r.style.left = s.x - o.left + 'px'; r.style.top = s.y - o.top + 'px'; }
  function look(){
    const {yaw, pitch, dist} = view;
    camera.position.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist); camera.lookAt(0, 0, 0); camera.rotateZ(view.roll); camera.translateX(-view.x); camera.translateY(view.y); camera.updateMatrixWorld();
    if (sel?.loose && !hard) sel.loose.quaternion.copy(straight());                 // without the turned pieces it is always held like its place
    hold(); draw();
  }
  function resize(){
    if (el.hidden || !renderer) return;
    const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w/h; camera.updateProjectionMatrix();
    // the whole body fits, with room below for the loose part
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), near = view.dist/view.fit;
    view.fit = Math.max(1.15/(2*tan)*1.7, 1.2/(2*tan*camera.aspect)) + .3; view.dist = view.fit*near; look();
  }
  addEventListener('resize', resize);

  /* ---------- the loose part ---------- */
  // It hangs close before the camera (never hidden inside the body) and has a zoom of its own: zooming the body leaves it as it is. At first
  // it looks as large as in the whole view (tiny ones larger); after that only the player changes its size, never moving or turning it.
  function hold(){
    const p = sel; if (!p?.loose) return;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), near = .4, H = canvas.clientHeight || 1;
    const px = Math.max(1, p.mass*H/(2*view.fit*tan)), rest = Math.min(Math.max(1, 90/px), H*.24/px)*p.zoom/view.fit;
    hand.position.set(p.at.x*near*tan*camera.aspect, p.at.y*near*tan, -near); hand.scale.setScalar(rest*near); hand.updateMatrixWorld(true);
  }
  // a part turned like its place in the body: it hangs on the camera, so that is the view turned back
  const straight = () => camera.quaternion.clone().invert();
  const isStraight = p => camera.quaternion.clone().multiply(p.loose.quaternion).angleTo(new THREE.Quaternion()) < .9;          // about 50 degrees: by hand nobody hits it closer
  const solid = p => { const m = new THREE.Mesh(p.geo, new THREE.MeshStandardMaterial({color:p.color, roughness:.6, side:THREE.DoubleSide})); m.userData.of = p; dress(m); return m; };
  // with the scan the coloured skin is not drawn (it is still what a finger hits), the scan hangs in it
  function dress(mesh){
    const p = mesh.userData.of, on = shown && !!tex;
    mesh.material.visible = !on;
    if (on && !p.vox) p.vox = partScan({geo:p.geo, toUVW:p.toUVW, part:p.number, vol:tex.vol, lab:tex.lab, win:scan.win});
    if (!on){ mesh.clear(); return; }
    if (!mesh.children.length) mesh.add(new THREE.Mesh());
    showAs(mesh.children[0], p.vox, views.mode, views.own);
  }
  const redraw = () => { for (const group of [body, hand]) for (const m of group?.children || []) dress(m); draw(); };
  async function see(k, change){
    q('osee').hidden = true; q('oview').setAttribute('aria-expanded', false);
    if (k < 0){ shown = false; views.choose(null); redraw(); return; }
    shown = true; views.choose(k, change);
    if (!tex && !fetching){
      const mine = wanted; fetching = true; say(t('Loading scan'));
      try { const vol = await scan.volume(); if (mine === wanted && !el.hidden) tex = {vol, lab:labTexture(scan.grid)}; }
      catch (err){ console.warn('Parts puzzle', err); if (mine === wanted){ shown = false; say(t('Could not load. Is there a connection?')); } }
      fetching = false;
    }
    redraw();
  }
  function paintViews(open){
    q('osee').hidden = !open; q('oview').setAttribute('aria-expanded', open); if (!open) return;
    const mk = (text, k, change) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => see(k, change); return b; };
    const on = (b, yes) => { b.classList.toggle('on', yes); b.setAttribute('aria-pressed', yes); return b; };
    q('osee').replaceChildren(on(mk(t('Part colours'), -1), !shown), ...views.names.map((v, k) => {
      const b = on(mk(t(v), k), shown && k === views.mode); if (k !== views.own) return b;
      const row = document.createElement('div'); row.append(b, mk(t('Change'), k, true)); return row;
    }));
  }

  const veil = (p, color, opacity, front) => { const m = new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({color, transparent:true, opacity, depthWrite:false, depthTest:!front, side:THREE.FrontSide})); m.position.copy(p.home); if (front) m.renderOrder = 5; return m; };
  const drop = group => { for (const m of [...group.children]){ m.clear(); m.material.dispose(); group.remove(m); } };
  function showShadow(p){ drop(shadow); if (p) shadow.add(veil(p, 0x4fd1c5, .35, true)); draw(); }
  // while the part is being turned, its place shows how it has to lie: shaded, so that the shape can be told apart, and before everything
  function guide(){
    if (!turning || !sel?.loose) return showShadow(null);
    drop(shadow);
    const m = new THREE.Mesh(sel.geo, new THREE.MeshStandardMaterial({color:sel.color, roughness:.6, transparent:true, opacity:.6}));
    m.position.copy(sel.home); m.renderOrder = 5; m.onBeforeRender = r => r.clearDepth(); shadow.add(m); draw();
  }
  function place(p){ p.done = true; p.mesh = solid(p); p.mesh.position.copy(p.home); p.mesh.userData.part = p; body.add(p.mesh); ghost.remove(p.ghost); }
  function take(p){
    drop(hand); showShadow(null); if (sel) sel.loose = null; sel = p; turning = false;
    if (p){
      p.loose = solid(p); p.at = new THREE.Vector2(0, -.47); p.zoom = 1; hand.add(p.loose);
      // without the turned pieces it is held as seen from the front
      if (hard) p.loose.quaternion.setFromAxisAngle(new THREE.Vector3().setComponent(rand(3), 1), (1 + rand(3))*Math.PI/2); else p.loose.quaternion.copy(straight());
      hold();
    }
    paint();
  }
  const next = () => take(parts.find(p => !p.done && p !== sel) || (sel && !sel.done ? sel : null));
  function paint(said){
    const done = parts.filter(p => p.done).length;
    q('ocount').textContent = parts.length ? `${done} / ${parts.length}` : '';
    q('oname').textContent = said || (sel ? t(sel.name) : parts.length ? t('Done! Every part is in its place.') : '');
    for (const id of ['ohint', 'olater', 'oput']) q(id).hidden = !sel;
    for (const id of ['ohard', 'onew']) q(id).hidden = !parts.length;
    if (!sel || !hard) q('oteach').hidden = true;
    q('olater').disabled = parts.length - done < 2; q('ohard').setAttribute('aria-pressed', hard);
    draw();
  }
  let sayTimer = 0;
  const say = text => { paint(text); clearTimeout(sayTimer); sayTimer = setTimeout(() => paint(), 1600); };
  function putIn(){
    const p = sel; if (!p) return;
    drop(hand); showShadow(null); p.loose = null; sel = null; turning = false; place(p); next(); say('✓ ' + t(p.name));
  }
  function restart(){
    drop(body); drop(ghost); drop(hand); drop(shadow); sel = drag = null;
    shuffle(parts);
    for (const p of parts){ p.done = false; p.loose = null; p.ghost = veil(p, 0x9fb6d8, .09, false); ghost.add(p.ghost); }
    if (parts.length) next(); else paint();
  }
  const unbuild = () => { if (build) for (const m of [...build.children]){ m.geometry.dispose(); m.material.dispose(); build.remove(m); } };
  const clear = () => {
    unbuild(); drop(body || {children:[]}); if (renderer){ drop(ghost); drop(hand); drop(shadow); }
    for (const p of parts){ p.geo.dispose(); p.vox?.dispose(); }
    tex?.lab.dispose(); tex = scan = null; fetching = false; q('oview').hidden = true; q('osee').hidden = true; parts = []; sel = drag = null; };
  /* ---------- loading: a bar, under it the name of the part being worked out, and the parts appear one by one ---------- */
  let far = 0;
  function progress(f, what){
    if (f !== null) far = Math.max(far, f);
    q('oload').hidden = false; q('oline').firstChild.style.width = far*100 + '%'; q('oline').setAttribute('aria-valuenow', Math.round(far*100));
    if (what) q('owhat').textContent = what;
  }
  // a part that has just been worked out: shown at once, as it comes (the finished ones take its place)
  function preview({P, F, rot, color}){
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(F, 1));
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.computeVertexNormals();
    build.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...color, THREE.SRGBColorSpace), roughness:.6, side:THREE.DoubleSide}))); draw();
  }
  const painted = () => new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 120); });     // (a hidden page paints nothing)
  async function choose(id){
    const mine = ++wanted; model = id; q('omodel').value = id; clear(); q('ocredit').innerHTML = ''; paint(' ');
    view.yaw = START[0]; view.pitch = START[1]; view.dist = view.fit; view.roll = view.x = view.y = 0; look();
    views.enter(id);
    far = 0; q('owhat').textContent = ''; progress(0, t('Loading scan'));
    const stale = () => mine !== wanted || el.hidden;
    let got;
    try { got = await load(id, (f, what, piece) => { if (stale()) return; progress(f, what); if (piece) preview(piece); }); }
    catch (err){ console.warn('Parts puzzle', err); if (!stale()){ q('oload').hidden = true; paint(t('Could not load. Is there a connection?')); } return; }
    if (stale()) return;
    const made = [], shown = build.children.length > 0, from = far;
    for (const p of takeApart(got.buf, got.rot, got.parts)){
      made.push(p);
      progress(from + (1 - from)*made.length/p.total, shown ? t('Putting together') : t('Working out: {name}', {name:t(p.name)}));
      if (!shown){ const m = solid(p); m.geometry = p.geo.clone(); m.position.copy(p.home); build.add(m); draw(); await painted(); if (stale()){ for (const o of made) o.geo.dispose(); return; } }
    }
    parts = made; unbuild(); q('oload').hidden = true; q('ocredit').innerHTML = got.credit;
    scan = got.volume ? got : null; q('oview').hidden = !scan;
    restart(); say(t('Drag the part to its place.'));
    if (scan && shown) see(views.mode);
  }

  /* ---------- turning the loose part: it rolls under the thumb, like a ball ---------- */
  function roll(dx, dy){
    const d = Math.hypot(dx, dy); if (d) sel.loose.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dy/d, dx/d, 0), d*.012));
  }
  // nobody hits the exact angle by hand: close enough, and it clicks straight (and goes in, if it already lies on its place)
  function settle(reach){
    if (!isStraight(sel)) return;
    sel.loose.quaternion.copy(straight()); navigator.vibrate?.(15);
    const a = looseAt(), b = onScreen(sel.home.clone());
    if (Math.hypot(a.x - b.x, a.y - b.y) < reach) putIn(); else say(t('Turned right ✓ Tap it, then drag it to its place.'));
  }
  // said once, when the part is touched for the first time
  function teach(){ taught = true; q('oteach').hidden = false; try { localStorage.setItem('cubeswap-parts-turnhint', '1'); } catch {} }

  /* ---------- fingers and mouse: drag or turn the loose part, turn the body; two: pinch, twist, slide ---------- */
  const ray = new THREE.Raycaster(), fingers = new Map();
  let two = null, spent = false, tap = null;      // two: what two fingers are doing; spent: a finger left over from the loose part does nothing more
  const ndc = (x, y) => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((x - r.left)/r.width*2 - 1, 1 - (y - r.top)/r.height*2); };
  const onScreen = v => { const r = canvas.getBoundingClientRect(), s = v.clone().project(camera); return {x:r.left + (s.x+1)/2*r.width, y:r.top + (1-s.y)/2*r.height}; };
  const looseAt = () => { hold(); return onScreen(hand.getWorldPosition(new THREE.Vector3())); };
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (fingers.size === 2){ tap = null; startTwo(); return; }
    if (fingers.size > 2) return;
    tap = {x:e.clientX, y:e.clientY};
    if (!sel) return;
    if (!onLoose(e.clientX, e.clientY)) return;
    const s = looseAt();
    drag = {id:e.pointerId, dx:s.x - e.clientX, dy:s.y - e.clientY, reach:e.pointerType === 'mouse' ? 28 : 40, x:e.clientX, y:e.clientY, moved:false, fresh:hard && !taught};
    if (!hard) showShadow(sel); else if (!taught) teach();
  });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6) tap = null;
    if (fingers.size > 1){ if (two && !two.queued){ two.queued = true; requestAnimationFrame(twoStep); } return; }
    if (spent) return;
    if (drag && e.pointerId === drag.id){
      // a thumb rolls a little while tapping: with turned pieces that is still a tap
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (hard ? 8 : 4)){ drag.moved = true; if (turning) return; }
      if (drag.moved){ if (turning) roll(dx, dy); else { sel.at = ndc(e.clientX + drag.dx, e.clientY + drag.dy); hold(); } draw(); }
      return;
    }
    const c = Math.cos(view.roll), n = Math.sin(view.roll);                         // leant over: still the way the finger goes
    view.yaw -= (dx*c + dy*n)*.008; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch + (dy*c - dx*n)*.008));
    look();
  });
  const release = e => {
    if (two && fingers.size === 2 && fingers.has(e.pointerId)) endTwo(e.type === 'pointerup');
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) spent = false;
    if (drag && e.pointerId === drag.id){
      const {moved, reach, fresh} = drag; drag = null; hold();
      if (!moved && hard && e.type === 'pointerup'){ turning = !turning; if (!fresh) q('oteach').hidden = true; say(t(turning ? 'Turn it with your thumb' : 'Drag the part to its place.')); }
      else if (moved && turning) settle(reach);
      else if (moved && e.type === 'pointerup'){
        const a = looseAt(), b = onScreen(sel.home.clone());
        if (Math.hypot(a.x - b.x, a.y - b.y) < reach){ if (!hard || isStraight(sel)) putIn(); else say(t('Right place, but still turned.')); }
      }
      guide();
    } else if (tap && e.type === 'pointerup'){               // a tap on a part that is already in says its name
      ray.setFromCamera(ndc(e.clientX, e.clientY), camera); const hit = ray.intersectObjects(body.children)[0];
      if (hit) say(t(hit.object.userData.part.name));
    }
    tap = null;
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  // the loose part under this point? (turning: anywhere in the ring)
  function onLoose(x, y){
    if (!sel?.loose) return false;
    const s = looseAt(); ray.setFromCamera(ndc(x, y), camera);
    return ray.intersectObject(sel.loose).length > 0 || Math.hypot(s.x - x, s.y - y) <= (turning ? 70 : 44);
  }
  /* ---------- two fingers: pinch = zoom, twist = roll, slide = move, all at the same time, like looking at the cube ---------- */
  const between = () => { const [a, b] = [...fingers.values()]; return {a, b, d:Math.max(10, Math.hypot(a.x-b.x, a.y-b.y)), ang:Math.atan2(b.y-a.y, b.x-a.x), x:(a.x+b.x)/2, y:(a.y+b.y)/2}; };
  function startTwo(){
    if (drag){ drag = null; guide(); hold(); }
    const m = between(), part = [m, m.a, m.b].some(p => onLoose(p.x, p.y));
    for (const f of [m.a, m.b]){ f.x0 = f.x; f.y0 = f.y; }
    two = {part, d:m.d, ang:m.ang, x:m.x, y:m.y, going:false, zoom:false, roll:false, moved:false, turned:false, queued:false};
  }
  // once per frame: the browser reports the two fingers one after the other
  function twoStep(){
    if (!two || fingers.size !== 2) return;
    two.queued = false;
    const m = between(), wrap = d => d - Math.round(d/(2*Math.PI))*2*Math.PI;
    if (!two.going){                                      // wait until both have moved, or one clearly: nothing happens by resting two fingers
      const wa = Math.hypot(m.a.x-m.a.x0, m.a.y-m.a.y0), wb = Math.hypot(m.b.x-m.b.x0, m.b.y-m.b.y0);
      if (Math.min(wa, wb) < 3 && Math.max(wa, wb) < 28) return;
      two.going = true;
    }
    // zoom and roll join in as soon as they are clearly meant (so a plain slide does not wobble)
    if (!two.zoom && Math.abs(m.d - two.d) > Math.max(14, two.d*.1)){ two.zoom = true; two.d = m.d; }
    if (!two.roll && Math.abs(wrap(m.ang - two.ang)) > .14 && Math.abs(wrap(m.ang - two.ang))*m.d/2 > 10){ two.roll = true; two.ang = m.ang; }
    const turn = two.roll ? wrap(m.ang - two.ang) : 0, was = view.dist;
    if (two.zoom && !two.part) view.dist = clampDist(view.dist*two.d/m.d);
    if (two.part && sel?.loose){
      if (two.zoom) grow(m.d/two.d);
      if (turn && hard){ sel.loose.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -turn)); two.turned = true; }
      const r = canvas.getBoundingClientRect(), dx = m.x - two.x, dy = m.y - two.y;
      if (!two.moved && Math.hypot(dx, dy) > 8) two.moved = true;
      if (two.moved){ sel.at.x += dx/r.width*2; sel.at.y -= dy/r.height*2; }
    }
    if (two.part){ if (two.moved){ two.x = m.x; two.y = m.y; } }
    else {                                                 // the body sticks to the fingers like a map
      const r = canvas.getBoundingClientRect(), unit = d => 2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/r.height;
      const ox = r.left + r.width/2, oy = r.top + r.height/2, k = was/view.dist, c = Math.cos(turn), n = Math.sin(turn);
      const px = view.x/unit(was) - (two.x - ox), py = view.y/unit(was) - (two.y - oy), keep = v => Math.max(-1.2, Math.min(1.2, v));
      view.x = keep((m.x - ox + (px*c - py*n)*k)*unit(view.dist)); view.y = keep((m.y - oy + (px*n + py*c)*k)*unit(view.dist));
      view.roll = wrap(view.roll + turn); two.x = m.x; two.y = m.y;
    }
    if (two.zoom) two.d = m.d;
    if (two.roll) two.ang = m.ang;
    look();
  }
  function endTwo(up){
    const {part, moved, turned} = two; two = null;
    if (!part) return;
    spent = true; hold();
    if (sel?.loose && (moved || turned)){
      if (turning) settle(40);
      else if (up){
        const a = looseAt(), b = onScreen(sel.home.clone());
        if (Math.hypot(a.x - b.x, a.y - b.y) < 40){ if (!hard || isStraight(sel)) putIn(); else say(t('Right place, but still turned.')); }
      }
    }
    draw();
  }
  const clampDist = d => Math.max(view.fit*.35, Math.min(view.fit*1.6, d));
  const grow = f => { sel.zoom = Math.max(.4, Math.min(4, sel.zoom*f)); };
  const zoom = f => { view.dist = clampDist(view.dist*f); look(); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(e.deltaY*.0012); if (onLoose(e.clientX, e.clientY)){ grow(1/f); hold(); draw(); } else zoom(f); }, {passive:false});

  q('oview').onclick = () => paintViews(q('osee').hidden);
  el.addEventListener('pointerdown', e => { if (!q('osee').hidden && !q('osee').contains(e.target) && !q('oview').contains(e.target)) paintViews(false); });
  q('omodel').onchange = e => choose(e.target.value);
  q('ohint').onclick = () => { const p = sel; if (!p) return; showShadow(p); setTimeout(() => { if (!drag && sel === p) guide(); }, 1800); };
  q('olater').onclick = () => { if (!sel) return; parts.push(...parts.splice(parts.indexOf(sel), 1)); next(); };
  q('oput').onclick = putIn;
  q('ohard').onclick = () => { hard = !hard; try { localStorage.setItem('cubeswap-parts-hard', hard ? '1' : '0'); } catch {} if (sel) take(sel); else paint(); };
  q('onew').onclick = restart;
  q('oteachok').onclick = () => { q('oteach').hidden = true; };
  const close = () => { wanted++; el.hidden = true; views.leave(); clear(); q('oload').hidden = true; model = null; fingers.clear(); two = null; spent = false; };
  q('oclose').onclick = close;
  // the keys of the cube are not meant for this screen
  addEventListener('keydown', e => { if (el.hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') close(); }, true);

  return {
    redraw, get scanShown(){ return shown && !!scan; },
    open(id){ el.hidden = false; setup(); resize(); choose(models.some(m => m.id === id) ? id : models.some(m => m.id === 'brainparts') ? 'brainparts' : models[0].id); },
    close, get isOpen(){ return !el.hidden; }, get turning(){ return turning; }, get parts(){ return parts; }, get sel(){ return sel; }, get model(){ return model; }, view, looseAt, onScreen,
    turnStraight(){ sel?.loose.quaternion.copy(straight()); draw(); },          // for the tests
  };
}
