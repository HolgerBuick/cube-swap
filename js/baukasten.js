// Cube Swap as a part of the Baukasten (github.com/HolgerBuick/baukasten, VERTRAG.md, „Fremde Seiten“).
// baukasten.json says which structure has a picture: {"paket/kennung": motif}. The Baukasten keeps a copy of the list
// (inhalte/cubeswap.json), its test tests/bezuege.py compares the two.
//   #paket/kennung in the address  → puzzle that picture (a game in progress is not thrown away, a button offers it)
//   puzzle solved                  → tell the Baukasten, it shows the text; on its own the game links to the text
const BAUKASTEN = 'https://holgerbuick.github.io/baukasten/';
export const embedded = window.parent !== window;

export async function initBaukasten(){
  let map = {};
  try { map = await (await fetch('baukasten.json')).json(); } catch {}
  let g = null;                                                   // what it needs from the game, given by start()
  // a picture may have named parts (js/parts.js): "motif:part" shows the picture with that part marked
  const motifOf = id => map[id].split(':')[0], partOf = id => map[id].split(':')[1];
  const mark = () => { const id = asked(); if (g && id && partOf(id) && motifOf(id) === g.motif()) g.part(partOf(id)); };
  const asked = () => { try { const id = decodeURIComponent(location.hash.slice(1)); return Object.hasOwn(map, id) ? id : null; } catch { return null; } };
  const idOf = motif => { const a = asked(); return a && map[a] === motif ? a : Object.keys(map).find(k => map[k] === motif) || null; };
  const say = (method, params) => { if (embedded) window.parent.postMessage({jsonrpc:'2.0', method, params}, '*'); };      // only public ids of pictures
  const offer = document.getElementById('bkoffer'), knopf = document.querySelector('.bk-knopf');
  // Beside the text on a phone the cube is small: while playing it gets the whole screen, the 📖 button brings the text back
  const text = document.getElementById('bktext');
  let big = false, declined = false, told = null;          // told: the part last tapped here
  const size = on => { if (big === on) return; big = on; text.hidden = !on; say('platz', {ganz:on}); };
  text.onclick = () => { declined = true; size(false); };
  const rest = () => { declined = false; size(false); };
  addEventListener('hashchange', () => {
    const id = asked(); offer.hidden = true;
    if (!id || !g || id === told) return;                       // the Baukasten only repeats what was tapped here (the eye of a head scan stays in the head)
    told = null;
    const motif = motifOf(id);
    if (motif === g.motif()) return mark();
    if (!g.inProgress()) return g.pick(motif);
    offer.textContent = g.offerText(motif); offer.hidden = false;
    offer.onclick = () => { offer.hidden = true; g.pick(motif); };
  });
  return {
    wanted:() => asked() && motifOf(asked()),
    start(game){ g = game; say('bereit'); mark(); },
    // another picture is on screen: the 🧱 button takes it along
    moved(){ if (embedded && !declined && !big && window.innerHeight < 480) size(true); },
    shown(motif){ rest(); const id = idOf(motif); knopf.href = BAUKASTEN + '?apps=cubeswap' + (id ? '#' + id : ''); if (g && asked() && motifOf(asked()) === motif){ offer.hidden = true; mark(); } },
    // a part was tapped: the Baukasten shows its text; on its own the game gets the link to it
    picked(id){
      if (!Object.hasOwn(map, id)) return null;
      if (!embedded) return BAUKASTEN + '?apps=cubeswap,lernen#' + id;
      declined = true; size(false); told = id; history.replaceState(null, '', '#' + id); say('gewaehlt', {id}); return null;
    },
    solved(motif){
      rest();
      if (!offer.hidden) return;                                    // the reader has already gone on to another structure
      const id = idOf(motif); if (!id || !embedded) return;
      history.replaceState(null, '', '#' + id);
      say('gewaehlt', {id});
    },
    // on its own: where to read about this picture
    readUrl(motif){ const id = idOf(motif); return id && !embedded ? BAUKASTEN + '?apps=cubeswap,lernen#' + id : null; },
  };
}
