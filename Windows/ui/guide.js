function showExample(device){
 $('scene').className=device?'video':'chat';
 $('floatTitle').textContent=device?t('زیرنویس زنده از صدای سیستم','Live captions from system audio'):t('نوشتن پیام با صدا','Dictate a message');
 $('episode').textContent=t('پادکست سفر • قسمت پنجم','Travel podcast • Episode 5');
 $('contact').textContent=t('سارا','Sara');
 $('question').textContent=t('امروز وقت داری؟','Are you free today?');
 $('reply').textContent=t('آره، بعد از کار','Yes, after work');
 $('sampleText').textContent=device?t('اولین سفرم به شمال بود…','My first trip was…'):t('ساعت شش می‌بینمت','See you at six');
 $('draft').textContent=$('sampleText').textContent;
 $('exampleCopy').textContent=t('کپی کل متن','Copy all');
 $('floatInfo').textContent=device?t(
 'چغک به صدای سیستم گوش می‌دهد و گفتار را هم‌زمان روی نوار شناور می‌نویسد. برای مثال، یک ویدیو در یوتیوب یا اینستاگرام پخش کن، به پادکست یا موسیقی باکلام گوش بده یا وارد یک جلسه آنلاین شو.',
 'Choghok listens to system audio and shows speech as live captions. Try a YouTube video, an Instagram reel, a podcast, a song with vocals or an online meeting.'):
 t('چغک صدایت را از میکروفون می‌گیرد و حرف‌هایت را به متن تبدیل می‌کند. مثلاً برای جواب طولانی به یک دایرکت در نسخه وب اینستاگرام، گفت‌وگو را باز کن و پاسخت را بگو. در واتساپ، تلگرام، بله و ایتا هم می‌توانی همین کار را بکنی.',
 'Choghok turns speech from your microphone into text. Open a chat and dictate a long reply in Instagram on the web, WhatsApp, Telegram, Bale or Eitaa.');
 $('floatGuide').textContent=device?t(
 'تمام صدای خروجی پیش‌فرض ویندوز دریافت می‌شود. بعضی برنامه‌ها اجازه دریافت صدا نمی‌دهند.',
 'Captures the default Windows audio output. Some apps block capture.'):
 t('«کپی کل متن» را بزن و با Ctrl+V در کادر پیام بچسبان. برای درج مستقیم هم می‌توانی Ctrl+Alt+V بزنی. متن را بخوان و خودت بفرست. میکروفون تا وقتی توقف را بزنی روشن می‌ماند.',
 'Choose Copy all and paste into the message box with Ctrl+V, or insert directly with Ctrl+Alt+V. Review and send it yourself. The mic stays on until you stop it.');
}
function openGuide(){
 $('guideTitle').textContent=t('آموزش چُغُک','Using Choghok');
 $('guideClose').ariaLabel=t('بستن','Close');
 const topics=t([
  ['چطور شروع کنم؟','بالای صفحه، زبان گوینده را انتخاب کن. برای ویدیوی انگلیسی، انگلیسی را بزن. چُغُک گفتار را به همان زبان می‌نویسد.','برای ضبط در خود چُغُک، «شروع ضبط» را بزن، حرف بزن و بعد «توقف ضبط» را بزن.','برای تغییر زبان منو، تنظیمات را باز کن و «زبان برنامه» را تغییر بده.'],
  ['حالت چُغُکی','کلید «حالت چُغُکی» را بالای پنجره روشن کن. «شروع ضبط» را بزن تا چُغُک حرف‌هایت را روی کاغذ تایپ کند. هر ضبط به ادامهٔ متن اضافه می‌شود.','برای چرخاندن صحنه با ماوس بکش، برای زوم از چرخ ماوس استفاده کن و برای برگشت به زاویهٔ اول دوبار کلیک کن. صدای ماشین تحریر را می‌توانی از بالای صفحه روشن کنی.','برای کپی کل متن از دکمهٔ کنار ضبط استفاده کن. با Esc یا همان کلید بالا به صفحهٔ اصلی برگرد تا متن را ویرایش یا ذخیره کنی. تغییر حالت ضبط را متوقف نمی‌کند.'],
  ['بستن پنجره و خروج','به‌طور پیش‌فرض با زدن × چغک بسته می‌شه.','برای ادامه ضبط بعد از بستن پنجره، در تنظیمات «انتقال کنار ساعت» رو انتخاب کن. برای برگشت روی آیکون چغک دوبار کلیک کن.','برای خروج کامل، روی آیکون چغک کنار ساعت راست‌کلیک کن و «خروج» رو بزن. چغک در شروع و هر ۳۰ دقیقه نسخه جدید را بررسی می‌کند. برای دریافت آن «دانلود» را انتخاب کن. پس از دانلود، متنت را ذخیره کن و «خروج و نصب» را بزن.'],
  ['زیرنویس زنده','زیرنویس زنده و سپس ادامه را بزن.','ویدیو یا جلسه را با خروجی پیش‌فرض ویندوز پخش کن.','برای جابه‌جایی نوار، وسط آن را با ماوس بکش. اگر متنی ندیدی زبان را بررسی کن.'],
  ['تایپ صوتی','برای تایپ مستقیم، در کادر مقصد Ctrl+Alt+D را بزن، صحبت کن و دوباره همان کلیدها را بزن. متن بدون تغییر کلیپ‌بورد وارد می‌شود.','برای مرور متن پیش از درج، با Ctrl+Alt+Space ضبط شناور را شروع یا متوقف کن.','کادر مقصد را فعال کن و Ctrl+Alt+V را بزن تا کل متن درج شود. این کار محتوای کلیپ‌بورد را جایگزین می‌کند.'],
  ['دیدن و کپی متن طولانی','وسط نوار را با ماوس بکش تا جابه‌جا شود. برای مرور متن، فلش رو به بالا را بزن. «آخرین خط» تو را به انتهای متن می‌برد.','«کپی کل متن» همه کلمات از شروع تا همین لحظه را کپی می‌کند، حتی اگر فقط دو خط ببینی.','مربع قرمز ضبط را متوقف می‌کند و متن را نگه می‌دارد. × پنجره و متن را می‌بندد. قبلش متن را کپی کن.'],
  ['تبدیل فایل و ذخیره متن','برای جلسه یا مصاحبه مهم، فایل صوتی یا ویدیویی اصلی را انتخاب کن. چغک هر بخش از گفتار را کامل بررسی می‌کند و نتیجه ممکن است از زیرنویس زنده دقیق‌تر باشد.','«فایل صوتی» یا «ویدیو» را بزن یا یک یا چند فایل را روی پنجره رها کن. تا پایان تبدیل در چُغُک بمان.','زیر متن روی PDF یا Word بزن، نام فایل را بنویس و «ذخیره» یا «ذخیره و اشتراک» را انتخاب کن. برای فرستادن متن به برنامه‌های دیگر از «ارسال» استفاده کن.']
 ],[
  ['Getting started','Select the spoken language at the top. Choghok transcribes in that language.','Choose “Start recording”, speak, then tap Stop recording.','Use Settings → App language to change the interface.'],
  ['Choghoki mode','Turn on Choghoki mode at the top of the window. Select Start recording to see Choghok type your words on paper. Each recording adds to the transcript.','Drag to rotate, scroll to zoom and double-click to reset the view. Turn on typewriter sounds with the speaker button at the top.','Copy the full transcript next to the record button. Press Esc or use the same switch to return to the main view to edit or save. Switching views keeps the recording running.'],
  ['Closing the window and quitting','Clicking × quits Choghok by default.','In Settings, choose Minimize to tray to keep recording when you close the window. Double-click the tray icon to return.','To quit, right-click the tray icon and choose Exit. Choghok checks for updates at launch and every 30 minutes. Choose Download, then save your work before you select Exit and install.'],
  ['Live captions','Select Live captions and Continue.','Play a video or meeting on the default Windows audio device.','Drag the middle of the bar to move it. Check the speech language if no words appear.'],
  ['Dictate into other apps','To type directly, focus a text field, press Ctrl+Alt+D, speak, then press the same keys again. Your clipboard stays unchanged.','To review the text first, use Ctrl+Alt+Space to start or stop floating dictation.','Focus the destination field and press Ctrl+Alt+V to insert the full transcript. This replaces the clipboard contents.'],
  ['Read and copy long transcripts','Drag the middle of the bar to move it. Click the up arrow to review the transcript. Latest jumps to the end.','Copy all copies the entire session so far, even if only two lines are visible.','The red square stops capture and keeps the text visible. Copy before tapping × to discard the transcript.'],
  ['Transcribe and save a file','For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.','Choose Audio file or Video. You can also drop several files onto the window.','Choose PDF or Word, name the file and select Save or Save and share. Share sends the text to another app.']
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
