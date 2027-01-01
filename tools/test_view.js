// Only looking (no game) and the list of the parts, in a real browser: node tools/test_view.js   (needs Playwright; serves the folder itself; SHOTS=folder: pictures to look at)
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS, TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp'};
const FRAME = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{border:0;width:100%;height:100vh}</style><iframe></iframe><script>said=[];onmessage=e=>said.push(e.data);frames_=document.querySelector("iframe");frames_.src="/"+location.hash</script>';
// as on GitHub Pages: /baukasten/ is the neighbouring project (what all apps share)
const from = u => u.startsWith('/baukasten/') ? [path.join(ROOT, '../baukasten'), u.slice(10)] : [ROOT, u];
const server = http.createServer((q, a) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/frame'){ a.writeHead(200, {'content-type':'text/html'}); return a.end(FRAME); }
  const [root, rest] = from(u);
  const f = path.join(root, rest.replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e || !f.startsWith(root + path.sep)){ a.writeHead(404); return a.end(); } a.writeHead(200, {'content-type':TYPES[path.extname(f)] || 'application/octet-stream'}); a.end(d); }); });
let failed = 0; const check = (n, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : '  ' + x)); if (!ok) failed++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({args:['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}), errors = [];
  const ready = f => f.waitForFunction(() => window.__game && !__game.pending && __game.puzzle && __game.root.visible, null, {timeout:60000});
  const shot = (p, n) => SHOTS && p.screenshot({path:`${SHOTS}/v_${n}.png`});
  const open = async (address, init = () => {}, size = {width:390, height:700}) => { const ctx = await browser.newContext({viewport:size, hasTouch:true, serviceWorkers:'block', locale:'de-DE'}); await ctx.addInitScript(() => localStorage.setItem('cubeswap-tour', '1')); await ctx.addInitScript(init);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept()); await page.goto(url + address); if (address.startsWith('frame')) await page.waitForFunction(() => frames_.contentWindow.__game); const f = page.frames().at(-1); await ready(f); return {ctx, page, f}; };
  const sorted = f => f.evaluate(() => __game.state.every((c, s) => c === s) && !__game.V.intro), sel = f => f.evaluate(() => __game.uSel.value);
  const cube = async f => { if (await f.isVisible('#pick')) await f.click('#pickcube'); };     // a thing with real parts asks which puzzle
  const GAME = ['#undo', '#hint', '#solvebtn', '#pvbox', '#partsbtn'];
  const inside = async () => {
    const {ctx, page, f} = await open('frame#nervous-system/brain');
    check('asked for by the Konsole: a real scan that has it comes first', await f.evaluate(() => __game.puzzle.m === 'cthead' && __game.uSel.value > 0), await f.evaluate(() => __game.puzzle.m));
    await f.selectOption('#motif', 'brainparts'); await f.waitForFunction(() => __game.puzzle.m === 'brainparts' && !__game.pending, null, {timeout:60000});
    check('in the Konsole: nothing mixed, nothing flies in', await sorted(f) && await f.evaluate(() => __game.viewing));
    for (const b of GAME) check('no ' + b, !await f.isVisible(b));
    check('the names wait in one button', await f.isVisible('#partsname') && !await f.isVisible('#partslist')); await page.waitForTimeout(400); await shot(page, 'start');
    await f.click('#partsname'); const box = await f.locator('#partslist').boundingBox(); check('the list stays on the screen', box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 700, JSON.stringify(box)); await shot(page, 'list');
    await f.click('#partslist [data-key=cerebellum]'); check('a name marks its part and folds the list', await sel(f) > 0 && !await f.isVisible('#partslist'));
    await page.waitForTimeout(400); await shot(page, 'picked'); check('the Konsole is told', await page.evaluate(() => said.some(d => d.method === 'gewaehlt' && d.params.id === 'nervous-system/cerebellum')));
    await f.click('.allback'); check('"Unselect" ends it', await sel(f) === 0);
    await f.click('#partsrow button'); await f.click('#partslist button:nth-child(4)'); const k = await sel(f); await f.click('#partsrow .step:last-of-type, #partsrow .step >> nth=1'); check('the arrow goes to the next part', await sel(f) === k + 1);
    await page.touchscreen.tap(12, 600); await page.waitForTimeout(200); check('a tap beside the picture: the mark stays, it counts for all apps', await sel(f) > 0);
    await f.click('.allback'); await page.waitForTimeout(900);
    await page.touchscreen.tap(195, 345); await page.waitForTimeout(200); const a = await sel(f); await page.touchscreen.tap(195, 345); await page.waitForTimeout(200); check('a part tapped twice: all in colour', a > 0 && await sel(f) === 0, a);
    check('tapping swaps nothing', await sorted(f));
    await f.click('#glassmode'); await page.waitForTimeout(600); check('looking in glass: one outer cube, not 27', await f.evaluate(() => __game.shell.visible)); await f.click('#glassmode');
    await f.click('#ballbtn'); await page.waitForTimeout(400); check('sphere mode: a ball around the picture, no cube', await f.evaluate(() => __game.planeOn && __game.ball.visible && !__game.shell.visible && __game.ballR > .5)); check('sphere mode cuts on the surface of the ball, not along a plane', await f.evaluate(() => __game.cutZ.value === 1e9 && Math.abs(__game.cutBall.value.w - __game.ball.scale.x) < 1e-6 && __game.ball.scale.x < __game.ballR)); await f.evaluate(() => __game.setDepth(.7)); await page.waitForTimeout(200); check('the slider shrinks the ball', await f.evaluate(() => Math.abs(__game.ball.scale.x - __game.ballR*.3) < 1e-6)); check('for the ball, up is big', await f.evaluate(() => document.getElementById('depthrange').value === '300')); await shot(page, 'ball');
    check('the first time the tap is explained', await f.isVisible('#ballhint') && !await f.evaluate(() => __game.globe.visible)); await shot(page, 'ball_hint');
    const tapBall = async () => { const [x, y] = await f.evaluate(() => { const p = __game.ball.getWorldPosition(__game.ball.position.clone()).project(__game.camera), r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (p.x+1)/2*r.width, r.top + (1-p.y)/2*r.height]; }); await page.touchscreen.tap(x, y); await page.waitForTimeout(2500); };
    const drag = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x+dx, y+dy, {steps:6}); await page.mouse.up(); await page.waitForTimeout(1500); };
    const quat = () => f.evaluate(() => __game.root.quaternion.toArray().join()), middle = () => f.evaluate(() => __game.ball.getWorldPosition(__game.ball.position.clone()).length());
    await tapBall(); check('a tap on the ball: move it, the cube and the globe are seen', await f.evaluate(() => __game.ballMove && __game.globe.visible && __game.shell.visible) && !await f.isVisible('#ballhint')); check('a tap marks no part', await sel(f) === 0);
    const q0 = await quat(); await drag(195 + 85, 345, 25, 30); check('beside the ball, on the cube: a drag turns the cube, the ball stays in it', await quat() !== q0 && await f.evaluate(() => __game.ballPos.length() === 0));
    for (let i = 0, p = ''; i < 40 && p !== await quat(); i++){ p = await quat(); await page.waitForTimeout(250); }      // the cube spins out
    const q = await quat(); await drag(195, 345, 60, -45);
    check('what is outside the ball shows faintly, the cut stays', await f.evaluate(() => __game.cutBall.value.w < 1e8 && __game.ball.visible));
    check('a drag moves the ball, not the cube', await f.evaluate(() => __game.ballPos.length() > .1 && Math.abs(__game.ball.scale.x - __game.ballR*.3) < 1e-6) && (await quat()).split(',').every((v, i) => Math.abs(v - q.split(',')[i]) < 1e-9)); check('the cut is where the ball is', await f.evaluate(() => __game.cutBall.value.x > .1 && __game.root.position.length() < .01)); await shot(page, 'moved'); check('moving: far enough away for the cube', await f.evaluate(() => __game.dist > __game.camera.userMin*1.05), await f.evaluate(() => __game.dist));
    await tapBall(); check('another tap: turn again, no cube, no globe, the ball in the middle', await f.evaluate(() => !__game.ballMove && !__game.globe.visible && !__game.shell.visible) && await middle() < .01, await middle()); await shot(page, 'turn');
    const q2 = await quat(); await drag(120, 250, 130, 120); check('the ball turns about its own middle', await quat() !== q2 && await middle() < .01, await middle()); check('no layer pulled, no button to put together', !await f.isVisible('#packbtn') && await f.evaluate(() => __game.SOFF.every(o => !o.length())));
    await f.click('#slicereset'); await page.waitForTimeout(1500); check('reset: back to the middle', await f.evaluate(() => __game.ballPos.length() === 0 && __game.root.position.length() < .01)); await f.evaluate(() => __game.setDepth(.7)); await f.click('#ballbtn'); await page.waitForTimeout(400); check('sphere mode off', !await f.evaluate(() => __game.planeOn || __game.ball.visible));
    await f.click('#planebtn'); check('cut mode: a slider on the side', await f.evaluate(() => __game.planeOn) && await f.isVisible('#depthrange'));
    check('cut mode: the cube in the middle', await f.evaluate(() => __game.root.position.lengthSq() < .01 && __game.dist === __game.camera.userMin));
    await f.evaluate(() => __game.setDepth(.7)); check('the cut moved: a button to reset it', await f.isVisible('#slicereset')); await shot(page, 'cut'); await f.click('#slicereset'); await f.click('#planebtn'); check('cut mode off', !await f.isVisible('#depthrange') && !await f.isVisible('#slicereset'));
    await f.evaluate(() => { for (let s = 0; s < 9; s++) __game.SOFF[s].x -= 1; }); await f.waitForSelector('#packbtn', {state:'visible'}); await f.click('#packbtn'); await f.waitForSelector('#packbtn', {state:'hidden'}); check('pulled apart, a button puts it together', true);
    await f.click('#menubtn'); await shot(page, 'menu'); check('the menu has no game in it', !await f.isVisible('#newpuz') && !await f.isVisible('#lvlrow') && await f.isVisible('#gamebtn'));
    await f.click('#gamebtn'); check('a thing with real parts: asked which puzzle', await f.isVisible('#pickparts') && await f.isVisible('#pickcube')); await shot(page, 'pick'); await cube(f); await f.waitForFunction(() => !__game.viewing && !__game.pending && !__game.V.intro, null, {timeout:20000}); check('switched on: mixed, with undo and solve', !await sorted(f) && await f.isVisible('#undo') && await f.isVisible('#solvebtn')); check('the puzzle has no views of the inside', !await f.isVisible('#slicegroup')); await shot(page, 'game');
    check('the puzzle button stays, lit up', await f.isVisible('#playbtn.on'));
    for (const w of [320, 390]){ await page.setViewportSize({width:w, height:700}); await page.waitForTimeout(300); const r = await f.evaluate(() => [...document.querySelectorAll('#tools > *')].map(e => e.getBoundingClientRect()).filter(r => r.width).flatMap(r => [r.left, r.right])); check(`the buttons of the game fit ${w} px`, Math.min(...r) >= 0 && Math.max(...r) <= w, r.join()); }
    await shot(page, 'game_buttons');
    await page.reload(); await page.waitForFunction(() => frames_.contentWindow.__game); const g = page.frames().at(-1); await ready(g); check('the choice is remembered', !await g.evaluate(() => __game.viewing));
    check('also after a reload there is a way back', await g.isVisible('#playbtn.on'));
    await g.click('#playbtn'); await g.waitForFunction(() => __game.viewing && !__game.pending); check('the same button leads back: whole', await sorted(g) && await g.isVisible('#playbtn:not(.on)'));
    await g.click('#playbtn'); await cube(g); await g.waitForFunction(() => !__game.viewing && !__game.pending && !__game.V.intro, null, {timeout:20000});
    await g.click('#menubtn'); await g.click('#gamebtn'); await g.waitForFunction(() => __game.viewing && !__game.pending); check('and off again: whole', await sorted(g));
    check('all texts in German', !(await g.evaluate(() => [...__game.missing])).length, (await g.evaluate(() => [...__game.missing])).join()); await ctx.close();
  };
  const outside = async () => {
    const {ctx, page, f} = await open(''); check('on its own: no puzzle button while playing', !await f.isVisible('#playbtn'));
    check('on its own: a mixed puzzle', !await f.evaluate(() => __game.viewing) && !await f.evaluate(() => __game.state.every((c, s) => c === s)));
    const before = await f.evaluate(() => { dispatchEvent(new Event('pagehide')); return localStorage.getItem('cubeswap-save'); });
    await page.goto(url + 'frame#skeletal-system/skull'); await page.waitForFunction(() => frames_.contentWindow.__game); await ready(page.frames().at(-1)); await page.waitForTimeout(2500);
    check('looking leaves the saved game alone', await page.evaluate(() => localStorage.getItem('cubeswap-save')) === before); await ctx.close();
    const s = await open('', () => { localStorage.setItem('cubeswap-size', '2'); localStorage.setItem('cubeswap-mode', 'rubik'); }); await s.f.evaluate(() => __game.setViewing(true)); await s.f.waitForFunction(() => __game.viewing && __game.grid === 3 && !__game.pending); await ready(s.f);
    check('from the small turning cube: looking is whole and 3×3×3', await sorted(s.f)); await s.f.evaluate(() => __game.setViewing(false)); await s.f.waitForFunction(() => __game.grid === 2 && !__game.pending && __game.rubikMode, null, {timeout:60000}); check('and back to it', true); await s.ctx.close();
    const w = await open('frame#nervous-system/cerebellum', undefined, {width:800, height:360}); check('sideways: the part asked for is marked', await sel(w.f) > 0); await w.page.touchscreen.tap(12, 330); await w.page.waitForTimeout(200); check('a mark asked for from outside stays at a tap beside', await sel(w.f) > 0); await w.f.click('#partsname'); await shot(w.page, 'wide'); await w.ctx.close();
  };
  // turning together with the other apps, Ctrl + drag, and the marked part in the middle
  const together = async () => {
    const {ctx, page, f} = await open('frame#respiratory-system/lungs_pleura', undefined, {width:800, height:600}); await f.selectOption('#motif', 'lungs'); await f.waitForFunction(() => __game.puzzle.m === 'lungs' && !__game.pending, null, {timeout:60000});
    const dir = () => f.evaluate(() => new __game.ball.position.constructor(0,0,1).applyQuaternion(__game.root.quaternion.clone().invert()).toArray()), upright = () => f.evaluate(() => Math.abs(new __game.ball.position.constructor(0,1,0).applyQuaternion(__game.root.quaternion).x) < 1e-6);
    const turns = () => page.evaluate(() => said.filter(d => d.method === 'gedreht').map(d => d.params.blick)), drehe = b => page.evaluate(blick => frames_.contentWindow.postMessage({jsonrpc:'2.0', method:'drehe', params:{blick}}, '*'), b);
    check('it says that it can turn together', await page.evaluate(() => said.some(d => d.method === 'bereit' && d.params.dreht)));
    await drehe([1,0,0]); await page.waitForTimeout(600); const a = await dir(); check('it takes the view of another app', a[0] > .999, a.join()); check('and does not say it back', !(await turns()).length);
    await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(470, 340, {steps:6}); await page.mouse.up(); await page.waitForTimeout(1500);
    check('turned by hand: stays upright', await upright()); const b = await dir(), said_ = await turns(); check('and tells its view', said_.length > 0 && said_.at(-1).every((v, i) => Math.abs(v - b[i]) < .02), b.join());
    // the other app may still be coasting while one turns here: the hand wins, and is told
    const told = (await turns()).length; await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(430, 300, {steps:3}); await drehe([0,0,1]); await page.waitForTimeout(300); const held_ = await dir();
    check('held by hand: the view of another app waits', held_[2] < .999, held_.join()); await page.mouse.move(470, 300, {steps:3}); await page.mouse.up(); await page.waitForTimeout(1500); check('and the hand is still heard', (await turns()).length > told);
    // two fingers lean it over, and turning with one keeps that lean
    const lean = () => f.evaluate(() => { const u = new __game.ball.position.constructor(0,1,0).applyQuaternion(__game.root.quaternion); return Math.atan2(-u.x, u.y); });
    const cdp = await ctx.newCDPSession(page), at = w => [-1, 1].map(s => ({x:400 + s*90*Math.cos(w), y:300 + s*90*Math.sin(w), id:s + 2}));
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:at(0)}); for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:at(i*.1)}); await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]}); await page.waitForTimeout(1000);
    const l = await lean(); check('two fingers turn it round the line of sight', Math.abs(l) > .4, String(l));
    await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(440, 320, {steps:6}); await page.mouse.up(); await page.waitForTimeout(1500);
    check('and turning keeps that lean', Math.abs(await lean() - l) < .02, String(await lean()));
    await f.evaluate(() => { __game.root.position.set(0,0,0); }); await f.click('#slicebtn'); await page.keyboard.down('Control'); await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(330, 300, {steps:6}); await page.mouse.up(); await page.keyboard.up('Control'); await page.waitForTimeout(1500);
    const c = await dir(); check('Ctrl + drag turns even in slice mode', Math.hypot(c[0]-b[0], c[2]-b[2]) > .1 && !await f.isVisible('#slicereset'), c.join()); await f.click('#slicebtn');
    await f.click('#partsname'); await f.click('#partslist [data-key=right_middle_lobe]'); await page.waitForTimeout(2500); check('the marked part moves to the middle', await f.evaluate(() => __game.root.position.length() > .1)); await shot(page, 'marked');
    await drehe([0,0,1]); await page.waitForTimeout(1500); await shot(page, 'marked_front');
    await f.click('.allback'); await f.waitForFunction(() => __game.root.position.length() < .01, null, {timeout:15000}).catch(() => {}); check('unmarked: back to the middle', await f.evaluate(() => __game.root.position.length() < .01), await f.evaluate(() => __game.root.position.toArray().join())); await ctx.close();
  };
  // a whole skeleton: to look at it stands upright and slim, as a puzzle it is stretched, so more cubes have something in them
  const proportions = async () => {
    const {ctx, f} = await open('frame#skeletal-system/skeletal_system'), size = () => f.evaluate(() => { const m = [0,0,0]; __game.cubes.forEach((c, n) => { const a = c.userData.piece && c.userData.piece.geometry.attributes.position, o = __game.slots[n].toArray(); if (a) for (let i=0;i<a.count;i++) [a.getX(i),a.getY(i),a.getZ(i)].forEach((v, k) => m[k] = Math.max(m[k], Math.abs(v + o[k]))); }); return m; });
    check('the whole skeleton is there', await f.evaluate(() => __game.puzzle.m) === 'skeleton'); const a = await size(); check('to look at: true proportions', a[0] < a[1]*.45 && a[2] < a[1]*.3, a.join());
    await f.evaluate(() => __game.setViewing(false)); await f.waitForFunction(() => !__game.viewing && !__game.pending); const b = await size(); check('as a puzzle: broader, for more filled cubes', b[0] > b[1]*.6 && b[2] > b[1]*.4, b.join()); await ctx.close();
  };
  // the own look of the scans: two thumb circles, moved at the same time
  const sticks = async () => {
    const {ctx, page, f} = await open('frame#nervous-system/brain'); await f.selectOption('#motif', 'cthead'); await f.waitForFunction(() => __game.puzzle.m === 'cthead' && !__game.pending, null, {timeout:60000});
    check('no thumb circles in the usual views', !await f.isVisible('#sticks'));
    await page.touchscreen.tap(12, 560); await page.waitForTimeout(200); check('a tap beside the picture does not change the view', !await f.isVisible('#sticks') && !await f.isVisible('#seelist'));
    await f.click('#seethru'); check('the views of a scan: a list above the bar', await f.locator('#seelist button').count() === 8); await shot(page, 'seelist');
    await f.click('#seelist div > button:first-child'); check('choosing the own view shows no thumb circles', !await f.isVisible('#sticks') && await f.evaluate(() => localStorage.getItem('cubeswap-see') === '6'));
    await f.click('#seethru'); await f.click('#seeedit'); check('changing it: two thumb circles', await f.isVisible('#sticks') && await f.isVisible('#sticksok'));
    await page.waitForTimeout(600); const [a, b] = [await f.locator('.stick .pad').nth(0).boundingBox(), await f.locator('.stick .pad').nth(1).boundingBox()];
    check('one bottom left, one bottom right', a.x < 30 && b.x + b.width > 360 && a.y > 400 && b.y > 400, JSON.stringify([a, b]));
    const cdp = await ctx.newCDPSession(page), at = (dx, dy) => [a, b].map((r, id) => ({id, x:r.x + r.width/2 + dx[id]*r.width, y:r.y + r.height/2 + dy[id]*r.height}));
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:at([0,0], [0,0])}); await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:at([.6,-.6], [-.6,.6])}); await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    const v = await f.evaluate(() => ({...__game.look.value})); check('both thumbs at once set four values', v.x > .9 && v.y > .9 && v.z < .1 && v.w < .1, JSON.stringify(v)); await shot(page, 'sticks');
    const faint = s => f.evaluate(s => +getComputedStyle(document.querySelector(s)).opacity, s);
    await page.waitForTimeout(5500); check('not used: circles and top bars turn faint', await faint('#sticks') < .2 && await faint('#parts') < .4 && await faint('#top') < .4); await shot(page, 'faint');
    await page.touchscreen.tap(a.x + a.width/2, a.y + a.height/2); await f.waitForFunction(() => getComputedStyle(document.getElementById('sticks')).opacity === '1', null, {timeout:5000}).catch(() => {}); check('a touch brings the circles back, the top stays faint', await faint('#sticks') === 1 && await faint('#parts') < .4, [await faint('#sticks'), await faint('#parts')].join());
    const kept = () => f.evaluate(() => JSON.stringify(__game.look.value)), mine = await kept(), pick = async m => { await f.selectOption('#motif', m); await f.waitForFunction(m => __game.puzzle.m === m && !__game.pending, m, {timeout:60000}); };
    await f.click('#sticksok'); check('"Done" takes the circles away and keeps the values', !await f.isVisible('#sticks') && await kept() === mine);
    await pick('mrihead'); const other = await kept(); check('another scan has its own values', other !== mine, other);
    await f.click('#seethru'); await f.click('#seeedit'); await page.waitForTimeout(300); const c = await f.locator('.stick .pad').nth(0).boundingBox(); await page.mouse.click(c.x + c.width*.3, c.y + c.height*.3); check('a change shows at once', await kept() !== other);
    await f.click('#seethru'); await f.click('#seelist > button:nth-child(2)'); check('left without "Done": dropped', !await f.isVisible('#sticks') && await kept() === other);
    await pick('cthead'); await f.click('#seethru'); await f.click('#seelist div > button:first-child'); check('the saved values come back, without circles', await kept() === mine && !await f.isVisible('#sticks'), await kept());
    await f.click('#partsname'); await page.waitForTimeout(4500); check('an open list stays clear', await faint('#parts') === 1); await ctx.close();
  };
  await Promise.all([inside(), outside(), proportions(), sticks(), together()]);
  check('no errors on the page', !errors.length, [...new Set(errors)].join(' | ')); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
