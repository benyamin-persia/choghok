import {alphabet} from './layouts.js?v=1';
import {installKeys} from '../keystrokes.js?v=2';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const segmenter = Intl.Segmenter && new Intl.Segmenter();
const split = s => segmenter ? Array.from(segmenter.segment(s),x=>x.segment) : Array.from(s);
const tail = value => value.slice(-512).trimStart().replace(/\s+/gu,' ');
const now = () => performance.now()/1000;

export function createWriter(output,speech,reportScene,caption) {
  const stage = document.getElementById('stage');
  const paper = document.createElement('div');
  paper.dir = 'auto';
  const state = {sequence:[],rows:[],text:''};
  let enabled=false, letters, nextSlot, fixed, pending, frame, volume=0, heard=0;
  const clip = {
    dictation:true, caption, toggle:()=>{}, localize:()=>{},
    fallback() {stage.classList.add('flat'); stage.replaceChildren(paper)},
    frame() {
      state.time = now();
      state.level = volume*Math.max(0,1-(state.time-heard)*4);
      state.playing = state.level>.03 || !!pending || state.time-(state.sequence.at(-1)?.at??-1)<.28;
      return state;
    }
  };
  installKeys(document.querySelector('.modes'),stage,clip,true);
  const sound = document.getElementById('typingSound');
  clip.localize();
  const handwriting = Promise.allSettled([
    document.fonts.load('20px Samim','چغک'),
    document.fonts.load('20px Vazir','پښتو'),
    document.fonts.load('650 20px Caveat','Hello Привет')
  ]);
  let completed=20;
  const tracked=(promise,weight)=>promise.then(value=>{
    reportScene(completed+=weight);
    return value;
  });
  const ready=Promise.all([tracked(import('../scene.js?v=12'),35),tracked(Promise.all([document.fonts.ready,handwriting]),15)]).then(([{studio}])=>{
    studio(stage,clip,reduced);
    stage.classList.remove('flat');
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  }).catch(()=>clip.fallback());

  function label() {
    state.rows = Array.from({length:6},(_,i)=>letters.slice(i*12,i*12+12));
  }
  function keyFor(c) {
    if (/^\s+$/u.test(c)) return 72;
    const letter = c.replace(/[\u200c\u200d]+$/u,'').toLocaleLowerCase(speech.value==='tr'?'tr':'en') || c;
    let i = letters.indexOf(letter);
    if (i<0) {
      // Cycle only through the extension bank, never the alphabet.
      i = nextSlot++;
      if (nextSlot===72) nextSlot=fixed;
      letters[i]=letter;
      label();
    }
    return i;
  }
  function print(text) {
    state.text = text;
    paper.textContent = text.slice(-115);
    clip.rtl = !text ? /^(fa|ar|he|ur|ps|ckb|sd|ug)(-|$)/.test(speech.value) : /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text);
  }
  function reset() {
    cancelAnimationFrame(frame);
    pending=null;
    state.sequence=[];
    letters=alphabet(speech.value);
    nextSlot=fixed=letters.length;
    while(letters.length<72) letters.push('');
    label();
    previous=target=tail(output.value);
    print(previous);
  }
  function tick() {
    const time=now();
    if (pending && time>=pending.at) {
      pending.at=time;
      state.sequence=state.sequence.slice();
      clip.keySound?.(pending.index===72);
      print(pending.text);
      pending=null;
      schedule(time);
    }
    if (pending || time-state.sequence.at(-1).at<.13) frame=requestAnimationFrame(tick);
  }
  let target='', previous='';
  function schedule(time) {
    if (state.text===target) return;
    const remaining=split(target.slice(state.text.length));
    const c=remaining[0];
    if (!c) return;
    const at=time+Math.max(.066,.122-remaining.length*.004);
    pending={at,c,index:keyFor(c),text:state.text+c};
    state.sequence=[...state.sequence.slice(-5),pending];
  }
  function update(value,live) {
    if (!enabled) return;
    target=tail(value);
    if (target===previous) return;
    // A rolling window can drop characters at the start during dictation.
    if (previous && !target.startsWith(previous)) {
      const start=previous.indexOf(target.slice(0,64));
      if (start>0) print(state.text.slice(start));
    }
    previous=target;
    if (document.hidden) return reset();
    // Recognizer partials can rewrite the last few words. Keep only the
    // already printed common prefix and discard any obsolete future tap.
    if (pending && target.startsWith(pending.text) && (live || target.length-pending.text.length<48)) return;
    cancelAnimationFrame(frame);
    if (pending) state.sequence=state.sequence.slice(0,-1);
    pending=null;
    const old=split(state.text), fresh=split(target);
    let n=0;
    while(n<old.length && old[n]===fresh[n]) n++;
    // A correction early in a sentence need not replay its unchanged ending.
    const suffix=old.slice(n), revised=fresh.slice(n).join('');
    // The recognizer often changes both the previous sentence boundary
    // and the trailing punctuation in the same event.
    while (suffix.length && /^[\p{P}\s]+$/u.test(suffix.at(-1))) suffix.pop();
    for(let size=suffix.length;size>=5;size--) {
      const end=revised.indexOf(suffix.slice(-size).join(''));
      if (end>=0) {
        n+=split(revised.slice(0,end)).length+size;
        break;
      }
    }
    // File conversion can return several minutes of speech at once.
    print(fresh.slice(0,live?n:Math.max(n,fresh.length-28)).join(''));
    schedule(now());
    if (pending) frame=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{if(enabled) reset()});
  return {
    ready,
    enable(on) {
      enabled=on;
      reset();
      if(sound) sound.hidden=!on;
      if(on && navigator.userActivation?.isActive) clip.startSound?.();
    },
    resumeSound() { if(enabled) clip.startSound?.(); },
    clear() {
      if (!reduced.matches) {
        if(stage.classList.contains('flat')){
          paper.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:400,easing:'ease-out'});
        }else state.clearAt=now();
      }
      reset();
    },
    localize:clip.localize, reset, update,
    listen(pcm) {
      if(!enabled) return;
      const samples=new Float32Array(pcm);
      let sum=0;
      for(const x of samples) sum+=x*x;
      volume=Math.min(1,Math.sqrt(sum/samples.length)*12);
      heard=now();
    }
  };
}
