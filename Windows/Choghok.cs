using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

partial class Choghok:Form {
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h,int id,uint mod,uint vk);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    static string root=AppDomain.CurrentDomain.BaseDirectory;
    static string ui=Path.Combine(root,"ui");
    static string data=File.Exists(Path.Combine(root,"portable.flag"))?Path.Combine(root,"Data"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Choghok");
    static string models=Path.Combine(data,"models");
    static string test;static bool panelTest,englishTest;
    static Choghok main,panel;
    static JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=32000000};
    static string catalog=File.ReadAllText(Path.Combine(ui,"languages.json"));
    static Dictionary<string,Pack> packs=json.Deserialize<Pack[]>(catalog).ToDictionary(p=>p.key);
    class Pack{public string key{get;set;}public int size{get;set;}public string hash{get;set;}}
    static string Model(string key){return Path.Combine(models,key+".tzf.pack");}
    static bool Installed(string key){return key=="fa" || File.Exists(Model(key)) && new FileInfo(Model(key)).Length==packs[key].size;}
    WebView2 view=new WebView2{Dock=DockStyle.Fill};
    CoreWebView2 web;
    Audio audio;
    NotifyIcon tray;
    DesktopPreferences preferences;
    bool exiting;
    string query;
    bool floating,hot,paste;
    CancellationTokenSource download;
    Queue<string> paths=new Queue<string>();
    [STAThread] static void Main(string[] args){
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        if(args.Length>=2&&args[0]=="--test"){
            panelTest=args.Length>2&&args[2]=="panel";englishTest=args.Length>2&&args[2]=="en";test=Path.GetFullPath(args[1]);data=Path.Combine(root,"TestData");models=Path.Combine(data,"models");
        }
        if(test==null){
            DesktopPreferences.RemoveLegacyStartup(Environment.GetFolderPath(Environment.SpecialFolder.Startup),Application.ExecutablePath);
            if(args.Length==1 && args[0]==DesktopPreferences.LegacyTrayArgument)return;
        }
        Directory.CreateDirectory(models);
        string instance="Local\\ChoghokDesktop"+(test==null?"":"Test");
        using(var mutex=new Mutex(false,instance))
        using(var open=new EventWaitHandle(false,EventResetMode.AutoReset,instance+".Open")){
            try{if(!mutex.WaitOne(0)){open.Set();return;}}catch(AbandonedMutexException){}
            main=new Choghok(null);
            var context=SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
            var listener=ThreadPool.RegisterWaitForSingleObject(open,(o,timeout)=>
                context.Post(_=>{if(!main.IsDisposed)main.Restore();},null),null,Timeout.Infinite,false);
            try{Application.Run(main);}finally{listener.Unregister(null);}
        }
    }
    int Px(int units){using(var g=Graphics.FromHwnd(IntPtr.Zero))return (int)(units*g.DpiX/96f);}
    // Match the WebView panel's CSS corners, including the area outside the child HWND.
    void ShapePanel(){
        int radius=Px(Height==Px(78)?26:20);
        int d=Math.Min(2*radius,Math.Min(Width,Height));
        if(d<=0)return;
        using(var path=new System.Drawing.Drawing2D.GraphicsPath()){
            path.AddArc(0,0,d,d,180,90);
            path.AddArc(Width-d,0,d,d,270,90);
            path.AddArc(Width-d,Height-d,d,d,0,90);
            path.AddArc(0,Height-d,d,d,90,90);
            path.CloseFigure();
            Region=new Region(path);
        }
    }
    Choghok(string options){
        query=options;floating=query!=null;
        Text="چُغُک  ·  Choghok";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=floating?Color.FromArgb(16,27,48):Color.FromArgb(241,245,255);
        view.DefaultBackgroundColor=BackColor;
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=floating?Size.Empty:new Size(420,560);
        ClientSize=new Size(Math.Min(Px(1010),Screen.PrimaryScreen.WorkingArea.Width-32),Math.Min(Px(710),Screen.PrimaryScreen.WorkingArea.Height-78));
        if(floating){
            if(test!=null)Opacity=0;
            FormBorderStyle=FormBorderStyle.None;TopMost=true;ShowInTaskbar=false;
            StartPosition=FormStartPosition.Manual;
            var area=Screen.FromPoint(Cursor.Position).WorkingArea;
            Bounds=new Rectangle(area.Left+(area.Width-Px(595))/2,area.Bottom-Px(126),Px(595),Px(78));
            SizeChanged+=(o,e)=>ShapePanel();
            ShapePanel();
        }else if(test==null){
            preferences=new DesktopPreferences(data);
            FormClosing+=(o,e)=>{
                if(e.CloseReason==CloseReason.UserClosing && updateDownload!=null){
                    e.Cancel=true;
                    return;
                }
                if(e.CloseReason==CloseReason.UserClosing && !exiting && tray!=null && preferences.CloseToTray){
                    e.Cancel=true;
                    Hide();
                }
            };
        }
        Controls.Add(view);
        if(!floating && test==null){
            var loading=new LoadingView(Icon,data);
            BackColor=view.DefaultBackgroundColor=loading.BackColor;
            Controls.Add(loading);
            loading.BringToFront();
            view.NavigationCompleted+=(o,e)=>{
                if(loading.IsDisposed || IsDisposed)return;
                loading.Dispose();
                view.BringToFront();
                if(!e.IsSuccess){Error(new IOException(e.WebErrorStatus.ToString()));ExitApp();}
            };
        }
        Shown+=Init;
        FormClosed+=(o,e)=>{
            updateTimer.Dispose();
            updateStop.Cancel();
            Clear();if(download!=null)download.Cancel();
            if(floating){panel=null;return;}
            if(panel!=null)panel.Close();
            if(tray!=null)tray.Dispose();
            UnregisterHotKey(Handle,1);UnregisterHotKey(Handle,2);UnregisterHotKey(Handle,3);
        };
    }
    protected override bool ShowWithoutActivation{get{return floating;}}
    void Restore(){
        Show();
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        Activate();
    }
    void ExitApp(){if(updateDownload==null){exiting=true;Close();}}
    async void Init(object sender,EventArgs args){
      try{
        var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"WebView"));
        await view.EnsureCoreWebView2Async(env);
        web=view.CoreWebView2;
        web.Settings.AreDevToolsEnabled=false;web.Settings.AreDefaultContextMenusEnabled=false;
        web.Settings.AreBrowserAcceleratorKeysEnabled=false;
        web.Settings.IsNonClientRegionSupportEnabled=true;
        web.SetVirtualHostNameToFolderMapping("choghok.local",ui,CoreWebView2HostResourceAccessKind.DenyCors);
        web.SetVirtualHostNameToFolderMapping("models.local",models,CoreWebView2HostResourceAccessKind.Allow);
        bool navigated=false;web.NavigationStarting+=(o,e)=>{if(navigated||!e.Uri.StartsWith("https://choghok.local/"))e.Cancel=true;else navigated=true;};
        web.NewWindowRequested+=(o,e)=>e.Handled=true;
        web.WebMessageReceived+=(o,e)=>{if(!IsDisposed)BeginInvoke(new Action(()=>Message(e)));};
        if(!floating && test==null){
            hot=RegisterHotKey(Handle,1,0x4003,32);paste=RegisterHotKey(Handle,2,0x4003,86);
            tray=new NotifyIcon{Icon=Icon,Text=Text,Visible=true,ContextMenuStrip=new ContextMenuStrip()};
            tray.ContextMenuStrip.Items.Add("چُغُک  ·  Open",null,(o,e)=>Restore());
            tray.ContextMenuStrip.Items.Add("ضبط  ·  Record / Stop",null,(o,e)=>Toggle());
            tray.ContextMenuStrip.Items.Add("خروج  ·  Exit",null,(o,e)=>ExitApp());
            if(RegisterHotKey(Handle,3,0x4003,68))tray.ContextMenuStrip.Items.Insert(2,new ToolStripMenuItem("تایپ مستقیم  ·  Dictate   Ctrl+Alt+D"){Enabled=false});
            tray.DoubleClick+=(o,e)=>Restore();
            Resize+=(o,e)=>{if(WindowState==FormWindowState.Minimized)Hide();};
        }
        var config=new {version=typeof(Choghok).Assembly.GetName().Version.ToString(3),catalog,installed=packs.Keys.Where(Installed).ToArray(),hot,paste,englishTest,testing=test!=null};
        await web.AddScriptToExecuteOnDocumentCreatedAsync("window.desktop="+json.Serialize(config));
        web.Navigate("https://choghok.local/"+(floating?"panel.html?"+query:"index.html"));
      }catch(Exception ex){Error(ex);ExitApp();}
    }
    void Clear(){if(audio!=null){audio.Dispose();audio=null;}}
    void Send(params object[] args){if(!IsDisposed&&web!=null)web.PostWebMessageAsJson(json.Serialize(args));}
    IntPtr insertTarget;
    string pendingInsert;
    void RequestInsert(){
        insertTarget=GetForegroundWindow();
        pendingInsert=Guid.NewGuid().ToString("N");
        Send("insert",pendingInsert);
    }
    void Toggle(){if(!UpdateLocked)(panel??this).Send("toggle");}
    protected override void WndProc(ref Message m){
        if(m.Msg==0x312 && !UpdateLocked){
            if(m.WParam.ToInt32()==1)Toggle();
            else if(m.WParam.ToInt32()==3)Dictate();
            else (panel??this).RequestInsert();
        }
        base.WndProc(ref m);
    }
    async Task Insert(string s,string request){
        if(request==null||request!=pendingInsert)return;
        pendingInsert=null;
        var target=insertTarget;
        if(target==IntPtr.Zero||target==main.Handle||panel!=null&&target==panel.Handle||String.IsNullOrWhiteSpace(s))return;
        for(int i=0;i<60;i++){
            if(IsDisposed||pendingInsert!=null||target!=GetForegroundWindow())return;
            if(new[]{17,18,86,16,91,92}.All(k=>GetAsyncKeyState(k)>=0)){
                if(UpdateLocked || target!=GetForegroundWindow())return;
                Clipboard.SetText(s);
                if(target!=GetForegroundWindow())return;
                keybd_event(17,0,0,UIntPtr.Zero);keybd_event(86,0,0,UIntPtr.Zero);
                keybd_event(86,0,2,UIntPtr.Zero);keybd_event(17,0,2,UIntPtr.Zero);
                return;
            }
            await Task.Delay(25);
        }
    }
    void Error(Exception ex){
        if(test!=null)File.AppendAllText(Path.Combine(data,"log.txt"),ex+"\r\n");
        else MessageBox.Show("عملیات انجام نشد\n"+ex.Message,"Choghok");
    }
    void NextFile(){
        Clear();
        while(paths.Count>0){
            var file=paths.Dequeue();
            try{
                audio=new Audio();audio.Open(file);
                Send("file",Path.GetFileName(file),paths.Count);return;
            }catch(Exception ex){if(test!=null)Error(ex);Clear();Send("skip",Path.GetFileName(file));}
        }
        Send("finished");
    }
    void DesktopSettings(string[] args){
        if(preferences==null)return;
        bool failed=false;
        try{
            if(args.Length==3 && args[1]=="closeToTray")preferences.CloseToTray=Boolean.Parse(args[2]);
        }catch(Exception){failed=true;}
        Send("preferences",preferences.CloseToTray,failed);
    }
    async void Message(CoreWebView2WebMessageReceivedEventArgs e){
      if(IsDisposed)return;
      try{
        var a=json.Deserialize<string[]>(e.WebMessageAsJson);
        if(UpdateLocked && a[0]!="cancelUpdate" && a[0]!="updateStatus")return;
        switch(a[0]){
        case "updateStatus":NotifyUpdateStatus();StartUpdates();break;
        case "checkUpdate":CheckForUpdates();break;
        case "downloadUpdate":if(a.Length==2)DownloadUpdate(a[1]);break;
        case "cancelUpdate":if(updateDownload!=null)updateDownload.Cancel();break;
        case "installUpdate":if(a.Length==2)InstallUpdate(a[1]);break;
        case "appearance":
            if(!floating && test==null){
                updateEnglish=a[1]=="true";
                var style=(a[1]=="true"?"en":"fa")+(a[2]=="true"?"-dark":"-light");
                try{
                    var file=Path.Combine(data,"window-style");
                    if(!File.Exists(file)||File.ReadAllText(file)!=style)File.WriteAllText(file,style);
                }catch(IOException){}catch(UnauthorizedAccessException){}
            }
            break;
        case "preferences":DesktopSettings(a);break;
        case "mic": Clear();audio=new Audio();if(test!=null)audio.Open(test);else audio.Record(floating&&a[1]=="true");Send("started");break;
        case "stop":if(audio!=null)audio.Stop();break;
        case "cancel":Clear();break;
        case "read":
            var current=audio;
            if(current!=null){
                var value=await current.Next();
                if(current==audio)Send("chunk",a[1],value);
            }
            break;
        case "pick":
            using(var d=new OpenFileDialog{Multiselect=true,Filter=(a[1]=="true"?"Video|*.mp4;*.mkv;*.webm;*.avi;*.mov;*.wmv":"Audio|*.mp3;*.wav;*.flac;*.aac;*.m4a;*.wma;*.ogg;*.opus")+"|All|*.*"}){
                if(d.ShowDialog(this)!=DialogResult.OK)return;
                paths=new Queue<string>(d.FileNames);
            }NextFile();break;
        case "drop":paths=new Queue<string>(e.AdditionalObjects.OfType<CoreWebView2File>().Select(f=>f.Path));NextFile();break;
        case "nextFile":NextFile();break;
        case "overlay":
            if(panel==null){
              panel=new Choghok("device="+a[1]+"&en="+a[2]+"&code="+Uri.EscapeDataString(a[3])+"&model="+Uri.EscapeDataString(a[4]));
              if(a.Length==6&&a[5]==dictation&&a[1]=="false"){panel.destination=destination;panel.control=control;}
              dictation=null;
              panel.Show();
            }else panel.Activate();break;
        case "resize":if(floating){int bottom=Bottom;Height=Px(a[1]=="2"?338:78);Top=Math.Max(Screen.FromControl(this).WorkingArea.Top,bottom-Height);}break;
        case "close":if(floating)Close();break;
        case "website":
            System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("https://choghok.fun/"){UseShellExecute=true});
            break;
        case "copy":Clipboard.SetText(a[1]);break;
        case "final":if(floating)await TypeFinal(a[1]);break;
        case "insert":await Insert(a[1],a[2]);break;
        case "share":
            sharingOrExporting=true;
            try{await Share(a[1],null);}catch{Send("shareFallback",a[1]);}
            finally{sharingOrExporting=false;}
            break;
        case "export":
            sharingOrExporting=true;
            try{await Export(a);}finally{sharingOrExporting=false;}
            break;
        case "model":if(packs.ContainsKey(a[1]))await Install(a[1],a[2]=="true");break;
        case "abort":if(download!=null)download.Cancel();break;
        case "test":if(test!=null){if(panelTest){panel=new Choghok("device=false&en=false&code=fa&model=fa");panel.Show();break;}try{await Share(null,test);File.AppendAllText(Path.Combine(data,"log.txt"),"Share initialized\n");}catch(Exception err){Error(err);}paths=new Queue<string>(new[]{test,test});NextFile();}break;
        case "panelResult":if(test!=null){File.AppendAllText(Path.Combine(data,"log.txt"),"LIVE "+a[1]+"\n");main.Close();}break;
        case "report":if(test!=null){File.AppendAllText(Path.Combine(data,"log.txt"),a[1]+"\r\n");if(a[1]=="done"){using(var f=File.Create(Path.Combine(data,"preview.png")))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);if(englishTest)Close();else{panel=new Choghok("device=false&en=false&code=fa&model=fa");panel.Show();}}}break;
        }
      }catch(Exception ex){Clear();Send("error");if(test!=null)Error(ex);}
    }
}
