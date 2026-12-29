const $ = id => document.getElementById(id);
const pauseLabel = $('motion').title;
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
function motion(paused) {
  document.body.classList.toggle('paused', paused);
  const label = paused ? $('motion').dataset.play : pauseLabel;
  $('motion').title = label;
  $('motion').setAttribute('aria-label',label);
}
motion(reduce.matches);
reduce.onchange = () => motion(reduce.matches);
$('motion').onclick = () => motion(!document.body.classList.contains('paused'));

// Keep a static image if the SVG cannot be loaded inline.
fetch('perch.svg').then(r=>r.text()).then(text=>{
  const svg=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  if(svg.localName==='svg')$('perch').replaceWith(document.importNode(svg,true));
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
 let i=document.body.classList.contains('paused')?phrase.length:1;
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
 let d='M'+edge+' 320';
 for(let i=0;i<=count;i++){
   const t=i/count, x=Math.round(edge+width*t);
   const ground=y-rise*Math.pow(1-t,1.3)+7*Math.sin(9*t);
   const h=height*(.15+.85*(1-t))*(.22+random()*.9);
   const w=h*.24;
   for(const [dx,dy] of [[-1,0],[-.45,.34],[-.78,.26],[-.27,.62],[-.5,.53],[0,1],[.5,.53],[.27,.62],[.78,.26],[.45,.34],[1,0]]){
      d+='L'+Math.round(x+Math.sign(width)*dx*w)+' '+Math.round(ground-h*dy);
   }
 }
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('d',d+'V320Z');
 path.setAttribute('fill',fill);
 $('groves').append(path);
}
grove(0,430,225,57,70,'#378e93',100);
grove(1440,-675,225,106,94,'#378e93',135);
grove(0,550,275,68,93,'#206879',95);
grove(1440,-620,265,50,100,'#206879',100);
grove(0,675,328,47,110,'#113e54',100);
grove(1440,-740,328,55,115,'#113e54',110);
