#pragma once
#include <QtDBus>
#include <functional>
class Desktop : public QObject {
    Q_OBJECT
    QLibrary input;
    using Choose=bool(*)(bool);
    using Remember=void(*)();
    using Commit=bool(*)(const char*);
    Choose choose=nullptr;
    Remember mark=nullptr;
    Commit commit=nullptr;
    void *display=nullptr;
    unsigned long target=0;
    int key=0;
    bool held=false,wayland=false;
    QString session;
    std::function<void(QVariantMap)> next;
    void request(QString method,QVariantList args,QVariantMap options,std::function<void(QVariantMap)> cb);
    void portal();
    void paste(const QString &,int retry=0);
    unsigned long focus() const;
private slots:
    void response(uint,QVariantMap);
    void activated(QDBusObjectPath,QString,qulonglong,QVariantMap);
public:
    Desktop();
    ~Desktop();
    bool inputAvailable() const{return choose&&mark&&commit;}
    bool useInput(bool on){return inputAvailable()&&choose(on);}
    void setup();
    void remember();
    void deliver(QString);
signals:
    void toggle();
    void shortcut(QString);
    void status(QString);
};
