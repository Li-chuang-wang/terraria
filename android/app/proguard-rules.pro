# Keep the JS bridge used by CanvasContainer.saveImage().
-keepclassmembers class io.github.terramap.mobile.MainActivity$AndroidSaver {
    @android.webkit.JavascriptInterface <methods>;
}
