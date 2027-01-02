// Offline support + always up to date:
// the program is fetched fresh from the server (bypassing the browser's HTTP cache) and stored; offline the stored copy is used.
// The scans are big (about 75 MB) and hardly ever change: they have a cache of their own that survives program updates.
const CACHE = 'cube-swap-v62';
const SCANS = 'cube-swap-scans-1';            // raise the number when a file in models/ is REPLACED (new files need no change here)
const FILES = ['./', 'index.html', 'js/consts.js', 'js/motifs.js', 'js/mathmotifs.js', 'js/mathmotifs2.js', 'js/mathmotifs3.js', 'js/scenes.js', 'js/scenes2.js', 'js/scenes3.js', 'js/scenes4.js', 'js/living.js', 'js/live.js', 'js/relief.js', 'js/slide.js', 'js/slidejoin.js', 'js/slideworker.js', 'js/generate.js', 'js/genworker.js', 'js/scanmesh.js', 'js/puzzle.js', 'js/sound.js', 'js/i18n.js', 'js/facts.js', 'js/album.js', 'js/photo.js', 'style.css', 'js/volume.js', 'js/sticks.js', 'js/tour.js', 'js/albumui.js', 'js/pwa.js', 'js/baukasten.js', 'js/organ.js', 'js/partscan.js', 'js/gridmesh.js', 'js/parts.js', 'js/markcolour.js', 'js/bodies.js', 'baukasten.json', 'names.json', '/baukasten/aussehen.js', '/baukasten/menue.js', '/baukasten/drehen.js', '/baukasten/stand.js', 'vendor/three.module.min.js', 'manifest.webmanifest', 'icons/motifs.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const MODELS = ['models/ctchest.vol', 'models/ctchest.lab', 'models/ctpelvis.vol', 'models/ctpelvis.lab', 'models/ctspine.vol', 'models/ctspine.lab', 'models/ctknee.vol', 'models/ctknee.lab', 'models/mountains.dem', 'models/canyons.dem', 'models/dragon.bin', 'models/brain.bin', 'models/skull.bin', 'models/heart.bin', 'models/abdomen.bin', 'models/torso.bin', 'models/headct.bin', 'models/ctabdomen.vol', 'models/mrihead.vol', 'models/cthead.vol', 'models/mni.vol', 'models/mrit2.vol', 'models/visiblehuman.vol', 'models/iguana.vol', 'models/mrisurface.bin', 'models/mnibrain.bin', 'models/lungs.bin', 'models/kidneys.bin', 'models/eye.bin', 'models/mrihead.lab', 'models/mni.lab', 'models/heartparts.bin', 'models/brainparts.bin', 'models/skullparts.bin', 'models/digestion.bin', 'models/ribcage.bin', 'models/shoulder.bin', 'models/hands.bin', 'models/knee.bin', 'models/feet.bin', 'models/pelvis.bin', 'models/neckspine.bin', 'models/face.bin', 'models/ctbelly.vol', 'models/ctbelly.lab', 'models/ctabdomen.lab', 'models/cthead.lab', 'models/mrit2.lab',
  'models/arteries.body', 'models/veins.body', 'models/brainvessels.body', 'models/nerves.body', 'models/cranialnerves.body', 'models/brainnuclei.body', 'models/gyri.body', 'models/spinaltracts.body', 'models/lymph.body', 'models/throat.body', 'models/mouth.body', 'models/liver.body', 'models/bronchi.body', 'models/male.body', 'models/ear.body', 'models/eyesocket.body', 'models/skeleton.body', 'models/hipjoint.body', 'models/elbow.body', 'models/jaw.body', 'models/armmuscles.body', 'models/forearm.body', 'models/handmuscles.body', 'models/trunkmuscles.body', 'models/backmuscles.body', 'models/hipmuscles.body', 'models/thigh.body', 'models/lowerleg.body', 'models/footmuscles.body', 'models/womb.body', 'models/placenta.body', 'models/breast.body', 'models/lymphnode.body', 'models/kidneyinside.body', 'models/heartinside.body', 'models/prostate.body', 'models/larynx.body', 'models/pancreas.body', 'models/hemoglobin.body', 'models/antibody.body', 'models/nucleosome.body', 'models/ribosome.body', 'models/atpsynthase.body', 'models/respirasome.body', 'models/sodiumpump.body', 'models/protonpump.body', 'models/spike.body', 'models/flu.body', 'models/poliovirus.body', 'models/hivcapsid.body', 'models/gpcr.body', 'models/tcellreceptor.body', 'models/mac.body', 'models/trna.body', 'models/polymerase.body', 'models/nuclearpore.body', 'models/proteasome.body', 'models/chaperone.body', 'models/actomyosin.body', 'models/achreceptor.body', 'models/gabareceptor.body', 'models/potassiumchannel.body', 'models/aquaporin.body', 'models/connexon.body', 'models/cftr.body', 'models/glut1.body', 'models/insulin.body', 'models/insulinreceptor.body', 'models/growthhormone.body', 'models/p53.body', 'models/cox2.body', 'models/tau.body', 'models/fibrinogen.body', 'models/albumin.body', 'models/ferritin.body', 'models/collagen.body', 'models/myoglobin.body', 'models/doublehelix.body', 'models/cytochrome.body', 'models/transferrin.body', 'models/keratin.body', 'models/pelvicfloor.body', 'models/tonguemuscles.body', 'models/neckmovers.body', 'models/legplexus.body', 'models/meninges.body', 'models/coronaries.body', 'models/spineligaments.body', 'models/sternum.body', 'models/brainstemfront.body', 'models/thalamusnuclei.body'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = await caches.open('cube-swap-v6');                    // take over scans that are already on the device
    if (await old.match('js/scenes.js')){ const c = await caches.open(SCANS); for (const f of MODELS){ const r = await old.match(f); if (r && !(await c.match(f))) await c.put(f, r); } }
    for (const k of await caches.keys()) if (k.startsWith('cube-swap-') && k !== CACHE && k !== SCANS) await caches.delete(k);
    await self.clients.claim();
  })());
});
// the page asks for this (menu, or by itself in the installed app): store the scans that are still missing, one after the other
self.addEventListener('message', e => {
  if (e.data !== 'scans') return;
  const port = e.ports[0];
  e.waitUntil((async () => {
    const c = await caches.open(SCANS); let done = 0, failed = 0;
    for (const f of MODELS){
      try { if (!(await c.match(f))) await c.add(f); done++; } catch { failed++; }
      port?.postMessage({done, total:MODELS.length, failed, end:done + failed === MODELS.length});
    }
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/models/')){
    e.respondWith(caches.open(SCANS).then(async c => {
      const hit = await c.match(req, {ignoreSearch: true}); if (hit) return hit;
      const res = await fetch(req); if (res.ok) e.waitUntil(c.put(req, res.clone())); return res;
    }));
    return;
  }
  e.respondWith(
    fetch(req.url, {cache:'no-cache', credentials:'same-origin'}).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy))); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
