const $=id=>document.getElementById(id), out=$('out'), lang=$('lang'), test=location.hash==='#test';
// Migrate previous in-app preferences once, then rely on Windows profile.
for(const key of ['ui','speech']){
 const old=localStorage.getItem(key);
 if(old!==null && (App.setting(key)||App.save(key,old)))localStorage.removeItem(key);
}
function save(key,value){
 if(!App.save(key,String(value)))statusText(t('تنظیم ذخیره نشد','Could not save preference'));
}
const isEnglish=mode=>mode==='auto'?App.systemLanguage()!=='fa':mode==='en';
let en=isEnglish(App.setting('ui')), live=false, busy=false, worker=null, seq=0, total=0, start=0, text='', last=null, wasLive=false;
const t=(fa,eng)=>en?eng:fa;
function statusText(s){$('state').textContent=s;window.studioMode?.status()}
let originKind='';
function showSource(name){
 $('source').hidden=!originKind;
 $('kind').textContent=({mic:t('میکروفون','Microphone'),video:t('ویدیو','Video'),audio:t('صوت','Audio')})[originKind]||'';
 $('origin').textContent=name;
 $('origin').title=name;
}
let deviceMode=false;
function openFloat(device){
 deviceMode=device;
 showExample(device);
 $('floatStart').textContent=t('ادامه','Continue');
 $('floatCancel').textContent=t('لغو','Cancel');
 $('floatHelp').showModal();
}
function render(){
 $('updateTip').textContent=$('modelTip').textContent=t('اگه دانلود کُنده، با VPN روشن و خاموش هم امتحان کن.','Slow download? Try with your VPN on and off.');
 $('floatHeading').textContent=t('متن زنده روی برنامه‌های دیگر','Live text over other apps');
 $('deviceLabel').textContent=t('صدای سیستم','System audio');
 $('deviceHint').textContent=t('ویدیو، پادکست و ویس','Videos & podcasts');
 $('micLabel').textContent=t('میکروفون','Microphone');
 $('micHint').textContent=t('حرف بزن و متن را کپی کن','Speak and copy text');
 populateLanguages();
 showSource($('origin').textContent);
 document.documentElement.dir=t('rtl','ltr');document.documentElement.lang=t('fa','en');
 document.querySelector('h1').textContent=t('چُغُک','Choghok');
 $('learn').textContent=t('آموزش استفاده از چُغُک','How to use Choghok');
 $('transcriptTitle').textContent=t('متن گفتار','Transcript');
 $('audio').lastChild.textContent=t(' فایل صوتی',' Audio file');
 $('video').lastChild.textContent=t(' ویدیو',' Video');
 $('clearText').title=$('clearText').ariaLabel=t('خالی کردن صفحه','Clear transcript');
 $('share').textContent=t('ارسال','Share');$('copy').textContent=t('کپی','Copy');
 $('cancel').textContent=t('لغو','Cancel');
 out.placeholder=t('متن رو اینجا می‌بینی…','Your transcript will appear here…');
 statusText('');
 controls();counts();metrics();preferences();desktopLabels();designLabels();
 window.studioMode?.localize();
}
function pdfResult(ok){
 statusText(ok?t('فایل ذخیره شد','File saved'):t('فایل ساخته نشد','Could not create file'));
}
$('clearText').onclick=()=>{
 if(busy||batch||!out.value.trim())return;
 newBatch();currentFile=text='';
 out.value=originKind='';
 last=null;total=0;
 $('typing').replaceChildren();
 showSource('');metrics();statusText('');
 window.studioMode?.clearPaper();
 counts();
};
function counts(){updatePaper();
 window.studioMode?.sync();
 const n=out.value.trim()?out.value.trim().split(/\s+/).length:0;
 $('clearText').hidden=!n;
 $('clearText').disabled=busy||batch;
 $('count').textContent=n?n.toLocaleString(t('fa','en'))+t(' واژه',n===1?' word':' words'):'';
 $('saveWord').disabled=$('savePdf').disabled=busy||!n; $('share').disabled=$('copy').disabled=!n;
}
function controls(){
 updateNotice();
 out.hidden=busy&&wasLive;
 $('typing').hidden=!out.hidden;
 $('floatOptions').hidden=busy;

 $('mic').classList.toggle('busy',busy);if(!live)level(0);
 $('label').textContent=live?t('توقف ضبط','Stop recording'):busy?t('در حال تبدیل…','Transcribing…'):t('شروع ضبط','Start recording');
 $('mic').classList.toggle('live',live);$('mic').disabled=busy&&!live;
 $('cancel').hidden=!busy;
 for(const id of ['audio','video','lang','choose','learn'])$(id).disabled=busy;
 window.studioMode?.state();
}
function stopped(){App.stop();live=false;controls();statusText(t('در حال تکمیل متن…','Finishing…'))}
function release(){clearTimeout($('typing').typingTimer);seq++;worker?.terminate();worker=null;busy=live=false;App.cancel();controls();counts();out.scrollTop=out.scrollHeight}
function fail(s){
 if(desktop.testing)send('report',s);
 if(batch&&results.length)out.value=results.map(r=>r.name+'\n'+r.value).join('\n\n')+'\n\n'+out.value;
 batch=false;
 release();statusText(s);if(test)App.report('ERROR '+s);
}
function metrics(){
 $('metric').textContent=last?t('مدت صدا ','Duration ')+clockText(last.audio):'';
}
function next(id){
 if(seq!==id)return;
 const s=App.next();
 if(!s)return resume=()=>next(id);
 if(s==='end'){worker.postMessage({end:true});return}
 const pcm=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 if(live)window.studioMode?.listen(pcm);
 total+=pcm.byteLength/32000;
 worker.postMessage({pcm},[pcm]);
 if(!wasLive||live)statusText((live?t('در حال شنیدن','Listening'):t('در حال تبدیل','Transcribing'))+' · '+clockText(total));
}
async function begin(mic,kind){
 $('typing').replaceChildren();
 originKind=kind;showSource('');
 const previous=mic&&window.studioMode?.enabled()?out.value.trimEnd():'';
 const prefix=previous?previous+'\n\n':'';
 const id=++seq;busy=true;wasLive=live=mic;start=performance.now();total=0;last=null;text='';out.value=previous;metrics();controls();counts();
 statusText(t('در حال آماده‌سازی…','Preparing…'));
 const code=lang.value;
 const model=packFor(code);
 const state=new Transcript();
 let partialUpdates=0;
 try{
 const [wasm,vad,buf,source,parallel]=await recognitionAssets(model);
 if(seq!==id)return;
 worker=makeWorker(source);
 const error=e=>{if(seq===id){if(desktop.testing)send('report',String(e));fail(t('اجرای مدل ناموفق بود.','Could not start the model.'))}};
 worker.onerror=e=>error(e.message);
 worker.onmessage=({data:m})=>{
  if(seq!==id)return;
  if(m.done && desktop.testing)send('report',JSON.stringify({threads:m.threads,beam:m.beam,steps:m.steps,compute:m.compute}));
  if(m.error)return error(m.error);
  if(m.ev?.length){
   out.value=(prefix+state.update(m.ev)).trimEnd();
   text=state.committed;
   if(mic){
    drawLive($('typing'),prefix?{committed:prefix+state.committed,draft:state.draft}:state);
    if(state.draft.trim())partialUpdates++;
   }
   counts();out.scrollTop=out.scrollHeight;
  }
  if(m.next)next(id);
  if(m.done){
    last={audio:total,elapsed:(performance.now()-start)/1000,compute:m.compute/1000};
    if(text.trim())out.value=prefix+text.trim();
    metrics();release();
    statusText(out.value!==previous?t('متن آماده است','Transcript ready'):t('گفتاری تشخیص داده نشد','No speech detected'));
    if(!mic)finishFile();if(test)App.report(JSON.stringify({...last,code,partialUpdates,text:out.value}));
  }
 };
 worker.postMessage({...parallel,wasm,vad,model:buf,lang:code,live:mic},[wasm,vad,buf]);
 }catch(e){if(seq===id)fail(String(e))}
}

