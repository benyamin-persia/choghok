// Exercise the Windows download dialog without fetching or installing a release.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const ui=path.resolve(__dirname,'../Windows/ui');

async function check(browser,lang){
 const fa=lang==='fa';
 const page=await browser.newPage({viewport:{width:400,height:560},colorScheme:fa?'dark':'light'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error));
 await page.addInitScript(({lang,catalog})=>{
  localStorage.setItem('win.ui',lang);
  window.desktop={catalog,version:'1.0.0',installed:['fa']};
  window.chrome.webview=Object.assign(new EventTarget(),{postMessage(args){window.lastCommand=args}});
 },{lang,catalog:fs.readFileSync(path.join(ui,'languages.json'),'utf8')});
 await page.goto(pathToFileURL(path.join(ui,'index.html')).href);
 const MiB=1048576;
 const state=(name,bytes=0,speed=0)=>page.evaluate(data=>{
  chrome.webview.dispatchEvent(new MessageEvent('message',{data}));
 },['updateState',name,'1.1.0',Math.floor(100*bytes/(40*MiB)),40*MiB,bytes,speed]);
 const bar=page.getByRole('progressbar');
 await state('available');
 assert.equal(await bar.count(),0);
 assert(!await page.isVisible('#updateTip'));
 await page.click('#updateAccept');
 assert.deepEqual(await page.evaluate(()=>window.lastCommand),['downloadUpdate','1.1.0']);
 await state('downloading');
 assert.equal(await page.textContent('#updatePercent'),fa?'۰٪':'0%');
 await state('downloading',20*MiB,2.5*MiB);
 assert.doesNotMatch(await page.textContent('#updateTitle'),/[%٪]/);
 assert.equal(await page.textContent('#updatePercent'),fa?'۵۰٪':'50%');
 assert.equal(await bar.evaluate(el=>el.value),50);
 // Sample both rectangles in the same frame while the dialog slides into view.
 const [labelRect,barRect]=await bar.evaluate(el=>[document.getElementById('updatePercent'),el]
  .map(node=>node.getBoundingClientRect().toJSON()));
 assert.deepEqual(labelRect,barRect);
 assert.equal(await page.textContent('#updateSpeed'),fa?'۲٫۵ مگابایت بر ثانیه':'2.5 MiB/s');
 assert.equal(await page.textContent('#updateAmount'),fa?'۲۰٫۰ از ۴۰٫۰ مگابایت':'20.0 of 40.0 MiB');
 await state('downloading',20*MiB+65536,128*1024);
 const tip=page.locator('#updateTip');
 assert(await tip.isVisible());
 assert.match(await tip.textContent(),fa?/VPN روشن و خاموش/:/VPN on and off/);
 assert(await tip.evaluate(el=>el.scrollWidth<=el.clientWidth));
 assert.equal(await page.textContent('#updateSpeed'),fa?'۱۲۸ کیلوبایت بر ثانیه':'128 KiB/s');
 await page.waitForFunction(text=>document.getElementById('updateSpeed').textContent===text,fa?'۰ بایت بر ثانیه':'0 B/s',{timeout:5000});
 await page.click('#updateLater');
 assert.deepEqual(await page.evaluate(()=>window.lastCommand),['cancelUpdate']);
 await state('available');
 assert.equal(await page.isVisible('#updateTransfer'),false);
 await state('downloading');
 assert.equal(await page.textContent('#updateSpeed'),fa?'در حال اتصال…':'Connecting…');
 await state('verifying',40*MiB);
 assert(!await tip.isVisible());
 assert.equal(await bar.evaluate(el=>el.value),100);
 assert.equal(await page.isVisible('#updateRate'),false);
 await state('ready',40*MiB);
 assert.equal(await page.isVisible('#updateTransfer'),false);
 await page.click('#updateLater');
 await page.click('#choose');
 await page.evaluate(()=>transfer('transfer',35));
 assert(await page.isVisible('#modelTip'));
 assert.equal(await page.textContent('#modelTip'),await tip.textContent());
 await page.evaluate(()=>transfer('cancelled',0));
 assert(!await page.isVisible('#modelTip'));
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(lang,'Windows update dialog passed');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await Promise.all(['fa','en'].map(lang=>check(browser,lang)))}finally{await browser.close()}
})();
