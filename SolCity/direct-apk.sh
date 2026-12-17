#!/usr/bin/env bash
# SDK-only fallback for CI if Gradle cannot resolve its external plugins.
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?Android SDK is required}"
tools="$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
jar="$sdk/platforms/android-35/android.jar"
out="$PWD/app/build/outputs/apk/debug"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$out" "$tmp/classes"
sed 's/<manifest /<manifest package="city.sol.horizon" /' app/src/main/AndroidManifest.xml > "$tmp/AndroidManifest.xml"
"$tools/aapt2" compile --dir app/src/main/res -o "$tmp/res.zip"
"$tools/aapt2" link -I "$jar" --manifest "$tmp/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 35 --version-code 3 --version-name 0.3 -A app/src/main/assets -o "$tmp/raw.apk" "$tmp/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -cp "$jar" -d "$tmp/classes" app/src/main/java/city/sol/MainActivity.java
"$tools/d8" --min-api 26 --lib "$jar" --output "$tmp" "$tmp"/classes/city/sol/*.class
(cd "$tmp" && zip -q raw.apk classes.dex)
"$tools/zipalign" 4 "$tmp/raw.apk" "$tmp/aligned.apk"
keytool -genkeypair -keystore "$tmp/debug.jks" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Android Debug,O=Android,C=US"
"$tools/apksigner" sign --ks "$tmp/debug.jks" --ks-pass pass:android --out "$out/app-debug.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify "$out/app-debug.apk"
