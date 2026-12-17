#!/usr/bin/env bash
# Run only on a fresh CI runner. All commands target this job's own AVD.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_SERIAL=emulator-5554
"$ANDROID_HOME/emulator/emulator" -avd Horizon -port 5554 -accel on -no-boot-anim -no-snapshot -no-window -no-audio -no-metrics -gpu swiftshader -feature -Vulkan -cores 2 -memory 3072 > emulator.log 2>&1 &
emu=$!
cleanup(){
  timeout 8 adb logcat -d | grep -Ei 'Horizon:|GLES.*error|AndroidRuntime.*FATAL|chromium.*(webgl|error|context lost|GPU process)' | tail -30 || true
  tail -20 emulator.log || true
  kill "$emu" || true
}
trap cleanup EXIT
echo 'Waiting for the local emulator'
boot=0
for i in {1..70}; do
  kill -0 "$emu"
  if [[ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == 1 ]]; then boot=1;break;fi
  sleep 2
done
test "$boot" -eq 1
echo 'Emulator booted'
timeout 12 adb shell wm size 720x1520
timeout 12 adb shell wm density 300
timeout 12 adb shell input keyevent 82
echo 'Installing APK'
timeout 42 adb install -r build/app-debug.apk
echo 'Opening game'
timeout 48 adb shell am start -W -n city.sol.horizon/city.sol.MainActivity
sleep 7
# Close the system fullscreen tutorial, then wait for the application's own menu.
timeout 12 adb shell input tap 963 379
sleep 33
timeout 8 adb shell pidof city.sol.horizon
timeout 16 adb exec-out screencap -p > android-menu.png
timeout 12 adb shell input tap 208 525
sleep 26
timeout 16 adb exec-out screencap -p > android-play.png
timeout 8 adb shell pidof city.sol.horizon
sleep 9
timeout 16 adb exec-out screencap -p > android-confirm.png
test -s android-menu.png && test -s android-play.png && test -s android-confirm.png
