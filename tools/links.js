// Makes baukasten.json: which structure of the Baukasten has which pictures here, the best one first.
//   node tools/links.js          writes the file        node tools/links.js --check   only says whether it is up to date
// {"paket/kennung": ["motif" or "motif:part", ...]}. Everything named in js/parts.js is linked by itself; WHOLE adds what a picture shows as a whole.
import fs from 'node:fs';
import { PARTS } from '../js/parts.js';
import { BODIES } from '../js/bodies.js';

const K = 'skeletal-system/', N = 'nervous-system/', D = 'digestive-system/', M = 'muscular-system/';
// the pictures from good to plain: models with names, real slices with names, then those that name nothing
const RANK = [...new Set(['heartparts','lungs','kidneys','eye','brainparts','pancreas','liver','digestion','skullparts','ribcage','neckspine','shoulder','hands','pelvis','knee','feet','face','cell',
  ...Object.keys(BODIES),'lattice','orbitals',
  'mrihead','ctabdomen','ctbelly','cthead','mrit2','mni','heart','brain','skull','mnibrain','headct','abdomen','torso','mrisurface','visiblehuman'])];
const MODELS = RANK.indexOf('mrihead');
const WHOLE = {
  'cardiovascular-system/heart':['heartparts','heart'], [N+'brain']:['brainparts','mrihead','mrit2','mni','brain','mnibrain','visiblehuman'], [N+'cerebrum']:['brainparts','mnibrain','brain'], [N+'brainstem']:['brainparts'],
  'respiratory-system/lungs_pleura':['lungs','ctabdomen'], 'urinary-system/kidney':['kidneys'], 'skin-and-senses/eye':['eye'], 'cell-biology/cell':['cell'],
  [D+'digestive_system']:['digestion','ctbelly','ctabdomen'], [D+'intestines']:['digestion','ctbelly'], [D+'liver_biliary']:['digestion','ctbelly','ctabdomen'], [D+'oesophagus_stomach']:['digestion'], [D+'large_intestine']:['digestion'],
  [K+'skull']:['skullparts','cthead','skull','headct'], [K+'cranium']:['skullparts','skull','headct'], [K+'facial_skeleton']:['skullparts','skull','headct'],
  [K+'thoracic_cage']:['ribcage','ctabdomen'], [K+'vertebral_column']:['neckspine','ctbelly','ctabdomen','abdomen'], [K+'pectoral_girdle']:['shoulder'], [M+'shoulder_joint_muscles']:['shoulder'],
  [K+'hand_skeleton']:['hands'], [K+'carpals']:['hands'], [K+'pelvic_girdle']:['pelvis','ctbelly','abdomen'], [K+'knee_joint']:['knee'], [K+'foot_skeleton']:['feet'], [K+'tarsals']:['feet'],
  [M+'facial_expression_muscles']:['face'], [M+'head_neck_muscles']:['face'], 'skin-and-senses/skin':['torso','mrisurface','visiblehuman'],
  'molekuele/alle':['lattice'], 'molekuele/wasser':['lattice'], 'molekuele/kochsalz':['lattice'], 'elemente/alle':['orbitals'], 'elemente/H':['orbitals'],
};
for (const m in BODIES) for (const id of BODIES[m].whole) (WHOLE[id] ||= []).push(m);
for (const m of [...Object.keys(PARTS), ...Object.values(WHOLE).flat()]) if (!RANK.includes(m)) throw new Error(m + ' has no place in RANK');
const map = {}, add = (id, m, entry, order) => { const l = map[id] ||= []; if (!l.some(e => e.m === m)) l.push({m, entry, order}); };
for (const [id, l] of Object.entries(WHOLE)) for (const m of l) add(id, m, m, RANK.indexOf(m) + (RANK.indexOf(m) < MODELS ? 0 : PARTS[m] ? 150 : 400));       // a model of just this thing comes first
for (const m of RANK) for (const p of PARTS[m] || []) add(p.bk, m, m + ':' + p.key, 200 + RANK.indexOf(m));
const text = '{\n' + Object.entries(map).map(([id, l]) => `  ${JSON.stringify(id)}: [${l.sort((a, b) => a.order - b.order).map(e => JSON.stringify(e.entry)).join(', ')}]`).join(',\n') + '\n}\n';
const file = new URL('../baukasten.json', import.meta.url);
if (process.argv.includes('--check')){ if (fs.readFileSync(file, 'utf8') !== text){ console.error('baukasten.json is old: node tools/links.js'); process.exit(1); } }
else { fs.writeFileSync(file, text); console.log(Object.keys(map).length, 'structures,', Object.values(map).flat().length, 'pictures'); }
