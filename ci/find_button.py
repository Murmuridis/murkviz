"""Координаты кнопки с нужным текстом в снимке uiautomator."""
import re,sys
s=open(sys.argv[1],encoding='utf8').read()
for t in sys.argv[2:]:
    m=re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'%t,s,re.I)
    if m:
        a=list(map(int,m.groups()));print((a[0]+a[2])//2,(a[1]+a[3])//2);break
