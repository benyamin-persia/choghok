package ir.choghokvoice.app;
import android.media.*;
import android.net.Uri;
import android.util.Base64;
import java.io.IOException;
import java.nio.*;
final class Decoder {
    static void decode(MainActivity owner, Uri u)throws Exception{
        MediaExtractor ex=new MediaExtractor();
        MediaCodec codec=null;
        try{
            ex.setDataSource(owner,u,null);
            int i=0;
            while(i<ex.getTrackCount()&&!ex.getTrackFormat(i).getString("mime").startsWith("audio/"))i++;
            if(i==ex.getTrackCount())throw new IOException();
            ex.selectTrack(i);
            MediaFormat fmt=ex.getTrackFormat(i);
            codec=MediaCodec.createDecoderByType(fmt.getString("mime"));
            codec.configure(fmt,null,null,0);codec.start();
            MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();
            ByteBuffer out=ByteBuffer.allocate(32000).order(ByteOrder.LITTLE_ENDIAN);
            boolean eos=false;
            long phase=0,sum=0;
            int count=0;
            while(!Thread.currentThread().isInterrupted()){
                if(!eos){
                    int k=codec.dequeueInputBuffer(10000);
                    if(k>=0){
                        int n=ex.readSampleData(codec.getInputBuffer(k),0);
                        eos=n<0;
                        codec.queueInputBuffer(k,0,Math.max(n,0),eos?0:ex.getSampleTime(),eos?4:0);
                        if(!eos)ex.advance();
                    }
                }
                int k=codec.dequeueOutputBuffer(info,10000);
                if(k<0)continue;
                MediaFormat f=codec.getOutputFormat(k);
                int rate=f.getInteger("sample-rate"),channels=f.getInteger("channel-count");
                boolean fp=f.containsKey("pcm-encoding")&&f.getInteger("pcm-encoding")==AudioFormat.ENCODING_PCM_FLOAT;
                ByteBuffer b=codec.getOutputBuffer(k).order(ByteOrder.LITTLE_ENDIAN);
                while(b.remaining()>=channels*(fp?4:2)){
                    int v=0;
                    for(int c=0;c<channels;c++)v+=fp?(int)(32767*Math.max(-1,Math.min(1,b.getFloat()))):b.getShort();
                    sum+=v/channels;count++;phase+=16000;
                    while(phase>=rate){
                        out.putShort((short)(sum/count));phase-=rate;
                        if(!out.hasRemaining()){owner.emit(Base64.encodeToString(out.array(),Base64.NO_WRAP));out.clear();}
                    }
                    if(phase<16000){sum=0;count=0;}
                }
                codec.releaseOutputBuffer(k,false);
                if((info.flags&MediaCodec.BUFFER_FLAG_END_OF_STREAM)!=0)break;
            }
            if(out.position()>0)owner.emit(Base64.encodeToString(out.array(),0,out.position(),Base64.NO_WRAP));
        }finally{ex.release();if(codec!=null)codec.release();}
    }

}
