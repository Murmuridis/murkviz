/* Морской бой на телефоне. post, mem, el и say — из phone.html */
const Sea=(()=>{
 const A=SeaArt;let key='',ships=null,sel=4,v=0,note='',aim=-1,step=-1,busy=false,chain=Promise.resolve(),buzz=-1;
 const on=S=>S.phase.startsWith('sea')||S.phase=='lobby'&&S.seaMode;
 const btn=(c,t,f)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
 const once=(c,t,f)=>{const b=btn(c,t,()=>{b.disabled=true;Promise.resolve(f()).catch(()=>{b.disabled=false})});return b};
 const go=()=>post('next',{step:S.step});
 const cells=s=>Array.from({length:s[2]},(_,i)=>s[3]?[s[0],s[1]+i]:[s[0]+i,s[1]]);
 const fits=(s,all)=>cells(s).every(([x,y])=>x>=0&&y>=0&&x<10&&y<10&&all.every(o=>cells(o).every(([a,b])=>Math.abs(a-x)>1||Math.abs(b-y)>1)));
 const left=n=>5-n-ships.filter(s=>s[2]==n).length;
 const pickNext=n=>left(n)>0?n:[4,3,2,1].find(k=>left(k)>0)||0;
 const send=ready=>{const f=ships.map(s=>s.join('')).join(','),st=step;chain=chain.catch(()=>{}).then(()=>post('fleet',{f,ready:ready?1:0,step:st}));return chain};
 function shuffle(){for(;;){const l=[];for(const n of [4,3,3,2,2,2,1,1,1,1])for(let k=0;k<200;k++){const s=[Math.random()*10|0,Math.random()*10|0,n,Math.random()<.5?1:0];if(fits(s,l)){l.push(s);break}}if(l.length==10)return l}}
 function field(d,o,tap){
  const f=el('div','field'),cs=el('div','cs'),rs=el('div','rs'),bd=el('div','bd');
  for(let i=0;i<10;i++){cs.append(el('span','',A.ABC[i]));rs.append(el('span','',i+1))}
  bd.innerHTML=A.svg(A.board(d,{...o,grid:1}));
  if(tap){const g=el('div','cells');for(let c=0;c<100;c++){const m=d.marks[c],b=btn('','',()=>tap(c));b.setAttribute('aria-label',A.cell(c)+(m=='x'?', попадание':m!='.'?', мимо':''));if(o.fire&&m!='.')b.disabled=true;g.append(b)}bd.append(g)}
  f.append(cs,rs,bd);return f}
 function foot(d,a,b){const f=el('div','foot'),m=el('div','mini'),t=el('p','',a);m.innerHTML=A.svg(A.board(d,{grid:1}));t.append(el('br'),b);f.append(m,t);return f}
 function boat(w){const d=el('div');d.style.width=w+'px';d.innerHTML=`<svg viewBox="0 0 270 175" aria-hidden="true">${A.boat()}</svg>`;return d}
 const mid=(...x)=>{const m=el('div','mid2');m.append(...x);main.append(m)};

 function join(){
  const e=el('div');e.id='err';e.setAttribute('aria-live','polite');
  const enter=async n=>{n=n.trim();if(!n){e.textContent='Введите имя';return}try{const r=await post('join',{name:n});if(r.error)e.textContent=r.error;else mem.set('name',n)}catch(x){e.textContent='Нет связи с телевизором'}};
  const f=el('form'),i=el('input');i.maxLength=14;i.placeholder='Другое имя';i.setAttribute('aria-label','Другое имя');i.autocomplete='off';f.onsubmit=x=>{x.preventDefault();enter(i.value)};f.append(i);
  const names=['Мурочка','Бася'].map(n=>{const b=btn('name',n,()=>enter(n));if(S.players.some(p=>p.name==n&&p.online)){b.disabled=true;b.append(el('small','','уже на борту'))}return b});
  mid(el('h1','big','Кто вы?'),boat(170),...names,f,e)}
 function lobby(me){
  const n=S.players.filter(p=>p.online).length;
  const m=[el('h1','big',me.name),boat(220),el('p','msg',n>1?'Все на борту!':'Ждём второго игрока')];
  if(n>1)m.push(once('r','Расставлять корабли',go));
  m.push(btn('l','К викторине',()=>post('mode',{m:'quiz'})),btn('t','Сменить имя',()=>post('leave')));mid(...m)}
 function place(d){
  const draw=()=>{key='';render()};
  if(d.ready){main.append(el('h1','','Флот готов!'),field({ships,marks:'.'.repeat(100)},{}),el('p','msg','Ждём, пока расставит '+S.sea.sides[1-S.sea.me].name));main.append(once('l','Изменить расстановку',()=>send(false)));return}
  main.className='pl';const full=ships.length==10;
  main.append(el('h1','',full?'Все на местах!':'Ваш флот: '+ships.length+' из 10'));
  main.append(field({ships,marks:'.'.repeat(100)},{},c=>{const x=c%10,y=c/10|0,at=ships.find(s=>cells(s).some(([a,b])=>a==x&&b==y));note='';
   if(at){ships=ships.filter(s=>s!=at);sel=at[2];v=at[3];note='Сняли. Поставьте в другое место'}
   else if(sel){const s=v?[x,Math.min(y,10-sel),sel,1]:[Math.min(x,10-sel),y,sel,0];if(!fits(s,ships)){note='Сюда нельзя: корабли касаются';return draw()}ships=[...ships,s];sel=pickNext(sel)}
   else return;send(false).catch(()=>{});draw()}));
  const p=el('p','msg',note||(full?'Нажмите корабль, чтобы передвинуть':'Нажмите клетку, чтобы поставить'));p.setAttribute('aria-live','polite');main.append(p);
  const t=el('div','tray');[4,3,2,1].forEach(n=>{const k=left(n),b=btn(n==sel?'on':'','',()=>{sel=n;note='';draw()}),q=el('span');for(let i=0;i<n;i++)q.append(el('i'));b.append(q,el('div','',k?'×'+k:'есть'));b.disabled=!k;b.setAttribute('aria-label',A.deck(n)+', осталось '+k);t.append(b)});
  const two=el('div','two'),r=btn('l','',()=>{v=1-v;draw()});r.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12a7.5 7.5 0 1 1-3-6M16 1v5h-5"/></svg>';r.append(v?'Стоит':'Лежит');
  two.append(r,btn('l','Случайно',()=>{ships=shuffle();sel=0;note='';send(false).catch(()=>{});draw()}));
  const ok=once('r','Готово',()=>send(true));ok.disabled=!full;main.append(t,two,ok)}
 function battle(s){
  const i=s.me,me=s.sides[i],foe=s.sides[1-i],l=s.last,shot=S.phase=='seaShot',mine=s.turn==i;
  if(S.phase=='seaSunk'&&!foe.afloat)return mid(el('h1','big red','Последний!'),Fun.mini('win',0,1),el('p','msg','Весь флот соперника на дне'));
  if(S.phase=='seaSunk'&&!me.afloat)return mid(el('h1','big','Флот на дне'),Fun.mini('sunk',1,1),el('p','msg','Смотрите на телевизор'));
  if(mine){
   if(aim>=0&&foe.marks[aim]!='.')aim=-1;
   let m=!l?'Первый выстрел за вами':l.by==i?A.cell(l.c)+(l.r==2?': убит! Стреляйте ещё':': ранен. Добивайте!'):'Соперник промахнулся: '+A.cell(l.c);
   if(shot)m='Летит в '+A.cell(s.aim)+'...';
   main.append(el('h1','',shot?'Огонь!':'Ваш ход, '+me.name),field(foe,{aim:shot?s.aim:aim,fire:1},S.phase=='seaFire'?c=>{aim=c;key='';render()}:null),el('p','msg',m));
   const b=btn('r',shot?'Ждём...':aim>=0?'Огонь по '+A.cell(aim):'Выберите клетку',()=>{if(busy)return;busy=true;b.disabled=true;post('fire',{c:aim,step:S.step}).then(()=>{aim=-1}).catch(()=>{b.disabled=false}).then(()=>{busy=false})});b.disabled=shot||S.phase=='seaSunk'||aim<0;
   main.append(b,foot(me,'Ваш флот','на плаву '+me.afloat+' из 10'));
  }else{
   let m=!l?'Первый выстрел не ваш':l.by==i?A.cell(l.c)+': мимо':l.r==2?'Ваш '+A.deck(l.n).toLowerCase()+' потоплен':l.r?A.cell(l.c)+': в вас попали':'';
   if(shot)m='Соперник стреляет...';
   main.append(el('h1','red','Стреляет '+foe.name),field(me,{aim:shot?s.aim:-1}),el('p','msg'+(l&&l.by!=i&&l.r?' red':''),m),foot(foe,'Ваши выстрелы','на плаву '+foe.afloat+' из 10'))}
 }
 function win(s){const me=s.sides[s.me],foe=s.sides[1-s.me],w=me.afloat>0,st=el('div','stat');
  [['выстрелов',me.shots],['попаданий',me.hits],['счёт вечера',me.wins+' : '+foe.wins]].forEach(([a,b])=>{const d=el('div');d.append(el('span','',a),el('span','',b));st.append(d)});
  const g=el('div','grade','Оценка за бой');g.append(el('b','red',A.mark(w,me.hits)));mid(el('h1','big'+(w?' red':''),w?'Победа!':'Флот на дне'),Fun.mini(w?'win':'sunk',!w,1),g,st,once('r',w?'Ещё партию':'Реванш',go),once('l','На сегодня хватит',()=>post('enough')))}

 function draw(){const me=S.players.find(p=>p.me),s=S.sea;
  if(!me)return join();
  if(S.paused)return mid(el('h1','big','Пауза'),el('p','msg','Продолжить можно пультом'));
  if(S.phase=='lobby')return lobby(me);
  if(s.me<0)return mid(el('h1','big','Идёт бой'),boat(200),el('p','msg','Играют двое. Смотрите на телевизор'));
  if(S.phase=='seaPlace')return place(s.sides[s.me]);
  if(S.phase=='seaWin')return win(s);
  battle(s)}
 function render(){const me=S.players.find(p=>p.me),s=S.sea;
  if(S.step!=step){step=S.step;busy=false;if(S.phase=='seaPlace')ships=null}
  if(S.phase=='seaPlace'&&s.me>=0&&!ships){ships=s.sides[s.me].ships.map(k=>k.slice(0,4));sel=pickNext(4);v=0;note='';aim=-1}
  if(buzz!=S.step&&navigator.vibrate&&s&&s.me>=0){if(S.phase=='seaFire'&&s.turn==s.me)navigator.vibrate(s.last&&s.last.by==s.me?[60,40,60]:30);else if(s.last&&s.last.by!=s.me&&s.last.r&&/Fire|Sunk/.test(S.phase))navigator.vibrate(s.last.r==2?[200,80,300]:150)}buzz=S.step;
  const k=[S.phase,S.step,S.paused,me&&me.name,S.phase=='lobby'?JSON.stringify(S.players.map(p=>p.name+p.online)):'',S.phase=='seaPlace'&&s.me>=0?s.sides[s.me].ready:''].join();if(k==key)return;key=k;
  document.body.classList.add('sea');document.querySelector('meta[name=theme-color]').content='#f8f9f4';
  const typed=document.activeElement&&document.activeElement.tagName=='INPUT'?document.activeElement.value:null;
  main.textContent='';main.className='';draw();const i=main.querySelector('input');if(i&&typed!=null){i.value=typed;i.focus()}align()}
 // линии тетради на фоне продолжают линии поля
 const align=()=>{const f=main.querySelector('.bd'),b=document.body.style;if(!document.body.classList.contains('sea'))return;const r=f&&f.getBoundingClientRect(),g=r?r.width/10:28;
  b.setProperty('--g',g+'px');b.setProperty('--gx',(r?r.left+scrollX:innerWidth/2)%g-.5+'px');b.setProperty('--gy',(r?r.top+scrollY:0)%g-.5+'px')};
 addEventListener('resize',align);document.fonts&&document.fonts.ready.then(align);
 const hide=()=>{if(key||document.body.classList.contains('sea')){key='';document.body.classList.remove('sea');document.querySelector('meta[name=theme-color]').content='#0c2a27'}};
 return {on,render,hide};
})();
