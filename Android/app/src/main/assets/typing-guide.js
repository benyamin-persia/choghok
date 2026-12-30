// The menu language follows Android. Explanations follow Choghok's UI language.
function typingGuidePages(state,english){
 const t=(fa,en)=>english?en:fa;
 const rtl=state.locale==='fa',menu=(fa,en)=>rtl?fa:en;
 const make=state.maker+' '+state.brand;
 const mi=/xiaomi|redmi|poco/i.test(make),galaxy=/samsung/i.test(make);
 const brand=mi?t('شیائومی، ردمی و پوکو','Xiaomi, Redmi & POCO'):galaxy?t('سامسونگ','Samsung'):t('اندروید','Android');
 const service=menu('تایپ صوتی چغک','Choghok voice typing');
 const apps=mi?menu('برنامه‌های دانلودشده','Downloaded apps'):menu('برنامه‌های نصب‌شده','Installed apps');
 const allow=menu('مجاز کردن تنظیمات محدودشده','Allow restricted settings');
 const info=menu('اطلاعات برنامه','App info');
 const access=menu(galaxy?'قابلیت دسترسی':'دسترس‌پذیری','Accessibility');

 // Draw only the relevant part of each screen. All labels below are local
 // constants, never strings supplied by another app or a remote document.
 const ink='#19263d',blue='#164db4',dim='#566681',paper='#fff';
 const rect=(x,y,w,h,r,c,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const text=(x,y,s,size=16,weight=500,color=ink,dir=rtl?'rtl':'ltr',anchor='middle')=>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" direction="${dir}" font-size="${size}" font-weight="${weight}" fill="${color}">${s}</text>`;
 const path=(d,c,w=2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
 const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const bird=(x,y,size)=>`<image href="bird.svg" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
 const focus=(x,y,w,h,r=12)=>rect(x,y,w,h,r,'#e1f9f4','#007e75',2);
 const mark=(x,y,left=false)=>`<g transform="translate(${x} ${y})">
  <circle r="13" fill="#fffae7" fill-opacity=".72" stroke="#dc6516" stroke-width="2"/>
  <circle r="6" fill="#f87921"/>
  <g transform="scale(${left?-1:1} 1) rotate(-25)">
   <path d="M-4 26V6a4 4 0 0 1 8 0v11q5-4 8 1q5-3 8 2q6-2 7 5v8q0 6-5 12H2L-12 30q-4-7 3-7Z" fill="#fff" stroke="#192e56" stroke-width="2.1"/>
   <path d="M4 17v6m8-5v6m8-4v6" stroke="#192e56" stroke-width="1.7" fill="none"/>
   <rect x="1" y="44" width="23" height="8" rx="3" fill="#275abc"/>
  </g></g>`;
 const frame=body=>`<svg class="tgArt" viewBox="0 0 360 156" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  ${rect(0,0,360,156,18,'#e8effb')}${body}</svg>`;
 const shell=rect(16,12,328,132,18,'#c7d6ef')+rect(16,9,328,132,18,mi?paper:'#f7f8fb');
 const bar=(label,dots=false)=>path(rtl?'M315 28l7 7-7 7':'M45 28l-7 7 7 7',ink,2.4)+
  text(rtl?302:58,41,label,17,700,ink,rtl?'rtl':'ltr','start')+
  (dots?[28,35,42].map(y=>circle(rtl?45:315,y,1.9,ink)).join(''):'');
 const row=(s,y=62)=>focus(29,y,302,50)+text(rtl?201:159,y+31,s,16,650)+
  path(rtl?`M53 ${y+20}l-5 5 5 5`:`M307 ${y+20}l5 5-5 5`,dim)+mark(rtl?68:292,y+25,!rtl);
 const toggle=y=>rect(rtl?43:267,y,49,28,14,'#b3bed1')+circle(rtl?78:281,y+14,11,paper)+mark(rtl?64:295,y+18,!rtl);
 const lines=(x,y)=>rect(x,y,92,7,3.5,'#cfd7e7')+rect(x,y+15,54,6,3,'#dfe5ef');
 const wave=(x,y,c)=>[7,17,26,13,6].map((h,i)=>path(`M${x+i*6} ${y-h/2}v${h}`,c,3.2)).join('');
 const step=(title,body,scene)=>({title,body,art:frame(scene)});
 const app=t('تایپ شناور','Voice typing'),appDir=english?'ltr':'rtl';
 const setup=[
  step(t('در چغک «تایپ شناور» را بزن','Tap Voice typing in Choghok'),
   t('توضیح دسترسی را بخوان و برای باز کردن تنظیمات، «موافقم، ادامه» را بزن.','Read the explanation and tap Agree and continue to open Settings.'),
   rect(18,16,324,33,12,'#275dc1')+wave(168,33,'#89f5dc')+
   rect(english?20:186,61,154,68,12,'#f8faff')+text(english?97:263,100,t('صدای گوشی','Device audio'),15,600,dim,appDir)+
   focus(english?186:20,61,154,68)+text(english?263:97,91,app,17,700,blue,appDir)+wave(english?251:85,112,blue)+mark(english?311:146,100,true)),
  step(mi?t('فهرست برنامه‌های دانلودشده را باز کن','Open Downloaded apps'):
   galaxy?t('فهرست برنامه‌های نصب‌شده را باز کن','Open Installed apps'):t('فهرست برنامه‌ها را باز کن','Open the list of apps'),
   mi?t('در صفحهٔ دسترس‌پذیری، این گزینه در بخش «عمومی» است.','Look under General in Accessibility.'):
   galaxy?t('در صفحهٔ قابلیت دسترسی، گزینهٔ مشخص‌شده را بزن.','In Accessibility, tap the highlighted row.'):
   t('در دسترس‌پذیری به دنبال برنامه‌های نصب‌شده یا دانلودشده بگرد.','Look for installed or downloaded apps under Accessibility.'),
   shell+bar(access)+(mi?text(rtl?293:70,65,menu('عمومی','General'),14,700,blue)+
    text(180,65,menu('بینایی','Vision'),14,500,dim)+text(rtl?70:293,65,menu('شنوایی','Hearing'),14,500,dim)+
    rect(rtl?267:44,69,52,3,1.5,blue):'')+row(apps,mi?80:60)),
  step(t('تایپ صوتی چغک را انتخاب کن','Select Choghok voice typing'),
   t('اگر نام چغک کم‌رنگ است و پیام محدودیت می‌بینی، راهنمای رفع محدودیت را باز کن.','If the entry is greyed out and Android shows a restriction, open the restricted settings guide.'),
   shell+bar(apps)+row(service,54)+rect(rtl?190:46,119,124,7,3,'#dce4ef')),
  step(t('کلید اصلی را روشن کن','Turn on the main switch'),
   mi?t('کلید بالای صفحه را بزن. نیازی به روشن کردن میان‌بر نیست.','Use the top switch. You can leave the shortcut off.'):
    t('هشدار را بخوان و فقط اگر به چغک اعتماد داری، تأیید کن. میان‌بر لازم نیست.','Read the warning. Confirm only if you trust Choghok. You can leave the shortcut off.'),
   shell+bar(service)+focus(29,55,302,52)+
   text(rtl?213:140,87,mi?menu('استفاده از تایپ صوتی چغک','Use Choghok voice typing'):menu('خاموش','Off'),mi?14:16,600)+toggle(67)+
   text(rtl?223:137,131,menu('میان‌بر','Shortcut'),13,500,dim))
 ];
 if(mi)setup.push(step(t('اگر هشدار دیدی، آن را بخوان','If a warning appears, read it'),
  t('فقط اگر به چغک اعتماد داری، کادر تأیید را علامت بزن. اگر شمارش معکوس دیدی، صبر کن تا تمام شود و بعد تأیید کن.','Only if you trust Choghok, tick the box. Wait for any countdown to finish before tapping OK.'),
  shell+path('M180 20l-14 25h28Z','#c84a33',2.4)+path('M180 29v7m0 4v.5','#c84a33',2.5)+
  rect(rtl?280:60,58,18,18,5,blue)+path(rtl?'M284 67l4 4 6-8':'M64 67l4 4 6-8',paper,2.4)+
  rect(rtl?62:90,60,205,5,2,'#bac8dd')+rect(rtl?112:90,70,155,5,2,'#d3dced')+
  rect(rtl?188:54,91,117,36,18,'#e9edf4')+text(rtl?246:112,114,menu('لغو','Cancel'),14,600,dim)+
  focus(rtl?54:188,91,117,36,18)+text(rtl?112:246,114,menu('تأیید','OK'),15,700,blue)+mark(rtl?83:276,107,!rtl)));
 const restricted=[
  step(t('پیام محدودیت را ببند','Close the restriction message'),
   t('این مراحل فقط برای وقتی است که اندروید دسترسی چغک را مسدود کرده باشد.','Use these steps only if Android has blocked access for Choghok.'),
   rect(14,9,332,135,18,'#b9c3d3')+text(180,31,service,14,500,'#535f72')+rect(21,42,318,101,17,paper)+
   text(180,72,menu('محدودیت دسترسی','App was denied access'),17,700)+focus(46,88,268,38,19)+
   text(180,113,menu('بستن','Close'),16,700,blue)+mark(266,108,true)),
  step(t('اطلاعات برنامه را باز کن','Open App info'),
   t('انگشتت را روی نماد چغک نگه دار و گزینهٔ مشخص‌شده را بزن.','Touch and hold the Choghok icon, then tap the highlighted item.'),
   rect(50,14,260,72,17,paper)+bird(158,98,44)+
   (mi?focus(72,28,216,44)+text(180,57,info,17,650)+mark(257,56,true):
    bird(rtl?247:72,32,36)+text(178,58,'چغک',20,700,ink,'rtl')+
    focus(rtl?70:246,29,42,42,21)+circle(rtl?91:267,50,13,blue)+text(rtl?91:267,56,'i',18,700,paper,'ltr')+mark(rtl?77:281,64,!rtl))),
  mi?step(t('تا پایین صفحه برو','Scroll to the bottom'),
   t('در پایین صفحهٔ اطلاعات برنامه، بخش تنظیمات پیشرفته را پیدا کن.','Look for Advanced settings at the bottom of App info.'),
   shell+bar(info)+lines(rtl?212:44,60)+focus(30,99,300,32,8)+text(180,121,menu('تنظیمات پیشرفته','Advanced settings'),15,650)+
   path(rtl?'M62 50v34m-7-7 7 7 7-7':'M295 50v34m-7-7 7 7 7-7',blue,3)):
   step(t('منوی سه‌نقطه را باز کن','Open the three-dot menu'),
   t('در بالای صفحهٔ اطلاعات برنامه، روی سه‌نقطه بزن.','Tap the three dots at the top of App info.'),
   shell+focus(rtl?27:297,17,36,36,18)+bar(info,true)+bird(159,60,42)+text(180,125,'چغک',17,700,ink,'rtl')+mark(rtl?33:327,48,!rtl)),
  step(t('تنظیمات محدودشده را مجاز کن','Allow restricted settings'),
   mi?t('فقط اگر به منبع نصب اعتماد داری، این گزینه را روشن کن. در بعضی نسخه‌ها این گزینه در منوی سه‌نقطه است.','Only if you trust the source, turn this on. Some versions put it in the three-dot menu.'):
   t('فقط اگر به منبع نصب اعتماد داری این گزینه را بزن. اگر گوشی خواست، هویتت را تأیید کن.','Choose this only if you trust the source. Verify your identity if prompted.'),
   mi?shell+text(180,43,menu('تنظیمات پیشرفته','Advanced settings'),15,650,dim)+focus(29,61,302,53)+text(rtl?212:145,92,allow,15,600)+toggle(73):
   shell+bar(info,true)+rect(rtl?28:58,51,275,78,14,'#c3d0e2')+rect(rtl?28:58,46,275,79,14,paper)+
   focus(rtl?35:65,55,261,53,10)+text(rtl?167:195,84,allow,16,650)+mark(rtl?70:289,101,!rtl))
 ];
 const start=[
  step(t('به چغک برگرد','Return to Choghok'),
   t('اگر پیام دسترسی به میکروفون را دیدی، «هنگام استفاده از برنامه» را بزن.','If asked for microphone access, choose While using the app.'),
   shell+text(180,45,menu('دسترسی به میکروفون','Microphone access'),16,700)+focus(42,59,276,42,21)+
   text(180,86,menu('هنگام استفاده از برنامه','While using the app'),15,650,blue)+mark(288,89,true)+text(180,123,menu('فقط این بار','Only this time'),13,500,dim)),
  step(t('روی کادر پیام بزن','Tap a message field'),
   t('یک پیام‌رسان باز کن و روی جای نوشتن پیام بزن. دکمهٔ چغک در کادر رمز عبور ظاهر نمی‌شود.','Open a messaging app and tap the text field. The button stays hidden in password fields.'),
   rect(26,16,155,33,15,paper)+lines(44,23)+focus(20,66,320,64,28)+text(180,105,t('پیام','Message'),17,500,dim,appDir)+
   path(english?'M44 85v25':'M313 85v25',blue,2)+mark(252,96,true)),
  step(t('روی دکمهٔ چغک بزن و حرف بزن','Tap the bird and speak'),
   t('وقتی دکمه قرمز شد، ضبط شروع شده است. حروف روی دکمه زبان گفتار را نشان می‌دهند.','Red means recording has started. The letters show the speech language.'),
   rect(23,66,243,57,24,paper)+text(146,101,t('پیام','Message'),16,500,dim,appDir)+
   circle(288,62,38,'#1550bd')+bird(265,34,46)+text(288,90,'FA',12,700,paper,'ltr')+mark(316,83,true)),
  step(t('برای پایان، دکمهٔ قرمز را بزن','Tap the red button to finish'),
   t('کمی صبر کن تا متن کامل شود. بعضی برنامه‌ها متن را فقط در پایان نشان می‌دهند.','Wait for the text to finish. Some fields show it only at the end.'),
   rect(18,64,245,62,24,paper)+text(133,102,t('سلام، کی می‌رسی؟','Hi, when will you arrive?'),16,600,ink,appDir)+
   circle(288,62,38,'#d8344b')+wave(276,58,paper)+text(288,89,'FA',12,700,paper,'ltr')+mark(315,83,true))
 ];
 return {brand,setup,restricted,start};
}

function showTypingGuide(state,section,english){
 const dialog=document.getElementById('typingGuide');
 const pages=typingGuidePages(state,english);
 const t=(fa,en)=>english?en:fa;
 const titles={setup:t('فعال‌سازی تایپ شناور','Set up voice typing'),restricted:t('رفع محدودیت دسترسی','Restricted settings'),start:t('روش تایپ صوتی','Dictate a message')};
 const number=n=>n.toLocaleString(english?'en':'fa');
 let index=0,previous=null;
 dialog.innerHTML='<div class="tgTop"><strong id="tgTitle"></strong><button class="tgClose" type="button" autofocus>×</button></div>'+
  '<div class="tgBody" aria-live="polite" aria-atomic="true"><div class="tgCount"></div><div class="tgMeter"></div><div class="tgScene"></div><h3></h3><p></p><button class="tgBranch" type="button"></button></div>'+
  '<div class="tgNav"><button class="tgPrev" type="button"></button><button class="tgNext" type="button"></button></div>';
 const find=key=>dialog.querySelector(key);
 const close=find('.tgClose'),next=find('.tgNext'),back=find('.tgPrev'),branch=find('.tgBranch');
 close.setAttribute('aria-label',t('بستن راهنما','Close guide'));
 close.onclick=()=>dialog.close();
 function draw(){
  const list=pages[section],page=list[index],last=index===list.length-1;
  find('#tgTitle').textContent=titles[section];
  find('.tgCount').textContent=pages.brand+'  ·  '+t('مرحلهٔ '+number(index+1)+' از '+number(list.length),'Step '+number(index+1)+' of '+number(list.length));
  find('.tgMeter').innerHTML=list.map((_,i)=>i<=index?'<i class="tgDone"></i>':'<i></i>').join('');
  find('.tgScene').innerHTML=page.art;
  const scene=find('.tgScene');
  scene.setAttribute('role','img');
  scene.setAttribute('aria-label',Array.from(scene.querySelectorAll('text'),node=>node.textContent).join(' · '));
  find('h3').textContent=page.title;
  find('p').textContent=page.body;
  branch.hidden=section!=='setup'||index!==2;
  branch.textContent=t('راهنمای رفع محدودیت','Restricted settings guide');
  back.textContent=t('قبلی','Previous');
  back.hidden=!index&&!previous;
  next.textContent=!last?t('بعدی','Next'):section==='restricted'?t('بازگشت به فعال‌سازی','Back to setup'):
   section==='setup'?t('روش تایپ صوتی','How to dictate'):t('بستن راهنما','Close guide');
  find('.tgBody').scrollTop=0;
 }
 branch.onclick=()=>{previous={section,index};section='restricted';index=0;draw();next.focus()};
 back.onclick=()=>{
  if(index)index--;
  else if(previous){({section,index}=previous);previous=null}
  draw();
 };
 next.onclick=()=>{
  if(index<pages[section].length-1)index++;
  else if(section==='restricted'){section='setup';index=0;previous=null}
  else if(section==='setup'){previous={section,index};section='start';index=0}
  else return dialog.close();
  draw();
 };
 draw();
 dialog.showModal();
}
