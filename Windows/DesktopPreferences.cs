using System;
using System.IO;

// Portable settings stay with the app. Only an explicit opt-in creates a
// Windows shortcut, which belongs to the current user and this executable.
sealed class DesktopPreferences {
    internal const string TrayArgument="--start-in-tray";
    readonly string shortcut, executable, closeFlag;
    internal DesktopPreferences(string data,string startupFolder,string exe){
        executable=exe;
        shortcut=String.IsNullOrEmpty(startupFolder)?null:Path.Combine(startupFolder,"Choghok.lnk");
        closeFlag=Path.Combine(data,"close-to-tray.flag");
    }
    internal bool CloseToTray {
        get {return File.Exists(closeFlag);}
        set {
            if(value)File.WriteAllText(closeFlag,"Keep Choghok in the tray when closing the window.");
            else File.Delete(closeFlag);
        }
    }
    internal bool StartsWithWindows {
        get {return Shortcut.Matches(shortcut,executable,TrayArgument);}
        set {
            if(shortcut==null)throw new DirectoryNotFoundException();
            if(value==StartsWithWindows)return;
            if(!value){File.Delete(shortcut);return;}
            // Don't overwrite a shortcut managed by the user or another app.
            if(File.Exists(shortcut))throw new IOException("Startup shortcut already exists.");
            Shortcut.Save(shortcut,executable,TrayArgument);
        }
    }
}
