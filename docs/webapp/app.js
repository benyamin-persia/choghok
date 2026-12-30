const $ = id => document.getElementById(id);
const speech = $('speech'), output = $('text'), record = $('record');
const packs = new Map();
const engineSupported = !!(window.DecompressionStream && window.WebAssembly && window.Worker && window.crypto?.subtle);
const params = new URLSearchParams(location.search);
const uiPath = (code,studio=false) => studio ? 'choghoki-'+code+'.html' : code === 'en' ? './' : code+'.html';
let locale = document.documentElement.lang;
const ui = window.choghokLocale;
const autoOption = ui && new Option(ui.labels[locale],'auto');
if (autoOption) $('language').add(autoOption);
let t = messages[locale], startLabel = $('action').textContent;
let busy = false, stopLive = null;
const studioLabels = {
  fa:['شروع','زبان گفتار شما','زبان گفتار','دانلود زبان','آمادهٔ استفاده'],
  en:['Start','Your spoken language','Spoken language','Download language','Ready to use'],
  ar:['ابدأ','لغة التحدث','لغة الكلام','تنزيل اللغة','جاهزة للاستخدام'],
  tr:['Başlat','Konuşma diliniz','Konuşma dili','Dili indir','Kullanıma hazır'],
  ru:['Начать','Язык вашей речи','Язык речи','Скачать язык','Можно начинать']
};
const readyMark=document.createElement('span');
readyMark.id='speechReady';
readyMark.setAttribute('role','img');
readyMark.textContent='✓';
readyMark.hidden=true;
$('voiceLanguage').prepend(readyMark);

