using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;

// Native first paint, before the WebView2 runtime or the page is ready.
sealed class LoadingView:Control {
    readonly Timer timer=new Timer{Interval=40};
    readonly Icon logo;
    readonly bool dark,rtl;
    readonly Color paper,bar,highlight;
    readonly int start=Environment.TickCount;
    internal LoadingView(Icon icon,string data){
        logo=icon;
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
        paper=dark?Color.FromArgb(20,31,52):Color.White;
        bar=dark?Color.FromArgb(35,56,84):Color.FromArgb(222,232,246);
        highlight=dark?Color.FromArgb(50,79,107):Color.FromArgb(239,245,253);
        AccessibleRole=AccessibleRole.ProgressBar;
        AccessibleName=rtl?"در حال اجرای چغک":"Opening Choghok";
        SetStyle(ControlStyles.ResizeRedraw,true);
        timer.Tick+=(s,e)=>Invalidate();
        VisibleChanged+=(s,e)=>timer.Enabled=Visible && SystemInformation.IsMenuAnimationEnabled;
    }
    protected override void Dispose(bool disposing){
        if(disposing)timer.Dispose();
        base.Dispose(disposing);
    }
    static void Tile(Graphics g,Brush brush,float x,float y,float w,float h,float r){
        using(var path=new GraphicsPath()){
            float d=2*Math.Min(r,Math.Min(w,h)/2);
            path.AddArc(x,y,d,d,180,90);path.AddArc(x+w-d,y,d,d,270,90);
            path.AddArc(x+w-d,y+h-d,d,d,0,90);path.AddArc(x,y+h-d,d,d,90,90);
            path.CloseFigure();g.FillPath(brush,path);
        }
    }
    protected override void OnPaint(PaintEventArgs e){
        var g=e.Graphics;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        float scale=g.DpiX/96f;
        g.ScaleTransform(scale,scale);
        float w=Width/scale,h=Height/scale;
        if(w<300 || h<360)return;
        g.DrawIcon(logo,new Rectangle(rtl?(int)w-65:26,22,39,39));
        using(var font=new Font("Segoe UI",w<460?17:22,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var ink=new SolidBrush(dark?Color.FromArgb(123,232,220):Color.FromArgb(30,92,195))){
            string name=rtl?"چغک":"Choghok";
            g.DrawString(name,font,ink,rtl?w-74-g.MeasureString(name,font).Width:74,26);
        }
        if(rtl){g.TranslateTransform(w,0);g.ScaleTransform(-1,1);}
        float phase=((Environment.TickCount-start)%1550)/1550f;
        using(var bg=new SolidBrush(paper))
        using(var bars=new LinearGradientBrush(new RectangleF(-w+phase*2*w,0,w,1),bar,bar,0f)){
            bars.InterpolationColors=new ColorBlend{Colors=new[]{bar,bar,highlight,bar,bar},Positions=new[]{0f,.33f,.5f,.67f,1f}};
            float languageWidth=w<460?68:104;
            Tile(g,bars,w-122-languageWidth,24,languageWidth,36,10);
            Tile(g,bars,w-112,24,36,36,10);
            Tile(g,bars,w-66,24,36,36,10);
            bool wide=w>=780;
            float left=wide?(w-72)*.415f:w-52, height=wide?h-146:210;
            float mic=wide?height*.47f:130;
            Tile(g,bg,26,80,left,mic,18);
            Tile(g,bars,26+left/2-29,80+mic/2-38,58,58,29);
            Tile(g,bars,26+left/2-56,80+mic/2+31,112,11,6);
            for(int i=0;i<2;i++){
                float x=26+i*(left+12)/2;
                Tile(g,bars,x,96+mic,(left-12)/2,48,12);
                if(wide){
                    float tileHeight=Math.Max(48,height-mic-90),center=x+(left-12)/4;
                    Tile(g,bg,x,170+mic,(left-12)/2,tileHeight,16);
                    Tile(g,bars,center-16,170+mic+tileHeight/2-27,32,32,10);
                    Tile(g,bars,center-43,170+mic+tileHeight/2+16,86,11,5);
                }
            }
            float tx=wide?left+46:26,ty=wide?80:304,tw=w-tx-26,th=Math.Max(174,h-ty-66);
            Tile(g,bg,tx,ty,tw,th,18);
            Tile(g,bars,tx+22,ty+25,115,16,8);
            for(int i=0;i<4 && ty+88+i*32<ty+th-65;i++)
                Tile(g,bars,tx+22,ty+75+i*32,(tw-44)*(i==3?.58f:i==1?.87f:1),12,6);
            for(int i=0;i<3;i++)Tile(g,bars,tx+20+i*(tw-28)/3,ty+th-56,(tw-64)/3,38,10);
        }
    }
}
