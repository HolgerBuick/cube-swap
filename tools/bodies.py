#!/usr/bin/env python3
"""Reads tools/bodies.txt (the list of the models with named parts) and writes js/bodies.js.

Usage: python3 tools/bodies.py path/to/colab-knowledge-graph/learning-app/datasets
"""
import colorsys, json, os, re, sys

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = {'C':'cardiovascular-system/', 'K':'skeletal-system/', 'M':'muscular-system/', 'N':'nervous-system/', 'D':'digestive-system/', 'I':'immune-system/', 'E':'endocrine-system/', 'S':'skin-and-senses/',
         'R':'respiratory-system/', 'U':'urinary-system/', 'P':'reproductive-system/', 'Z':'cell-biology/', 'B':'biochemistry/', 'X':'common-diseases/'}

def ids(text):
    out, pack = [], None
    for w in text.split():
        head = w.split('=')[0]
        if re.fullmatch('[A-Z]:', w): pack = PACKS[w[0]]; continue
        sel = w[len(head) + 1:].split(',') if '=' in w else None
        bits = head.split(':')
        if len(bits) == 1: out.append({'key': head, 'bk': pack + head, 'sel': sel})
        elif len(bits) == 2: out.append({'key': bits[1], 'bk': PACKS[bits[0]] + bits[1], 'sel': sel})
        else:
            en, de = (x.replace('_', ' ') for x in bits[1:3]); rest = bits[3:]
            out.append({'key': bits[0], 'en': en, 'de': de, 'bk': None if not rest else PACKS[rest[0]] + rest[1] if len(rest) == 2 else pack + rest[0], 'sel': sel})
    return out

def read():
    todo, m = {}, None
    for line in open(f'{here}/tools/bodies.txt'):
        if line.startswith('#') or not line.strip(): continue
        if line[0] != ' ':
            name, icon, en, de, group = (x.strip() for x in line.split('|')); m = todo[name] = {'icon': icon, 'en': en, 'de': de, 'group': group, 'source': ['hm']}; continue
        word, rest = line.split(None, 1); rest = rest.strip()
        m[word] = {'source': rest.split, 'whole': lambda: [p['bk'] for p in ids(rest)], 'fact': lambda: [x.strip() for x in rest.split('|')], 'parts': lambda: ids(rest)}[word]()
    for m in todo.values():
        for p in m['parts']: p['bk'] = p['bk'] or m['whole'][0]
    return todo

BONE = [.93, .88, .76]
def colours(m):                                                     # neighbours in the list get very different colours; bones between muscles stay pale
    out, k = [], 0
    for p in m['parts']:
        if p['bk'].startswith(PACKS['K']) and m['group'] in ('muscles', 'organs'): out.append(BONE); continue
        h = (.02 + k * .381966) % 1; out.append([round(x, 2) for x in colorsys.hls_to_rgb(h, (.6, .7, .5)[k % 3], (.62, .55, .5)[k % 3])]); k += 1
    return out

if __name__ == '__main__':
    texts, lost, lines = {}, [], []
    def name(bk, de):
        pack, i = bk.split('/'); f = f"{sys.argv[1]}/{'de/' if de else ''}{pack}.json"
        if f not in texts: texts[f] = {n['id']: n['name'] for n in json.load(open(f))['nodes']}
        if i not in texts[f]: lost.append(bk); return '?'
        return texts[f][i]
    for k, m in read().items():
        for i in m['whole']: name(i, True)
        parts = [[p['key'], p.get('en') or name(p['bk'], False), p.get('de') or name(p['bk'], True), p['bk'], c] for p, c in zip(m['parts'], colours(m))]
        if len({p[0] for p in parts}) != len(parts): sys.exit(f'{k}: two parts with the same key')
        src = m['source']; credit = src[0] if src[0] != 'pdb' else 'pdb ' + src[1][:4].upper()
        for x in m['parts']: name(x['bk'], True)
        lines.append(f"  {k}:{{icon:{json.dumps(m['icon'], ensure_ascii=False)}, en:{json.dumps(m['en'])}, de:{json.dumps(m['de'], ensure_ascii=False)}, group:'{m['group']}', source:'{credit}',\n    fact:{json.dumps(m['fact'], ensure_ascii=False)},\n    whole:{json.dumps(m['whole'])},\n    parts:{json.dumps(parts, ensure_ascii=False, separators=(',', ':'))}}}")
    if lost: sys.exit('not in the Baukasten texts: ' + ' '.join(sorted(set(lost))))
    open(f'{here}/js/bodies.js', 'w').write('// Written by tools/bodies.py from tools/bodies.txt: do not change by hand.\n// Each part: key, English name, German name, id in the Baukasten, colour.\nexport const BODIES = {\n' + ',\n'.join(lines) + '\n};\n')
    print(len(lines), 'models', sum(l.count('[[') for l in lines), os.path.getsize(f'{here}/js/bodies.js'), 'bytes')
