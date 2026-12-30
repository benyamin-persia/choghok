#pragma once
#include <QObject>
#include <QTimer>
#include <pulse/pulseaudio.h>

class Microphone : public QObject {
    Q_OBJECT
    pa_mainloop *loop=nullptr;
    pa_context *context=nullptr;
    pa_stream *stream=nullptr;
    QTimer timer;
    bool closed=false;
    static void state(pa_context*,void*);
    static void streamState(pa_stream*,void*);
    static void read(pa_stream*,size_t,void*);
    void fail();
public:
    using QObject::QObject;
    ~Microphone()override;
    void start();
    void stop();
signals:
    void listening();
    void audio(QByteArray);
    void failed(QString);
};
