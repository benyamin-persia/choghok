// Render the shipped WebView interfaces with sample data, without recording audio.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const packs = ['fa', 'en-ru-uk'];

async function capture(browser, platform, lang) {
  const android = platform === 'android';
  const fa = lang === 'fa';
  const ui = android ? 'Android/app/src/main/assets' : 'Windows/ui';
  const catalog = read(ui + '/languages.json');
  const version = android
    ? read('Android/app/build.gradle.kts').match(/versionName = "([^"]+)"/)[1]
    : read('Windows/Version.cs').match(/AssemblyVersion\("(\d+\.\d+\.\d+)\./)[1];
  const page = await browser.newPage({
    viewport: android ? {width:360, height:780} : {width:1010, height:710},
    deviceScaleFactor: android ? 3 : 1.5, isMobile: android, reducedMotion: 'reduce'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  await page.addInitScript(({android, lang, version, catalog, packs}) => {
    if (android) {
      window.App = {
        setting: key => ['ui','speech'].includes(key) ? lang : '',
        save: () => true, night: () => false, versionName: () => version,
        accessState: () => JSON.stringify({sdk:35,release:"15",brand:"Google",app:"چغک",
          service:lang==="fa"?"تایپ صوتی چغک":"Choghok voice typing"})
      };
      window.Models = {languages: () => catalog, installed: key => packs.includes(key)};
    } else {
      window.desktop = {catalog, hot:true, paste:true, direct:true, version, installed:packs};
      window.chrome.webview = {addEventListener(){}, postMessage(){}};
    }
  }, {android, lang, version, catalog, packs});
  if (android) {
    await page.goto(pathToFileURL(path.join(root, ui, 'index.html')).href);
  } else {
    // Use the same origin and module layout as WebView2. file: pages cannot
    // import the writer's nested ES modules under Chrome's default policy.
    const studioFiles = new Set(read('Windows/packaging/StudioFiles.txt').trim().split(/\r?\n/));
    await page.route('https://choghok.local/**', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (name.startsWith('studio/') && studioFiles.has(name.slice(7))) {
        return route.fulfill({path:path.join(root,'docs',name.slice(7))});
      }
      if (path.basename(name) === name && fs.existsSync(path.join(root,ui,name))) {
        return route.fulfill({path:path.join(root,ui,name)});
      }
      return route.fulfill({status:404});
    });
    await page.goto('https://choghok.local/index.html');
  }
  async function shot(name) {
    await page.evaluate(async () => {
      document.activeElement.blur();
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i => i.src && i.offsetWidth).map(i => i.decode()));
    });
    if (errors.length) throw errors[0];
    await page.screenshot({path:path.join(root, 'docs', name + '.png'), animations:'disabled'});
    console.log(platform, version, name);
  }
  if (android) {
    await shot(fa ? 'android-fa' : 'android-app');
    await page.evaluate(() => toggleTyping());
    await shot('android/typing-' + lang);
    await page.keyboard.press('Escape');
    await page.evaluate(() => openFloat());
    await shot('android/video-' + lang);
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      openGuide();
      document.querySelectorAll('#guide details').forEach((item,i) => item.open = i === 2);
    });
    await shot('android/guide-typing-' + lang);
    await page.keyboard.press('Escape');
    await page.evaluate(() => openLanguages());
    await shot(fa ? 'android/lang-fa' : 'android/lang');
    await page.keyboard.press('Escape');
    await page.click('#settings');
    await shot(fa ? 'android/settings-fa' : 'android/settings');
    await page.click('#accessTitle');
    await shot('android/permissions-' + lang);
  } else {
    await page.evaluate(lang => {
      en = lang === 'en';
      selectLanguage(lang);
      render();
      applyTheme(en);
    }, lang);
    await shot(fa ? 'windows-light' : 'windows-dark');
    await page.evaluate(() => {
      applyTheme(false);
      out.value = en
        ? 'The river was quiet in the early morning. A little bird was singing on a branch just above the water.\n\nTomorrow I’ll come back before sunrise to record the dawn chorus.'
        : 'صبح زود کنار رودخانه همه‌جا آرام بود. گنجشکی روی شاخه‌ای نزدیک آب آواز می‌خواند.\n\nفردا قبل از طلوع آفتاب برمی‌گردم تا صدای پرنده‌ها را ضبط کنم.';
      counts();
    });
    await shot('sample-' + lang);
    const original = await page.inputValue('#out');
    await page.evaluate(() => {
      out.value = en ? 'This morning I heard a sparrow sing by the river.' : 'صبح زود کنار رودخانه صدای گنجشک‌ها را شنیدم.';
      counts();
    });
    await page.click('#birdMode');
    await page.waitForSelector('#stage[aria-busy="false"] canvas');
    // Use the built-in reset command to finish the opening camera orbit.
    await page.locator('#stage canvas').press('Home');
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await shot('windows-studio-' + lang);
    await page.keyboard.press('Escape');
    await page.evaluate(value => { out.value = value; counts(); }, original);
    await page.click('#savePdf');
    await page.fill('#filename', fa ? 'صدای پرنده‌ها' : 'Birdsong');
    await shot(fa ? 'files-fa' : 'files');
    await page.keyboard.press('Escape');
    await page.evaluate(() => { out.value = ''; counts(); openFloat(true); });
    await shot(fa ? 'options-fa' : 'options');
  }
  await page.close();
}

(async () => {
  const platforms = process.argv.slice(2);
  if (!platforms.length) platforms.push('android','windows');
  if (platforms.some(p => !['android','windows'].includes(p))) throw Error('Expected android or windows');
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for (const platform of platforms) {
      for (const lang of ['fa','en']) await capture(browser, platform, lang);
    }
  } finally { await browser.close(); }
})();
