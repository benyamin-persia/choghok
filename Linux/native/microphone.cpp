#include "microphone.h"

void Microphone::fail(){
    if(closed)return;
    closed=true;
    timer.stop();
    // Do not free PulseAudio objects inside their own callbacks.
    QTimer::singleShot(0,this,[this]{emit failed("میکروفون در دسترس نیست. تنظیمات صدا و مجوز ضبط را بررسی کن.");});
}
void Microphone::read(pa_stream *s,size_t,void *user){
    auto self=static_cast<Microphone*>(user);
    const void *buf=nullptr;size_t n=0;
    if(pa_stream_peek(s,&buf,&n)<0){self->fail();return;}
    if(!n)return;
    QByteArray data=buf?QByteArray(static_cast<const char*>(buf),n):QByteArray(n,0);
    pa_stream_drop(s);
    if(!self->closed)emit self->audio(data);
}
void Microphone::streamState(pa_stream *s,void *user){
    auto self=static_cast<Microphone*>(user);
    auto st=pa_stream_get_state(s);
    if(st==PA_STREAM_READY)emit self->listening();
    else if(!PA_STREAM_IS_GOOD(st))self->fail();
}
void Microphone::state(pa_context *ctx,void *user){
    auto self=static_cast<Microphone*>(user);
    auto st=pa_context_get_state(ctx);
    if(!PA_CONTEXT_IS_GOOD(st)){self->fail();return;}
    if(st!=PA_CONTEXT_READY)return;
    pa_sample_spec spec{PA_SAMPLE_FLOAT32NE,16000,1};
    auto s=self->stream=pa_stream_new(ctx,"Voice typing",&spec,nullptr);
    if(!s){self->fail();return;}
    pa_stream_set_state_callback(s,streamState,self);
    pa_stream_set_read_callback(s,read,self);
    pa_buffer_attr attr{UINT32_MAX,UINT32_MAX,UINT32_MAX,UINT32_MAX,2560};
    if(pa_stream_connect_record(s,nullptr,&attr,PA_STREAM_ADJUST_LATENCY)<0)self->fail();
}
void Microphone::start(){
    loop=pa_mainloop_new();
    if(!loop){fail();return;}
    context=pa_context_new(pa_mainloop_get_api(loop),"Choghok");
    if(!context){fail();return;}
    pa_context_set_state_callback(context,state,this);
    if(pa_context_connect(context,nullptr,PA_CONTEXT_NOFLAGS,nullptr)<0){fail();return;}
    connect(&timer,&QTimer::timeout,this,[this]{
        for(int i=0;i<24&&!closed;++i){
            auto rc=pa_mainloop_iterate(loop,0,nullptr);
            if(rc<0)fail();
            if(rc<=0)break;
        }
    });
    timer.start(10);
}
void Microphone::stop(){
    closed=true;
    timer.stop();
    if(stream){
        pa_stream_set_read_callback(stream,nullptr,nullptr);
        pa_stream_set_state_callback(stream,nullptr,nullptr);
        pa_stream_disconnect(stream);pa_stream_unref(stream);stream=nullptr;
    }
    if(context){
        pa_context_set_state_callback(context,nullptr,nullptr);
        pa_context_disconnect(context);pa_context_unref(context);context=nullptr;
    }
    if(loop){pa_mainloop_free(loop);loop=nullptr;}
}
Microphone::~Microphone(){stop();}