function layoutSpeech(){
  const studio=!$('typewriter').hidden;
  const [,title,normal,download,ready]=studioLabels[locale];
  const button=$('download');
  const pack=selectedPack();
  button.disabled = !engineSupported;
  $('label').textContent=studio?title+':':normal;
  readyMark.hidden=!studio || !prepared;
  readyMark.title=ready;
  readyMark.setAttribute('aria-label',ready);
  if(studio && !transfer){
    readyMark.after(button);
    if(pack){
      button.textContent=megabytes(pack.size);
      button.title=download+' · '+button.textContent;
      button.setAttribute('aria-label',button.title);
    }
  }else{
    record.before(button);
    button.removeAttribute('title');
    button.removeAttribute('aria-label');
    if(pack && !transfer)button.textContent=downloadLabels[locale][0]+' · \u2066'+megabytes(pack.size)+'\u2069';
  }
  if(!busy)updateRecord();
}
function statusMessage(message) {
  const status=$('status');
  delete status.dataset.model;
  status.textContent=message;
}
function showModelState(){
  const studio=!$('typewriter').hidden;
  layoutSpeech();
  const offline = window.choghokPwa?.modelStatus(prepared);
  statusMessage(offline || (studio ? '' : prepared ? '✓ '+downloadLabels[locale][4] : t.size));
  $('status').dataset.model=prepared?'ready':'missing';
}
function resetAction(){
  $('action').textContent=$('typewriter').hidden?startLabel:studioLabels[locale][0];
}
function updateRecord(){
  record.disabled = busy || !engineSupported || (!prepared && $('typewriter').hidden) || !selectedPack() || !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode;
}
function setBusy(value) {
  busy = value;
  $('language').disabled = speech.disabled = output.readOnly = busy;
  $('pick').disabled = busy || !prepared || !engineSupported;
  updateRecord();
  record.classList.remove('active');
  resetAction();
  $('copy').disabled = !output.value.trim();
  window.choghokPwa?.refresh();
}
const downloadLabels = {
 en:['Download model','Downloading','remaining','Verifying model…','Model ready','Cancel','Checking model…'],
 fa:['دانلود مدل','در حال دانلود','باقی‌مانده','در حال بررسی زبان…','مدل آماده است','لغو','بررسی زبان…'],
 ru:['Скачать модель','Загрузка','осталось','Проверка модели…','Модель готова','Отмена','Проверка модели…'],
 ar:['تنزيل النموذج','جارٍ التنزيل','متبقٍ','جارٍ التحقق من النموذج…','النموذج جاهز','إلغاء','جارٍ فحص النموذج…'],
 tr:['Modeli indir','İndiriliyor','kaldı','Model doğrulanıyor…','Model hazır','İptal','Model kontrol ediliyor…']
};
let prepared, transfer;
const selectedPack = () => packs.get(speech.value);
const modelKey = pack => new URL('models/'+pack.hash, location.href).href;
const cacheStore = async () => {
  try { return await caches.open('choghok-models-v1'); } catch { return null; }
};
const megabytes = bytes => (bytes/1e6).toFixed(1)+' MB';
async function valid(pack,data) {
  if (data.byteLength !== pack.size) return false;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') === pack.hash;
}
async function showSize() {
  const pack = selectedPack();
  const labels = downloadLabels[locale];
  setBusy(true);
  $('download').hidden = true;
  readyMark.hidden=true;
  statusMessage(labels[6]);
  if (prepared?.hash !== pack.hash) {
    prepared = null;
    try {
      const cache = await cacheStore();
      const cached = await cache?.match(modelKey(pack));
      if (cached) {
        const bytes = await cached.arrayBuffer();
        if (await valid(pack,bytes)) prepared = {hash:pack.hash,bytes,saved:true};
        else await cache.delete(modelKey(pack));
      }
    } catch (e) { console.warn(e.message); }
  }
  $('download').hidden = !!prepared;
  showModelState();
  setBusy(false);
}
async function downloadModel(pack,signal) {
  const sources = pack.key === 'fa' ? ['fa.tzf.pack'] : [
    'https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b/models/'+pack.key+'.tzf.gz',
    'https://dkaraush.github.io/tinyasr/models/'+pack.key+'.tzf.gz'
  ];
  const labels = downloadLabels[locale];
  for (const url of sources) {
    try {
      const bytes = new Uint8Array(pack.size);
      let received = 0;
      function progress() {
        const percent = Math.floor(100*received/pack.size);
        $('progress').value = percent;
        statusMessage(labels[1]+' · \u2066'+percent+'%\u2069');
        $('amount').textContent = megabytes(received)+' / '+megabytes(pack.size)+' · '+megabytes(pack.size-received)+' '+labels[2];
      }
      progress();
      const res = await fetch(url,{signal});
      if (!res.ok) throw Error(res.status);
      const reader = res.body.getReader();
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        bytes.set(value,received);
        received += value.length;
        progress();
      }
      statusMessage(labels[3]);
      if (received !== pack.size || !await valid(pack,bytes.buffer)) throw Error('Invalid model');
      signal.throwIfAborted();
      return bytes.buffer;
    } catch (e) {
      if (signal.aborted) throw e;
      console.warn(e.message);
    }
  }
  throw Error('Model unavailable');
}
async function fetchLanguage() {
  if (transfer) return transfer.abort();
  const pack = selectedPack();
  transfer = new AbortController();
  setBusy(true);
  layoutSpeech();
  $('download').textContent = downloadLabels[locale][5];
  $('meter').hidden = false;
  let failure = false;
  try {
    const bytes = await downloadModel(pack,transfer.signal);
    prepared = {hash:pack.hash,bytes};
    $('download').hidden = true;
    await storeModel(pack);
  } catch (e) { failure = !transfer.signal.aborted; }
  finally {
    transfer = null;
    $('meter').hidden = true;
    await showSize();
    if (failure) statusMessage(t.model);
  }
}
async function storeModel(pack) {
  const model = prepared;
  const cache = await cacheStore();
  if (!cache || model?.hash!==pack.hash) return;
  try {
    await cache.put(modelKey(pack),new Response(model.bytes));
    model.saved = true;
    try { localStorage.setItem('choghok-speech',speech.value); } catch {}
  } catch (e) { console.warn(e.message); }
}
$('download').onclick=()=>{if(!busy || transfer)return fetchLanguage()};
function localizeLanguages() {
  const names = new Intl.DisplayNames([locale], {type:'language'});
  for (const option of speech.options) {
    const lang = packs.get(option.value).languages.find(l=>l.code===option.value);
    const basic = lang.code.split(/[-_]/)[0];
    const label = names.of(basic);
    option.textContent = lang[locale] || (basic === lang.code ? label : label+' · '+lang.native);
  }
}
// Switch the UI in place so private transcripts never need persistent storage.
$('language').onchange = async () => {
  const choice = $('language').value;
  setBusy(true);
  try {
    const code = choice === 'auto' ? await ui.detect() : choice;
    const response = await fetch(uiPath(code,!$('typewriter').hidden));
    if (!response.ok) throw Error(response.status);
    const doc = new DOMParser().parseFromString(await response.text(),'text/html');
    if (doc.documentElement.lang !== code) throw Error(code);
    for (const id of ['home','title','instructions','label','action','pick','result','copy','hint']) {
      $(id).replaceWith(doc.getElementById(id));
    }
    welcome.replaceChildren(...doc.getElementById('birdWelcome').childNodes);
    output.placeholder = doc.getElementById('text').placeholder;
    $('language').setAttribute('aria-label',doc.getElementById('language').getAttribute('aria-label'));
    document.documentElement.lang = locale = code;
    document.documentElement.dir = doc.documentElement.dir || 'ltr';
    document.title = doc.title;
    const metadata = 'meta[name=description],meta[property],meta[name^=twitter],link[rel=canonical],link[rel=manifest],meta[name=apple-mobile-web-app-title],script[type="application/ld+json"]';
    document.head.querySelectorAll(metadata).forEach(el=>el.remove());
    document.head.append(...doc.head.querySelectorAll(metadata));
    t = messages[locale];
    modeLabel();
    startLabel = $('action').textContent;
    $('language').value = code;
    if (autoOption) autoOption.textContent = ui.labels[code];
    const saved = ui?.remember(choice);
    const path = !saved && choice === 'en' ? './?lang=en' : uiPath(code);
    syncModeUrl(path);
    localizeLanguages();
    bindButtons();
    await showSize();
  } catch {
    $('language').value = locale;
    statusMessage(t.reload);
  } finally { setBusy(false); }
};
async function read(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error(response.status);
  return response.arrayBuffer();
}
function inflate(buffer) {
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const words = list => (list || []).map(w=>(w.join?'':' ')+w.text).join('');
async function recognize(blob) {
  const live = !blob;
  let context, source, node, stream, worker, samples, timer;
  let error = live ? t.failed : t.invalid;
  const release = () => {
    stream?.getTracks().forEach(track=>track.stop());
    node?.disconnect();
    source?.disconnect();
    if (context && context.state !== 'closed') context.close();
    context = null;
  };
  let abandoned = false, rejectSession;
  const cancel = () => {
    abandoned = true;
    release();
    worker?.terminate();
    rejectSession?.(Error('Page closed'));
  };
  window.addEventListener('pagehide',cancel);
  setBusy(true);
  try {
    if (live) {
      context = new AudioContext({sampleRate:16000});
      await Promise.all([context.resume(),context.audioWorklet.addModule('microphone.js?v=2')]);
      if(!prepared){
        if(abandoned || $('typewriter').hidden)return;
        await fetchLanguage();
        if(!prepared || abandoned || $('typewriter').hidden)return;
        setBusy(true);
      }
    } else {
      statusMessage(t.read);
      const decoder = new OfflineAudioContext(1,1,16000);
      const audio = await decoder.decodeAudioData(await blob.arrayBuffer());
      samples = audio.getChannelData(0);
      if (audio.numberOfChannels > 1) {
        const right = audio.getChannelData(1);
        for (let i=0;i<samples.length;i++) samples[i]=(samples[i]+right[i])/2;
      }
    }
    error = t.model;
    statusMessage(t.loading);
    const [wasm,vad,data] = await Promise.all([
      read('tinyasr.wasm'), read('silero_vad.onnx.pack').then(inflate),
      inflate(prepared.bytes)
    ]);
    error = t.failed;
    if (abandoned) return;
    worker = new Worker('engine.js?v=2');
    const before = output.value.trimEnd();
    let committed = '', draft = '', offset = 0;
    await new Promise((resolve,reject) => {
      rejectSession = reject;
      worker.onerror = reject;
      async function listen() {
        error = t.denied;
        statusMessage(t.mic);
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        error = t.failed;
        if (!context) { release(); return reject(Error('Inactive page')); }
        source = context.createMediaStreamSource(stream);
        node = new AudioWorkletNode(context,'microphone',{channelCount:1,channelCountMode:'explicit'});
        node.onprocessorerror = reject;
        let ended = false;
        function finish() {
          if (ended) return;
          ended = true;
          release();
          worker.postMessage({end:true});
        }
        node.port.onmessage = ({data:pcm}) => {
          if (ended) return;
          if (pcm === null) return finish();
          writer?.listen(pcm);
          worker.postMessage({pcm},[pcm]);
        };
        stopLive = () => {
          stopLive = null;
          record.disabled = true;
          record.classList.remove('active');
          statusMessage(t.finish);
          node.port.postMessage('flush');
          stream.getTracks().forEach(track=>track.stop());
          timer = setTimeout(finish,500);
        };
        stream.getAudioTracks()[0].onended = () => stopLive?.();
        source.connect(node).connect(context.destination);
        record.disabled = false;
        record.classList.add('active');
        $('action').textContent = t.stop;
        statusMessage(t.live);
      }
      worker.onmessage = ({data}) => {
        if (data.error) return reject(Error(data.error));
        for (const event of data.ev || []) {
          if (event.type === 'partial') draft = words(event.open)+words(event.tail);
          if (event.type === 'commit') { committed += words(event.words); draft = ''; }
          if (event.type === 'replace') { committed = words(event.words); draft = ''; }
        }
        if (data.ev?.length) {
          const next = [before,(committed+draft).trim()].filter(Boolean).join('\n\n');
          if (output.value !== next) {
            output.value = next;
            writer?.update(next,live);
            output.scrollTop = output.scrollHeight;
            $('copy').disabled = !next;
          }
        }
        if (data.done) return resolve();
        if (live || !data.next) return;
        if (offset >= samples.length) return worker.postMessage({end:true});
        statusMessage(t.working+' · '+Math.floor(100*offset/samples.length)+'%');
        const pcm = samples.slice(offset,offset+32000).buffer;
        offset += 32000;
        worker.postMessage({pcm},[pcm]);
      };
      worker.postMessage({lang:speech.value,live,model:data,wasm,vad},[data,wasm,vad]);
      // Worker messages are ordered. Capture while the model initializes,
      // so even the first syllable queues behind initialization.
      if (live) listen().catch(reject);
    });
    statusMessage((committed+draft).trim() ? t.done : t.silent);
  } catch (e) {
    console.error(e);
    statusMessage(error);
    if (live && error===t.denied) window.choghokPwa?.micHelp();
  }
  finally {
    clearTimeout(timer);
    window.removeEventListener('pagehide',cancel);
    stopLive = null;
    release();
    worker?.terminate();
    setBusy(false);
  }
}
record.onclick = () => {
  writer?.resumeSound();
  if (stopLive) stopLive();
  else if (!busy && (prepared || !$('typewriter').hidden)) recognize();
};
$('file').onchange = e=>{
  const audio = e.target.files[0];
  e.target.value = '';
  if (audio && !busy && prepared) recognize(audio);
};
output.addEventListener("input",()=>writer?.reset());
output.oninput = ()=>$('copy').disabled=!output.value.trim();
const clearPaper=document.createElement('button');
clearPaper.id='clearPaper';
clearPaper.type='button';
clearPaper.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16-1-1a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-9 9H9zM7 8l9 9M9 21h13"/></svg>';
record.after(clearPaper);
clearPaper.onclick=()=>{
  if(busy || !output.value.trim())return;
  output.value='';
  writer?.clear();
  $('copy').disabled=true;
  showModelState();
  record.focus({preventScroll:true});
};
function bindButtons() {
  clearPaper.title={fa:'پاک کردن کاغذ',ar:'مسح الورقة',en:'Clear paper',tr:'Kağıdı temizle',ru:'Очистить лист'}[locale];
  clearPaper.setAttribute('aria-label',clearPaper.title);
  $('pick').onclick = () => { writer?.resumeSound(); $('file').click(); };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      statusMessage(t.copied);
    } catch {
      if (!$('typewriter').hidden) await setMode(false);
      output.select();
      statusMessage(t.manual);
    }
  };
}
bindButtons();
speech.onchange = async () => {
  syncModeUrl(); writer?.reset();
  await showSize();
  if (prepared?.saved) try { localStorage.setItem('choghok-speech',speech.value); } catch {}
};
const mode = $('birdMode');
let writer, loadingWriter, linkTimer;
const share = document.createElement('button');
share.id = 'shareMode';
share.hidden = true;
share.setAttribute('aria-live','polite');
mode.after(share);
const linkLabels = {
  fa:['کپی لینک','کپی شد'], en:['Copy link','Copied'], ar:['نسخ الرابط','تم النسخ'],
  tr:['Bağlantıyı kopyala','Kopyalandı'], ru:['Скопировать ссылку','Скопировано']
};
function modeUrl(path) {
  const url = new URL(path,location.href);
  url.pathname=new URL(uiPath(locale,!$('typewriter').hidden),location.href).pathname;
  url.searchParams.delete('mode');
  if(locale==='en') url.searchParams.set('lang','en');
  if(selectedPack())url.searchParams.set('speech',speech.value);
  return url;
}
function syncModeUrl(path=location.href){
  history.replaceState(history.state,'',modeUrl(path));
}
share.onclick = async () => {
  const url=modeUrl(uiPath(locale));
  try {
    await navigator.clipboard.writeText(url.href);
    share.textContent = linkLabels[locale][1];
    share.classList.add('copied');
    clearTimeout(linkTimer);
    linkTimer = setTimeout(()=>{share.classList.remove('copied');share.textContent=linkLabels[locale][0]},1800);
  } catch { window.prompt(linkLabels[locale][0],url.href); }
};
const welcome=$('birdWelcome'), stage=$('stage');
const welcomeKey='choghok-bird-welcome-v2';
const replay=document.createElement('button');
replay.id='replayWelcome';
replay.type='button';
replay.setAttribute('aria-controls',welcome.id);
replay.setAttribute('aria-expanded','false');
replay.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11a9 8 0 0 1-9 8 11 11 0 0 1-3-.5L4 21l1.2-4.8A8 8 0 0 1 3 11a9 8 0 0 1 18 0Z"/><path d="M8 11h.1m3.9 0h.1m3.9 0h.1"/></svg>';
share.after(replay);
let welcomed=false, layout;
const caption={
  get visible(){return !!layout},
  place(x,y,yaw,pitch,zoom){
    const {width,height,limit,offset}=layout;
    const anchor=(x-.5)*width;
    const dx=Math.max(-limit,Math.min(limit,anchor));
    // On a phone the card runs out of room before the bird does.
    welcome.style.setProperty('--tail-x',Math.round(anchor-dx)+'px');
    const dy=Math.max(0,offset+height*Math.min(y,.18)-Math.min(14,height*.02));
    // Keep the words facing the reader, even when orbiting behind the desk.
    const scale=Math.min(1.02,Math.max(.92,1+(zoom-1)*.14));
    const tilt=(pitch-.85)*14;
    // At rest, align the link and lettering to whole pixels.
    welcome.style.transform=Math.abs(yaw)<.003 && Math.abs(tilt)<.1 && Math.abs(scale-1)<.001
      ? `translate(${Math.round(dx)}px,${Math.round(dy)}px)`
      : `translate3d(${dx}px,${dy}px,0) perspective(840px) rotateY(${yaw*17}deg) rotateX(${tilt}deg) scale(${scale})`;
  }
};
const welcomeObserver=new ResizeObserver(fitWelcome);
function fitWelcome(){
  const height=stage.offsetHeight;
  if(!height || welcome.hidden)return;
  const room=welcome.offsetHeight+26;
  const scale=Math.min(1,Math.max(.38,1-(room-stage.offsetTop)/height));
  stage.style.scale=scale;
  layout={
    width:stage.offsetWidth*scale, height:height*scale,
    offset:stage.offsetTop+height*(1-scale)-room,
    limit:Math.max(0,($('typewriter').clientWidth-welcome.offsetWidth)/2-18)
  };
  caption.place(.5,0,0,.85,1);
}
function hideWelcome(){
  welcomeObserver.disconnect();
  layout=null;
  welcome.hidden=true;
  replay.setAttribute('aria-expanded','false');
  stage.style.removeProperty('scale');
}
function showWelcome(manual=false){
  if((welcomed && !manual) || $('typewriter').hidden || document.hidden || !languagesReady ||
     document.documentElement.classList.contains('loading-studio'))return;
  welcomed=true;
  try{
    if(!manual && !document.documentElement.hasAttribute('data-show-welcome') &&
       sessionStorage.getItem(welcomeKey))return;
  }catch{}
  dismissTip();
  welcome.hidden=false;
  replay.setAttribute('aria-expanded','true');
  fitWelcome();
  for(const node of [welcome,stage,$('typewriter')])welcomeObserver.observe(node);
  // Don't consume a session while the page is still loading or in the background.
  requestAnimationFrame(()=>requestAnimationFrame(markWelcomeSeen));
}
function markWelcomeSeen(){
  if(document.hidden)return;
  try{sessionStorage.setItem(welcomeKey,'1')}catch{}
}
replay.onclick=()=>welcome.hidden?showWelcome(true):hideWelcome();
document.addEventListener('visibilitychange',()=>{
  welcome.style.animationPlayState=document.hidden?'paused':'';
  if(!welcome.hidden && !document.hidden)requestAnimationFrame(markWelcomeSeen);
});
welcome.onanimationend=()=>{
  hideWelcome();
  if(!busy)showTip();
};
const tipKey='choghok-speech-tip-v1';
const tips={
  fa:['اول زبان گفتارت رو از پایین انتخاب کن، بعد «شروع» رو بزن و حرف بزن.','بستن راهنما'],
  en:['Choose the language you’ll speak below. Then tap Start and begin speaking.','Dismiss tip'],
  ar:['اختر اللغة التي ستتحدث بها من الأسفل، ثم اضغط على «ابدأ» وتحدّث.','إغلاق التلميح'],
  tr:['Aşağıdan konuşacağınız dili seçin. Ardından Başlat’a dokunup konuşun.','İpucunu kapat'],
  ru:['Выберите внизу язык, на котором будете говорить. Затем нажмите «Начать» и говорите.','Закрыть подсказку']
};
const tip=document.createElement('aside');
tip.id='speechTip';
tip.hidden=true;
tip.innerHTML='<span></span><button type="button">×</button>';
tip.setAttribute('role','status');
document.body.append(tip);
let tipTimer,tipShown=false;
function showTip(){
  showWelcome();
  if(!welcome.hidden || tipShown || document.hidden || !languagesReady || !selectedPack() ||
     document.documentElement.classList.contains('loading-studio'))return;
  tipShown=true;
  try{if(localStorage.getItem(tipKey))return}catch{}
  tip.hidden=false;
  tipTimer=setTimeout(dismissTip,3000);
}
function dismissTip(){
  if(tip.hidden || tip.classList.contains('leaving'))return;
  clearTimeout(tipTimer);
  try{localStorage.setItem(tipKey,'1')}catch{}
  tip.classList.add('leaving');
  setTimeout(()=>tip.hidden=true,360);
}
tip.lastChild.onclick=dismissTip;
document.addEventListener('visibilitychange',showTip);
speech.addEventListener('change',dismissTip);
for(const button of [record,$('download')])button.addEventListener('click',dismissTip);
function modeLabel() {
  replay.title={fa:'پیام جوجو',en:'Choghok’s message',ar:'رسالة تشغوك',ru:'Сообщение Чогока',tr:'Çogok’un mesajı'}[locale];
  replay.setAttribute('aria-label',replay.title);
  const [message,close]=tips[locale];
  tip.firstChild.textContent=message;
  tip.lastChild.setAttribute('aria-label',close);
  mode.querySelector('span').textContent = {
    fa:'حالت چُغُکی', en:'Choghoki mode', ru:'Режим Чогоки', tr:'Çogoki modu', ar:'وضع تشغوكي'
  }[locale];
  share.textContent = linkLabels[locale][0];
  writer?.localize();
}
modeLabel();
let languagesReady=false;
const progress=$('studioLoader').querySelector('[role=progressbar]');
const percent=new Intl.NumberFormat(locale,{style:'percent'});
let sceneProgress=0, displayed=0, frame=0;
function drawProgress(){
  const target=(languagesReady?20:0)+sceneProgress;
  displayed=Math.min(target,displayed+Math.ceil((target-displayed)/5));
  progress.setAttribute('aria-valuenow',displayed);
  progress.style.setProperty('--loaded',displayed+'%');
  progress.firstElementChild.textContent=percent.format(displayed/100);
  frame=displayed<target ? requestAnimationFrame(drawProgress) : 0;
  if(displayed===100)setTimeout(refreshLoader,140);
}
function reportScene(value){
  sceneProgress=Math.max(sceneProgress,value);
  if(!frame && !$('typewriter').hidden)frame=requestAnimationFrame(drawProgress);
}
function refreshLoader(){
  const loading=!$('typewriter').hidden && displayed<100;
  document.documentElement.classList.toggle('loading-studio',loading);
  $('stage').setAttribute('aria-busy',String(loading));
  if(loading)reportScene(5);
  else requestAnimationFrame(showTip);
}
async function setMode(enabled) {
  if(!enabled)hideWelcome();
  $('typewriter').hidden = !enabled;
  mode.setAttribute('aria-checked', String(enabled));
  share.hidden = !enabled;
  if(!record.classList.contains('active'))resetAction();
  if($('status').dataset.model)showModelState();
  else layoutSpeech();
  document.querySelector('meta[name=theme-color]').content = enabled ? '#071115' : '#f8f6ed';
  const tools=document.querySelector('.tools');
  if(enabled){
    document.querySelector('header').append(mode.parentElement);
    tools.after($('voiceLanguage'));
    tools.append($('copy'));
  }else{
    document.querySelector('.intro').prepend(mode.parentElement);
    tools.prepend($('voiceLanguage'));
    document.querySelector('.row').append($('copy'));
  }
  refreshLoader();
  syncModeUrl();
  if (enabled && !writer) {
    try {
      loadingWriter ??= import('./writer.js?v=8').then(m=>{
        reportScene(20);
        return m.createWriter(output,speech,reportScene,caption);
      });
      writer = await loadingWriter;
      writer.ready.finally(()=>reportScene(80));
    } catch {
      loadingWriter = null;
      await setMode(false);
      statusMessage(t.reload);
      return;
    }
  }
  writer?.enable(!$('typewriter').hidden);
}
mode.onclick = () => setMode($('typewriter').hidden);
if(document.documentElement.hasAttribute('data-choghoki') || params.get('mode')==='choghoki') setMode(true);

$('language').disabled = true;
async function initLanguages() {
  if (await ui?.redirecting) return;
  const list = await fetch('languages.json').then(r=>r.json());
  for (const pack of list) for (const lang of pack.languages) {
    packs.set(lang.code,pack);
    speech.add(new Option(lang.en,lang.code));
  }
  localizeLanguages();
  let requested = params.get('speech');
  if (!requested && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
    try { requested = localStorage.getItem('choghok-speech'); } catch {}
  }
  speech.value = packs.has(requested) ? requested : locale;
  syncModeUrl();
  writer?.reset();
  await showSize();
}
initLanguages().catch(()=>statusMessage(t.reload)).finally(()=>{
  languagesReady=true;
  refreshLoader();
  window.choghokPwa?.refresh();
});
