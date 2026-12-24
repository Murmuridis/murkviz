#!/bin/bash
# Сборка APK без Gradle: пакеты aapt zipalign apksigner dalvik-exchange libandroid-23-java (Ubuntu)
set -e
cd "$(dirname "$0")/.."
CODE=${1:-1}; OUT=build/apk; J=/usr/lib/android-sdk/platforms/android-23/android.jar; M=app/src/main
rm -rf $OUT; mkdir -p $OUT/classes
V="--min-sdk-version 26 --target-sdk-version 34 --version-code $CODE --version-name 1.0.$CODE"
aapt package -f -M $M/AndroidManifest.xml -S $M/res -A $M/assets -I $J $V -F $OUT/u.apk
javac -Xlint:-options -encoding UTF-8 --release 8 -cp $J -d $OUT/classes $M/java/nl/mikem/murkviz/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=$OUT/classes.dex $OUT/classes
(cd $OUT && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 $OUT/u.apk $OUT/a.apk
apksigner sign --ks ci/debug.keystore --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --min-sdk-version 26 --out $OUT/MurKviz.apk $OUT/a.apk
apksigner verify --print-certs $OUT/MurKviz.apk | grep SHA-256
