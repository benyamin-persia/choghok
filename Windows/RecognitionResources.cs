using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

internal static class RecognitionResources {
    [StructLayout(LayoutKind.Sequential)]
    struct MemoryStatus {
        public uint length, load;
        public ulong total, available, totalPage, availablePage, totalVirtual, availableVirtual, extended;
    }
    [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx(ref MemoryStatus status);
    [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);

    // Keep one logical processor free. Memory limits are conservative headroom
    // for the renderer, model decompression and other apps, not per-thread costs.
    internal static int Threads(int processors, double idleFraction, ulong availableMiB) {
        if(processors<2 || !(idleFraction>0 && idleFraction<=1))return 1;
        int cap=availableMiB<1536 ? 1 : availableMiB<3072 ? 2 : availableMiB<4096 ? 4 : 6;
        return Math.Max(1,Math.Min(cap,(int)(processors*idleFraction)-1));
    }
    internal static async Task<int> Sample() {
        long i,k,u,i2,k2,u2;
        if(!GetSystemTimes(out i,out k,out u))return 1;
        await Task.Delay(150);
        var memory=new MemoryStatus{length=(uint)Marshal.SizeOf(typeof(MemoryStatus))};
        if(!GetSystemTimes(out i2,out k2,out u2) || !GlobalMemoryStatusEx(ref memory))return 1;
        long total=(k2-k)+(u2-u); // kernel time includes idle
        return total<=0 ? 1 : Threads(Environment.ProcessorCount,(double)(i2-i)/total,memory.available>>20);
    }
}

partial class Choghok {
    const string LocalHeaders="Cache-Control: no-store\r\nCross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: require-corp\r\nCross-Origin-Resource-Policy: same-origin";
    // Virtual folder mappings cannot attach the isolation headers required by
    // shared WASM memory. Keep both documents and installed models same-origin.
    void ServeRecognitionAssets(CoreWebView2Environment env) {
        web.AddWebResourceRequestedFilter("https://choghok.local/*",CoreWebView2WebResourceContext.All);
        web.WebResourceRequested+=async (sender,e)=>{
            var path=new Uri(e.Request.Uri).AbsolutePath;
            if(path=="/threads"){
                var pending=e.GetDeferral();
                try{
                    int count=await RecognitionResources.Sample();
                    if(!IsDisposed)e.Response=env.CreateWebResourceResponse(
                        new MemoryStream(Encoding.ASCII.GetBytes(count.ToString())),200,"OK","Content-Type: text/plain\r\n"+LocalHeaders);
                }finally{pending.Complete();}
                return;
            }
            string file=null, mime="application/octet-stream";
            if(path.StartsWith("/models/",StringComparison.Ordinal) && path.EndsWith(".tzf.pack",StringComparison.Ordinal)){
                var key=path.Substring(8);
                key=key.Substring(0,key.Length-".tzf.pack".Length);
                if(packs.ContainsKey(key))file=Model(key);
            }else{
                var name=path.Substring(1);
                if(name.Length>0 && name.IndexOfAny(Path.GetInvalidFileNameChars())<0 && Path.GetFileName(name)==name){
                    switch(Path.GetExtension(name)){
                        case ".html":mime="text/html; charset=utf-8";break;
                        case ".js":mime="application/javascript; charset=utf-8";break;
                        case ".css":mime="text/css; charset=utf-8";break;
                        case ".svg":mime="image/svg+xml";break;
                        case ".webp":mime="image/webp";break;
                        case ".ttf":mime="font/ttf";break;
                        case ".wasm":mime="application/wasm";break;
                        case ".pack":break;
                        default:name=null;break;
                    }
                    if(name!=null)file=Path.Combine(ui,name);
                }
            }
            try{
                if(file!=null && File.Exists(file)){
                    e.Response=env.CreateWebResourceResponse(File.OpenRead(file),200,"OK","Content-Type: "+mime+"\r\n"+LocalHeaders);
                    return;
                }
            }catch(IOException){}catch(UnauthorizedAccessException){}
            e.Response=env.CreateWebResourceResponse(null,404,"Missing",LocalHeaders);
        };
    }
}
