// The native bridge owns grants and rechecks every step, including after Settings.
const accessState=()=>JSON.parse(App.accessState());
const accessNames=()=>({mic:t('میکروفون','Microphone'),typing:t('تایپ شناور','Voice typing'),device:t('صدای گوشی','Device audio')});
function reasonFor(key){
 return ({
  typingVersion:t('تایپ شناور به اندروید ۱۳ یا بالاتر نیاز داره. در این نسخه، دسترس‌پذیری نمی‌تونه از روش تایپ چغک استفاده کنه. داخل چغک ضبط کن و متن رو کپی کن.','Voice typing needs Android 13 or later for text input through Accessibility. Record in Choghok and copy the text instead.'),
  deviceVersion:t('اندروید قبل از نسخهٔ ۱۰ امکان دریافت صدای برنامه‌های دیگه رو به چغک نمی‌ده. فایل صوتی یا ویدیو رو باز کن.','Android versions before 10 cannot capture other apps’ playback audio. Open an audio or video file instead.'),
  noMic:t('اندروید میکروفونی روی این دستگاه گزارش نکرده. می‌تونی فایل صوتی یا ویدیو رو باز کنی.','Android reports no microphone on this device. You can still open audio or video files.'),
  audioPolicy:t('مدیر دستگاه اجازهٔ ضبط صدا رو بسته. می‌تونی فایل صوتی یا ویدیو باز کنی.','Your administrator blocked audio recording. You can still open audio or video files.'),
  micPolicy:t('مدیر دستگاه استفاده از میکروفون رو بسته. برای تغییرش با مدیر دستگاه تماس بگیر.','The device administrator disabled the microphone. Contact your administrator.'),
  overlayPolicy:t('مدیر دستگاه نمایش نوار روی برنامه‌ها رو بسته. فایل ویدیو رو داخل چغک باز کن.','Your administrator blocked overlays. Open your video in Choghok instead.'),
  capturePolicy:t('مدیر دستگاه اشتراک صفحه رو بسته. می‌تونی خود فایل ویدیو رو باز کنی.','Your administrator blocked screen sharing. Open the video file instead.'),
  busy:t('اول ضبط یا ابزار شناور قبلی رو متوقف کن.','Stop the current recording or floating tool first.'),
  model:t('مدل زبان در دسترس نیست. زبان گفتار رو دوباره انتخاب کن.','Speech model unavailable. Select your spoken language again.'),
  audio:t('مجوز ضبط صدا داده نشد. بدون این مجوز می‌تونی فایل باز کنی.','Audio permission was not granted. You can still open a file.'),
  accessibility:t('تایپ شناور هنوز وصل نشده. اگه خودت اجازه ندادی، می‌تونی «لغو» رو بزنی.','Voice typing is not connected yet. If you declined access, you can tap Cancel.'),
  overlay:t('نمایش روی برنامه‌ها هنوز خاموشه. اگر گوشی اجازه نمی‌ده، فایل ویدیو رو در چغک باز کن.','Overlay access is still off. If your device blocks it, open the video in Choghok.'),
  projection:t('اشتراک صفحه لغو شد. برای هر بار زیرنویس باید دوباره تأییدش کنی.','Screen sharing was cancelled. Android needs your approval for each caption session.'),
  missing:t('این صفحه مستقیم باز نشد. گزینهٔ زیر رو در تنظیمات گوشی جست‌وجو کن و برگرد.','Could not open this page. Search for the option below in Settings and return.'),
  muted:t('میکروفون گوشی خاموشه.','The device microphone is muted.'),
  start:t('ضبط شروع نشد. ضبط برنامه‌های دیگه رو ببند و دسترسی صدا رو بررسی کن.','Recording could not start. Stop other recordings and check audio access.'),
  picker:t('انتخاب‌گر فایل پیدا نشد. در تنظیمات برنامه‌ها، «فایل‌ها» رو فعال کن.','File picker unavailable. Enable Files under Settings → Apps.'),
  save:t('انتخاب محل ذخیره ممکن نیست. برنامهٔ فایل‌ها رو فعال کن یا «ارسال فایل» رو بزن.','Cannot choose a save location. Enable Files or use Share file.'),
  share:t('پنجرهٔ اشتراک باز نشد. متن رو کپی کن یا فایل رو ذخیره کن.','Sharing is unavailable. Copy your text or save a file.')
 })[key]||'';
}
function permissionStatus(index,s){
 const yes=t('فعال','Allowed'),no=t('غیرفعال','Off');
 return [
  s.micBlock?t('در دسترس نیست','Unavailable'):s.muted?t('میکروفون خاموش','Muted'):s.mic?yes:no,
  s.sdk<29?t('از اندروید ۱۰','Android 10+'):s.deviceBlock?t('محدود','Restricted'):t('هر بار با تأیید تو','Each session'),
  s.sdk<29?t('از اندروید ۱۰','Android 10+'):s.overlay?yes:no,
  s.sdk<33?t('از اندروید ۱۳','Android 13+'):s.connected?yes:no,
  s.active?t('در حال اجرا','Running'):t('هنگام استفاده','As needed'),
  t('فقط با انتخاب تو','By selection'),t('خودکار','Automatic')
 ][index];
}
function refreshAccess(){
 const s=accessState();
 const names=accessNames();
 for(const [kind,id,label,hint,normal] of [
  ['typing','voiceType','typeLabel','typeHint',t('تایپ در برنامه‌ها','Type in other apps')],
  ['device','captions','deviceLabel','deviceHint',t('ویدیو، پادکست و ویس','Videos & podcasts')]
 ]){
  const on=s.active===kind,block=!on && s[kind+'Block'];
  $(id).setAttribute('aria-pressed',String(on));
  $(id).setAttribute('aria-disabled',String(!!block));
  $(label).textContent=names[kind];
  $(hint).textContent=on?t('روشن • برای توقف بزن','On • Tap to stop'):
   block==='typingVersion'?t('از اندروید ۱۳','Android 13+'):
   block==='deviceVersion'?t('از اندروید ۱۰','Android 10+'):
   block?t('محدود • دلیل','Unavailable • Why?'):normal;
 }
 $('mic').setAttribute('aria-disabled',String(!!s.micBlock && !live));
 if(!busy)recordLabel();
 if($('permissions').open)paintAccessList();
 if($('accessHelp').open && accessKind && !accessPending)paintAccessHelp(s);
}
function phoneGuide(s){
 const make=(s.maker+' '+s.brand).toLowerCase();
 const samsung=make.includes('samsung'),xiaomi=/xiaomi|redmi|poco/.test(make);
 const brand=s.brand==='Android'?'':samsung?'Samsung':xiaomi?(/poco/i.test(s.brand)?'POCO':/redmi/i.test(s.brand)?'Redmi':'Xiaomi'):s.brand||s.maker;
 const menu=(fa,eng)=>s.locale==='en'?eng:s.locale==='fa'?fa:t(fa,eng);
 const section=samsung?menu('برنامه‌های نصب‌شده','Installed apps'):
  xiaomi?menu('عمومی ← برنامه‌های دانلودشده','General → Downloaded apps'):
  menu('برنامه‌های دانلودشده یا نصب‌شده','Downloaded or installed apps');
 const overlay=samsung?menu('نمایش در بالا','Appear on top'):menu('نمایش روی برنامه‌های دیگر','Display over other apps');
 const version=en?s.release:s.release.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 return {
  title:[brand,t('اندروید ','Android ')+version].filter(Boolean).join('  ·  '),
  accessibility:menu((samsung?'قابلیت دسترسی':'دسترس‌پذیری')+' ← «'+section+'»','Accessibility → '+section),
  enable:t('«'+s.service+'» رو روشن کن و برگرد.','Enable “'+s.service+'” and return.'),
  denied:menu('','App was denied access'),
  restricted:menu('مجاز کردن تنظیمات محدودشده','Allow restricted settings'),
  overlay:s.sdk<30?t('«'+overlay+'» رو برای «'+s.app+'» روشن کن و برگرد.','Allow “'+overlay+'” for '+s.app+' and return.'):
   t('در «'+overlay+'»، «'+s.app+'» رو روشن کن و برگرد.','In “'+overlay+'”, turn on '+s.app+' and return.'),
  appMic:t('مجوزها ← میکروفون رو باز کن، اجازه بده و برگرد.','Open Permissions → Microphone, allow access and return.'),
  allow:s.sdk>=30?t('برای میکروفون «'+menu('هنگام استفاده از برنامه','While using the app')+'» رو بزن.','For Microphone, choose “'+menu('هنگام استفاده از برنامه','While using the app')+'”.'):t('برای ضبط صدا «اجازه دادن» رو بزن.','Tap Allow to record audio.'),
  toggle:s.sdk>=31?t('در حریم خصوصی یا تنظیمات سریع، «دسترسی میکروفون» رو روشن کن و برگرد.','Turn on Microphone access in Privacy or Quick Settings, then return.'):t('میکروفون رو از حالت بی‌صدا خارج کن و دوباره بزن.','Unmute the microphone and try again.'),
  projection:s.sdk>=34?t('اشتراک صفحه رو تأیید کن. اگر پرسید، پخش‌کننده رو انتخاب کن.','Approve screen sharing. If asked to choose an app, select your player.'):t('برای دریافت صدای ویدیو «شروع» رو بزن.','Approve screen sharing to start captions.'),
  xiaomi
 };
}
let accessKind='',accessError='',accessPending=false;
function configureTypingGuideLink(button,restricted=false){
 button.type='button';
 button.className='typingGuideLink';
 button.setAttribute('aria-haspopup','dialog');
 button.setAttribute('aria-controls','typingGuide');
 button.textContent=restricted?t('راهنمای تصویری رفع محدودیت','Restriction guide'):t('راهنمای تصویری','Visual guide');
 button.onclick=()=>window.showTypingGuide(accessState(),restricted?'restricted':'setup',en);
}
document.getElementById('restricted').ontoggle=()=>configureTypingGuideLink($('accessGuide'),$('restricted').open);
function openFloat(){openAccessHelp('device')}
function toggleTyping(){openAccessHelp('typing')}
function openAccessHelp(kind,error=''){
 const s=accessState();
 if(accessPending&&!error)return;
 if(!error && s.active===kind)return App.stopFloating(kind);
 accessKind=kind;
 accessError=error||(s.active?'busy':'');
 accessPending=false;
 if(!error && !s.active && !s[kind+'Block'] && s.mic && !s.muted &&
   (kind==='mic'||kind==='typing'&&s.connected))return continueAccess();
 const dialog=$('accessHelp');
 $('restricted').open=kind==='typing'&&error==='accessibility'&&!s.connected;
 $('usage').open=false;
 paintAccessHelp(s);
 // On return from Settings, show the relevant help before repeating the setup steps.
 if($('restricted').open)$('accessSteps').before($('restricted'));
 else $('accessSteps').after($('restricted'));
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('.helpBody').scrollTop=0;
}
function paintAccessHelp(s){
 const kind=accessKind,device=kind==='device',typing=kind==='typing';
 const phone=phoneGuide(s),block=s[kind+'Block'];
 if(typing && s.connected && accessError==='accessibility')accessError='';
 const reason=block||accessError||(!device&&s.muted?'muted':'');
 const stop=!!block||['busy','model','picker','save','share'].includes(reason);
 $('phone').textContent=phone.title;
 $('accessTitleText').textContent=accessNames()[kind]||t('فایل و اشتراک','Files and sharing');
 const description=device?t('برای زیرنویس فقط صدای پخش رو می‌گیریم. تصویر صفحه ضبط نمی‌شه.','Only playback audio is used for captions. The screen image is never recorded.'):
  typing?t('چغک با دسترس‌پذیری، گفتارت رو در کادر فعال تایپ و اصلاح می‌کنه. صدا روی گوشی می‌مونه.','Choghok uses Accessibility to type and revise your dictation in the active field. Audio stays on your phone.'):
  t('برای ضبط، به میکروفون نیاز داریم. صدا روی گوشی می‌مونه.','Choghok needs microphone access to transcribe your speech on this phone.');
 $('accessMessage').textContent=reasonFor(reason)||description;
 const steps=[];
 if(!stop){
  if(!device && (s.muted||reason==='start'&&s.sdk>=31))steps.push(phone.toggle);
  if(typing&&!s.connected)steps.push(phone.accessibility,phone.enable);
  if(device&&!s.overlay)steps.push(phone.overlay);
  if(!s.mic)steps.push(s.settings?phone.appMic:device?t('برای دریافت صدا، اجازهٔ میکروفون بده.','Allow microphone access for playback audio.'):phone.allow);
  if(device)steps.push(phone.projection);
  if(device&&s.sdk===29&&reason==='overlay')steps.push(t('در اندروید ۱۰ نسخهٔ Go، فعال کردن این مجوز برای اولین بار ممکن نیست.','Android 10 Go edition cannot grant new overlay permissions.'));
  if(device&&phone.xiaomi&&reason==='overlay')steps.push(t('در بعضی مدل‌ها «مجوزهای دیگر» و «نمایش پنجره‌های بازشو» رو هم بررسی کن.','Some models also list “Display pop-up windows” under Other permissions.'));
 }
 $('accessSteps').replaceChildren(...steps.map((text,i)=>{
  const li=document.createElement('li'),num=document.createElement('span');
  num.ariaHidden='true';num.textContent=(i+1).toLocaleString(t('fa','en'));
  li.append(num,document.createTextNode(text));return li;
 }));
 $('restricted').hidden=stop||!typing||s.connected;
 if($('restricted').hidden)$('restricted').open=false;
 $('accessGuide').hidden=$('restricted').hidden;
 configureTypingGuideLink($('accessGuide'),$('restricted').open);
 $('restrictedTitle').textContent=phone.denied?
  t('پیام «'+phone.denied+'» رو دیدی یا گزینه قفله؟','Is the switch locked or did you see “'+phone.denied+'”?'):
  t('گزینه قفله یا اندروید دسترسی رو محدود کرده؟','Is the switch locked or did Android restrict access?');
 const where=phone.xiaomi?t('پایین صفحه «اطلاعات برنامه» یا در منوی ⋮','at the bottom of App info or in the ⋮ menu'):t('در منوی ⋮ «اطلاعات برنامه»','in App info → ⋮');
 $('restrictedText').textContent=t('فقط اگه اندروید دسترسی رو محدود کرده و به منبع نصب اعتماد داری، دنبال «'+phone.restricted+'» '+where+' بگرد.','Only if Android restricted access and you trust the source, look for “'+phone.restricted+'” '+where+'.');
 $('infoButton').textContent=t('اطلاعات برنامه','App info');
 $('usage').hidden=stop||!typing;
 $('usageTitle').textContent=t('چطور تایپ کنم؟','How do I dictate?');
 $('typeDemo').hidden=!typing;
 $('scene').hidden=stop||!device||!!reason;
 $('typeSteps').textContent=t('روی کادر متن معمولی بزن. دکمه در کادر رمز ظاهر نمی‌شه.','Tap a regular text field. Password fields are excluded.');
 for(const icon of $('typeDemo').querySelectorAll('b'))icon.dataset.lang=lang.value.split(/[-_]/)[0].toUpperCase();
 $('typeSpeak').textContent=t('روی لوگو بزن و حرف بزن.','Tap the logo and speak.');
 $('typeFinish').textContent=t('برای پایان، دکمه قرمز رو بزن.','Tap the red button to finish.');
 $('typeResult').textContent=t('سلام، کی می‌رسی؟','Hi, when will you arrive?');
 $('episode').textContent=t('طبقه ۲۴، هوش مصنوعی چیست؟','Floor 24 • What is AI?');
 $('sampleText').textContent=t('مثلاً وقتی حرف می‌زنیم…','When we speak…');
 $('exampleCopy').textContent=t('کپی کل متن','Copy all');
 $('accessGo').hidden=stop;
 $('accessGo').disabled=accessPending;
 $('accessGo').textContent=!device&&s.muted&&s.sdk>=31?t('حریم خصوصی','Privacy settings'):typing&&!s.connected?t('موافقم، ادامه','Agree and continue'):
  s.settings&&!s.mic&&(!device||s.overlay)?t('اطلاعات برنامه','App info'):reason?t('تلاش دوباره','Try again'):t('ادامه','Continue');
 $('accessCancel').textContent=stop?t('بستن','Close'):t('لغو','Cancel');
}
function continueAccess(){
 if(accessPending||!accessKind)return;
 const s=accessState();
 if(s[accessKind+'Block']||s.active)return accessProblem(accessKind,'busy');
 accessPending=true;
 $('accessGo').disabled=true;
 App.startAccess(accessKind,en,lang.value,packFor(lang.value));
}
function accessProblem(kind,error){openAccessHelp(kind,error)}
function fileProblem(error){openAccessHelp('file',error)}
function accessStarted(){
 accessPending=false;
 accessKind='';
 $('accessHelp').close();
}
// Cancel synchronously. A queued close event could cancel a later recording.
function dismissAccess(){
 if(accessPending)App.cancelAccess();
 accessPending=false;
 accessKind='';
 $('accessHelp').close();
}
document.getElementById('accessHelp').oncancel=e=>{
 e.preventDefault();
 dismissAccess();
};
