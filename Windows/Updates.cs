using System;
using System.IO;
using System.Net.Http;
using System.Net.NetworkInformation;
using System.Diagnostics;
using System.Security.Principal;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

partial class Choghok {
    readonly CancellationTokenSource updateStop=new CancellationTokenSource();
    static string updateFolder { get { return Path.Combine(root,".choghok-update"); } }
    readonly System.Windows.Forms.Timer updateTimer=new System.Windows.Forms.Timer{Interval=30*60*1000};
    string updateState="idle",offerJson;
    UpdateManifest offer;
    struct UpdateProgress {
        public long Bytes,BytesPerSecond;
    }
    UpdateProgress updateProgress;
    bool updateEnglish,sharingOrExporting;
    CancellationTokenSource updateDownload;
    bool UpdateLocked { get { return updateDownload!=null || updateState=="installing"; } }

    void NotifyUpdateStatus(){
        int size=offer==null?0:offer.size;
        int percent=size==0?0:(int)(100L*updateProgress.Bytes/size);
        Send("updateState",updateState,offer==null?"":offer.version,percent,size,
            updateProgress.Bytes,updateProgress.BytesPerSecond);
    }
    void ReportUpdate(string state,UpdateProgress progress=default(UpdateProgress)){
        if(IsDisposed || updateStop.IsCancellationRequested)return;
        updateState=state;
        updateProgress=progress;
        NotifyUpdateStatus();
    }

    void StartUpdates(){
        if(test!=null || floating || updateTimer.Enabled)return;
        updateTimer.Tick+=(sender,e)=>CheckForUpdates();
        tray.BalloonTipClicked+=(sender,e)=>{Restore();Send("showUpdate");};
        updateTimer.Start();
        CheckForUpdates();
    }

