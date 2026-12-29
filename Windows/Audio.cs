using System;
using System.IO;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;

sealed class Audio : IDisposable {
    IWaveIn capture;
    MediaFoundationReader reader;
    IWaveProvider pcm;
    BufferedWaveProvider queue;
    volatile bool stopped, failed;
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
        capture=system?(IWaveIn)new WasapiLoopbackCapture():new WaveInEvent{WaveFormat=new WaveFormat(16000,16,1),BufferMilliseconds=60};
        queue=new BufferedWaveProvider(capture.WaveFormat){BufferDuration=TimeSpan.FromSeconds(60),ReadFully=false};
        ConvertSource(queue);
        capture.DataAvailable+=(o,e)=>{
            try{queue.AddSamples(e.Buffer,0,e.BytesRecorded);}catch{failed=true;}
        };
        capture.RecordingStopped+=(o,e)=>{if(e.Exception!=null)failed=true;stopped=true;};
        capture.StartRecording();
    }
    public void Stop(){if(capture!=null)capture.StopRecording();}
    public string Next(){
        if(failed)throw new IOException();
        if(queue!=null && !stopped && queue.BufferedDuration.TotalMilliseconds<100)return "";
        var b=new byte[queue==null?64000:3200];
        int n=pcm.Read(b,0,b.Length);
        if(n==0)return queue==null||stopped?"end":"";
        return Convert.ToBase64String(b,0,n);
    }
    public void Dispose(){if(capture!=null)capture.Dispose();if(reader!=null)reader.Dispose();}
}
