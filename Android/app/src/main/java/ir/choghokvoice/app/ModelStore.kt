package ir.choghokvoice.app

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.webkit.JavascriptInterface
import java.io.*
import java.net.URL
import java.security.MessageDigest
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

class ModelStore(private val ctx:Context,private val event:(String,Int)->Unit) {
    data class Pack(val size:Long,val hash:String)
    private val catalogText=ctx.assets.open("languages.json").bufferedReader().use{it.readText()}
    private val catalog=org.json.JSONArray(catalogText)
    private val packs=mutableMapOf<String,Pack>()
    val codes=mutableSetOf<String>()
    init {
        for(i in 0 until catalog.length()){
            val entry=catalog.getJSONObject(i)
            packs[entry.getString("key")]=Pack(entry.getLong("size"),entry.getString("hash"))
            val languages=entry.getJSONArray("languages")
            for(n in 0 until languages.length())codes.add(languages.getJSONObject(n).getString("code"))
        }
    }
    fun widgetLanguage(code:String,english:Boolean):Pair<String,String>{
        for(i in 0 until catalog.length()){
            val pack=catalog.getJSONObject(i)
            val languages=pack.getJSONArray("languages")
            for(n in 0 until languages.length()){
                val item=languages.getJSONObject(n)
                if(item.getString("code")==code && installed(pack.getString("key")))
                    return code to item.getString(if(english)"en" else "fa")
            }
        }
        return "fa" to if(english)"Persian" else "فارسی"
    }
    @JavascriptInterface fun languages():String=catalogText
    private val folder=File(ctx.filesDir,"languages").apply{mkdirs()}
    private val bundled=ctx.assets.list("").orEmpty().toSet()
    private fun file(name:String)=File(folder,"$name.tzf.pack")
    fun open(name:String):InputStream {
        val key=name.removeSuffix(".tzf.pack")
        return if(key in packs && name !in bundled)file(key).inputStream() else ctx.assets.open(name)
    }
    @JavascriptInterface fun installed(key:String):Boolean {
        val spec=packs[key]?:return false
        return "$key.tzf.pack" in bundled || file(key).length()==spec.size
    }
    @Volatile private var task:Thread?=null
    @Volatile private var socket:HttpsURLConnection?=null
    @JavascriptInterface fun cancel(){
        task?.interrupt()
        socket?.let{c->thread{c.disconnect()}}
    }
    private fun connected():Boolean{
        val cm=ctx.getSystemService(ConnectivityManager::class.java)
        return cm.getNetworkCapabilities(cm.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true
    }
    private class Problem(val reason:String):IOException()
    @JavascriptInterface fun download(key:String){begin(key,null)}
    @Synchronized fun begin(key:String,source:Uri?){
        val pack=packs[key]?:return
        if(task!=null){event("busy",0);return}
        if(installed(key)){event("done",100);return}
        task=thread(start=false,name="ModelTransfer"){
            // A cancelled activity may still be closing its stream during a retry.
            val tmp=File(ctx.cacheDir,"$key-${java.util.UUID.randomUUID()}.part")
            var result="network"
            try {
                if(folder.usableSpace<pack.size+2097152)throw Problem("storage")
                if(source!=null){
                    val stream=ctx.contentResolver.openInputStream(source)?:throw Problem("invalid")
                    stream.use{copy(it,tmp,pack)}
                } else {
                    if(!connected())throw Problem("offline")
                    val urls=listOf(
                        "https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b/models/$key.tzf.gz",
                        "https://dkaraush.github.io/tinyasr/models/$key.tzf.gz"
                    )
                    for((index,url) in urls.withIndex()){
                        if(Thread.currentThread().isInterrupted)throw InterruptedException()
                        event("checking",index)
                        val conn=URL(url).openConnection() as HttpsURLConnection
                        socket=conn
                        try {
                            conn.connectTimeout=9000
                            conn.readTimeout=15000
                            conn.instanceFollowRedirects=false
                            conn.setRequestProperty("Accept-Encoding","identity")
                            val status=conn.responseCode
                            if(status==404||status>=500)throw Problem("server")
                            if(status!=200||conn.contentType.orEmpty().startsWith("text/"))throw Problem("network")
                            if(conn.contentLengthLong>0 && conn.contentLengthLong!=pack.size)throw Problem("invalid")
                            conn.inputStream.use{copy(it,tmp,pack)}
                            break
                        } catch(e:IOException){
                            if(index==urls.lastIndex || (e is Problem && e.reason=="storage"))throw e
                        } finally {socket=null;conn.disconnect()}
                    }
                }
                if(Thread.currentThread().isInterrupted)throw InterruptedException()
                if(!tmp.renameTo(file(key)))throw Problem("storage")
                result="done"
            } catch(e:Exception){
                result=when{
                    e is InterruptedException || Thread.currentThread().isInterrupted -> "cancelled"
                    e is Problem -> e.reason
                    source!=null -> "invalid"
                    !connected() -> "offline"
                    else -> "network"
                }
            } finally {
                tmp.delete()
                synchronized(this){task=null}
                event(result,0)
            }
        }
        task?.start()
    }
    private fun copy(stream:InputStream,tmp:File,pack:Pack){
        val input=BufferedInputStream(stream,65536)
        input.mark(4)
        if(input.read()!=31 || input.read()!=139)throw Problem("invalid")
        input.reset()
        val digest=MessageDigest.getInstance("SHA-256")
        var total=0L
        var last=-1
        val buf=ByteArray(65536)
        val output=try{tmp.outputStream()}catch(e:IOException){throw Problem("storage")}
        output.use {
            while(true){
                if(Thread.currentThread().isInterrupted)throw InterruptedException()
                val n=input.read(buf)
                if(n<0)break
                total+=n
                if(total>pack.size)throw Problem("invalid")
                digest.update(buf,0,n)
                try{it.write(buf,0,n)}catch(e:IOException){throw Problem("storage")}
                val percent=(100*total/pack.size).toInt()
                if(percent!=last){event("transfer",percent);last=percent}
            }
        }
        if(total!=pack.size || digest.digest().joinToString(""){"%02x".format(it)}!=pack.hash)throw Problem("invalid")
    }
}
