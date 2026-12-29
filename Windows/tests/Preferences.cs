using System;
using System.IO;
using System.Reflection;

class PreferenceTests {
    static void Check(bool value,string message){
        if(!value)throw new Exception(message);
    }
    [STAThread] static void Main(string[] args){
        // No interaction with the user's real Startup folder or shortcuts.
        var parent=AppDomain.CurrentDomain.BaseDirectory;
        string temp=Path.Combine(parent,"shortcut-test-"+Guid.NewGuid().ToString("N"));
        string folder=Directory.CreateDirectory(Path.Combine(temp,"پوشه تست")).FullName;
        try{
            CheckPreferences(folder);
            if(args.Length==0){
                Console.WriteLine("Tray settings and legacy shortcut cleanup passed.");
                return;
            }
            var setup=Assembly.LoadFrom(args[0]).GetType("Setup");
            var methods=BindingFlags.NonPublic|BindingFlags.Static;
            var program=Path.Combine(folder,"Choghok.exe");
            setup.GetMethod("Extract",methods).Invoke(null,new object[]{folder,null});
            Check(File.Exists(program)&&!File.Exists(Path.Combine(folder,"portable.flag")),"Installed payload");
            string menu=Path.Combine(folder,"منوی شروع");
            var create=setup.GetMethod("AddShortcut",methods);
            create.Invoke(null,new object[]{menu,program});
            create.Invoke(null,new object[]{menu,program});
            Check(Shortcut.Matches(Path.Combine(menu,"Choghok.lnk"),program,""),"Start menu shortcut");
            string desktop=Path.Combine(folder,"Desktop");
            create.Invoke(null,new object[]{desktop,program});
            Check(Shortcut.Matches(Path.Combine(desktop,"Choghok.lnk"),program,""),"Desktop shortcut");
            string readme=Path.Combine(folder,"README.md");
            File.WriteAllText(readme,"previous");
            bool locked=false;
            using(var held=File.OpenRead(program)){
                try{setup.GetMethod("Extract",methods).Invoke(null,new object[]{folder,null});}
                catch(TargetInvocationException ex){if(!(ex.InnerException is IOException))throw;locked=true;}
            }
            Check(locked && File.ReadAllText(readme)=="previous","Restore old install on locked file");
            setup.GetMethod("Extract",methods).Invoke(null,new object[]{folder,null});
            Check(File.ReadAllText(readme)!="previous","Retry installation");
            Console.WriteLine("Installer, Unicode links and tray settings passed.");
        }finally{
            if(Path.GetFullPath(temp).StartsWith(parent,StringComparison.OrdinalIgnoreCase))Directory.Delete(temp,true);
        }
    }
    static void CheckPreferences(string folder){
        var startup=Path.Combine(folder,"Startup");
        var shortcut=Path.Combine(startup,"Choghok.lnk");
        foreach(string mode in new[]{"Installed","Portable"}){
            var data=Directory.CreateDirectory(Path.Combine(folder,mode)).FullName;
            var prefs=new DesktopPreferences(data);
            Check(!prefs.CloseToTray,"Defaults");
            prefs.CloseToTray=true;
            prefs=new DesktopPreferences(data);
            Check(prefs.CloseToTray,"Saved close action");
            prefs.CloseToTray=false;
            Check(!prefs.CloseToTray,"Disable close to tray");
        }
        var target=Path.Combine(folder,"target.txt");
        File.WriteAllText(target,"test");
        DesktopPreferences.RemoveLegacyStartup(startup,target);
        Check(!Directory.Exists(startup),"No new Startup folder");
        Shortcut.Save(shortcut,target,"--start-in-tray");
        DesktopPreferences.RemoveLegacyStartup(startup,Path.Combine(folder,"other.txt"));
        Check(File.Exists(shortcut),"Preserve another installation's shortcut");
        DesktopPreferences.RemoveLegacyStartup(startup,target);
        Check(!File.Exists(shortcut),"Remove the matching legacy link");
        Shortcut.Save(shortcut,target,"");
        DesktopPreferences.RemoveLegacyStartup(startup,target);
        Check(File.Exists(shortcut),"Preserve a manual link");
        File.WriteAllText(shortcut,"damaged link");
        DesktopPreferences.RemoveLegacyStartup(startup,target);
        Check(File.Exists(shortcut),"Do not remove an unreadable link");
    }
}
