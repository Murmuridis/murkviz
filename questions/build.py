"""Собирает app/src/main/assets/questions.txt: ровно по 400 вопросов на раунд."""
import random,re,collections,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=random.Random(2027); N=400
KEEP={'история и культура','праздники и обычаи','выражения','ложные друзья','космос','животные','человек','разное','детали фильмов','мультфильмы'}
FILES=[('Общие знания','1_general.txt'),('Советское кино и музыка','2_cinema.txt'),('Нидерланды и нидерландский','3_dutch.txt')]
base=collections.defaultdict(list);c=None
for l in open('base.txt',encoding='utf8'):
    l=l.strip()
    if l.startswith('['):c=l[1:-1]
    elif l and l[0]!='#':base[c].append(('',l.split('|')))
def parse(f):
    out=[];theme='';tpl=None;items=[]
    def flush():
        nonlocal items
        if not items:return
        pool=list(dict.fromkeys(a for _,a,_ in items))
        for i,(k,a,fact) in enumerate(items):
            others=[x for x in pool if x!=a]
            if all(re.fullmatch(r'\d+',x) for x in pool):       # годы и числа: близкие варианты
                v=int(a)
                if v>=1000:
                    if v<=1900: d=[-22,-13,-7,8,15,26]
                    else: d=[-16,-11,-6,6,11,16]
                    if 'кино' in theme: d=[-12,-8,-4,4,8,12]
                    w=[str(v+x) for x in R.sample(d,3) if v+x<=2015]
                    while len(w)<3:
                        y=str(v-R.choice([5,9,14,18]))
                        if y not in w and y!=a:w.append(y)
                else:
                    sw=a[::-1] if a[0]!='0' and a[::-1]!=a and a[-1]!='0' else str(v+3)
                    w=list(dict.fromkeys([sw,str(v+10),str(v-1),str(v+1)]));w=[x for x in w if x!=a][:3]
            elif re.fullmatch(r'\d+:\d\d',a):
                h,m=map(int,a.split(':'));w=[]
                for dh,dm in ((1,0),(0,60-2*m),(0,10),(0,-10),(-1,0),(0,20)):
                    t=(h+dh)*60+m+dm;x=f'{(t//60-1)%12+1}:{t%60:02d}'
                    if x!=a and x not in w:w.append(x)
                w=w[:3]
            else:
                assert len(others)>=3,(tpl,pool)
                w=R.sample(others,3)
            out.append((theme,[tpl.replace('{k}',k),a,*w,fact]))
        items=[]
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l.strip():continue
        if l.startswith('#!'):flush();theme=l[2:].strip();tpl=None
        elif l[0]=='@':flush();theme,tpl=l[1:].split('|',1);tpl=re.sub(' +',' ',tpl)
        elif tpl:
            k,a,*x=l.split('=');items.append((k,a,x[0] if x else ''))
        else:out.append((theme,l.split('|')))
    flush();return out
res=[];seen=set()
for name,f in FILES:
    q=base[name]+parse(f)
    for t,p in q:
        assert len(p)==6 and all(p[:5]),(p,);assert len(set(x.lower() for x in p[1:5]))==4,p
    # точные повторы
    u=[];
    for t,p in q:
        k=(p[0].lower(),p[1].lower())
        if k in seen: print('повтор:',p[0]);continue
        seen.add(k);u.append((t,p))
    extra=len(u)-N
    print(name,len(u),'лишних' if extra>=0 else 'НЕ ХВАТАЕТ',abs(extra))
    while len(u)>N:                                            # убираем из самых больших тем
        cnt=collections.Counter(t for t,_ in u if t and t not in KEEP);t0=cnt.most_common(1)[0][0]
        idx=[i for i,(t,_) in enumerate(u) if t==t0];u.pop(R.choice(idx))
    res.append((name,u))
# --- категории без фиксированного числа вопросов ---
def simple(f):
    q=parse(f)
    for t,p in q:
        a=[x for x in p[1:5] if x]
        assert len(p)==6 or (len(p)==4 and len(a)==2) or (len(p)==3),p
    out=[]
    for t,p in q:
        if len(p)==4:p=[p[0],p[1],p[2],'','',p[3]]          # два варианта
        assert len(p)==6 and p[0] and p[1] and p[2],p
        a=[x.lower() for x in p[1:5] if x];assert len(set(a))==len(a),p
        out.append((t,p))
    return out
def truth(f):
    for l in open(f,encoding='utf8'):
        l=l.strip()
        if l:
            q,fact=l[1:].split('=');r=l[0]=='+'
            yield ('',[q,'Правда' if r else 'Выдумка','Выдумка' if r else 'Правда','','',fact])
