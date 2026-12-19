# TerraMap 手机版（安卓优先，Gradle 工程）

本仓库是在 [TerraMap/terramap.github.io](https://github.com/TerraMap/terramap.github.io) 基础上做的手机/触摸适配版本，并附带一个可直接用 Gradle 编译的安卓 WebView 壳（`android/`）。桌面端行为保持不变。

## 一、手机端网页改动

| 文件 | 改动 |
|---|---|
| `src/hooks/useMobile.ts`（新增） | 检测「窄屏 + 触摸」手机设备；监听 `visualViewport`，软键盘弹出时更新 `--app-vh`，避免输入时布局被键盘遮挡 |
| `src/components/MobileHeader.tsx`（新增） | 手机顶部栏：TerraMap、当前世界名、打开世界、重新加载、主题、语言、更多（赞助/GitHub/关于/指南） |
| `src/components/MobileNav.tsx`（新增） | 手机底部操作栏：更多菜单（信息面板、电线、传送塔、前往坐标/地牢/出生点、隐藏指示器、遮罩透明度、重新加载、保存图片）、选择方块、高亮、清除、上一处/下一处、放大/缩小、适应屏幕 |
| `src/components/CoordinateModal.tsx`（新增） | 替代 `window.prompt()` 的坐标输入弹窗（安卓 WebView 默认不弹 prompt） |
| `src/components/StatusBar.tsx` | 移除底部 `FooterAd`（广告与“捐助 / 在 GitHub 上点星”支持条），状态栏只保留方块信息 |
| `src/components/CanvasContainer.tsx` | 触摸点选：单指轻点选取；第二根手指出现即视为平移/捏合，不触发点选；触摸双击隐藏指示器；鼠标悬停仅鼠标触发；画布禁用页面滚动/文本选择/长按菜单；`saveImage` 支持原生 `AndroidSaver` 桥接 |
| `src/hooks/usePanZoom.ts` | 开启 `pinchAndPan`（双指缩放时仍可平移），保留 `touch-action: none` |
| `src/hooks/useTileSelection.ts` | 「前往位置」不再用 `prompt()`，改为回调让 UI 弹坐标窗 |
| `src/AppContent.tsx` | 手机端渲染 `MobileHeader` + `MobileNav`；桌面导航栏保留挂载但隐藏（保证打开文件的 `<input>` ref 不失效）；接入坐标弹窗；移除只被 FooterAd 使用的 `worldLoadCount` 状态 |
| `src/index.css` | 移动端样式：安全区、触摸目标 44px、输入框 16px 防聚焦缩放、底部栏、帮助页窄屏内边距、`--app-vh` |
| `index.html` | viewport 增加 `viewport-fit=cover, maximum-scale=1, user-scalable=no` |
| `src/i18n/*.json` | 新增 `go_to_location_title`、`x_coordinate`、`y_coordinate`（中/英/西/葡/俄） |

## 二、安卓 Gradle 工程

目录：`android/`

- AGP 8.7.3，Gradle Wrapper 8.9，`compileSdk 35`，`targetSdk 34`，`minSdk 24`，JDK 17。
- 只有一个依赖：`androidx.webkit:webkit:1.12.1`（用于 `WebViewAssetLoader`）。
- 没有 `INTERNET` 权限：世界文件全部在本地解析，页面资源全部在 APK 内。
- 页面通过 `WebViewAssetLoader` 挂在 `https://appassets.androidplatform.net/`，即 `assets/index.html`、`assets/assets/*.js`。
  - 用 https 源而不是 `file://`，是为了让 ES Module、module Worker、`fetch()`、`localStorage` 都正常工作。
- `MainActivity.java` 已内置：
  - `onShowFileChooser`：`<input type="file">` 可以选 `.wld` 世界文件（不实现的话在 WebView 里点「打开世界」没反应）；
  - `shouldOverrideUrlLoading`：站内页面（about、指南等）在 App 内打开，外链用系统浏览器打开；
  - 返回键：先 `WebView.goBack()`，首页再退出；
  - `AndroidSaver` JS 桥：底部栏「保存图片」把 PNG 存到 `Download/TerraMap`（Android 10+；更老系统存到应用 Pictures 目录）；
  - 旋转屏幕不重建 Activity（`configChanges`），由网页自身响应式适配。

### 固定签名（覆盖升级）

仓库的 Secrets 里有 `DEBUG_KEYSTORE_BASE64`（固定 debug keystore 的 base64，密码 `android`，别名 `androiddebugkey`）。工作流会把它解码成临时文件，通过 `DEBUG_KEYSTORE_PATH` 交给 Gradle，因此每次构建的签名证书相同，新版 APK 可以直接覆盖安装旧版，不会因为签名不同而安装失败。首次从旧的随机 debug 签名切换过来时仍需卸载一次。

keystore 备份在仓库之外（不要提交到仓库、不要发到公开地方）；如果丢失，就无法再为已安装的 App 发布可覆盖升级的版本。

### 没有电脑：用 GitHub Actions 云端编译（推荐）

不需要本地电脑，只要能把工程放到 GitHub（网页版手机浏览器即可操作）。仓库根目录必须是 `terramap-mobile/` 的内容（保持 `src/`、`public/`、`android/`、`.github/` 等目录结构）。

**方式 A：直接打 APK**

1. 新建 GitHub 仓库，把工程上传进去（上传方式见下方“上传工程”）。
2. 打开仓库的 **Actions** 页，左侧选 **Build Android APK**，点 **Run workflow**（推送到 `main` 也会自动触发）。
3. 等几分钟，进入这次运行的页面，在 **Artifacts** 下载 `TerraMap-Android-debug`（zip），解压得到 `app-debug.apk`；同时 APK 会自动发布到仓库 **Releases** 的 `android-latest`（匿名可直接下载：`https://github.com/<用户名>/<仓库名>/releases/download/android-latest/TerraMap-Android-debug.apk`）。
4. 在手机上安装（允许“安装未知来源应用”）。

**方式 B：不装 APK，用手机浏览器打开（网页版）**

1. 同样把工程上传到 GitHub。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. **Actions → Deploy web to GitHub Pages → Run workflow**。
4. 完成后打开 `https://<你的用户名>.github.io/<仓库名>/`（若仓库名是 `<用户名>.github.io`，则是 `https://<你的用户名>.github.io/`）。

**上传工程**

- 有电脑时：把 `terramap-mobile/` 里所有内容上传为仓库根目录（`git push` 最省事）。
- 只有手机时：GitHub 网页版建议切到“桌面版网站”；文件多时逐页上传很麻烦。也可以把本交付包 `terramap-mobile-android.zip` 上传到仓库后，改用“从 zip 解压再编译”的工作流——如果你需要这种形式，告诉我，我再给你压缩包 + 单文件工作流。

> 私有仓库也可以用 Actions；免费额度足够编译这个项目。Actions 产物（Artifact）下载需要登录 GitHub。

### 最简单：一键脚本（推荐）

在 `terramap-mobile/` 目录：

```bash
bash make-apk.sh          # macOS / Linux
```

Windows 直接双击或在命令行运行：

```bat
make-apk.bat
```

脚本会依次执行：缺少 `node_modules` 时 `npm ci` → `npm run build` → 把 `dist/` 的**全部内容**复制到 `android/app/src/main/assets/`（保证 `assets/index.html` 存在）→ `gradlew assembleDebug -PskipWebBuild`。任一步失败都会明确报错。

### 编译步骤

要求：JDK 17、Android SDK（Platform 35 + Build-Tools）、Node ≥ 24.16（见根目录 `package.json`）。

```bash
cd terramap-mobile
npm ci                 # 安装网页依赖

cd android
chmod +x gradlew               # macOS/Linux 解压后如果没有执行权限；Windows 用 gradlew.bat
./gradlew assembleDebug        # Windows: gradlew.bat assembleDebug
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

`assembleDebug` 会先自动在上一级目录执行 `npm run build`，再把 `dist/` 复制进 `app/src/main/assets/`（任务 `buildWebApp` + `syncWebAssets`，挂在 `preBuild` 上）。

如果 Gradle 环境里找不到 Node（比如 Android Studio 里点 Run 报 npm 不存在），先在 `terramap-mobile/` 手动构建，再跳过网页构建：

```bash
cd terramap-mobile && npm run build
cd android && ./gradlew assembleDebug -PskipWebBuild
```

也可以直接用 Android Studio：`File > Open...` 选择 `terramap-mobile/android`，首次同步它会按 `gradle-wrapper.properties` 下载 Gradle 8.9，然后点 Run 即可。

- 安装到手机：`adb install -r app/build/outputs/apk/debug/app-debug.apk`
- Release 包：`./gradlew assembleRelease`（默认未签名，用 Android Studio 签名或自备 signingConfig）
- 本工作区设备内存仅 512 MB，无法装网页依赖，也无法运行 Gradle/Android SDK，因此安卓工程未在本地实际编译，需在你的电脑上首次验证。

### 排查：打开后黑屏 / 提示 `net::ERR_INVALID_RESPONSE`

这个报错说明 `https://appassets.androidplatform.net/index.html` 对应的 `assets/index.html` 不在 APK 里，也就是网页产物没有被同步进去。先确认：

```bash
unzip -l android/app/build/outputs/apk/debug/app-debug.apk | grep 'assets/index.html'
```

如果没有输出：

1. 确认用的是最新版 `app/build.gradle`（`webProjectDir = file('../..')`，`syncWebAssets` 已挂到 `merge*Assets` 上）；
2. 在 `terramap-mobile/` 手动 `npm ci && npm run build`，确认 `terramap-mobile/dist/index.html` 存在；
3. 执行 `./gradlew clean assembleDebug` 重新构建；
4. 若仍不行，手动把 `terramap-mobile/dist/` 里的**全部内容**（不是 dist 文件夹本身）复制到 `android/app/src/main/assets/`，使 `android/app/src/main/assets/index.html` 存在：

```bash
# macOS / Linux
rm -rf android/app/src/main/assets
mkdir -p android/app/src/main/assets
cp -R dist/. android/app/src/main/assets/
```

```bat
rem Windows
rmdir /s /q android\app\src\main\assets
mkdir android\app\src\main\assets
xcopy /e /i /y dist android\app\src\main\assets
```

再执行：

```bash
cd android && ./gradlew assembleDebug -PskipWebBuild
```

新版 APK 如果在 assets 里找不到 `index.html`，会直接显示中文提示页而不是黑屏，方便判断。

## 三、手机上使用提示

- 单指拖动平移，双指捏合缩放，单指轻点选中方块，双击隐藏选中框。
- 底部栏 `☰` 菜单里有：显示/隐藏信息面板、电线、传送塔、前往坐标、前往地牢/出生点、遮罩透明度、重新加载、保存图片。
- 没有世界时，顶部栏的文件按钮和帮助页按钮都可以打开 `.wld`。
- 「打开文件夹」在安卓 WebView 上会退化为单文件选择（`webkitdirectory` 不受支持），建议直接点「打开世界文件」。
- 外链（Terraria Wiki、GitHub、捐赠等）会跳转到系统浏览器。
