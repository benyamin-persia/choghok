// Render social metadata directly into HTML for link unfurlers that do not run JS.
// The English details page owns the shared layout. The other four are generated here.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const docs = path.join(__dirname, '../docs');
const base = 'https://choghok.fun/';
const locales = { en:'en_US', fa:'fa_IR', ar:'ar_SA', ru:'ru_RU', tr:'tr_TR' };
const read = file => fs.readFileSync(path.join(docs, file), 'utf8').replace(/\r/g,'');
const write = (file, text) => fs.writeFileSync(path.join(docs, file), text);
const details = lang => lang === 'en' ? 'details.html' : 'details-' + lang + '.html';
const descriptions = {
  en: ['You speak. Choghok types.', 'Screenshots and guides | Choghok',
    'Explore Choghok on Android and Windows. See live captions, voice typing and file transcription in action.',
    'Choghok listens through headphones and types speech on a green typewriter.'],
  fa: ['تو بگو، چُغُک می‌نویسه.', 'تصاویر و راهنمای چُغُک',
    'چغک رو در اندروید و ویندوز ببین. با زیرنویس زنده، تایپ صوتی و تبدیل فایل به متن آشنا شو.',
    'چغک با هدفون به صدا گوش می‌دهد و با ماشین تحریر سبز می‌نویسد.'],
  ar: ['أنت تتحدث، وChoghok يكتب.', 'صور ودليل الاستخدام | Choghok',
    'اكتشف Choghok على أندرويد وويندوز وتعرّف على الكتابة بالصوت وتحويل الملفات إلى نص والترجمة النصية المباشرة.',
    'يستمع Choghok عبر سماعات الرأس ويكتب الكلام على آلة كاتبة خضراء.'],
  tr: ['Siz konuşun. Choghok yazsın.', 'Ekran görüntüleri ve kılavuzlar | Choghok',
    'Android ve Windows için Choghok’u keşfedin. Canlı altyazıları, sesle yazmayı ve dosyaları metne dönüştürmeyi öğrenin.',
    'Choghok kulaklıkla dinliyor ve yeşil bir daktiloyla yazıyor.'],
  ru: ['Вы говорите. Choghok пишет.', 'Снимки экрана и инструкции | Choghok',
    'Посмотрите, как работают субтитры, голосовой ввод и расшифровка файлов в Choghok для Android и Windows.',
    'Чогхок слушает речь в наушниках и печатает на зелёной пишущей машинке.']
};
const studioCopy = {
  fa:['حالت چُغُکی | تایپ صوتی با ماشین تحریر سه‌بعدی','تو بگو، چُغُک می‌نویسه. زبان گفتارت رو انتخاب کن و ببین چطور حرف‌هات روی کاغذ نقش می‌بندن.'],
  en:['Choghoki mode | Voice typing on a 3D typewriter','Choose your spoken language and watch Choghok type your words onto paper in real time.'],
  ar:['وضع تشغوكي | إملاء صوتي بآلة كاتبة ثلاثية الأبعاد','اختر لغة التحدث وشاهد الطائر يكتب كلماتك على الورق مباشرة.'],
  tr:['Çogoki modu | 3D daktiloyla sesli yazma','Konuşma dilinizi seçin ve Choghok’un söylediklerinizi anında kâğıda yazmasını izleyin.'],
  ru:['Режим Чогоки | Голосовой ввод на 3D-машинке','Выберите язык речи и смотрите, как Чогхок печатает ваши слова на бумаге в реальном времени.']
};
function metadata(lang, web, title, description, url, studio=false) {
  const name = 'share-' + (studio ? 'choghoki-' : web ? 'web-' : '') + lang + '.png';
  const png = fs.readFileSync(path.join(docs, name));
  if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) throw Error(name);
  const image = base + name + '?v=' + createHash('sha256').update(png).digest('hex').slice(0,10);
  const alt = web ? title : descriptions[lang][3];
  const tags = [
    ['og:site_name','Choghok'], ['og:type','website'], ['og:title',title],
    ['og:description',description], ['og:url',url], ['og:locale',locales[lang]],
    ...Object.keys(locales).filter(l => l !== lang).map(l => ['og:locale:alternate',locales[l]]),
    ['og:image',image], ['og:image:secure_url',image], ['og:image:type','image/png'],
    ['og:image:width','1200'], ['og:image:height','630'], ['og:image:alt',alt],
    ['twitter:card','summary_large_image'], ['twitter:title',title],
    ['twitter:description',description], ['twitter:image',image], ['twitter:image:alt',alt]
  ];
  return tags.map(([key,value]) => '<meta ' + (key.startsWith('og:')?'property':'name') +
    '="' + key + '" content="' + value.replaceAll('"','&quot;') + '">').join('\n');
}