def pictures():
    from pictures import rows
    P=list(rows());rus={'Иван Айвазовский','Карл Брюллов','Илья Репин','Виктор Васнецов','Валентин Серов','Михаил Врубель','Василий Кандинский','Борис Кустодиев','Иван Шишкин','Василий Суриков'}
    for id_,_,au,ti,fact,_,_ in P:
        same=[x for x in P if (x[2] in rus)==(au in rus)]
        w=R.sample(sorted({x[2] for x in same}-{au}),3);yield ('',['Кто написал эту картину?',au,*w,ti+'. '+fact,f'img:{id_}-a:{id_}'])
        w=R.sample(sorted({x[3] for x in same}-{ti}),3);yield ('',['Фрагмент какой картины перед вами?',ti,*w,au+'. '+fact,f'img:{id_}-b:{id_}'])
def melodies():
    M=[l.strip().split('|') for l in open('melodies.txt',encoding='utf8') if l.strip() and l[0]!='#']
    for n,g,fact,notes in M:
        assert all(re.fullmatch(r"[a-g][#b]?['’,]*\d+",t) for t in notes.split()),(n,notes)
        w=R.sample([x[0] for x in M if x[1]==g and x[0]!=n],3);yield ('',['Что это за мелодия?',n,*w,fact,'mel:'+notes])
MORE=[('Наши места',simple('4_places.txt')),('Греки и Понт',simple('5_greeks.txt')),('Новый год и Рождество',simple('6_newyear.txt')),
      ('Правда или выдумка',list(truth('7_truth.txt'))),('Советский быт',simple('8_soviet.txt')),('Русский язык',simple('9_russian.txt')),
      ('Картина и художник',list(pictures())),('Угадай мелодию',list(melodies()))]
for name,q in MORE:
    for t,p in q:
        k=(p[0].lower(),p[1].lower(),p[6] if len(p)>6 else '')
        assert k not in seen,p;seen.add(k)
    assert len(q)>=46,(name,len(q));res.append((name,q))
# новые темы (номер 14 — раунд «Кто ближе»: ответ числом)
def closer(f):
    t=''
    for l in open(f,encoding='utf8'):
        l=l.strip()
        if not l or l.startswith('# '):continue
        if l.startswith('#!'):t=l[2:].strip();continue
        q,n,u,fact=l.split('|');assert n.isdigit() and (u=='год' or len(u.split(','))==3),l
        yield (t,[q,n,u,'','',fact,'num'])
def check(name,q):
    for t,p in q:
        k=(p[0].lower(),p[1].lower());assert k not in seen,p;seen.add(k)
    return q
# старый раздел про кино и музыку делится на два, к каждому добавлены новые вопросы
i=[n for n,_ in res].index('Советское кино и музыка');old=res.pop(i)[1]
MUS={'песни из кино','музыка к фильмам','эстрада'}
WORDS=('песн','музык','сочинил','группу','группы «','певец','прославил')
mus=[x for x in old if x[0] in MUS or not x[0] and any(w in x[1][0].lower() for w in WORDS) or any(w in x[1][0] for w in ('к песне','«Кино»','«Аквариум»','Вокализ','«День Победы»'))]
film=[x for x in old if x not in mus]
res.insert(i,('Кино СССР',film+check('',simple('2b_cinema_new.txt'))));res.insert(i+1,('Музыка СССР',mus+check('',simple('2c_music_new.txt'))))
# Шампань стала отдельной темой
j=[n for n,_ in res].index('Наши места');pl=res[j][1];res[j]=('Наши места',[x for x in pl if x[0]!='Шампань'])
res[j+1:j+1]=[('Бельгия',check('',simple('10_belgium.txt'))),('Пиво',check('',simple('11_beer.txt'))),('Франция',check('',simple('12_france.txt'))),
              ('Шампань',[x for x in pl if x[0]=='Шампань']+check('',simple('13_champagne.txt')))]
res.insert(1,('История',check('',simple('15_history.txt'))))
res.append(('Кто ближе',check('',[x for x in closer('14_closer.txt') if (x[1][0].lower(),x[1][1]) not in seen])))
for name,q in res:assert len(q)>=46,(name,len(q))
total=0
with open('../app/src/main/assets/questions.txt','w',encoding='utf8') as o:
    o.write('# вопрос|верный|неверные|пояснение|картинка или мелодия. Файл собирает questions/build.py\n')
    for name,u in res:
        o.write(f'[{name}]\n');last=None
        for t,p in sorted(u,key=lambda x:x[0]):
            if t!=last:o.write(f'~{t}\n');last=t
            if len(p)==6:p=p+['']
            assert not any('|' in x for x in p) and len(p)==7;o.write('|'.join(p)+'\n')
        total+=len(u);print(f'{name}: {len(u)}')
print('всего',total)
