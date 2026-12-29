using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;

// Native first paint, before the WebView2 runtime or the page is ready.
sealed class LoadingView:Control {
    readonly Timer timer=new Timer{Interval=40};
    readonly Bitmap logo;
    readonly bool dark,rtl;
    readonly Color accent;
    readonly int start=Environment.TickCount;
    internal LoadingView(Icon icon,string data){
        using(var source=typeof(LoadingView).Assembly.GetManifestResourceStream("bird")){
            using(var full=source==null?(Icon)icon.Clone():new Icon(source,256,256))
            // Framework's managed ICO decoder assumes uncompressed bitmap data.
            // Let Windows decode the embedded PNG and copy the resulting HICON.
            using(var decoded=Icon.FromHandle(full.Handle))logo=decoded.ToBitmap();
        }
        string style="";
        try{style=File.ReadAllText(Path.Combine(data,"window-style"));}catch(IOException){}catch(UnauthorizedAccessException){}
        rtl=!style.StartsWith("en");
        dark=style.EndsWith("dark");
        if(style==""){
            try{dark=Object.Equals(Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize","AppsUseLightTheme",1),0);}
            catch(System.Security.SecurityException){}
        }
        Dock=DockStyle.Fill;
        DoubleBuffered=true;
        BackColor=dark?Color.FromArgb(12,20,36):Color.FromArgb(243,246,252);
        accent=dark?Color.FromArgb(124,231,206):Color.FromArgb(9,125,112);
        AccessibleRole=AccessibleRole.ProgressBar;
        AccessibleName=rtl?"در حال اجرای چغک":"Opening Choghok";
        SetStyle(ControlStyles.ResizeRedraw,true);
        timer.Tick+=(s,e)=>Invalidate();
        VisibleChanged+=(s,e)=>timer.Enabled=Visible && SystemInformation.IsMenuAnimationEnabled;
    }
    protected override void Dispose(bool disposing){
        if(disposing){timer.Dispose();logo.Dispose();}
        base.Dispose(disposing);
    }
    protected override void OnPaint(PaintEventArgs e){
        var g=e.Graphics;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        float scale=g.DpiX/96f;
        g.InterpolationMode=InterpolationMode.HighQualityBicubic;
        g.ScaleTransform(scale,scale);
        float cx=Width/(2*scale),cy=Height/(2*scale);
        // DrawIcon ignores the GDI+ transform on high-DPI displays.
        g.DrawImage(logo,new RectangleF(cx-41,cy-96,82,82));
        using(var font=new Font("Segoe UI",26,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var ink=new SolidBrush(dark?Color.FromArgb(237,244,255):Color.FromArgb(18,43,80)))
        using(var center=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center}){
            g.DrawString(rtl?"چُغُک":"Choghok",font,ink,new PointF(cx,cy+21),center);
        }
        // A quiet, indeterminate audio meter while WebView2 initializes.
        float phase=timer.Enabled?unchecked(Environment.TickCount-start)*.006f:0;
        using(var pen=new Pen(accent,4){StartCap=LineCap.Round,EndCap=LineCap.Round}){
            for(int i=-4;i<=4;i++){
                float amplitude=2+(5-Math.Abs(i))*(1.7f+1.1f*(float)Math.Cos(phase-i*.9f));
                g.DrawLine(pen,cx+8*i,cy+72-amplitude,cx+8*i,cy+72+amplitude);
            }
        }
    }
}
