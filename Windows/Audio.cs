using System;
using System.IO;
using System.Threading.Tasks;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;

sealed class Audio : IDisposable {
    IWaveIn capture;
    MediaFoundationReader reader;
    IWaveProvider pcm;
    BufferedWaveProvider queue;
    // One 40 ms recognizer frame per live read. Wake the pending read as
    // soon as a frame arrives instead of polling the WebView on a timer.
    const int FrameMs=40;
    readonly object gate=new object();
    TaskCompletionSource<bool> pending;
    volatile bool stopped, failed, disposed;
    public void Open(string path) {
        reader=new MediaFoundationReader(path,new MediaFoundationReader.MediaFoundationReaderSettings{SingleReaderObject=true});
        ConvertSource(reader);
    }
    void ConvertSource(IWaveProvider source) {
        ISampleProvider s=source.ToSampleProvider();
        if(s.WaveFormat.Channels==2)s=new StereoToMonoSampleProvider(s);
        if(s.WaveFormat.Channels!=1){
            var mix=new MultiplexingSampleProvider(new[]{s},1);
            mix.ConnectInputToOutput(0,0);
            s=mix;
        }
        if(s.WaveFormat.SampleRate!=16000)s=new WdlResamplingSampleProvider(s,16000);
        pcm=new SampleToWaveProvider16(s);
    }
    public void Record(bool system) {
        capture=system?(IWaveIn)new WasapiLoopbackCapture():new WaveInEvent{WaveFormat=new WaveFormat(16000,16,1),BufferMilliseconds=FrameMs};
        queue=new BufferedWaveProvider(capture.WaveFormat){BufferDuration=TimeSpan.FromSeconds(60),ReadFully=false};
        ConvertSource(queue);
        capture.DataAvailable+=(o,e)=>{
            try{queue.AddSamples(e.Buffer,0,e.BytesRecorded);}catch{failed=true;}
            WakeReader();
        };
        capture.RecordingStopped+=(o,e)=>{if(e.Exception!=null)failed=true;stopped=true;WakeReader();};
        capture.StartRecording();
    }
    public void Stop(){if(capture!=null)capture.StopRecording();}
    bool Ready(){
        return stopped || failed || disposed || queue.BufferedDuration.TotalMilliseconds>=FrameMs;
    }
    void WakeReader(){
        lock(gate){
            if(pending!=null && Ready()){pending.TrySetResult(true);pending=null;}
        }
    }
    public async Task<string> Next(){
        if(queue!=null){
            Task wait=null;
            lock(gate){
                if(!Ready()){
                    pending=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
                    wait=pending.Task;
                }
            }
            if(wait!=null)await wait;
        }
        if(disposed)return "end";
        if(failed)throw new IOException();
        var b=new byte[queue==null?64000:FrameMs*32];
        int n=pcm.Read(b,0,b.Length);
        if(n==0)return queue==null||stopped?"end":"";
        return Convert.ToBase64String(b,0,n);
    }
    public void Dispose(){disposed=true;WakeReader();if(capture!=null)capture.Dispose();if(reader!=null)reader.Dispose();}
}