const layout = read('details.html');
for (const lang of Object.keys(locales)) {
  const [headline, title, description] = descriptions[lang];
  for (const web of [false,true]) {
    const file = (web ? 'webapp/' : '') + (lang === 'en' ? 'index' : lang) + '.html';
    const html = read(file);
    const name = web ? html.match(/<title>(.*?)<\/title>/)[1] : headline;
    const summary = html.match(/<meta name="description" content="([^"]+)"/)[1];
    const url = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
    const tags = metadata(lang, web, name, summary, url);
    const card = tags.match(/<meta property="og:image" content="([^"]+)"/)[1];
    const page = html.replace(/(?:<meta (?:property="og:|name="twitter:).*\n)+/, tags+'\n');
    write(file, page.replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/,
      (_, start, data, end) => start + JSON.stringify({ ...JSON.parse(data), image:card }) + end));
  }
  // Give unfurlers a standalone HTML response for the 3D mode.
  const studioPath = code => 'webapp/choghoki-' + code + '.html';
  const studioUrl = base + studioPath(lang);
  const [studioTitle,studioDescription] = studioCopy[lang];
  const tags = metadata(lang,true,studioTitle,studioDescription,studioUrl,true);
  const image = tags.match(/property="og:image" content="([^"]+)"/)[1];
  const studio = read('webapp/'+(lang==='en'?'index':lang)+'.html')
    .replace('<html ', '<html data-choghoki ')
    // Load the renderer while the studio starts instead of waiting for
    // app.js → writer.js → scene.js. Leave the regular editor lightweight.
    .replace(/<script type="importmap">.*<\/script>/, map => [
      map,
      '<link rel="modulepreload" href="../vendor/three/three.module.js">',
      '<link rel="modulepreload" href="../vendor/three/addons/geometries/RoundedBoxGeometry.js">'
    ].join('\n'))
    .replace('../locale.js?v=1','../locale.js?v=2')
    .replace(/<title>.*<\/title>/,'<title>'+studioTitle+'</title>')
    .replace(/<meta name="description".*/,'<meta name="description" content="'+studioDescription+'">')
    .replace(/<link rel="canonical".*/,'<link rel="canonical" href="'+studioUrl+'">')
    .replace(/(<link rel="alternate" hreflang="([^"]+)" href=")[^"]+/g,
      (_,prefix,code)=>prefix+base+studioPath(code==='x-default'?'en':code))
    .replace(/(?:<meta (?:property="og:|name="twitter:).*\n)+/,tags+'\n')
    .replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/,
      (_,start,data,end)=>start+JSON.stringify({...JSON.parse(data),name:studioTitle,description:studioDescription,url:studioUrl,image})+end)
    .replace(/<script>if\(new URLSearchParams.*<\/script>/, '<script>document.documentElement.classList.add("loading-studio")</script>');
  write(studioPath(lang),studio);
  // An explicit online entry outside the offline worker's scope. An old
  // worker can keep serving a recording tab until its transcript is safe.
  // Use the canonical app URL for models, language switches and sharing.
  if (lang==='fa') write('jojo.html',studio
    .replace('<html data-choghoki ', '<html data-choghoki data-show-welcome ')
    .replace('<meta charset="utf-8">', [
      '<meta charset="utf-8">',
      '<meta name="robots" content="noindex">',
      '<base href="/webapp/">',
      `<script>history.replaceState(null,'','/${studioPath(lang)}'+location.search)</script>`
    ].join('\n')));
  const url = base + details(lang);
  const links = Object.keys(locales).concat('x-default').map(code =>
    '<link rel="alternate" hreflang="' + code + '" href="' + base + details(code==='x-default'?'en':code) + '">');
  const head = [
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + url + '">',
    ...links, metadata(lang,false,title,description,url)
  ].join('\n');
  const dir = ['fa','ar'].includes(lang) ? 'rtl' : 'ltr';
  write(details(lang), layout.replace(/<html [^>]+>/,'<html lang="'+lang+'" dir="'+dir+'">')
    .replace(/<title>[\s\S]*?(?=<link rel="icon")/, head+'\n'));
}
require('./ios.cjs');
require('./pwa.cjs');
