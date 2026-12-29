using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

// Both the client and the installer verify the same signed release descriptor.
internal sealed class UpdateManifest {
    sealed class Feed { public UpdateManifest windows { get; set; } }
    public string version { get; set; }
    public int size { get; set; }
    public string sha256 { get; set; }
    public string signature { get; set; }

    public static UpdateManifest Read(string json, Version current) {
        if(json.Length>4096)throw new InvalidDataException();
        var m=new JavaScriptSerializer().Deserialize<Feed>(json).windows;
        if(m==null || !Regex.IsMatch(m.version??"", @"\A[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}\z")
           || !Regex.IsMatch(m.sha256??"", @"\A[a-f0-9]{64}\z")
           || m.size<=0 || m.size>128*1024*1024)throw new InvalidDataException();
        var message=Encoding.ASCII.GetBytes("Choghok-Windows-x64\n"+m.version+"\n"+
            m.size.ToString(System.Globalization.CultureInfo.InvariantCulture)+"\n"+m.sha256);
        using(var rsa=RSA.Create()){
            rsa.ImportParameters(new RSAParameters{Modulus=Convert.FromBase64String(UpdatePublicKey.Modulus),Exponent=new byte[]{1,0,1}});
            if(!rsa.VerifyData(message,Convert.FromBase64String(m.signature),HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1))
                throw new InvalidDataException();
        }
        return new Version(m.version)>current ? m : null;
    }

    public bool Matches(Stream input){
        if(input.Length!=size)return false;
        input.Position=0;
        using(var sha=SHA256.Create()){
            var digest=BitConverter.ToString(sha.ComputeHash(input)).Replace("-","").ToLowerInvariant();
            input.Position=0;
            return digest==sha256;
        }
    }
}
