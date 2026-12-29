import json,sys,re,pathlib,unicodedata as u
d=pathlib.Path('bench')
def norm(s):
 s=s.translate(str.maketrans('كي۰۱۲۳۴۵۶۷۸۹','کی0123456789')).replace('\u200c',' ')
 return re.sub(r'[^\w]+',' ',s).split()
def dist(a,b):
 r=list(range(len(b)+1))
 for i,x in enumerate(a):
  z=[i+1]
  for j,y in enumerate(b):z.append(min(z[j]+1,r[j+1]+1,r[j]+(x!=y)))
  r=z
 return r[-1]
duration=elapsed=compute=n=e=0
for i,(name,ref) in enumerate(json.loads((d/'refs.json').read_text(encoding='utf8'))):
 r=json.loads((d/f'{sys.argv[1]}-{i}.json').read_text(encoding='utf8'))
 a,b=norm(ref),norm(r['text'])
 n+=len(a); e+=dist(a,b)
 duration+=r['audio'];elapsed+=r['elapsed'];compute+=r['compute']
 print(i,len(a),dist(a,b),round(r['elapsed'],2))
print(n,e,e/n,duration,elapsed,compute,duration/elapsed)
