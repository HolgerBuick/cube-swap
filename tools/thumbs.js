// one picture per motif.  node thumbs.js K N [motif,motif,...]: the K-th of N shares of all motifs, or only of the named ones (needs the page on port 8123, writes th_*.png here)
// Pictures of the game: its preview box. Body models: as they stand there to look at, upright and in true proportions.
const {chromium}=require('playwright');(async()=>{const [k,n]=[+process.argv[2],+process.argv[3]];const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const open=async(size,look)=>{const c=await b.newContext({viewport:{width:size,height:size},serviceWorkers:'block'});await c.addInitScript(look=>{localStorage.setItem('cubeswap-tour','1');localStorage.setItem('cubeswap-game',look?'0':'1');},look);const p=await c.newPage();
if(look)await p.route('**/index.html',async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replaceAll('0x0b0f1a','0x161d33').replace('</head>','<style>body>*:not(#c){opacity:0!important}</style></head>')});});
await p.goto('http://localhost:8123/index.html');await ready(p);if(look){await p.evaluate(()=>__game.viewing||__game.setViewing(true));await ready(p);}return p;};
const ready=p=>p.waitForFunction(()=>window.__game&&!__game.pending&&__game.puzzle,null,{timeout:60000});
const game=await open(1000,false),look=await open(400,true);
const all=await game.evaluate(()=>[...document.querySelectorAll('#motif option')].map(o=>[o.value,'bodies' in o.parentNode.dataset]).filter(([v])=>v!=='mix'&&v!=='photo'));
const only=process.argv[4]&&process.argv[4].split(',');for(const [m,body] of all.filter(([v])=>!only||only.includes(v)).filter((_,i)=>i%n===k)){const p=body?look:game;await p.selectOption('#motif',m);await p.waitForFunction(m=>!__game.pending&&__game.puzzle.m===m,m,{timeout:60000});await p.waitForTimeout(body?400:1100);await (body?p:p.locator('#pvbox')).screenshot({path:`th_${m}.png`});}
await b.close()})();
