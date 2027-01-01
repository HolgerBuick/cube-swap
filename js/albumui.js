// The album: every solved motif with its stars and a sentence about it, plus the achievements.
import { ACHIEVEMENTS, stickers, earned } from './album.js';
import { t, lang } from './i18n.js';

const $ = id => document.getElementById(id);

const zeichen = (e, n) => { e.innerHTML = hbZ('stern-voll').repeat(n || 0); return e; };
export function initAlbum(g){
const {ALL_MOTIFS, MOTIF_NAME, spriteAt, fact, readUrl, pickMotif, endTour} = g;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
function openAlbum(){
  endTour();
  const a = stickers(g.doneMotifs), got = new Set(earned(a, ALL_MOTIFS).map(x => x.id)), body = $('albumbody');
  body.textContent = ''; $('albumcount').textContent = t('{k} of {n}', {k:ALL_MOTIFS.filter(m => a[m]).length, n:ALL_MOTIFS.length});
  const badges = el('div', 'badges');
  for (const x of ACHIEVEMENTS) badges.appendChild(hbZeige(el('span', got.has(x.id) ? 'got' : ''), x.icon, x[lang]));
  body.appendChild(badges);
  for (const g of $('motif').querySelectorAll('optgroup')){
    const list = [...g.querySelectorAll('option')].map(o => o.value).filter(m => ALL_MOTIFS.includes(m)); if (!list.length) continue;
    body.appendChild(el('h4', '', g.label));
    const grid = el('div', 'grid');
    for (const m of list){
      const e = a[m], b = el('button', 'card' + (e ? '' : ' open')), pic = el('i');
      pic.style.backgroundPosition = spriteAt(m); b.append(pic, el('span', '', MOTIF_NAME[m]), zeichen(el('em'), e ? e.stars : 0));
      b.onclick = () => showCard(m, e); grid.appendChild(b);
    }
    body.appendChild(grid);
  }
  $('card').hidden = true; $('album').hidden = false;
}
function showCard(m, e){
  const c = $('cardbox'); c.textContent = '';
  const pic = el('i'); pic.style.backgroundPosition = spriteAt(m);
  const play_ = el('button', 'go', t('Play this picture')); play_.onclick = () => { if (g.inProgress() && !confirm(t('Start a new puzzle?'))) return; closeAlbum(); pickMotif(m); };
  const back = el('button', '', t('Back')); back.onclick = () => { $('card').hidden = true; };
  const url = readUrl(m), said = e ? fact(m) : url || fact(m) ? t('Solve this picture to learn something about it.') : '';
  c.append(pic, el('h3', '', MOTIF_NAME[m]));
  if (said) c.append(el('p', '', said));
  if (e && url){ const a = el('a', 'read', t('Read about it ›')); a.href = url; a.target = '_blank'; a.rel = 'noopener'; c.append(a); }
  if (e) c.append(el('small', '', t(e.n === 1 ? 'Solved once' : 'Solved {n} times', {n:e.n})));
  c.append(play_, back); $('card').hidden = false;
}
const closeAlbum = () => { $('album').hidden = true; };
$('albumbtn').onclick = openAlbum; $('albumclose').onclick = closeAlbum;

return {closeAlbum};
}
