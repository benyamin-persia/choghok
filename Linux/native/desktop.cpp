#include "desktop.h"
#include <QApplication>
#include <QClipboard>
#include <QSocketNotifier>
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <X11/extensions/XTest.h>

static const QString service="org.freedesktop.portal.Desktop";
static const QString root="/org/freedesktop/portal/desktop";
static const QString iface="org.freedesktop.portal.GlobalShortcuts";
static const QString fallback="~/.local/bin/choghok --toggle";
struct Shortcut {QString id; QVariantMap options;};
Q_DECLARE_METATYPE(Shortcut)
QDBusArgument &operator<<(QDBusArgument &a,const Shortcut &s){
    a.beginStructure();a<<s.id<<s.options;a.endStructure();return a;
}
const QDBusArgument &operator>>(const QDBusArgument &a,Shortcut &s){
    a.beginStructure();a>>s.id>>s.options;a.endStructure();return a;
}
static bool grabError=false;
static int collision(Display*,XErrorEvent*){grabError=true;return 0;}

Desktop::Desktop(){
    input.setFileName(QCoreApplication::applicationDirPath()+"/../lib/choghok/libchoghok_ibus.so");
    input.setLoadHints(QLibrary::PreventUnloadHint);
    choose=reinterpret_cast<Choose>(input.resolve("choose_input"));
    mark=reinterpret_cast<Remember>(input.resolve("remember_input"));
    commit=reinterpret_cast<Commit>(input.resolve("commit_input"));
    wayland=qEnvironmentVariable("XDG_SESSION_TYPE")=="wayland"||
        QGuiApplication::platformName().startsWith("wayland")||qEnvironmentVariableIsSet("WAYLAND_DISPLAY");
}
Desktop::~Desktop(){
    useInput(false);
    if(display)XCloseDisplay(static_cast<Display*>(display));
    if(!session.isEmpty())QDBusConnection::sessionBus().send(
        QDBusMessage::createMethodCall(service,session,"org.freedesktop.portal.Session","Close"));
}
void Desktop::setup(){
    if(wayland){portal();return;}
    auto d=XOpenDisplay(nullptr);
    if(!d){emit shortcut(fallback);return;}
    display=d;
    key=XKeysymToKeycode(d,XK_d);
    const auto window=DefaultRootWindow(d);
    if(!key){emit shortcut(fallback);return;}
    auto old=XSetErrorHandler(collision);
    for(unsigned int extra:{0,LockMask,Mod2Mask,LockMask|Mod2Mask})
        XGrabKey(d,key,ControlMask|Mod1Mask|extra,window,False,GrabModeAsync,GrabModeAsync);
    XSync(d,False);
    XSetErrorHandler(old);
    if(grabError){XUngrabKey(d,key,AnyModifier,window);XFlush(d);emit shortcut(fallback);return;}
    auto sn=new QSocketNotifier(ConnectionNumber(d),QSocketNotifier::Read,this);
    connect(sn,&QSocketNotifier::activated,this,[this,d]{
        while(XPending(d)){
            XEvent e;XNextEvent(d,&e);
            if(e.type==KeyRelease){
                if(XPending(d)){
                    XEvent after;XPeekEvent(d,&after);
                    if(after.type==KeyPress&&after.xkey.time==e.xkey.time)continue;
                }
                held=false;
            }
            if(e.type==KeyPress&&int(e.xkey.keycode)==key&&!held){held=true;emit toggle();}
        }
    });
    emit shortcut("Ctrl + Alt + D");
}

