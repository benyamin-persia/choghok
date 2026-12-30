package ir.choghokvoice.app

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
import android.graphics.*
import android.media.*
import android.media.projection.*
import android.os.*
import android.provider.Settings
import android.util.Base64
import android.view.*
import android.webkit.*
import android.widget.Toast
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

// A stalled recognizer must not hold the microphone open after Stop. Return the
// last chunk to the reader to enqueue after releasing AudioRecord.
internal inline fun ArrayBlockingQueue<String>.captureAudio(
    active:()->Boolean, readChunk:()->String
):String? {
    while(active()){
        val chunk=readChunk()
        while(!offer(chunk,100,TimeUnit.MILLISECONDS)){
            if(!active())return chunk
        }
    }
    return null
}

@Suppress("DEPRECATION")
class FloatingService : Service() {
    companion object {
        const val READY="ir.choghokvoice.app.PANEL_READY"
        const val CHANGED="ir.choghokvoice.app.PANEL_CHANGED"
        private const val TYPING_TIMEOUT_MS=60_000L
        @Volatile var modeName=""
            private set
        val active get()=modeName.isNotEmpty()
    }
    private val main=Handler(Looper.getMainLooper())
    private val wm by lazy { getSystemService(WindowManager::class.java) }
    // Buffer up to 30 seconds while WebAssembly initializes on slower devices.
    private val queue=ArrayBlockingQueue<String>(300)
    private var disconnectedChecks=0
    private val checkWindow=object:Runnable {
        override fun run(){
            if(typing && Build.VERSION.SDK_INT>=33){
                if((!modelReady || dictating) && SystemClock.uptimeMillis()-lastProgress>TYPING_TIMEOUT_MS){
                    recognitionFailed()
                    return
                }
                // Permission changes can briefly rebind accessibility on Samsung devices.
                val service=TypingService.connected
                if(service==null){
                    cancelTyping()
                    if(++disconnectedChecks>=3){
                        failure(t("ارتباط با تایپ صوتی چغک قطع شد. دسترس‌پذیری را بررسی کن.",
                            "Choghok voice typing disconnected. Check Accessibility settings."))
                        return
                    }
                }else{
                    disconnectedChecks=0
                    if(!service.enabled){
                        service.attach(this@FloatingService)
                        updateButton()
                    }else service.refresh()
                    if(!service.enabled)return
                    announce(typingAttached=true)
                }
                if(running && !getSystemService(PowerManager::class.java).isInteractive)cancelTyping()
            }else if(!Settings.canDrawOverlays(this@FloatingService)){
                failure(t("اجازه نمایش روی برنامه‌های دیگر لغو شد. زیرنویس متوقف شد.",
                    "Display over other apps was revoked. Captions stopped."))
                return
            }
            if(!typing && running && !getSystemService(PowerManager::class.java).isInteractive)stopListening()
            main.postDelayed(this,1500)
        }
    }
    private var web:WebView?=null
    private var projection:MediaProjection?=null
    private var device=false
    private var english=false
    private var mode=0 // 0 listening pill, 1 two-line captions, 2 expanded
    private var anchored=true
    private var windowReady=false
    private var audioReady=false
    private var announced=false
    private fun announce(typingAttached:Boolean=false){
        if(!announced && (typingAttached || (!typing && windowReady && audioReady && running))){
            announced=true
            sendBroadcast(Intent(READY).setPackage(packageName))
        }
    }
    @Volatile private var running=false
    @Volatile private var reader:Thread?=null
    private val layout=WindowManager.LayoutParams(
        0,0,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
        PixelFormat.TRANSLUCENT
    ).apply { gravity=Gravity.TOP or Gravity.LEFT }
    private fun dp(n:Int)=(n*resources.displayMetrics.density).toInt()
    private fun t(fa:String,en:String)=if(english)en else fa
    override fun onBind(intent:Intent?)=null

