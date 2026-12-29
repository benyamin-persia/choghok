package ir.choghokvoice.app

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.SystemClock
import org.json.JSONArray
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

internal class ReleaseCheck(private val context: Context) {
    private val repo = "ohmydevops/choghok"
    private var nextCheck = 0L
    @Volatile var download: String? = null
        private set

    // A cold launch checks once. A later foreground visit can retry a failed check.
    @Synchronized fun start(show: (String) -> Unit) {
        val now = SystemClock.elapsedRealtime()
        if (now < nextCheck || download != null) return
        nextCheck = now + 60_000L
        thread(isDaemon = true, name = "ReleaseCheck") {
            try {
                val manager = context.getSystemService(ConnectivityManager::class.java)
                val network = manager.getNetworkCapabilities(manager.activeNetwork) ?: return@thread
                if (!network.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) return@thread
                val current = context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: return@thread
                val conn = URL("https://api.github.com/repos/$repo/releases?per_page=20").openConnection() as HttpsURLConnection
                val body = try {
                    conn.connectTimeout = 4000
                    conn.readTimeout = 6000
                    conn.instanceFollowRedirects = false
                    conn.setRequestProperty("User-Agent", "Choghok-Android")
                    if (conn.responseCode != 200) return@thread
                    conn.inputStream.bufferedReader().use { reader ->
                        val buf = CharArray(4096)
                        buildString {
                            while (true) {
                                val n = reader.read(buf)
                                if (n < 0) break
                                require(length+n <= 512*1024)
                                append(buf, 0, n)
                            }
                        }
                    }
                } finally { conn.disconnect() }
                val version = newerRelease(JSONArray(body), current)
                synchronized(this) { nextCheck = SystemClock.elapsedRealtime() + 6*60*60_000L }
                if (version != null) {
                    download = "https://github.com/$repo/releases/download/v$version/Choghok-$version.apk"
                    show(version)
                }
            } catch (_: Exception) {
                // Connectivity and release metadata are optional for transcription.
            }
        }
    }

    companion object {
        private val versionPattern = Regex("[0-9]{1,6}\\.[0-9]{1,6}(?:\\.[0-9]{1,6})?")
        private fun number(v: String) = (v.split('.').map { it.toLong() } + 0L)
            .take(3).fold(0L) { n, part -> n * 1_000_000 + part }

        internal fun newerRelease(releases: JSONArray, current: String): String? {
            if (!versionPattern.matches(current)) return null
            var best = current
            for (i in 0 until releases.length()) {
                val r = releases.optJSONObject(i) ?: continue
                if (r.optBoolean("draft", true) || r.optBoolean("prerelease", true)) continue
                val tag = r.optString("tag_name")
                val version = tag.removePrefix("v")
                if (tag == version || !versionPattern.matches(version) || number(version) <= number(best)) continue
                val files = r.optJSONArray("assets") ?: continue
                if ((0 until files.length()).any { j ->
                    val file = files.optJSONObject(j)
                    file?.optString("name") == "Choghok-$version.apk" &&
                        file.optString("state") == "uploaded" && file.optLong("size") > 0
                }) best = version
            }
            return best.takeIf { it != current }
        }
    }
}