void Desktop::request(QString method,QVariantList args,QVariantMap opts,std::function<void(QVariantMap)> cb){
    auto bus=QDBusConnection::sessionBus();
    auto token="choghok"+QUuid::createUuid().toString(QUuid::Id128);
    opts["handle_token"]=token;
    auto path=root+"/request/"+bus.baseService().mid(1).replace('.', '_')+"/"+token;
    next=cb;
    bus.connect(service,path,"org.freedesktop.portal.Request","Response",this,SLOT(response(uint,QVariantMap)));
    auto msg=QDBusMessage::createMethodCall(service,root,iface,method);
    msg.setArguments(args);msg<<opts;
    auto watcher=new QDBusPendingCallWatcher(bus.asyncCall(msg),this);
    connect(watcher,&QDBusPendingCallWatcher::finished,this,[this,watcher]{
        if(watcher->isError())emit shortcut(fallback);
        watcher->deleteLater();
    });
}
void Desktop::response(uint code,QVariantMap results){
    auto fn=std::move(next);next={};
    if(code||!fn){emit shortcut(fallback);return;}
    fn(results);
}
void Desktop::activated(QDBusObjectPath path,QString id,qulonglong,QVariantMap){
    if(path.path()==session&&id=="dictate")emit toggle();
}
void Desktop::portal(){
    qDBusRegisterMetaType<Shortcut>();qDBusRegisterMetaType<QList<Shortcut>>();
    QDBusConnection::sessionBus().connect(service,root,iface,"Activated",this,
        SLOT(activated(QDBusObjectPath,QString,qulonglong,QVariantMap)));
    request("CreateSession",{},{{"session_handle_token","session"+QUuid::createUuid().toString(QUuid::Id128)}},
        [this](QVariantMap r){
            session=r["session_handle"].toString();
            if(session.isEmpty())session=r["session_handle"].value<QDBusObjectPath>().path();
            if(session.isEmpty()){emit shortcut(fallback);return;}
            QList<Shortcut> keys={{"dictate",{{"description","Choghok · Start / stop dictation"},{"preferred_trigger","CTRL+ALT+d"}}}};
            request("BindShortcuts",{QVariant::fromValue(QDBusObjectPath(session)),QVariant::fromValue(keys),QString()}, {},
                [this](QVariantMap result){
                    auto list=qdbus_cast<QList<Shortcut>>(result["shortcuts"]);
                    auto label=list.value(0).options.value("trigger_description").toString();
                    emit shortcut(label.isEmpty()?fallback:label);
                });
        });
}
unsigned long Desktop::focus() const {
    if(!display)return 0;
    Window w;int mode;
    XGetInputFocus(static_cast<Display*>(display),&w,&mode);
    return w==None||w==PointerRoot?0:w;
}
void Desktop::remember(){target=focus();if(mark)mark();}
void Desktop::deliver(QString text){
    if(text.trimmed().isEmpty())return;
    if(commit&&commit(text.toUtf8().constData())){
        emit status("متن به روش ورودی فرستاده شد");return;
    }
    if(wayland&&!QStandardPaths::findExecutable("wl-copy").isEmpty()){
        auto proc=new QProcess(this);
        connect(proc,qOverload<int,QProcess::ExitStatus>(&QProcess::finished),this,[this,proc,text](int code,QProcess::ExitStatus){
            if(code)QApplication::clipboard()->setText(text);
            emit status(code?"متن آماده است، از دکمهٔ کپی استفاده کن":"متن کپی شد · Ctrl + V");
            proc->deleteLater();
        });
        proc->start("wl-copy",QStringList{"--type","text/plain;charset=utf-8"});
        proc->write(text.toUtf8());proc->closeWriteChannel();return;
    }
    QApplication::clipboard()->setText(text);
    if(wayland){emit status("متن آماده است · اگر جای‌گذاری نشد، کپی را بزن");return;}
    paste(text);
}
void Desktop::paste(const QString &text,int retry){
    if(!target||focus()!=target||!QApplication::clipboard()->ownsClipboard()||retry>35){
        emit status("متن کپی شد · Ctrl + V");return;
    }
    auto d=static_cast<Display*>(display);
    Window a,b;int x,y,u,v;unsigned mask;
    if(!XQueryPointer(d,DefaultRootWindow(d),&a,&b,&x,&y,&u,&v,&mask))return;
    if(!retry||(mask&(ControlMask|Mod1Mask|Mod4Mask|ShiftMask))){
        QTimer::singleShot(40,this,[this,text,retry]{paste(text,retry+1);});return;
    }
    const auto ctrl=XKeysymToKeycode(d,XK_Control_L), letter=XKeysymToKeycode(d,XK_v);
    int event,error,major,minor;
    if(!ctrl||!letter||!XTestQueryExtension(d,&event,&error,&major,&minor)){emit status("Ctrl + V");return;}
    XTestFakeKeyEvent(d,ctrl,True,0);XTestFakeKeyEvent(d,letter,True,0);
    XTestFakeKeyEvent(d,letter,False,0);XTestFakeKeyEvent(d,ctrl,False,0);XFlush(d);
    emit status("درخواست جای‌گذاری فرستاده شد");
}
