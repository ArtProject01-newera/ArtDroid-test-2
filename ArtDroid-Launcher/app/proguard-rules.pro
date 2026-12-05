# ArtDroid Launcher ProGuard / R8 Rules
-keepclassmembers class * {
    @androidx.room.Entity <fields>;
}
-keep class com.artdroid.launcher.Models.** { *; }
-keep class com.artdroid.launcher.Database** { *; }
-dontwarn java.lang.invoke.StringConcatFactory
