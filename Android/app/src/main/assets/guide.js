function showExample(){
 $('floatTitle').textContent=t('زیرنویس زنده ویدیو','Live video captions');
 $('episode').textContent=t('پادکست سفر • قسمت پنجم','Travel podcast • Episode 5');
 $('sampleText').textContent=t('اولین سفرم به شمال بود…','My first trip was…');
 $('exampleCopy').textContent=t('کپی کل متن','Copy all');
 $('floatInfo').textContent=t('بعد از تأیید مجوزها، ویدیو را در یوتیوب پخش کن. گفتار ویدیو روی نوار پایین صفحه نوشته می‌شود.','After granting access, play a video on YouTube. The bar shows the words as they are spoken.');
 $('floatGuide').textContent=t('اندروید اجازه اشتراک صفحه می‌خواهد. فقط صدای پخش‌شده دریافت می‌شود. بعضی برنامه‌ها دسترسی به صدا را می‌بندند.','Android asks for screen sharing. Choghok captures only playback audio. Some apps block capture.');
}
function openGuide(){
 $('guideTitle').textContent=t('آموزش چغک','Using Choghok');
 $('guideClose').ariaLabel=t('بستن','Close');
 const topics=t([
  ['چطور شروع کنم؟','بالای صفحه، زبان گوینده را انتخاب کن. برای ویدیوی انگلیسی، انگلیسی را بزن. چغک گفتار را به همان زبان می‌نویسد.','برای ضبط در خود چغک، «شروع ضبط» را بزن، حرف بزن و بعد «توقف ضبط» را بزن.','برای تغییر زبان منو، تنظیمات را باز کن و «زبان برنامه» را تغییر بده.'],
  ['زیرنویس ویدیو در اندروید ۱۰ به بالا','«صدای گوشی» و سپس «ادامه» را بزن. اگر تنظیمات اندروید باز شد، نمایش روی برنامه‌ها را برای چغک فعال کن و برگرد.','مجوز صدا و اشتراک صفحه را تأیید کن. اگر اندروید از تو برنامه می‌خواهد، پخش‌کننده را انتخاب کن.','ویدیو را پخش کن. اگر متنی ندیدی، زبان گفتار را بررسی کن. بعضی برنامه‌ها اجازه دریافت صدا نمی‌دهند.'],
  ['تایپ شناور در اندروید ۱۳ به بالا','زبان گفتار را انتخاب کن و «تایپ شناور» را بزن. بار اول «تایپ صوتی چغک» را در دسترس‌پذیری روشن کن، برگرد و اجازهٔ میکروفون بده.','روی کادر پیام بزن. FA یعنی فارسی و EN یعنی انگلیسی. لوگوی چغک را لمس کن و حرف بزن. خط‌های سفید با صدایت حرکت می‌کنند.','دکمهٔ قرمز را بزن تا ضبط تمام شود. بعضی کادرها متن را فقط در پایان نشان می‌دهند. برای خاموش کردن، دوباره «تایپ شناور» را بزن.'],
  ['کپی متن زیرنویس','وسط نوار را بکش تا جابه‌جا شود. برای مرور همه متن روی آن بزن. «آخرین خط» تو را به انتهای متن می‌برد.','«کپی کل متن» همه کلمات از شروع تا همین لحظه را کپی می‌کند، حتی اگر فقط دو خط ببینی.','مربع قرمز ضبط را متوقف می‌کند و متن را نگه می‌دارد. × پنجره و متن را می‌بندد. قبلش متن را کپی کن.'],
  ['تبدیل فایل و ذخیره متن','برای جلسه یا مصاحبهٔ مهم، فایل صوتی یا ویدیویی اصلی را انتخاب کن. چغک هر بخش از گفتار را کامل بررسی می‌کند و نتیجه ممکن است از زیرنویس زنده دقیق‌تر باشد.','«فایل صوتی» یا «ویدیو» را بزن و فایل را انتخاب کن. تا پایان تبدیل در چغک بمان.','زیر متن «ذخیره» را بزن، PDF یا Word را انتخاب کن و محل ذخیره را انتخاب کن. برای فرستادن متن به برنامه‌های دیگر از «ارسال» استفاده کن.']
 ],[
  ['Getting started','Select the spoken language at the top. Choghok transcribes in that language.','Choose “Tap to record”, speak, then tap Stop recording.','Use Settings → App language to change the interface.'],
  ['Video captions on Android 10+','Tap Device audio and Continue. Allow Choghok to display over apps and return.','Grant audio and screen sharing access. Select your player if prompted.','Play your video. If no text appears, check the selected language. Some apps block audio capture.'],
  ['Voice typing on Android 13+','Choose the spoken language and tap Voice typing. Enable Choghok voice typing in Accessibility, return and allow microphone access.','Tap a message field. FA means Persian and EN means English. Tap the Choghok logo and speak. The white bars respond to your voice.','Tap the red button to finish. Some fields insert text only at the end. Tap Voice typing again in Choghok to turn it off.'],
  ['Copy live captions','Drag the middle of the bar to move it. Tap to review the transcript. Latest jumps to the end.','Copy all copies the entire session so far, even if only two lines are visible.','The red square stops capture and keeps the text visible. Copy before tapping × to discard the transcript.'],
  ['Transcribe and save a file','For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.','Choose Audio file or Video. Stay in Choghok while the file is processed.','Tap Save, choose PDF or Word and choose where to save. Share sends the text to another app.']
 ]);
 $('topics').replaceChildren(...topics.map(([heading,...items],index)=>{
  const box=document.createElement('details'),label=document.createElement('summary'),steps=document.createElement('ol');
  label.textContent=heading;
  box.open=index===0;
  for(const item of items){
   const li=document.createElement('li');
   li.textContent=item;steps.append(li);
  }
  box.append(label,steps);return box;
 }));
 $('guide').showModal();$('guide').scrollTop=0;
}
