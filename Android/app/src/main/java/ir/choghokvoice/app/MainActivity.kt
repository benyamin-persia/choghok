package ir.choghokvoice.app

import android.app.Activity
import android.content.*
import android.content.pm.*
import android.content.res.Configuration
import android.graphics.Color
import android.media.*
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.view.*
import android.webkit.*
import android.widget.FrameLayout
import java.io.*
import java.util.concurrent.ArrayBlockingQueue
import android.provider.Settings
import android.media.projection.MediaProjectionManager
import kotlin.concurrent.thread

@Suppress("DEPRECATION")
class MainActivity : Activity() {
    private val store by lazy { ModelStore(this){code,value->js("transfer('$code',$value)")} }
    private val releases by lazy { ReleaseCheck(applicationContext) }
    private var pageReady = false
    private var importKey=""
    private lateinit var web: WebView
    private lateinit var root: FrameLayout
    @Volatile private var recording = false
    @Volatile private var input: Thread? = null
    private val queue = ArrayBlockingQueue<String>(300)
    @Volatile private var fixture = false
    private fun dark() = when(prefs.getString("theme","auto")){
        "dark" -> true
        "light" -> false
        else -> resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    }

    private fun themeColors() {
        val night = dark()
        val color = Color.parseColor(if(night) "#0C1527" else "#F2F6FF")
        root.setBackgroundColor(color)
        web.setBackgroundColor(color)
        window.decorView.systemUiVisibility = if(night) 0 else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        js("window.applyTheme?.($night)")
    }

