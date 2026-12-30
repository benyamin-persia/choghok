// Empty event batches mean "no change". Keep the last hypothesis until revised.
class Transcript {
 committed='';
 draft='';
 update(events){
  for(const e of events){
   if(e.type==='partial')this.draft=words(e.open)+words(e.tail);
   if(e.type==='commit'){this.committed+=words(e.words);this.draft=''}
   if(e.type==='replace'){this.committed=words(e.words);this.draft=''}
  }
  return (this.committed+this.draft).trim();
 }
}
function words(a){return (a||[]).map(w=>(w.join?'':' ')+w.text).join('')}
async function parallelAssets(asset){
 if(!self.crossOriginIsolated || typeof SharedArrayBuffer!=="function")return {};
 try{
  const threads=Number(await (await fetch('threads',{cache:'no-store'})).text());
  if(!Number.isInteger(threads)||threads<2||threads>6)return {};
  const [mt,helper]=await Promise.all([asset('tinyasr-mt.wasm'),asset('helper.js')]);
  return {threads,mt,helper:new TextDecoder().decode(helper)};
 }catch{return {}}
}
async function recognitionAssets(model){
 const asset=async name=>{const r=await fetch(name);if(!r.ok)throw Error(name);return name.endsWith('.pack')?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():r.arrayBuffer()};
 return Promise.all([...['tinyasr.wasm','silero_vad.onnx.pack',(model==='fa'?'':'models/')+model+'.tzf.pack','engine.js'].map(asset),parallelAssets(asset)]);
}
function makeWorker(source){
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
// Animate only new words. Revisions replace the old hypothesis immediately.
function drawLive(el,state,onFrame){
 clearTimeout(el.typingTimer);
 const fixed=state.committed.trimStart();
 const full=(state.committed+state.draft).trimStart();
 const old=el.textContent;
 const parts=full.startsWith(old)?full.slice(old.length).match(/\s*\S+/gu)||[]:[];
 let current=parts.length>1?old:full;
 const animate=parts.length>1&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const step=animate?Math.ceil(parts.length/5):0;
 function frame(){
  if(animate)current+=parts.splice(0,step).join('');
  if(!animate||!parts.length)current=full;
  const draft=document.createElement('span');
  draft.textContent=current.slice(fixed.length);
  el.dir=current?'auto':document.documentElement.dir;
  const before=el.scrollTop,follow=el.scrollHeight-el.clientHeight-before<16;
  el.replaceChildren(document.createTextNode(current.slice(0,fixed.length)),draft);
  el.scrollTop=follow?el.scrollHeight:before;
  onFrame?.(current);
  if(current!==full)el.typingTimer=setTimeout(frame,25);
 }
 frame();
}
