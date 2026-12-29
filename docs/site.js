const $ = id => document.getElementById(id);
const windowsOptions = $('windows-options');
document.querySelector('.win').onclick = () => windowsOptions.showModal();
windowsOptions.addEventListener('click', event => {
  if (event.target === windowsOptions || event.target.closest('a')) windowsOptions.close();
});
const menu = document.querySelector('.languages');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) menu.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// Only cover pending artwork. Cached images and text are visible immediately.
for (const img of document.querySelectorAll('#perch, .gallery img')) {
  if (img.complete) continue;
  const frame = img.parentElement;
  const reveal = () => frame.classList.remove('loading-art');
  frame.classList.add('loading-art');
  img.addEventListener('load', reveal, {once:true});
  img.addEventListener('error', reveal, {once:true});
}
// Keep a static image if the SVG cannot be loaded inline.
fetch($('perch').src).then(r=>r.text()).then(text=>{
  const svg=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  if(svg.localName==='svg'){
    $('perch').replaceWith(document.importNode(svg,true));
    $('sing').classList.remove('loading-art');
  }
}).catch(()=>{});
const wave=document.querySelector('.wave');
[10,25,45,28,62,94,53,30,70,40,15].forEach((height,index)=>{
 const bar=document.createElement('i');
 bar.style.setProperty('--bar',height+'%');
 bar.style.setProperty('--delay',(-index*.24)+'s');
 wave.append(bar);
});
// Pre-timed excerpts from Apollo 8 (1968) and Kennedy's Rice University address (1962).
// No microphone, speech model or transcription service is used on the landing page.
function setupSample(){
 const box=$('sample'),clip=$('clip'),play=$('playDemo'),sound=$('soundDemo'),sing=$('sing');
 const progress=box.querySelector('.track i'),speech=$('speech');
 const labels=({
   fa:['پخش نمونه','مکث','پخش دوباره','فعال کردن صدا','قطع صدا'],
   ar:['تشغيل المثال','إيقاف مؤقت','إعادة التشغيل','تشغيل الصوت','كتم الصوت'],
   tr:['Örneği oynat','Duraklat','Tekrar oynat','Sesi aç','Sesi kapat'],
   ru:['Воспроизвести пример','Пауза','Повторить','Включить звук','Выключить звук']
 })[document.documentElement.lang]||['Play sample','Pause','Replay','Turn sound on','Mute'];
 const credit=box.querySelector('.sampleText a');
 const tracks=[
 {src:clip.src,source:credit.href,caption:credit.textContent,duration:10.35,cues:[
   [0,'We close with good night,',[.14,.42,.86,1.05,1.36]],
   [2.4,'good luck,',[2.45,2.73]],
   [3.7,'a merry Christmas,',[3.77,3.98,4.27]],
   [5.1,'and God bless all of you,',[5.15,5.43,5.72,6.03,6.34,6.64]],
   [7.4,'all of you on the good Earth.',[7.54,7.77,7.97,8.29,8.49,8.75,9.13]]
 ]},
 {src:'kennedy.mp3',source:'https://commons.wikimedia.org/wiki/File:Jfk_rice_university_we_choose_to_go_to_the_moon.ogg',
  caption:'John F. Kennedy · Rice, 1962 ↗',duration:26.35,cues:[
   [0,'We choose to go to the Moon',[0,.36,.83,.97,1.19,1.29,1.41]],
   [1.84,'in this decade',[1.84,2,2.24]],
   [2.77,'and do the other things,',[2.77,2.96,3.11,3.23,3.49]],
   [4.23,'not because they are easy,',[4.23,4.52,4.92,5.1,5.25]],
   [5.92,'but because they are hard,',[5.92,6.12,6.54,6.71,6.88]],
   [8,'because that goal',[8,8.52,8.9]],
   [9.58,'will serve to organize',[9.58,9.79,10.18,10.37]],
   [11.11,'and measure the best',[11.11,11.37,11.75,11.95]],
   [12.93,'of our energies and skills,',[12.93,13.07,13.3,13.8,14.06]],
   [15.17,'because that challenge',[15.17,15.58,15.86]],
   [16.38,'is one that we’re',[16.38,16.57,16.88,17.05]],
   [17.31,'willing to accept,',[17.31,17.71,17.88]],
   [19.25,'one we are unwilling',[19.25,19.5,19.68,19.89]],
   [20.53,'to postpone,',[20.53,20.78]],
   [22.12,'and one we intend to win,',[22.12,22.37,22.65,22.86,23.35,23.55]],
   [24.36,'and the others, too.',[24.36,24.53,24.7,25.09]]
 ]}
 ];
 let track=tracks[0];
 function select(next){
   track=next;
   credit.href=track.source;
   credit.textContent=track.caption;
   clip.src=track.src;
   draw(0);
 }
 let frame,attempt=0;
 let pausedByUser=false,waitingForTap=false;
 const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)};
 function controls(){
   const playing=!clip.paused&&!clip.ended,muted=clip.muted;
   label(play,labels[playing?1:clip.ended?2:0]);label(sing,play.title);
   label(sound,labels[waitingForTap?0:muted?3:4]);
   play.querySelector('path').setAttribute('d',playing?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4v16l13-8z');
   $('volumeIcon').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
   box.classList.toggle('playing',playing);
   sing.classList.toggle('active',playing);
 }
 function draw(t){
   const [,line,times]=track.cues.findLast(([at])=>at<=t);
   const count=times.filter(at=>at<=t).length;
   const text=reduce.matches?line:line.split(' ').slice(0,Math.max(1,count)).join(' ');
   if(speech.textContent!==text)speech.textContent=text;
   progress.style.transform='scaleX('+Math.min(1,t/track.duration)+')';
 }
 function tick(){
   draw(clip.ended?track.duration:clip.currentTime);
   if(!clip.paused&&!clip.ended)frame=requestAnimationFrame(tick);
 }
 function sync(){
   cancelAnimationFrame(frame);
   controls();
   tick();
 }
 function firstTap(event){
   if(!waitingForTap||pausedByUser||event.target.closest('a,button,dialog,input,select,textarea'))return;
   start();
 }
 async function start(){
   const id=++attempt;
   waitingForTap=false;
   document.removeEventListener('click',firstTap);
   try{await clip.play()}catch(error){
     if(id!==attempt)return;
     if(error.name==='NotAllowedError'&&!pausedByUser){
       waitingForTap=true;
       document.addEventListener('click',firstTap);
     }
     controls();
     if(!clip.currentTime)speech.textContent=labels[0];
   }
 }
 play.onclick=sing.onclick=()=>{
   pausedByUser=!clip.paused&&!clip.ended;
   if(pausedByUser){attempt++;clip.pause();return}
   if(clip.ended)select(tracks[0]);
   start();
 };
 sound.onclick=()=>{
   if(waitingForTap){clip.muted=false;start();return}
   clip.muted=!clip.muted;
 };
 clip.onvolumechange=controls;
 clip.onplay=clip.onpause=sync;
 clip.onended=()=>{
   if(track===tracks[0]&&!pausedByUser){
     // Keep the same media element and mute state. Load the second clip only now.
     select(tracks[1]);
     start();
   }else sync();
 };
 // Background tabs can suspend animation frames. The audio remains the clock.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!clip.paused)sync()});
 clip.muted=false;
 box.hidden=false;
 speech.textContent=labels[0];
 controls();
 start();
}
// Don't start audio on the outgoing page while resolving the UI language.
Promise.resolve(window.choghokLocale?.redirecting).then(leaving => {
  if (!leaving) setupSample();
});

