plugins { id("com.android.application") version "9.5.3" }
android {
    namespace = "ir.choghokvoice.app"
    compileSdk { version = release(37) }
    defaultConfig {
        applicationId = "ir.choghokvoice.app"
        minSdk = 28
        targetSdk = 37
        versionCode = 1
        versionName = "0.1"
    }
    androidResources { noCompress += listOf("pack","wasm") }
}
