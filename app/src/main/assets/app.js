const $=id=>document.getElementById(id), out=$('out'), lang=$('lang'), test=location.hash==='#test';
// Migrate previous in-app preferences once, then rely on Android storage.
for(const key of ['ui','speech','motion','timing']){
 const old=localStorage.getItem(key);
 if(old!==null && (App.setting(key)||App.save(key,old)))localStorage.removeItem(key);
}
function save(key,value){
 if(!App.save(key,String(value)))statusText(t('تنظیم ذخیره نشد','Could not save preference'));
}
let en=App.setting('ui')==='en', live=false, busy=false, worker=null, seq=0, total=0, start=0, text='', last=null, wasLive=false;
const t=(fa,eng)=>en?eng:fa;
function statusText(s){$('state').textContent=s}
function toggle(){en=!en;save('ui',en?'en':'fa');render()}
let originKind='',detected='',buffered=[];
function showSource(name){
 $('source').hidden=!originKind;
 $('kind').textContent=({mic:t('میکروفون','Microphone'),video:t('ویدیو','Video'),audio:t('صوت','Audio')})[originKind]||'';
 if(detected)$('kind').textContent+=' · '+lang.querySelector('option[value="'+detected+'"]').textContent;
 $('origin').textContent=name;
 $('origin').title=name;
}
function render(){
 showSource($('origin').textContent);
 document.documentElement.dir=t('rtl','ltr');document.documentElement.lang=t('fa','en');
 document.querySelector('h1').textContent=t('چُغُک','Choghok');
 $('auto').textContent=t('خودکار','Auto');
 $('ui').textContent=t('English','فارسی');
 const titles=document.querySelectorAll('b');
 lang.setAttribute('aria-label',t('زبان گفتار','Speech language'));titles[0].textContent=t('زبان گفتار','Speech language');titles[1].textContent=t('متن گفتار','Transcript');
 $('audio').lastChild.textContent=t(' فایل صوتی',' Audio file');
 $('video').lastChild.textContent=t(' ویدیو',' Video');
 $('pdf').textContent=t('خروجی','Export');$('share').textContent=t('ارسال متن','Share text');$('copy').textContent=t('کپی متن','Copy');
 $('cancel').textContent=t('لغو','Cancel');
 out.placeholder=t('متن رو اینجا می‌بینی…','Your transcript will appear here…');
 statusText(t('برای شروع، ضبط کن یا یه فایل انتخاب کن.','Start recording or choose a file.'));
 controls();counts();metrics();preferences();
}
function pdfResult(ok){
 statusText(ok?t('فایل ذخیره شد','File saved'):t('فایل ساخته نشد','Could not create file'));
}
function counts(){
 const n=out.value.trim()?out.value.trim().split(/\s+/).length:0;
 $('count').textContent=n?n.toLocaleString(t('fa','en'))+t(' واژه',n===1?' word':' words'):'';
 $('pdf').disabled=busy||!n; $('share').disabled=$('copy').disabled=!n;
}
function controls(){
 $('mic').classList.toggle('busy',busy);if(!live)level(0);
 $('label').textContent=live?t('توقف ضبط','Stop recording'):busy?t('در حال تبدیل…','Transcribing…'):t('شروع ضبط','Tap to record');
 $('mic').classList.toggle('live',live);$('mic').disabled=busy&&!live;
 $('cancel').hidden=!busy;out.readOnly=busy;
 for(const id of ['audio','video','lang','ui'])$(id).disabled=busy;
}
function stopped(){App.stop();live=false;controls();statusText(t('در حال تکمیل متن…','Finishing…'))}
function release(){buffered=[];seq++;worker?.terminate();worker=null;busy=live=false;App.cancel();controls();counts()}
function fail(s){release();statusText(s);if(test)App.report('ERROR '+s)}
function metrics(){
 $('metric').textContent=!last?'':t('صدا ','Audio ')+last.audio.toFixed(1)+t(' ثانیه · زمان ','s · Elapsed ')+last.elapsed.toFixed(2)+t(' ثانیه','s')+(wasLive?'':' · '+(last.audio/last.elapsed).toFixed(1)+'×');
}
function next(id){
 if(seq!==id)return;
 const s=buffered.length?buffered.shift():App.next();
 if(!s)return setTimeout(()=>next(id),25);
 if(s==='end'){worker.postMessage({end:true});return}
 const pcm=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 total+=pcm.byteLength/32000;
 worker.postMessage({pcm},[pcm]);
 statusText((live?t('در حال شنیدن','Listening'):t('در حال تبدیل','Transcribing'))+' · '+total.toFixed(1)+t(' ثانیه','s'));
}
function words(a){return (a||[]).map(w=>(w.join?'':' ')+w.text).join('')}
async function begin(mic,kind){
 detected='';buffered=[];originKind=kind;showSource('');
 const id=++seq;busy=true;wasLive=live=mic;start=performance.now();total=0;last=null;text=out.value='';metrics();controls();counts();
 statusText(t('در حال آماده‌سازی…','Preparing…'));
 let code=lang.value;
 if(code==='auto'){
  try{code=await detectLanguage(id)}
  catch(e){if(seq===id)fail(t('زبان مشخص نشد. زبان صدا رو انتخاب کن.','Choose a language and try again.'));return}
  if(id!==seq)return;
  detected=code;showSource($('origin').textContent);
  statusText(t('در حال آماده‌سازی…','Preparing…'));
 }
 const model=({en:'en-ru-uk',tr:'tr-az'})[code]||code;
 const asset=async name=>{const r=await fetch(name);if(!r.ok)throw Error(name);return r.arrayBuffer()};
 try{
 const [wasm,vad,buf,source]=await Promise.all(['tinyasr.wasm','silero_vad.onnx.pack',model+'.tzf.pack','engine.js'].map(asset));
 if(seq!==id)return;
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 worker=new Worker(url);URL.revokeObjectURL(url);
 const error=e=>{if(seq===id){if(test)App.report(String(e));fail(t('اجرای مدل ناموفق بود.','Could not start the model.'))}};
 worker.onerror=e=>error(e.message);
 worker.onmessage=({data:m})=>{
  if(seq!==id)return;
  if(m.error)return error(m.error);
  if(m.ev){
   let partial='';
   for(const e of m.ev){
    if(e.type==='commit')text+=words(e.words);
    if(e.type==='replace')text=words(e.words);
    if(e.type==='partial')partial=words(e.open)+words(e.tail);
   }
   out.value=(text+partial).trim();counts();out.scrollTop=out.scrollHeight;
  }
  if(m.next)next(id);
  if(m.done){
    last={audio:total,elapsed:(performance.now()-start)/1000,compute:m.compute/1000};
    out.value=text.trim();metrics();release();
    statusText(out.value?t('متن آماده است','Transcript ready'):t('گفتاری تشخیص داده نشد','No speech detected'));
    if(test)App.report(JSON.stringify({...last,code,text:out.value}));
  }
 };
 worker.postMessage({wasm,vad,model:buf,lang:code,live:mic},[wasm,vad,buf]);
 }catch(e){if(seq===id)fail(String(e))}
}

