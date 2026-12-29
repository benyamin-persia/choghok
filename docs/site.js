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
    const artwork=document.importNode(svg,true);
    $('perch').replaceWith(artwork);
    followPointer(artwork);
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

 const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)};
 function controls(){
   const playing=!clip.paused&&!clip.ended,muted=clip.muted;
   label(play,labels[playing?1:clip.ended?2:0]);label(sing,play.title);
   label(sound,labels[muted?3:4]);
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
 play.onclick=sing.onclick=async()=>{
   const id=++attempt;
   if(!clip.paused){clip.pause();return}
   try{await clip.play()}catch(error){
     if(id!==attempt)return;
     controls();
     if(!clip.currentTime)speech.textContent=labels[0];
   }
 };
 sound.onclick=()=>{clip.muted=!clip.muted};
 clip.onvolumechange=controls;
 clip.onplay=clip.onpause=sync;
 clip.onended=()=>{
   select(track===tracks[0]?tracks[1]:tracks[0]);
   speech.textContent=labels[0];
   controls();
 };
 // Background tabs can suspend animation frames. The audio remains the clock.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!clip.paused)sync()});
 clip.muted=false;
 box.hidden=false;
 speech.textContent=labels[0];
 controls();
}
// Wait for the selected language before showing the player.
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

// Tilt the headset and face around the neck. Keep the feet, branch and lower
// body still, and join the moving head to the two stationary body curves.
function followPointer(svg) {
  const head=svg.querySelector('#head');
  if(!head)return;
  const ear=$('ear-back'), beak=$('beak'), gaze=$('gaze'), breast=$('breast'), crown=$('crown');
  const flip=document.documentElement.dir==='rtl'?-1:1;
  let x=0,y=0, targetX=0,targetY=0, frame=0, last=0, pointer=null, visible=true;
  const clamp=n=>Math.max(-1,Math.min(1,n));
  function pose() {
    const angle=-9*y+1.8*x, rad=angle*Math.PI/180;
    const c=Math.cos(rad),s=Math.sin(rad), dx=x*11,dy=y*5;
    const px=(u,v)=>286+dx+c*(u-286)-s*(v-205);
    const py=(u,v)=>205+dy+s*(u-286)+c*(v-205);
    const p=(u,v)=>px(u,v).toFixed(2)+' '+py(u,v).toFixed(2);
    const tilt='translate('+dx+' '+dy+') rotate('+angle+' 286 205)';
    head.setAttribute('transform',tilt);
    ear.setAttribute('transform',tilt+' rotate(9 205 188)');
    gaze.setAttribute('transform','translate('+(11*x)+' '+(5*y)+')');
    beak.setAttribute('transform','translate('+(x>0?10*x:2*x)+' 0)');
    breast.setAttribute('d','M'+p(166,219)+'C'+p(171,134)+' '+p(204,76)+' '+p(292,74)+
      'C'+p(386,72)+' '+p(407,174)+' '+p(418,218)+'Q'+p(435,270)+' 479 277C465 347 394 390 300 388C202 387 138 322 '+p(166,219)+'Z');
    crown.setAttribute('d','M'+p(183,162)+'Q'+p(225,93)+' '+p(314,117)+'Q'+p(341,124)+' '+p(363,179)+
      'Q'+p(370,205)+' 342 249Q433 238 474 281C395 227 '+p(428,67)+' '+p(289,77)+'Q'+p(204,77)+' '+p(183,162));
    wave.style.top=(py(130,220)/530*100)+'%';
    wave.style.left=((px(130,220)-130)/640*100)+'%';
  }
  function step(time) {
    if(pointer){
      const box=svg.getBoundingClientRect();
      if(box.width && box.bottom>0 && box.top<innerHeight) {
        const u=(pointer.clientX-box.left)/box.width;
        targetX=clamp(((flip===1?u:1-u)-.35)*2.2);
        targetY=clamp(((pointer.clientY-box.top)/box.height-.37)*2.2);
      }else targetX=targetY=0;
      pointer=null;
    }
    const amount=1-Math.exp(-Math.min(48,last?time-last:16)/110);
    last=time;
    x+=(targetX-x)*amount; y+=(targetY-y)*amount;
    if(Math.abs(targetX-x)+Math.abs(targetY-y)<.002 || reduce.matches){
      x=targetX;y=targetY;frame=last=0;
    }else frame=requestAnimationFrame(step);
    pose();
  }
  function wake(){if(!frame)frame=requestAnimationFrame(step)}
  function reset(){pointer=null;targetX=targetY=0;if(x||y)wake()}
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible)reset();
    }).observe(svg);
  }
  window.addEventListener('pointermove',e=>{
    if(!visible||reduce.matches||e.pointerType!=='mouse')return;
    pointer=e;wake();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('scroll',reset,{passive:true});
  reduce.addEventListener('change',reset);
}

// Reveal each group once, near its own scroll position. Content stays usable
// if JavaScript, animation or intersection observation is unavailable.
if(!reduce.matches && 'IntersectionObserver' in window && Element.prototype.animate){
 const entrance=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
     if(!isIntersecting)continue;
     entrance.unobserve(target);
     if(reduce.matches)continue;
     const screens=target.matches('.pair');
     const parts=screens?[...target.children]:[target];
     parts.forEach((part,i)=>{
       const anim=part.animate([
         {opacity:0,transform:'translateY('+(screens?34:19)+'px) scale('+(screens ? .975 : 1)+')'},
         {opacity:1,transform:'none'}
       ],{duration:screens?780:560,delay:i*115,easing:'cubic-bezier(.18,.82,.24,1)',fill:'backwards'});
       const finish=()=>anim.finish();
       part.addEventListener('focusin',finish,{once:true});
       anim.onfinish=()=>part.removeEventListener('focusin',finish);
     });
   }
 },{threshold:0});
 document.querySelectorAll('.gallery .signal,.gallery h2,.pair,.more-views,.help h3,.help details').forEach(el=>entrance.observe(el));
}

