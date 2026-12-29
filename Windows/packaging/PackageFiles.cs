using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;

// Both the offline installer and the signed updater publish complete files
// from a staging directory on the destination volume. Keep user data intact.
static class PackageFiles {
    static readonly string[] Required={
        "Choghok.exe","Choghok.Update.exe","Microsoft.Web.WebView2.Core.dll",
        "Microsoft.Web.WebView2.WinForms.dll","WebView2Loader.dll","NAudio.dll",
        "ui/index.html","ui/fa.tzf.pack","ui/tinyasr.wasm"
    };

    internal static void Install(Stream source,string root,string stage,Action<string> validate,IProgress<int> progress){
        // A null destination is the installer's read-only --verify mode.
        var work=root==null?null:Path.Combine(stage,Guid.NewGuid().ToString("N"));
        var files=new List<string>();
        var previous=new Stack<Action>();
        bool preserveBackup=false;
        try {
            using(var zip=new ZipArchive(source,ZipArchiveMode.Read,true)){
                long total=zip.Entries.Sum(item=>item.Length),written=0;
                if(total<=0 || total>256*1024*1024)throw new InvalidDataException();
                byte[] buffer=new byte[65536];
                int percent=0;
                foreach(var entry in zip.Entries){
                    var name=entry.FullName.Replace('\\','/');
                    if(entry.Name=="" || name=="portable.flag")continue;
                    if(!(name.StartsWith("ui/",StringComparison.Ordinal) || Array.IndexOf(Required,name)>=0 ||
                         name=="README.md" || name=="LICENSE"))throw new InvalidDataException();
                    if(name.Contains("..") || name.Contains(":"))throw new InvalidDataException();
                    var destination=work==null?null:Path.Combine(work,"new",name);
                    if(destination!=null)Directory.CreateDirectory(Path.GetDirectoryName(destination));
                    using(var input=entry.Open())
                    using(var output=destination==null?Stream.Null:new FileStream(destination,FileMode.CreateNew)){
                        int n;
                        while((n=input.Read(buffer,0,buffer.Length))>0){
                            output.Write(buffer,0,n);
                            written+=n;
                            int value=(int)(95*written/total);
                            if(progress!=null && value>percent){percent=value;progress.Report(value);}
                        }
                    }
                    files.Add(name);
                }
                foreach(var name in Required)if(!files.Contains(name))throw new InvalidDataException();
            }
            if(work==null)return;
            validate(Path.Combine(work,"new","Choghok.exe"));
            files.Remove("Choghok.exe");files.Add("Choghok.exe");
            foreach(string name in files){
                string fresh=Path.Combine(work,"new",name),path=Path.Combine(root,name),backup=Path.Combine(work,"old",name);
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
            if(!preserveBackup && work!=null && Directory.Exists(work))Directory.Delete(work,true);
        }
    }
}
