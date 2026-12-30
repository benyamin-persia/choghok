# چُغُک برای لینوکس · ۰٫۲٫۱

![پنجره چغک روی دبیان](preview.png)

## نصب برای کاربر فعلی

نصاب‌ها مدل فارسی و کتابخانه‌های Qt را همراه دارند. برای انتخاب بسته، `uname -m` را اجرا کنید. در همان پوشهٔ دانلود فقط دستور مربوط به پردازنده‌تان را **بدون sudo** اجرا کنید.

| پردازنده | بسته | دستور |
|---|---|---|
| x86_64 · Intel و AMD | [x64](https://github.com/ohmydevops/choghok/releases/download/linux-v0.2.1/Choghok-Native-x64.run) | `sh Choghok-Native-x64.run` |
| aarch64 · ARM | [ARM64](https://github.com/ohmydevops/choghok/releases/download/linux-v0.2.1/Choghok-Native-arm64.run) | `sh Choghok-Native-arm64.run` |

برنامه را از فهرست برنامه‌ها یا با `~/.local/bin/choghok` باز کنید. برای استفادهٔ پرتابل، به انتهای دستور نصب `--extract` اضافه کنید و بعد `./Choghok/Choghok` را اجرا کنید.

بسته‌ها برای دسکتاپ لینوکس با glibc 2.39 یا جدیدتر، کتابخانه‌های گرافیکی سیستم، X11 یا Wayland، و PulseAudio یا PipeWire با pipewire-pulse ساخته شده‌اند. با `getconf GNU_LIBC_VERSION` نسخه را بررسی کنید. برای توزیع‌های قدیمی‌تر یا مبتنی بر musl بخش ساخت از سورس را ببینید.

## تایپ صوتی

1. چغک را باز بگذارید و در کادر مقصد کلیک کنید.
2. با **Ctrl + Alt + D** ضبط را شروع کنید. بعد از شروع ضبط صحبت کنید و با همان کلیدها ضبط را متوقف کنید. متن نهایی همین ضبط درج می‌شود. کلید ارسال زده نمی‌شود.
3. اگر میان‌بر اشغال بود یا دسکتاپ از پورتال میان‌برها پشتیبانی نکرد، دستور `~/.local/bin/choghok --toggle` را با مسیر کامل به یک میان‌بر دلخواه در تنظیمات دسکتاپ اختصاص دهید. می‌توانید مسیر را با `echo "$HOME/.local/bin/choghok"` پیدا کنید.

- **X11** در صورت یکسان بودن پنجرهٔ فعال، برنامه متن را کپی کرده و Ctrl+V می‌فرستد. تغییر کادر یا تب در یک پنجره همیشه قابل تشخیص نیست. تا پایان تبدیل روی همان کادر بمانید.
- **Wayland** برای میان‌بر از GlobalShortcuts استفاده می‌کند. ترکیب نهایی کلیدها را دسکتاپ تعیین می‌کند. برای درج مستقیم، اگر IBus فعال است و برنامهٔ مقصد از آن استفاده می‌کند، گزینهٔ IBus را در چغک روشن کنید. این کار روش ورودی فعال را به چغک تغییر می‌دهد. با خاموش کردن گزینه یا خروج معمول، چغک تلاش می‌کند روش قبلی را برگرداند. در محیط‌هایی که از Fcitx5 یا روش ورودی دیگری استفاده می‌کنند، این گزینه را خاموش بگذارید.
- در نبود ورودی مستقیم، متن جایگزین کلیپ‌بورد می‌شود. در Wayland نصب بستهٔ اختیاری `wl-clipboard` می‌تواند به کپی پس‌زمینه کمک کند. اگر دسکتاپ مانع شد، در پنجرهٔ چغک «کپی متن» را بزنید و در مقصد جای‌گذاری کنید.
- ضبط عادی و تبدیل فایل داخل برنامه انجام می‌شود. برای فایل‌های WAV، FLAC، Ogg و MP3 از libsndfile استفاده می‌شود. برای زبان‌های دیگر پس از انتخاب زبان، مدل را یک بار دانلود کنید. فایل دانلودی با اندازه و SHA-256 فهرست مدل‌ها بررسی می‌شود. صدای شما به سرور فرستاده نمی‌شود.

## حذف

پس از بستن برنامه، میان‌بر `~/.local/bin/choghok`، فایل `fun.choghok.Choghok.desktop` در پوشهٔ applications مسیر XDG_DATA_HOME (پیش‌فرض `~/.local/share/applications`) و پوشهٔ `~/.local/share/choghok-native` را حذف کنید. پوشهٔ آخر نسخه‌های قبلی نصب‌شده را هم نگه می‌دارد. مدل‌های دانلودی در پوشهٔ دادهٔ برنامه، معمولاً `~/.local/share/Choghok/Choghok/models`، جدا هستند.

## Native build

C++17 and Qt 6 Widgets handle the UI, desktop integration and audio capture. The Rust [TinyASR C API](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b) is linked statically. Recognition runs on a worker thread. Qt WebEngine, Electron and WebAssembly are not used.

Use a current stable Rust toolchain (tested with 1.94), CMake 3.21+, Ninja, Git and Qt 6.4+. Debian development packages include `g++ cmake ninja-build git pkg-config qt6-base-dev qt6-wayland qt6-svg-plugins libxkbcommon-dev libxtst-dev zlib1g-dev libpulse-dev libsndfile1-dev libsamplerate0-dev libibus-1.0-dev`. IBus is optional. From the repository's Linux directory run

```sh
bash build.sh
cmake --install build --prefix "$HOME/.local/opt/choghok"
"$HOME/.local/opt/choghok/bin/choghok"
```

On Debian, `bash package.sh` creates a self-extracting installer in release/. It also needs Python 3, binutils, gzip and tar. For the Debian amd64 to arm64 cross-build, install the arm64 development packages, g++-aarch64-linux-gnu and the Rust aarch64-unknown-linux-gnu standard library, then run `CROSS_ARM64=1 bash package.sh` after fetching TinyASR. Publish both verified installers and SHA256SUMS as GitHub release assets, then update the website links. See bundled licenses and the repository GPL license.

## Integration tests

Run in a disposable Linux desktop with a PulseAudio test sink. The X11 test changes focus, sends synthetic keys, and replaces the test session's clipboard. The portal test uses a mock service on a private session bus. The IBus test starts a private daemon and switches input methods. Tests require the Qt development files, xvfb, xauth, xdotool, dbus-x11, ffmpeg, pulseaudio-utils, ibus, Weston, python3-dbus and python3-gi.

```sh
cmake --install build --prefix "$PWD/stage"
QT_QPA_PLATFORM=offscreen stage/bin/choghok --test-file ../docs/beyzai.mp3
xvfb-run -a dbus-run-session -- bash tests/x11.sh stage/bin/choghok ../docs/beyzai.mp3
dbus-run-session -- bash tests/wayland.sh stage/bin/choghok
xvfb-run -a dbus-run-session -- bash tests/ibus.sh stage/lib/choghok/libchoghok_ibus.so
```
