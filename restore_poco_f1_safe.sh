#!/bin/sh
set -eu
ADB=${ADB:-adb}
SERIAL=${1:-}
if [ -n "$SERIAL" ]; then
  ADB="$ADB -s $SERIAL"
fi
for package in \
  com.miui.msa.global \
  com.mi.global.bbs \
  com.xiaomi.discover \
  com.miui.android.fashiongallery
do
  $ADB shell cmd package install-existing --user 0 "$package"
done
