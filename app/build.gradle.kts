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
dependencies {
    implementation("androidx.core:core:1.16.0")
    implementation("androidx.collection:collection:1.5.0")
    implementation("androidx.annotation:annotation:1.9.1")
    implementation("androidx.lifecycle:lifecycle-runtime:2.9.4")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
