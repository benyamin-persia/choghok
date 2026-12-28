import tarfile,io,wave,json,pathlib
root=pathlib.Path('bench')
refs={r.split('\t')[1]:r.split('\t')[2] for r in (root/'test.tsv').read_text(encoding='utf8').splitlines()}
samples=[]
try:
 with tarfile.open(root/'test.tar.gz','r|gz') as t:
  for it in t:
   if not it.isfile():continue
   b=t.extractfile(it).read()
   name=it.name.split('/')[-1]
   if name not in refs:continue
   import struct,array
   k=b.index(b'data')+8
   pcm=array.array('h',(int(max(-1,min(1,v))*32767) for v, in struct.iter_unpack('<f',b[k:k+struct.unpack_from('<I',b,k-4)[0]])))
   with wave.open(str(root/f'{len(samples)}.wav'),'wb') as w:
    w.setparams((1,2,16000,0,'NONE','NONE'));w.writeframes(pcm.tobytes())

   samples.append([name,refs[name]])
   if len(samples)==10:break
except (EOFError,tarfile.ReadError):pass
(root/'refs.json').write_text(json.dumps(samples,ensure_ascii=False),encoding='utf8')
