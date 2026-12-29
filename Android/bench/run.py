import sys,subprocess as s,json,pathlib,time
serial=sys.argv[1]
def adb(*args,data=None):
 return s.check_output(['adb','-s',serial,*args],input=data,timeout=25).decode('utf8','replace').strip()
root=pathlib.Path('bench')
for i in sys.argv[2:]:
 adb('shell','am','force-stop','ir.choghokvoice.app')
 adb('shell','run-as','ir.choghokvoice.app','mkdir','-p','files')
 adb('shell','-T','run-as','ir.choghokvoice.app','sh','-c',"'base64 -d > files/sample.wav'",data=__import__('base64').b64encode((root/(i+('.mp4' if i=='sample' else '.wav'))).read_bytes()))
 print(adb('shell','run-as','ir.choghokvoice.app','ls','-l','files/sample.wav'),flush=True)
 adb('shell','am','start','-n','ir.choghokvoice.app/.MainActivity','--ez','fixture','true')
 time.sleep(.6)
 pid=adb('shell','pidof','ir.choghokvoice.app')
 for j in range(50):
  r=adb('logcat','--pid='+pid,'-d','-v','raw','TinyBench:I','*:S')
  if 'ERROR' in r or '"elapsed"' in r:
   print(r,flush=True)
   (root/(serial+'-'+i+'.json')).write_text(r.splitlines()[-1],encoding='utf8')
   if 'ERROR' in r:sys.exit(2)
   break
  time.sleep(.5)
 else:sys.exit('timeout')
