#include "engine.h"
#include "desktop.h"
#include <QtWidgets>
#include <QtNetwork>
#include "microphone.h"

class Window : public QWidget {
    Q_OBJECT
    QThread thread;
    Engine *engine=new Engine;
    Desktop desktop;
    Microphone *mic=nullptr;
    bool decoding=false;
    QNetworkAccessManager network;
    QNetworkReply *reply=nullptr;
    QComboBox *languages=new QComboBox;
    QPlainTextEdit *editor=new QPlainTextEdit;
    QPushButton *record=new QPushButton, *file=new QPushButton("انتخاب فایل صوتی"),
        *copy=new QPushButton("کپی متن"),*save=new QPushButton("ذخیره"), *clear=new QPushButton;
    QLabel *status=new QLabel, *shortcut=new QLabel("Ctrl + Alt + D");
    QString store=QStandardPaths::writableLocation(QStandardPaths::AppDataLocation)+"/models";
    QString prefix,source;
    bool stopWhenReady=false,dictating=false,stopping=false,loading=false;
    bool busy()const{return loading||mic||decoding||stopping||reply;}
    QJsonObject pack()const{return languages->currentData().toJsonObject();}
    QString model() const{
        auto key=pack()["key"].toString();
        return (key=="fa"?assets():store)+"/"+key+".tzf.pack";
    }
    void render(){
        const bool available=QFile::exists(model());
        languages->setEnabled(!busy());
        file->setEnabled(!busy()&&available);
        record->setEnabled(!loading&&!stopping&&!decoding);
        record->setText(reply?"لغو دانلود":mic?"توقف ضبط":loading||stopping||decoding?"در حال پردازش…":
            available?"شروع ضبط":"دریافت مدل زبان");
        record->setStyleSheet(mic?"background:#b23832;color:white":"background:#086a5c;color:white");
        editor->setReadOnly(busy());
        clear->setEnabled(!busy());
    }
    void download(){
        if(reply){reply->abort();return;}
        auto item=pack();
        auto url=QUrl("https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b/models/"+item["key"].toString()+".tzf.gz");
        reply=network.get(QNetworkRequest(url));
        connect(reply,&QNetworkReply::downloadProgress,this,[this,item](qint64 n,qint64){
            if(n>item["size"].toInteger()){reply->abort();return;}
            status->setText(QString("دریافت مدل · %1٪").arg(n*100/qMax<qint64>(1,item["size"].toInteger())));
        });
        connect(reply,&QNetworkReply::finished,this,[this,item]{
            bool ok=reply->error()==QNetworkReply::NoError;
            QByteArray bytes=reply->readAll();
            reply->deleteLater();reply=nullptr;
            QSaveFile f(model());
            ok=ok&&bytes.size()==item["size"].toInteger()&&
                QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex()==item["hash"].toString().toLatin1()&&
                f.open(QIODevice::WriteOnly)&&f.write(bytes)==bytes.size()&&f.commit();
            status->setText(ok?"مدل آماده است":"دانلود کامل نشد");
            render();
        });
        render();
    }
    void display(const QString &value){
        editor->setPlainText(prefix+(prefix.isEmpty()||value.isEmpty()?"":"\n\n")+value);
        editor->moveCursor(QTextCursor::End);
    }
    void reset(){
        if(mic){mic->disconnect(this);mic->stop();mic->deleteLater();mic=nullptr;}
        decoding=loading=stopping=dictating=stopWhenReady=false;
        render();
    }
    void fail(QString reason){
        emit cancel();
        reset();
        status->setText("خطا · "+reason);notify(status->text());
    }
    void stop(){
        if(!mic||stopping)return;
        stopping=true;
        mic->disconnect(this);
        mic->stop();
        status->setText("تکمیل متن…");render();emit finish();
    }
    void capture(){
        loading=false;
        if(stopWhenReady){emit cancel();reset();status->setText("ضبط لغو شد");return;}
        if(!source.isEmpty()){
            decoding=true;
            status->setText("در حال تبدیل فایل صوتی…");render();
            emit decode(source);return;
        }
        mic=new Microphone(this);
        connect(mic,&Microphone::audio,this,&Window::chunk);
        connect(mic,&Microphone::failed,this,&Window::fail);
        connect(mic,&Microphone::listening,this,[this]{
            status->setText("●  در حال شنیدن…");
            if(dictating)notify("ضبط شروع شد");
        });
        mic->start();render();
    }
    void notify(const QString &message){
        if(isActiveWindow())return;
        auto m=QDBusMessage::createMethodCall("org.freedesktop.Notifications","/org/freedesktop/Notifications",
            "org.freedesktop.Notifications","Notify");
        m<<QString("Choghok")<<uint(0)<<QString()<<QString("چُغُک")<<message<<QStringList()<<QVariantMap()<<2500;
        QDBusConnection::sessionBus().send(m);
    }
    void start(bool external,QString path={}){
        if(mic){stop();return;}
        if(external&&loading&&source.isEmpty()){stopWhenReady=true;return;}
        if(busy())return;
        if(!QFile::exists(model())){if(external)notify("ابتدا مدل زبان را دریافت کن");else download();return;}
        dictating=external&&!isActiveWindow();
        if(dictating)desktop.remember();
        source=path;
        prefix=editor->toPlainText().trimmed();
        loading=true;render();status->setText("آماده‌سازی مدل…");
        emit begin(model(),pack()["code"].toString());
    }
signals:
    void decode(QString path);
    void begin(QString,QString);
    void chunk(QByteArray);
    void finish();
    void cancel();
public slots:
    Q_SCRIPTABLE void Toggle(){start(true);}
    Q_SCRIPTABLE void Open(){showNormal();raise();activateWindow();}
public:
    Window(){
        QDir().mkpath(store);
        setWindowTitle("چُغُک  ·  Choghok");
        setWindowIcon(QIcon(assets()+"/bird.svg"));
        setLayoutDirection(Qt::RightToLeft);
        resize(820,610);
        setStyleSheet(R"(
            QWidget{background:#fffaf0;color:#183f40;font-size:15px}
            QLabel#brand{font-size:28px;font-weight:700}
            QLabel#muted{color:#54726d;font-size:14px}
            QLabel#key{color:#086a5c;background:#d9f5e8;border-radius:12px;padding:8px 14px;font-weight:600}
            QPushButton,QComboBox{background:#f2ecdf;border-radius:12px;padding:10px 18px;font-weight:600;min-height:24px}
            QComboBox::drop-down{border:0;width:30px}
            QPushButton:hover,QComboBox:hover{background:#e2ecdf}
            QPushButton:disabled{color:#889b95}
            QPlainTextEdit{border:1px solid #d5e0d9;background:#fffefa;border-radius:18px;padding:18px;font-size:21px;selection-background-color:#83dec3}
        )");
        auto layout=new QVBoxLayout(this);layout->setContentsMargins(30,26,30,26);layout->setSpacing(17);
        auto top=new QHBoxLayout;
        auto logo=new QLabel;logo->setPixmap(windowIcon().pixmap(46,46));top->addWidget(logo);
        auto title=new QLabel("چُغُک");title->setObjectName("brand");top->addWidget(title);
        top->addStretch();
        top->addWidget(new QLabel("تایپ صوتی"));
        shortcut->setObjectName("key");shortcut->setLayoutDirection(Qt::LeftToRight);
        shortcut->setTextInteractionFlags(Qt::TextSelectableByMouse);top->addWidget(shortcut);layout->addLayout(top);
        QFile catalog(assets()+"/languages.json");catalog.open(QIODevice::ReadOnly);
        int selected=0;
        for(auto entry:QJsonDocument::fromJson(catalog.readAll()).array()){
            auto item=entry.toObject();
            for(auto lang:item["languages"].toArray()){
                auto l=lang.toObject();
                item["code"]=l["code"];
                if(l["code"].toString()==QSettings().value("language","fa").toString())selected=languages->count();
                languages->addItem(l["fa"].toString(l["en"].toString()),item);
            }
        }
        languages->setCurrentIndex(selected);
        languages->setSizeAdjustPolicy(QComboBox::AdjustToMinimumContentsLengthWithIcon);
        auto row=new QHBoxLayout;
        row->addWidget(languages,2);row->addWidget(record,3);row->addWidget(file,2);layout->addLayout(row);
        status->setObjectName("muted");status->setText("تبدیل آفلاین روی همین دستگاه");status->setWordWrap(true);
        layout->addWidget(status);editor->setPlaceholderText("صحبت کن تا متن اینجا نوشته شود…");
        layout->addWidget(editor,1);
        auto bottom=new QHBoxLayout;
        bottom->addWidget(copy);bottom->addWidget(save);bottom->addStretch();if(desktop.inputAvailable()){
            auto use=new QCheckBox("تغییر روش ورودی به چُغُک (IBus)");
            use->setToolTip("تا زمان غیرفعال کردن یا بستن برنامه، روش ورودی سیستم به چغک تغییر می‌کند");
            bottom->addWidget(use);
            connect(use,&QCheckBox::toggled,this,[this,use](bool checked){
                if(!desktop.useInput(checked)){
                    QSignalBlocker block(use);use->setChecked(false);
                    status->setText("اتصال به IBus انجام نشد. از کپی متن استفاده کن.");
                }else status->setText(checked?"روش ورودی چغک فعال شد":"روش ورودی قبلی انتخاب شد");
            });
        }
        bottom->addWidget(clear);
        layout->addLayout(bottom);
        copy->setStyleSheet("background:#8ee0c4");
        for(auto b:{record,file,copy,clear,save})b->setCursor(Qt::PointingHandCursor);
        clear->setIcon(QIcon::fromTheme("edit-clear",style()->standardIcon(QStyle::SP_LineEditClearButton)));
        clear->setToolTip("خالی کردن صفحه");
        clear->setAccessibleName(clear->toolTip());
        clear->hide();
        connect(editor,&QPlainTextEdit::textChanged,this,[this]{
            clear->setVisible(!editor->toPlainText().trimmed().isEmpty());
        });
        connect(clear,&QPushButton::clicked,this,[this]{
            prefix.clear();
            source.clear();
            editor->clear();
            status->setText("تبدیل آفلاین روی همین دستگاه");
        });
        connect(copy,&QPushButton::clicked,this,[this]{
            if(!editor->toPlainText().isEmpty()){QApplication::clipboard()->setText(editor->toPlainText());status->setText("متن کپی شد");}
        });
        connect(save,&QPushButton::clicked,this,[this]{
            auto name=QFileDialog::getSaveFileName(this,"ذخیره متن","Choghok.txt","Text (*.txt)");
            if(name.isEmpty())return;
            QSaveFile f(name);auto data=editor->toPlainText().toUtf8();
            status->setText(f.open(QIODevice::WriteOnly)&&f.write(data)==data.size()&&f.commit()?"ذخیره شد":"ذخیره نشد");
        });
        connect(languages,&QComboBox::currentIndexChanged,this,[this]{
            QSettings().setValue("language",pack()["code"].toString());render();
            status->setText(QFile::exists(model())?"مدل آماده است":"این زبان به یک‌بار دانلود نیاز دارد");
        });
        connect(record,&QPushButton::clicked,this,[this]{if(reply)reply->abort();else start(false);});
        connect(file,&QPushButton::clicked,this,[this]{
            auto name=QFileDialog::getOpenFileName(this,"انتخاب فایل صوتی");
            if(!name.isEmpty())start(false,name);
        });
        engine->moveToThread(&thread);
        connect(&thread,&QThread::finished,engine,&QObject::deleteLater);
        connect(this,&Window::begin,engine,&Engine::start);
        connect(this,&Window::decode,engine,&Engine::decode);
        connect(this,&Window::chunk,engine,&Engine::push);
        connect(this,&Window::finish,engine,&Engine::finish);
        connect(this,&Window::cancel,engine,&Engine::cancel);
        connect(engine,&Engine::ready,this,&Window::capture);
        connect(engine,&Engine::failed,this,&Window::fail);
        connect(engine,&Engine::partial,this,&Window::display);
        connect(engine,&Engine::done,this,[this](QString s){
            const auto send=dictating;
            display(s);reset();
            status->setText(s.isEmpty()?"گفتاری شنیده نشد":"متن آماده است");
            if(send&&!s.isEmpty())desktop.deliver(s);
            else if(send)notify(status->text());
        });
        thread.start();
        connect(&desktop,&Desktop::toggle,this,&Window::Toggle);
        connect(&desktop,&Desktop::shortcut,shortcut,&QLabel::setText);
        connect(&desktop,&Desktop::status,this,[this](QString s){status->setText(s);notify(s);});
        desktop.setup();render();
    }
    ~Window()override{reset();thread.requestInterruption();thread.quit();thread.wait();}
};

int main(int argc,char **argv){
    if(argc==2&&QByteArray(argv[1])=="--version"){puts("Choghok Native 0.2.1");return 0;}
    QApplication app(argc,argv);
    app.setApplicationName("Choghok");app.setOrganizationName("Choghok");
    app.setDesktopFileName("fun.choghok.Choghok");
    auto font=QFontDatabase::addApplicationFont(assets()+"/vazir.ttf");
    if(font>=0)app.setFont(QFont(QFontDatabase::applicationFontFamilies(font).first()));
    auto args=app.arguments();
    if(args.contains("--test-pcm")||args.contains("--test-file")){
        Engine test;int result=1;
        QObject::connect(&test,&Engine::failed,[](QString s){qWarning()<<s;});
        QObject::connect(&test,&Engine::done,[&](QString s){qInfo().noquote()<<s;result=s.isEmpty()?1:0;});
        test.start(assets()+"/fa.tzf.pack","fa");
        if(args.contains("--test-file")){test.decode(args.last());return result;}
        QFile f(args.last());if(!f.open(QIODevice::ReadOnly))return 2;
        while(!f.atEnd())test.push(f.read(16000));
        test.finish();return result;
    }
    auto bus=QDBusConnection::sessionBus();
    auto service=app.desktopFileName();
    bool toggle=args.contains("--toggle");
    if(bus.isConnected()&&!bus.registerService(service)){
        bus.send(QDBusMessage::createMethodCall(service,"/App",service,toggle?"Toggle":"Open"));
        return 0;
    }
    Window window;
    bus.registerObject("/App",service,&window,QDBusConnection::ExportScriptableSlots);
    if(args.contains("--preview")){window.show();QTimer::singleShot(600,&window,[&]{window.grab().save(args.last());app.quit();});}
    else if(toggle){window.showMinimized();window.Toggle();}
    else window.show();
    return app.exec();
}
#include "main.moc"
