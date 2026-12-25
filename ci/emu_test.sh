#!/bin/bash
# Партия на эмуляторе Android TV: пульт через adb, два игрока через curl.
set -x
adb() { timeout 60 "$(which adb)" "$@"; }
OUT=emu-out; mkdir -p $OUT; echo "проверка началась" > $OUT/result.txt
B=http://127.0.0.1:18099
shot() { sleep "${2:-1}"; adb exec-out screencap -p > "$OUT/$1.png"; }
key() { for k in "$@"; do adb shell input keyevent "KEYCODE_$k"; sleep 0.8; done; }
get() { curl -s -m 25 "$B/api/state?v=0" | python3 -c "import json,sys;s=json.load(sys.stdin);print(s.get('$1',''))"; }
say() { echo "$*" >> $OUT/result.txt; }
# обновление из приложения: старая сборка скачивает релиз с GitHub
ver() { adb shell dumpsys package nl.mikem.murkviz | grep -m1 versionName | tr -d ' \r'; }
press() { adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > u.xml; cp u.xml $OUT/window.xml; XY=$(python3 ci/find_button.py u.xml "$@"); say "кнопка установки: ${XY:-не найдена}"; [ -n "$XY" ] && adb shell input tap $XY; }
adb install -r old.apk
say "до обновления: $(ver)"
adb shell am start -W -n nl.mikem.murkviz/.MainActivity
shot u1_menu 15
key DPAD_DOWN DPAD_DOWN DPAD_DOWN DPAD_DOWN DPAD_CENTER; shot u2_found 3
key DPAD_CENTER; shot u3_permission 4
key DPAD_CENTER; shot u3b_allowed 1; key BACK; adb shell am start -n nl.mikem.murkviz/.MainActivity
shot u4_progress 5; shot u5_confirm 20
adb logcat -d | grep -iE "packageinstaller|InstallStaging|InstallInstalling|murkviz" | tail -60 > $OUT/install.txt
press Update Install; sleep 15; shot u6_after 1
say "после обновления: $(ver)"
adb uninstall nl.mikem.murkviz
adb install -r build/apk/MurKviz.apk
adb logcat -c
adb shell am start -W -n nl.mikem.murkviz/.MainActivity
adb forward tcp:18099 tcp:8099
shot 01_start 15
say "WebView: $(adb shell dumpsys webviewupdate | grep -m1 'Current WebView')"
say "фаза после запуска: $(get phase), адрес: $(get url)"
curl -s -X POST "$B/api/join?id=aaaaaaaaaaaa&name=%D0%91%D0%B0%D1%81%D1%8F"
curl -s -X POST "$B/api/join?id=bbbbbbbbbbbb&name=%D0%9C%D1%83%D1%80%D0%BE%D1%87%D0%BA%D0%B0"
# телефоны остаются на связи
(while true; do curl -s -m 20 "$B/api/state?id=aaaaaaaaaaaa&v=0" >/dev/null; curl -s -m 20 "$B/api/state?id=bbbbbbbbbbbb&v=0" >/dev/null; sleep 1; done) & POLL=$!
shot 02_lobby 2
key DPAD_DOWN DPAD_DOWN DPAD_CENTER; shot 03_topics 1
key DPAD_RIGHT DPAD_CENTER; shot 04_topic_off 1
key DPAD_CENTER BACK
say "после выбора тем: $(get phase)"
key DPAD_UP DPAD_RIGHT; say "один раунд: $(get single) (ждём False)"
key DPAD_LEFT; say "один раунд: $(get single) (ждём True)"
key DPAD_UP DPAD_CENTER; shot 05_intro 1
say "после OK: $(get phase)"
for n in $(seq 1 23); do
  for i in $(seq 1 40); do [ "$(get phase)" = question ] && break; sleep 0.3; done
  K=$(curl -s "$B/api/state?v=0" | python3 -c "import json,sys;s=json.load(sys.stdin);print('mel' if 'mel' in s else 'img' if 'img' in s else 'text')")
  [ -f $OUT/q_$K.png ] || shot q_$K 1.5
  if [ $n = 3 ]; then key BACK; say "пауза: $(get paused) (ждём True)"; shot 06_pause 1; key DPAD_CENTER; say "пауза: $(get paused) (ждём False)"; fi
  ST=$(get step)
  curl -s -X POST "$B/api/answer?id=aaaaaaaaaaaa&a=0&step=$ST"; curl -s -X POST "$B/api/answer?id=bbbbbbbbbbbb&a=1&step=$ST"
  for i in $(seq 1 20); do [ "$(get phase)" = reveal ] && break; sleep 0.2; done
  [ -f $OUT/r_$K.png ] || shot r_$K 1
  adb shell input keyevent KEYCODE_DPAD_CENTER
done
sleep 2; say "конец: $(get phase) (ждём final)"
shot 07_final 2
# морской бой: расстановка, несколько выстрелов, выход через паузу
key DPAD_CENTER DPAD_DOWN DPAD_DOWN DPAD_DOWN DPAD_CENTER; say "морской бой выбран: $(get seaMode) (ждём True)"; shot 09_sea 1
key DPAD_CENTER; say "расстановка: $(get phase) (ждём seaPlace)"
F=0040,0230,4230,0420,3420,6420,0610,2610,4610,6610
ST=$(get step); for p in aaaaaaaaaaaa bbbbbbbbbbbb; do curl -s -X POST "$B/api/fleet?id=$p&f=$F&ready=1&step=$ST"; done
say "бой: $(get phase) (ждём seaFire)"
for c in 0 1 60 99 2 98; do ST=$(get step); for p in aaaaaaaaaaaa bbbbbbbbbbbb; do curl -s -X POST "$B/api/fire?id=$p&c=$c&step=$ST"; done; sleep 1.8; [ "$(get phase)" = seaSunk ] && shot 11_sunk 0.5 && sleep 4; done
shot 10_battle 1
key BACK DPAD_DOWN DPAD_CENTER; say "после паузы и выхода: $(get phase) (ждём lobby)"; key DPAD_DOWN
key HOME; sleep 2; adb shell am start -n nl.mikem.murkviz/.MainActivity; shot 08_back 3
key BACK; sleep 2; say "процесс на экране после «Назад»: $(adb shell dumpsys activity activities | grep -c 'mResumedActivity.*murkviz') (ждём 0)"
kill $POLL
adb logcat -d | grep -E "AndroidRuntime|chromium.*(ERROR|Uncaught)|murkviz.*(Exception|ANR)" | head -40 > $OUT/errors.txt
say "строк с ошибками: $(wc -l < $OUT/errors.txt)"
cat $OUT/result.txt
