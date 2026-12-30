#pragma once
#include <QObject>
#include <QString>
#include <tinyasr.h>

QString assets();
class Engine : public QObject {
    Q_OBJECT
    tinyasr_models *models=nullptr;
    tinyasr_session *session=nullptr;
    QString fixed, draft, current;
    void events(const char *);
    void clear();
public:
    ~Engine() override;
public slots:
    void start(QString path, QString language);
    void decode(QString path);
    void push(QByteArray pcm);
    void finish();
    void cancel();
signals:
    void ready();
    void partial(QString);
    void done(QString);
    void failed(QString);
};
