package ir.choghokvoice.app

import android.webkit.*
import java.io.IOException
import java.util.zip.GZIPInputStream

internal const val origin = "https://local.invalid/"
internal fun localAssets(store:ModelStore):WebViewClient = object: WebViewClient(){
    override fun shouldOverrideUrlLoading(v: WebView,r: WebResourceRequest)=true
    override fun shouldInterceptRequest(v: WebView,r: WebResourceRequest):WebResourceResponse {
        val file=r.url.lastPathSegment.orEmpty()
        return try {
            if(!r.url.toString().startsWith(origin)||!file.matches(Regex("[a-z0-9._-]+"))) throw IOException()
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
            WebResourceResponse(mime,if(mime.startsWith("text"))"UTF-8" else null,stream)
        }catch(e: IOException){WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null)}
    }
}
