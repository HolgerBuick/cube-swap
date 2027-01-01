# puts the pictures of tools/thumbs.js into one file for the motif list; a motif without a new picture keeps its old one (new motifs stand at the end of MOTIFS)
from PIL import Image
import re,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bodies
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
s=open(ROOT+'/index.html').read(); M=re.search(r"const MOTIFS = \[(.*?)\]",s).group(1)
L=[x for m,spread in re.findall(r"'([a-z0-9]+)'|(\.\.\.Object\.keys\(BODIES\))",M) for x in (list(bodies.read()) if spread else [m]) if x not in ('mix','photo')]      # the order of index.html
S=150;N=8;R=-(-len(L)//N);W=Image.new('RGB',(S*N,S*R),(0x16,0x1d,0x33))
old=Image.open(ROOT+'/icons/motifs.webp').convert('RGB')
for i,m in enumerate(L):
    if not os.path.exists(f'th_{m}.png'):
        x,y=i%N*S,i//N*S
        if y+S<=old.height: W.paste(old.crop((x,y,x+S,y+S)),(x,y))
        else: print('missing',m)
        continue
    W.paste(Image.open(f'th_{m}.png').convert('RGB').resize((S,S),Image.LANCZOS),(i%N*S,i//N*S))
W.save(ROOT+'/icons/motifs.webp',quality=80,method=6);print(len(L),R,os.path.getsize(ROOT+'/icons/motifs.webp'))
