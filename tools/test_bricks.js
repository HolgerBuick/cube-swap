// Cube Swap as a part of the Baukasten, in a real browser: node tools/test_bricks.js   (needs Playwright; serves the folder itself, two pages at a time)
//   every part of js/parts.js is really in its picture · a tap names it and tells the Baukasten, in slice mode too · a thing with several pictures offers them all
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;      // SHOTS=folder: pictures to look at
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp'};
const FRAME = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{border:0;width:100%;height:100vh}</style><iframe></iframe><script>said=[];onmessage=e=>said.push(e.data);frames_=document.querySelector("iframe");frames_.src="/"+location.search+location.hash</script>';
// as on GitHub Pages: /baukasten/ is the neighbouring project (what all apps share)
const from = u => u.startsWith('/baukasten/') ? [path.join(ROOT, '../baukasten'), u.slice(10)] : [ROOT, u];
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/frame'){ res.writeHead(200, {'content-type':'text/html'}); return res.end(FRAME); }
  const [root, rest] = from(u);
  const f = path.join(root, rest.replace(/\/$/, '/index.html'));
  fs.readFile(f, (err, data) => { if (err || !f.startsWith(root + path.sep)){ res.writeHead(404); return res.end(); } res.writeHead(200, {'content-type':TYPES[path.extname(f)] || 'application/octet-stream'}); res.end(data); });
});
let failed = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (extra && !ok ? '  ' + extra : '')); if (!ok) failed++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`, map = JSON.parse(fs.readFileSync(path.join(ROOT, 'baukasten.json')));
  const {PARTS} = await import(path.join(ROOT, 'js/parts.js'));
  const browser = await chromium.launch({args:['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}), errors = [];
  const open = async hash => {
    const ctx = await browser.newContext({viewport:{width:390, height:700}, hasTouch:true, serviceWorkers:'block', locale:'de-DE'}); await ctx.addInitScript(() => localStorage.setItem('cubeswap-tour', '1'));
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => /No names/.test(m.text()) && errors.push(m.text()));
    await page.goto(url + 'frame#' + hash); await page.waitForFunction(() => frames_.contentWindow.__game); const f = page.frames()[1]; await ready(f); await f.evaluate(() => __game.endTour()); return {page, f, ctx};
  };
  const ready = f => f.waitForFunction(() => window.__game && !__game.pending && __game.puzzle && __game.root.visible, null, {timeout:60000});
  const choose = async (f, m) => { await f.selectOption('#motif', m); await f.waitForFunction(m => !__game.pending && __game.puzzle.m === m, m, {timeout:60000}); await ready(f); };
  const said = page => page.evaluate(() => said.filter(d => d && d.method === 'gewaehlt').map(d => d.params.id));
  // taps on the picture until one hits a part; gives the ids that were told
  const MIDDLE = [[195,330],[180,300],[215,350],[160,340],[230,300],[195,390],[195,270],[150,290],[240,380]], WIDE = [...MIDDLE, ...[280,100,320,60,350].flatMap(x => [330,230,430,180,500].map(y => [x, y]))];      // slid, a thin figure may have moved to a side
  const touchPart = async (page, f, points = MIDDLE) => { for (const [x, y] of points){ const n = (await said(page)).length; await page.touchscreen.tap(x, y); await page.waitForTimeout(250); const s = await said(page); if (s.length > n) return s.at(-1); } return null; };
  const names = Object.keys(PARTS), [,, K = 1, OF = 1] = process.argv, share = names.filter((_, i) => i % OF === K - 1), half = k => share.filter((_, i) => i % 2 === k);      // node tools/test_bricks.js 1 4 … 4 4: a quarter each
  const parts = async list => {
    const {page, f, ctx} = await open('');
    for (const m of list){
      await choose(f, m);
      const seen = await f.evaluate(() => { const L = __game.partGrid(); return L && [...new Set(L.data)]; });
      const lost = seen ? PARTS[m].filter((p, i) => !seen.includes(i + 1)).map(p => p.key) : ['no grid'];
      check(m + ': all ' + PARTS[m].length + ' parts are in the picture', !lost.length, lost.join());
      const scan = await f.$eval('#seethru', e => !e.hidden), before = await f.evaluate(() => __game.state.join());
      if (scan){ if (await f.isVisible('#partsbtn') && await f.isVisible('#parts')) await f.click('#partsbtn'); await f.click('#slicebtn'); }       // without the names: the slice mode alone is enough
      else { await f.evaluate(() => __game.solveNow()); if (await f.isVisible('#partsbtn') && !await f.isVisible('#parts')) await f.click('#partsbtn'); } await page.waitForTimeout(300);
      const id = await touchPart(page, f);
      check(m + ': a tap ' + (scan ? 'in slice mode ' : '') + 'tells the Baukasten', PARTS[m].some(p => p.bk === id), String(id));
      if (scan){ check(m + ': and swaps nothing', before === await f.evaluate(() => __game.state.join())); await f.click('#slicebtn'); }
      if (!scan){                                           // a surface slides through the cube too: what is seen there is what gets named
        await f.click('#slicebtn'); await f.evaluate(() => { __game.uSel.value = 0; __game.slice[0] = .17; __game.slice[1] = .11; __game.applySlice(); }); await f.waitForFunction(() => __game.sliceReady, null, {timeout:60000}); await page.waitForTimeout(300);      // the pieces are joined in the background
        const on = await f.evaluate(() => [__game.cubes.filter(c => c.userData.piece?.visible).length, __game.cubes.filter(c => c.userData.slide?.visible).length]);
        check(m + ': slid through the cube', !on[0] && on[1] > 0, on.join());
        const there = await touchPart(page, f, WIDE);
        check(m + ': a tap on the slid picture names a part', PARTS[m].some(p => p.bk === there), String(there));
        await f.click('#slicebtn'); await f.evaluate(() => { __game.slice.fill(0); __game.applySlice(); });
      }
      if (SHOTS) await page.screenshot({path:`${SHOTS}/b_${m}.png`});
    }
    const missing = await f.evaluate(() => [...__game.missing]); check('all names in German', !missing.length, missing.join()); await ctx.close();
  };
  const choice = async () => {
    // in the Baukasten the real scans come first, those where the part can be tapped before whole pictures
    const scans = new Set([...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/^ {2}(\w+): \{file:[^\n]*vol:true/gm)].map(x => x[1])), rank = e => scans.has(e.split(':')[0]) ? (e.includes(':') ? 2 : 1) : 0;
    const many = Object.keys(map).filter(id => map[id].length > 2 && map[id][0].includes(':')).slice(0, 2);
    for (const id of many){
      const {page, f, ctx} = await open(id), motifs = [...map[id]].sort((a, b) => rank(b) - rank(a)).map(e => e.split(':')[0]);
      const tiles = async () => { if (!await f.isVisible('#bklist')) await f.click('#bkname'); return f.$$eval('#bklist button', l => l.map(b => b.classList.contains('on'))); };
      check(id + ': the best picture first', await f.evaluate(() => __game.puzzle.m) === motifs[0]);
      check(id + ': all ' + motifs.length + ' pictures offered', (await tiles()).join() === motifs.map((_, i) => !i).join(), (await tiles()).join());
      check(id + ': its part is marked', !!await f.$('#parts .on'));
      if (SHOTS) await page.screenshot({path:`${SHOTS}/w_${id.split('/')[1]}.png`});
      await f.click('#bklist button:nth-child(2)'); await f.waitForFunction(m => __game.puzzle.m === m && !__game.pending, motifs[1], {timeout:60000}); await ready(f);
      check(id + ': the second one opens and the choice stays', (await tiles()).indexOf(true) === 1 && (await tiles()).length === motifs.length);
      await ctx.close();
    }
  };
  await Promise.all([parts(half(0)), parts(half(1)).then(() => +K === 1 && choice())]);
  check('no errors on the page', !errors.length, [...new Set(errors)].join(' | '));
  await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})();
