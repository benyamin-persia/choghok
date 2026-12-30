package ir.choghokvoice.app

import android.Manifest.permission.RECORD_AUDIO
import android.app.Activity
import android.app.admin.DevicePolicyManager
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.UserManager
import android.provider.Settings
import org.json.JSONObject

/** Re-check the actual grant after each system screen. Never reuse projection consent. */
@Suppress("DEPRECATION")
internal class RecordingAccess(
    private val activity: Activity,
    private val problem: (String,String) -> Unit,
    private val ready: (String,Intent) -> Unit
) {
    companion object {
        const val AUDIO=10
        const val OVERLAY=11
        const val ACCESSIBILITY=12
        const val PROJECTION=13
        const val APP_INFO=14
        const val PRIVACY=15
    }
    private val sdk=Build.VERSION.SDK_INT
    private val prefs=activity.getSharedPreferences("access",Activity.MODE_PRIVATE)
    private val appUri=Uri.parse("package:${activity.packageName}")
    private val users=activity.getSystemService(UserManager::class.java)
    private fun granted()=activity.checkSelfPermission(RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED
    private fun rationale()=activity.shouldShowRequestPermissionRationale(RECORD_AUDIO)
    private fun connected()=Build.VERSION.SDK_INT>=33 && TypingService.connected!=null
    private fun muted()=activity.getSystemService(AudioManager::class.java).isMicrophoneMute
    private fun useSettings()=!rationale() && prefs.getBoolean("audioDenied",false)
    private fun blocked(kind:String):String = when {
        kind=="typing" && sdk<33 -> "typingVersion"
        kind=="device" && sdk<29 -> "deviceVersion"
        !granted() && activity.packageManager.isPermissionRevokedByPolicy(RECORD_AUDIO,activity.packageName) -> "audioPolicy"
        kind=="device" && users.hasUserRestriction(UserManager.DISALLOW_CREATE_WINDOWS) -> "overlayPolicy"
        kind=="device" && runCatching {
            activity.getSystemService(DevicePolicyManager::class.java).getScreenCaptureDisabled(null)
        }.getOrDefault(false) -> "capturePolicy"
        kind=="device" -> ""
        !activity.packageManager.hasSystemFeature(PackageManager.FEATURE_MICROPHONE) -> "noMic"
        users.hasUserRestriction(UserManager.DISALLOW_UNMUTE_MICROPHONE) -> "micPolicy"
        else -> ""
    }
    fun snapshot()=JSONObject().apply {
        put("sdk",sdk)
        put("release",Build.VERSION.RELEASE)
        put("brand",Build.BRAND)
        put("maker",Build.MANUFACTURER)
        put("locale",activity.resources.configuration.locales[0].language)
        put("app",activity.applicationInfo.loadLabel(activity.packageManager).toString())
        put("service",activity.getString(R.string.typing_label))
        put("mic",granted())
        put("settings",!granted() && useSettings())
        put("muted",muted())
        put("overlay",Settings.canDrawOverlays(activity))
        put("connected",connected())
        put("active",FloatingService.modeName)
        for(kind in listOf("mic","typing","device"))put(kind+"Block",blocked(kind))
    }.toString()

    private class Request(val kind:String,val intent:Intent){
        val visited=mutableSetOf<Int>()
        var waiting=0
        var checks=0
    }
    private var request:Request?=null
    private var resumed=false
    fun onPause(){resumed=false}
    fun onResume(){
        resumed=true
        advance()
    }
    fun begin(kind:String,intent:Intent){
        if(request!=null || !resumed)return problem(kind,"busy")
        request=Request(kind,intent)
        advance()
    }
    fun cancel(){request=null}
    private fun fail(reason:String){
        val kind=request?.kind?:return
        request=null
        problem(kind,reason)
    }
    // A restricted settings warning is not detectable through a public API.
    // Open App info only on explicit request, without starting a recording on return.
    fun appInfo(){
        try{
            activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,appUri))
        }catch(_:RuntimeException){problem("typing","missing")}
    }
    private fun launch(code:Int,intent:Intent){
        val current=request?:return
        current.waiting=code
        current.visited.add(code)
        try{
            activity.startActivityForResult(intent,code)
        }catch(_:RuntimeException){
            if(code==OVERLAY && intent.data!=null)launch(code,Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION))
            else fail("missing")
        }
    }
    private fun advance(){
        val current=request?:return
        if(!resumed || current.waiting!=0)return
        val kind=current.kind
        try{
            val reason=blocked(kind)
            when {
                reason.isNotEmpty()->fail(reason)
                FloatingService.active->fail("busy")
                kind!="device" && muted()->{
                    if(PRIVACY in current.visited || sdk<31)fail("muted")
                    else launch(PRIVACY,Intent(Settings.ACTION_PRIVACY_SETTINGS))
                }
                kind=="typing" && !connected()->{
                    if(ACCESSIBILITY !in current.visited)
                        launch(ACCESSIBILITY,Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                    // Android may bind the service just after returning from Settings.
                    else if(current.checks++<8)activity.window.decorView.postDelayed({
                        if(request===current)advance()
                    },150)
                    else fail("accessibility")
                }
                kind=="device" && !Settings.canDrawOverlays(activity)->{
                    if(OVERLAY in current.visited)fail("overlay")
                    else launch(OVERLAY,Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).apply {
                        if(sdk<30)data=appUri
                    })
                }
                !granted()->when{
                    APP_INFO in current.visited || AUDIO in current.visited -> fail("audio")
                    useSettings()->launch(APP_INFO,Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,appUri))
                    else->{
                        current.waiting=AUDIO
                        current.visited.add(AUDIO)
                        activity.requestPermissions(arrayOf(RECORD_AUDIO),AUDIO)
                    }
                }
                kind=="device" && !current.intent.hasExtra("projection")->{
                    launch(PROJECTION,activity.getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent())
                }
                else->{
                    prefs.edit().remove("audioDenied").apply()
                    ready(kind,current.intent)
                    request=null
                }
            }
        }catch(_:RuntimeException){fail("start")}
    }
    fun audioResult(results:IntArray){
        val current=request?:return
        if(current.waiting!=AUDIO)return
        current.waiting=0
        if(results.firstOrNull()!=PackageManager.PERMISSION_GRANTED){
            if(results.isNotEmpty())prefs.edit().putBoolean("audioDenied",!rationale()).apply()
            fail("audio")
        }else advance()
    }
    fun result(code:Int,result:Int,data:Intent?){
        val current=request?:return
        if(code!=current.waiting)return
        current.waiting=0
        if(code==PROJECTION){
            if(result!=Activity.RESULT_OK || data==null)return fail("projection")
            current.intent.putExtra("projection",data)
        }
        advance()
    }
}
