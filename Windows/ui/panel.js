const params=new URLSearchParams(location.search);
const device=params.get('device')==='true',en=params.get('en')==='true';
const t=(fa,eng)=>en?eng:fa, $=id=>document.getElementById(id);
document.documentElement.dir=t('rtl','ltr');
document.documentElement.lang=t('fa','en');
const state=new Transcript(),caption=$('caption'),copy=$('copy'),stopBtn=$('stop');
const speechCode=params.get('code').split(/[-_]/)[0].toLowerCase();
$('code').textContent=speechCode;
let worker,mini=true,done=false,transcript='',silent=0,stopping=false;
function title(){
 const label=done?t('پایان','Done'):stopping?t('تکمیل متن…','Finishing…'):
 device?t('صدای سیستم','System audio'):t('میکروفون','Microphone');
 $('title').textContent=mini?(done?'✓':'●'):(done?'✓ ':'●  ')+label+'  ·  '+speechCode;
 $('size').textContent=mini?'+':'−';
 $('size').ariaLabel=mini?t('باز کردن','Expand'):t('کوچک کردن','Minimize');
}
let mode=0;
function resize(){
 const target=mini?(transcript||(device&&silent>55)?1:0):2;
 if(target!==mode){
  mode=target;
  document.body.classList.toggle('mini',mini);
  document.body.classList.toggle('lines',mode===1);
  Panel.resize(mode);
 }
 title();
}
function expand(){mini=false;resize()}
function preview(label){
 const el=$('preview');
 if(el.textContent===label)return;
 el.textContent=label;
 resize();
 el.scrollTop=el.scrollHeight;
}
window.addEventListener('resize',()=>{
 for(const el of [caption,$('preview')])el.scrollTop=el.scrollHeight;
});
$('expand').ariaLabel=t('نمایش متن و کپی','View and copy transcript');
$('quickClose').ariaLabel=$('close').ariaLabel=t('بستن','Close');
$('size').onclick=()=>{mini=!mini;resize()};
$('quickStop').ariaLabel=t('توقف','Stop');
$('quickStop').onclick=()=>{expand();stopBtn.click()};
preview(t('آماده‌سازی…','Preparing…'));
caption.textContent=t('در حال دریافت صدا و آماده‌سازی…','Capturing audio, preparing model…');
const quick=$('quickCopy'),latest=$('latest');
let resetCopy;
function copyLabels(){
 copy.textContent=quick.textContent=t('کپی کل متن','Copy all');
}
copyLabels();
function updateCount(){
 const count=transcript?transcript.split(/\s+/).length:0;
 $('words').textContent=count?count.toLocaleString(t('fa','en'))+t(' واژه از شروع', ' words total'):'';
 copy.disabled=quick.disabled=!count;
}
copy.onclick=quick.onclick=()=>{
 const ok=Panel.copy(transcript);
 copy.textContent=quick.textContent=ok?t('کپی شد ✓','Copied ✓'):t('کپی نشد','Failed');
 clearTimeout(resetCopy);
 resetCopy=setTimeout(copyLabels,1800);
};
latest.textContent=t('آخرین خط ↓','Latest ↓');
latest.onclick=()=>{caption.scrollTop=caption.scrollHeight};
stopBtn.textContent=t('توقف','Stop');
stopBtn.onclick=()=>{
 if(done)return Panel.close();
 stopping=true;title();stopBtn.disabled=true;$('quickStop').disabled=true;Panel.stop();
};
function next(){
 const s=Panel.next();
 if(!s)return resume=next;
 if(s==='end'){worker.postMessage({end:true});return}
 const pcm=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 const sound=new Int16Array(pcm).some(n=>Math.abs(n)>40);
 document.body.classList.toggle('listening',sound);
 if(!transcript){
  silent=sound?0:silent+pcm.byteLength/32000;
  caption.textContent=device?(silent>5.5?t('منتظر پخش صدای سیستم…','Waiting for system audio…'):
   t('یک ویدیو یا پادکست پخش کن…','Play a video or podcast…')):t('صحبت کن…','Speak now…');
  preview(device?(silent>5.5?caption.textContent:t('پخش کن…','Play audio…')):caption.textContent);
 }
 worker.postMessage({pcm},[pcm]);
}
async function run(){
 const [wasm,vad,model,source,parallel]=await recognitionAssets(params.get('model'));
 worker=makeWorker(source);
 worker.onerror=()=>Panel.error();
 worker.onmessage=({data:m})=>{
  if(m.done && desktop.testing)send('report',JSON.stringify({threads:m.threads,beam:m.beam,steps:m.steps,compute:m.compute}));
  if(m.error){if(desktop.testing)send('report',m.error);return Panel.error();}
  if(m.ev?.length){
   transcript=state.update(m.ev);
   updateCount();
   document.body.classList.toggle('typing',!!transcript);
   drawLive(caption,state,value=>{
    if(value)preview(value.slice(-240));
   });
  }
  if(m.next)next();
  if(m.done){resetAudio();
   worker.terminate();done=true;expand();
   clearTimeout(caption.typingTimer);
   document.body.classList.remove('listening','typing');
   $('quickStop').disabled=true;
   $('size').style.visibility='hidden';
   transcript=state.committed.trim()||transcript;
   const before=caption.scrollTop,follow=caption.scrollHeight-caption.clientHeight-before<16;
   caption.textContent=transcript||t('گفتاری شنیده نشد','No speech detected');
   caption.scrollTop=follow?caption.scrollHeight:before;
   updateCount();
   stopBtn.textContent=t('بستن','Close');stopBtn.disabled=false;if(desktop.testing)send('panelResult',transcript);else send('final',transcript);
  }
 };
 worker.postMessage({...parallel,wasm,vad,model,lang:params.get('code'),live:true},[wasm,vad,model]);
}
for(const id of ['quickClose','close','size','expand','quickStop'])$(id).title=$(id).ariaLabel||'';
$('dragBar').title=t('برای جابه‌جایی بکش','Drag to move');
Panel.ready();
run().catch(e=>{if(desktop.testing)send('report',String(e));Panel.error()});
