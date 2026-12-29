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
  id:'shahnameh', source:'https://3danet.net/bahram-beyzai-semiotics/',
  caption:'بهرام بیضایی · شاهنامه، دانشگاه استنفورد، ۲۰۱۳',
  // Bahram Beyzaie, Stanford Iranian Studies, 21 February 2013.
  // https://iranian-studies.stanford.edu/events/lecture-series/semiotics-iranian-myths
  // Sedānet, first lecture, 05:08.68–05:15.99. Load just this sentence on play.
  media:'https://dl.3danet.net/bahrambeyzai/نشانه شناسی اسطوره‌های ایرانی-1.mp3',
  range:'bytes=1317106-1347741',
  sha256:'3f325c1f72905494b02c3fc2f92b5a020fcdb6d7fd02dec87d845eb5381ad8a8',
  duration:7.416, preview:'شاهنامه از بزرگیِ ملتی حرف می‌زنه که با اشتباهات خودش به خُردی افتاده.',
  cues:[
   [0,"شاهنامه از بزرگیِ ملتی حرف می‌زنه",[0.12,1.58,1.84,2.43,2.75,2.98]],
   [3.45,"که با اشتباهات خودش",[3.45,3.57,3.72,4.32]],
   [5.53,"به خُردی افتاده.",[5.53,5.68,6.04]]
  ]
 }
];
// The lecture stays at its source. Check the selected frames before playback
// so an updated or replaced recording cannot play unrelated content.
async function loadExcerpt(track){
 const request=new AbortController();
 const timeout=setTimeout(()=>request.abort(),12000);
 try{
   const response=await fetch(track.media,{
     headers:{Range:track.range},signal:request.signal,
     credentials:'omit',referrerPolicy:'no-referrer'
   });
   if(response.status!==206){request.abort();throw Error('Audio range unavailable')}
   const bytes=await response.arrayBuffer();
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==track.sha256)throw Error('Recording changed');
   return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
 }finally{clearTimeout(timeout)}
}
export function sample(id='kennedy'){
 const track=tracks.find(t=>t.id===id||t.src===id+'.mp3') || tracks[0];
 const {cues,duration}=track;
 const audio=new Audio();
 audio.preload='metadata';
 if(track.src)audio.src=new URL(track.src,import.meta.url);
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
       if(track.range){
         // This recording has opposite stereo polarity. Use the left channel
         // so phones with a mono speaker can reproduce the lecture.
         const split=ctx.createChannelSplitter(2);
         source.connect(split);split.connect(analyser,0);
       }else source.connect(analyser);
       analyser.connect(ctx.destination);
     }catch{analyser=null}
   }
   if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
   if(audio.ended) audio.currentTime=0;
   try{
     loading=true;
     if(!audio.src && track.range){
       audio.dispatchEvent(new Event('loadexcerpt'));
       audio.src=await loadExcerpt(track);
     }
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
