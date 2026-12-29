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
import kotlin.concurrent.thread

@Suppress("DEPRECATION")
class FloatingService : Service() {
    companion object {
        const val READY="ir.choghokvoice.app.PANEL_READY"
        var active=false
            private set
    }
    private val main=Handler(Looper.getMainLooper())
    private val wm by lazy { getSystemService(WindowManager::class.java) }
    // Buffer up to 30 seconds while WebAssembly initializes on slower devices.
    private val queue=ArrayBlockingQueue<String>(300)
    private val checkWindow=object:Runnable {
        override fun run(){
            if(!Settings.canDrawOverlays(this@FloatingService)){
                finishWindow()
                return
            }
            if(running && !getSystemService(PowerManager::class.java).isInteractive)stopListening()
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
    private fun announce(){
        if(windowReady && audioReady && running && !announced){
            announced=true
            sendBroadcast(Intent(READY).setPackage(packageName))
        }
    }
    @Volatile private var running=false
    private var reader:Thread?=null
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
        active=true
        device=intent.getBooleanExtra("device",false)
        english=intent.getBooleanExtra("english",false)
        try {
            check(Settings.canDrawOverlays(this))
            val channel="live"
            getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(channel,t("شنیدن زنده","Live audio"),NotificationManager.IMPORTANCE_LOW))
            val close=PendingIntent.getService(this,0,Intent(this,FloatingService::class.java).setAction("close"),
                PendingIntent.FLAG_IMMUTABLE)
            val note=Notification.Builder(this,channel).setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle(if(device)t("صدای گوشی","Device audio") else t("میکروفون","Microphone"))
                .setContentText(t("چغک در حال شنیدن است","Choghok is listening"))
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
        web?.takeIf{it.isAttachedToWindow}?.let{it.invalidateOutline();wm.updateViewLayout(it,layout)}
    }
    override fun onConfigurationChanged(config:android.content.res.Configuration){
        super.onConfigurationChanged(config)
        position()
    }
    private fun showWindow(intent:Intent){
        val view=WebView(this)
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
            val rec=builder.build()
            try{
                if(!running)return
                rec.startRecording()
                check(rec.recordingState==AudioRecord.RECORDSTATE_RECORDING)
                main.post{audioReady=true;announce()}
                val bytes=ByteArray(3200)
                while(running){
                    val n=rec.read(bytes,0,bytes.size)
                    check(n>0)
                    queue.put(Base64.encodeToString(bytes,0,n,Base64.NO_WRAP))
                }
            }finally{rec.release()}
        }catch(_:Exception){if(running)main.post{failure()}}
    }
    inner class Controls {
        @JavascriptInterface fun next()=queue.poll()?:if(running || reader?.isAlive==true)"" else "end"
        @JavascriptInterface fun stop(){main.post{stopListening()}}
        @JavascriptInterface fun close(){main.post{finishWindow()}}
        @JavascriptInterface fun error(){main.post{failure()}}
        @JavascriptInterface fun ready(){main.post{windowReady=true;announce()}}
        @JavascriptInterface fun resize(value:Int){main.post{
            mode=value.coerceIn(0,2)
            position()
        }}
        @JavascriptInterface fun copy(text:String):Boolean=runCatching {
            getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Choghok",text))
        }.isSuccess
    }
    private fun failure(){
        Toast.makeText(this,t("شروع ناموفق بود. مجوز صدا و نمایش شناور را بررسی کنید.",
            "Could not start. Check audio and overlay access."),Toast.LENGTH_LONG).show()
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
        main.removeCallbacks(checkWindow)
        stopListening()
        web?.let{if(it.isAttachedToWindow)wm.removeViewImmediate(it);it.destroy()}
        web=null
        active=false
        super.onDestroy()
    }
}
