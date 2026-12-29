using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Threading;

// Runs from a private staging directory after the application has exited.
// The caller supplies only its PID, never a URL, target path or executable.
class Apply {
    static int Main(string[] args){
        try{
            int pid;
            if(args.Length!=1 || !Int32.TryParse(args[0],out pid))return 1;
            var stage=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
            if(stage.Name!=".choghok-update" || (stage.Attributes&FileAttributes.ReparsePoint)!=0)return 1;
            try{using(var parent=Process.GetProcessById(pid))if(!parent.WaitForExit(30000))return 1;}
            catch(ArgumentException){} // Parent already exited.
#if UPDATE_FIXTURE
            const string appMutex="Local\\ChoghokUpdateFixture";
#else
            const string appMutex="Local\\ChoghokDesktop";
#endif
            using(var mutex=new Mutex(false,appMutex)){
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
        using(var source=File.OpenRead(archive)){
            if(!release.Matches(source))throw new InvalidDataException();
            PackageFiles.Install(source,root,stage,path=>{
                var target=AssemblyName.GetAssemblyName(path).Version;
                if(target<=current || target.ToString(3)!=release.version)throw new InvalidDataException();
            },null);
        }
        File.Delete(archive);File.Delete(metadata);
    }
}
