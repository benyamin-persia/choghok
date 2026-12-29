import {sample} from './sample.js?v=1';
const lang=document.documentElement.lang, fa=lang==='fa';
const clip=sample(fa?'beyzai':'kennedy');
const labels={en:['Play sample','Pause'],fa:['پخش نمونه','مکث'],ar:['تشغيل المثال','إيقاف مؤقت'],ru:['Слушать пример','Пауза'],tr:['Örneği dinle','Duraklat']}[lang];
let wasPlaying=false;
const $=id=>document.getElementById(id);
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

function updateText(){
 const state=clip.frame();
 if(state.playing!==wasPlaying)updatePlay();
 $('transcript').textContent=state.text||((state.time||state.playing)?state.full.split(' ').slice(-4).join(' '):'');
 $('transcript').lang=fa?'fa':'en'; $('transcript').dir=fa?'rtl':'ltr';
 $('timer').textContent='0:'+String(Math.floor(state.duration-state.time)).padStart(2,'0');
 bars.forEach((el,i)=>el.classList.toggle('played',i<state.progress*bars.length));
}
clip.audio.addEventListener('timeupdate',updateText);
for(const event of ['play','pause','ended'])clip.audio.addEventListener(event,updatePlay);
updatePlay();updateText();
const menu=document.querySelector('.languages');
if(menu){
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});
}
const old=location.hash;
if(menu&&['#preview','#android-guide','#guides'].includes(old))location.replace($('gallery').href+old);

function fallback(){
 document.body.classList.add('still');
}
import('./scene.js?v=1').then(async ({studio})=>{
 if(fa)await document.fonts.load('700 66px V');
 studio($('art'),clip,reduced);
}).catch(fallback);
