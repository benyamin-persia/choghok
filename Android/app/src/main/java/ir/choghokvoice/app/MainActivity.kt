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
import kotlin.concurrent.thread

@Suppress("DEPRECATION")
class MainActivity : Activity() {
    private val store by lazy { ModelStore(this){code,value->js("transfer('$code',$value)")} }
    private val releases by lazy { ReleaseCheck(applicationContext) }
    private var pageReady = false
    private var widgetTap=false
    private var foreground=false
    private fun dispatchWidget(){
        if(!widgetTap || !pageReady || !foreground)return
        widgetTap=false
        js("recordFromWidget()")
    }
    override fun onNewIntent(intent:Intent){
        super.onNewIntent(intent)
        widgetTap=VoiceWidget.isTap(this,intent)
        dispatchWidget()
    }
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

    override fun onSaveInstanceState(state:Bundle){
        super.onSaveInstanceState(state)
        // Files can outlive this activity. Keep only the picker choices, never the transcript.
        state.putBoolean("videoPicked",videoPicked)
        state.putString("importKey",importKey)
        state.putString("importLanguage",importLanguage)
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        videoPicked=state?.getBoolean("videoPicked") ?: false
        importKey=state?.getString("importKey").orEmpty()
        importLanguage=state?.getString("importLanguage").orEmpty()
        widgetTap=state==null && VoiceWidget.isTap(this,intent)
        androidx.core.content.ContextCompat.registerReceiver(this,panelReady,
            IntentFilter(FloatingService.READY).apply { addAction(FloatingService.CHANGED) },androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)
        if(android.os.Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        root = FrameLayout(this)
        web = WebView(this).apply { enableLocalThreads() }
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
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(!d?.open)return false;if(d.id==='accessHelp')dismissAccess();else d.close();return true})()"){
            if(it!="true")moveTaskToBack(true)
        }
    }
    private fun js(code:String) = runOnUiThread { if(!isDestroyed)web.evaluateJavascript(code,null) }

    private var videoPicked=false
    private var importKey=""
    private var importLanguage=""
    private var pendingDocument:(()->Unit)?=null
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
            js("window.refreshAccess?.()")
            if(intent.action==FloatingService.READY && isTaskRoot && !isFinishing)moveTaskToBack(true)
        }
    }
    private val access by lazy {
        RecordingAccess(this,{kind,error->js("accessProblem('$kind','$error')")}){kind,request->
            if(kind!="mic")startForegroundService(request)
            js("accessStarted()")
            if(kind=="mic")start(null)
        }
    }
    override fun onPause(){
        foreground=false
        access.onPause()
        super.onPause()
    }
    override fun onPostResume(){
        super.onPostResume()
        if(pageReady)js("window.refreshAccess?.()")
        access.onResume()
        foreground=true
        dispatchWidget()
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
            if(isDestroyed || isFinishing)return@runOnUiThread
            pageReady = true
            pendingDocument?.invoke()
            pendingDocument=null
            dispatchWidget()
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
        @JavascriptInterface fun pinWidget()=runOnUiThread{
            if(!VoiceWidget.pin(this@MainActivity))js("widgetHelp()")
        }
        @JavascriptInterface fun accessState()=access.snapshot()
        @JavascriptInterface fun appInfo()=runOnUiThread { access.appInfo() }
        @JavascriptInterface fun cancelAccess()=runOnUiThread { access.cancel() }
        @JavascriptInterface fun stopFloating(kind:String)=runOnUiThread{
            if(FloatingService.active && FloatingService.modeName==kind)
                stopService(Intent(this@MainActivity,FloatingService::class.java))
        }
        @JavascriptInterface fun startAccess(kind:String,english:Boolean,code:String,model:String)=runOnUiThread{
            if(kind !in setOf("mic","device","typing"))return@runOnUiThread
            if(recording || FloatingService.active){
                js("accessProblem('$kind','busy')")
            }else if(code !in store.codes || !store.installed(model)){
                js("accessProblem('$kind','model')")
            }else{
                fixture=false
                access.begin(kind,Intent(this@MainActivity,FloatingService::class.java)
                    .putExtra("typing",kind=="typing").putExtra("device",kind=="device")
                    .putExtra("english",english).putExtra("code",code).putExtra("model",model))
            }
        }
        @JavascriptInterface fun setting(key:String): String = prefs.getString(key,"").orEmpty()
        @JavascriptInterface fun save(key:String, value:String): Boolean {
            if(validOptions[key]?.contains(value)!=true)return false
            val changed=prefs.getString(key,null)!=value
            val saved=prefs.edit().putString(key,value).commit()
            if(saved && key=="theme")runOnUiThread{themeColors()}
            if(saved && changed && (key=="ui" || key=="speech"))
                runCatching { VoiceWidget.refresh(applicationContext) }
            return saved
        }
        @JavascriptInterface fun importModel(key:String,language:String)=runOnUiThread{
            importKey=key
            importLanguage=language
            openDocument("*/*",4)
        }
        @JavascriptInterface fun systemLanguage()=resources.configuration.locales[0].language
        @JavascriptInterface fun night()=dark()
        @JavascriptInterface fun pick(video:Boolean)=runOnUiThread {
            videoPicked=video
            fixture=false
            openDocument(if(video)"video/*" else "audio/*",2)
        }
        private fun openDocument(type:String,code:Int){
            try{
                startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(type),code)
            }catch(_:RuntimeException){
                if(code==4)js("transfer('picker',0)") else js("fileProblem('picker')")
            }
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
                            shareIntent(send)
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
                }catch(_:RuntimeException){pendingPdf=null;js("fileProblem('save')")}
            }
        }
        @JavascriptInterface fun share(s:String)=runOnUiThread {
            shareIntent(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,s))
        }
        private fun shareIntent(send:Intent){
            try{startActivity(Intent.createChooser(send,null))}
            catch(_:RuntimeException){js("fileProblem('share')")}
        }
        @JavascriptInterface fun fixture(){if(fixture)runOnUiThread{start(Uri.fromFile(File(filesDir,"sample.wav")))}}
        @JavascriptInterface fun report(s:String){if(fixture){android.util.Log.i("TinyBench",s);fixture=false}}
    }
    override fun onRequestPermissionsResult(code:Int,p:Array<out String>,g:IntArray){
        super.onRequestPermissionsResult(code,p,g)
        if(code==RecordingAccess.AUDIO)access.audioResult(g)
    }
    override fun onActivityResult(code:Int,result:Int,data:Intent?){
        super.onActivityResult(code,result,data)
        if(code in RecordingAccess.OVERLAY..RecordingAccess.PRIVACY){
            access.result(code,result,data)
            return
        }
        if(code !in 2..4)return
        val uri=if(result==RESULT_OK)data?.data else null
        // A recreated WebView must have its JS consumer before we start decoding.
        if(pageReady)documentResult(code,uri)
        else pendingDocument={documentResult(code,uri)}
    }
    private fun documentResult(code:Int,uri:Uri?){
        if(code==4){
            if(importKey.isEmpty() || importLanguage !in store.codes)return js("fileProblem('picker')")
            js("resumeImport(${org.json.JSONObject.quote(importLanguage)})")
            if(uri!=null)store.begin(importKey,uri)
            else js("transfer('cancelled',0)")
            importKey=""
            importLanguage=""
            return
        }
        if(code==3){
            val export=pendingPdf
            pendingPdf=null
            if(uri==null)return
            if(export==null)return js("pdfResult(false)")
            thread(name="SaveDocument"){
                val success=runCatching{
                    checkNotNull(contentResolver.openOutputStream(uri,"wt")).use {
                        export.write(this,it)
                    }
                }.isSuccess
                js("pdfResult($success)")
            }
            return
        }
        if(code==2 && uri!=null)start(uri)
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
                if(Thread.currentThread()==input && uri==null)js("release();accessProblem('mic','start')")
                else if(Thread.currentThread()==input)js("fail(t('صدا پیدا نشد. فایل یا میکروفون را بررسی کنید.','Check the audio track or microphone.'))")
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
        val pending=try{
            if(!recording || input!==Thread.currentThread())return
            rec.startRecording()
            check(rec.recordingState==AudioRecord.RECORDSTATE_RECORDING)
            val samples=ByteArray(3200)
            queue.captureAudio({recording && Thread.currentThread()==input}){
                val n=rec.read(samples,0,samples.size)
                if(n<=0)throw IOException()
                var peak=0
                for(i in 1 until n step 2)peak=maxOf(peak,kotlin.math.abs(samples[i].toInt()))
                js("level($peak)")
                Base64.encodeToString(samples,0,n,Base64.NO_WRAP)
            }
        }finally{rec.release()}
        if(pending!=null)emit(pending)
    }
    override fun onStop(){
        widgetTap=false
        super.onStop()
        if(recording){recording=false;js("stopped()")}
    }
    override fun onDestroy(){unregisterReceiver(panelReady);store.cancel();halt();web.destroy();super.onDestroy()}
}
