const $ = id => document.getElementById(id);
const fa = new URLSearchParams(location.search).get('lang') === 'fa';
const t = (en, persian) => fa ? persian : en;
if (fa) {
  document.documentElement.lang = 'fa';
  document.documentElement.dir = 'rtl';
  document.title = 'وب‌اپ چُغُک – تبدیل گفتار به متن در مرورگر';
  $('home').href = '../fa.html';
  $('language').href = './';
  $('text').placeholder = 'متن اینجا نمایش داده می‌شود.';
  const strings = {
    language:'English', title:'تبدیل گفتار به متن', label:'زبان گفتار',
    privacy:'صدایت را ضبط کن یا یک فایل صوتی انتخاب کن. صدا در همین مرورگر پردازش می‌شود.',
    action:'ضبط صدا', pick:'انتخاب فایل صوتی', result:'متن', copy:'کپی',
    hint:'قبل از بستن صفحه، متن را کپی کن. متن‌های بعدی به انتهای این متن اضافه می‌شوند.'
  };
  for (const [id, value] of Object.entries(strings)) $(id).textContent = value;
}
const speech = $('speech'), output = $('text'), record = $('record');
const packs = new Map();
const statusMessage = message => $('status').textContent = message;
let recorder, busy = false;
function setBusy(value) {
  busy = value;
  speech.disabled = $('pick').disabled = output.readOnly = busy;
  record.disabled = busy || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder;
  record.classList.remove('active');
  $('action').textContent = t('Record','ضبط صدا');
  $('copy').disabled = !output.value.trim();
}
async function read(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error(response.status);
  return response.arrayBuffer();
}
async function model(pack) {
  const sources = pack.key === 'fa' ? ['fa.tzf.pack'] : [
    'https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b/models/'+pack.key+'.tzf.gz',
    'https://dkaraush.github.io/tinyasr/models/'+pack.key+'.tzf.gz'
  ];
  for (const url of sources) {
    try {
      const data = await read(url);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
      if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('') === pack.hash) return data;
    } catch (e) { console.warn(e.message); }
  }
  throw Error('Model unavailable');
}
function inflate(buffer) {
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
function transcribe(samples, wasm, vad, model) {
  const worker = new Worker('engine.js');
  let offset = 0;
  const before = output.value.trimEnd();
  let text = '';
  return new Promise((resolve,reject) => {
    worker.onerror = reject;
    worker.onmessage = ({data}) => {
      if (data.error) return reject(Error(data.error));
      for (const event of data.ev || []) {
        if (event.type !== 'commit') continue;
        text += event.words.map(w=>(w.join?'':' ')+w.text).join('');
        output.value = [before,text.trim()].filter(Boolean).join('\n\n');
        output.scrollTop = output.scrollHeight;
      }
      if (data.done) return resolve(text.trim());
      if (!data.next) return;
      if (offset >= samples.length) return worker.postMessage({end:true});
      statusMessage(t('Transcribing','در حال تبدیل')+' · '+Math.floor(100*offset/samples.length)+'%');
      const pcm = samples.slice(offset,offset+32000).buffer;
      offset += 32000;
      worker.postMessage({pcm},[pcm]);
    };
    worker.postMessage({lang:speech.value,model,wasm,vad},[model,wasm,vad]);
  }).finally(()=>worker.terminate());
}
async function processAudio(blob) {
  setBusy(true);
  let error = t('Cannot read this audio. Try a short WAV or MP3 file.','صدا خوانده نشد. یک فایل کوتاه WAV یا MP3 امتحان کن.');
  try {
    statusMessage(t('Reading audio…','در حال خواندن صدا…'));
    const context = new OfflineAudioContext(1,1,16000);
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const samples = audio.getChannelData(0);
    if (audio.numberOfChannels > 1) {
      const right = audio.getChannelData(1);
      for (let i=0;i<samples.length;i++) samples[i]=(samples[i]+right[i])/2;
    }
    error = t('Could not load the model. Check your connection and retry in a recent browser.','مدل بارگیری نشد. اینترنت را بررسی کن و با مرورگر به‌روز دوباره امتحان کن.');
    statusMessage(t('Loading speech model…','در حال بارگیری مدل گفتار…'));
    const assets = await Promise.all([read('tinyasr.wasm'),read('silero_vad.onnx.pack').then(inflate),model(packs.get(speech.value)).then(inflate)]);
    error = t('Transcription failed. Try a shorter clip.','تبدیل ناموفق بود. صدای کوتاه‌تری امتحان کن.');
    const text = await transcribe(samples,...assets);
    statusMessage(text ? t('Done. You can edit the text.','تمام شد. می‌توانی متن را ویرایش کنی.') : t('No speech detected.','گفتاری تشخیص داده نشد.'));
  } catch (e) { console.error(e); statusMessage(error); }
  finally { setBusy(false); }
}
record.onclick = async () => {
  if (recorder?.state === 'recording') {
    record.disabled = true;
    recorder.stop();
    return;
  }
  if (busy) return;
  setBusy(true);
  let stream;
  try {
    statusMessage(t('Allow microphone access to record.','برای ضبط، اجازهٔ دسترسی به میکروفون بده.'));
    stream = await navigator.mediaDevices.getUserMedia({audio:true});
    recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach(track=>track.stop());
      processAudio(new Blob(chunks,{type:recorder.mimeType}));
    };
    recorder.start();
    record.disabled = false;
    record.classList.add('active');
    $('action').textContent = t('Stop and transcribe','توقف و تبدیل به متن');
    statusMessage(t('Recording…','در حال ضبط…'));
  } catch {
    stream?.getTracks().forEach(track=>track.stop());
    statusMessage(t('Microphone unavailable. Check permissions or choose a file.','میکروفون در دسترس نیست. مجوز را بررسی کن یا فایل انتخاب کن.'));
    setBusy(false);
  }
};
$('pick').onclick = ()=>$('file').click();
$('file').onchange = e=>{
  const audio = e.target.files[0];
  e.target.value = '';
  if (audio && !busy) processAudio(audio);
};
output.oninput = ()=>$('copy').disabled=!output.value.trim();
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    statusMessage(t('Copied','کپی شد'));
  } catch {
    output.select();
    statusMessage(t('Use your device’s Copy command.','گزینهٔ کپی دستگاه را بزن.'));
  }
};
speech.onchange = () => {
  const size = Math.ceil(packs.get(speech.value).size/1e6);
  statusMessage(t('First use downloads a speech model','در اولین استفاده مدل گفتار دانلود می‌شود')+' · '+size+' MB');
};
fetch('languages.json').then(r=>r.json()).then(list=>{
  for (const pack of list) for (const lang of pack.languages) {
    packs.set(lang.code,pack);
    speech.add(new Option(lang[fa?'fa':'en'],lang.code));
  }
  const requested = new URLSearchParams(location.search).get('speech');
  speech.value = packs.has(requested) ? requested : (fa?'fa':'en');
  speech.onchange();
  setBusy(false);
}).catch(()=>statusMessage(t('Reload to fetch languages.','برای دریافت زبان‌ها صفحه را دوباره باز کن.')));

