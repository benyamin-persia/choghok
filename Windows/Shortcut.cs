using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

// Use the Unicode shell API for both the shortcut and target paths. The
// scripting host can turn Persian characters into '?' on some Windows locales.
static class Shortcut {
    [ComImport,Guid("00021401-0000-0000-C000-000000000046")]
    class ShellLink {}

    [ComImport,Guid("000214F9-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellLinkW {
        void GetPath([Out,MarshalAs(UnmanagedType.LPWStr)] StringBuilder path,int length,IntPtr data,uint flags);
        void GetIDList(out IntPtr id);
        void SetIDList(IntPtr id);
        void GetDescription(IntPtr text,int length);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)]string text);
        void GetWorkingDirectory(IntPtr text,int length);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)]string folder);
        void GetArguments([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder text,int length);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)]string args);
        void GetHotkey(out short key);
        void SetHotkey(short key);
        void GetShowCmd(out int show);
        void SetShowCmd(int show);
        void GetIconLocation(IntPtr path,int length,out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)]string path,int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)]string path,uint reserved);
        void Resolve(IntPtr window,uint flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)]string path);
    }

    internal static void Save(string path,string target,string args){
        var link=(IShellLinkW)new ShellLink();
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            link.SetPath(target);
            link.SetWorkingDirectory(Path.GetDirectoryName(target));
            link.SetArguments(args);
            ((IPersistFile)link).Save(path,true);
        }finally{Marshal.FinalReleaseComObject(link);}
    }
    internal static bool Matches(string path,string target,string args){
        if(!File.Exists(path))return false;
        var link=(IShellLinkW)new ShellLink();
        try{
            ((IPersistFile)link).Load(path,0);
            var exe=new StringBuilder(32768);
            var options=new StringBuilder(1024);
            link.GetPath(exe,exe.Capacity,IntPtr.Zero,4);
            link.GetArguments(options,options.Capacity);
            return String.Equals(exe.ToString(),target,StringComparison.OrdinalIgnoreCase)
                && options.ToString()==args;
        }finally{Marshal.FinalReleaseComObject(link);}
    }
}
