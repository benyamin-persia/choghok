# توسعهٔ چُغُک برای اندروید

[English](development.md)

<details dir="rtl"><summary>ساخت</summary>

از JDK 17 یا بالاتر، Android SDK 37.0 و Build Tools 36.0.0 استفاده کنید. مسیر SDK را در ANDROID_HOME یا local.properties ثبت کنید و در پوشهٔ Android دستور `./gradlew assembleDebug` را اجرا کنید. حداقل اندروید ۹ است و WebView باید از WebAssembly پشتیبانی کند.

فارسی به‌صورت پیش‌فرض همراه برنامه است. برای افزودن زبان‌های بیشتر، بعد از clean از گزینهٔ `-PbundleLanguages=bilingual` یا standard یا extended استفاده کنید. برای بسته‌های دانلودی، اندازه و SHA-256 قبل از نصب بررسی می‌شود.

</details>

<details dir="rtl"><summary>صدا و حریم خصوصی</summary>

کاتلین ورودی صدا را مدیریت می‌کند. Decoder.java اولین مسیر صوتی را به صدای تک‌کانالهٔ ۱۶ کیلوهرتز تبدیل می‌کند. موتور TinyASR روی دستگاه اجرا می‌شود. هر بار یک زبان را انتخاب کنید. دریافت صدای دستگاه به اندروید ۱۰ یا بالاتر و رضایت کاربر نیاز دارد. بعضی برنامه‌ها اجازهٔ ضبط نمی‌دهند.

تایپ شناور در اندروید ۱۳ به بالا با دسترسی میکروفون و سرویس دسترس‌پذیری کار می‌کند. متن مستقیم به کادر فعال برنامهٔ مقصد می‌رود و ممکن است در آن برنامه ذخیره یا همگام شود. تغییر کادر ضبط را متوقف می‌کند. دکمه در کادر رمز عبور نمایش داده نمی‌شود.

پیش از بستن برنامه، متن را کپی کنید یا به‌صورت PDF یا Word ذخیره کنید. برنامه تاریخچه‌ای از متن نگه نمی‌دارد. نسخه‌های موقت اشتراک‌گذاری بعد از ۲۴ ساعت هنگام اشتراک‌گذاری بعدی قابل پاک‌سازی هستند.

</details>

<details dir="rtl"><summary>آزمون‌ها و سنجش فارسی</summary>

از پوشهٔ Android این دستورها را اجرا کنید.

```sh
node bench/live.cjs
node bench/panel.cjs
node bench/smoke.cjs fa
```

روی دستگاه آزمایشی، تغییر کادر هنگام تایپ شناور، پنهان شدن دکمه در کادر رمز، رد مجوزها، توقف ضبط و کپی کل زیرنویس را بررسی کنید. برای سنجش فارسی، فایل test.tsv و ۵۰۰۰۰۰۱ بایت نخست audio/test.tar.gz را از [داده‌های عمومی FLEURS](https://huggingface.co/datasets/google/fleurs/tree/main/data/fa_ir) در bench بگذارید و با پایتون ۳٫۱۱ و adb این دستورها را اجرا کنید.

```sh
python bench/extract.py
python bench/run.py SERIAL 0 1 2 3 4 5
python bench/score.py SERIAL
```

روی شش نمونهٔ نخست، دستگاه SM-S918B حدود ۸۵٫۶ ثانیه صدا را در ۳۰٫۸۲ ثانیه پردازش کرد و از ۱۴۳ کلمه، ۹ خطا ثبت شد. این نمونهٔ کوچک معیار دقت عمومی نیست. آزمون متن را در logcat ثبت می‌کند. از داده‌های شخصی استفاده نکنید.

</details>

<details dir="rtl"><summary>مجوز و منابع</summary>

کد برنامه تحت GPL-3.0-or-later منتشر می‌شود. مدل‌ها و موتور از [TinyASR](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b) و [مدل‌های تلگرام](https://huggingface.co/TelegramMessenger/TinyASR) هستند. قلم وزیرمتن با مجوز OFL 1.1 و Gradle Wrapper با مجوز Apache-2.0 همراه پروژه‌اند.

</details>
