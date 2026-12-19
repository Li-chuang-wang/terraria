@echo off
rem 一键构建安卓 APK：先构建网页，再把 dist 的内容复制到 android\app\src\main\assets，最后调用 Gradle。
rem 用法：双击本文件，或在 terramap-mobile 目录执行 make-apk.bat
setlocal
cd /d "%~dp0"

if not exist node_modules (
  call npm ci || exit /b 1
)
call npm run build || exit /b 1

if not exist dist\index.html (
  echo ERROR: dist\index.html not found, web build failed
  exit /b 1
)

set "ASSETS=android\app\src\main\assets"
if exist "%ASSETS%" rmdir /s /q "%ASSETS%"
mkdir "%ASSETS%"
xcopy /e /i /y dist "%ASSETS%" >nul || exit /b 1

if not exist "%ASSETS%\index.html" (
  echo ERROR: copying web assets failed, "%ASSETS%\index.html" not found
  exit /b 1
)

cd android
call gradlew.bat assembleDebug -PskipWebBuild %*

set "APK=%CD%\app\build\outputs\apk\debug\app-debug.apk"
if exist "%APK%" (
  echo.
  echo APK built: %APK%
  echo Install: adb install -r "%APK%"
) else (
  echo ERROR: APK not found at "%APK%"
  exit /b 1
)
