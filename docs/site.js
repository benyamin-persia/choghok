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
const phrase=$('speech').textContent.split(' ');
let timer;
$('sing').onclick=()=>{
 clearTimeout(timer);
 const speech=$('speech');
 if(!speech.hidden){speech.hidden=true;return}
 speech.hidden=false;
 let i=reduce.matches?phrase.length:1;
 function step(){
   speech.textContent=phrase.slice(0,i).join(' ');
   if(i++<phrase.length)timer=setTimeout(step,280);
   else timer=setTimeout(()=>speech.hidden=true,4200);
 }
 step();
};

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
