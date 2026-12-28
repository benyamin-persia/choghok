const $=id=>document.getElementById(id), out=$('out'), lang=$('lang'), test=location.hash==='#test';
let en=localStorage.ui==='en', live=false, busy=false, worker=null, seq=0, total=0, start=0, text='', last=null, wasLive=false;
const t=(fa,eng)=>en?eng:fa;
function statusText(s){$('state').textContent=s}
function toggle(){en=!en;localStorage.ui=en?'en':'fa';render()}
function render(){
 document.documentElement.dir=t('rtl','ltr');document.documentElement.lang=t('fa','en');
 document.querySelector('h1').textContent=t('چُغُک','Choghok');
 $('ui').textContent=t('English','فارسی');
 const titles=document.querySelectorAll('b');
 lang.setAttribute('aria-label',t('زبان گفتار','Speech language'));titles[0].textContent=t('زبان گفتار','Speech language');titles[1].textContent=t('متن گفتار','Transcript');
 $('audio').lastChild.textContent=t(' فایل صوتی',' Audio file');
 $('video').lastChild.textContent=t(' ویدیو',' Video');
 $('share').textContent=t('اشتراک‌گذاری','Share');$('copy').textContent=t('کپی متن','Copy');
 $('cancel').textContent=t('لغو','Cancel');
 out.placeholder=t('متن رو اینجا می‌بینی…','Your transcript will appear here…');
 statusText(t('برای شروع، ضبط کن یا یه فایل انتخاب کن.','Start recording or choose a file.'));
 controls();counts();metrics();preferences();
}
function counts(){
 const n=out.value.trim()?out.value.trim().split(/\s+/).length:0;
 $('count').textContent=n?n.toLocaleString(t('fa','en'))+t(' واژه',n===1?' word':' words'):'';
 $('share').disabled=$('copy').disabled=!n;
}
function controls(){
 $('mic').classList.toggle('busy',busy);if(!live)level(0);
 $('label').textContent=live?t('توقف ضبط','Stop recording'):busy?t('در حال تبدیل…','Transcribing…'):t('شروع ضبط','Tap to record');
 $('mic').classList.toggle('live',live);$('mic').disabled=busy&&!live;
 $('cancel').hidden=!busy;out.readOnly=busy;
 for(const id of ['audio','video','lang','ui'])$(id).disabled=busy;
}
function stopped(){App.stop();live=false;controls();statusText(t('در حال تکمیل متن…','Finishing…'))}
function release(){seq++;worker?.terminate();worker=null;busy=live=false;App.cancel();controls();counts()}
function fail(s){release();statusText(s);if(test)App.report('ERROR '+s)}
function metrics(){
 $('metric').textContent=!last?'':t('صدا ','Audio ')+last.audio.toFixed(1)+t(' ثانیه · زمان ','s · Elapsed ')+last.elapsed.toFixed(2)+t(' ثانیه','s')+(wasLive?'':' · '+(last.audio/last.elapsed).toFixed(1)+'×');
}
function next(id){
 if(seq!==id)return;
 const s=App.next();
 if(!s)return setTimeout(()=>next(id),25);
 if(s==='end'){worker.postMessage({end:true});return}
 const pcm=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 total+=pcm.byteLength/32000;
 worker.postMessage({pcm},[pcm]);
 statusText((live?t('در حال شنیدن','Listening'):t('در حال تبدیل','Transcribing'))+' · '+total.toFixed(1)+t(' ثانیه','s'));
}
function words(a){return (a||[]).map(w=>(w.join?'':' ')+w.text).join('')}
async function begin(mic){
 const id=++seq;busy=true;wasLive=live=mic;start=performance.now();total=0;last=null;text=out.value='';metrics();controls();counts();
 statusText(t('در حال آماده‌سازی…','Preparing…'));
 const code=lang.value;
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
    if(test)App.report(JSON.stringify({...last,text:out.value}));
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
 $('pFont').textContent=t('اندازهٔ متن','Text size');
 [...$('font').options].forEach((o,i)=>o.textContent=t(['کوچک','معمولی','بزرگ'][i],['Small','Medium','Large'][i]));
 $('pMotion').textContent=t('حرکت موج صدا','Animate waveform');
 $('pTime').textContent=t('نمایش زمان تبدیل','Show processing time');
 $('helpTitle').textContent=t('چطور یه ویس رو به متن تبدیل کنم؟','How do I transcribe a voice message?');
 $('help').textContent=t('اول ویس رو روی گوشی ذخیره کن. توی چُغُک زبان ویس رو انتخاب کن، بعد روی «فایل صوتی» بزن و ویس رو باز کن. برای فیلم هم همین کار رو با دکمهٔ «ویدیو» انجام بده.','Save the message to your phone. Choose the language you hear, tap Audio file and open the recording. For a movie, choose Video instead.');
 $('limitsTitle').textContent=t('چرا بعضی کلمه‌ها اشتباه نوشته می‌شن؟','Why are some words wrong?');
 $('limits').textContent=t('وقتی چند نفر هم‌زمان حرف می‌زنن یا صدای محیط بلنده، چُغُک ممکنه بعضی کلمه‌ها رو اشتباه بشنوه. اگه توی فایل به چند زبان حرف می‌زنن، زبانی رو انتخاب کن که بیشتر می‌شنوی. برای اصلاح متن هم روی همون کلمه بزن.','Background noise and overlapping voices can make words hard to catch. If you hear several languages, choose the one spoken most. Tap any word in the transcript to edit it.');
 $('privacyTitle').textContent=t('متنم کجا ذخیره می‌شه؟','Where is my transcript saved?');
 $('privacy').textContent=t('متن فقط همین‌جا می‌مونه. قبل از بستن برنامه یا شروع کار بعدی، متن رو کپی کن یا از «اشتراک‌گذاری» بفرستش به برنامهٔ یادداشت‌هات. چُغُک صدات رو از گوشی بیرون نمی‌فرسته.','The text stays on this screen. Before closing the app or starting again, copy it or tap Share to send it to your notes. Your audio stays on your phone.');
 $('recordTitle').textContent=t('اگه از برنامه خارج بشم چی می‌شه؟','Can I switch apps?');
 $('recordHelp').textContent=t('اگه در حال ضبط باشی، ضبط متوقف می‌شه. برای تبدیل فایل‌های طولانی هم بهتره چُغُک رو باز بذاری تا متن کامل بشه.','Leaving the app stops recording. For long files, keep Choghok open until the transcript is ready.');
 $('aboutTitle').textContent=t('دربارهٔ چُغُک','About Choghok');
 $('about').textContent=t('چُغُک ۰٫۱','Choghok 0.1')+'\nTinyASR · GPL-3.0-or-later\nVazirmatn · OFL 1.1\ngithub.com/ohmydevops/choghok';
 $('reset').textContent=t('بازگرداندن تنظیمات اولیه','Reset preferences');
 $('font').value=localStorage.size||'17';out.style.fontSize=$('font').value+'px';
 $('timing').checked=localStorage.timing!=='false';$('metric').hidden=!$('timing').checked;
 $('motion').checked=localStorage.motion!=='false';
 bars.forEach(b=>{b.style.animationPlayState=$('motion').checked?'running':'paused';if(!$('motion').checked)b.style.height=''});
 $('interface').disabled=busy;$('reset').disabled=busy;
}
function openPrefs(){preferences();$('prefs').showModal()}
$('prefs').onclick=e=>{if(e.target===$('prefs')&&e.clientY<$('prefs').getBoundingClientRect().top)$('prefs').close()};
$('interface').onchange=toggle;
$('font').onchange=()=>{localStorage.size=$('font').value;preferences()};
for(const key of ['motion','timing'])$(key).onchange=()=>{localStorage[key]=$(key).checked;preferences()};
function resetPrefs(){localStorage.clear();en=false;lang.value='fa';render()}
lang.onchange=()=>{localStorage.speech=lang.value};
lang.value=localStorage.speech||'fa';
render();if(test)App.fixture();
