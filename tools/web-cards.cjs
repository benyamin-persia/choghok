/** Render the two app previews from the assets shipped with the app. */
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');
const docs = path.resolve(__dirname,'../docs');
const labels = {
  fa:['چُغُک','وب‌اپ','تبدیل صدا به متن','در مرورگر','صدا روی دستگاهت می‌ماند','حالت چُغُکی','تو بگو،','چُغُک می‌نویسه','تایپ صوتی با ماشین تحریر سه‌بعدی'],
  ar:['Choghok','تطبيق الويب','حوّل كلامك إلى نص','في المتصفح','يبقى الصوت على جهازك','وضع تشغوكي','تحدّث،','ودع الطائر يكتب','إملاء صوتي بآلة كاتبة ثلاثية الأبعاد'],
  en:['Choghok','Web app','Speech to text','in your browser','Your audio stays on your device','Choghoki mode','You speak.','Choghok types.','Voice typing on a 3D typewriter'],
  tr:['Choghok','Web uygulaması','Tarayıcınızda','sesten metne','Sesiniz cihazınızda kalır','Çogoki modu','Siz konuşun.','Choghok yazsın.','3D daktiloyla sesli yazma'],
  ru:['Choghok','Веб-приложение','Из речи в текст','в браузере','Звук остаётся на устройстве','Режим Чогоки','Вы говорите.','Чогхок печатает.','Голосовой ввод на 3D-машинке']
};
const asset = (file,type) => 'data:'+type+';base64,'+fs.readFileSync(path.join(docs,file)).toString('base64');
const css = `
@font-face{font-family:V;src:url(${asset('vazir.woff2','font/woff2')});font-weight:100 900}
@font-face{font-family:J;src:url(${asset('jakarta.woff2','font/woff2')});font-weight:200 800}
html{overflow:hidden}body{position:relative;height:100vh;margin:0;overflow:hidden;font:700 28px J,V,sans-serif;color:#153b3b;background:linear-gradient(125deg,#e8fff6,#9de5cd)}
body.dark{background:radial-gradient(ellipse 43% 74% at var(--spot,72%) 45%,#26655e,#102c32 54%,#07131c 97%);color:#fff9e8}
body[dir=rtl],body[lang=ru]{font-family:V,sans-serif}
header,section,footer{position:absolute;inset-inline-start:68px}
header{top:65px;display:flex;align-items:center;gap:16px;font-size:37px;font-weight:850}
header img{width:54px}
small{border-inline-start:2px solid #568d8880;padding-inline-start:18px;font-size:24px;font-weight:650}
section{top:166px;height:290px;display:flex;flex-direction:column;justify-content:center;font-size:83px;line-height:1.22;font-weight:850;letter-spacing:-.04em}
[dir=rtl] section{letter-spacing:0;line-height:1.45}
span,footer{white-space:nowrap;width:max-content}
span+span,small{color:#007368}
.dark span+span,.dark small{color:#80edc8}
footer{bottom:87px;font-weight:550;font-size:29px}
.dark footer{color:#b1d2cd}

.dark[dir=rtl]{--spot:28%}
.bird{position:absolute;inset-inline-end:-44px;top:2px;width:730px;height:628px;mask-image:radial-gradient(ellipse,#000 63%,transparent 75%)}
.bird canvas{width:100%}
.dark footer{padding-inline-start:42px}
.dark footer:before{content:"";position:absolute;inset-inline-start:0;top:50%;width:30px;height:4px;border-radius:50%;background:#ffc56d}
.dark section span+span:after{content:"";display:block;height:12px;width:74%;margin-top:5px;border-top:5px solid #ffac58;border-radius:70%;transform:rotate(-2deg)}
.dark section{top:190px}
.dark header{color:#fff9e8}

.window{position:absolute;inset-inline-end:62px;top:111px;width:510px;height:399px;background:#fffdf4;border:3px solid #173c39;border-radius:26px;box-shadow:0 12px #173c39,0 30px 50px #11715833;transform:rotate(-4deg)}
[dir=rtl] .window{transform:rotate(4deg)}
.bar{height:52px;border-bottom:3px solid #173c39;display:flex;align-items:center;gap:9px;padding:0 22px;direction:ltr}
i{width:14px;height:14px;border-radius:50%;background:#ff8656}i+i{background:#ffcd70}i+i+i{background:#48b99f}
.window img{display:block;width:470px;margin:18px auto}
.lines{margin:0 54px;display:grid;gap:17px}
b{height:10px;background:#b3dbcc;border-radius:8px}b+b{width:85%}b+b+b{width:54%;position:relative}
b:last-child:after{content:'';position:absolute;inset-inline-end:-13px;top:-10px;background:#ed7946;width:4px;height:30px}
`;
// Render a fixed camera angle in the actual 3D scene for reproducible cards.
async function renderBird(page,lang){
  await page.route('https://card.test/**', route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    if(file==='turn.js')return route.fulfill({contentType:'text/javascript',body:
      'export function turntable(canvas,camera){camera.position.set(-6.6,9.4,14);camera.lookAt(0,2.15,0);return {update(){return false},resize(){}}}'});
    return route.fulfill({path:path.join(docs,file)});
  });
  await page.evaluate(async lang=>{
    const [{studio},{alphabet}]=await Promise.all([import('https://card.test/scene.js'),import('https://card.test/webapp/layouts.js')]);
    const letters=alphabet(lang);
    const text={fa:'سلام، دنیا!',en:'Hello, world!',tr:'Merhaba dünya!',ar:'مرحبًا بالعالم!',ru:'Привет, мир!'}[lang];
    const state={text,rows:Array.from({length:6},(_,i)=>letters.slice(i*12,i*12+12)),sequence:[],time:0,level:0};
    document.documentElement.lang=lang;
    await Promise.all([document.fonts.load('20px Samim','سلام'),document.fonts.load('20px Caveat','Hello')]);
    studio(document.querySelector('.bird'),{dictation:true,rtl:document.body.dir==='rtl',frame:()=>state},{matches:true});
  },lang);
  await page.waitForSelector('.bird canvas',{timeout:5000});
  await page.waitForTimeout(700);
}
async function renderCards(browser,lang) {
  const page=await browser.newPage({deviceScaleFactor:1.5,viewport:{width:1200,height:630}});
  try {
    for(const dark of [false,true]){
      const [brand,...words]=labels[lang];
      const [mode,line1,line2,caption]=words.slice(dark?4:0);
      const art=dark ? `<div class="bird"></div>`
        : `<div class="window"><div class="bar"><i></i><i></i><i></i></div><img src="${asset('webapp/microphone.svg','image/svg+xml')}"><div class="lines"><b></b><b></b><b></b></div></div>`;
      await page.setContent(`<!doctype html><script type="importmap">{"imports":{"three":"https://card.test/vendor/three/three.module.js","three/addons/":"https://card.test/vendor/three/addons/"}}</script><style>
        @font-face{font-family:Samim;src:url(${asset('webapp/samim.woff2','font/woff2')});unicode-range:U+0600-06FF}
        @font-face{font-family:Caveat;src:url(${asset('webapp/caveat.woff2','font/woff2')})}
        @font-face{font-family:Vazir;src:url(${asset('vazir.woff2','font/woff2')})}
${css}</style><body dir="${['fa','ar'].includes(lang)?'rtl':'ltr'}" lang="${lang}" class="${dark?'dark':''}">
        ${art}<header><img src="${asset('bird.svg','image/svg+xml')}">${brand}<small>${mode}</small></header>
        <section><span>${line1}</span><span>${line2}</span></section><footer>${caption}</footer>`);
      await page.evaluate(async()=>{
        await Promise.all([...document.images].map(i=>i.decode()));
        await document.fonts.ready;
        for(const el of document.querySelectorAll('section,footer,header')){
          let size=parseFloat(getComputedStyle(el).fontSize);
          while(el.scrollWidth>505 && size>18)el.style.fontSize=--size+'px';
          if(el.scrollWidth>505)throw Error('Card overflow');
        }
      });
      if(dark)await renderBird(page,lang);
      const name='share-'+(dark?'choghoki':'web')+'-'+lang+'.png';
      await page.screenshot({scale:'css',path:path.join(docs,name)});
      console.log(name);
    }
  } finally {await page.close()}
}
module.exports=renderCards;
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const selected=process.argv.slice(2);
  try{for(const lang of selected.length?selected:Object.keys(labels))await renderCards(browser,lang)}
  finally{await browser.close()}
})();
