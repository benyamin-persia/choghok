using System;
using System.IO;

sealed class DesktopPreferences {
    internal const string LegacyTrayArgument="--start-in-tray";
    readonly string closeFlag;
    internal DesktopPreferences(string data){
        closeFlag=Path.Combine(data,"close-to-tray.flag");
    }
    internal bool CloseToTray {
        get {return File.Exists(closeFlag);}
        set {
            if(value)File.WriteAllText(closeFlag,"Keep Choghok in the tray when closing the window.");
            else File.Delete(closeFlag);
        }
    }
    // Retire only this installation's old opt-in link. A damaged or locked
    // shortcut must not prevent a normal, user-initiated launch.
    internal static void RemoveLegacyStartup(string folder,string executable){
        if(String.IsNullOrEmpty(folder))return;
        var link=Path.Combine(folder,"Choghok.lnk");
        try{
            if(Shortcut.Matches(link,executable,LegacyTrayArgument))File.Delete(link);
        }catch(IOException){}catch(UnauthorizedAccessException){}catch(System.Runtime.InteropServices.COMException){}
    }
}
