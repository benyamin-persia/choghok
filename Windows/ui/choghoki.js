// A second view of the same desktop session. All capture and transcription
// still run through the Windows bridge and its existing worker.
window.studioMode=(()=>{
 const toggle=$('birdMode'), studio=$('studio'), stage=$('stage'), loader=$('studioLoader');
 const mic=$('studioMic'), copy=$('studioCopy'), clear=$('studioClear');
 let writer, preparing, entry=0, progress=0, previousScroll;
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const enabled=()=>!studio.hidden;
 function report(percent){
  progress=Math.max(progress,percent);
  $('studioProgress').value=progress;
  $('studioPercent').textContent=(progress/100).toLocaleString(t('fa','en'),{style:'percent'});
 }
 function localize(){
  const name=t('حالت چُغُکی','Choghoki mode');
  toggle.querySelector('span').textContent=name;
  toggle.title=enabled()?t('بازگشت به صفحهٔ اصلی (Esc)','Back to main view (Esc)'):name;
  $('studioLoading').textContent=t('در حال آماده‌سازی چُغُک…','Getting Choghok ready…');
  copy.title=copy.ariaLabel=t('کپی کل متن','Copy entire transcript');
  clear.title=clear.ariaLabel=t('پاک کردن متن','Clear transcript');
  writer?.localize();
  if(enabled())report(progress);
 }
 function state(){
  if(!enabled())return;
  mic.classList.toggle('recording',live);
  // File conversion can be cancelled. While completing live recognition,
  // keep the button disabled until the final transcript arrives.
  mic.disabled=busy&&wasLive&&!live;
  mic.querySelector('span').textContent=busy&&!wasLive?$('cancel').textContent:$('label').textContent;
  const empty=!out.value.trim();
  copy.disabled=empty;
  clear.disabled=busy||empty;
 }
 function sync(){
  if(!enabled())return;
  state();
  writer?.update(out.value,busy&&wasLive);
 }
 function listen(pcm){
  if(enabled()&&writer&&live)writer.listen(Float32Array.from(new Int16Array(pcm),s=>s/32768));
 }
 function status(){
  if(enabled())$('studioStatus').textContent=$('state').textContent;
 }
 async function prepare(){
  const {createWriter}=await import('./studio/webapp/writer.js');
  report(24);
  writer=createWriter(out,lang,n=>report(16+n));
  writer.reset();
  const sound=$('typingSound');
  if(sound){
   sound.hidden=!enabled();
   sound.addEventListener('click',()=>save('typingSound',sound.getAttribute('aria-pressed')));
  }
  await writer.ready;
 }
 function exit(){
  ++entry;
  writer?.enable(false);
  studio.hidden=loader.hidden=true;
  document.documentElement.classList.remove('choghoki');
  toggle.setAttribute('aria-checked','false');
  localize();
  if(!document.querySelector('dialog[open]'))toggle.focus({preventScroll:true});
  window.scrollTo(0,previousScroll||0);
 }
 async function enter(){
  const id=++entry;
  previousScroll=window.scrollY;
  studio.hidden=loader.hidden=false;
  document.documentElement.classList.add('choghoki');
  toggle.setAttribute('aria-checked','true');
  stage.setAttribute('aria-busy','true');
  progress=0;
  localize();report(8);state();status();
  const started=performance.now();
  try{
   // Let the loader paint before the synchronous part of WebGL initialization.
   await frame();await frame();
   if(id!==entry)return;
   preparing??=prepare();
   await preparing;
   if(id!==entry)return;
   writer.enable(true);
   const sound=$('typingSound');
   // Quiet by default so the microphone does not pick up the keys.
   if(sound&&sound.getAttribute('aria-pressed')==='true'&&App.setting('typingSound')!=='true')sound.click();
   report(100);
   await frame();
   await new Promise(resolve=>setTimeout(resolve,Math.max(70,420-(performance.now()-started))));
   if(id!==entry)return;
   stage.setAttribute('aria-busy','false');
   loader.hidden=true;
  }catch(e){
   preparing=null;
   if(id!==entry)return;
   exit();
   statusText(t('حالت چُغُکی باز نشد. فایل‌های برنامه را بررسی کن.','Could not open Choghoki mode. Check the app files.'));
   console.error(e);
  }
 }
 toggle.onclick=()=>enabled()?exit():enter();
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&enabled()&&!document.querySelector('dialog[open]')){
   e.preventDefault();exit();
  }
 });
 mic.onclick=()=>{
  if(App.setting('typingSound')==='true')writer?.resumeSound();
  $(busy&&!wasLive?'cancel':'mic').click();
 };
 copy.onclick=()=>$('copy').click();
 clear.onclick=()=>{
  if(busy||!out.value)return;
  out.value=text=originKind='';
  last=null;showSource('');metrics();statusText('');
  writer?.clear();counts();
 };
 localize();
 return {sync,state,listen,status,localize,language:()=>writer?.reset(),enabled};
})();
