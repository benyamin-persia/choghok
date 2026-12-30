const host=chrome.webview, send=(...args)=>host.postMessage(args.map(String));
const floating=location.pathname.endsWith('panel.html');
let resume;let generation=0, waiting=false, chunk='', active=false;
let results=[], skipped=[], remaining=0, currentFile='', batch=false;
if(desktop.testing){
 window.onerror=(msg,url,line)=>send('report',msg+' '+url+' '+line);
 window.onunhandledrejection=e=>send('report',String(e.reason));
}
function pull(){
 if(chunk){
  const value=chunk; chunk='';
  if(!floating && live && value!=='end'){
   const bytes=atob(value);let peak=0;
   for(let i=1;i<bytes.length;i+=4)peak=Math.max(peak,Math.abs((bytes.charCodeAt(i)<<24)>>24));
   level(peak);
  }
  return value;
 }
 if(!waiting&&active){waiting=true;send('read',generation)}
 return '';
}
function resetAudio(){resume=null;generation++;waiting=active=false;chunk='';send('cancel')}
const Panel={
 next:pull,stop:()=>send('stop'),close:()=>send('close'),resize:m=>send('resize',m),
 copy:s=>{send('copy',s);return true},
 ready:()=>send('mic',device),
 error:()=>{resetAudio();done=true;expand();caption.textContent=t('دریافت صدا یا اجرای مدل ناموفق بود. تنظیمات صدا را بررسی کن.','Check your audio device and model.');stopBtn.textContent=t('بستن','Close');stopBtn.disabled=false;worker?.terminate()}
};
const nightMode=matchMedia('(prefers-color-scheme:dark)');
const App={
 setting:k=>localStorage.getItem('win.'+k),
 save(k,v){localStorage.setItem('win.'+k,v);if(k==='theme')applyTheme(App.night());return true},
 systemLanguage:()=>navigator.language.split('-')[0],
 night:()=>App.setting('theme')==='dark'||App.setting('theme')!=='light'&&nightMode.matches,
 mic:()=>send('mic',false),stop:Panel.stop,next:pull,cancel:resetAudio,
 pick:video=>{newBatch();send('pick',video)},
 overlay:(...args)=>send('overlay',...args),copy:s=>{send('copy',s);statusText(t('کپی شد','Copied'))},
 share:s=>send('share',s),
 export:(s,english,format,name,reveal)=>send('export',s,format,name,reveal),
 importModel:key=>send('model',key,true)
};
const Models={
 languages:()=>desktop.catalog,installed:key=>desktop.installed.includes(key),
 download:key=>send('model',key,false),cancel:()=>send('abort')
};
function newBatch(){results=[];skipped=[];remaining=0;batch=false}
function finishFile(){
 if(!batch)return;
 results.push({name:currentFile,value:out.value});
 send('nextFile');
}
function printText(value){
 const paper=document.createElement('article');paper.id='print';
 for(const line of value.split('\n')){
  const p=document.createElement('div');p.dir='auto';p.textContent=line||' ';paper.append(p);
 }
 document.body.append(paper);
}
let updateState='idle',updateVersion='',updateSize=0,promptPending=false,speedTimer;
function updateLocked(){return updateState==='downloading'||updateState==='verifying'}
function canReview(){return ['available','ready','downloadFailed'].includes(updateState)}
function downloadSpeed(bytes){
 if(bytes>=1048576)return number(bytes/1048576,1)+t(' مگابایت بر ثانیه',' MiB/s');
 if(bytes>=1024)return number(bytes/1024,bytes<10240?1:0)+t(' کیلوبایت بر ثانیه',' KiB/s');
 return number(bytes)+t(' بایت بر ثانیه',' B/s');
}
function showUpdateProgress(percent,received,speed){
 $('updateProgress').value=percent;
 $('updatePercent').textContent=number(percent)+t('٪','%');
 $('updatePercent').style.setProperty('--done',percent+'%');
 $('updateAmount').textContent=number(received/1048576,1)+t(' از ',' of ')+number(updateSize/1048576,1)+t(' مگابایت',' MiB');
 $('updateRate').hidden=updateState!=='downloading';
 if(updateState==='downloading'){
  $('updateSpeed').textContent=received?downloadSpeed(speed):t('در حال اتصال…','Connecting…');
  // The host sends samples only when data arrives.
  if(received)speedTimer=setTimeout(()=>{$('updateSpeed').textContent=downloadSpeed(0)},2000);
 }
}
function showUpdate(){
 if(!canReview() && !updateLocked())return;
 if(busy||loading||batch||active){promptPending=true;return}
 const prompt=$('updatePrompt');
 if(!prompt.open)prompt.showModal();
 promptPending=false;
}
function updateNotice(){
 const ready=updateState==='ready',failed=updateState==='downloadFailed',locked=updateLocked();
 const version=updateVersion;
 const message={
  idle:'',
  checking:t('در حال بررسی نسخه جدید…','Checking for updates…'),
  current:t('آخرین نسخه نصب است.','You’re up to date.'),
  offline:t('برای بررسی به اینترنت وصل شو.','Connect to the internet to check.'),
  unsupported:t('به‌روزرسانی برای این نسخه فعال نیست.','Updates are unavailable in this build.'),
  elevated:t('چغک را بدون دسترسی مدیر اجرا کن.','Run Choghok without administrator privileges.'),
  checkFailed:t('بررسی نسخه جدید انجام نشد.','Couldn’t check for updates.'),
  available:t('نسخه '+version+' منتشر شد.','Version '+version+' is available.'),
  downloadFailed:t('دریافت نسخه '+version+' کامل نشد.','Couldn’t download version '+version+'.'),
  downloading:t('دانلود نسخه '+version,'Downloading version '+version),
  verifying:t('در حال بررسی فایل به‌روزرسانی…','Verifying the update…'),
  ready:t('نسخه '+version+' آماده نصب است.','Version '+version+' is ready to install.')
 }[updateState];
 $('installedVersion').textContent=t('نسخه نصب‌شده ','Installed version ')+desktop.version;
 $('updateStatus').textContent=message;
 const review=t('مشاهده به‌روزرسانی','View update');
 $('reviewUpdate').textContent=review;
 $('reviewUpdate').disabled=busy||loading||batch||active;
 $('checkUpdate').textContent=canReview()?review:t('بررسی به‌روزرسانی','Check for updates');
 $('checkUpdate').disabled=locked||['checking','unsupported','elevated'].includes(updateState)
     ||canReview()&&$('reviewUpdate').disabled;
 $('checkUpdate').onclick=()=>canReview()?showUpdate():send('checkUpdate');
 $('updateNotice').hidden=!canReview();
 $('updateMessage').textContent=message;
 const prompt=$('updatePrompt');
 $('updateTransfer').hidden=!locked;
 $('updateTip').hidden=updateState!=='downloading';
 if(!canReview()&&!locked){
  promptPending=false;
  if(prompt.open)prompt.close();
  return;
 }
 const size=(updateSize/1048576).toLocaleString(t('fa','en'),{maximumFractionDigits:1});
 $('updateTitle').textContent=message;
 $('updateBody').textContent=locked?
  t('تا پایان دانلود و بررسی فایل، چغک در دسترس نیست.','Choghok is paused until the update is verified.'):
  ready?t('چغک کامل بسته شود و نسخه جدید نصب شود؟ اگر متنی ذخیره نکرده‌ای، «بعداً» را بزن و اول آن را ذخیره کن.','Quit Choghok and install the update? Choose Later to save any unsaved transcript first.'):
  failed?t('اتصال اینترنت و فضای دیسک را بررسی کن و دوباره تلاش کن.','Check your connection and free disk space, then try again.'):
  t('به‌روزرسانی دانلود شود؟ حجم فایل '+size+' مگابایت است. تا پایان دانلود، امکان استفاده از چغک را نداری.','Download this '+size+' MiB update? Choghok will be unavailable during the download.')+
  (out.value.trim()?t(' اگر متن را ذخیره نکرده‌ای، اول «بعداً» را بزن و آن را ذخیره کن.',' Choose Later to save your transcript first.'):'');
 $('updateProgress').ariaLabel=t('درصد دانلود به‌روزرسانی','Update download progress');
 $('updateAccept').hidden=locked;
 $('updateAccept').disabled=busy||loading||batch||active;
 $('updateAccept').textContent=ready?t('خروج و نصب','Exit and install'):failed?t('تلاش دوباره','Retry'):t('دانلود','Download');
 $('updateLater').textContent=locked?t('لغو دانلود','Cancel download'):t('بعداً','Later');
 $('updateLater').onclick=()=>locked?send('cancelUpdate'):prompt.close();
 prompt.oncancel=e=>{if(updateLocked())e.preventDefault()};
 prompt.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()};
 $('updateAccept').onclick=e=>{
  if(e.detail<=1)send(ready?'installUpdate':'downloadUpdate',version);
 };
 if(promptPending||locked)showUpdate();
}
host.addEventListener('message',({data:[cmd,a,b,key,size,received,speed]})=>{
 switch(cmd){
 case 'updateState':
  if(!floating){
   const progressOnly=a==='downloading'&&updateState===a;
   updateState=a;updateVersion=b;updateSize=size;
   clearTimeout(speedTimer);
   if(updateLocked())showUpdateProgress(key,received,speed);
   if(progressOnly)break;
   promptPending=canReview();
   updateNotice();
   if(a==='ready'){
    // A cached ZIP may be ready before a second click on Download lands.
    $('updateLater').focus();
    $('updateAccept').disabled=true;
    setTimeout(()=>{if(updateState==='ready')updateNotice()},500);
   }
  }
  break;
 case 'showUpdate':showUpdate();break;
 case 'updateBusy':
  $('updateBody').textContent=t('اول پنجره شناور را ببند و صبر کن تا کار جاری تمام شود.','Close the floating window and wait for the current task to finish first.');
  break;
 case 'installFailed':
  $('updateBody').textContent=t('نصب شروع نشد. دسترسی پوشه برنامه را بررسی کن و دوباره تلاش کن.','Could not start the installer. Check access to the app folder and retry.');
  break;
 case 'preferences':
  $('closing').value=a?'tray':'exit';
  $('closing').disabled=false;
  $('windowError').hidden=!b;
  windowHintText();
  break;
 case 'chunk':if(+a===generation){waiting=false;chunk=b;const cb=resume;resume=null;cb?.()}break;
 case 'started':active=true;resume?.();if(!floating){newBatch();begin(true,'mic')}break;
 case 'dictate':
  if(!floating&&!busy&&!document.querySelector('dialog[open]'))App.overlay(false,en,lang.value,packFor(lang.value),a);
  break;
 case 'toggle':
  if(floating){if(!done&&!stopping)stopBtn.click();else if(done)expand()}
  else if(live)stopped();
  else if(!busy&&!document.querySelector('dialog[open]'))App.overlay(false,en,lang.value,packFor(lang.value));
  break;
 case 'insert':send('insert',floating?transcript:out.value,a);break;
 case 'error':
  if(floating)Panel.error();
  else fail(t('فایل یا دستگاه صدا در دسترس نیست. تنظیمات صدا و مجوز میکروفون را بررسی کن.','Check the file, sound device and microphone permissions.'));
  break;
 case 'file':
  batch=active=true;remaining=b;currentFile=a;
  begin(false,/\.(mp4|mov|mkv|avi|webm|wmv)$/i.test(a)?'video':'audio');
  showSource(a+(b?' · '+t('باقی‌مانده ','Remaining ')+number(b):''));
  break;
 case 'skip':skipped.push(a);break;
 case 'finished':
  batch=false;updateNotice();counts();
  if(results.length>1){
   out.value=results.map(r=>r.name+'\n'+(r.value||t('بدون گفتار','No speech'))).join('\n\n');
   showSource(number(results.length)+t(' فایل',' files'));last=null;metrics();counts();out.scrollTop=0;
  }
  if(skipped.length)statusText(t('خوانده نشد · ','Could not open · ')+skipped.join('، '));
  if(desktop.testing){
   send('report',JSON.stringify({results,skipped,langs:lang.options.length,width:document.body.scrollWidth,height:document.body.scrollHeight}));
   App.export(out.value,en,'docx','sample',false);
  }
  break;
 case 'transfer':if(a==='done')desktop.installed.push(key);transfer(a,b);break;
 case 'shareFallback':send('export',a,'txt','Choghok',true);break;case 'saved':
  pdfResult(a);
  if(desktop.testing){send('report',b+' '+a);if(b==='docx')App.export(out.value,en,'pdf','sample',false);else send('report','done')}
  break;
 }
});
function desktopLabels(){
 $('drop').textContent=t('یک یا چند فایل را اینجا رها کن','Drop one or more files here');

 $('shortcutTitle').textContent=t('میانبرهای صفحه‌کلید','Keyboard shortcuts');
 $('shortcutHint').textContent=t('برای تایپ مستقیم یا درج متن، اول کادر مقصد را انتخاب کن. درج متن، محتوای کلیپ‌بورد را جایگزین می‌کند.','Focus the destination field before dictating or inserting text. Inserting text replaces the clipboard contents.');
 $('shareFile').textContent=t('ذخیره و اشتراک','Save and share');
}
if(!floating){
 nightMode.onchange=()=>applyTheme(App.night());
 window.ondragover=e=>{e.preventDefault();if(!busy&&!document.querySelector('dialog[open]'))document.body.classList.add('over')};
 window.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('over')};
 window.ondrop=e=>{
  e.preventDefault();document.body.classList.remove('over');
  if(!busy&&!document.querySelector('dialog[open]')&&e.dataTransfer.files.length){
   newBatch();host.postMessageWithAdditionalObjects(['drop'],Array.from(e.dataTransfer.files));
  }
 };
 window.addEventListener('load',()=>{if(desktop.testing){if(desktop.englishTest){en=true;render();applyTheme(true);selectLanguage('en')}else selectLanguage('fa');send('test')}});
}
