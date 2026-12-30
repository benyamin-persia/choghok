(() => {
  const translations = {
    en: ['Home','Guides','Language','Download','Portable ZIP','Open web app','Get in touch','Close','Previous','Next','Zoom','Image unavailable','Try again'],
    fa: ['خانه','راهنما','زبان','دانلود','نسخه پرتابل','وب‌اپ','ارتباط با ما','بستن','قبلی','بعدی','بزرگ‌نمایی','تصویر بارگذاری نشد','تلاش دوباره'],
    ar: ['الرئيسية','الدليل','اللغة','تنزيل','نسخة محمولة','تطبيق الويب','تواصل معنا','إغلاق','السابق','التالي','تكبير وتصغير','تعذر تحميل الصورة','حاول مجددًا'],
    ru: ['Главная','Справка','Язык','Скачать','Портативная версия','Веб-приложение','Связаться с нами','Закрыть','Назад','Далее','Масштаб','Изображение недоступно','Повторить'],
    tr: ['Ana sayfa','Kılavuz','Dil','İndir','Taşınabilir ZIP','Web uygulaması','İletişim','Kapat','Önceki','Sonraki','Yakınlaştır','Görsel yüklenemedi','Tekrar dene']
  };
  const requested = new URLSearchParams(location.search).get('lang');
  const lang = document.documentElement.lang;
  const detailsURL = code => (code==='en'?'details.html':'details-'+code+'.html') + location.hash;
  if (Object.hasOwn(translations,requested) && requested!==lang) {
    location.replace(detailsURL(requested));
    return;
  }
  const [home, guides, language, download, zip, web, contact, closeTitle, arrowPrevTitle, arrowNextTitle, zoomTitle, errorMsg, retry] = translations[lang];
  const root = document.documentElement;
  const embedded = window.top !== window;
  root.classList.toggle('embedded',embedded);
  root.lang = lang;
  root.dir = ['fa','ar'].includes(lang) ? 'rtl' : 'ltr';
  const $ = selector => document.querySelector(selector);
  function element(tag,cls,text){
    const node = document.createElement(tag);
    if(cls) node.className = cls;
    if(text) node.textContent = text;
    return node;
  }
  const file = (lang === 'en' ? 'index' : lang) + '.html';
  for(const link of document.querySelectorAll('.home')){
    link.href = lang === 'en' ? './?lang=en' : file;
    link.querySelector('span').textContent = link.classList.contains('brand') ? (lang === 'fa' ? 'چُغُک' : 'Choghok') : home;
  }
  $('#guideLink').textContent = guides;
  $('#language').ariaLabel = language;
  $('#language').value = lang;
  $('#language').onchange = event => { location.href = detailsURL(event.target.value); };
  $('#web').href = 'webapp/' + (lang === 'en' ? '' : file);
  $('#web span').textContent = web;
  $('#zip').textContent = zip;
  $('.support span').textContent = contact;
  const downloadURLs = {
    android: ['v1.4.6/Choghok-1.4.6.apk','1.4.6'],
    windows: ['windows-v1.4.6/Choghok-Setup-x64.exe','1.4.6']
  };

  function showPlatform(button){
    const active = button.getAttribute('aria-controls');
    for(const option of document.querySelectorAll('.platforms button')){
      const target = option.getAttribute('aria-controls');
      option.setAttribute('aria-pressed',target === active);
      document.getElementById(target).hidden = target !== active;
    }
    const key = active.split('-')[0];
    const [path,version] = downloadURLs[key];
    $('#get').href = 'https://github.com/ohmydevops/choghok/releases/download/' + path;
    const name = button.textContent.trim();
    $('#get span').textContent = lang === 'tr' ? name + ' ' + download : download + ' ' + name;
    $('#get bdi').textContent = version;
    $('#zip').hidden = key !== 'windows';
  }

  function screenshot(link){
    const img = link.querySelector('img');
    const src = img.getAttribute('src');
    // Only root PNGs and Android gallery PNGs, optionally with their cache key.
    if(!/^(?:android\/)?[a-z0-9_-]+\.png(?:\?v=[a-z0-9.-]+)?$/i.test(src)) throw Error('Unknown screenshot path');
    return {
      src:new URL('./' + src, location.href).href,
      alt:img.alt,
      caption:link.querySelector('span').textContent,
      width:Number(img.getAttribute('width')),
      height:Number(img.getAttribute('height'))
    };
  }

  function openPhoto(items,index,onChange){
    const viewer = new PhotoSwipe({
      dataSource:items,index,closeTitle,arrowPrevTitle,arrowNextTitle,zoomTitle,errorMsg,
      bgOpacity:.96,showHideAnimationType:'fade',padding:{top:56,bottom:embedded ? 110 : 48,left:9,right:9}
    });
    viewer.on('uiRegister',()=>viewer.ui.registerElement({
      name:'caption',appendTo:'root',onInit(el){
        el.dir = 'auto';
        el.setAttribute('aria-live','polite');
        viewer.on('change',()=>{
          el.textContent = items[viewer.currIndex].caption;
          if(onChange) onChange(viewer.currIndex);
        });
      }
    }));
    viewer.init();
    return viewer;
  }

  function gallery(panel,items){
    const desktop = panel.id === 'windows-shots';
    const rail = element('div','rail');
    const pictures = items.map((item,index)=>{
      const link = element('a','picture');
      link.href = item.src;
      const frame = element('span','frame');
      const image = new Image(item.width,item.height);
      image.src = item.src;
      image.alt = item.alt;
      image.loading = 'lazy';
      frame.append(image);
      link.append(frame);
      if(window.PhotoSwipe){
        link.setAttribute('aria-haspopup','dialog');
        link.addEventListener('click',event=>{
          if(event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          const viewer = openPhoto(items,index,desktop ? select : null);
          // Changing Windows slides hides the link PhotoSwipe would focus on close.
          if(desktop) viewer.on('destroy',()=>{
            if(link.hidden) pictures[viewer.currIndex].focus({preventScroll:true});
          });
        });
      }
      if(desktop){
        const icon = element('span','expand');
        icon.innerHTML = '<svg aria-hidden="true"><use href="#expand"/></svg>';
        frame.append(icon);
        const tab = element('button','option');
        const thumb = new Image(item.width,item.height);
        thumb.loading = 'lazy';
        thumb.src = item.src;
        thumb.alt = '';
        tab.append(thumb,element('span',null,item.caption));
        tab.onclick = () => select(index);
        rail.append(tab);
      }else link.append(element('span','label',item.caption));
      return link;
    });
    function select(active){
      pictures.forEach((link,i)=>{
        link.hidden = i !== active;
        rail.children[i].setAttribute('aria-pressed',i === active);
      });
    }
    panel.append(...pictures);
    if(desktop){
      panel.append(rail);
      select(0);
    }
  }

  function guide(source){
    const row = element('details');
    if(source.id === 'android-guide') row.id = source.id;
    const label = element('summary');
    const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path = document.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d',source.querySelector('summary path').getAttribute('d'));
    icon.append(path);
    icon.setAttribute('aria-hidden','true');
    icon.setAttribute('class','topic-icon');
    icon.setAttribute('viewBox','0 0 24 24');
    label.append(icon,element('span',null,source.querySelector('summary span').textContent));
    const answer = element('div','answer');
    // Rebuild text formatting and repository links without inserting fetched HTML.
    function copy(parent,into){
      for(const child of parent.childNodes){
        if(child.nodeType === Node.TEXT_NODE) into.append(child.textContent);
        if(['P','B','STRONG','BDI','BR','KBD','A'].includes(child.nodeName)){
          const part = element(child.localName);
          if(child.nodeName === 'A'){
            const path = child.getAttribute('href');
            if(!/^https:\/\/github\.com\/ohmydevops\/choghok(?:\/|$)/.test(path)) continue;
            part.href = path;
          }
          copy(child,part);
          into.append(part);
        }
      }
    }
    copy(source.querySelector('.answer'),answer);
    row.append(label,answer);
    $('.questions').append(row);
  }

  async function load(){
    const response = await fetch('./content/' + file + '?v=147');
    if(!response.ok) throw Error('Preview unavailable');
    const template = element('template');
    template.innerHTML = await response.text();
    const preview = template.content.querySelector('#preview');
    const title = preview.querySelector('h2').textContent;
    $('#title').textContent = title;
    $('.platforms').setAttribute('aria-label',title);
    for(const button of document.querySelectorAll('.platforms button')){
      const target = button.getAttribute('aria-controls');
      const panel = document.getElementById(target);
      const group = preview.querySelector('#'+target);
      const label = group.getAttribute('aria-label');
      button.querySelector('span').textContent = label;
      panel.setAttribute('aria-label',label);
      gallery(panel,[...group.querySelectorAll('a')].map(screenshot));
      button.onclick = () => showPlatform(button);
    }
    showPlatform($('.platforms button[aria-controls="' + (matchMedia('(max-width:760px)').matches ? 'android' : 'windows') + '-shots"]'));
    $('#guideTitle').textContent = preview.querySelector('.help h3').textContent;
    preview.querySelectorAll('.help details').forEach(guide);
    $('#status').hidden = true;
    $('#preview').hidden = $('#guides').hidden = false;
    if(location.hash === '#android-guide') $('#android-guide').open = true;
    if(['#guides','#android-guide'].includes(location.hash)) $(location.hash).scrollIntoView();
  }
  load().catch(error=>{
    console.error(error);
    const button = element('button','get',retry);
    button.onclick = () => location.reload();
    $('#status').replaceChildren(button);
  });
})();
