#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
"$ANDROID_HOME/emulator/emulator" -avd Horizon -no-boot-anim -no-snapshot -no-window -no-audio -gpu swiftshader_indirect -cores 2 -memory 3072 > emulator.log 2>&1 &
emu=$!
cleanup(){
  adb logcat -d -s AndroidRuntime:E chromium:E | tail -60 || true
  tail -20 emulator.log || true
  kill "$emu" || true
}
trap cleanup EXIT
timeout 150 adb wait-for-device
for i in {1..100}; do
  if [[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" == 1 ]]; then break; fi
  sleep 2
done
adb shell wm size 720x1520
adb shell wm density 300
adb shell input keyevent 82
adb install build/app-debug.apk
adb shell am start -W -n city.sol.horizon/city.sol.MainActivity
sleep 24
adb shell pidof city.sol.horizon
adb exec-out screencap -p > android-menu.png
adb shell input tap 208 525
sleep 10
adb exec-out screencap -p > android-play.png
adb shell pidof city.sol.horizon