window.applyTheme=night=>{
 document.documentElement.classList.toggle('dark',night);
 send('appearance',en,night);
};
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

function preferences(){
 $('settings').ariaLabel=$('pt').textContent=t('تنظیمات و راهنما','Settings & help');
 $('close').ariaLabel=t('بستن','Close');
 $('pLang').textContent=t('زبان برنامه','App language');
 $('interface').options[0].text=t('خودکار','Auto');
 $('interface').value=App.setting('ui')||'fa';
 $('pTheme').textContent=t('ظاهر','Appearance');
 [t('خودکار','Auto'),t('روشن','Light'),t('تیره','Dark')].forEach((label,i)=>$('theme').options[i].text=label);
 $('theme').value=App.setting('theme')||'auto';
 $('pClosing').textContent=t('با بستن پنجره','When I close the window');
 $('closing').options[0].text=t('خروج کامل','Quit Choghok');
 $('closing').options[1].text=t('انتقال کنار ساعت','Minimize to tray');
 $('windowError').textContent=t('این تنظیم ذخیره نشد. دوباره تلاش کن.','Could not save this setting. Please try again.');
 windowHintText();
 $('helpTitle').textContent=t('چطور یه ویس رو به متن تبدیل کنم؟','How do I transcribe a voice message?');
 $('help').textContent=t('اول ویس رو روی رایانه ذخیره کن. زبان ویس رو انتخاب کن، بعد روی «فایل صوتی» بزن و ویس رو باز کن. برای فیلم هم همین کار رو با دکمه «ویدیو» انجام بده.','Save the message to your PC. Choose the language you hear, tap Audio file and open the recording. For a movie, choose Video instead.');
 $('limitsTitle').textContent=t('چرا بعضی کلمه‌ها اشتباه نوشته می‌شن؟','Why are some words wrong?');
 $('limits').textContent=t('وقتی چند نفر هم‌زمان حرف می‌زنن یا صدای محیط بلنده، چُغُک ممکنه بعضی کلمه‌ها رو اشتباه بشنوه. اگه توی فایل به چند زبان حرف می‌زنن، زبانی رو انتخاب کن که بیشتر می‌شنوی.','Background noise and overlapping voices can make words hard to catch. If you hear several languages, choose the one spoken most.');
 $('privacyTitle').textContent=t('متنم کجا ذخیره می‌شه؟','Where is my transcript saved?');
 $('privacy').textContent=t('در حالت چُغُکی، ضبط بعدی به ادامهٔ متن اضافه می‌شه. در صفحهٔ اصلی، ضبط یا فایل جدید جای متن قبلی رو می‌گیره. قبل از بستن برنامه، از صفحهٔ اصلی متن رو با PDF یا Word ذخیره کن یا با «ارسال» بفرست. صدا روی رایانه می‌مونه. دریافت زبان‌ها و به‌روزرسانی‌ها اینترنت می‌خواد.','Choghoki mode appends each recording. A new recording or file in the main view replaces the text. Before closing the app, use PDF, Word or Share in the main view to keep a copy. Audio stays on your PC. Language downloads and updates use the internet.');
 $('recordTitle').textContent=t('اگه از برنامه خارج بشم چی می‌شه؟','Can I switch apps?');
 $('recordHelp').textContent=t('ضبط در پس‌زمینه ادامه دارد. با کوچک کردن پنجره، چُغُک کنار ساعت می‌ماند. برای درج متن، کادر مقصد را فعال کن و Ctrl+Alt+V بزن. متن جای محتوای کلیپ‌بورد را می‌گیرد.','Minimize to the tray to keep recording. Focus a text field and press Ctrl+Alt+V to insert the transcript, replacing your clipboard.');
 $('aboutTitle').textContent=t('درباره چُغُک','About Choghok');
 const version=t(desktop.version.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]).replaceAll('.','٫'),desktop.version);
 $('appVersion').textContent=t('نسخه ','Version ')+version;
 $('about').textContent=t('چُغُک ','Choghok ')+version+'\nTinyASR · GPL-3.0-or-later\nVazirmatn · OFL 1.1\ngithub.com/ohmydevops/choghok';
 $('done').textContent=t('انجام شد','Done');
 $('interface').disabled=busy;
}
function windowHintText(){
 $('windowHint').hidden=$('closing').value!=='tray';
 $('windowHint').textContent=t('برای خروج کامل، روی آیکون چغک کنار ساعت راست‌کلیک کن و «خروج» رو بزن.','To quit, right-click the Choghok tray icon and choose Exit.');
}
function openPrefs(){preferences();send('preferences');$('prefs').showModal();$('prefs').querySelector('.prefsBody').scrollTop=0}
$('closing').onchange=e=>{e.target.disabled=true;send('preferences','closeToTray',e.target.value==='tray')};
$('prefs').onclick=e=>{if(e.target===$('prefs')&&e.clientY<$('prefs').getBoundingClientRect().top)$('prefs').close()};
$('interface').onchange=e=>{save('ui',e.target.value);en=isEnglish(e.target.value);render();applyTheme(App.night())};
$('theme').onchange=e=>save('theme',e.target.value);
const packs={}, labels={}, priority=['fa','en','tr','ar','de','fr','ru','es','it','pt','az','uk'];
for(const pack of JSON.parse(Models.languages())){
 for(const {code,fa,en,native} of pack.languages){
  packs[code]=[pack.key,Math.round(pack.size/100000)/10];
  labels[code]=[fa,en,native];
 }
}
function showSpeechLanguage(){
 const name=lang.selectedOptions[0].textContent;
 $('choose').textContent=name;
 $('choose').ariaLabel=t('زبان گفتار، ','Speech language, ')+name;
}
function populateLanguages(){
 const current=lang.value||'fa';
 const codes=Object.keys(labels).sort((a,b)=>{
  const rank=c=>priority.includes(c)?priority.indexOf(c):priority.length;
  return rank(a)-rank(b)||t(...labels[a]).localeCompare(t(...labels[b]),t('fa','en'));
 });
 lang.replaceChildren(...codes.map(code=>new Option(t(...labels[code]),code)));
 lang.value=current;
 showSpeechLanguage();
}
populateLanguages();
$('findLang').oninput=paintLanguages;
const packFor=code=>packs[code][0];
let target='',loading=false;
function selectLanguage(code){
 lang.value=code;save('speech',code);
 showSpeechLanguage();
 window.studioMode?.language();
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
function packSize(code){
 const mb=packs[code][1];
 return t(mb.toLocaleString('fa')+' مگابایت',mb+' MB');
}
function paintLanguages(){
 const list=$('packs');
 list.replaceChildren();
 const norm=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').trim();
 const query=norm($('findLang').value);
 const available={};
 for(const opt of lang.options){
  const code=opt.value;
  if(query&&query!==norm(code)&&!norm(labels[code].join(' ')).includes(query))continue;
  const installed=available[packFor(code)]??=Models.installed(packFor(code));
  const button=document.createElement('button'),badge=document.createElement('span');
  button.textContent=opt.textContent;
  const receiving=loading&&code===target;
  button.classList.toggle('receiving',receiving);
  badge.textContent=receiving?t('در حال دریافت','In progress'):
   lang.value===code?t('✓ انتخاب شده','✓ Selected'):
   installed?t('نصب شده','Installed'):t('دانلود ','Download ')+packSize(code);
  button.append(badge);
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
  idle:'',
  checking:value?t('در حال بررسی لینک دوم…','Checking the second link…'):t('در حال بررسی دسترسی به فایل…','Checking file availability…'),
  offline:t('اتصال اینترنت قطع شده. بعد از اتصال دوباره امتحان کن.','You’re offline. Reconnect and try again.'),
  network:t('به لینک دانلود دسترسی نداریم. شبکه رو عوض کن یا با VPN امتحان کن.','Download unavailable. Try a different network or VPN.'),
  storage:t('فضای خالی رایانه کافی نیست.','Not enough space on this device.'),
  server:t('سرور پاسخ مناسبی نداد. کمی بعد دوباره امتحان کن.','Server unavailable. Try again later.'),
  invalid:t('فایل کامل نیست یا با این زبان مطابقت نداره.','The file is incomplete or does not match the language.'),
  cancelled:t('دانلود لغو شد.','Download cancelled.'),
  transfer:t('در حال دریافت مدل','Getting model')+' · '+value+'%',
  done:'',
  busy:t('دانلود قبلی هنوز تموم نشده.','Another download is in progress.')
 };
 const previous=loading;
 loading=['checking','transfer','busy'].includes(state);
 updateNotice();
 $('downloadInfo').hidden=state==='idle'||state==='done';
 $('downloadName').textContent=target?t(...labels[target])+' · '+packSize(target):'';
 $('langStatus').textContent=states[state]??states.network;
 $('downloadBar').hidden=!loading;
 $('modelTip').hidden=state!=='transfer';
 if(state==='transfer')$('downloadBar').value=value;
 else $('downloadBar').removeAttribute('value');
 $('abort').hidden=!loading;
 $('importBtn').hidden=!target||!['network','offline','server','invalid'].includes(state);
 $('importBtn').textContent=t('انتخاب فایل از رایانه','Import from device')+' · '+(target?packFor(target)+'.tzf.gz':'');
 if(state==='done'&&target){
  if(!busy)selectLanguage(target);
  if($('languages').open)$('languages').close();
 }
 if(state==='idle'||previous!==loading)paintLanguages();
}
$('importBtn').onclick=()=>{transfer('checking',0);App.importModel(packFor(target))};
const preferred=App.setting('speech');
selectLanguage(Object.hasOwn(packs,preferred)&&Models.installed(packFor(preferred))?preferred:'fa');
render();if(test)App.fixture();
// Start polling once the localized update UI is listening.
send('updateStatus');

function openExport(format){
 $('files').dataset.format=format;
 $('exportTitle').textContent=t('ذخیره به صورت ','Save as ')+(format==='pdf'?'PDF':'Word');
 $('fileLabel').textContent=t('نام فایل','File name');
 $('fileClose').ariaLabel=t('بستن','Close');
 $('saveFile').textContent=t('ذخیره','Save');
 $('shareFile').textContent=t('ذخیره و اشتراک','Save and share');
 $('filename').value=t('چُغُک','Choghok')+'-'+new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('files').showModal();
 $('filename').select();
}
function createFile(share){
 $('files').close();App.export(out.value,en,$('files').dataset.format,$('filename').value,share);
}
