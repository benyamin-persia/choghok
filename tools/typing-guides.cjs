// node tools/typing-guides.cjs <output-directory> with the screenshots.cjs dependencies.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
if(!process.argv[2])throw Error('Choose an output directory for the guides');
const output=path.resolve(process.argv[2]);
fs.mkdirSync(output,{recursive:true});
const asset=name=>fs.readFileSync(path.join(__dirname,'../Android/app/src/main/assets',name),'utf8');
const bird='data:image/svg+xml;base64,'+Buffer.from(asset('bird.svg')).toString('base64');
const font=fs.readFileSync(path.join(__dirname,'../docs/vazir.woff2')).toString('base64');
const license=fs.readFileSync(path.join(__dirname,'../docs/vazir-license.txt'),'utf8');
const html=`<!DOCTYPE html><html dir="rtl" lang="fa"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>راهنمای تصویری تایپ شناور چغک</title>
<style>
/* ${license} */
@font-face{font-family:v;src:url(data:font/woff2;base64,${font});font-weight:100 900}
:root{--bg:#edf3ff;--paper:#fff;--line:#d8e4f6;--ink:#122a51;--dim:#495e79;--main:#1d55b6;--on:#fff;--fill:#e2ecfe}
*{box-sizing:border-box}
body{margin:0;font:16px/1.65 v,sans-serif;background:var(--bg);color:var(--ink)}
button{cursor:pointer;background:var(--fill);color:var(--main);border:0;font:700 15px v;padding:10px;border-radius:13px}
button:focus-visible{outline:3px solid #ef8a32}
dialog{background:var(--paper);color:var(--ink);border:0;margin:auto;box-shadow:0 12px 70px #11284c30}
dialog::backdrop{background:#07193682}
${asset('typing-guide.css')}
#typingGuide{border-radius:24px;width:calc(100% - 20px)}
.tgTop{padding-top:16px}
main{width:min(100%,510px);margin:clamp(0px,5vh,80px) auto;padding:24px}
.logo{display:flex;align-items:center;gap:12px}
.logo img{width:53px;height:53px}
.logo b{display:block;color:var(--main);font-size:21px}
small{font-size:14px;color:var(--dim)}
h1{font-size:clamp(23px,6vw,32px);line-height:1.55;margin:26px 0 20px;letter-spacing:-.7px}
fieldset{border:0;padding:0;margin:0 0 20px}
legend{font-size:15px;margin-bottom:7px;color:var(--dim)}
.choice{display:flex;background:#dce7f8;border-radius:15px;padding:4px;gap:4px}
.choice button{flex:1;background:transparent;color:var(--dim);padding:10px 4px;line-height:1.5;font-size:14px}
.choice [aria-pressed=true]{background:white;color:var(--main);box-shadow:0 2px 6px #223a6f19}
nav{display:grid;gap:10px;margin:26px 0 15px}
nav button{display:flex;align-items:center;gap:12px;text-align:right;padding:16px 18px;font-size:17px;border-radius:18px;background:white;color:var(--ink)}
nav button:first-child{background:var(--main);color:white}
nav button:after{content:'';margin-right:auto;display:block;width:8px;height:8px;border-left:2px solid;border-bottom:2px solid;transform:rotate(45deg)}
nav small{display:block;color:inherit;font-weight:400;font-size:13px;opacity:.86}
nav svg{width:26px;height:26px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
article{width:480px;background:white;--accent:#1754b4;--stroke:#a8c9f5}
article.restricted{--accent:#006c68;--stroke:#8fd7cd}
.banner{background:#11316a;color:white;padding:23px 28px 20px;position:relative;overflow:hidden}
.banner:before,.banner:after{content:'';position:absolute;border:1px solid #ffffff20;border-radius:50%;width:260px;height:260px;left:-125px;top:-95px}
.banner:after{width:220px;height:220px;left:-105px;top:-75px}
.restricted .banner{background:#074e56}
.banner .logo{justify-content:space-between;font-size:16px;font-weight:650;color:#9ff4e3;position:relative;z-index:1}
.banner img{width:42px;height:42px;box-shadow:0 0 0 3px #ffffff22;border-radius:13px}
.banner h2{margin:5px 0 0;font-weight:850;font-size:31px;line-height:1.4;letter-spacing:-.8px}
.banner p{margin:4px 0 0;font-size:15px;color:#e3edff}
.flow{padding:21px 24px 2px}
.item{position:relative;padding-inline-start:45px;padding-bottom:20px}
.item:not(:last-child):before{content:'';position:absolute;inset-inline-start:16px;top:31px;bottom:-4px;border-inline-start:2px dashed var(--stroke)}
.item b{position:absolute;inset-inline-start:0;top:0;width:34px;height:34px;background:var(--accent);color:white;border-radius:50%;font-size:19px;display:grid;place-items:center}
.item h3{margin:0;font-size:20px;line-height:32px;letter-spacing:-.4px}
.item p{font-size:16px;color:#334a68;margin:3px 0 10px;line-height:1.62}
.item .tgArt{width:340px}
article footer{background:#e4f8f3;padding:16px 26px;color:#075e58;font-size:16px;font-weight:650}
@media(max-width:480px){main{margin:0 auto;padding:18px 16px}.logo img{width:45px;height:45px}h1{margin-top:20px}nav button{font-size:16px}}
</style>
<main>
 <div class="logo"><img src="${bird}" alt=""><div><b>چغک</b><small>راهنمای تصویری برای اندروید ۱۳ به بالا</small></div></div>
 <h1>چطور با صدایم تایپ کنم؟</h1>
 <fieldset><legend>گوشی من</legend><div class="choice" id="brand"><button aria-pressed="true" data-id="Samsung">سامسونگ</button><button aria-pressed="false" data-id="Xiaomi">شیائومی، ردمی یا پوکو</button></div></fieldset>
 <fieldset><legend>زبان منوهای گوشی</legend><div class="choice" id="locale"><button aria-pressed="true" data-id="en">انگلیسی</button><button aria-pressed="false" data-id="fa">فارسی</button></div></fieldset>
 <nav>
 <button data-section="setup"><svg viewBox="0 0 24 24"><path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/></svg><span>فعال‌سازی تایپ شناور<small>برای اولین بار از اینجا شروع کن</small></span></button>
 <button data-section="restricted"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0m-4 8v2"/></svg><span>رفع محدودیت دسترسی<small>فقط اگر گوشی دسترسی چغک را مسدود کرده</small></span></button>
 <button data-section="start"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0m-7 7v5m-4 0h8"/></svg><span>تایپ در پیام‌رسان<small>تایپ شناور را قبلاً فعال کرده‌ام</small></span></button>
 </nav>
 <small>این تصویرها نمونه‌اند. نام یا جای گزینه‌ها ممکن است در گوشی تو کمی فرق کند.</small>
</main>
<dialog id="typingGuide" aria-labelledby="tgTitle"></dialog>
<script>
${asset('typing-guide.js').replaceAll('bird.svg',bird)}
const phone={brand:'Samsung',locale:'en'};
document.querySelectorAll('.choice button').forEach(button=>button.onclick=()=>{
 const group=button.parentElement;
 phone[group.id]=button.dataset.id;
 for(const other of group.children)other.setAttribute('aria-pressed',String(other===button));
});
document.querySelectorAll('nav button').forEach(button=>button.onclick=()=>showTypingGuide(phone,button.dataset.section,false));
</script></html>`;
const file=path.join(output,'choghok-guide.html');
fs.writeFileSync(file,html);
const headings={setup:'فعال‌سازی تایپ شناور',restricted:'رفع محدودیت دسترسی',start:'تایپ در پیام‌رسان'};
const notes={
 setup:'به چغک برگرد. اگر پیام دسترسی به میکروفون را دیدی، «هنگام استفاده از برنامه» را بزن.',
 restricted:'به چغک برگرد و دوباره «تایپ شناور» را بزن. حالا می‌توانی تایپ صوتی چغک را در تنظیمات روشن کنی.',
 start:'برای خاموش کردن تایپ شناور، در چغک دوباره «تایپ شناور» را بزن.'
};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:480,height:950},deviceScaleFactor:2.25});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(file).href);
  await page.evaluate(()=>document.fonts.ready);
  for(const locale of ['en','fa'])for(const brand of ['Samsung','Xiaomi']){
   for(const section of ['setup','restricted','start']){
    if(section==='start'&&brand!=='Samsung')continue;
    const filename=(section==='start'?'dictation':brand.toLowerCase()+'-'+section)+'-'+locale+'.png';
    await page.evaluate(({locale,brand,section,headings,notes,bird})=>{
     const pages=typingGuidePages({brand,locale},false);
     const heading=section==='start'?'همهٔ گوشی‌ها':pages.brand;
     const menuLanguage=locale==='en'?'انگلیسی':'فارسی';
     document.body.innerHTML='<article class="'+section+'"><div class="banner"><div class="logo"><span>چغک &nbsp; / &nbsp; '+heading+'</span><img src="'+bird+'"></div>'+
      '<h2>'+headings[section]+'</h2><p>اندروید ۱۳ به بالا &nbsp; · &nbsp; نمونهٔ منوهای '+menuLanguage+'</p></div><div class="flow">'+
      pages[section].map(({title,body,art},i)=>'<div class="item"><b>'+(i+1).toLocaleString('fa')+'</b><h3>'+title+'</h3><p>'+body+'</p>'+art+'</div>').join('')+
      '</div><footer>'+notes[section]+'</footer></article>';
     return document.fonts.ready;
    },{locale,brand,section,headings,notes,bird});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('svg text')).filter(t=>{
     const box=t.getBBox();return box.x<0||box.x+box.width>360;
    }).map(t=>t.textContent));
    assert.deepEqual(overflow,[],filename);
    await page.locator('article').screenshot({path:path.join(output,filename)});
    console.log(filename);
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