window.applyTheme=night=>document.documentElement.classList.toggle('dark',night);
applyTheme(App.night());
const heights=[6,14,25,10,34,54,19,10,33,62,42,16,35,19,8];
for(const wave of document.querySelectorAll('.wave')){
 heights.forEach((h,i)=>{
  const bar=document.createElement('i');
  bar.style.cssText='--h:'+h+'px;--d:-'+(i*.31)+'s;--a:'+(0.22+i*.04);
  wave.append(bar);
 });
}
const bars=document.querySelectorAll('.wave i');
function level(peak){
 if(!$('motion').checked)return;
 bars.forEach((bar,i)=>bar.style.height=live?(5+Math.min(1,peak/34)*heights[i%15]*(0.5+Math.random()))+'px':'');
}

function preferences(){
 $('settings').ariaLabel=$('pt').textContent=t('تنظیمات و راهنما','Settings & help');
 $('close').ariaLabel=t('بستن','Close');
 $('pLang').textContent=t('زبان برنامه','App language');
 $('interface').value=en?'en':'fa';
 $('pMotion').textContent=t('حرکت موج صدا','Animate waveform');
 $('pTime').textContent=t('نمایش زمان تبدیل','Show processing time');
 $('helpTitle').textContent=t('چطور یه ویس رو به متن تبدیل کنم؟','How do I transcribe a voice message?');
 $('help').textContent=t('اول ویس رو روی گوشی ذخیره کن. برای زبان ویس «خودکار» یا یکی از چهار زبان رو انتخاب کن، بعد روی «فایل صوتی» بزن و ویس رو باز کن. برای فیلم هم همین کار رو با دکمهٔ «ویدیو» انجام بده.','Save the message to your phone. Choose Auto or the language you hear, tap Audio file and open the recording. For a movie, choose Video instead.');
 $('limitsTitle').textContent=t('چرا بعضی کلمه‌ها اشتباه نوشته می‌شن؟','Why are some words wrong?');
 $('limits').textContent=t('وقتی چند نفر هم‌زمان حرف می‌زنن یا صدای محیط بلنده، چُغُک ممکنه بعضی کلمه‌ها رو اشتباه بشنوه. اگه توی فایل به چند زبان حرف می‌زنن، زبانی رو انتخاب کن که بیشتر می‌شنوی. برای اصلاح متن هم روی همون کلمه بزن.','Background noise and overlapping voices can make words hard to catch. If you hear several languages, choose the one spoken most. Tap any word in the transcript to edit it.');
 $('privacyTitle').textContent=t('متنم کجا ذخیره می‌شه؟','Where is my transcript saved?');
 $('privacy').textContent=t('متن فقط همین‌جا می‌مونه. قبل از بستن برنامه یا شروع کار بعدی، با «خروجی» ذخیره‌اش کن یا با «ارسال متن» بفرستش به برنامهٔ یادداشت‌هات. چُغُک صدات رو از گوشی بیرون نمی‌فرسته.','The text stays on this screen. Before closing the app or starting again, use Export or tap Share text to send it to your notes. Your audio stays on your phone.');
 $('recordTitle').textContent=t('اگه از برنامه خارج بشم چی می‌شه؟','Can I switch apps?');
 $('recordHelp').textContent=t('اگه در حال ضبط باشی، ضبط متوقف می‌شه. برای تبدیل فایل‌های طولانی هم بهتره چُغُک رو باز بذاری تا متن کامل بشه.','Leaving the app stops recording. For long files, keep Choghok open until the transcript is ready.');
 $('aboutTitle').textContent=t('دربارهٔ چُغُک','About Choghok');
 $('about').textContent=t('چُغُک ۰٫۱','Choghok 0.1')+'\nTinyASR · GPL-3.0-or-later\nVazirmatn · OFL 1.1\ngithub.com/ohmydevops/choghok';
 $('done').textContent=t('انجام شد','Done');
 $('timing').checked=App.setting('timing')!=='false';$('metric').hidden=!$('timing').checked;
 $('motion').checked=App.setting('motion')!=='false';
 bars.forEach(b=>{b.style.animationPlayState=$('motion').checked?'running':'paused';if(!$('motion').checked)b.style.height=''});
 $('interface').disabled=busy;
}
function openPrefs(){preferences();$('prefs').showModal()}
$('prefs').onclick=e=>{if(e.target===$('prefs')&&e.clientY<$('prefs').getBoundingClientRect().top)$('prefs').close()};
$('interface').onchange=toggle;
for(const key of ['motion','timing'])$(key).onchange=()=>{save(key,$(key).checked);preferences()};
lang.onchange=()=>{save('speech',lang.value)};
lang.value=App.setting('speech')||'fa';
render();if(test)App.fixture();

