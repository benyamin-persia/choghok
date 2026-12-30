using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;

partial class Choghok {
    // INPUT is 40 bytes on x64, including the space for the MOUSEINPUT union.
    [StructLayout(LayoutKind.Explicit,Size=40)]
    struct Input {
        [FieldOffset(0)] public uint type;
        [FieldOffset(10)] public ushort scan;
        [FieldOffset(12)] public uint flags;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct GuiInfo {
        public int size,flags;
        public IntPtr active,focus,capture,menu,move,caret;
        public int left,top,right,bottom;
    }
    [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint thread,ref GuiInfo info);
    [DllImport("user32.dll")] static extern uint SendInput(uint count,Input[] events,int size);
    static IntPtr FocusedControl(){
        var info=new GuiInfo{size=Marshal.SizeOf(typeof(GuiInfo))};
        return GetGUIThreadInfo(0,ref info)?info.focus:IntPtr.Zero;
    }
    IntPtr destination,control;
    string dictation;
    void Dictate(){
        if(UpdateLocked)return;
        if(panel!=null){panel.Send("toggle");return;}
        destination=GetForegroundWindow();
        control=FocusedControl();
        if(destination==IntPtr.Zero||destination==Handle||control==IntPtr.Zero)return;
        dictation=Guid.NewGuid().ToString("N");
        Send("dictate",dictation);
    }
    async Task TypeFinal(string value){
        var target=destination;
        destination=IntPtr.Zero;
        if(target==IntPtr.Zero||String.IsNullOrWhiteSpace(value)||value.Length>16000)return;
        for(int i=0;i<60;i++){
            if(IsDisposed||UpdateLocked||target!=GetForegroundWindow()||control!=FocusedControl())return;
            if(GetAsyncKeyState(17)>=0&&GetAsyncKeyState(18)>=0&&GetAsyncKeyState(68)>=0&&
               GetAsyncKeyState(16)>=0&&GetAsyncKeyState(91)>=0&&GetAsyncKeyState(92)>=0){
                var events=new Input[value.Length*2];
                for(int j=0;j<value.Length;j++){
                    char c=Char.IsControl(value[j])?' ':value[j];
                    events[2*j]=new Input{type=1,scan=c,flags=4};
                    events[2*j+1]=new Input{type=1,scan=c,flags=6};
                }
                if(target==GetForegroundWindow()&&control==FocusedControl()&&
                   SendInput((uint)events.Length,events,Marshal.SizeOf(typeof(Input)))==events.Length)Close();
                return;
            }
            await Task.Delay(25);
        }
    }
}
