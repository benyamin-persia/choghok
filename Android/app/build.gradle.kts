plugins { id("com.android.application") version "9.5.3" }
android {
    namespace = "ir.choghokvoice.app"
    compileSdk { version = release(37) }
    defaultConfig {
        applicationId = "ir.choghokvoice.app"
        minSdk = 28
        targetSdk = 37
        versionCode = 16
        versionName = "1.4.7"
    }
    val bundle = providers.gradleProperty("bundleLanguages").orNull ?: "fa"
    if (bundle in listOf("bilingual","standard","extended")) sourceSets.getByName("main").assets.srcDir("src/english/assets")
    if (bundle in listOf("standard","extended")) sourceSets.getByName("main").assets.srcDir("src/standard/assets")
    if (bundle == "extended") sourceSets.getByName("main").assets.srcDir("src/extended/assets")
    androidResources { noCompress += "pack" }
    buildTypes {
        release {
            optimization { enable = true }
        }
    }
}
dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
    implementation("androidx.core:core:1.16.0")
    implementation("androidx.collection:collection:1.5.0")
    implementation("androidx.annotation:annotation:1.9.1")
    implementation("androidx.lifecycle:lifecycle-runtime:2.9.4")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
