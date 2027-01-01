// Cube Swap as a part of the Konsole (github.com/HolgerBuick/baukasten, VERTRAG.md, „Fremde Seiten“).
// baukasten.json (made by tools/links.js) says which structure has which pictures, the best first: {"paket/kennung": ["motif" or "motif:part", ...]}.
// The Konsole keeps a copy of its keys (inhalte/cubeswap.json), its test tests/bezuege.py compares the two.
//   #paket/kennung in the address  → puzzle its best picture; a strip offers all of them (a game in progress is not thrown away)
//   a part tapped, puzzle solved   → tell the Konsole, it shows the text; on its own the game links to the text
import { BODIES } from './bodies.js';

const BAUKASTEN = 'https://holgerbuick.github.io/baukasten/';
export const embedded = window.parent !== window;

export async function initBaukasten(isScan){
  let map = {};
  try { map = await (await fetch('baukasten.json')).json(); } catch {}
  let g = null;                                                   // what it needs from the game, given by start()
  const motifOf = e => e.split(':')[0], partOf = e => e.split(':')[1];
  const pictures = id => Object.hasOwn(map, id) ? map[id] : [], entryOf = (id, motif) => pictures(id).find(e => motifOf(e) === motif);
  // In the Konsole the real scans come first (a thing inside a body is seen better there); on its own the order of the file, models first
  const best = id => embedded ? [...pictures(id)].sort((a, b) => isScan(motifOf(b)) - isScan(motifOf(a)) || !!partOf(b) * isScan(motifOf(b)) - !!partOf(a) * isScan(motifOf(a))) : pictures(id);
  const inAddress = () => { try { const id = decodeURIComponent(location.hash.slice(1)); return pictures(id).length ? id : null; } catch { return null; } };
  let thing = inAddress();                                        // what it is about: asked for by the Konsole or tapped here
  // (a model belongs first to the first thing of its „whole“: that is where its text stands in the Library)
  const first_ = motif => [BODIES[motif]?.whole[0]].find(id => id && pictures(id).includes(motif)) || Object.keys(map).find(id => map[id].includes(motif)) || null;
  const idOf = motif => thing && entryOf(thing, motif) ? thing : first_(motif);
  const say = (method, params) => { if (embedded) window.parent.postMessage({jsonrpc:'2.0', method, params}, '*'); };      // only public ids of pictures
  const strip = document.getElementById('bkpics'), knopf = document.querySelector('.bk-knopf');
  const elsewhere = () => !!(g && g.motif() && thing && !entryOf(thing, g.motif()));      // the reader has gone on to something this picture does not show
  // All pictures of the thing, built like the row of the parts below it: one button names the picture and unfolds the list, the arrows go
  // from one to the next. Without a choice there is nothing to show.
  let open = false;
  function paint(){
    const list = thing ? best(thing) : [], now = g && g.motif(); strip.hidden = !now || !(list.length > 1 || elsewhere());
    document.body.classList.toggle('choice', !strip.hidden);
    if (strip.hidden){ open = false; return; }
    const at = list.findIndex(e => motifOf(e) === now), pick = m => { open = false; if (m !== g.motif()) g.pick(m, !elsewhere()); paint(); };
    const name = g.tile(motifOf(list[Math.max(at, 0)])); name.type = 'button'; name.id = 'bkname'; name.setAttribute('aria-expanded', open);
    if (at < 0 && list.length > 1) name.querySelector('span').textContent = g.t('{n} pictures', {n:list.length});
    if (list.length > 1) name.append(Object.assign(document.createElement('b'), {textContent:open ? '▴' : '▾'}));
    name.onclick = () => { if (list.length === 1) return pick(motifOf(list[0])); open = !open; paint(); };
    const step = (d, text, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'step'; b.textContent = text; b.setAttribute('aria-label', g.t(label)); b.onclick = () => pick(motifOf(list[(at + d + list.length) % list.length])); return b; };
    row.replaceChildren(...at >= 0 && list.length > 1 ? [step(-1, '‹', 'Previous picture'), name, step(1, '›', 'Next picture')] : [name]);
    all.hidden = !open; if (!open) return;
    all.replaceChildren(...list.map(e => { const m = motifOf(e), b = g.tile(m); b.type = 'button'; b.classList.toggle('on', m === now); b.setAttribute('aria-pressed', m === now); b.onclick = () => pick(m); return b; }));
    all.querySelector('.on')?.scrollIntoView({block:'nearest'});
  }
  const row = strip.appendChild(document.createElement('div')), all = strip.appendChild(document.createElement('div'));
  row.id = 'bkrow'; all.id = 'bklist'; all.hidden = true; all.dataset.hbZurueck = '#bkname';
  addEventListener('pointerdown', e => { if (open && !strip.contains(e.target)){ open = false; paint(); } });
  const mark = () => { const e = thing && g && entryOf(thing, g.motif()); if (e && partOf(e)) g.part(partOf(e)); };
  // Beside the text on a phone the cube is small: while playing it gets the whole screen, the text button brings the text back
  const text = document.getElementById('bktext');
  let big = false, declined = false, told = null, first = true;          // told: the part last tapped here
  const size = on => { if (big === on) return; big = on; text.hidden = !on; say('platz', {ganz:on}); };
  text.onclick = () => { declined = true; size(false); };
  const rest = () => { declined = false; size(false); };
  addEventListener('hashchange', e => {
    if (e.oldURL.endsWith('#')) told = null;                     // chosen once more in the Konsole: show it again, it may have been unmarked here
    const id = inAddress();
    if (!id || !g || id === told) return;                       // the Konsole only repeats what was tapped here (the eye of a head scan stays in the head)
    told = null; show(id, g.inProgress());
  });
  function show(id, busy){
    thing = id;
    const here = entryOf(id, g.motif()), list = best(id), scanThere = embedded && isScan(motifOf(list[0]));
    if (here && (busy || here === list[0] || partOf(here) && (!scanThere || isScan(motifOf(here))))) mark();      // the picture on the screen shows it too
    else if (!busy) return g.pick(motifOf(list[0]), g.inProgress());
    paint();
  }
  // The search (magnifier at the top: menue.js, in the Konsole its own search field asks the same): every structure of the books that has a picture, then the other pictures
  let names = null; const loading = fetch('names.json').then(r => r.json()).catch(() => ({})).then(n => { names = n; });
  const things = game => { const seen = new Set(), known = Object.entries(names).filter(([id]) => pictures(id).length).map(([id, [de, en, ...other]]) => { const own = game.lang === 'de' ? [de, en] : [en, de]; seen.add(own[0].toLowerCase()); return {id, motif:motifOf(best(id)[0]), names:[...own, ...other]}; });
    return [...known, ...game.motifs.filter(m => !seen.has(m.names[0].toLowerCase()))]; };
  let find = null;
  window.hbSuche = async text => {
    await loading; if (!g) return Object.assign([], {laedt:true}); find ||= window.hbRegister(things(g), x => x.names);
    return find(text).map(({ding:{id, motif, names:[name]}, guete, auch}) => ({name, text:g.name(motif) === name ? '' : g.name(motif), id, guete, auch, tu(){
      if (!id) return g.pick(motif, true);
      told = id; show(id, false); if (embedded){ history.replaceState(null, '', '#' + id); say('gewaehlt', {id}); }
    }}));
  };
  window.hbSuche.alles = true;
  // Turning together (VERTRAG.md, „Gemeinsam drehen“): „blick“ is the direction from the thing to the eye, in the coordinates of the body
  let linked = null;
  addEventListener('message', ev => {
    if (!embedded || ev.source !== window.parent || ev.data?.method !== 'drehe') return;
    const b = ev.data.params?.blick; linked = Array.isArray(b) && b.length === 3 && b.every(Number.isFinite) ? b : null;
    if (linked && g) g.look(linked);
  });
  return {
    turned:blick => { linked = blick; say('gedreht', {blick}); },
    wanted:() => thing && motifOf(best(thing)[0]),
    start(game){ g = game; say('bereit', {dreht:true}); if (linked) g.look(linked); mark(); paint(); },
    // another picture is on screen: the Konsole button takes it along
    moved(){ if (embedded && !declined && !big && window.innerHeight < 480) size(true); },
    shown(motif){
      rest(); if (!embedded && !first && thing && !entryOf(thing, motif)) thing = null; first = false;      // chosen in the menu: something else (in the Konsole the choice stays, it is shared)
      const id = idOf(motif); knopf.href = BAUKASTEN + '?apps=cubeswap' + (id ? '#' + id : ''); mark(); paint();
    },
    // a part was tapped: the Konsole shows its text; on its own the game gets the link to it
    picked(id){
      if (!pictures(id).length) return null;
      thing = id; paint();
      if (!embedded) return BAUKASTEN + '?apps=cubeswap,bibliothek#' + id;
      declined = true; size(false); told = id; history.replaceState(null, '', '#' + id); say('gewaehlt', {id}); return null;
    },
    solved(motif){
      rest();
      if (elsewhere()) return;
      const id = idOf(motif); if (!id || !embedded) return;
      told = thing = id; history.replaceState(null, '', '#' + id); paint();
      say('gewaehlt', {id});
    },
    // on its own: where to read about this picture
    readUrl(motif){ const id = idOf(motif); return id && !embedded ? BAUKASTEN + '?apps=cubeswap,bibliothek#' + id : null; },
  };
}
