function showExample(device){
 $('scene').className=device?'video':'chat';
 $('floatTitle').textContent=device?t('زیرنویس زنده ویدیو','Live video captions'):t('نوشتن پیام با صدا','Dictate a message');
 $('episode').textContent=t('پادکست سفر • قسمت پنجم','Travel podcast • Episode 5');
 $('contact').textContent=t('سارا','Sara');
 $('question').textContent=t('امروز وقت داری؟','Are you free today?');
 $('reply').textContent=t('آره، بعد از کار','Yes, after work');
 $('sampleText').textContent=device?t('اولین سفرم به شمال بود…','My first trip was…'):t('ساعت شش می‌بینمت','See you at six');
 $('draft').textContent=$('sampleText').textContent;
 $('exampleCopy').textContent=t('کپی کل متن','Copy all');
 $('floatInfo').textContent=device?t(
 'بعد از تأیید مجوزها، ویدیو را در یوتیوب پخش کن. گفتار ویدیو روی نوار پایین صفحه نوشته می‌شود.',
 'After granting access, play a video on YouTube. The bar shows the words as they are spoken.'):
 t('بعد از تأیید مجوزها، وارد واتس‌اپ شو و حرف بزن. «کپی کل متن» را بزن و در کادر پیام نگه دار تا گزینه «جای‌گذاری» بیاید.',
 'After granting access, open WhatsApp and speak. Tap Copy all, then hold the message field and choose Paste.');
 $('floatGuide').textContent=device?t(
 'اندروید اجازه اشتراک صفحه می‌خواهد. فقط صدای پخش‌شده دریافت می‌شود. بعضی برنامه‌ها دسترسی به صدا را می‌بندند.',
 'Android asks for screen sharing. Choghok captures only playback audio. Some apps block capture.'):
 t('میکروفون تا توقف روشن می‌ماند. قبل از بستن نوار، متن را کپی کن.',
 'The microphone stays on until stopped. Copy your text before closing the bar.');
}
function openGuide(){
 $('guideTitle').textContent=t('آموزش چغک','Using Choghok');
 $('guideClose').ariaLabel=t('بستن','Close');
 const topics=t([
  ['چطور شروع کنم؟','بالای صفحه، زبان گوینده را انتخاب کن. برای ویدیوی انگلیسی، انگلیسی را بزن. چغک گفتار را به همان زبان می‌نویسد.','برای ضبط در خود چغک، «شروع ضبط» را بزن، حرف بزن و بعد «توقف ضبط» را بزن.','برای تغییر زبان منو، تنظیمات را باز کن و «زبان برنامه» را تغییر بده.'],
  ['زیرنویس ویدیو در یوتیوب','«صدای گوشی» و سپس «ادامه» را بزن. اگر تنظیمات اندروید باز شد، نمایش روی برنامه‌ها را برای چغک فعال کن و برگرد.','مجوز صدا و اشتراک صفحه را تأیید کن. اگر اندروید از تو برنامه می‌خواهد، پخش‌کننده را انتخاب کن.','ویدیو را پخش کن. اگر متنی ندیدی، زبان گفتار را بررسی کن. بعضی برنامه‌ها اجازه دریافت صدا نمی‌دهند.'],
  ['نوشتن پیام در واتس‌اپ','زیر «متن زنده روی برنامه‌های دیگر»، «میکروفون» را بزن و مجوزها را بده.','گفت‌وگو را باز کن و حرف بزن. برای پایان ضبط روی مربع قرمز بزن.','«کپی کل متن» را بزن. انگشتت را روی کادر پیام نگه دار و «جای‌گذاری» را انتخاب کن. پیام را خودت ارسال می‌کنی.'],
  ['دیدن و کپی متن طولانی','وسط نوار را بکش تا جابه‌جا شود. برای مرور همه متن روی آن بزن. «آخرین خط» تو را به انتهای متن می‌برد.','«کپی کل متن» همه کلمات از شروع تا همین لحظه را کپی می‌کند، حتی اگر فقط دو خط ببینی.','مربع قرمز ضبط را متوقف می‌کند و متن را نگه می‌دارد. × پنجره و متن را می‌بندد. قبلش متن را کپی کن.'],
  ['تبدیل فایل و ذخیره متن','«فایل صوتی» یا «ویدیو» را بزن و فایل را انتخاب کن. تا پایان تبدیل در چغک بمان.','زیر متن «ذخیره» را بزن، PDF یا Word را انتخاب کن و محل ذخیره را انتخاب کن. برای فرستادن متن به برنامه‌های دیگر از «ارسال» استفاده کن.']
 ],[
  ['Getting started','Select the spoken language at the top. Choghok transcribes in that language.','Choose “Tap to record”, speak, then tap Stop recording.','Use Settings → App language to change the interface.'],
  ['Caption a YouTube video','Tap Device audio and Continue. Allow Choghok to display over apps and return.','Grant audio and screen sharing access. Select your player if prompted.','Play your video. If no text appears, check the selected language. Some apps block audio capture.'],
  ['Dictate a WhatsApp message','Under Live text over other apps, tap Microphone and allow access.','Open a chat and speak. Tap the red square to stop.','Tap Copy all. Hold the message field and choose Paste. Review and send it yourself.'],
  ['Read and copy long transcripts','Drag the middle of the bar to move it. Tap to review the transcript. Latest jumps to the end.','Copy all copies the entire session so far, even if only two lines are visible.','The red square stops capture and keeps the text visible. Copy before tapping × to discard the transcript.'],
  ['Transcribe and save a file','Choose Audio file or Video. Stay in Choghok while the file is processed.','Tap Save, choose PDF or Word and choose where to save. Share sends the text to another app.']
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
