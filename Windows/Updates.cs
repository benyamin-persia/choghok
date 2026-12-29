using System;
using System.IO;
using System.Net.Http;
using System.Net.NetworkInformation;
using System.Diagnostics;
using System.Reflection;
using System.Security.Principal;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

partial class Choghok {
    readonly CancellationTokenSource updateStop=new CancellationTokenSource();
    static string updateFolder { get { return Path.Combine(root,".choghok-update"); } }
    string readyVersion;

    void NotifyUpdateReady(){
        if(readyVersion!=null)Send("updateReady",readyVersion);
    }

    async void StartUpdates(){
        if(test!=null || floating)return;
        var token=updateStop.Token;
        try {
            string version=await Task.Run(()=>StageUpdate(token),token);
            if(version==null || token.IsCancellationRequested || IsDisposed)return;
            readyVersion=version;
            NotifyUpdateReady();
            if(tray!=null)tray.ShowBalloonTip(5000,"Choghok "+version,
                "نصب خودکار هنگام خروج از برنامه\nUpdates automatically when you exit.",ToolTipIcon.Info);
        }catch(Exception){ /* Optional updates must never interrupt offline work. */ }
    }
    static async Task<string> StageUpdate(CancellationToken token) {
        // Never elevate, update a development build or change the installation type.
        string installed=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Choghok");
        if(!File.Exists(Path.Combine(root,"portable.flag")) &&
           !String.Equals(root.TrimEnd('\\'),installed,StringComparison.OrdinalIgnoreCase))return null;
        if(new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator)
            || !NetworkInterface.GetIsNetworkAvailable())return null;
        // The framework compiler otherwise defaults to older protocols that GitHub refuses.
        System.Net.ServicePointManager.SecurityProtocol=System.Net.SecurityProtocolType.Tls12;
        using(var http=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false})){
            http.DefaultRequestHeaders.UserAgent.ParseAdd("Choghok-Windows");
            http.MaxResponseContentBufferSize=4096;
            string json;
            using(var deadline=CancellationTokenSource.CreateLinkedTokenSource(token)){
                deadline.CancelAfter(8000);
                using(var response=await http.GetAsync("https://choghok.fun/updates.json",deadline.Token))
                    json=await response.EnsureSuccessStatusCode().Content.ReadAsStringAsync();
            }
            var manifest=UpdateManifest.Read(json,typeof(Choghok).Assembly.GetName().Version);
            if(manifest==null)return null;
            var dir=Directory.CreateDirectory(updateFolder);
            if((dir.Attributes & FileAttributes.ReparsePoint)!=0)return null;
            var archive=Path.Combine(updateFolder,"package.zip");
            bool cached=false;
            if(File.Exists(archive))using(var stream=File.OpenRead(archive))cached=manifest.Matches(stream);
            if(!cached){
                var temp=archive+".part";
                try{
                    await DownloadPackage(http,manifest,temp,token);
                    if(File.Exists(archive))File.Replace(temp,archive,null);else File.Move(temp,archive);
                }finally{if(File.Exists(temp))File.Delete(temp);}
            }
            token.ThrowIfCancellationRequested();
            File.WriteAllText(Path.Combine(updateFolder,"release.json"),json);
            return manifest.version;
        }
    }
    static async Task DownloadPackage(HttpClient http,UpdateManifest manifest,string path,CancellationToken token) {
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
                        while((n=await input.ReadAsync(buffer,0,buffer.Length,timeout.Token))>0){
                            if(file.Length+n>manifest.size)throw new InvalidDataException();
                            await file.WriteAsync(buffer,0,n,timeout.Token);
                        }
                        if(!manifest.Matches(file))throw new InvalidDataException();
                    }
                    return;
                }
            }
            throw new InvalidDataException();
        }
    }
    void FinishUpdates(CloseReason reason){
        updateStop.Cancel();
        if(readyVersion==null || reason!=CloseReason.UserClosing)return;
        try{
            var file=Path.Combine(updateFolder,"Apply.exe");
            File.Copy(Path.Combine(root,"Choghok.Update.exe"),file,true);
            Process.Start(new ProcessStartInfo(file,Process.GetCurrentProcess().Id.ToString()){
                WorkingDirectory=updateFolder,UseShellExecute=false,CreateNoWindow=true
            });
        }catch(Exception){ /* Keep the current installation and retry next launch. */ }
    }
}
