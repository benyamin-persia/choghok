using System;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;

partial class Choghok {
    [ComImport,Guid("3A3DCD6C-3EAB-43DC-BCDE-45671CE800C8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShareWindow {
        [return:MarshalAs(UnmanagedType.Interface)]
        DataTransferManager GetForWindow(IntPtr h,ref Guid iid);
        void ShowShareUIForWindow(IntPtr h);
    }
    DataTransferManager manager;
    string shareText;
    StorageFile shareFile;
    void Provide(DataTransferManager sender,DataRequestedEventArgs e){
        var package=e.Request.Data;
        package.Properties.Title="Choghok";
        if(shareFile!=null)package.SetStorageItems(new IStorageItem[]{shareFile});
        else package.SetText(shareText);
        shareText=null;shareFile=null;
    }
    async System.Threading.Tasks.Task Share(string text,string path){
        var api=(IShareWindow)WindowsRuntimeMarshal.GetActivationFactory(typeof(DataTransferManager));
        if(manager==null){
            var id=new Guid("A5CAEE9B-8708-49D1-8D36-67D25A8DA00C");
            manager=api.GetForWindow(Handle,ref id);
            manager.DataRequested+=Provide;
        }
        shareText=text;shareFile=path==null?null:await System.WindowsRuntimeSystemExtensions.AsTask<StorageFile>((dynamic)StorageFile.GetFileFromPathAsync(path));
        if(test==null)api.ShowShareUIForWindow(Handle);
    }
}
