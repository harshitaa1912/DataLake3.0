# DataLake 3.0 – ProGuard Rules
# Keep React Native
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# Keep MLKit face detection
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.** { *; }

# Keep SQLite
-keep class org.sqlite.** { *; }
-keep class org.sqlite.database.** { *; }

# Keep react-native-camera
-keep class org.reactnative.camera.** { *; }

# Keep react-native-fs
-keep class com.rnfs.** { *; }

# Keep MMKV
-keep class com.tencent.mmkv.** { *; }

# General Android
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception

# Remove verbose logging in release
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}
