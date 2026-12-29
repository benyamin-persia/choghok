using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Xml.Linq;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

partial class Choghok {
    async Task Install(string key,bool local){
        if(download!=null)return;
        var spec=packs[key];
        string tmp=Model(key)+".part",result="network";
        download=new CancellationTokenSource();
        var token=download.Token;
        try{
            string[] sources={"https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b/models/"+key+".tzf.gz","https://dkaraush.github.io/tinyasr/models/"+key+".tzf.gz"};
            if(local)using(var d=new OpenFileDialog{Filter="TinyASR|*.gz;*.pack|All|*.*"}){
                if(d.ShowDialog(this)!=DialogResult.OK){result="cancelled";return;}
                sources=new[]{d.FileName};
            }
            using(var http=new HttpClient()){
             foreach(var url in sources){
              try{
                Send("transfer","checking",url==sources[0]?0:1);
                using(var res=local?null:await http.GetAsync(url,HttpCompletionOption.ResponseHeadersRead,token))
                using(var input=local?File.OpenRead(url):await res.EnsureSuccessStatusCode().Content.ReadAsStreamAsync())
                using(var reg=token.Register(()=>input.Dispose())){
                    int total=0,progress=-1;
                    byte[] buf=new byte[65536];
                    using(var file=File.Create(tmp)){
                        int n;
                        while((n=await input.ReadAsync(buf,0,buf.Length,token))>0){
                            total+=n;if(total>spec.size)break;
                            await file.WriteAsync(buf,0,n,token);
                            int p=(int)(100L*total/spec.size);
                            if(p!=progress)Send("transfer","transfer",progress=p);
                        }
                    }
                    token.ThrowIfCancellationRequested();
                    using(var hash=SHA256.Create())using(var file=File.OpenRead(tmp)){
                        if(total!=spec.size||BitConverter.ToString(hash.ComputeHash(file)).Replace("-","").ToLowerInvariant()!=spec.hash){result="invalid";continue;}
                    }
                    if(File.Exists(Model(key)))File.Replace(tmp,Model(key),null);else File.Move(tmp,Model(key));
                    result="done";break;
                }
              }catch(Exception){if(token.IsCancellationRequested)break;result=local?"invalid":"network";}
             }
            }
        }finally{
            download.Dispose();download=null;
            if(File.Exists(tmp))File.Delete(tmp);
            Send("transfer",token.IsCancellationRequested?"cancelled":result,0,key);
        }
    }
    static void Entry(ZipArchive z,string name,string content){
        using(var writer=new StreamWriter(z.CreateEntry(name).Open()))writer.Write(content);
    }
    static void Word(string path,string text){
        XNamespace w="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
        var body=new XElement(w+"body");
        foreach(string line in text.Split('\n')){
            bool rtl=System.Text.RegularExpressions.Regex.IsMatch(line,@"[\u0590-\u08ff]");
            body.Add(new XElement(w+"p",new XElement(w+"pPr",rtl?new XElement(w+"bidi"):null),
                new XElement(w+"r",new XElement(w+"rPr",new XElement(w+"rFonts",new XAttribute(w+"cs","Tahoma"))),
                new XElement(w+"t",new XAttribute(XNamespace.Xml+"space","preserve"),line.TrimEnd('\r')))));
        }
        using(var z=new ZipArchive(File.Create(path),ZipArchiveMode.Create)){
            Entry(z,"[Content_Types].xml","<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/></Types>");
            Entry(z,"_rels/.rels","<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/></Relationships>");
            Entry(z,"word/document.xml",new XElement(w+"document",new XAttribute(XNamespace.Xmlns+"w",w),body).ToString());
        }
    }
    async Task Export(string[] a){
        string ext=a[2]=="docx"?"docx":a[2]=="txt"?"txt":"pdf";
        string path=Path.Combine(data,"sample."+ext);
        if(test==null)using(var dialog=new SaveFileDialog{Filter=ext+"|*."+ext,FileName=String.Join("_",a[3].Split(Path.GetInvalidFileNameChars())),DefaultExt=ext}){
            if(dialog.ShowDialog(this)!=DialogResult.OK)return;path=dialog.FileName;
        }
        try{
            if(ext=="docx")Word(path,a[1]);
            else if(ext=="txt")File.WriteAllText(path,a[1],System.Text.Encoding.UTF8);
            else{
                await web.ExecuteScriptAsync("printText("+json.Serialize(a[1])+")");
                try{if(!await web.PrintToPdfAsync(path))throw new IOException();}
                finally{var cleanup=web.ExecuteScriptAsync("document.getElementById('print').remove()");}
            }
            Send("saved",true,ext);
            if(a[4]=="true"&&test==null)try{await Share(null,path);}catch{System.Diagnostics.Process.Start("explorer.exe","/select,\""+path+"\"");}
        }catch(Exception ex){Send("saved",false,ext);if(test!=null)Error(ex);}
    }
}
