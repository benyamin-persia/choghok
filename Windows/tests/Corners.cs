using System;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
class Corners {
 [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]static extern int GetWindowRgn(IntPtr window,IntPtr region);
 [DllImport("gdi32.dll")]static extern IntPtr CreateRectRgn(int l,int t,int r,int b);
 [DllImport("gdi32.dll")]static extern bool PtInRegion(IntPtr region,int x,int y);
 [DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr region);
 [STAThread]static void Main(){
  SetProcessDPIAware();
  var type=Assembly.LoadFrom("Choghok.exe").GetType("Choghok");
  using(var panel=(Form)Activator.CreateInstance(type,BindingFlags.Instance|BindingFlags.NonPublic,null,new object[]{"device=true&en=false&code=fa&model=fa"},null)){
   int initial=panel.Height;
   foreach(int h in new[]{initial,(int)Math.Round(initial*338.0/78),initial}){
    panel.Height=h;
    var region=CreateRectRgn(0,0,0,0);
    try{
     int w=panel.Width;
     if(GetWindowRgn(panel.Handle,region)!=3)throw new Exception("Missing region");
     foreach(int x in new[]{1,w-2})foreach(int y in new[]{1,h-2})
       if(PtInRegion(region,x,y))throw new Exception("Square corner");
     if(!PtInRegion(region,w/2,1)||!PtInRegion(region,1,h/2))throw new Exception("Clipped center");
     Console.WriteLine("Rounded window {0}x{1}",w,h);
    }finally{DeleteObject(region);}
   }
  }
 }
}