// Keep the links usable without scripting and for opening the original in a new tab.
function setupGallery(){
 const links=[...document.querySelectorAll('.gallery :is(.pair,.extras) a')];
 if(!links.length || !window.HTMLDialogElement)return;
 const [close,prev,next,zoom,fit,loading,error,original]=({
  fa:['بستن','قبلی','بعدی','بزرگ‌نمایی','اندازهٔ پنجره','در حال بارگذاری تصویر…','تصویر بارگذاری نشد.','باز کردن فایل اصلی'],
  ar:['إغلاق','السابق','التالي','تكبير','ملاءمة الشاشة','جارٍ تحميل الصورة…','تعذر تحميل الصورة.','فتح الصورة الأصلية'],
  ru:['Закрыть','Назад','Далее','Увеличить','По размеру окна','Загрузка…','Не удалось загрузить изображение.','Открыть оригинал'],
  tr:['Kapat','Önceki','Sonraki','Yakınlaştır','Ekrana sığdır','Görsel yükleniyor…','Görsel yüklenemedi.','Orijinali aç']
 })[document.documentElement.lang]||['Close','Previous','Next','Zoom in','Fit to window','Loading image…','Image failed to load.','Open original'];
 const viewer=document.createElement('dialog');
 viewer.id='viewer';
 viewer.setAttribute('aria-labelledby','imageTitle');
 viewer.innerHTML='<div class="viewerTools"><strong id="imageTitle" aria-live="polite"></strong><button class="magnify"></button><button class="dismiss" autofocus>×</button></div>'+
  '<div class="imageStage"></div><div class="viewerNav"><button>‹</button><bdi dir="ltr"></bdi><button>›</button></div>';
 document.body.append(viewer);
 const stage=viewer.querySelector('.imageStage');
 const [scale,exit,back,forward]=viewer.querySelectorAll('button');
 for(const [button,label] of [[exit,close],[back,prev],[forward,next]]) {
  button.title=label;
  button.setAttribute('aria-label',label);
 }
 let index;
 function resize(large){
  stage.classList.toggle('large',large);
  scale.textContent=large?'−':'+';
  scale.title=large?fit:zoom;
  scale.setAttribute('aria-label',scale.title);
  stage.scrollTo(0,0);
 }
 function show(i){
  index=(i+links.length)%links.length;
  const link=links[index],img=new Image(),status=document.createElement('div');
  img.alt=link.querySelector('img').alt;
  $('imageTitle').textContent=img.alt;
  viewer.querySelector('bdi').textContent=(index+1)+' / '+links.length;
  status.setAttribute('role','status');
  status.textContent=loading;
  stage.replaceChildren(status);
  resize(false);
  scale.disabled=true;
  if(!viewer.open)viewer.showModal();
  img.onload=()=>{
   if(!stage.contains(status))return;
   stage.replaceChildren(img);
   scale.disabled=false;
  };
  img.onerror=()=>{
   const file=document.createElement('a');
   file.href=link.href;file.textContent=original;
   status.replaceChildren(error+' ',file);
  };
  img.onclick=scale.onclick=()=>resize(!stage.classList.contains('large'));
  img.src=link.href;
 }
 links.forEach((link,i)=>{
  link.setAttribute('aria-haspopup','dialog');
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();show(i);
  });
 });
 exit.onclick=()=>viewer.close();
 viewer.onclick=e=>{if(e.target===viewer||e.target===stage)viewer.close()};
 back.onclick=()=>show(index-1);
 forward.onclick=()=>show(index+1);
 viewer.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||stage.classList.contains('large'))return;
  e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1));
 };
 viewer.onclose=()=>stage.replaceChildren();
}
setupGallery();
