using System;
using System.IO;
using System.Drawing;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using System.Runtime.InteropServices;
class Layout {
 [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [STAThread]static void Main(){
    SetProcessDPIAware();Application.EnableVisualStyles();
    var type=Assembly.LoadFrom("Choghok.exe").GetType("Choghok");
    var flags=BindingFlags.NonPublic|BindingFlags.Static;
    var path=Path.GetFullPath("LayoutData");
    type.GetField("data",flags).SetValue(null,path);
    var models=Directory.CreateDirectory(Path.Combine(path,"models"));
    type.GetField("models",flags).SetValue(null,models.FullName);
    var main=(Form)Activator.CreateInstance(type,BindingFlags.Instance|BindingFlags.NonPublic,null,new object[]{null},null);
    type.GetField("main",flags).SetValue(null,main);
    main.Shown+=async(o,e)=>{
      try{
        CoreWebView2 web=null;
        for(int i=0;i<120;i++){
          await Task.Delay(100);
          web=(CoreWebView2)type.GetField("web",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(main);
          if(web!=null && await web.ExecuteScriptAsync("typeof zoomText==='function'")=="true")break;
        }
        foreach(string name in new[]{"home","en","small","wide","languages","dialog"}){
          if(name=="home")await web.ExecuteScriptAsync("en=false;render();applyTheme(false)");
          if(name=="en")await web.ExecuteScriptAsync("en=true;render();applyTheme(true)");
          if(name=="small")main.ClientSize=new Size(555,860);
          if(name=="wide"){main.ClientSize=new Size(1185,920);await web.ExecuteScriptAsync("en=false;render();applyTheme(false)");}
          if(name=="languages")await web.ExecuteScriptAsync("openLanguages()");
          if(name=="dialog")await web.ExecuteScriptAsync("document.querySelector('dialog[open]').close();openFloat(true)");
          await Task.Delay(550);
          Console.WriteLine(name+" "+await web.ExecuteScriptAsync("[innerWidth,document.body.scrollWidth,innerHeight,document.body.scrollHeight,document.querySelector('#empty').getBoundingClientRect().height]"));
          using(var f=File.Create(name+".png"))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
        }
      }catch(Exception err){Console.WriteLine(err);Environment.ExitCode=1;}
      finally{main.Close();}
    };
    Application.Run(main);
 }
}
