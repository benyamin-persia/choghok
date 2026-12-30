const $=id=>document.getElementById(id), out=$('out'), lang=$('lang'), test=location.hash==='#test';
// Migrate previous in-app preferences once, then rely on Android storage.
for(const key of ['ui','speech']){
 const old=localStorage.getItem(key);
 if(old!==null && (App.setting(key)||App.save(key,old)))localStorage.removeItem(key);
}
function save(key,value){
 if(!App.save(key,String(value)))statusText(t('تنظیم ذخیره نشد','Could not save preference'));
}
const isEnglish=mode=>mode==='auto'?App.systemLanguage()!=='fa':mode==='en';
let en=isEnglish(App.setting('ui')), live=false, busy=false, worker=null, seq=0, total=0, start=0, last=null, wasLive=false;
let previousTranscript=null;
const t=(fa,eng)=>en?eng:fa;
function statusText(s){$('state').textContent=s}
let originKind='';
function showSource(name){
 $('source').hidden=!originKind;
 $('kind').textContent=({mic:t('میکروفون','Microphone'),video:t('ویدیو','Video'),audio:t('صوت','Audio')})[originKind]||'';
 $('origin').textContent=name;
 $('origin').title=name;
}
function render(){
 refreshAccess();
 $('floatHeading').textContent=t('متن زنده روی برنامه‌های دیگر','Live text over other apps');
 populateLanguages();
 showSource($('origin').textContent);
 document.documentElement.dir=t('rtl','ltr');document.documentElement.lang=t('fa','en');
 document.querySelector('h1').textContent=t('چغک','Choghok');
 $('learn').textContent=t('آموزش استفاده از چغک','How to use Choghok');
 $('choose').ariaLabel=t('انتخاب زبان گفتار','Select speech language');
 $('transcriptTitle').textContent=t('متن گفتار','Transcript');
 $('audio').lastChild.textContent=t(' فایل صوتی',' Audio file');
 $('video').lastChild.textContent=t(' ویدیو',' Video');
 $('saveText').textContent=t('ذخیره','Save');
 $('clearText').title=$('clearText').ariaLabel=t('خالی کردن صفحه','Clear transcript');
 $('share').textContent=t('ارسال','Share');$('copy').textContent=t('کپی','Copy');
 $('cancel').textContent=t('لغو','Cancel');
 out.placeholder=t('متن رو اینجا می‌بینی…','Your transcript will appear here…');
 statusText('');
 controls();counts();metrics();preferences();
}
function pdfResult(ok){
 statusText(ok?t('فایل ذخیره شد','File saved'):t('فایل ساخته نشد','Could not create file'));
}
$('clearText').onclick=()=>{
 if(busy||!out.value.trim())return;
 previousTranscript=null;
 out.value=originKind='';
 last=null;total=0;
 $('typing').replaceChildren();
 showSource('');metrics();statusText('');
 counts();
};
function counts(){
 const n=out.value.trim()?out.value.trim().split(/\s+/).length:0;
 $('clearText').hidden=!n;
 $('clearText').disabled=busy;
 $('count').textContent=n?n.toLocaleString(t('fa','en'))+t(' واژه',n===1?' word':' words'):'';
 $('saveText').disabled=busy||!n; $('share').disabled=$('copy').disabled=!n;
}
function recordLabel(){
 $('label').textContent=!busy && $('mic').getAttribute('aria-disabled')==='true'?t('میکروفون در دسترس نیست','Microphone unavailable'):live?t('توقف ضبط','Stop recording'):busy?t('در حال تبدیل…','Transcribing…'):t('شروع ضبط','Tap to record');
}
function controls(){
 out.hidden=busy&&wasLive;
 $('typing').hidden=!out.hidden;
 $('floatOptions').hidden=busy;

 $('mic').classList.toggle('busy',busy);if(!live)level(0);
 recordLabel();
 $('mic').classList.toggle('live',live);$('mic').disabled=busy&&!live;
 $('cancel').hidden=!busy;
 for(const id of ['audio','video','lang','choose','learn'])$(id).disabled=busy;
}
function stopped(){App.stop();live=false;controls();statusText(t('در حال تکمیل متن…','Finishing…'))}
function release(){
 clearTimeout($('typing').typingTimer);seq++;worker?.terminate();worker=null;busy=live=false;App.cancel();
 if(!out.value && previousTranscript){
  out.value=previousTranscript.value;
  last=previousTranscript.last;
  originKind=previousTranscript.kind;
  showSource(previousTranscript.name);
 }
 previousTranscript=null;
 statusText('');metrics();controls();counts();out.scrollTop=out.scrollHeight;
}
function fail(s){release();statusText(s);if(test)App.report('ERROR '+s)}
function clockText(seconds){
 const parts=[Math.floor(seconds/60),Math.floor(seconds%60)];
 return parts.map(n=>n.toLocaleString(t('fa-IR','en-US'),{minimumIntegerDigits:2,useGrouping:false})).join(':');
}
function metrics(){
 $('metric').textContent=last?t('مدت صدا ','Duration ')+clockText(last.audio):'';
}
function next(id){
 if(seq!==id)return;
 const s=App.next();
 if(!s)return setTimeout(()=>next(id),25);
 if(s==='end'){worker.postMessage({end:true});return}
 const pcm=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 total+=pcm.byteLength/32000;
 worker.postMessage({pcm},[pcm]);
 if(!wasLive||live)statusText((live?t('در حال شنیدن','Listening'):t('در حال تبدیل','Transcribing'))+' · '+clockText(total));
}
async function begin(mic,kind){
 // A draft may be withdrawn. Keep the unsaved result until speech is committed.
 if(out.value)previousTranscript={value:out.value,kind:originKind,name:$('origin').textContent,last};
 $('typing').replaceChildren();
 originKind=kind;showSource('');
 const id=++seq;busy=true;wasLive=live=mic;start=performance.now();total=0;last=null;out.value='';metrics();controls();counts();
 statusText(t('در حال آماده‌سازی…','Preparing…'));
 const code=lang.value;
 const model=packFor(code);
 const state=new Transcript();
 let partialUpdates=0;
 try{
 const [wasm,vad,buf,source,parallel]=await recognitionAssets(model);
 if(seq!==id)return;
 worker=makeWorker(source);
 const error=e=>{if(seq===id){if(test)App.report(String(e));fail(t('اجرای مدل ناموفق بود.','Could not start the model.'))}};
 worker.onerror=e=>error(e.message);
 worker.onmessage=({data:m})=>{
  if(seq!==id)return;
  if(m.error)return error(m.error);
  if(m.ev?.length){
   out.value=state.update(m.ev);
   if(state.committed)previousTranscript=null;
   if(mic){
    drawLive($('typing'),state);
    if(state.draft.trim())partialUpdates++;
   }
   counts();out.scrollTop=out.scrollHeight;
  }
  if(m.next)next(id);
  if(m.done){
    const result={audio:total,elapsed:(performance.now()-start)/1000,compute:m.compute/1000};
    const text=state.committed.trim()||out.value;
    last=result;out.value=text;release();
    statusText(text?t('متن آماده است','Transcript ready'):t('گفتاری تشخیص داده نشد','No speech detected'));
    if(test)App.report(JSON.stringify({...result,threads:m.threads,beam:m.beam,steps:m.steps,code,partialUpdates,text}));
  }
 };
 worker.postMessage({...parallel,wasm,vad,model:buf,lang:code,live:mic},[wasm,vad,buf]);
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
 bars.forEach((bar,i)=>bar.style.height=live?(5+Math.min(1,peak/34)*heights[i%15]*(0.5+Math.random()))+'px':'');
}

function widgetHelp(){
 $('pinHelp').hidden=false;
 $('pinHelp').textContent=t('روی جای خالی صفحهٔ اصلی نگه دار، «ویجت‌ها» رو بزن و «چغک» رو انتخاب کن.','Touch and hold an empty spot on your home screen, tap Widgets and choose Choghok.');
}
function recordFromWidget(){
 if(busy||loading||accessPending)return;
 $('typingGuide')?.close();
 const dialog=document.querySelector('dialog[open]');
 if(dialog){
  if(dialog.id==='permissions')dialog.onclose=null;
  dialog.close();
 }
 openAccessHelp('mic');
}
function preferences(){
 $('pinLabel').textContent=t('افزودن ویجت ضبط سریع','Add quick recording widget');
 $('pinHelp').hidden=true;
 $('settings').ariaLabel=$('pt').textContent=t('تنظیمات و راهنما','Settings & help');
 $('close').ariaLabel=t('بستن','Close');
 $('pLang').textContent=t('زبان برنامه','App language');
 $('interface').options[0].text=t('خودکار','Auto');
 $('interface').value=App.setting('ui')||'fa';
 $('pTheme').textContent=t('ظاهر','Appearance');
 [t('خودکار','Auto'),t('روشن','Light'),t('تیره','Dark')].forEach((label,i)=>$('theme').options[i].text=label);
 $('theme').value=App.setting('theme')||'auto';
 $('helpTitle').textContent=t('چطور یه ویس رو به متن تبدیل کنم؟','How do I transcribe a voice message?');
 $('help').textContent=t('اول ویس رو روی گوشی ذخیره کن. زبان ویس رو انتخاب کن، بعد روی «فایل صوتی» بزن و ویس رو باز کن. برای فیلم هم همین کار رو با دکمه «ویدیو» انجام بده.','Save the message to your phone. Choose the language you hear, tap Audio file and open the recording. For a movie, choose Video instead.');
 $('limitsTitle').textContent=t('چرا بعضی کلمه‌ها اشتباه نوشته می‌شن؟','Why are some words wrong?');
 $('limits').textContent=t('وقتی چند نفر هم‌زمان حرف می‌زنن یا صدای محیط بلنده، چغک ممکنه بعضی کلمه‌ها رو اشتباه بشنوه. اگه توی فایل به چند زبان حرف می‌زنن، زبانی رو انتخاب کن که بیشتر می‌شنوی.','Background noise and overlapping voices can make words hard to catch. If you hear several languages, choose the one spoken most.');
 $('privacyTitle').textContent=t('متنم کجا ذخیره می‌شه؟','Where is my transcript saved?');
 $('privacy').textContent=t('چغک تاریخچه نگه نمی‌داره. برای نگه داشتن متن، «ذخیره» یا «ارسال» رو بزن. تایپ شناور متن رو مستقیم وارد برنامه مقصد می‌کنه و اون برنامه ممکنه متن رو ذخیره کنه.','Choghok keeps no transcript history. Use Save or Share to keep your text. Voice typing writes into another app, which may save what you dictate.');
 $('recordTitle').textContent=t('اگه از برنامه خارج بشم چی می‌شه؟','Can I switch apps?');
 $('recordHelp').textContent=t('ضبط معمولی با خروج از چغک متوقف می‌شه. برای زیرنویس از «صدای گوشی» و برای نوشتن پیام از «تایپ شناور» استفاده کن. موقع تایپ، عوض کردن کادر ضبط رو متوقف می‌کنه.','Regular recording stops when you leave Choghok. Use Device audio for captions or Voice typing to dictate a message. Switching fields stops dictation.');
 $('aboutTitle').textContent=t('درباره چغک','About Choghok');
 $('accessTitle').textContent=t('چغک چه مجوزهایی می‌خواد و چرا؟','Which permissions does Choghok need and why?');
 $('accessHeading').textContent=t('دسترسی‌های چغک','App permissions');
 $('accessIntro').textContent=t('برای تبدیل گفتار، صدا و متن از گوشی خارج نمی‌شن.','Your speech and text stay on your device.');
 $('accessClose').ariaLabel=t('بستن','Close');
 $('sourceLabel').textContent=t('کد چغک در گیت‌هاب','View source on GitHub');
 $('sourceNote').textContent=t('کاربرد مجوزها رو در کد همین نسخه ببین.','Check permissions in this version’s code.');
 const version=App.versionName();
 $('about').textContent=t('چغک '+version.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]).replaceAll('.','٫'),'Choghok '+version)+'\nTinyASR · GPL-3.0-or-later\nVazirmatn · OFL 1.1\ngithub.com/ohmydevops/choghok';
 $('done').textContent=t('انجام شد','Done');
 $('interface').disabled=busy;
}
function paintAccessList(){
 const state=accessState();
 const items=[
  ['blue','M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3',
   t('میکروفون','Microphone'),t('برای ضبط و تایپ صوتی. اندروید برای دریافت صدای گوشی هم این مجوز رو می‌خواد.','For recording and dictation. Android also requires it to capture playback audio.')],
  ['purple','M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 21h6M10 8l5 3-5 3Z',
   t('اشتراک صفحه','Screen sharing'),t('برای زیرنویس فقط صدای ویدیو رو می‌گیره. تصویر صفحه ضبط نمی‌شه.','Captions use playback audio only. The screen image is never recorded.')],
  ['teal','M3 13V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M4 12h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1ZM7 16h4m3 0h3',
   t('نمایش روی برنامه‌ها','Display over other apps'),t('نوار زیرنویس رو روی ویدیو نشون می‌ده.','Shows the caption bar over your video.')],
  ['blue','M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM4 8l8 1 8-1m-8 1v5m-5 7 5-7 5 7',
   t('دسترس‌پذیری','Accessibility'),t('تایپ شناور حرف‌هات رو در کادر فعال می‌نویسه. توی کادر رمز کار نمی‌کنه.','Voice typing writes in the active field. Password fields are excluded.')],
  ['purple','M3 12h3l2-6 4 13 4-15 2 8h3',
   t('سرویس پیش‌زمینه','Foreground service'),t('برای ادامه تایپ و زیرنویس در برنامه‌های دیگه.','Keeps floating tools running in other apps.')],
  ['teal','M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM13 3v6h6M9 13h6M9 17h4',
   t('انتخاب فایل','File access'),t('فقط فایلی رو باز می‌کنه که خودت انتخاب کنی.','Only the file you choose is opened.')],
  ['blue','M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01',
   t('اینترنت و وضعیت اتصال','Network access'),t('برای بررسی نسخه جدید و دانلود زبان‌ها.','Checks for updates and downloads languages.')]
 ];
 $('accessList').replaceChildren(...items.map(([color,path,name,reason],index)=>{
  const li=document.createElement('li');
  li.innerHTML='<span aria-hidden="true" class="glyph '+color+'"><svg width="21" height="21" viewBox="0 0 24 24"><path d="'+path+'"/></svg></span><div><strong></strong><span class="explain"></span></div>';
  li.querySelector('strong').textContent=name;
  const status=permissionStatus(index,state);
  if(status){const badge=document.createElement('small');badge.textContent=status;li.querySelector('strong').append(badge)}
  li.querySelector('.explain').textContent=reason;
  return li;
 }));
}
function openAccess(){
 paintAccessList();
 const prefs=$('prefs'), dialog=$('permissions'), scroll=prefs.scrollTop;
 dialog.onclose=()=>{prefs.showModal();$('accessTitle').focus({preventScroll:true});prefs.scrollTop=scroll};
 dialog.onclick=e=>{if(e.target===dialog && e.clientY<dialog.getBoundingClientRect().top)dialog.close()};
 prefs.close();dialog.showModal();$('accessList').scrollTop=0;
}
function openPrefs(){preferences();$('prefs').showModal()}
$('prefs').onclick=e=>{if(e.target===$('prefs')&&e.clientY<$('prefs').getBoundingClientRect().top)$('prefs').close()};
$('interface').onchange=e=>{save('ui',e.target.value);en=isEnglish(e.target.value);render()};
$('theme').onchange=e=>save('theme',e.target.value);
const packs={}, labels={}, priority=['fa','en','tr','ar','de','fr','ru','es','it','pt','az','uk'];
for(const pack of JSON.parse(Models.languages())){
 for(const {code,fa,en,native} of pack.languages){
  packs[code]=[pack.key,Math.round(pack.size/100000)/10];
  labels[code]=[fa,en,native];
 }
}
function populateLanguages(){
 const current=lang.value||'fa';
 const codes=Object.keys(labels).sort((a,b)=>{
  const rank=c=>priority.includes(c)?priority.indexOf(c):priority.length;
  return rank(a)-rank(b)||t(...labels[a]).localeCompare(t(...labels[b]),t('fa','en'));
 });
 lang.replaceChildren(...codes.map(code=>new Option(t(...labels[code]),code)));
 lang.value=current;
 $('choose').textContent=lang.selectedOptions[0].textContent+' · '+lang.value.split(/[-_]/)[0];
}
populateLanguages();
$('findLang').oninput=paintLanguages;
const packFor=code=>packs[code][0];
let target='',loading=false;
function selectLanguage(code){
 lang.value=code;save('speech',code);
 $('choose').textContent=lang.selectedOptions[0].textContent+' · '+lang.value.split(/[-_]/)[0];
}
function openLanguages(){
 $('languageTitle').textContent=t('زبان گفتار','Speech language');
 $('langClose').ariaLabel=t('بستن','Close');
 $('abort').textContent=t('لغو دانلود','Cancel');
 $('findLang').placeholder=t('جست‌وجوی زبان','Search languages');
 $('findLang').value='';
 $('packs').scrollTop=0;
 if(!loading)transfer('idle',0);else paintLanguages();
 $('languages').showModal();
}
function paintLanguages(){
 const list=$('packs');
 list.replaceChildren();
 const norm=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').trim();
 const query=norm($('findLang').value);
 const available={};
 for(const opt of lang.options){
  const code=opt.value;
  if(query&&!norm(labels[code].join(' ')).includes(query))continue;
  const installed=available[packFor(code)]??=Models.installed(packFor(code));
  const button=document.createElement('button'),badge=document.createElement('span');
  button.textContent=opt.textContent;
  if(!installed)badge.textContent=t('دانلود '+packs[code][1].toLocaleString('fa')+' مگ','Download '+packs[code][1]+' MB');
  if(!installed)button.append(badge);
  button.setAttribute('aria-pressed',String(lang.value===code));
  button.disabled=loading;
  button.onclick=()=>{
   if(installed){selectLanguage(code);$('languages').close();return}
   target=code;transfer('checking',0);Models.download(packFor(code));
  };
  list.append(button);
 }
 if(!list.children.length)list.textContent=t("زبانی پیدا نشد","No languages found");
}
function transfer(state,value){
 const states={
  picker:t('انتخاب‌گر فایل در دسترس نیست. برنامهٔ فایل‌ها را در تنظیمات فعال کن.','File picker unavailable. Enable Files in Settings.'),
  idle:'',
  checking:value?t('در حال بررسی لینک دوم…','Checking the second link…'):t('در حال بررسی دسترسی به فایل…','Checking file availability…'),
  offline:t('اتصال اینترنت قطع شده. بعد از اتصال دوباره امتحان کن.','You’re offline. Reconnect and try again.'),
  network:t('به لینک دانلود دسترسی نداریم. شبکه رو عوض کن یا با VPN امتحان کن.','Download unavailable. Try a different network or VPN.'),
  storage:t('فضای خالی گوشی کافی نیست.','Not enough space on this device.'),
  server:t('سرور پاسخ مناسبی نداد. کمی بعد دوباره امتحان کن.','Server unavailable. Try again later.'),
  invalid:t('فایل کامل نیست یا با این زبان مطابقت نداره.','The file is incomplete or does not match the language.'),
  cancelled:t('دانلود لغو شد.','Download cancelled.'),
  transfer:t('در حال دریافت مدل','Getting model')+' · '+value+'%',
  done:'',
  busy:t('دانلود قبلی هنوز تموم نشده.','Another download is in progress.')
 };
 const previous=loading;
 loading=['checking','transfer','busy'].includes(state);
 $('langStatus').textContent=states[state]??states.network;
 $('downloadBar').hidden=state!=='transfer';$('downloadBar').value=value;
 $('abort').hidden=!loading;
 $('importBtn').hidden=!target||!['network','offline','server','invalid','picker'].includes(state);
 $('importBtn').textContent=t('انتخاب فایل از گوشی','Import from device')+' · '+(target?packFor(target)+'.tzf.gz':'');
 if(state==='done'&&target){
  if(!busy)selectLanguage(target);
  if($('languages').open)$('languages').close();
 }
 if(state==='idle'||previous!==loading)paintLanguages();
}
function resumeImport(code){
 if(loading || !Object.hasOwn(packs,code))return;
 target=code;
 transfer('checking',0);
 if(!$('languages').open)openLanguages();
}
$('importBtn').onclick=()=>{transfer('checking',0);App.importModel(packFor(target),target)};
const preferred=App.setting('speech');
selectLanguage(Object.hasOwn(packs,preferred)&&Models.installed(packFor(preferred))?preferred:'fa');
render();if(test)App.fixture();

window.offerUpdate = version => {
 if(test || busy || loading || out.value || document.hidden || document.querySelector('dialog[open]'))return;
 $('updateTitle').textContent=t('چغک '+version+' آماده‌ست','Choghok '+version+' is available');
 $('updateInfo').textContent=t('نسخه جدید رو از گیت‌هاب دانلود می‌کنی؟','Download the new version from GitHub?');
 $('updateDownload').textContent=t('دانلود','Download');
 $('updateLater').textContent=t('بعداً','Later');
 $('update').showModal();
};
if(!test)App.pageReady?.();

function openExport(){
 $('exportTitle').textContent=t('ذخیره متن','Save transcript');
 $('formatLabel').textContent=t('نوع فایل','File type');
 $('fileLabel').textContent=t('نام فایل','File name');
 $('fileClose').ariaLabel=t('بستن','Close');
 $('saveFile').textContent=t('ذخیره','Save');
 $('shareFile').textContent=t('ارسال فایل','Share file');
 $('filename').value=t('چغک','Choghok')+'-'+new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('files').showModal();
}
function createFile(share){
 $('files').close();App.export(out.value,en,$('format').value,$('filename').value,share);
}
