# چُغُک برای ویندوز | Choghok for Windows

نسخهٔ مستقل ویندوز بر پایهٔ رابط چُغُک ۱٫۲ و TinyASR. فارسی در بسته موجود است. زبان‌های دیگر پس از یک بار دریافت روی دستگاه می‌مانند. تبدیل گفتار به اینترنت نیاز ندارد.

## اجرا

ویندوز ۱۰ یا ۱۱ نسخهٔ x64 با .NET Framework 4.8، Microsoft Edge WebView2 Runtime و Media Foundation لازم است. در نسخه‌های N ویندوز ممکن است Media Feature Pack لازم باشد. پشتیبانی از فرمت فایل به کدک‌های نصب‌شده بستگی دارد.

- نصب با Choghok-Setup-x64.exe در پوشهٔ کاربر و ایجاد میانبر Start انجام می‌شود. قبل از به‌روزرسانی از برنامه خارج شوید.
- برای اجرای پرتابل، ZIP را کامل در پوشه‌ای قابل‌نوشتن استخراج کنید و Choghok.exe را اجرا کنید. فایل portable.flag باعث می‌شود تنظیمات و مدل‌ها در Data کنار برنامه قرار بگیرند.
- برای حذف نسخهٔ نصبی، بعد از خروج پوشهٔ %LOCALAPPDATA%\Programs\Choghok و میانبر چُغُک - Choghok در منوی Start را حذف کنید. مدل‌ها و تنظیمات نسخهٔ نصبی در %LOCALAPPDATA%\Choghok باقی می‌مانند.
- کوچک کردن پنجره برنامه را کنار ساعت می‌برد. برای بازگشت روی آیکون دوبار کلیک کنید. بستن کامل برنامه متن ذخیره‌نشده را از بین می‌برد.

## کار با چُغُک

- زبان گفتار را از بالای صفحه انتخاب کنید. مدل‌های اختیاری از مخزن TinyASR دریافت و با اندازه و SHA-256 بررسی می‌شوند. بعد از خطای شبکه می‌توانید فایل مدل را دستی وارد کنید.
- اندازهٔ متن را با A− و A+ تنظیم کنید. از دکمه‌های صوت و ویدیو یا کشیدن یک یا چند فایل روی پنجره استفاده کنید. متن فایل‌ها به ترتیب همراه نام فایل در یک خروجی جمع می‌شود.
- «زیرنویس زنده» همهٔ صدای دستگاه پخش پیش‌فرض، از جمله صداهای برنامه‌های دیگر را دریافت می‌کند. برای جلسه اجازهٔ شرکت‌کنندگان را بگیرید. برای حرکت نوار، نشانگر صدا یا عنوان را بکشید.
- Ctrl+Alt+Space میکروفون شناور را شروع می‌کند یا ضبط فعال را متوقف می‌کند. اگر نوار در حال نمایش نتیجه است، ابتدا متن را بردارید و نوار را ببندید.
- Ctrl+Alt+V کل متن نوار یا در نبود نوار، متن پنجرهٔ اصلی را در کادر فعال جای‌گذاری می‌کند. این کار محتوای کلیپ‌بورد را جایگزین می‌کند. مقصد باید جای‌گذاری را بپذیرد و با سطح دسترسی مشابه اجرا شود. ارسال خودکار انجام نمی‌شود.
- در صورت اشغال میانبرها توسط برنامه‌ای دیگر از دکمه‌های داخل چُغُک و کپی دستی استفاده کنید.
- خروجی PDF و DOCX و اشتراک از طریق پنجرهٔ ویندوز در دسترس است. در صورت نبود امکان اشتراک، فایل را در پوشه مشاهده کنید.
- چُغُک تاریخچهٔ متن نگه نمی‌دارد. قبل از شروع کار جدید یا بستن پنجره متن را ذخیره کنید. فایل‌های ذخیره‌شده، کلیپ‌بورد و برنامهٔ مقصد خارج از این قاعده‌اند.

## Build and test

Run ./build.ps1 in PowerShell 7 on Windows x64. Run ./package.ps1 to create and verify the installer payload and build the portable archive. The first build downloads pinned NuGet packages. No Android checkout is needed.

Run dist\Choghok.exe --test "C:\path\sample.wav" on a nonprivate Persian fixture. Test mode writes logs, a screenshot, a Word file and a PDF in TestData beside the executable. It transcribes the fixture twice, then feeds it through the live caption pipeline. It does not capture device audio. For English, place the matching en-ru-uk.tzf.pack under TestData\models and append en to the command. Use only test fixtures.

The Windows host uses C# and WebView2, NAudio and Windows Media Foundation. The UI, Persian model, language manifest, VAD and WebAssembly are local copies of the Choghok Android assets. See LICENSE and ui/licenses for notices. The Windows binaries are unsigned.

## GitHub Actions

[Windows build](https://github.com/ohmydevops/choghok/actions/workflows/windows.yml) runs when Windows sources change on main, on manual dispatch, and on Windows version tags. Open a successful run and download **Choghok-Windows-x64** from Artifacts. It contains the installer, portable archive and checksums.

To prepare a release, push a tag such as `windows-v1.2.1` from the reviewed commit. The owner’s tag creates a draft for review. Existing releases stay unchanged. Verify the files, update the root download links and publish the draft. Android uses its own tags.
