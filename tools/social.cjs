// Run against a local server rooted at docs/. Use the same Playwright setup
// as screenshots.cjs. Optional arguments select the origin and locales.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const origin = new URL(process.env.STUDIO_URL || 'http://127.0.0.1:4318/');
const docs = path.resolve(__dirname, '../docs');
const locales = {
  en: ['73 languages', 'Web App', 'Speech to text', 'in your browser', 'Your audio stays on your device'],
  fa: ['۷۳ زبان', 'وب‌اپ', 'تبدیل صدا به متن', 'در مرورگر', 'صدا روی دستگاهت می‌ماند'],
  ar: ['٧٣ لغة', 'تطبيق الويب', 'حوّل كلامك إلى نص', 'في المتصفح', 'يبقى الصوت على جهازك'],
  tr: ['73 dil', 'Web uygulaması', 'Tarayıcınızda', 'sesten metne', 'Sesiniz cihazınızda kalır'],
  ru: ['73 языка', 'Веб-приложение', 'Из речи в текст', 'в браузере', 'Звук остаётся на устройстве']
};

// Modify only the live layout inside the capture tab. Keep the original WebGL
// scene, fonts, ink, cream background, logotype and hand-drawn underline.
const style = `
  html,body{display:block;overflow:hidden}
  header,main{width:auto;position:static;padding:0;display:block}
  .brand{position:absolute;inset-inline-start:68px;top:67px;gap:14px;font-size:39px;letter-spacing:-1.8px}
  .brand img{width:56px;height:56px}
  .brand small{font-size:25px;color:var(--green);font-weight:700;letter-spacing:normal;
    padding-inline-start:18px;border-inline-start:2px solid #14373335;margin-inline-start:5px}
  nav,.copy p,.actions,.meta,.player,#transcript{display:none!important}
  .copy{position:absolute;inset-inline-start:68px;top:210px;width:490px}
  html body .copy h1{font-size:84px;font-weight:800;line-height:1.14;margin:0;width:max-content}
  html[dir=rtl] body .copy h1{font-size:88px;line-height:1.38}
  .kicker{position:fixed;inset-inline-start:68px;bottom:120px;font-size:27px;gap:14px;
    text-transform:none;letter-spacing:-.035em;font-weight:700;white-space:nowrap}
  .kicker svg{width:37px;height:37px}
  .kicker b{font-weight:600;color:#516a63}
  body:not(.web-card) .kicker b:before{content:" · "}
  .stage{position:fixed;inset-inline-end:-18px;top:12px;width:688px;height:593px;direction:inherit;display:block}
  .art{width:100%;height:100%;direction:ltr}
  html[dir=rtl] .copy{top:195px}
  html[dir=rtl] .kicker{font-size:31px}
`;

async function render(browser, lang) {
  const page = await browser.newPage({
    viewport:{width:1200,height:630}, deviceScaleFactor:1.5, reducedMotion:'reduce'
  });
  try {
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    const filename=lang==='en'?'index.html':lang+'.html';
    await page.goto(new URL(filename+'?lang='+lang,origin).href);
    await page.addStyleTag({content:style});
    await page.waitForSelector('#art canvas', {timeout:15000});
    await page.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector('.brand img').decode();
    });
    // Wait through a reduced-motion frame after resizing the canvas.
    await page.waitForFunction(()=>document.querySelector('#art canvas').width>=1000);
    await page.waitForTimeout(700);
    for(const web of [false,true]){
      await page.evaluate(async ({labels,web})=>{
        const [languages,product,line1,line2,privacy]=labels;
        const title=document.querySelector('h1');
        const kicker=document.querySelector('.kicker span');
        if(web){
          document.body.classList.add('web-card');
          const sub=document.createElement('small');
          sub.textContent=product;
          document.querySelector('.brand').append(sub);
          const underline=title.querySelector('em');
          underline.querySelector('span').textContent=line2;
          title.replaceChildren(line1,document.createElement('br'),underline);
          kicker.textContent=privacy;
        }else{
          const count=document.createElement('b');
          count.textContent=languages;
          kicker.append(count);
        }
        await document.fonts.ready;
        for(const [element,max] of [[title,485],[document.querySelector('.kicker'),470]]){
          for(let size=parseFloat(getComputedStyle(element).fontSize);element.offsetWidth>max && size>18;){
            element.style.fontSize=--size+'px';
          }
        }
      },{labels:locales[lang],web});
      const info=await page.evaluate(()=>{
        const box=selector=>document.querySelector(selector).getBoundingClientRect();
        const a=box('h1'),b=box('.kicker');
        return {lang:document.documentElement.lang,clear:a.bottom<b.top-20,art:!!document.querySelector('#art canvas')};
      });
      assert.deepEqual(info,{lang,clear:true,art:true});
      assert.deepEqual(errors,[]);
      const output='share-'+(web?'web-':'')+lang+'.png';
      const png=await page.screenshot({scale:'css'});
      assert.equal(png.readUInt32BE(16),1200);
      assert.equal(png.readUInt32BE(20),630);
      fs.writeFileSync(path.join(docs,output),png);
      console.log(output,png.length);
    }
  } finally {await page.close()}
}

(async()=>{
  const selected=process.argv.slice(2);
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const lang of selected.length?selected:Object.keys(locales)){
      assert(Object.hasOwn(locales,lang));
      await render(browser,lang);
    }
  }finally{await browser.close()}
})();
