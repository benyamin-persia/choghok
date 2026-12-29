import {installKeys} from './keystrokes.js?v=1';
import {sample} from './sample.js?v=5';
const lang=document.documentElement.lang, fa=lang==='fa';
const clip=sample(fa?'shahnameh':'kennedy');
const labels={en:['Play sample','Pause'],fa:['پخش نمونه','مکث'],ar:['تشغيل المثال','إيقاف مؤقت'],ru:['Слушать пример','Пауза'],tr:['Örneği dinle','Duraklat']}[lang];
let wasPlaying=false;
const $=id=>document.getElementById(id);
installKeys(document.querySelector('.player'),$('art'),clip);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const bars=Array.from({length:51},(_,i)=>{
 const bar=document.createElement('i');$('wave').append(bar);
 bar.style.setProperty('--h',Math.round(3+18*(.15+Math.sin(i*.41)**2*.85)*(.3+.7*Math.sin(i*2.72)**2))+'px');
 return bar;
});
function updatePlay(){
 const state=clip.frame();
 wasPlaying=state.playing;
 $('play').setAttribute('aria-label',labels[Number(state.playing)]);
 $('play').innerHTML=state.playing?'<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/></svg>';
}
$('play').onclick=()=>clip.toggle();

// Keep the Windows choices usable in browsers without declarative dialog controls.
const downloads=$('windows-download');
const windowsButton=document.querySelector('[commandfor="windows-download"]');
if(!('commandForElement' in windowsButton)){
 windowsButton.onclick=()=>downloads.showModal();
}
if(!('closedBy' in downloads)){
 downloads.onclick=event=>{if(event.target===downloads)downloads.close()};
}

function updateText(){
 const state=clip.frame();
 if(state.playing!==wasPlaying)updatePlay();
 $('transcript').textContent=state.text||((state.time||state.playing)?state.full.split(' ').slice(-4).join(' '):'');
 $('transcript').lang=fa?'fa':'en'; $('transcript').dir=fa?'rtl':'ltr';
 $('timer').textContent='0:'+String(Math.max(0,Math.ceil(state.duration-state.time))).padStart(2,'0');
 bars.forEach((el,i)=>el.classList.toggle('played',i<state.progress*bars.length));
}
const caption=document.querySelector('.caption strong');
const initialCaption=caption.textContent;
clip.audio.addEventListener('playing',()=>{caption.textContent=initialCaption});
clip.audio.addEventListener('sampleerror',()=>{
 caption.textContent={en:'Try again',fa:'تلاش دوباره',ar:'حاول مجددًا',tr:'Yeniden dene',ru:'Повторить'}[lang];
});
clip.audio.addEventListener('timeupdate',updateText);
for(const event of ['play','pause','ended'])clip.audio.addEventListener(event,updatePlay);
updatePlay();updateText();
const menu=document.querySelector('.languages');
if(menu){
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});
}
function redirectGallery(){
 const hash=location.hash;
 if(!['#preview','#android-guide','#guides'].includes(hash))return false;
 location.replace($('gallery').href+hash);
 return true;
}
async function startStudio(){
 // Don't start WebGL on the English page while navigating to a translation or guide.
 if(await window.choghokLocale?.redirecting)return;
 window.addEventListener('hashchange',redirectGallery);
 if(redirectGallery())return;
 const {studio}=await import('./scene.js?v=5');
 if(fa)await document.fonts.load('700 66px V');
 studio($('art'),clip,reduced);
}
startStudio().catch(()=>{
 document.body.classList.add('still');
 // Retry the PNG if the host could not serve AVIF, even if the request already failed.
 const image=$('fallback');
 if(!image)return;
 const usePng=()=>image.parentElement.querySelector('source')?.remove();
 if(image.complete&&!image.naturalWidth)usePng();
 else image.addEventListener('error',usePng,{once:true});
});
