using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using NAudio.Wave;
using Microsoft.Web.WebView2.Core;

class Devices {


 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 static Type app;
 static Form main,editor;
 static TextBox box;
 static string sample;
 static object Get(object form,string key){return app.GetField(key,BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static).GetValue(form);}
 static Form Panel{get{return (Form)Get(null,"panel");}}
 static void Log(string message){File.AppendAllText("devices.log",DateTime.Now.ToString("HH:mm:ss")+" "+message+"\n");}
 static async Task<string> Js(Form f,string expr){
   if(f==null)return "";
   var web=(CoreWebView2)Get(f,"web");
   return web==null?"":await web.ExecuteScriptAsync(expr);
 }
 static async Task Wait(Func<Task<bool>> check,int limit=120){
   for(int i=0;i<limit;i++){if(await check())return;await Task.Delay(100);}
   throw new Exception("timeout");
 }
 static async Task Stats(Form f){
    await Js(f,@"window.stats=[0,0];const oldPull=pull;pull=()=>{const s=oldPull();if(s&&s!=='end'){const a=new Int16Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);stats[0]+=a.length;for(const v of a)stats[1]=Math.max(stats[1],Math.abs(v))}return s};Panel.next=App.next=pull");
 }
 static async Task MainMic(){
   await Stats(main);
   await Js(main,"document.getElementById('mic').click()");
   await Task.Delay(3300);
   Log("main [active,samples,peak] "+await Js(main,"[live,...stats]"));
   await Js(main,"if(live)stopped()");
   await Wait(async()=>await Js(main,"!busy")=="true",300);
   Log("main stopped");
 }
 static async Task Mic(){
   Log("waiting for mic hotkey");await Wait(async()=>await Js(Panel,"active")=="true",650);
   await Stats(Panel);
   await Task.Delay(1500);
   Log("shortcut mic started "+await Js(Panel,"[active,...stats]"));

   await Wait(async()=>await Js(Panel,"done")=="true",200);
   Log("shortcut stopped "+await Js(Panel,"[done,...stats]"));
 }
 static async Task SystemAudio(){
   Log("system audio");
   await Js(main,"$('captions').click();$('floatStart').click()");
   await Wait(async()=>await Js(Panel,"active&&device")=="true",80);
   await Stats(Panel);
   using(var source=new AudioFileReader(sample))using(var player=new WaveOutEvent()){
     source.Volume=0.32f;player.Init(source);player.Play();
     await Task.Delay(6200);player.Stop();
   }
   await Task.Delay(350);
   Log("system before stop "+await Js(Panel,"[active,...stats]"));
   await Js(Panel,"$('quickStop').click()");
   await Wait(async()=>await Js(Panel,"done")=="true",600);
   Log("system result [samples,peak,length,expected Persian] "+await Js(Panel,"[...stats,transcript.length,/سند|اطلاعات|اختلاف|اساس/.test(transcript)]"));
 }
 static async Task Paste(){
    Log("paste");
    var prior=Clipboard.GetDataObject();
    string token="چُغُک "+Guid.NewGuid().ToString("N").Substring(0,6);
    await Js(main,"out.value='"+token+"';counts()");
    try{
      editor.Show();box.Focus();await Wait(()=>Task.FromResult(box.Text==token),650);
      await Task.Delay(1200);
      Log("shortcut insert exact="+(box.Text==token));
    }finally{
      if(Clipboard.GetText()==token){if(prior==null)Clipboard.Clear();else Clipboard.SetDataObject(prior,true);}
    }
 }
 static async void Run(object o,EventArgs e){
   try{
     await Wait(async()=>await Js(main,"typeof App==='object'")=="true");
     Log("registered mic="+Get(main,"hot")+" insert="+Get(main,"paste"));
     foreach(var operation in new Func<Task>[]{Paste,Mic,MainMic,SystemAudio}){
       try{await operation();}catch(Exception ex){Log(ex.Message);}
       if(Panel!=null)Panel.Close();
       await Task.Delay(300);
     }
   }catch(Exception ex){Log(ex.Message);}
   finally{Log("finished");editor.Close();main.Close();}
 }
 [STAThread] static void Main(string[] args){
    SetProcessDPIAware();Application.EnableVisualStyles();
    sample=Path.GetFullPath(args[0]);
    app=Assembly.LoadFrom(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Choghok.exe")).GetType("Choghok");
    Directory.CreateDirectory((string)Get(null,"models"));
    main=(Form)Activator.CreateInstance(app,BindingFlags.Instance|BindingFlags.NonPublic,null,new object[]{null},null);
    app.GetField("main",BindingFlags.NonPublic|BindingFlags.Static).SetValue(null,main);
    editor=new Form{Text="Choghok • آزمایش میانبر",Width=420,Height=110};
    editor.Controls.Add(box=new TextBox{Dock=DockStyle.Fill,Multiline=true});
    main.Shown+=Run;
    Application.Run(main);
 }
}
