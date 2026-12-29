// Background thread of its own for slice and cut mode: puts the picture together while the game goes on.
import { join } from './slidejoin.js';
onmessage = e => {
  try { const d = join(e.data); postMessage({data:d}, Object.values(d.attributes).map(a => a.buffer)); }
  catch (err){ postMessage({error:String(err)}); }
};
