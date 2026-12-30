// Run with the Playwright setup from screenshots.cjs. Pass --ui Windows/dist/ui
// to check a packaged build without falling back to the website's source files.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const args=process.argv.slice(2);
if(args.length && (args.length!==2 || args[0]!=='--ui'))throw Error('Usage: node tools/windows-studio.cjs [--ui path]');
const root=path.resolve(__dirname,'..');
const ui=args.length?path.resolve(args[1]):path.join(root,'Windows/ui');
const catalog=fs.readFileSync(path.join(ui,'languages.json'),'utf8');
const version=fs.readFileSync(path.join(root,'Windows/Version.cs'),'utf8').match(/AssemblyVersion\("(\d+\.\d+\.\d+)\./)[1];
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript',
 '.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.mp3':'audio/mpeg'};
let releaseWriter;
const writerReady=new Promise(resolve=>releaseWriter=resolve);
const server=http.createServer(async (req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const shared=!args.length && url.pathname.startsWith('/studio/');
 const dir=shared?path.join(root,'docs'):ui;
 const file=path.resolve(dir,shared?url.pathname.slice('/studio/'.length):url.pathname.slice(1));
 const type=mime[path.extname(file)];
 if(req.method!=='GET'||!type||!file.startsWith(dir+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
 if(file.endsWith('writer.js'))await writerReady;
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
 fs.createReadStream(file).pipe(res);
});

async function checkLayout(page,width,height,studio=true){
 await page.setViewportSize({width,height});
 const problems=await page.evaluate(async studio=>{
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const issues=[];
  if(document.documentElement.scrollWidth>innerWidth+1 || document.documentElement.scrollHeight>innerHeight+1)issues.push('overflow');
  const controls=studio?['birdMode','stage','studioMic','typingSound','studioCopy','studioClear']:['birdMode'];
  for(const id of controls){
   const el=document.getElementById(id),r=el.getBoundingClientRect();
   if(!r.width || !r.height || r.left<-.5 || r.right>innerWidth+.5 || r.top<-.5 || r.bottom>innerHeight+.5)issues.push(id+' outside viewport');
   if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(id+' obstructed');
  }
  const beside=(first,next)=>{
   const a=document.querySelector(first).getBoundingClientRect(),b=document.querySelector(next).getBoundingClientRect();
   const gap=document.dir==='rtl'?a.left-b.right:b.left-a.right;
   if(!a.width || gap<0 || gap>28 || Math.abs(a.y+a.height/2-b.y-b.height/2)>4)issues.push(next+' not beside '+first);
  };
  if(innerWidth>=1010)beside('header h1','#birdMode');
  if(studio)beside('#birdMode','#typingSound');
  return issues;
 },studio);
 assert.deepEqual(problems,[],width+'×'+height+' '+problems.join(', '));
}

async function check(browser,flat){
 const page=await browser.newPage({viewport:{width:1010,height:710},reducedMotion:flat?'reduce':'no-preference'});
 page.setDefaultTimeout(12000);
 const errors=[];
 const origin='http://127.0.0.1:'+server.address().port;
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())});
 await page.route('**/*',route=>{
  if(route.request().url().startsWith(origin+'/'))return route.continue();
  errors.push('External request '+route.request().url());
  return route.abort();
 });
 await page.addInitScript(({catalog,flat,version})=>{
  localStorage.setItem('win.ui','fa');
  window.desktop={catalog,installed:['fa','en-ru-uk'],hot:true,direct:true,paste:true,version};
  window.commands=[];
  chrome.webview=Object.assign(new EventTarget(),{postMessage(args){commands.push(args)}});
  if(flat){
   const context=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type.includes('webgl')?null:context.call(this,type,...args);
   };
  }
 },{catalog,flat,version});
 await page.goto(origin+'/index.html');
 const persianVersion=version.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]).replaceAll('.','٫');
 assert.equal(await page.textContent('#appVersion'),'نسخه '+persianVersion);
 assert((await page.textContent('#about')).includes(persianVersion));
 const toggle=page.locator('header #birdMode');
 const loader=page.locator('#studioLoader');
 const sample='امروز کنار رودخانه قدم زدم.';
 assert.equal(await toggle.getAttribute('role'),'switch');
 assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert(!await loader.isVisible());
 await checkLayout(page,1010,710,false);
 assert(await page.isHidden('#clearText'));
 await page.evaluate(value=>{out.value=value;originKind='mic';showSource('');counts()},sample);
 await page.click('#clearText');
 assert(await page.isHidden('#clearText'));
 assert(await page.isHidden('#source'));
 assert.equal(await page.inputValue('#out'),'');
 const faPosition=await toggle.boundingBox();
 await page.evaluate(value=>{out.value=value;counts()},sample);
 await toggle.click();
 // Hold the module response so even a very fast machine has to show the loader.
 if(!flat){
  await loader.waitFor({state:'visible'});
  assert(await loader.getByRole('progressbar').isVisible());
  assert((await page.textContent('#studioLoading')).trim());
  await page.keyboard.press('Escape');
  assert(!await loader.isVisible());
  assert.equal(await page.inputValue('#out'),sample);
  await toggle.click();
  await loader.waitFor({state:'visible'});
  releaseWriter();
 }
 const stage=page.locator(flat?'#stage.flat':'#stage canvas');
 await stage.waitFor({state:'visible'});
 await loader.waitFor({state:'hidden'});
 assert.equal(await toggle.getAttribute('aria-checked'),'true');
 if(flat)assert.equal(await stage.textContent(),sample);
 await checkLayout(page,1010,710);
 assert.deepEqual(await toggle.boundingBox(),faPosition,'Switch moved when entering Choghoki mode in Persian');
 await checkLayout(page,420,520);
 assert.equal(await page.getAttribute('#typingSound','aria-pressed'),'false');
 await page.click('#typingSound');
 assert.equal(await page.getAttribute('#typingSound','aria-pressed'),'true');
 await page.click('#studioCopy');
 assert.deepEqual(await page.evaluate(()=>commands.find(([op])=>op==='copy')),['copy',sample]);
 await page.keyboard.press('Escape');
 assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert.equal(await page.inputValue('#out'),sample);
 await page.click('#settings');
 await page.selectOption('#interface','en');
 await page.click('#done');
 assert.equal(await page.getAttribute('html','lang'),'en');
 assert.equal(await page.textContent('#appVersion'),'Version '+version);
 assert((await page.textContent('#about')).includes(version));
 await page.click('#learn');
 assert((await page.textContent('#topics')).includes('Choghoki mode'));
 await page.keyboard.press('Escape');
 await page.click('#choose');
 await page.locator('#packs button').filter({hasText:/^English/}).click();
 assert.equal(await page.inputValue('#lang'),'en');
 await checkLayout(page,1010,710,false);
 const enPosition=await toggle.boundingBox();
 await toggle.click();
 await stage.waitFor({state:'visible'});
 await loader.waitFor({state:'hidden'});
 assert.equal(await page.inputValue('#out'),sample);
 assert.equal(await page.locator('#stage canvas').count(),flat?0:1);
 assert.equal(await page.locator('#typingSound').count(),1);
 assert.equal(await page.getAttribute('#typingSound','aria-label'),'Typewriter sound');
 assert.equal(await page.getAttribute('#typingSound','aria-pressed'),'true');
 await page.click('#typingSound');
 await checkLayout(page,420,520);
 await checkLayout(page,1010,710);
 assert.deepEqual(await toggle.boundingBox(),enPosition,'Switch moved when entering Choghoki mode in English');
 await page.click('#studioClear');
 assert(await page.isHidden('#studioClear'));
 assert.equal(await page.inputValue('#out'),'');
 assert(await page.isDisabled('#studioCopy'));
 await page.click('#studioMic');
 assert.deepEqual(await page.evaluate(()=>commands.filter(([op])=>op==='mic')),[['mic','false']]);
 // Simulate an in-progress live session and return to the ordinary window.
 await page.evaluate(value=>{wasLive=busy=live=true;out.value=value;controls();counts()},sample);
 assert(await page.isDisabled('#studioClear'));
 if(flat)await page.waitForFunction(value=>document.getElementById('stage').textContent===value,sample);
 await toggle.click();
 assert(await page.evaluate(()=>live && busy));
 assert.equal(await page.inputValue('#out'),sample);
 assert(!await page.evaluate(()=>commands.some(([op])=>['stop','cancel'].includes(op))));
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(flat?'Flat fallback':'WebGL','Windows studio passed in Persian and English');
}

(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  await check(browser,false);
  await check(browser,true);
 }finally{
  releaseWriter();
  await browser?.close();
  server.close();
 }
})();