    static HttpClient UpdateClient(){
        System.Net.ServicePointManager.SecurityProtocol=System.Net.SecurityProtocolType.Tls12;
        var http=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false});
        http.DefaultRequestHeaders.UserAgent.ParseAdd("Choghok-Windows");
        http.MaxResponseContentBufferSize=4096;
        return http;
    }

    async void CheckForUpdates(){
        if(test!=null || floating || UpdateLocked || updateStop.IsCancellationRequested ||
           updateState=="checking")return;
        bool staged=updateState=="ready";
        try{
            // Only the signed descriptor is fetched before the user opts in.
            string installed=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Choghok");
            if(!File.Exists(Path.Combine(root,"portable.flag")) &&
               !String.Equals(root.TrimEnd('\\'),installed,StringComparison.OrdinalIgnoreCase)){
                ReportUpdate("unsupported");return;
            }
            if(new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator)){
                ReportUpdate("elevated");return;
            }
            if(!staged)ReportUpdate("checking");
            if(!NetworkInterface.GetIsNetworkAvailable()){
                if(!staged)ReportUpdate("offline");
                return;
            }
            string json;
            using(var http=UpdateClient())
            using(var deadline=CancellationTokenSource.CreateLinkedTokenSource(updateStop.Token)){
                deadline.CancelAfter(10000);
                using(var response=await http.GetAsync("https://choghok.fun/updates.json",deadline.Token))
                    json=await response.EnsureSuccessStatusCode().Content.ReadAsStringAsync();
            }
            if(IsDisposed || UpdateLocked || updateStop.IsCancellationRequested)return;
            var next=UpdateManifest.Read(json,typeof(Choghok).Assembly.GetName().Version);
            // Keep a verified download available if the user postponed installation.
            if(staged && (next==null || new Version(next.version)<=new Version(offer.version)))return;
            offer=next;
            offerJson=json;
            if(offer==null){ReportUpdate("current");return;}
            ReportUpdate("available");
            if(tray!=null)tray.ShowBalloonTip(10000,"Choghok "+offer.version,
                updateEnglish?"An update is available. Download it now? Click to choose.":
                "نسخه جدید آماده است. دانلود شود؟ برای انتخاب کلیک کن.",ToolTipIcon.Info);
        }catch(Exception){
            if(!staged && updateState!="available")ReportUpdate("checkFailed");
        }
    }

    bool CanUpdate(string version){
        if(UpdateLocked || floating || test!=null || offer==null || version!=offer.version)return false;
        if(panel==null && audio==null && download==null && !sharingOrExporting)return true;
        Send("updateBusy");return false;
    }

    async void DownloadUpdate(string version){
        if((updateState!="available" && updateState!="downloadFailed") || !CanUpdate(version))return;
        var cancel=CancellationTokenSource.CreateLinkedTokenSource(updateStop.Token);
        updateDownload=cancel;
        pendingInsert=null;
        if(tray!=null)tray.ContextMenuStrip.Enabled=false;
        ReportUpdate("downloading");
        var result="downloadFailed";
        try{
            var progress=new Progress<UpdateProgress>(sample=>{
                if(updateDownload==cancel && !cancel.IsCancellationRequested)
                    ReportUpdate(sample.Bytes==offer.size?"verifying":"downloading",sample);
            });
            using(var http=UpdateClient())
                await Task.Run(()=>StageUpdate(http,offer,offerJson,cancel.Token,progress),cancel.Token);
            result="ready";
        }catch(Exception){
            if(cancel.IsCancellationRequested)result="available";
        }finally{
            updateDownload=null;
            cancel.Dispose();
            if(!IsDisposed && tray!=null)tray.ContextMenuStrip.Enabled=true;
            ReportUpdate(result,new UpdateProgress{Bytes=result=="ready"?offer.size:0});
        }
    }

    static async Task StageUpdate(HttpClient http,UpdateManifest manifest,string json,CancellationToken token,IProgress<UpdateProgress> progress){
        var dir=Directory.CreateDirectory(updateFolder);
        if((dir.Attributes & FileAttributes.ReparsePoint)!=0)throw new InvalidDataException();
        var archive=Path.Combine(updateFolder,"package.zip");
        bool cached=false;
        if(File.Exists(archive))using(var stream=File.OpenRead(archive))cached=manifest.Matches(stream);
        if(!cached){
            var temp=archive+".part";
            try{
                await DownloadPackage(http,manifest,temp,token,progress);
                token.ThrowIfCancellationRequested();
                if(File.Exists(archive))File.Replace(temp,archive,null);else File.Move(temp,archive);
            }finally{if(File.Exists(temp))File.Delete(temp);}
        }
        token.ThrowIfCancellationRequested();
        File.WriteAllText(Path.Combine(updateFolder,"release.json"),json);
    }
    static async Task DownloadPackage(HttpClient http,UpdateManifest manifest,string path,CancellationToken token,IProgress<UpdateProgress> progress) {
        var uri=new Uri("https://github.com/ohmydevops/choghok/releases/download/windows-v"+
            manifest.version+"/Choghok-Portable-x64.zip");
        using(var timeout=CancellationTokenSource.CreateLinkedTokenSource(token)){
            timeout.CancelAfter(TimeSpan.FromMinutes(15));
            for(int i=0;i<4;i++){
                using(var res=await http.GetAsync(uri,HttpCompletionOption.ResponseHeadersRead,timeout.Token)){
                    if((int)res.StatusCode>=300 && (int)res.StatusCode<400){
                        uri=new Uri(uri,res.Headers.Location);
                        if(uri.Scheme!="https" || (uri.Host!="github.com" && !uri.Host.EndsWith(".githubusercontent.com",StringComparison.OrdinalIgnoreCase)))throw new InvalidDataException();
                        continue;
                    }
                    using(var input=await res.EnsureSuccessStatusCode().Content.ReadAsStreamAsync())
                    using(var reg=timeout.Token.Register(()=>input.Dispose()))
                    using(var file=new FileStream(path,FileMode.Create,FileAccess.ReadWrite,FileShare.None)){
                        int n;var buffer=new byte[65536];
                        var sample=Stopwatch.StartNew();
                        long lastBytes=0;
                        double speed=0;
                        while((n=await input.ReadAsync(buffer,0,buffer.Length,timeout.Token))>0){
                            if(file.Length+n>manifest.size)throw new InvalidDataException();
                            await file.WriteAsync(buffer,0,n,timeout.Token);
                            long bytes=file.Length,elapsed=sample.ElapsedMilliseconds;
                            if(bytes==manifest.size){
                                progress.Report(new UpdateProgress{Bytes=bytes});
                            }else if(elapsed>=500){
                                // Smooth recent samples, dropping the old rate after a stall.
                                double rate=(bytes-lastBytes)*1000.0/elapsed;
                                speed=lastBytes==0 || elapsed>=2000?rate:(speed+rate)/2;
                                progress.Report(new UpdateProgress{Bytes=bytes,BytesPerSecond=(long)Math.Round(speed)});
                                lastBytes=bytes;
                                sample.Restart();
                            }
                        }
                        if(!manifest.Matches(file))throw new InvalidDataException();
                    }
                    return;
                }
            }
            throw new InvalidDataException();
        }
    }
    // Apply.exe waits for this process to terminate before replacing the installation.
    // Only the explicit Exit and install action starts it, never ordinary window closure.
    void InstallUpdate(string version){
        if(updateState!="ready" || !CanUpdate(version))return;
        try{
            var file=Path.Combine(updateFolder,"Apply.exe");
            File.Copy(Path.Combine(root,"Choghok.Update.exe"),file,true);
            Process.Start(new ProcessStartInfo(file,Process.GetCurrentProcess().Id.ToString()){
                WorkingDirectory=updateFolder,UseShellExecute=false,CreateNoWindow=true
            });
        }catch(Exception){Send("installFailed");return;}
        updateState="installing";
        ExitApp();
    }
}
