// Generate standalone installation pages. iOS reads the manifest and title from
// the page being added to the Home Screen, even before the app is first opened.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../docs/webapp');
const copy = {
  fa: {
    title:'نصب چُغُک روی آیفون', intro:'این صفحه را در Safari آیفون باز کن.',
    share:'در نوار ابزار Safari روی اشتراک‌گذاری بزن. اگر آیکون را نمی‌بینی، اول منوی صفحه را باز کن.',
    add:'در فهرست پایین برو و «افزودن به صفحهٔ اصلی» را بزن.',
    done:'اگر «Open as Web App» را دیدی، روشنش بگذار. سپس «افزودن» را بزن.',
    first:'بعد از نصب', offline:'از آیکون چُغُک وارد شو و با اینترنت، زبان گفتارت را دانلود کن. وقتی «آمادهٔ استفادهٔ آفلاین» را دیدی، می‌توانی اینترنت را قطع کنی.',
    mic:'برای تبدیل زنده، دسترسی میکروفون را با «Allow» تأیید کن. برای فایل صوتی نیازی به میکروفون نیست.',
    scan:'برای نصب، این کد را با دوربین آیفون اسکن کن.', link:'کپی لینک نصب', copied:'لینک کپی شد', back:'صفحهٔ اصلی'
  },
  en: {
    title:'Install Choghok on iPhone', intro:'Open this page in Safari on your iPhone.',
    share:'Tap Share in the Safari toolbar. If it’s hidden, open the Page Menu first.',
    add:'Scroll down and choose Add to Home Screen.',
    done:'Leave Open as Web App on if shown, then tap Add.',
    first:'After installation', offline:'Open Choghok from its new icon while online and download your speech language. Wait for “Ready offline” before disconnecting.',
    mic:'Tap Allow for microphone access when you start live transcription. Audio files need no microphone access.',
    scan:'Scan with your iPhone camera to install.', link:'Copy installation link', copied:'Link copied', back:'Home'
  },
  ar: {
    title:'تثبيت Choghok على iPhone', intro:'افتح هذه الصفحة في Safari على جهاز iPhone.',
    share:'اضغط على «مشاركة» في شريط أدوات Safari. إذا لم تجدها، افتح قائمة الصفحة أولاً.',
    add:'مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية».',
    done:'اترك «فتح كتطبيق ويب» مفعّلاً إن ظهر، ثم اضغط على «إضافة».',
    first:'بعد التثبيت', offline:'افتح Choghok من أيقونته أثناء الاتصال بالإنترنت ونزّل لغة التحدث. انتظر ظهور «جاهز دون إنترنت» قبل قطع الاتصال.',
    mic:'اضغط على «السماح» لاستخدام الميكروفون عند بدء التحويل المباشر. لا تحتاج الملفات الصوتية إلى الميكروفون.',
    scan:'امسح الرمز بكاميرا iPhone للتثبيت.', link:'نسخ رابط التثبيت', copied:'تم نسخ الرابط', back:'الصفحة الرئيسية'
  },
  tr: {
    title:'Choghok’u iPhone’a yükle', intro:'Bu sayfayı iPhone’da Safari ile açın.',
    share:'Safari araç çubuğunda Paylaş’a dokunun. Görünmüyorsa önce sayfa menüsünü açın.',
    add:'Aşağı kaydırıp Ana Ekrana Ekle’yi seçin.',
    done:'Görünüyorsa Web Uygulaması Olarak Aç seçeneğini açık bırakıp Ekle’ye dokunun.',
    first:'Yükledikten sonra', offline:'İnternete bağlıyken yeni simgeden Choghok’u açıp konuşma dilinizi indirin. Bağlantıyı kesmeden önce “Çevrimdışı kullanıma hazır” yazısını bekleyin.',
    mic:'Canlı dönüştürmeyi başlatırken mikrofon için İzin Ver’e dokunun. Ses dosyaları için mikrofon gerekmez.',
    scan:'Yüklemek için kodu iPhone kameranızla tarayın.', link:'Yükleme bağlantısını kopyala', copied:'Bağlantı kopyalandı', back:'Ana sayfa'
  },
  ru: {
    title:'Установка Чогхока на iPhone', intro:'Откройте эту страницу в Safari на iPhone.',
    share:'Нажмите «Поделиться» на панели Safari. Если кнопки нет, откройте меню страницы.',
    add:'Прокрутите вниз и выберите «На экран Домой».',
    done:'Если есть переключатель «Открывать как веб-приложение», оставьте его включённым. Нажмите «Добавить».',
    first:'После установки', offline:'При подключённом интернете откройте Чогхок с экрана «Домой» и скачайте язык речи. Дождитесь сообщения «Готово к работе без интернета».',
    mic:'Для диктовки разрешите доступ к микрофону при первом запуске записи. Для аудиофайлов микрофон не нужен.',
    scan:'Наведите камеру iPhone на код для установки.', link:'Скопировать ссылку', copied:'Ссылка скопирована', back:'Главная'
  }
};
const icons = [
  'M8 9H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-3M12 15V2m-5 5 5-5 5 5',
  'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM12 7v10M7 12h10',
  'M4 13l5 5L20 6'
];
for(const [lang,t] of Object.entries(copy)) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir,'app-'+lang+'.webmanifest')));
  const home = lang==='en'?'../':'../'+lang+'.html';
  const page = `<!doctype html>
<html lang="${lang}" dir="${['ar','fa'].includes(lang)?'rtl':'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t.title}</title>
<meta name="theme-color" content="#f8f6ed">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${manifest.short_name}">
<link rel="manifest" href="app-${lang}.webmanifest">
<link rel="icon" href="../bird.svg">
<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
<link rel="stylesheet" href="ios.css?v=1">
<script defer src="ios.js?v=1"></script>
</head>
<body>
<main data-start="${manifest.start_url}">
  <div class="guide">
    <img class="icon" src="apple-touch-icon.png" width="72" height="72" alt="">
    <h1>${t.title}</h1>
    <p class="intro">${t.intro} <bdi dir="ltr">iOS 16.4+</bdi></p>
    <ol>
${[t.share,t.add,t.done].map((step,i)=>`      <li><div><bdi dir="ltr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg>${['Share','Add to Home Screen','Add'][i]}</bdi><p>${step}</p></div></li>`).join('\n')}
    </ol>
    <h2>${t.first}</h2>
    <p>${t.offline}</p>
    <p>${t.mic}</p>
  </div>
  <aside>
    <img width="222" height="222" src="ios-${lang}.png" alt="QR">
    <p>${t.scan}</p>
    <button type="button" data-copied="${t.copied}">${t.link}</button>
    <input type="url" aria-label="${t.link}" dir="ltr" hidden readonly>
    <a href="${home}">${t.back}</a>
  </aside>
</main>
</body>
</html>
`;
  fs.writeFileSync(path.join(dir,'ios-'+lang+'.html'),page);
}
