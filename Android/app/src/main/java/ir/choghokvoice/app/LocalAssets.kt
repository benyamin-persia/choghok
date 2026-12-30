package ir.choghokvoice.app

import android.webkit.*
import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.PowerManager
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.IOException
import java.util.zip.GZIPInputStream

internal const val origin = "https://local.invalid/"
internal fun WebView.enableLocalThreads() {
    // Only the bundled page can use shared memory. Older providers stay single-threaded.
    runCatching {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.CROSS_ORIGIN_ISOLATED_ALLOWLIST) &&
            WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
            WebViewCompat.getProfile(this).setCrossOriginIsolatedAllowlist(setOf(origin.trimEnd('/')))
        }
    }
}

private fun threadCount(context: Context): Int {
    val power = context.getSystemService(PowerManager::class.java)
    val activity = context.getSystemService(ActivityManager::class.java)
    val memory = ActivityManager.MemoryInfo().also(activity::getMemoryInfo)
    val freeMiB = memory.availMem / 1048576
    val cores = Runtime.getRuntime().availableProcessors()
    val heat = if (Build.VERSION.SDK_INT >= 29) power.currentThermalStatus else 0
    return when {
        power.isPowerSaveMode || memory.lowMemory || activity.isLowRamDevice ||
            heat >= 2 || freeMiB < 1024 || cores < 4 -> 1
        heat == 0 && freeMiB >= 2048 && cores >= 8 -> 4
        else -> 2
    }
}

internal fun localAssets(store:ModelStore):WebViewClient = object: WebViewClient(){
    override fun shouldOverrideUrlLoading(v: WebView,r: WebResourceRequest)=true
    override fun shouldInterceptRequest(v: WebView,r: WebResourceRequest):WebResourceResponse {
        val file=r.url.lastPathSegment.orEmpty()
        return try {
            if(!r.url.toString().startsWith(origin)||!file.matches(Regex("[a-z0-9._-]+"))) throw IOException()
            if (file == "threads") {
                val count = runCatching { threadCount(v.context) }.getOrDefault(1)
                return WebResourceResponse("text/plain","UTF-8",200,"OK",mapOf("Cache-Control" to "no-store"),count.toString().byteInputStream())
            }
            val raw=store.open(file)
            val stream=if(file.endsWith(".pack")) GZIPInputStream(raw,65536) else raw
            val mime=when(file.substringAfterLast('.')){
                "html" -> "text/html"
                "js" -> "application/javascript"
                "ttf" -> "font/ttf"
                "css" -> "text/css"
                "png" -> "image/png"
                "webp" -> "image/webp"
                "svg" -> "image/svg+xml"
                else -> "application/octet-stream"
            }
            WebResourceResponse(mime,if(mime.startsWith("text"))"UTF-8" else null,200,"OK",mapOf("Document-Isolation-Policy" to "isolate-and-require-corp"),stream)
        }catch(e: IOException){WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null)}
    }
}
