#!/usr/bin/env bash
# 一键构建安卓 APK：先构建网页，再把 dist 的内容复制到 android/app/src/main/assets，最后调用 Gradle。
# 用法：在 terramap-mobile 目录执行 bash make-apk.sh
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -d node_modules ]; then
  npm ci
fi
npm run build

if [ ! -f dist/index.html ]; then
  echo "ERROR: dist/index.html 不存在，网页构建失败" >&2
  exit 1
fi

ASSETS="android/app/src/main/assets"
rm -rf "$ASSETS"
mkdir -p "$ASSETS"
cp -R dist/. "$ASSETS/"

if [ ! -f "$ASSETS/index.html" ]; then
  echo "ERROR: 复制网页资源失败，$ASSETS/index.html 不存在" >&2
  exit 1
fi

cd android
if [ -x ./gradlew ]; then
  GRADLE=./gradlew
else
  GRADLE="bash ./gradlew"
fi
$GRADLE assembleDebug -PskipWebBuild "$@"

APK="$(pwd)/app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK" ]; then
  echo
  echo "APK 已生成：$APK"
  echo "安装：adb install -r \"$APK\""
else
  echo "ERROR: 没有找到 $APK" >&2
  exit 1
fi
