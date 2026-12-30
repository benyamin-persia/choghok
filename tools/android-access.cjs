// Run with the Playwright Core setup used for screenshots.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assets=path.resolve(__dirname,'../Android/app/src/main/assets');
const catalog=fs.readFileSync(path.join(assets,'languages.json'),'utf8');

async function check(browser,lang,width,height){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e));
 await page.addInitScript(({lang,catalog})=>{
  window.calls=[];
  window.state={sdk:35,release:'15',brand:'Samsung',app:'چغک',service:'Choghok voice typing',locale:'en'};
  window.App={
   accessState:()=>JSON.stringify(window.state),startAccess:kind=>calls.push(kind),
   appInfo:()=>calls.push('info'),stopFloating:kind=>calls.push('stop '+kind),
   cancelAccess:()=>calls.push('cancel'),night:()=>false,versionName:()=>'test',
   setting:key=>key==='ui'?lang:'',save:()=>true,pinWidget:()=>widgetHelp()
  };
  window.Models={languages:()=>catalog,installed:key=>key==='fa'};
 },{lang,catalog});
 await page.goto(pathToFileURL(path.join(assets,'index.html')).href);
 await page.evaluate(()=>document.fonts.ready);
 const update=patch=>page.evaluate(p=>{Object.assign(window.state,p);refreshAccess()},patch);
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 const steps=()=>page.innerText('#accessSteps');
 const checkGuide=async(parent,section)=>{
  const link=page.locator('#'+parent+' [aria-controls="typingGuide"]');
  assert(await link.isVisible());
  assert(!await page.isVisible('#typingGuide'));
  await link.click();
  assert(await page.isVisible('#typingGuide'));
  const {brand,locale}=await page.evaluate(()=>window.state);
  const next=()=>page.locator('#typingGuide .tgNext').evaluate(b=>b.click());
  const title=()=>page.innerText('#tgTitle');
  const scene=()=>page.textContent('#typingGuide .tgScene');
  const restricted=lang==='fa'?'رفع محدودیت دسترسی':'Restricted settings';
  if(section==='setup'){
   assert.equal(await title(),lang==='fa'?'فعال‌سازی تایپ شناور':'Set up voice typing');
   await next();
   if(brand==='Samsung')assert.match(await scene(),locale==='fa'?/قابلیت دسترسی/:/Installed apps/);
   if(brand==='POCO')assert.match(await scene(),locale==='fa'?/برنامه‌های دانلودشده/:/Downloaded apps/);
   await next();
   await page.locator('#typingGuide .tgBranch').evaluate(b=>b.click());
  }
  assert.equal(await title(),restricted);
  for(let i=0;i<3;i++)await next();
  assert.match(await scene(),locale==='fa'?/مجاز کردن تنظیمات محدودشده/:/Allow restricted settings/);
  // Match Android Back. It should leave the parent open.
  assert.equal(await page.evaluate(()=>{
   const dialog=document.querySelector('dialog[open]');
   dialog.close();
   return dialog.id;
  }),'typingGuide');
  assert(await page.isVisible('#'+parent));
 };
 const checkDialog=async()=>{
  assert(await page.isVisible('#accessHelp'));
  await page.evaluate(()=>document.querySelector('#accessHelp').getAnimations().forEach(a=>a.finish()));
  assert(await page.evaluate(()=>{
   const body=document.querySelector('.helpBody'),button=document.querySelector('#accessCancel').getBoundingClientRect();
   return body.scrollWidth<=body.clientWidth+1&&button.bottom<=innerHeight+1&&button.top>=0;
  }));
 };
 for(const [sdk,id,reason] of [[28,'captions','deviceVersion'],[28,'voiceType','typingVersion'],[32,'voiceType','typingVersion'],[35,'mic','noMic'],[35,'captions','capturePolicy'],[35,'voiceType','micPolicy']]){
  await update({sdk,release:sdk===28?'9':sdk===32?'12':'15',typingBlock:id==='voiceType'?reason:'',micBlock:id==='mic'?reason:'',deviceBlock:id==='captions'?reason:''});
  assert.equal(await page.getAttribute('#'+id,'aria-disabled'),'true');
  await click(id);
  await checkDialog();
  assert(!await page.isVisible('#accessGo'));
  assert(!await page.isVisible('#accessGuide'));
  assert(await page.evaluate(reason=>document.querySelector('#accessMessage').textContent===reasonFor(reason),reason));
  await click('accessCancel');
 }
 assert.deepEqual(await page.evaluate(()=>calls),[]);
 await click('settings');
 await click('pinWidget');
 assert.match(await page.innerText('#pinHelp'),lang==='fa'?/ویجت‌ها/:/Widgets/);
 await page.evaluate(()=>recordFromWidget());
 assert(!await page.isVisible('#prefs'));
 await checkDialog();
 assert.equal(await page.evaluate(()=>accessKind),'mic');
 assert.deepEqual(await page.evaluate(()=>calls),[]);
 await click('accessCancel');
 await update({sdk:33,release:'13',typingBlock:'',micBlock:'',deviceBlock:'',connected:false,locale:'fa'});
 await click('learn');
 await page.locator('#topics details').nth(2).locator('summary').click();
 assert.match(await page.innerText('#topics'),/قابلیت دسترسی/);
 await checkGuide('guide','setup');
 await click('guideClose');
 await update({locale:'en'});
 await click('voiceType');
 await checkDialog();
 assert.match(await steps(),/Installed apps/);
 assert.match(await steps(),/Choghok voice typing/);
 assert(!await page.isVisible('#infoButton'));
 assert.equal(await page.innerText('#accessGuide'),lang==='fa'?'راهنمای تصویری':'Visual guide');
 await checkGuide('accessHelp','setup');
 await click('accessGo');
 await page.evaluate(()=>accessProblem('typing','accessibility'));
 await checkDialog();
 assert(await page.isVisible('#infoButton'));
 assert(await page.evaluate(()=>$('infoButton').getBoundingClientRect().bottom<=document.querySelector('.helpBody').getBoundingClientRect().bottom));
 assert.match(await page.innerText('#restrictedTitle'),/App was denied access/);
 assert.match(await page.innerText('#restrictedText'),/Allow restricted settings/);
 assert.match(await page.innerText('#restrictedText'),lang==='fa'?/اعتماد/:/trust/);
 assert.equal(await page.innerText('#accessGuide'),lang==='fa'?'راهنمای تصویری رفع محدودیت':'Restriction guide');
 await checkGuide('accessHelp','restricted');
 assert.deepEqual(await page.evaluate(()=>calls),['typing']);
 await click('infoButton');
 await update({connected:true});
 assert(!await page.isVisible('#restricted'));
 assert(!await page.isVisible('#accessGuide'));
 assert(await page.evaluate(()=>$('accessMessage').textContent!==reasonFor('accessibility')));
 await click('accessCancel');
 await click('captions');
 assert.match(await steps(),/Appear on top/);
 assert(!await page.isVisible('#accessGuide'));
 await checkDialog();
 await click('accessCancel');
 await update({brand:'POCO',maker:'Xiaomi',sdk:35,release:'15',connected:false});
 await click('voiceType');
 assert.match(await steps(),/General → Downloaded apps/);
 await click('restrictedTitle');
 await checkGuide('accessHelp','restricted');
 await click('restrictedTitle');
 await checkGuide('accessHelp','setup');
 await click('accessGo');
 await page.evaluate(()=>accessProblem('typing','accessibility'));
 await checkDialog();
 assert(await page.isVisible('#infoButton'));
 await update({locale:'fa'});
 assert.match(await page.innerText('#restrictedText'),/مجاز کردن تنظیمات محدودشده/);
 assert.match(await page.innerText('#restrictedText'),lang==='fa'?/پایین صفحه/:/bottom of App info/);
 assert.doesNotMatch(await page.innerText('#restrictedTitle'),/App was denied access/);
 await checkGuide('accessHelp','restricted');
 await update({connected:true,settings:true});
 assert(!await page.isVisible('#restricted'));
 assert.equal(await page.locator('#accessSteps li').count(),1);
 await click('accessGo');
 await page.evaluate(()=>accessStarted());
 await update({mic:true,settings:false,active:'typing',typingBlock:'micPolicy'});
 await click('voiceType');
 await update({active:'',typingBlock:'',overlay:true});
 await click('captions');
 assert.equal(await page.locator('#accessSteps li').count(),1);
 await click('accessGo');
 await page.evaluate(()=>accessProblem('device','projection'));
 await checkDialog();
 await click('accessCancel');
 await update({muted:true});
 await click('mic');
 await checkDialog();
 await click('accessCancel');
 await update({muted:false});
 // A tap while busy is ignored. A repeated tap must not duplicate the mic request.
 await page.evaluate(()=>{busy=true;recordFromWidget();busy=false});
 assert(!await page.evaluate(()=>accessPending));
 await page.evaluate(()=>{recordFromWidget();recordFromWidget()});
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 assert.deepEqual(await page.evaluate(()=>calls),['typing','info','typing','typing','stop typing','device','mic']);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(lang,width,height,'passed');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const lang of ['fa','en'])for(const [w,h] of [[320,568],[390,844],[740,360]])await check(browser,lang,w,h);
 }finally{await browser.close()}
})();