let word=false;
function formatFile(docx){
 word=docx;
 $('toPdf').classList.toggle('selected',!word);
 $('toWord').classList.toggle('selected',word);
}
function openExport(){
 $('exportTitle').textContent=t('خروجی متن','Export transcript');
 $('fileLabel').textContent=t('نام فایل','File name');
 $('fileClose').ariaLabel=t('بستن','Close');
 $('saveFile').textContent=t('ذخیره','Save');
 $('shareFile').textContent=t('ارسال فایل','Share file');
 $('filename').value=t('چُغُک','Choghok')+'-'+new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 formatFile(word);$('files').showModal();
}
function createFile(share){
 $('files').close();App.export(out.value,en,word,$('filename').value,share);
}

// Save the opening chunks for replay. Language detection must not consume the first words.
async function detectLanguage(id){
 statusText(t('دارم زبان رو تشخیص می‌دم…','Detecting language…'));
 const fetchAsset=async name=>{
  const response=await fetch(name);
  if(!response.ok)throw Error(name);
  return response.arrayBuffer();
 };
 const [wasm,model,source]=await Promise.all(['tinyasr.wasm','tinylid.bin.pack','lid.js'].map(fetchAsset));
 if(seq!==id)throw Error('cancelled');
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 const detector=new Worker(url);URL.revokeObjectURL(url);
 worker=detector;
 let ended=false,seconds=0,written=0;
 const speech=new Float32Array(8*16000);
 try{
  for(const goal of [4,8]){
   while(!ended && written<goal*16000 && seconds<20){
    if(id!==seq)throw Error('cancelled');
    const b64=App.next();
    if(!b64){await new Promise(resolve=>setTimeout(resolve,30));continue}
    buffered.push(b64);
    if(b64==='end'){ended=true;break}
    const a=new Int16Array(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer);
    seconds+=a.length/16000;
    let peak=0;
    for(const x of a)peak=Math.max(peak,Math.abs(x));
    if(peak>90||written>0){
     for(const x of a){if(written===speech.length)break;speech[written++]=x/32768}
    }
   }
   if(written<1600)throw Error('no speech');
   const scores=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('timeout')),20000);
    detector.onmessage=e=>{clearTimeout(timer);e.data.error?reject(Error(e.data.error)):resolve(e.data.scores)};
    detector.onerror=e=>{clearTimeout(timer);reject(Error(e.message))};
    detector.postMessage({wasm,model,pcm:speech.slice(0,written)});
   });
   const best=scores.find(x=>['fa','ar','tr','en'].includes(x.code));
   if(!best)throw Error('no language');
   if(best.prob>=0.60||ended||seconds>=20||goal===8)return best.code;
  }
 }finally{detector.terminate();if(worker===detector)worker=null}
}
