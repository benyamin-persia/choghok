// Six isolated keystrokes recorded by Nox_Sound, CC0. The last slice
// uses a heavier mechanical return for the space bar.
// https://freesound.org/people/Nox_Sound/sounds/550340/
export function installKeys(player,art,clip,dictation=false){
 const button=document.createElement('button');
 button.type='button';button.id='typingSound';
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="on" d="M16 8c2.4 2 2.4 6 0 8m3-11c4 4 4 10 0 14"/><path class="off" d="m16 10 5 5m-5 0 5-5"/></svg>';
 if(!window.AudioContext)return;
 player.append(button);
 let context,buffer,loading,muted=false,previous=-1;
 function render(){
   button.title={fa:'صدای ماشین تحریر',en:'Typewriter sound',tr:'Daktilo sesi',ru:'Звук печатной машинки',ar:'صوت الآلة الكاتبة'}[document.documentElement.lang]||'Typewriter sound';
   button.setAttribute('aria-label',button.title);
   button.setAttribute('aria-pressed',String(!!context&&!muted));
 }
 function start(){
   if(muted)return;
   context??=new AudioContext();
   if(context.state==='suspended')context.resume().catch(()=>{});
   loading??=fetch(new URL('./typewriter.mp3',import.meta.url))
     .then(response=>response.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
     .then(data=>buffer=data).catch(()=>{loading=null});
   render();
 }
 function hit(space,preview){
   if(muted||!buffer||document.hidden||context.state!=='running')return;
   const source=context.createBufferSource(),gain=context.createGain();
   const index=space?6:(previous+1+Math.floor(Math.random()*5))%6;
   previous=index;
   source.buffer=buffer;
   source.playbackRate.value=(space?.91:1)+.04*(Math.random()-.5);
   gain.gain.value=(dictation?.82:preview?.255:.135)*(.89+.2*Math.random());
   source.connect(gain);gain.connect(context.destination);
   source.start(0,index*.2,.19);
 }
 button.onclick=()=>{
   muted=!!context&&!muted;
   if(!muted){start();if(dictation||clip.audio.paused)loading.then(()=>hit(false,true))}
   render();
 };
 if(dictation){
   clip.startSound=start;
   clip.keySound=hit;
   clip.localize=render;
   return;
 }
 art.addEventListener('pointerup',start);
 player.querySelector('#play').addEventListener('click',start);
 art.addEventListener('keydown',start);
 clip.keySound=hit;
 render();
}