    override fun onConfigurationChanged(config: Configuration) {
        super.onConfigurationChanged(config)
        themeColors()
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        androidx.core.content.ContextCompat.registerReceiver(this,panelReady,
            IntentFilter(FloatingService.READY),androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)
        if(android.os.Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        root = FrameLayout(this)
        web = WebView(this)
        root.addView(web)
        root.setOnApplyWindowInsetsListener { v,w ->
            v.setPadding(w.systemWindowInsetLeft,w.systemWindowInsetTop,w.systemWindowInsetRight,w.systemWindowInsetBottom)
            w.consumeSystemWindowInsets()
        }
        web.settings.apply {
            javaScriptEnabled=true
            domStorageEnabled=true
            allowFileAccess=false
            allowContentAccess=false
        }
        web.addJavascriptInterface(store,"Models")
        web.addJavascriptInterface(Bridge(),"App")
        web.webViewClient = localAssets(store)
        setContentView(root)
        if(android.os.Build.VERSION.SDK_INT>=33){
            onBackInvokedDispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT){closePanel()}
        }
        themeColors()
        fixture=applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0 && intent.getBooleanExtra("fixture",false)
        web.loadUrl(origin+"index.html"+if(fixture)"#test" else "")
    }
    // API 33+ uses the OnBackInvokedDispatcher registered in onCreate.
    @android.annotation.SuppressLint("GestureBackNavigation")
    override fun onBackPressed(){closePanel()}
    private fun closePanel(){
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(!d?.open)return false;d.close();return true})()"){
            if(it!="true")moveTaskToBack(true)
        }
    }
    private fun js(code:String) = runOnUiThread { if(!isDestroyed)web.evaluateJavascript(code,null) }

    private var videoPicked=false
    private var pendingPdf:Export?=null
    private val prefs by lazy { getSharedPreferences("preferences", MODE_PRIVATE) }
    private val validOptions by lazy { mapOf(
        "ui" to setOf("fa", "en", "auto"),
        "speech" to store.codes,
        "theme" to setOf("light","dark","auto")
    )
    }
    private val panelReady=object:BroadcastReceiver(){
        override fun onReceive(context:Context,intent:Intent){
            if(isTaskRoot && !isFinishing)moveTaskToBack(true)
        }
    }
    private var floating:Intent? = null
    private fun denied(){
        floating=null
        js("statusText(t('مجوز لازم داده نشد یا شروع ممکن نیست','Permission denied or unavailable'))")
    }
    private fun advanceFloat(){
        val request=floating?:return
        try{
            when{
                request.getBooleanExtra("typing",false) && android.os.Build.VERSION.SDK_INT>=33 &&
                    TypingService.connected==null->startActivityForResult(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS),8)
                !request.getBooleanExtra("typing",false) && !Settings.canDrawOverlays(this)->startActivityForResult(
                    Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:$packageName")),5)
                checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED->
                    requestPermissions(arrayOf(android.Manifest.permission.RECORD_AUDIO),6)
                request.getBooleanExtra("device",false) && !request.hasExtra("projection")->
                    startActivityForResult(getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent(),7)
                else->{
                    startForegroundService(request)
                    floating=null
                    if(request.getBooleanExtra("typing",false))js("statusText(t('تایپ شناور فعال شد','Floating typing enabled'))")
                    else js("statusText(t('برای نمایش متن کامل، نوار را لمس کنید','Tap the bar to view the full text'))")
                }
            }
        }catch(_:RuntimeException){denied()}
    }

    override fun onResume(){
        super.onResume()
        js("window.refreshTyping?.()")
        checkRelease()
    }
    private fun checkRelease() {
        if (!pageReady || fixture || isDestroyed) return
        releases.start { version ->
            runOnUiThread {
                if (!isDestroyed && !isFinishing && !recording && !FloatingService.active)
                    js("window.offerUpdate?.('$version')")
            }
        }
    }
    inner class Bridge {
        @JavascriptInterface fun pageReady() = runOnUiThread {
            pageReady = true
            checkRelease()
        }
        @JavascriptInterface fun versionName() = packageManager.getPackageInfo(packageName, 0).versionName.orEmpty()
        @JavascriptInterface fun sourceCode() = browse("https://github.com/ohmydevops/choghok/tree/v${versionName()}/Android")
        @JavascriptInterface fun website() = browse("https://choghok.fun/")
        @JavascriptInterface fun downloadRelease() { releases.download?.let { browse(it) } }
        private fun browse(url: String) = runOnUiThread {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
            } catch (_: ActivityNotFoundException) {
                android.widget.Toast.makeText(this@MainActivity, "مرورگری پیدا نشد · No browser found", android.widget.Toast.LENGTH_SHORT).show()
            }
        }
        @JavascriptInterface fun typingSupported()=android.os.Build.VERSION.SDK_INT>=33
        @JavascriptInterface fun typingConnected()=typingSupported() && TypingService.connected!=null
        @JavascriptInterface fun typingEnabled()=typingSupported() && TypingService.connected?.enabled==true
        @JavascriptInterface fun stopTyping()=runOnUiThread{
            if(typingEnabled())stopService(Intent(this@MainActivity,FloatingService::class.java))
        }
        @JavascriptInterface fun typeSpeech(english:Boolean,code:String,model:String)=runOnUiThread{
            if(!typingSupported() || FloatingService.active || recording || code !in store.codes || !store.installed(model)){
                js("statusText(t('ابتدا ضبط یا پنجرهٔ شناور قبلی را ببندید','Close the current recording or floating window first'))")
            }else{
                floating=Intent(this@MainActivity,FloatingService::class.java).putExtra("typing",true)
                    .putExtra("english",english).putExtra("code",code).putExtra("model",model)
                advanceFloat()
            }
        }
        @JavascriptInterface fun overlay(english:Boolean,code:String,model:String)=runOnUiThread{
            if(android.os.Build.VERSION.SDK_INT<29){
                js("statusText(t('صدای گوشی به اندروید ۱۰ یا بالاتر نیاز دارد','Device audio requires Android 10 or later'))")
            }else if(FloatingService.active || recording){
                js("statusText(t('اول پنجره یا ضبط قبلی را ببندید','Close the current window or recording first'))")
            }else if(code in store.codes && store.installed(model)){
                floating=Intent(this@MainActivity,FloatingService::class.java).putExtra("device",true)
                    .putExtra("english",english).putExtra("code",code).putExtra("model",model)
                advanceFloat()
            }
        }
        @JavascriptInterface fun setting(key:String): String = prefs.getString(key,"").orEmpty()
        @JavascriptInterface fun save(key:String, value:String): Boolean {
            if(validOptions[key]?.contains(value)!=true)return false
            val saved=prefs.edit().putString(key,value).commit()
            if(saved && key=="theme")runOnUiThread{themeColors()}
            return saved
        }
        @JavascriptInterface fun importModel(key:String)=runOnUiThread{
            importKey=key
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),4)
        }
        @JavascriptInterface fun systemLanguage()=resources.configuration.locales[0].language
        @JavascriptInterface fun night()=dark()
        @JavascriptInterface fun pick(video:Boolean)=runOnUiThread {
            videoPicked=video;fixture=false;startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(if(video)"video/*" else "audio/*"),2)
        }
        @JavascriptInterface fun mic()=runOnUiThread {
            fixture=false;val perm=android.Manifest.permission.RECORD_AUDIO
            if(checkSelfPermission(perm)!=PackageManager.PERMISSION_GRANTED)requestPermissions(arrayOf(perm),1)
            else start(null)
        }
        @JavascriptInterface fun stop(){ recording=false }
        @JavascriptInterface fun cancel(){halt()}
        @JavascriptInterface fun next()=queue.poll().orEmpty()
        @JavascriptInterface fun copy(s:String){getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Choghok",s))}
        @JavascriptInterface fun export(text:String,english:Boolean,format:String,name:String,shareFile:Boolean)=runOnUiThread {
            if(text.isBlank()||pendingPdf!=null)return@runOnUiThread
            if(format !in setOf("pdf","docx"))return@runOnUiThread
            val item=Export(text,english,format,name)
            if(shareFile){
                thread(name="ShareDocument"){
                    val uri=runCatching {
                        val dir=File(cacheDir,"shared").apply{mkdirs()}
                        dir.listFiles()?.filter { it.lastModified()<System.currentTimeMillis()-86400000 }?.forEach { it.deleteRecursively() }
                        val folder=File(dir,java.util.UUID.randomUUID().toString()).apply{mkdirs()}
                        val file=File(folder,item.filename)
                        file.outputStream().use { item.write(this@MainActivity,it) }
                        androidx.core.content.FileProvider.getUriForFile(this@MainActivity,"$packageName.files",file)
                    }.getOrNull()
                    runOnUiThread {
                        if(isDestroyed)return@runOnUiThread
                        if(uri==null)js("pdfResult(false)") else {
                            val send=Intent(Intent.ACTION_SEND).apply {
                                type=item.mime
                                putExtra(Intent.EXTRA_STREAM,uri)
                                clipData=ClipData.newUri(contentResolver,item.filename,uri)
                                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            }
                            startActivity(Intent.createChooser(send,null))
                        }
                    }
                }
            }else{
                pendingPdf=item
                try{
                    startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type=item.mime
                        putExtra(Intent.EXTRA_TITLE,item.filename)
                    },3)
                }catch(_:ActivityNotFoundException){pendingPdf=null;js("pdfResult(false)")}
            }
        }
        @JavascriptInterface fun share(s:String)=runOnUiThread {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,s),null))
        }
        @JavascriptInterface fun fixture(){if(fixture)runOnUiThread{start(Uri.fromFile(File(filesDir,"sample.wav")))}}
        @JavascriptInterface fun report(s:String){if(fixture){android.util.Log.i("TinyBench",s);fixture=false}}
    }
    override fun onRequestPermissionsResult(code:Int,p:Array<out String>,g:IntArray){
        super.onRequestPermissionsResult(code,p,g)
        if(code==6){
            if(g.firstOrNull()==PackageManager.PERMISSION_GRANTED)advanceFloat() else denied()
            return
        }
        if(code==1 && g.firstOrNull()==PackageManager.PERMISSION_GRANTED)start(null)
        else js("statusText(t('دسترسی میکروفون را فعال کنید','Allow microphone access to record'))")
    }
    override fun onActivityResult(code:Int,result:Int,data:Intent?){
        super.onActivityResult(code,result,data)
        if(code==8){
            if(android.os.Build.VERSION.SDK_INT>=33 && TypingService.connected!=null)advanceFloat() else denied()
            return
        }
        if(code==5){
            if(Settings.canDrawOverlays(this))advanceFloat() else denied()
            return
        }
        if(code==7){
            if(result==RESULT_OK && data!=null){
                floating?.putExtra("projection",data)
                advanceFloat()
            }else denied()
            return
        }
        if(code==4){
            val uri=data?.data
            if(result==RESULT_OK && uri!=null)store.begin(importKey,uri)
            else js("transfer('cancelled',0)")
            return
        }
        if(code==3){
            val export=pendingPdf
            pendingPdf=null
            val dest=data?.data
            if(result==RESULT_OK && dest!=null && export!=null){
                thread(name="SaveDocument"){
                    val success=runCatching{
                        checkNotNull(contentResolver.openOutputStream(dest,"wt")).use {
                            export.write(this,it)
                        }
                    }.isSuccess
                    js("pdfResult($success)")
                }
            }
            return
        }
        if(result==RESULT_OK)data?.data?.let {start(it)}
    }
    @Synchronized private fun halt(){
        recording=false
        input?.interrupt()
        input=null
        queue.clear()
        runOnUiThread{web.keepScreenOn=false}
    }
    private fun start(uri:Uri?){
        if(uri==null && FloatingService.active){
            js("statusText(t('ابتدا پنجره شناور را ببندید','Close the floating window first'))")
            return
        }
        halt()
        recording=uri==null
        web.keepScreenOn=true
        val kind=if(uri==null)"mic" else if(videoPicked)"video" else "audio"
        val liveInput=recording || (fixture && intent.getBooleanExtra("streamFixture",false))
        js("begin($liveInput,'$kind')")
        input=thread(start=false,name="AudioInput"){
            try {
                if(uri==null)record() else {
                    val key=android.provider.OpenableColumns.DISPLAY_NAME
                    val name=runCatching {
                        contentResolver.query(uri,arrayOf(key),null,null,null)?.use{
                            if(it.moveToFirst())it.getString(0) else null
                        }
                    }.getOrNull() ?: if(fixture)"sample.wav" else ""
                    if(input===Thread.currentThread())js("showSource(${org.json.JSONObject.quote(name)})")
                    Decoder.decode(this,uri)
                }
                emit("end")
            } catch(_:InterruptedException){} catch(e:Exception){
                if(Thread.currentThread()==input)js("fail(t('صدا پیدا نشد. فایل یا میکروفون را بررسی کنید.','Check the audio track or microphone.'))")
            }
        }
        input?.start()
    }
    @Throws(InterruptedException::class)
    fun emit(s:String){
        if(Thread.currentThread()!=input)throw InterruptedException()
        queue.put(s)
    }
    private fun record(){
        val mono=AudioFormat.CHANNEL_IN_MONO
        val format=AudioFormat.ENCODING_PCM_16BIT
        val size=maxOf(32000,AudioRecord.getMinBufferSize(16000,mono,format)*2)
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)
            throw SecurityException("Microphone access revoked")
        val rec=AudioRecord(MediaRecorder.AudioSource.MIC,16000,mono,format,size)
        try{
            rec.startRecording()
            val samples=ByteArray(3200)
            while(recording && Thread.currentThread()==input){
                val n=rec.read(samples,0,samples.size)
                if(n<=0)throw IOException()
                var peak=0
                for(i in 1 until n step 2)peak=maxOf(peak,kotlin.math.abs(samples[i].toInt()))
                js("level($peak)")
                emit(Base64.encodeToString(samples,0,n,Base64.NO_WRAP))
            }
        }finally{rec.release()}
    }
    override fun onStop(){
        super.onStop()
        if(recording){recording=false;js("stopped()")}
    }
    override fun onDestroy(){unregisterReceiver(panelReady);store.cancel();halt();web.destroy();super.onDestroy()}
}
