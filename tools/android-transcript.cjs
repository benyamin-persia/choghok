// Run with the Playwright Core setup used for screenshots.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const assets=path.resolve(__dirname,'../Android/app/src/main/assets');

async function check(browser,ui){
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.addInitScript(({ui,catalog})=>{
  window.App={
   accessState:()=>JSON.stringify({sdk:35,release:'15',brand:'Android',mic:true}),
   setting:key=>key==='ui'?ui:'',save:()=>true,night:()=>false,versionName:()=>'test',
   fixture(){},cancel(){},report:s=>window.report=s
  };
  window.Models={languages:()=>catalog,installed:key=>key==='fa'};
 },{ui,catalog:fs.readFileSync(path.join(assets,'languages.json'),'utf8')});
 await page.goto(pathToFileURL(path.join(assets,'index.html')).href+'#test');
 await page.evaluate(()=>{
  recognitionAssets=async()=>[];
  makeWorker=()=>({postMessage(){},terminate(){}});
  window.draft=text=>worker.onmessage({data:{ev:[{type:'partial',open:[{text}]}]}});
  window.finish=words=>worker.onmessage({data:{done:true,ev:words?[{type:'commit',words:[{text:words}]}]:[]}});
 });
 const transcript=()=>page.evaluate(()=>[
  out.value,$('origin').textContent,$('kind').textContent,$('metric').textContent,$('count').textContent,
  $('saveText').disabled,$('copy').disabled,$('share').disabled
 ]);
 await page.evaluate(async()=>{await begin(false,'audio');showSource('meeting.wav');total=122;finish('سلام دنیا')});
 const initial=await transcript();
 assert.equal(initial[0],'سلام دنیا');
 assert.deepEqual(initial.slice(-3),[false,false,false]);
 await page.evaluate(async()=>{await begin(false,'video');showSource('broken.mp4');fail('decode failed')});
 assert.deepEqual(await transcript(),initial);
 assert.equal(await page.textContent('#state'),'decode failed');
 await page.evaluate(async()=>{await begin(true,'mic');release();accessProblem('mic','start');dismissAccess()});
 assert.deepEqual(await transcript(),initial);
 assert.equal(await page.textContent('#state'),'');
 await page.evaluate(async()=>{await begin(true,'mic');$('cancel').click()});
 assert.deepEqual(await transcript(),initial);
 await page.evaluate(async()=>{await begin(false,'audio');showSource('silent.wav');total=5;finish('')});
 assert.deepEqual(await transcript(),initial);
 assert.equal(await page.textContent('#state'),ui==='fa'?'گفتاری تشخیص داده نشد':'No speech detected');
 const report=JSON.parse(await page.evaluate(()=>window.report));
 assert.equal(report.audio,5);
 assert.equal(report.text,'');
 await page.evaluate(async()=>{await begin(true,'mic');draft('درود');draft('');finish('')});
 assert.deepEqual(await transcript(),initial);
 await page.evaluate(async()=>{await begin(true,'mic');draft('درود');$('cancel').click()});
 assert.equal((await transcript())[0],'درود');
 await page.evaluate(async()=>{await begin(false,'video');showSource('new.mp4');finish('تازه')});
 assert.deepEqual((await transcript()).slice(0,2),['تازه','new.mp4']);
 await page.close();
 console.log(ui,'transcript recovery passed');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const ui of ['fa','en'])await check(browser,ui)}finally{await browser.close()}
})();
