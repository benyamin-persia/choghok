// Run from the repository root with the same Playwright setup as screenshots.cjs.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname,'../docs');
let revision = '', fail = false, packRequests = 0;
const mime = {
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript',
  '.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm',
  '.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ttf':'font/ttf','.mp3':'audio/mpeg'
};
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://127.0.0.1');
  const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  if (fail && file.endsWith('tinyasr.wasm')) return res.writeHead(503).end();
  if (file.endsWith('fa.tzf.pack')) packRequests++;
  let data = fs.readFileSync(file);
  if (file.endsWith('sw.js') && revision) data = Buffer.from(data.toString().replace(/const RELEASE = '[^']+';/,"const RELEASE = '"+revision+"';"));
  res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream',
    'Cache-Control':'no-store','Content-Length':data.length});
  res.end(data);
});
(async()=>{
  let browser, page;
  const errors = [];
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    browser = await chromium.launch({channel:'chrome', args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
    const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fa-IR'});
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror',err=>errors.push(err.message));
    const wait = condition=>page.waitForFunction(condition);
    const shell = () => page.evaluate(async ()=>(await caches.keys()).filter(k=>k.startsWith('choghok-shell-')));
    const ready = () => wait(()=>document.querySelector('#offlineInfo').textContent.includes('آمادهٔ استفادهٔ آفلاین') && !document.querySelector('#pick').disabled);
    const guide = async () => {
      if (!await page.isVisible('#appGuide')) await page.click('#appHelp');
    };
    const close = async () => {
      if (await page.isVisible('#appGuide')) await page.click('.guideHead button');
    };
    const check = async () => {await guide();await page.click('#checkUpdate')};
    for (const lang of ['en','fa','ar','ru','tr']) {
      const file = lang==='en'?'index':lang;
      const home = fs.readFileSync(path.join(root,file+'.html'),'utf8');
      assert(home.includes('href="webapp/ios-'+lang+'.html"'));
      await page.goto(base+'/webapp/ios-'+lang+'.html');
      assert.equal(await page.locator('ol li').count(),3);
      assert.equal(await page.locator('#record').count(),0);
      assert.equal(await page.getAttribute('link[rel=manifest]','href'),'app-'+lang+'.webmanifest');
      const manifest = JSON.parse(fs.readFileSync(path.join(root,'webapp/app-'+lang+'.webmanifest')));
      assert.equal(manifest.display,'standalone');
      assert.equal(await page.getAttribute('main','data-start'),manifest.start_url);
      assert.equal(manifest.id,'/webapp/');
    }
    await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
    fail = true;
    await page.goto(base+'/webapp/ios-fa.html');
    await page.waitForURL(/webapp\/fa\.html/);
    await guide();
    await page.waitForSelector('#saveAgain');
    fail = false;
    await page.click('#saveAgain');
    await wait(()=>navigator.serviceWorker.controller && document.querySelector('#offlineInfo').textContent.includes('دانلود'));
    await close();
    assert.equal(packRequests,0);
    await page.click('#download');
    await ready();
    assert.equal(packRequests,1);
    console.log('Home links, install pages, standalone startup, shell and Persian model OK');
    await page.evaluate(()=>{
      const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = () => {
        navigator.mediaDevices.getUserMedia = get;
        throw new DOMException('Denied','NotAllowedError');
      };
    });
    await page.click('#record');
    await page.waitForSelector('#appGuide[open]');
    assert(await page.isHidden('#iosInstall'));
    await close();
    console.log('Initial installation retry and microphone permission guidance OK');
    const original = await shell();
    assert.equal(original.length,1);
    await context.setOffline(true);
    await page.goto(base+'/webapp/fa.html?speech=fa');
    await ready();
    assert(await page.isHidden('#birdWelcome'));
    await check();
    await wait(()=>document.querySelector('#updateInfo').textContent.includes('اینترنت'));
    await close();
    await page.setInputFiles('#file',path.join(root,'beyzai.mp3'));
    await wait(()=>!document.querySelector('#pick').disabled && document.querySelector('#text').value.length>0);
    assert.match(await page.inputValue('#text'),/[آ-ی]/);
    console.log('Offline file ASR:',(await page.inputValue('#text')).length,'characters');
    await page.click('#clearPaper');
    assert.equal(await page.inputValue('#text'),'');
    assert(await page.isHidden('#clearPaper'));
    assert(await page.isDisabled('#copy'));
    await page.click('#record');
    await wait(()=>document.querySelector('#record').classList.contains('active'));
    await page.click('#record');
    await wait(()=>!document.querySelector('#pick').disabled);
    await page.goto(base+'/webapp/choghoki-fa.html?speech=fa');
    await ready();
    await wait(()=>!document.documentElement.classList.contains('loading-studio') && !document.querySelector('#typewriter').hidden);
    const greeting=page.locator('#birdWelcome');
    await greeting.waitFor({state:'visible'});
    assert.match(await greeting.textContent(),/😄.*آروم و شمرده/);
    assert.equal(await greeting.locator('a').evaluate(a=>a.href),base+'/fa.html#download');
    const fitsStudio = () => page.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const root=document.documentElement;
      const bubble=rect('birdWelcome');
      return root.scrollHeight<=innerHeight && root.scrollWidth<=innerWidth &&
        rect('status').bottom<=innerHeight && rect('record').bottom<=innerHeight &&
        (!bubble.width || (bubble.top>=rect('typewriter').top && bubble.left>=0 &&
          bubble.right<=innerWidth && bubble.bottom<rect('record').top));
    });
    assert(await fitsStudio());
    assert(await page.isHidden('#speechTip'));
    await page.setViewportSize({width:1318,height:963});
    const canvas=page.locator('#stage canvas');
    await canvas.waitFor();
    assert.equal(await canvas.getAttribute('title'),null);
    await canvas.press('ArrowLeft');
    await canvas.press('ArrowLeft');
    await wait(()=>Math.abs(new DOMMatrix(getComputedStyle(document.getElementById('birdWelcome')).transform).m13)>.05);
    assert(await fitsStudio());
    await canvas.press('0');
    await greeting.evaluate(el=>el.getAnimations()[0].finish());
    await greeting.waitFor({state:'hidden'});
    assert(await fitsStudio());
    assert.equal(await page.locator('#replayWelcome').count(),0);
    await page.setViewportSize({width:390,height:844});
    await page.click('#birdMode');
    await page.click('#birdMode');
    await page.waitForFunction(()=>document.getElementById('stage').getAttribute('aria-busy')==='false');
    assert(await greeting.isHidden());
    await page.reload();
    await ready();
    await wait(()=>!document.documentElement.classList.contains('loading-studio'));
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert(await greeting.isHidden());
    console.log('Choghoki greeting, app link, dismissal and session persistence OK');
    await page.click('#birdMode');
    await page.selectOption('#language','ru',{force:true});
    await wait(()=>document.documentElement.lang==='ru' && !document.querySelector('#pick').disabled);
    assert.equal(await page.getAttribute('[rel=manifest]','href'),'app-ru.webmanifest');
    await page.goto(base+'/webapp/?lang=fa');
    await ready();
    console.log('Offline microphone (fake input), studio, UI language switching and default launch OK');
    await context.setOffline(false);
    await wait(()=>!document.querySelector('#checkUpdate').disabled);
    await page.fill('#text','متن آزمایشی');
    revision='upgrade-1';
    await check();
    await wait(()=>document.querySelector('#updateInfo').textContent.includes('نسخهٔ جدید آماده'));
    assert.equal(await page.inputValue('#text'),'متن آزمایشی');
    assert(await page.isDisabled('#checkUpdate'));
    await close();
    await page.fill('#text','');
    await page.click('#appHelp');
    await wait(async()=>!!(await caches.keys()).includes('choghok-shell-upgrade-1') && (await caches.keys()).filter(k=>k.startsWith('choghok-shell-')).length===1);
    await ready();
    await close();
    assert.equal(packRequests,1);
    console.log('Deferred upgrade, shell replacement and model retention OK');
    const other = await context.newPage();
    await other.goto(base+'/webapp/fa.html');
    await other.fill('#text','متن پنجره دوم');
    await page.bringToFront();
    revision='upgrade-tabs';
    await check();
    await wait(()=>document.querySelector('#updateInfo').textContent.includes('بقیهٔ پنجره'));
    assert.equal(await other.inputValue('#text'),'متن پنجره دوم');
    await other.close();
    await check();
    await wait(()=>!!document.querySelector('#updatedNotice') && document.querySelector('#offlineInfo').textContent.includes('آمادهٔ استفادهٔ آفلاین'));
    await wait(async()=> (await caches.keys()).includes('choghok-shell-upgrade-tabs') && (await caches.keys()).filter(k=>k.startsWith('choghok-shell-')).length===1);
    await ready();
    console.log('Multi-window protection and manual installation OK');
    revision='incomplete';
    fail=true;
    await check();
    await wait(()=>document.querySelector('#updateInfo').textContent.includes('نشد'));
    assert((await shell()).includes('choghok-shell-upgrade-tabs'));
    await context.setOffline(true);
    await page.reload();
    await ready();
    await close();
    console.log('Failed upgrade preserved offline launch OK');
    fail=false;
    await page.click('#record');
    await wait(()=>document.querySelector('#record').classList.contains('active'));
    revision='upgrade-2';
    await context.setOffline(false);
    await wait(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
    assert(await page.isVisible('#record.active'));
    // A user can deliberately reopen the greeting while the recording tab
    // keeps its previous offline shell. No cache reset or transcript loss.
    const direct = await context.newPage();
    direct.on('pageerror',err=>errors.push(err.message));
    await direct.addInitScript(()=>sessionStorage.setItem('choghok-bird-welcome-v2','1'));
    await direct.goto(base+'/jojo.html');
    await direct.waitForSelector('#birdWelcome');
    await direct.waitForSelector('#speechReady');
    assert.equal(direct.url(),base+'/webapp/choghoki-fa.html?speech=fa');
    assert.equal(await direct.evaluate(()=>!!navigator.serviceWorker.controller),false);
    assert.equal(await direct.locator('#replayWelcome').count(),0);
    assert(await page.isVisible('#record.active'));
    await direct.close();
    await page.bringToFront();
    console.log('Direct greeting during recording and pending update OK');
    await page.click('#record');
    await wait(async()=> (await caches.keys()).includes('choghok-shell-upgrade-2') && (await caches.keys()).filter(k=>k.startsWith('choghok-shell-')).length===1);
    await ready();
    assert.equal(packRequests,1);
    assert.deepEqual(errors,[]);
    console.log('Automatic check on reconnect and update after recording OK');
  } catch (e) {
    if (page) console.error(await page.evaluate(async()=>({
      url:location.href,caches:await caches.keys(),status:document.querySelector('#status')?.textContent,
      offline:document.querySelector('#offlineInfo')?.textContent,update:document.querySelector('#updateInfo')?.textContent,
      controller:!!navigator.serviceWorker.controller,waiting:!!(await navigator.serviceWorker.getRegistration())?.waiting
    })).catch(()=>{}),errors);
    throw e;
  } finally {await browser?.close();server.close()}
})();
