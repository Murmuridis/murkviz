# МурКвиз

Семейная викторина для Google TV: вопросы на телевизоре, ответы с телефонов по QR-коду. Телефоны и телевизор должны быть в одной сети Wi-Fi, интернет и сервер не нужны.

- `app/src/main/java` — игра и маленький веб-сервер (`GameServer`), экран Android TV (`MainActivity`)
- `app/src/main/assets/www` — страницы телевизора (`tv.html`) и телефона (`phone.html`)
- `SeaBattle.java`, `sea*.js`, `sea.css` — «Морской бой» на двоих: правила, экраны, звуки (на первом экране кольцо вверх)
- `questions/` — вопросы; `python3 questions/build.py` собирает из них `questions.txt`
- `ci/build_apk.sh` — сборка APK без Gradle
- `test/play.py`, `test/sea.py` — проверка целых партий викторины и морского боя в браузере

Каждый push в `main` собирает APK и выкладывает его в релиз `latest`. Проверка на эмуляторе Android TV запускается вручную: Actions → «Проверка на эмуляторе Android TV».

Репродукции картин взяты с Викисклада, работы находятся в общественном достоянии. Шрифты Nunito, Yeseva One и Caveat — лицензия OFL, `qrcode.js` — MIT.
