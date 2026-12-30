function openGuide(){
 $('guideTitle').textContent=t('آموزش چغک','Using Choghok');
 $('guideClose').ariaLabel=t('بستن','Close');
 const state=accessState(),phone=phoneGuide(state);
 const audio=state.mic?'':state.settings?phone.appMic:phone.allow;
 const captions=[t('«صدای گوشی» و سپس «ادامه» رو بزن.','Tap Device audio and Continue.'),!state.overlay&&phone.overlay].filter(Boolean).join(' ');
 const sharing=[audio,phone.projection].filter(Boolean).join(' ');
 const typing=[t('«تایپ شناور» رو بزن.','Tap Voice typing.'),!state.connected&&phone.accessibility,!state.connected&&phone.enable,audio].filter(Boolean).join(' ');
 const topics=t([
  ['چطور شروع کنم؟','بالای صفحه، زبان گوینده را انتخاب کن. برای ویدیوی انگلیسی، انگلیسی را بزن. چغک گفتار را به همان زبان می‌نویسد.','برای ضبط در خود چغک، «شروع ضبط» را بزن، حرف بزن و بعد «توقف ضبط» را بزن.','برای تغییر زبان منو، تنظیمات را باز کن و «زبان برنامه» را تغییر بده.'],
  ['زیرنویس ویدیو در اندروید ۱۰ به بالا',captions,sharing,'ویدیو را پخش کن. اگر متنی ندیدی، زبان گفتار را بررسی کن. بعضی برنامه‌ها اجازه دریافت صدا نمی‌دهند.'],
  ['تایپ شناور در اندروید ۱۳ به بالا',typing,'روی کادر پیام بزن. FA یعنی فارسی و EN یعنی انگلیسی. لوگوی چغک را لمس کن و حرف بزن. خط‌های سفید با صدایت حرکت می‌کنند.','دکمه قرمز را بزن تا ضبط تمام شود. بعضی کادرها متن را فقط در پایان نشان می‌دهند. برای خاموش کردن، دوباره «تایپ شناور» را بزن.'],
  ['کپی متن زیرنویس','وسط نوار را بکش تا جابه‌جا شود. برای مرور همه متن روی آن بزن. «آخرین خط» تو را به انتهای متن می‌برد.','«کپی کل متن» همه کلمات از شروع تا همین لحظه را کپی می‌کند، حتی اگر فقط دو خط ببینی.','مربع قرمز ضبط را متوقف می‌کند و متن را نگه می‌دارد. × پنجره و متن را می‌بندد. قبلش متن را کپی کن.'],
  ['تبدیل فایل و ذخیره متن','برای جلسه یا مصاحبه مهم، فایل صوتی یا ویدیویی اصلی را انتخاب کن. چغک هر بخش از گفتار را کامل بررسی می‌کند و نتیجه ممکن است از زیرنویس زنده دقیق‌تر باشد.','«فایل صوتی» یا «ویدیو» را بزن و فایل را انتخاب کن. تا پایان تبدیل در چغک بمان.','زیر متن «ذخیره» را بزن، PDF یا Word را انتخاب کن و محل ذخیره را انتخاب کن. برای فرستادن متن به برنامه‌های دیگر از «ارسال» استفاده کن.']
 ],[
  ['Getting started','Select the spoken language at the top. Choghok transcribes in that language.','Choose “Tap to record”, speak, then tap Stop recording.','Use Settings → App language to change the interface.'],
  ['Video captions on Android 10+',captions,sharing,'Play your video. If no text appears, check the selected language. Some apps block audio capture.'],
  ['Voice typing on Android 13+',typing,'Tap a message field. FA means Persian and EN means English. Tap the Choghok logo and speak. The white bars respond to your voice.','Tap the red button to finish. Some fields insert text only at the end. Tap Voice typing again in Choghok to turn it off.'],
  ['Copy live captions','Drag the middle of the bar to move it. Tap to review the transcript. Latest jumps to the end.','Copy all copies the entire session so far, even if only two lines are visible.','The red square stops capture and keeps the text visible. Copy before tapping × to discard the transcript.'],
  ['Transcribe and save a file','For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.','Choose Audio file or Video. Stay in Choghok while the file is processed.','Tap Save, choose PDF or Word and choose where to save. Share sends the text to another app.']
 ]);
 if(state.deviceBlock){
  topics[1]=[topics[1][0],reasonFor(state.deviceBlock)];
  topics.splice(3,1);
 }
 if(state.typingBlock)topics[2]=[topics[2][0],reasonFor(state.typingBlock)];
 $('topics').replaceChildren(...topics.map(([heading,...items],index)=>{
  const box=document.createElement('details'),label=document.createElement('summary'),steps=document.createElement('ol');
  label.textContent=heading;
  box.open=index===0;
  for(const item of items){
   const li=document.createElement('li');
   li.textContent=item;steps.append(li);
  }
  box.append(label,steps);
  if(index===2&&!state.typingBlock){
   const button=document.createElement('button');
   configureTypingGuideLink(button);
   box.append(button);
  }
  return box;
 }));
 $('guide').showModal();$('guide').scrollTop=0;
}
