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
let readyVersion='';
function updateNotice(){
 if(!readyVersion)return;
 $('updateNotice').hidden=false;
 $('updateMessage').textContent=t('نسخهٔ '+readyVersion+' دانلود شد و آمادهٔ نصبه.','Version '+readyVersion+' downloaded and ready to install.');
 $('installUpdate').textContent=t('خروج و نصب آپدیت','Exit and install update');
 $('installUpdate').disabled=busy||loading;
}
host.addEventListener('message',({data:[cmd,a,b,key,failed]})=>{
 switch(cmd){
 case 'updateReady':readyVersion=a;updateNotice();break;
 case 'closePanelFirst':
  $('updateMessage').textContent=t('برای نصب آپدیت، اول پنجرهٔ شناور رو ببند.','Close the floating window first to install the update.');
  break;
 case 'preferences':
  $('startup').checked=a;
  $('startup').disabled=!key;
  $('closing').value=b?'tray':'exit';
  $('closing').disabled=false;
  $('windowError').hidden=!failed;
  windowHintText();
  break;
 case 'chunk':if(+a===generation){waiting=false;chunk=b;const cb=resume;resume=null;cb?.()}break;
 case 'started':active=true;resume?.();if(!floating){newBatch();begin(true,'mic')}break;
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
  batch=false;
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

 $('shortcut').title=t('برای درج، کادر مقصد را فعال کن. متن جای محتوای کلیپ‌بورد را می‌گیرد.','Focus the destination first. Inserting replaces your clipboard.');
 $('shareFile').textContent=t('ذخیره و اشتراک','Save and share');
}
if(!floating){
 nightMode.onchange=()=>applyTheme(App.night());
 window.ondragover=e=>{e.preventDefault();if(!busy)document.body.classList.add('over')};
 window.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('over')};
 window.ondrop=e=>{
  e.preventDefault();document.body.classList.remove('over');
  if(!busy&&!document.querySelector('dialog[open]')&&e.dataTransfer.files.length){
   newBatch();host.postMessageWithAdditionalObjects(['drop'],Array.from(e.dataTransfer.files));
  }
 };
 window.addEventListener('load',()=>{if(desktop.testing){if(desktop.englishTest){en=true;render();applyTheme(true);selectLanguage('en')}else selectLanguage('fa');send('test')}});
}
