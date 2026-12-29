using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

sealed class Setup : Form {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("gdi32.dll")] static extern IntPtr AddFontMemResourceEx(IntPtr data,uint size,IntPtr reserved,out uint count);
    static readonly Assembly self=typeof(Setup).Assembly;
    // Keep the font private to the installer. WinForms uses both GDI and GDI+.
    static readonly System.Drawing.Text.PrivateFontCollection fonts=new System.Drawing.Text.PrivateFontCollection();
    static readonly FontFamily persian=LoadPersianFont();
    static FontFamily LoadPersianFont(){
        using(var stream=self.GetManifestResourceStream("vazir")){
            if(stream!=null){
                var bytes=new BinaryReader(stream).ReadBytes((int)stream.Length);
                // GDI+ needs the backing memory for the lifetime of the process.
                var data=Marshal.AllocHGlobal(bytes.Length);
                Marshal.Copy(bytes,0,data,bytes.Length);
                uint count;
                if(AddFontMemResourceEx(data,(uint)bytes.Length,IntPtr.Zero,out count)!=IntPtr.Zero){
                    fonts.AddMemoryFont(data,bytes.Length);
                    foreach(var family in fonts.Families)if(family.Name=="Vazirmatn")return family;
                }
            }
        }
        return new FontFamily("Tahoma");
    }
    readonly Font faBody=new Font(persian,12),faTitle=new Font(persian,17,FontStyle.Bold),faButton=new Font(persian,12,FontStyle.Bold);
    readonly Font enTitle=new Font("Segoe UI",15,FontStyle.Bold),enButton=new Font("Segoe UI",10,FontStyle.Bold);
    readonly string folder;
    readonly bool updating;
    bool fa=CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="fa";
    bool busy,installed;
    readonly Label heading=new Label(), description=new Label(), location=new Label(), status=new Label();
    readonly CheckBox desktop=new CheckBox(), launch=new CheckBox{Checked=true};
    readonly Button install=new Button(),cancel=new Button(),language=new Button();
    readonly ProgressBar progress=new ProgressBar();
    readonly Color navy=Color.FromArgb(14,34,61),blue=Color.FromArgb(30,93,203),slate=Color.FromArgb(75,97,122);
    string T(string persian,string english){return fa?persian:english;}

    [STAThread] static int Main(string[] args){
        if(args.Length==1 && args[0]=="--verify"){
            try{Extract(null,null);return 0;}catch{return 1;}
        }
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Choghok");
        using(var form=new Setup(dir))Application.Run(form);
        return 0;
    }
    internal Setup(string dir){
        folder=dir;
        updating=File.Exists(Path.Combine(folder,"Choghok.exe"));
        SuspendLayout();
        AutoScaleDimensions=new SizeF(96,96);
        AutoScaleMode=AutoScaleMode.Dpi;
        Font=new Font("Segoe UI",10);
        FormBorderStyle=FormBorderStyle.FixedSingle;
        StartPosition=FormStartPosition.CenterScreen;
        MaximizeBox=false;
        ClientSize=new Size(496,396);
        BackColor=Color.White;
        ForeColor=navy;
        DoubleBuffered=true;
        Icon=new Icon(self.GetManifestResourceStream("bird"),64,64);
        var banner=new Panel{Bounds=new Rectangle(0,0,496,100)};
        banner.Paint+=Banner;
        Controls.Add(banner);
        banner.Controls.Add(language);
        language.SetBounds(392,32,76,36);
        Style(language,Color.FromArgb(25,63,91),Color.White);
        language.FlatAppearance.BorderSize=1;
        language.FlatAppearance.BorderColor=Color.FromArgb(75,124,149);
        language.Click+=(s,e)=>{fa=!fa;Localize();};
        Controls.AddRange(new Control[]{heading,description,location,desktop,launch,status,progress,install,cancel});
        heading.TextAlign=description.TextAlign=ContentAlignment.MiddleLeft;
        heading.SetBounds(28,114,440,38);
        description.SetBounds(28,154,440,28);
        description.ForeColor=slate;
        location.SetBounds(28,188,440,38);
        location.BackColor=Color.FromArgb(241,246,252);
        location.Font=new Font("Segoe UI",10);
        location.Text=folder;
        location.AutoEllipsis=true;
        location.Padding=new Padding(10,0,10,0);
        location.TextAlign=ContentAlignment.MiddleLeft;
        desktop.SetBounds(28,235,440,30);
        launch.SetBounds(28,266,440,30);
        progress.SetBounds(28,244,440,9);
        status.SetBounds(28,258,440,49);
        status.AutoEllipsis=true;
        status.ForeColor=slate;
        progress.Visible=status.Visible=false;
        Style(cancel,Color.FromArgb(236,242,249),navy);
        Style(install,blue,Color.White);
        install.Click+=Install;
        cancel.Click+=(s,e)=>Close();
        AcceptButton=install;
        CancelButton=cancel;
        FormClosing+=(s,e)=>{if(busy && e.CloseReason==CloseReason.UserClosing)e.Cancel=true;};
        Localize();
        ResumeLayout();
    }
    void Style(Button b,Color bg,Color fg){
        b.FlatStyle=FlatStyle.Flat;
        b.FlatAppearance.BorderSize=0;
        b.BackColor=bg;b.ForeColor=fg;
        b.Cursor=Cursors.Hand;
    }
    void Banner(object sender,PaintEventArgs e){
        var g=e.Graphics;
        g.ScaleTransform(((Panel)sender).Width/496f,((Panel)sender).Height/100f);
        g.SmoothingMode=SmoothingMode.AntiAlias;
        using(var brush=new LinearGradientBrush(new Rectangle(0,0,496,100),navy,Color.FromArgb(14,68,89),0f))
            g.FillRectangle(brush,0,0,496,100);
        g.DrawIcon(Icon,new Rectangle(28,22,56,56));
        using(var title=new Font("Segoe UI",24,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var small=new Font("Segoe UI",13,GraphicsUnit.Pixel)){
            g.DrawString("Choghok",title,Brushes.White,96,20);
            g.DrawString("Windows  ·  "+self.GetName().Version.ToString(3),small,Brushes.LightBlue,98,55);
        }
        int[] bars={3,7,13,6,18,26,12,21,10,15,6,10,4};
        using(var pen=new Pen(Color.FromArgb(93,225,203),3){StartCap=LineCap.Round,EndCap=LineCap.Round})
            for(int i=0;i<bars.Length;i++)g.DrawLine(pen,260+i*7,50-bars[i],260+i*7,50+bars[i]);
    }
    void Localize(){
        Text=T("نصب چغک","Choghok Setup");
        language.Text=T("English","فارسی");
        heading.UseCompatibleTextRendering=description.UseCompatibleTextRendering=status.UseCompatibleTextRendering=fa;
        desktop.UseCompatibleTextRendering=launch.UseCompatibleTextRendering=fa;
        install.UseCompatibleTextRendering=cancel.UseCompatibleTextRendering=fa;
        language.UseCompatibleTextRendering=!fa;
        language.Font=fa?Font:faBody;
        heading.Font=fa?faTitle:enTitle;
        install.Font=fa?faButton:enButton;
        cancel.Font=fa?faBody:Font;
        foreach(Control c in new Control[]{description,desktop,launch,status})
            c.Font=fa?faBody:Font;
        foreach(Control c in new Control[]{heading,description,desktop,launch,status})
            c.RightToLeft=fa?RightToLeft.Yes:RightToLeft.No;
        heading.Text=updating?T("به‌روزرسانی چغک","Update Choghok"):T("نصب چغک","Install Choghok");
        description.Text=T("چغک به منوی شروع ویندوز اضافه می‌شود.","Installs for your account and adds a Start menu shortcut.");
        desktop.Text=T("روی دسکتاپ میانبر بساز","Create a desktop shortcut");
        launch.Text=T("بعد از نصب، چغک را باز کن","Open Choghok after installation");
        cancel.Text=T("انصراف","Cancel");
        install.Text=updating?T("به‌روزرسانی","Update"):T("نصب چغک","Install Choghok");
        int w=ClientSize.Width;
        install.SetBounds((fa?28:300)*w/496,322*w/496,168*w/496,46*w/496);
        cancel.SetBounds((fa?208:176)*w/496,322*w/496,112*w/496,46*w/496);
    }
    async void Install(object sender,EventArgs e){
        if(busy)return;
        if(installed){
            try{if(launch.Checked)Process.Start(Path.Combine(folder,"Choghok.exe"));Close();}
            catch(Exception ex){status.Text=ex.Message;}
            return;
        }
        bool created,success=false;
        using(var guard=new Mutex(true,"Local\\ChoghokDesktop",out created)){
            if(!created){
                description.Text=T("اول از منوی کنار ساعت، «خروج» چغک را بزن.","Quit Choghok from the system tray first.");
                return;
            }
            busy=true;
            Localize();
            desktop.Visible=launch.Visible=install.Enabled=cancel.Enabled=language.Enabled=false;
            progress.Visible=status.Visible=true;
            status.Text=T("در حال نصب چغک…","Installing Choghok…");
            try{
                IProgress<int> report=new Progress<int>(v=>progress.Value=v);
                await Task.Run(()=>Extract(folder,report));
                installed=true;
                var target=Path.Combine(folder,"Choghok.exe");
                var menu=Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                var legacy=Path.Combine(menu,"چُغُک - Choghok.lnk");
                if(!Shortcut.Matches(legacy,target,""))AddShortcut(menu,target);
                if(desktop.Checked)AddShortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),target);
                progress.Value=100;
                status.Text=T("چغک آماده است.","Choghok is ready.");
                success=true;
            }catch(Exception ex){
                status.Text=installed?T("نصب انجام شد، اما ساخت میانبر ناموفق بود.","Installed, but a shortcut could not be created."):ex.Message;
            }finally{
                guard.ReleaseMutex();
                busy=false;
                install.Enabled=cancel.Enabled=true;
            }
        }
        if(installed){
            heading.Text=T("نصب کامل شد","Installation complete");
            install.Text=launch.Checked?T("اجرای چغک","Open Choghok"):T("پایان","Finish");
            cancel.Text=T("بستن","Close");
            if(launch.Checked && success)install.PerformClick();
        }else install.Text=T("تلاش دوباره","Try again");
    }
    internal static void AddShortcut(string directory,string exe){
        if(String.IsNullOrEmpty(directory))throw new DirectoryNotFoundException();
        string file=Path.Combine(directory,"Choghok.lnk");
        if(Shortcut.Matches(file,exe,""))return;
        if(File.Exists(file))throw new IOException("Shortcut already exists.");
        Shortcut.Save(file,exe,"");
    }
    internal static void Extract(string folder,IProgress<int> progress){
        using(var stream=self.GetManifestResourceStream("payload")){
            PackageFiles.Install(stream,folder,folder,path=>{
                if(AssemblyName.GetAssemblyName(path).Version!=self.GetName().Version)throw new InvalidDataException();
            },progress);
        }
    }
}
