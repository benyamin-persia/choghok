using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;

// Runs from a private staging directory after the application has exited.
// The caller supplies only its PID, never a URL, target path or executable.
class Apply {
    static readonly string[] Required={
        "Choghok.exe","Choghok.Update.exe","Microsoft.Web.WebView2.Core.dll",
        "Microsoft.Web.WebView2.WinForms.dll","WebView2Loader.dll","NAudio.dll",
        "ui/index.html","ui/fa.tzf.pack","ui/tinyasr.wasm"
    };
    static int Main(string[] args){
        try{
            int pid;
            if(args.Length!=1 || !Int32.TryParse(args[0],out pid))return 1;
            var stage=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
            if(stage.Name!=".choghok-update" || (stage.Attributes&FileAttributes.ReparsePoint)!=0)return 1;
            try{using(var parent=Process.GetProcessById(pid))if(!parent.WaitForExit(30000))return 1;}
            catch(ArgumentException){} // Parent already exited.
            using(var mutex=new Mutex(false,"Local\\ChoghokDesktop")){
                try{if(!mutex.WaitOne(10000))return 1;}catch(AbandonedMutexException){}
                try{Install(stage.Parent.FullName,stage.FullName);}
                finally{mutex.ReleaseMutex();}
            }
            return 0;
        }catch(Exception){return 1;}
    }
    static void Install(string root,string stage){
        var exe=Path.Combine(root,"Choghok.exe");
        var current=AssemblyName.GetAssemblyName(exe).Version;
        string metadata=Path.Combine(stage,"release.json"),archive=Path.Combine(stage,"package.zip");
        var release=UpdateManifest.Read(File.ReadAllText(metadata),current);
        if(release==null)throw new InvalidDataException();
        var work=Path.Combine(stage,Guid.NewGuid().ToString("N"));
        var files=new List<string>();
        var previous=new Stack<Action>();
        bool preserveBackup=false;
        try {
            using(var source=File.OpenRead(archive)){
                if(!release.Matches(source))throw new InvalidDataException();
                using(var zip=new ZipArchive(source,ZipArchiveMode.Read)){
                    long total=0;
                    foreach(var entry in zip.Entries){
                        var name=entry.FullName.Replace('\\','/');
                        if(entry.Name=="" || name=="portable.flag")continue;
                        if(!(name.StartsWith("ui/",StringComparison.Ordinal) || Array.IndexOf(Required,name)>=0 ||
                             name=="README.md" || name=="LICENSE"))throw new InvalidDataException();
                        if(name.Contains("..") || name.Contains(":") || (total+=entry.Length)>256*1024*1024)
                            throw new InvalidDataException();
                        var destination=Path.Combine(work,"new",name);
                        Directory.CreateDirectory(Path.GetDirectoryName(destination));
                        using(var input=entry.Open())using(var output=new FileStream(destination,FileMode.CreateNew))input.CopyTo(output);
                        files.Add(name);
                    }
                }
            }
            foreach(var name in Required)if(!files.Contains(name))throw new InvalidDataException();
            var target=AssemblyName.GetAssemblyName(Path.Combine(work,"new","Choghok.exe")).Version;
            if(target<=current || target.ToString(3)!=release.version)throw new InvalidDataException();
            // Commit the main executable last. Never replace Data, portable.flag or user files.
            files.Remove("Choghok.exe");files.Add("Choghok.exe");
            foreach(string name in files){
                string fresh=Path.Combine(work,"new",name),path=Path.Combine(root,name);
                string backup=Path.Combine(work,"old",name);
                for(var dir=Directory.CreateDirectory(Path.GetDirectoryName(path));dir!=null && !String.Equals(dir.FullName,root,StringComparison.OrdinalIgnoreCase);dir=dir.Parent)
                    if((dir.Attributes&FileAttributes.ReparsePoint)!=0)throw new InvalidDataException();
                if(File.Exists(path)){
                    Directory.CreateDirectory(Path.GetDirectoryName(backup));
                    File.Replace(fresh,path,backup);
                    previous.Push(()=>File.Replace(backup,path,null));
                }else{
                    File.Move(fresh,path);
                    previous.Push(()=>File.Delete(path));
                }
            }
        }catch{
            while(previous.Count>0){
                try{previous.Pop()();}catch{preserveBackup=true;}
            }
            throw;
        }finally{
            if(!preserveBackup && Directory.Exists(work))Directory.Delete(work,true);
        }
        File.Delete(archive);File.Delete(metadata);
    }
}
