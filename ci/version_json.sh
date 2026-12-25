#!/bin/bash
# version.json для обновления из приложения: ci/version_json.sh <номер> <apk>
python3 - "$1" "$2" "$(dirname "$0")/notes.txt" <<'P'
import sys,json,hashlib
code,apk,notes=sys.argv[1:]
print(json.dumps({'code':int(code),'name':'1.0.'+code,'sha256':hashlib.sha256(open(apk,'rb').read()).hexdigest(),'notes':open(notes,encoding='utf8').read().strip()},ensure_ascii=False))
P
