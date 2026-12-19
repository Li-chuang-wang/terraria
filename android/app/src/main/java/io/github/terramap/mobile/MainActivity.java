package io.github.terramap.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * TerraMap Android shell.
 *
 * The web app is served from the APK's assets through WebViewAssetLoader on
 * https://appassets.androidplatform.net/, which gives it a real https origin:
 * ES modules, module workers, fetch() and localStorage all behave as they do
 * on the web (a file:// page would break the worker and fetch).
 *
 * Builds web assets with Vite's default base "/" are served from the assets
 * root: /index.html -> assets/index.html and /assets/x.js -> assets/assets/x.js.
 */
public class MainActivity extends Activity {
    private static final String TAG = "TerraMap";
    private static final String APP_ORIGIN = "https://appassets.androidplatform.net";
    private static final String START_URL = APP_ORIGIN + "/index.html";
    private static final int REQUEST_FILE_CHOOSER = 1001;

    private WebView webView;
    @Nullable
    private ValueCallback<Uri[]> filePathCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0e0c13"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        // Do not let the system font size break the map layout: the page has
        // its own responsive type scale.
        settings.setTextZoom(100);
        // The map does its own pinch/pan in JS; disable WebView's own zoom.
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        // The app is fully offline; it only reads local assets.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(@NonNull WebView view, @NonNull WebResourceRequest request) {
                // Serves /index.html, /assets/*, /version.json and the guide
                // pages straight from assets/, without any network access.
                if (APP_ORIGIN.equals(request.getUrl().getScheme() + "://" + request.getUrl().getAuthority())) {
                    return assetLoader.shouldInterceptRequest(request.getUrl());
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(@NonNull WebView view, @NonNull WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("https".equals(url.getScheme()) && "appassets.androidplatform.net".equals(url.getHost())) {
                    return false; // stay inside the app for its own pages
                }
                // Everything else (wiki, GitHub, donate, guides on the site)
                // opens in the system browser so the loaded world is kept.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (ActivityNotFoundException ignored) {
                    // No browser installed: nothing we can do.
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(@NonNull WebView view,
                                             @NonNull ValueCallback<Uri[]> callback,
                                             @NonNull WebChromeClient.FileChooserParams params) {
                // Required for <input type="file">: without this, "Open World"
                // and "Open Folder" do nothing in a plain Android WebView.
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                // .wld has no registered MIME type, so allow any file and let
                // the picker show the user's world files.
                intent.setType("*/*");
                if (params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(Intent.createChooser(intent, getString(R.string.choose_world_file)), REQUEST_FILE_CHOOSER);
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
                return true;
            }
        });

        // Lets the page's "save image" button save a PNG into Downloads.
        webView.addJavascriptInterface(new AndroidSaver(), "AndroidSaver");

        // WebViewAssetLoader serves assets/index.html at /index.html. If the
        // web build was not copied into the APK, show a readable hint instead
        // of WebView's cryptic net::ERR_INVALID_RESPONSE page.
        boolean hasWebAssets;
        try (InputStream in = getAssets().open("index.html")) {
            hasWebAssets = true;
        } catch (IOException e) {
            hasWebAssets = false;
        }
        if (!hasWebAssets) {
            Log.e(TAG, "assets/index.html is missing from the APK");
            showMissingAssetsPage();
        } else if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    private void showMissingAssetsPage() {
        String html = "<!doctype html><html><head><meta charset=\"utf-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head>"
                + "<body style=\"background:#0e0c13;color:#f5efe6;font-family:sans-serif;"
                + "padding:24px;line-height:1.7\">"
                + "<h2>" + getString(R.string.assets_missing_title) + "</h2>"
                + "<p>" + getString(R.string.assets_missing_body) + "</p>"
                + "</body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        if (requestCode == REQUEST_FILE_CHOOSER) {
            if (filePathCallback != null) {
                Uri[] results = null;
                if (resultCode == RESULT_OK && data != null) {
                    if (data.getClipData() != null) {
                        int count = data.getClipData().getItemCount();
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidSaver");
            webView.destroy();
            webView = null;
        }
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        super.onDestroy();
    }

    /**
     * Receives a PNG as a data: URL from CanvasContainer.saveImage() and saves
     * it to Downloads/TerraMap (API 29+) or the app's Pictures folder (older).
     * Runs on WebView's JavaBridge thread, so file I/O is off the UI thread.
     */
    private class AndroidSaver {
        @JavascriptInterface
        public void savePng(String dataUrl, String filename) {
            try {
                String base64 = dataUrl;
                int comma = base64.indexOf(',');
                if (comma >= 0) {
                    base64 = base64.substring(comma + 1);
                }
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String safeName = sanitizeFilename(filename);

                final String savedPath;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    String relativePath = Environment.DIRECTORY_DOWNLOADS + "/TerraMap";
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath);
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        throw new IOException("Could not create a MediaStore entry");
                    }
                    try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                        if (out == null) {
                            throw new IOException("Could not open the MediaStore entry");
                        }
                        out.write(bytes);
                    }
                    values.clear();
                    values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                    savedPath = relativePath + "/" + safeName;
                } else {
                    File dir = new File(getExternalFilesDir(Environment.DIRECTORY_PICTURES), "TerraMap");
                    if (!dir.exists() && !dir.mkdirs()) {
                        throw new IOException("Could not create " + dir);
                    }
                    File file = new File(dir, safeName);
                    try (FileOutputStream out = new FileOutputStream(file)) {
                        out.write(bytes);
                    }
                    savedPath = file.getAbsolutePath();
                }

                runOnUiThread(() -> Toast.makeText(
                        MainActivity.this,
                        getString(R.string.image_saved, savedPath),
                        Toast.LENGTH_LONG).show());
            } catch (Exception e) {
                Log.e(TAG, "Saving image failed", e);
                runOnUiThread(() -> Toast.makeText(
                        MainActivity.this,
                        R.string.image_save_failed,
                        Toast.LENGTH_LONG).show());
            }
        }
    }

    private static String sanitizeFilename(@Nullable String filename) {
        String name = filename == null ? "" : filename.trim();
        if (name.isEmpty()) {
            name = "terramap.png";
        }
        name = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
        if (!name.toLowerCase().endsWith(".png")) {
            name += ".png";
        }
        return name;
    }
}
