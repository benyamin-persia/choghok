const tracks=[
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
 ]},
 {
  // Bahram Beyzaie, Shahnameh Cherah?, Ferdowsi Society of Northern California, 2011.
  id:'shahnameh', src:'beyzaie-shahnameh.mp3?v=2',
  caption:'بهرام بیضایی · شاهنامه، چرا؟',
  duration:30.1, preview:'شاهنامه داستان ملتیه که از بزرگی به خُردی افتاده.',
  cues:[
   [0,"شاهنامه داستان ملتیه",[0.22,0.56,0.96]],
   [1.36,"که از بزرگی",[1.36,1.52,1.73]],
   [2.16,"به خُردی افتاده،",[2.16,2.46,2.96]],
   [3.95,"از بالا فرو افتاده.",[3.95,4.32,5.06,5.4]],
   [7.68,"و در واقع",[7.68,9.55,9.79]],
   [11.3,"ما از این نقطه فاصله گرفتیم.",[11.3,11.49,11.63,11.83,12.17,12.64]],
   [14.85,"ما بیش از اون",[14.85,15.97,16.13,16.27]],
   [16.45,"بعداً فرو افتادیم.",[16.45,16.99,17.35]],
   [19.35,"یعنی ما تبدیل شدیم به",[19.35,19.58,19.78,20.22,20.64]],
   [21.26,"تمایل‌های مختلف.",[21.26,21.87]],
   [22.47,"یکیشو گفتم.",[22.47,22.98]],
   [23.75,"اول، دشنام به فردوسی",[23.75,24.55,25.05,25.28]],
   [26.18,"برای ستایش فاتحان جدید.",[26.18,26.67,28.02,28.66]]
  ]
 }
];
export function sample(id='kennedy'){
 const track=tracks.find(t=>t.id===id||t.src===id+'.mp3') || tracks[0];
 const {cues,duration}=track;
 const audio=new Audio();
 audio.preload='metadata';
 audio.src=new URL(track.src,import.meta.url);
 let loading=false;
 let ctx,analyser,bytes;
 async function toggle(){
   if(loading)return;
   if(!audio.paused){audio.pause();return}
   if(!ctx && window.AudioContext){
     try{
       ctx=new AudioContext();
       analyser=ctx.createAnalyser();analyser.fftSize=512;
       bytes=new Uint8Array(analyser.frequencyBinCount);
       const source=ctx.createMediaElementSource(audio);
       source.connect(analyser);
       analyser.connect(ctx.destination);
     }catch{analyser=null}
   }
   if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
   if(audio.ended) audio.currentTime=0;
   try{
     loading=true;
     await audio.play();
   }catch(error){
     audio.dispatchEvent(new Event('sampleerror'));
     console.warn('Playback unavailable',error);
   }finally{loading=false}
 }
 function frame(){
   const time=audio.ended?duration:audio.currentTime,playing=!audio.ended&&!audio.paused;
   const idx=Math.max(0,cues.findLastIndex(([at])=>at<=time));
   const [,line,times]=cues[idx];
   const words=line.split(' ').slice(0,time||playing?times.filter(t=>t<=time).length:0);
   const text=words.join(' '),word=words.at(-1)||'';
   const full=[...cues.slice(0,idx).map(c=>c[1]),text].join(' ').trim();
   let level=0;
   if(playing&&analyser){
     analyser.getByteTimeDomainData(bytes);
     for(let i=0;i<bytes.length;i++)level+=(bytes[i]-128)**2;
     level=Math.min(1,Math.sqrt(level/bytes.length)/23);
   }
   return {playing,time,duration,progress:Math.min(1,time/duration),line,text,word,full,level};
 }
 return {audio,toggle,frame,...track};
}