    override fun onStartCommand(intent:Intent?, flags:Int, id:Int):Int {
        if(intent==null || intent.action=="close"){
            finishWindow()
            return START_NOT_STICKY
        }
        if(active)return START_NOT_STICKY
        typing=intent.getBooleanExtra("typing",false)
        modeName=if(typing)"typing" else "device"
        device=intent.getBooleanExtra("device",false)
        english=intent.getBooleanExtra("english",false)
        try {
            check(typing || Settings.canDrawOverlays(this))
            val channel="live"
            getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(channel,t("شنیدن زنده","Live audio"),NotificationManager.IMPORTANCE_LOW))
            val close=PendingIntent.getService(this,0,Intent(this,FloatingService::class.java).setAction("close"),
                PendingIntent.FLAG_IMMUTABLE)
            val note=Notification.Builder(this,channel).setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle(if(device)t("صدای گوشی","Device audio") else t("میکروفون","Microphone"))
                .setContentText(if(typing)t("تایپ شناور فعال است","Floating typing enabled") else t("چغک در حال شنیدن است","Choghok is listening"))
                .setOngoing(true).addAction(android.R.drawable.ic_delete,t("بستن","Close"),close).build()
            if(Build.VERSION.SDK_INT>=29)startForeground(11,note,when{
                device->ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
                Build.VERSION.SDK_INT>=30->ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                else->0
            }) else startForeground(11,note)
            if(device){
                val grant=checkNotNull(intent.getParcelableExtra<Intent>("projection"))
                projection=checkNotNull(getSystemService(MediaProjectionManager::class.java)
                    .getMediaProjection(Activity.RESULT_OK,grant))
                projection!!.registerCallback(object:MediaProjection.Callback(){
                    override fun onStop(){ if(running)stopListening() }
                },main)
            }
            if(typing && Build.VERSION.SDK_INT>=33){
                speechCode=intent.getStringExtra("code").orEmpty()
                lastProgress=SystemClock.uptimeMillis()
                showWindow(intent)
                // Accessibility may still be rebinding after the permission dialog.
                checkWindow.run()
                return START_NOT_STICKY
            }
            showWindow(intent)
            running=true
            main.postDelayed(checkWindow,1500)
            reader=thread(name="FloatingAudio"){ capture() }
        }catch(_:Exception){failure()}
        return START_NOT_STICKY
    }

    private fun position(){
        val bounds=resources.displayMetrics
        val oldWidth=layout.width
        val oldHeight=layout.height
        layout.width=minOf(dp(when(mode){0->226;1->350;else->350}),bounds.widthPixels-dp(16))
        layout.height=dp(when(mode){0->52;1->72;else->minOf(312,resources.configuration.screenHeightDp-60).coerceAtLeast(166)})
        if(anchored){
            layout.x=(bounds.widthPixels-layout.width)/2
            layout.y=bounds.heightPixels-layout.height-dp(136)
        }else{
            layout.x+=(oldWidth-layout.width)/2
            layout.y+=oldHeight-layout.height
        }
        layout.x=layout.x.coerceIn(0,maxOf(0,bounds.widthPixels-layout.width))
        layout.y=layout.y.coerceIn(0,maxOf(0,bounds.heightPixels-layout.height-dp(48)))
        web?.takeIf{it.isAttachedToWindow}?.let{
            it.invalidateOutline()
            try{wm.updateViewLayout(it,layout)}catch(_:RuntimeException){failure()}
        }
    }
    override fun onConfigurationChanged(config:android.content.res.Configuration){
        super.onConfigurationChanged(config)
        position()
    }
    private fun showWindow(intent:Intent){
        val view=WebView(this).apply { enableLocalThreads() }
        web=view
        view.setBackgroundColor(Color.TRANSPARENT)
        view.outlineProvider=object:ViewOutlineProvider(){
            override fun getOutline(v:View,outline:Outline){
                outline.setRoundRect(0,0,v.width,v.height,dp(if(mode==2)20 else 26).toFloat())
            }
        }
        view.clipToOutline=true
        view.settings.apply { javaScriptEnabled=true; allowFileAccess=false; allowContentAccess=false }
        view.webViewClient=localAssets(ModelStore(this){_,_->})
        view.addJavascriptInterface(Controls(),"Panel")
        if(typing){
            val url=android.net.Uri.parse(origin+"typing.html").buildUpon()
            for(key in listOf("code","model"))url.appendQueryParameter(key,intent.getStringExtra(key))
            view.loadUrl(url.build().toString())
            return
        }
        var dx=0f
        var dy=0f
        var dragging=false
        var moved=false
        val slop=ViewConfiguration.get(this).scaledTouchSlop
        view.setOnTouchListener { _,e->
            when(e.actionMasked){
                MotionEvent.ACTION_DOWN->{
                    moved=false
                    val actions=dp(if(mode==1)114 else 46)
                    dragging=(mode!=2 || e.y<dp(46)) &&
                        e.x>(if(english)dp(46) else actions) &&
                        e.x<layout.width-(if(english)actions else dp(46))
                    dx=e.rawX-layout.x
                    dy=e.rawY-layout.y
                }
                MotionEvent.ACTION_MOVE->if(dragging){
                    if(!moved && kotlin.math.abs(e.rawX-dx-layout.x)<slop &&
                        kotlin.math.abs(e.rawY-dy-layout.y)<slop)return@setOnTouchListener true
                    moved=true
                    anchored=false
                    layout.x=(e.rawX-dx).toInt()
                    layout.y=(e.rawY-dy).toInt()
                    position()
                }
                MotionEvent.ACTION_UP->if(dragging && !moved && mode!=2)view.evaluateJavascript("expand()",null)
            }
            dragging
        }
        position()
        wm.addView(view,layout)
        val url=android.net.Uri.parse(origin+"panel.html").buildUpon()
        for(key in listOf("code","model"))url.appendQueryParameter(key,intent.getStringExtra(key))
        url.appendQueryParameter("device",device.toString()).appendQueryParameter("en",english.toString())
        view.loadUrl(url.build().toString())
    }

    // Measure five consecutive slices of the same signed PCM16 buffer sent to ASR.
    private class LevelMeter {
        private var floor=-72.0
        fun levels(bytes:ByteArray,count:Int):FloatArray {
            val samples=count/2
            return FloatArray(5){bar->
                val from=samples*bar/5
                val end=samples*(bar+1)/5
                var power=0.0
                for(i in from until end){
                    val sample=(bytes[2*i].toInt() and 255) or (bytes[2*i+1].toInt() shl 8)
                    power+=sample.toDouble()*sample
                }
                val mean=power/(end-from).coerceAtLeast(1)
                // Follow quiet rooms quickly, steady background noise slowly.
                val db=10*kotlin.math.log10(mean.coerceAtLeast(1.0)/(32768.0*32768.0))
                val baseline=(db+5).coerceIn(-72.0,-48.0)
                floor+=(baseline-floor)*(if(baseline<floor).18 else .012)
                ((db-floor)/(-25-floor)).toFloat().coerceIn(0f,1f)
            }
        }
    }
    private fun capture(){
        try{
            val format=AudioFormat.Builder().setSampleRate(16000).setChannelMask(AudioFormat.CHANNEL_IN_MONO)
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build()
            val builder=AudioRecord.Builder().setAudioFormat(format)
                .setBufferSizeInBytes(maxOf(32000,AudioRecord.getMinBufferSize(16000,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT)*2))
            if(device && Build.VERSION.SDK_INT>=29){
                builder.setAudioPlaybackCaptureConfig(AudioPlaybackCaptureConfiguration.Builder(checkNotNull(projection))
                    .addMatchingUsage(AudioAttributes.USAGE_MEDIA).addMatchingUsage(AudioAttributes.USAGE_GAME)
                    .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN).build())
            }else{
                check(!device)
                builder.setAudioSource(MediaRecorder.AudioSource.MIC)
            }
            if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
                throw SecurityException("Microphone access revoked")
            val rec=builder.build()
            val pending=try{
                if(!running)return
                rec.startRecording()
                check(rec.recordingState==AudioRecord.RECORDSTATE_RECORDING)
                main.post{audioReady=true;announce()}
                val meter=if(typing)LevelMeter() else null
                val bytes=ByteArray(3200)
                queue.captureAudio({running}){
                    val n=rec.read(bytes,0,bytes.size)
                    check(n>0)
                    if(meter!=null && Build.VERSION.SDK_INT>=33){
                        val levels=meter.levels(bytes,n)
                        main.post { if(running)TypingService.connected?.showLevels(this,levels) }
                    }
                    Base64.encodeToString(bytes,0,n,Base64.NO_WRAP)
                }
            }finally{rec.release()}
            if(pending!=null)queue.put(pending)
        }catch(_:Exception){if(running)main.post{failure()}}
    }
    private var typing=false
    private var dictating=false
    private var modelReady=false
    @Volatile private var lastProgress=0L
    private var cancelled=false
    private var speechCode=""
    private val typingLanguage by lazy {
        speechCode.substringBefore('-').substringBefore('_').uppercase()
    }
    private fun updateButton(){
        if(Build.VERSION.SDK_INT>=33)TypingService.connected?.showState(running,dictating,typingLanguage,when{
            running->t("پایان تایپ صوتی","Finish voice typing")
            dictating->t("پردازش","Processing")
            else->t("تایپ صوتی","Voice typing")
        })
    }
    fun toggleTyping(){
        if(!typing)return
        if(running){
            running=false
        }else if(!dictating){
            if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
                failure(t("اجازه میکروفون لغو شد. در چغک دوباره تایپ شناور را بزن و اجازه بده.",
                    "Microphone permission was revoked. Tap Voice typing in Choghok to grant access again."))
                return
            }
            if(getSystemService(AudioManager::class.java).isMicrophoneMute){
                Toast.makeText(this,t("میکروفون خاموش است. دسترسی میکروفون را در تنظیمات سریع روشن کن و دوباره بزن.",
                    "Microphone is muted. Turn on Mic access in Quick Settings and try again."),Toast.LENGTH_LONG).show()
                return
            }
            cancelled=false
            queue.clear()
            try{
                if(Build.VERSION.SDK_INT>=33 && TypingService.connected?.beginTyping()!=true){
                    typingUnconfirmed()
                    return
                }
                dictating=true
                running=true
                reader=thread(name="TypingAudio"){ capture() }
                if(modelReady)beginDictation()
            }catch(_:Exception){failure();return}
        }
        updateButton()
    }
    private fun beginDictation(){
        lastProgress=SystemClock.uptimeMillis()
        web?.evaluateJavascript("beginDictation()",null)
    }
    fun cancelTyping(fieldChanged:Boolean=false){
        if(!dictating || cancelled)return
        cancelled=true
        running=false
        queue.clear()
        updateButton()
        if(fieldChanged)Toast.makeText(this,t("کادر یا محل تایپ تغییر کرد. ضبط متوقف شد.",
            "The field or cursor changed. Recording stopped."),Toast.LENGTH_SHORT).show()
    }
    fun typingUnconfirmed(){
        Toast.makeText(this,t("اگر متن وارد نشد، از کادر خارج شو و دوباره روی آن بزن.",
            "If no text appeared, leave the field and tap it again."),Toast.LENGTH_LONG).show()
    }
    private fun writeTyping(text:String,final:Boolean){
        if(!dictating || web==null || cancelled || Build.VERSION.SDK_INT<33)return
        if(TypingService.connected?.writeSpeech(text,final)!=true){
            cancelTyping(fieldChanged=true)
        }else if(final && text.isBlank()){
            Toast.makeText(this,t("گفتاری شنیده نشد","No speech detected"),Toast.LENGTH_SHORT).show()
        }
    }
    private fun completeTyping(text:String){
        if(!typing || web==null)return
        writeTyping(text,true)
        if(Build.VERSION.SDK_INT>=33)TypingService.connected?.endTyping()
        dictating=false
        updateButton()
    }
    inner class Controls {
        @JavascriptInterface fun loaded(){main.post{
            if(typing && !modelReady){
                modelReady=true
                if(dictating)beginDictation()
            }
        }}
        @JavascriptInterface fun preview(text:String){main.post{writeTyping(text,false)}}
        @JavascriptInterface fun insert(text:String){main.post{completeTyping(text)}}
        @JavascriptInterface fun next():String {
            if(typing)lastProgress=SystemClock.uptimeMillis()
            val reading=running || reader?.isAlive==true
            val chunk=if(typing && reading)queue.poll(110,TimeUnit.MILLISECONDS) else queue.poll()
            return chunk ?: if(reading)"" else "end"
        }
        @JavascriptInterface fun stop(){main.post{stopListening()}}
        @JavascriptInterface fun close(){main.post{finishWindow()}}
        @JavascriptInterface fun error(){main.post{recognitionFailed()}}
        @JavascriptInterface fun ready(){main.post{windowReady=true;announce()}}
        @JavascriptInterface fun resize(value:Int){main.post{
            mode=value.coerceIn(0,2)
            position()
        }}
        @JavascriptInterface fun copy(text:String):Boolean=runCatching {
            getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Choghok",text))
        }.isSuccess
    }
    private fun recognitionFailed(){
        failure(t("تبدیل گفتار متوقف شد. چغک را باز کن و دوباره تلاش کن.",
            "Speech recognition stopped. Open Choghok and try again."))
    }
    fun typingWindowLost(){
        failure(t("نمایش دکمه تایپ ممکن نیست. دسترس‌پذیری تایپ صوتی چغک را بررسی کن.",
            "Cannot show the typing button. Check Choghok voice typing in Accessibility."))
    }
    private fun failure(message:String?=null){
        val reason=message?:if(typing)t("تایپ متوقف شد. دسترسی میکروفون و دسترس‌پذیری را بررسی کن.",
            "Typing stopped. Check microphone and accessibility access.")
        else t("شروع ناموفق بود. مجوز صدا و نمایش شناور را بررسی کنید.",
            "Could not start. Check audio and overlay access.")
        Toast.makeText(this,reason,Toast.LENGTH_LONG).show()
        finishWindow()
    }
    private fun stopListening(){
        running=false
        reader?.interrupt()
        projection?.stop()
        projection=null
        stopForeground(STOP_FOREGROUND_REMOVE)
    }
    private fun finishWindow(){
        stopListening()
        stopSelf()
    }
    override fun onDestroy(){
        if(typing && Build.VERSION.SDK_INT>=33)TypingService.connected?.attach(null)
        main.removeCallbacksAndMessages(null)
        stopListening()
        web?.let{
            if(it.isAttachedToWindow)runCatching{wm.removeViewImmediate(it)}
            it.destroy()
        }
        web=null
        modeName=""
        sendBroadcast(Intent(CHANGED).setPackage(packageName))
        super.onDestroy()
    }
}
