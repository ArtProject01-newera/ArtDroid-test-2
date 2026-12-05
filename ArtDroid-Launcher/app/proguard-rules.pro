# ArtDroid Launcher ProGuard / R8 Rules
-keepclassmembers class * {
    @androidx.room.Entity <fields>;
}
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.artdroid.launcher.AndroidNativeBridge { *; }
-keep class com.artdroid.launcher.Models.** { *; }
-keep class com.artdroid.launcher.Database** { *; }
-dontwarn java.lang.invoke.StringConcatFactory
