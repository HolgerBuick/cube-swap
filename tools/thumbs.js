// one picture per motif: the preview box of a big window.  node thumbs.js K N [motif,motif,...]: the K-th of N shares of all motifs, or only of the named ones
const {chromium}=require('playwright');(async()=>{const [k,n]=[+process.argv[2],+process.argv[3]];const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:1000,height:1000},serviceWorkers:'block'});await c.addInitScript(()=>localStorage.setItem('cubeswap-tour','1'));const p=await c.newPage();await p.goto('http://localhost:8123/index.html');const r=()=>p.waitForFunction(()=>window.__game&&!__game.pending,null,{timeout:60000});await r();
const all=await p.evaluate(()=>[...document.querySelectorAll('#motif option')].map(o=>o.value).filter(v=>v!=='mix'&&v!=='photo'));
const only=process.argv[4]&&process.argv[4].split(',');for(const m of all.filter(v=>!only||only.includes(v)).filter((_,i)=>i%n===k)){await p.selectOption('#motif',m);await r();await p.waitForTimeout(1100);await p.locator('#pvbox').screenshot({path:`th_${m}.png`});}
await b.close()})();
