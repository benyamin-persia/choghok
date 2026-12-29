const $ = id => document.getElementById(id);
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
// Pre-timed NASA Apollo 8 broadcast excerpt, December 24, 1968.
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
 const phrases=[
   [0,'We close with good night,',[.14,.42,.86,1.05,1.36]],
   [2.4,'good luck,',[2.45,2.73]],
   [3.7,'a merry Christmas,',[3.77,3.98,4.27]],
   [5.1,'and God bless all of you,',[5.15,5.43,5.72,6.03,6.34,6.64]],
   [7.4,'all of you on the good Earth.',[7.54,7.77,7.97,8.29,8.49,8.75,9.13]]
 ].map(([start,line,times])=>({start,line,times,words:line.split(' ')}));
 const duration=10.35;
 let frame,playing=false,ended=false,silent=false,offset=0,base=0,attempt=0;
 const read=key=>{try{return localStorage.getItem('demo-'+key)==='1'}catch{return false}};
 const save=(key,v)=>{try{localStorage.setItem('demo-'+key,v?'1':'0')}catch{}};
 const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)};
 function controls(){
   const muted=clip.muted||silent;
   label(play,labels[playing?1:ended?2:0]);label(sing,play.title);
   label(sound,labels[muted?3:4]);
   play.querySelector('path').setAttribute('d',playing?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4v16l13-8z');
   $('volumeIcon').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
   box.classList.toggle('playing',playing);
   sing.classList.toggle('active',playing);
 }
 function draw(t){
   const phrase=phrases.filter(p=>p.start<=t).pop()||phrases[0];
   const count=phrase.times.filter(at=>at<=t).length;
   const text=reduce.matches?phrase.line:phrase.words.slice(0,Math.max(1,count)).join(' ');
   if(speech.textContent!==text)speech.textContent=text;
   progress.style.transform='scaleX('+Math.min(1,t/duration)+')';
 }
 function tick(){
   if(!playing)return;
   offset=silent?(performance.now()-base)/1000:clip.currentTime;
   draw(offset);
   if(offset>=duration||clip.ended){finish();return}
   frame=requestAnimationFrame(tick);
 }
 function finish(){
   cancelAnimationFrame(frame);
   playing=false;ended=true;offset=duration;draw(duration);controls();
 }
 function pause(){
   attempt++;playing=false;clip.pause();cancelAnimationFrame(frame);controls();
 }
 async function start(){
   const id=++attempt;
   if(ended){
     offset=0;ended=false;
     if(silent&&!read('muted')){silent=false;clip.muted=false}
   }
   cancelAnimationFrame(frame);
   playing=true;
   controls();draw(offset);
   if(!silent){
     clip.currentTime=offset;
     try{await clip.play()}catch{
       if(id!==attempt)return;
       silent=true;clip.muted=true;
     }
   }
   if(id!==attempt)return;
   base=performance.now()-offset*1000;
   controls();tick();
 }
 play.onclick=sing.onclick=()=>{
   save('paused',playing);
   if(playing)pause();else start();
 };
 sound.onclick=()=>{
   if(silent||clip.muted){
     if(silent)offset=0;
     silent=false;clip.muted=false;save('muted',false);save('paused',false);
     start();
   }else{
     clip.muted=true;save('muted',true);controls();
   }
 };
 clip.onended=finish;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
 silent=clip.muted=read('muted');
 box.hidden=false;
 draw(0);controls();
 if(!read('paused')&&!reduce.matches&&!document.hidden)start();
}
setupSample();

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
grove(0,430,225,57,70,'#378e93',100);
grove(1440,-588,225,106,94,'#378e93',135);
grove(0,550,275,68,93,'#206879',95);
grove(1440,-672,270,50,100,'#206879',100);
grove(0,690,324,52,110,'#113e54',100);
grove(1440,-744,326,58,115,'#113e54',110);
