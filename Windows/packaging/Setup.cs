using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;
using System.Diagnostics;
class Setup {
 [STAThread] static int Main(string[] args){
  bool verify=args.Length==1 && args[0]=="--verify";
  try{
   var folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Choghok");
   if(!verify && MessageBox.Show("نصب چُغُک برای کاربر فعلی و افزودن به منوی شروع؟\n\n"+folder,"Choghok",MessageBoxButtons.OKCancel)!=DialogResult.OK)return 0;
   using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload"))
   using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
    if(zip.GetEntry("Choghok.exe")==null||zip.GetEntry("ui/fa.tzf.pack")==null)throw new InvalidDataException();
    foreach(var entry in zip.Entries){
     var target=Path.GetFullPath(Path.Combine(folder,entry.FullName));
     if(!target.StartsWith(folder+"\\",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
     if(entry.Name=="")continue;
     if(!verify)Directory.CreateDirectory(Path.GetDirectoryName(target));
     using(var source=entry.Open())using(var dst=verify?Stream.Null:File.Create(target))source.CopyTo(dst);
    }
   }
   if(verify)return 0;
   dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
   dynamic link=shell.CreateShortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"چُغُک - Choghok.lnk"));
   link.TargetPath=Path.Combine(folder,"Choghok.exe");link.WorkingDirectory=folder;link.Save();
   Process.Start(Path.Combine(folder,"Choghok.exe"));
   return 0;
  }catch(Exception ex){if(!verify)MessageBox.Show(ex.Message,"Choghok");return 1;}
 }
}
