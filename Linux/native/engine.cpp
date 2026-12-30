#include "engine.h"
#include <QCoreApplication>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QThread>
#include <zlib.h>

QString assets(){
    return qEnvironmentVariable("CHOGHOK_DATA",QCoreApplication::applicationDirPath()+"/../share/choghok");
}

static QByteArray unpack(const QString &path){
    gzFile stream=gzopen(QFile::encodeName(path).constData(),"rb");
    if(!stream)return {};
    QByteArray data,block(65536,0);
    int n;
    while((n=gzread(stream,block.data(),block.size()))>0){
        data.append(block.constData(),n);
        if(data.size()>192*1024*1024){n=-1;break;}
    }
    if(gzclose(stream)!=Z_OK||n<0)return {};
    return data;
}

void Engine::clear(){
    if(session)tinyasr_session_free(session);
    session=nullptr;
    fixed.clear();draft.clear();
}
Engine::~Engine(){clear();if(models)tinyasr_free(models);}
void Engine::cancel(){clear();}
void Engine::start(QString path,QString language){
    clear();
    char error[512]={};
    if(current!=path||!models){
        if(models)tinyasr_free(models);
        models=nullptr;
        auto model=unpack(path);
        auto vad=unpack(assets()+"/silero_vad.onnx.pack");
        if(model.isEmpty()||vad.isEmpty()){emit failed("Model unavailable");return;}
        models=tinyasr_load(reinterpret_cast<const uint8_t*>(model.constData()),model.size(),
            reinterpret_cast<const uint8_t*>(vad.constData()),vad.size(),error,sizeof error);
        if(!models){emit failed(QString::fromUtf8(error));return;}
        current=path;
        tinyasr_set_threads(models,qBound(1,QThread::idealThreadCount(),4));
    }
    session=tinyasr_session_new(models,language.toUtf8().constData(),nullptr,1,0,error,sizeof error);
    if(!session){emit failed(QString::fromUtf8(error));return;}
    emit ready();
}

static QString words(const QJsonValue &items){
    QString out;
    for(auto item:items.toArray()){
        auto w=item.toObject();
        if(!w["join"].toBool())out+=' ';
        out+=w["text"].toString();
    }
    return out;
}
void Engine::events(const char *json){
    if(!json)return;
    for(auto item:QJsonDocument::fromJson(json).array()){
        auto e=item.toObject();
        auto type=e["type"].toString();
        if(type=="partial")draft=words(e["open"])+words(e["tail"]);
        if(type=="commit"){fixed+=words(e["words"]);draft.clear();}
        if(type=="replace"){fixed=words(e["words"]);draft.clear();}
    }
}
void Engine::push(QByteArray bytes){
    if(!session||bytes.isEmpty())return;
    const auto *pcm=reinterpret_cast<const float*>(bytes.constData());
    auto old=fixed+draft;
    events(tinyasr_session_push(session,pcm,bytes.size()/sizeof(float)));
    if(old!=fixed+draft)emit partial((fixed+draft).trimmed());
}
void Engine::finish(){
    if(!session)return;
    events(tinyasr_session_finish(session));
    auto result=(fixed+draft).trimmed();
    clear();
    emit done(result);
}
#include <sndfile.h>
#include <samplerate.h>
#include <memory>

void Engine::decode(QString path){
    if(!session)return;
    SF_INFO spec{};
    std::unique_ptr<SNDFILE,decltype(&sf_close)> audio(
        sf_open(QFile::encodeName(path).constData(),SFM_READ,&spec),sf_close);
    if(!audio||spec.channels<1||spec.channels>32||spec.samplerate<1000||spec.samplerate>384000){
        clear();emit failed("فرمت فایل پشتیبانی نمی‌شود");return;
    }
    int error=0;
    std::unique_ptr<SRC_STATE,decltype(&src_delete)> converter(src_new(SRC_SINC_FASTEST,1,&error),src_delete);
    if(!converter){clear();emit failed("تبدیل نرخ نمونه‌برداری ممکن نیست");return;}
    constexpr int frames=8192;
    QVector<float> in(frames*spec.channels),mono(frames),out(frames*16+2048);
    while(!QThread::currentThread()->isInterruptionRequested()){
        const auto count=sf_readf_float(audio.get(),in.data(),frames);
        if(sf_error(audio.get())!=SF_ERR_NO_ERROR){clear();emit failed("خواندن فایل کامل نشد");return;}
        for(int i=0;i<count;i++){
            float sum=0;
            for(int j=0;j<spec.channels;j++)sum+=in[i*spec.channels+j];
            mono[i]=sum/spec.channels;
        }
        SRC_DATA data{};
        data.data_in=mono.constData();data.input_frames=count;
        data.data_out=out.data();data.output_frames=out.size();
        data.src_ratio=16000.0/spec.samplerate;data.end_of_input=count<frames;
        if(src_process(converter.get(),&data)||data.input_frames_used!=count){
            clear();emit failed("تبدیل صدا ممکن نیست");return;
        }
        push(QByteArray::fromRawData(reinterpret_cast<const char*>(out.constData()),data.output_frames_gen*sizeof(float)));
        if(data.end_of_input){finish();return;}
    }
    clear();
}
