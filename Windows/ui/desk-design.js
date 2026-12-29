const symbols={
 copy:'M9 9h11v12H9z M15 6V3H4v12h2',
 share:'M8 12l9-6M8 12l9 6 M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 saveWord:'M5 2h9l5 5v15H5zM14 2v6h5M8 11l2 7 2-5 2 5 2-7',
 savePdf:'M5 2h9l5 5v15H5zM14 2v6h5M8 18c4-4 6-10 4-8s2 7 5 6c1-2-11-1-9 2z',
 learn:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.83q-1 .5-1 2M12 17v.1',
 page:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 upload:'M12 16V3M7 8l5-5 5 5M4 14v6h16v-6'
};
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="'+symbols[name]+'"/></svg>';
}
function designLabels(){
 for(const id of ['copy','share','learn']){
   const el=$(id);el.title=el.textContent;el.ariaLabel=el.title;
   el.innerHTML=icon(id)+(id==='learn'?'':'<span>'+el.textContent+'</span>');
 }
 for(const [id,label] of [['saveWord','Word'],['savePdf','PDF']]){
   const el=$(id);
   el.title=el.ariaLabel=t('ذخیره به صورت ','Save as ')+label;
   el.innerHTML=icon(id)+'<span>'+label+'</span>';
 }
 $('settings').title=$('pt').textContent;
 $('langLabel').textContent=t('زبان گفتار','Speech language');
 $('drop').innerHTML=icon('upload')+t('یک یا چند فایل را اینجا رها کن','Drop one or more files here');
 $('floatHeading').textContent=t('نوار شناور','Floating toolbar');
 $('deviceLabel').textContent=t('زیرنویس زنده','Live captions');
 $('deviceHint').textContent=t('صدای سیستم','System audio');
 $('micLabel').textContent=t('تایپ صوتی','Voice typing');
 $('micHint').textContent=t('میکروفون','Microphone');
 $('floatStart').title=t('شروع','Start');
 $('emptyTitle').textContent=t('متن اینجا ظاهر می‌شه','Your transcript will appear here');
 $('emptyHint').textContent=t('ضبط رو شروع کن یا یک فایل صوتی یا ویدیویی باز کن.','Start recording or open an audio or video file.');
 $('smaller').title=t('کوچک کردن متن','Smaller text');
 $('bigger').title=t('بزرگ کردن متن','Larger text');
 $('out').ariaLabel=$('typing').ariaLabel=$('transcriptTitle').textContent;
 $('shortcut').replaceChildren();
 const privacy=document.createElement('span');
 privacy.innerHTML=icon('lock')+t('پردازش روی دستگاه','On-device processing');
 $('shortcut').append(privacy);
 for(const [ok,name,key] of [[desktop.hot,t('ضبط شناور','Floating mic'),'Space'],[desktop.paste,t('درج متن','Insert text'),'V']]){
   const el=document.createElement('span');
   el.innerHTML=name+(ok?'<bdi dir="ltr"><kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>'+key+'</kbd></bdi>':t(' (میانبر اشغال است)',' (shortcut unavailable)'));
   $('shortcut').append(el);
 }
 zoomText(0);
}
function zoomText(step){
 const size=Math.max(14,Math.min(30,(Number(App.setting('fontPx'))||18)+step));
 if(step)save('fontPx',size);
 document.body.style.setProperty('--reading',size+'px');
 $('smaller').disabled=size===14;$('bigger').disabled=size===30;
 $('smaller').ariaLabel=$('smaller').title;$('bigger').ariaLabel=$('bigger').title;
}
function updatePaper(){
 const empty=!out.value.trim()&&!busy;
 $('empty').hidden=!empty;
 out.hidden=empty||busy&&wasLive;
 $('typing').hidden=!(busy&&wasLive);
 document.body.classList.toggle('processing',busy);
 $('filesIn').hidden=busy;
 $('cancel').hidden=!busy;
 $('state').hidden=!$('state').textContent;
}
function number(n,digits=0){return n.toLocaleString(t('fa-IR','en-US'),{minimumFractionDigits:digits,maximumFractionDigits:digits})}
function clockText(seconds){
 const parts=[Math.floor(seconds/60),Math.floor(seconds%60)];
 return parts.map(n=>n.toLocaleString(t('fa-IR','en-US'),{minimumIntegerDigits:2,useGrouping:false})).join(':');
}