// Each shoreline has a fixed seed so the tree line stays put as the screen resizes.
let seed=49;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function grove(edge,width,y,rise,height,fill,count){
 const side=Math.sign(width);
 const tip=edge+width;
 let d='M'+edge+' 330';
 for(let i=0;i<=count;i++){
   const t=i/count, x=Math.round(edge+width*t);
   const ground=y-rise*Math.pow(1-t,1.3)+6*Math.sin(3*Math.PI*t)*(1-t);
   const h=height*Math.pow(1-t,.74)*(.24+random()*.82);
   const w=h*.24;
   for(const [dx,dy] of [[-1,0],[-.45,.34],[-.78,.26],[-.27,.62],[-.5,.53],[0,1],[.5,.53],[.27,.62],[.78,.26],[.45,.34],[1,0]]){
      d+='L'+Math.round(x+Math.sign(width)*dx*w)+' '+Math.round(ground-h*dy);
   }
 }
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 // Ease each wooded point back along the shore, behind the next ridge.
 const bend=side*Math.min(245,Math.abs(width)*.52);
 d+='q'+side*15+' 3 '+(-bend*.32)+' 11';
 d+='Q'+(tip-bend)+' '+(y+24)+' '+(tip-bend*.73)+' 330Z';
 path.setAttribute('d',d);
 path.setAttribute('fill',fill);
 $('groves').append(path);
}
grove(0,430,225,57,70,'#1a5971',100);
grove(1440,-588,225,106,94,'#1a5971',135);
grove(0,550,275,68,93,'#103755',95);
grove(1440,-672,270,50,100,'#103755',100);
grove(0,690,324,52,110,'#092239',100);
grove(1440,-744,326,58,115,'#092239',110);
