/* Сценки: кто × что надел × как вышел × как пляшет × звук. Пока всё не покажут, никто не повторяется */
const Fun=(()=>{
 const X=FunCast,A=typeof FunSound=='undefined'?null:FunSound,L=FunLines,R=(a,b)=>a+Math.random()*(b-a),one=a=>a[Math.random()*a.length|0];
 const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 let bags={};try{bags=JSON.parse(get('funBags'))||{}}catch(e){}
 // мешочек: каждый вариант выпадет один раз, потом мешочек наполняется снова
 const bag=(n,arr)=>{let b=(bags[n]||[]).filter(i=>i<arr.length);const last=bags['_'+n];if(!b.length){b=arr.map((_,i)=>i);for(let i=b.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]]}if(b.length>1&&b[b.length-1]==last)b.unshift(b.pop())}const i=b.pop();bags[n]=b;bags['_'+n]=i;put('funBags',JSON.stringify(bags));return arr[i]};
 const MODES=['full','quiet','off'];let mode=get('funMode')||'full';if(!MODES.includes(mode))mode='full';
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let box,timers=[],gen=0;
 const later=(f,ms)=>{const g=gen;timers.push(setTimeout(()=>{if(g==gen)f()},ms))};
 const snd=(n,v=1,at=0)=>{if(A&&mode=='full'&&n&&!box.hidden)A.play(n,v,at)};
 const div=(c,s,h)=>{const d=document.createElement('div');d.className=c;if(s)Object.assign(d.style,s);if(h)d.innerHTML=h;return d};
 const px=o=>{const r={};for(const k in o)r[k]=typeof o[k]=='number'?o[k]+'px':o[k];return r};
 const anim=(e,k,o)=>{if(still)return null;return e.animate(k,Object.assign({fill:'both',easing:'ease-out'},o))};
 const NO=['ded','cat','sneg','matr'];
 const HAPPY=['hop','sway','spin','disco','squat','jelly','flip','head','moon','pump','can','twist'],SAD=['shiver','no','sob','faint','melt','tilt','sink','dizzy'];
 const POS=['haha','giggle','wow','clap','party','toot','coin','level','harp','magic','tinkle','boing','spring','yahoo','cork','clink','firework','crowd','rooster','doorbell','cuckoo','drum','badum','hoho','pops','toy','horse','gong','spoon','camera'],
  NEG=['wah','wah2','sad','aww','uhoh','over','harpD','tinkleD','drip','hic','crow','moo','goat','oink','quack','meow2','splat','sneeze','teeth','down','slip','unzip','glug','croak','spring'],NUL=['snore','clock','wind','knock','phone','purr','kettle','sniff','theremin','cuckoo'];
 /* выходы: кадры относительно места, где герой встанет; h — высота героя */
 const T=(x,y,r=0,s=1,q=s)=>({transform:`translate(${x}%,${y}%) rotate(${r}deg) scale(${s},${q})`});
 const EN={
  walk:['crunch',1300,[T(260,0),T(0,0)],{easing:'linear',go:1}],stomp:['stomp',1300,[T(260,0),T(200,-9,-8),T(150,0,6),T(100,-9,-8),T(50,0,6),T(0,0)],{easing:'linear',go:1}],
  drop:['down',900,[T(0,-420),{...T(0,0,0,1.35,.6),offset:.72},{...T(0,-12,0,.92,1.1),offset:.86},T(0,0)],{easing:'ease-in'}],pop:['pop',500,[T(0,0,0,.01),{...T(0,0,0,1.2),offset:.7},T(0,0)]],
  peek:['updown',1500,[T(0,0,0,1,0),{...T(0,0,0,1,.45),offset:.3},{...T(0,0,0,1,.45),offset:.62},{...T(0,0,0,.94,1.12),offset:.88},T(0,0)]],roll:['ratchet',1100,[T(300,0,900),T(0,0,0)],{org:'50% 55%'}],
  chute:['theremin',1900,[T(60,-360,14),T(-20,-240,-14),T(20,-120,10),T(0,0,0)],{prop:'chute',easing:'ease-in-out'}],umb:['ufo',1900,[T(-60,-360,-10),T(40,-220,12),T(-15,-90,-8),T(0,0)],{prop:'umb',easing:'ease-in-out'}],balls:['up',1900,[T(200,-300,-9),T(80,-170,8),T(0,0)],{prop:'balls',easing:'ease-in-out'}],
  slide:['slip',1200,[T(320,0,0),{...T(-20,0,-24),offset:.6},{...T(-6,0,80),offset:.8},T(0,0)]],rocket:['rocket',1100,[T(330,-160,-70),{...T(-10,-30,-20),offset:.7},T(0,0)]],spring:['boing2',1300,[T(280,0),{...T(210,-90,20),offset:.2},{...T(140,0,0,1.3,.7),offset:.4},{...T(70,-70,-20),offset:.6},{...T(0,0,0,1.35,.65),offset:.82},T(0,0)]],
  grow:['pops',1000,[T(0,0,0,.05),{...T(0,0,0,.4),offset:.3},{...T(0,0,0,.35),offset:.4},{...T(0,0,0,.8),offset:.65},{...T(0,0,0,.72),offset:.75},T(0,0)]],cannon:['cannon',900,[T(420,120,0,.2),{...T(180,-150,-400,.8),offset:.5},{...T(0,0,-720,1.3,.7),offset:.85},T(0,0,-720)],{org:'50% 55%'}],
  rope:['whoosh',1600,[T(160,-190,-40),{...T(-50,0,24),offset:.45},{...T(20,0,-10),offset:.75},T(0,0)],{prop:'rope',easing:'ease-in-out'}],sled:['sleigh',1200,[T(330,-20,-9),{...T(-14,0,5),offset:.78},T(0,0)],{under:1}],
  tip:['tiptoe',1700,[T(240,0),T(180,-4,5),T(150,0,-3),T(90,-4,5),T(60,0,-3),T(20,-4,5),T(0,0)],{easing:'linear',go:1}],ghost:['wind',1500,[{...T(0,-60,0,1.7),opacity:0},{...T(12,-20,6,1.2),opacity:.5},{...T(0,0),opacity:1}]],
  turn:['zip',800,[T(0,0,0,0,1),T(0,0,0,-1,1),T(0,0,0,1,1),T(0,0,0,-1,1),T(0,0)]],flat:['squeak2',1100,[T(0,0,0,1.8,.04),{...T(0,0,0,1.8,.04),offset:.45},{...T(0,-18,0,.75,1.3),offset:.72},T(0,0)]],
  belly:['whoosh',1200,[T(330,20,-90),{...T(20,20,-90),offset:.62},{...T(0,-16,-20),offset:.85},T(0,0)],{org:'50% 60%'}],bee:['mice',1600,[T(260,-220),T(120,-60,20),T(170,-180,-20),T(40,-40,15),T(60,-120,-15),T(0,0)]]};
 const accFor=()=>bag('acc',X.acc);
 function actor(who,ac,loop,sad,style){const a=div('act'+(sad?' sad':''),style&&px(style)),en=div('en'),lp=div('lp l-'+loop,null,X.svg(who,ac));en.append(lp);a.append(en);a.en=en;a.lp=lp;a.who=who;return a}
 function enter(a,name,mir){const [s,d,k,o={}]=EN[name];if(o.prop){const p=div('prop',null,X.prop[o.prop]);a.en.prepend(p);later(()=>{const q=anim(p,[{transform:'none',opacity:1},{transform:'translateY(-300px)',opacity:0}],{duration:600});if(q)q.onfinish=()=>p.remove();else p.remove()},d)}
  if(o.under)a.en.append(div('under'));if(o.org)a.en.style.transformOrigin=o.org;const l=a.lp.className;if(o.go||name=='sled'){a.lp.className='lp';a.classList.add('go');later(()=>{a.lp.className=l;a.classList.remove('go')},d)}
  anim(a.en,mir?k.map(f=>({...f,transform:f.transform.replace(/translate\((-?[\d.]+)%/,(m,x)=>`translate(${-x}%`).replace(/rotate\((-?[\d.]+)/,(m,x)=>`rotate(${-x}`)})):k,Object.assign({duration:d},o.easing?{easing:o.easing}:{}));return [s,d]}
 const say=(t,s,dir)=>div('say '+dir,px(s)).appendChild(document.createTextNode(t)).parentNode;
 /* мелочь: дождь, фонтан, взрыв */
 const BITS={mand:['mand'],party:['conf','conf2','conf3'],snow:['snow','flake'],love:['heart'],stars:['star'],vals:['val'],candy:['candy'],gifts:['gift'],bells:['bell','note'],bub:['bub'],pelm:['pelm'],pea:['pea'],mix:['mand','star','heart','candy','gift'],kitchen:['pelm','pea','fish','cork'],toys:['duck','star','bell','candy']};
 const bit=(k,x,y,s)=>{const b=div('bit',px({left:x-s/2,top:y-s/2,width:s,height:s}),X.small(k));box.append(b);return b};
 const fly=(b,k,o)=>{const q=anim(b,k,o);if(q)q.onfinish=()=>b.remove();else b.remove()};
 const tr=(x,y,r,s=1)=>`translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
 function burst(set,x,y,n=12,k=1,sz=34){for(let i=0;i<n;i++){const b=bit(one(BITS[set]||set),x,y,R(.7,1.2)*sz),a=R(0,6.28),v=R(60,190)*k,dx=Math.cos(a)*v,dy=Math.sin(a)*v-70*k,r=R(-500,500);fly(b,[{transform:tr(0,0,0,.2)},{transform:tr(dx,dy,r*.6),opacity:1,offset:.45,easing:'ease-in'},{transform:tr(dx*1.5,dy+260*k,r),opacity:0}],{duration:R(900,1600)})}}
 function rain(set,n=22,ms=3200){for(let i=0;i<n;i++){const x=R(20,1260),b=bit(one(BITS[set]),x,-40,R(26,52)),r=R(-700,700);fly(b,[{transform:tr(0,0,0)},{transform:tr(R(-90,90),820,r)}],{duration:R(1500,2600),delay:R(0,ms-1500),easing:'ease-in'})}}
 function fountain(set,x=640,n=26,y=730){for(let i=0;i<n;i++){const b=bit(one(BITS[set]),x,y,R(26,48)),dx=R(-430,430),h=R(260,600),r=R(-700,700);fly(b,[{transform:tr(0,0,0,.4),easing:'cubic-bezier(.2,.7,.5,1)'},{transform:tr(dx*.6,-h,r*.5),offset:.45,easing:'cubic-bezier(.5,0,.8,.3)'},{transform:tr(dx,80,r)}],{duration:R(1700,2500),delay:i*45})}}
 function blizzard(set,n=20){for(let i=0;i<n;i++){const b=bit(one(BITS[set]),1330,R(60,680),R(22,48));fly(b,[{transform:tr(0,0,0)},{transform:tr(-1420,R(-90,160),R(-900,-300))}],{duration:R(1300,2300),delay:R(0,1400),easing:'linear'})}}
 function salute(n=5,top=60,bot=300){for(let i=0;i<n;i++)later(()=>{const x=R(140,1140),y=R(top,bot);burst(one(['party','stars','love','mand','snow','candy']),x,y,12,1.1,28);snd('firework',.5,-.0)},i*650)}
 const setName=()=>bag('bits',Object.keys(BITS));
 const EFFECT={rain:s=>rain(s),fountain:s=>fountain(s),blizzard:s=>blizzard(s),burst2:s=>{burst(s,250,300,12,1.5);later(()=>burst(s,1030,300,12,1.5),350)},salute:()=>salute()};
 /* звук реакции: голос героя, шутка или мелодия */
 const TUNES=A?Object.keys(A.M.up).flatMap(m=>Object.keys(A.I).map(i=>[m,i])):[],LOWS=A?Object.keys(A.M.low).flatMap(m=>Object.keys(A.I).map(i=>[m,i])):[];
 const melody=(low,v=.8,max=5)=>{if(A&&mode=='full'&&!box.hidden)A.tune(...bag(low?'lows':'tunes',low?LOWS:TUNES),v,0,max)};
 const voice=(a,pool,name,v=1)=>snd(Math.random()<.3&&A.F[X.C[a.who][5]]?X.C[a.who][5]:bag('s'+name,pool),v);
 const line=(k,who,w)=>{const own=X.C[who][4];return !/^(bad|none|miss|sunk|pBad|pNone|pLose)$/.test(k)&&Math.random()<.22?one(own):bag(k,L[k]).replace(/\{w\}/g,w||'')};
 const cast=()=>bag('cast',X.names);
 const clear=()=>{gen++;timers.forEach(clearTimeout);timers=[];if(box)box.textContent='';if(A)A.stop()};
 /* один герой с репликой */
 function solo(o){const who=o.who||cast(),sad=!!o.sad,loop=sad?bag('sad',SAD):bag('happy',HAPPY),a=actor(who,sad&&Math.random()<.5?'no':accFor(),o.loop||loop,sad,{left:o.x,top:o.y,width:o.w,height:o.w*1.2});
  const back=div('act',px({left:0,top:0,width:1280,height:o.clip||o.y+o.w*1.2+2,overflow:'visible'}));back.append(a);box.append(back);
  const en=o.en||bag('en',Object.keys(EN).filter(k=>!(o.noTop&&/drop|chute|umb|balls|rope/.test(k)))),[s,d]=enter(a,en,o.mir);snd(s,.6*(o.v||1));
  later(()=>{if(o.snd)o.snd(a);if(o.text!==null)box.append(say(o.text||line(o.lines,who,o.w1),o.say,o.dir))},d);return [a,d]}
 /* викторина: ответ открыт */
 function reveal(kind,w1){const an=document.querySelector('#ans'),sp=document.querySelector('.split');if(!an)return;const k=1/Math.min(innerWidth/1280,innerHeight/720),oy=(innerHeight*k-720)/2,y=an.getBoundingClientRect().top*k-oy,bad=kind=='bad'||kind=='none',W=sp?112:158;
  const a=solo({x:1204-W,y:y-W*1.2+3,w:W,sad:bad,lines:kind,w1,dir:'r',say:{right:1280-(1204-W)+16,bottom:720-y+(sp?16:34),maxWidth:sp?230:270,fontSize:sp?19:25},snd:a=>{if(kind=='none')voice(a,NUL,'none');else if(bad)Math.random()<.2?melody(1,.7,3.4):voice(a,NEG,'bad');else Math.random()<.35?melody(0,.8,4):voice(a,POS,'good')}});
  if(!bad)later(()=>burst(setName(),1204-W/2,y-W*.6,kind=='both'?16:9,1,30),a[1]);if(kind=='both'&&Math.random()<.45)later(()=>rain(setName(),12,2200),a[1]+200)}
 /* большие сценки на весь экран */
 const BIG={
 duet:(l,v)=>{[0,1].forEach(i=>later(()=>solo({x:i?1056:34,y:474,w:190,mir:!i,lines:l,v,text:i?null:undefined,dir:'d',say:{left:22,bottom:252,maxWidth:205,fontSize:22},snd:a=>i?0:voice(a,POS,'good',v)}),i*300))},
 duel:(l,v)=>{const s=[0,1].map(i=>solo({x:i?1056:34,y:474,w:190,mir:!i,en:'walk',loop:'idle',text:null,lines:l,v})[0]);[0,1,0,1,1,0].forEach((i,n)=>later(()=>{const x0=i?1090:190,x1=i?130:1150,b=bit('snow',x0,560,38);snd('whoosh',.4*v);fly(b,[{transform:tr(0,0,0),easing:'cubic-bezier(.3,.6,.6,1)'},{transform:tr((x1-x0)/2,-190+n*12,200),offset:.5,easing:'cubic-bezier(.4,0,.7,.4)'},{transform:tr(x1-x0,0,400)}],{duration:750});later(()=>{burst('snow',x1,560,8,.6,24);snd('splat',.6*v);const t=s[1-i];anim(t.en,[T(0,0),T(i?-9:9,0,i?-13:13),T(0,0)],{duration:350});if(n>3){t.lp.className='lp l-dizzy';snd(one(['haha','giggle','uhoh']),.7*v)}},750)},1400+n*760));later(()=>box.append(say(one(['Снежки! Кто первый начал?','Ничья, оба в снегу','Перемирие! У меня лапки']),{left:22,bottom:252,maxWidth:205,fontSize:22},'d')),6200)},
 parade:(l,v)=>parade(bag('parade',['train','march','chase','skate','geese','sleds']),v),fly:(l,v)=>flyby(v),
 fly2:(l,v)=>{flyby(v);later(()=>flyby(v*.6,1),1500)},storm:(l,v)=>{EFFECT[bag('eff',Object.keys(EFFECT))](setName());voice({who:cast()},POS,'good',v);later(()=>BIG.duet(l,v),900)},giant:(l,v)=>{const who=cast(),a=actor(who,accFor(),bag('happy',HAPPY),0,{left:20,top:430,width:240,height:288});box.append(a);anim(a.en,[T(-20,110),{...T(-20,55),offset:.4},{...T(-20,55),offset:.65},T(0,0)],{duration:1700});snd('updown',.7*v);later(()=>{voice(a,POS,'good',v);box.append(say(line(l,who),{left:22,bottom:300,maxWidth:205,fontSize:22},'d'))},1700)}};
 function walkAcross(els,ms,rev){els.forEach(([e,x])=>{const w=e._w;box.append(e);fly(e,[{transform:`translateX(${rev?1300+x:-x-w-20}px)`},{transform:`translateX(${rev?x-els[els.length-1][1]-300:1300+els[els.length-1][1]-x}px)`}],{duration:ms,easing:'linear'})})}
 function parade(k,v=1,q){const els=[],base=714,add=(e,w,h,x,up=0)=>{Object.assign(e.style,px({left:0,top:base-h-up,width:w,height:h}));e._w=w;els.push([e,x])};let ms=8500,rev=false;
  const mini=(who,loop,go)=>{const a=actor(who,accFor(),loop,0);if(go)a.classList.add('go');return a};
  if(k=='train'){add(div('car',null,X.engine),150,112,0);for(let i=0;i<5;i++){const c=div('car',null,X.wagon(X.WC[i])),r=mini(cast(),one(['sway','hop','head']));Object.assign(r.style,px({left:22,top:-40,width:70,height:84}));c.prepend(r);add(c,114,114,150+i*110)}snd('choo',.8*v);later(()=>snd('choo',.4*v),3500)}
  if(k=='march'){for(let i=0;i<6;i++)add(mini(cast(),i%2?'can':'hop',1),86,103,i*112);melody(0,.6*v,5)}
  if(k=='chase'){const b=div('car',null,X.small('snow'));add(b,130,130,430);const s=b.firstChild;anim(s,[{transform:'rotate(0)'},{transform:'rotate(1400deg)'}],{duration:6500,easing:'linear'});for(let i=0;i<3;i++)add(mini(cast(),'head',1),84,101,i*112);ms=6000;snd('tiptoe',.8*v);later(()=>snd('ooh',.7*v),900);later(()=>snd('stomp',.7*v),1600);later(()=>snd('mice',.5*v),2600)}
  if(k=='skate'){for(let i=0;i<4;i++)add(mini(cast(),one(['moon','spin','sway']),0),90,108,i*170);ms=6500;melody(0,.6*v,5)}
  if(k=='geese'){for(let i=0;i<7;i++)add(mini('goose','sway',1),i?56:104,i?67:125,i?64+i*70:0);snd('honk',.8*v);[1200,2300,3600].forEach(t=>later(()=>snd(one(['honk','quack','squeak']),.5*v),t))}
  if(k=='sleds'){for(let i=0;i<4;i++){const a=mini(cast(),'head');a.en.append(div('under'));add(a,84,101,i*150,8)}ms=5000;snd('sleigh',v);later(()=>snd('yahoo',.7*v),900)}
  walkAcross(els,ms,rev)}
 function flyby(v=1,low){const k=bag('veh',Object.keys(X.V)),[rx,ry,rw]=X.V[k][1],s=low?.55:.62,c=div('car',px({left:0,top:low?130:66,width:300*s,height:200*s}),X.veh(k)),a=actor(cast(),accFor(),one(['sway','head','idle']),0,{left:rx*s,top:ry*s,width:rw*s,height:rw*1.2*s});if(k=='balloon'||k=='sleigh')c.prepend(a);else c.append(a);box.append(c);
  const up=k=='rocket'||k=='samorocket',y=[0,26,-14,20,0];fly(c,y.map((d,i)=>({transform:`translate(${-260+i*400}px,${up?90-i*32:d}px) rotate(${up?-8:i%2?4:-4}deg)`})),{duration:up?4200:7000,easing:'linear'});snd({sleigh:'sleigh',rocket:'rocket',balloon:'wind',broom:'whoosh',carpet:'theremin',plane:'zip',samorocket:'kettle',pike:'bubble'}[k],.8*v);later(()=>snd(one(['hoho','yahoo','giggle','haha','honk','goat']),.6*v),1700)}
 let fly1=0;
 /* первый экран, перерывы и финал: сценки сменяют друг друга */
 function show(phase){const l={intro:'start',roundEnd:'mid',final:'end'}[phase];
  if(phase=='intro')return BIG[bag('bigI',['duet','fly2','giant','duel','duet','storm'])](l,.8);
  let n=0;const list=phase=='final'?['duet','parade','storm','fly2','duel','parade','giant']:['duet','duel','parade','giant','storm','fly2'];
  if(phase=='final'){fountain(setName(),200,18);later(()=>fountain(setName(),1080,18),500);later(()=>salute(4,110,220),1500)}
  const step=()=>{if(n)box.textContent='';BIG[n?bag('big'+phase,list):'duet'](l,n==0?.7:n<4?.5:.16);n++;later(step,9500)};later(step,phase=='final'?2800:700)}
 function lobby(){let n=0;const step=()=>{box.textContent='';const v=n%3==0?.45:.14;if(n%3==1&&!fly1)flyby(v);else if(n%3==2)idleOne(v);else{idleOne(v)}n++;later(step,11000)};const idleOne=v=>solo({x:690,y:512,w:160,lines:'idle',v,dir:'d',say:{left:672,bottom:222,maxWidth:200,fontSize:21},snd:a=>voice(a,POS,'good',v)});later(step,3500)}
 /* «Морской бой» */
 const SEA=['fish','duck','boot','crab','mail','anchor','ring','mand','val','bub','pelm','candy'],WORDS=['Плюх!','Бульк!','Буль!','Пшик!','Плесь!','Хлюп!','Ой, мимо!','Плямс!'],BOOM=['БАХ!','БУМ!','БАБАХ!','ТРАХ!','ХРЯСЬ!','ДЗЫНЬ!','БДЫЩ!','ШАРАХ!','БУМС!'];
 const word=(t,x,y,r)=>{const w=div('boom',{left:x+'px',top:y+'px',transform:'translate(-50%,-50%)'});w.textContent=t;box.append(w);const m='translate(-50%,-50%) ';fly(w,[{transform:m+'scale(.1)'},{transform:m+`scale(1.35) rotate(${r}deg)`,offset:.2},{transform:m+`scale(1) rotate(${r}deg)`,offset:.75},{transform:m+'translateY(-40px)',opacity:0}],{duration:1500})};
 function seaShot(s){const l=s.last;if(!l)return;const x=(l.by==0?748:88)+l.c%10*44+22,y=176+(l.c/10|0)*44+22,cx=Math.max(90,Math.min(1190,x)),wy=y<260?y+62:y-62;
  if(!l.r){const who=Math.random()<.5,w=who?78:58,e=who?actor(cast(),accFor(),'jelly',Math.random()<.5):div('bit',null,X.small(bag('sea',SEA)));Object.assign(e.style,px({left:x-w/2,top:y-w,width:w,height:who?w*1.2:w}));box.append(e);fly(e,[{transform:'translateY(40px) scale(.1)'},{transform:'translateY(-46px) scale(1) rotate(-14deg)',offset:.35},{transform:'translateY(-30px) scale(1) rotate(12deg)',offset:.65},{transform:'translateY(60px) scale(.1) rotate(60deg)',opacity:0}],{duration:1900,delay:200});burst(['tear','bub'],x,y,9,.55,20);word(bag('w0',WORDS),cx,wy,R(-10,10));snd(bag('smiss',['plop','bubble','quack','glug','drip','honk','squeak','boing','croak','hic','meow','uhoh','oink','slip','kettle','laser','giggle']),.6,.55)}
  else{burst(one(['stars','party','mix','kitchen','toys']),x,y,14,.8,26);word(bag('w1',BOOM),cx,wy,R(-14,14));snd(bag('shit',['crack','spoon','haha','ooh','clink','yahoo','gong','firework','toy','moo','rooster','spring','wow','badum','horse','camera','coin','goat']),.6,.6)}
  if(l.r||Math.random()<.6)later(()=>solo({x:578,y:613,w:84,lines:l.r?'hit':'miss',sad:l.r==0&&Math.random()<.5,noTop:1,v:.3,en:bag('seaEn',['pop','peek','grow','turn','flat','ghost']),dir:'d',say:{left:532,bottom:114,width:172,fontSize:27}}),500)}
 function sea(S,was){const s=S.sea,ph=S.phase;
  if(ph=='seaFire'&&was=='seaShot')seaShot(s);
  if(ph=='seaSunk'){solo({x:1108,y:64,w:130,sad:1,noTop:1,en:bag('seaEn',['pop','peek','grow','turn','flat','ghost']),lines:'sunk',dir:'u',say:{right:26,top:234,maxWidth:210},snd:a=>voice(a,NEG,'bad',.8)});burst(one(['kitchen','bub','stars']),308,380,16,1.2)}
  if(ph=='seaWin'){solo({x:553,y:326,w:174,lines:'win',noTop:1,en:bag('seaEn',['pop','peek','grow','turn','flat','ghost']),dir:'d',say:{left:542,bottom:410,width:196},snd:a=>voice(a,POS,'good',.8)});later(()=>fountain(setName(),640,24),1300);later(()=>melody(0,.7,5),2600);[4000,9000,15000].forEach(t=>later(()=>salute(3,60,560),t))}
  if(ph=='seaPlace'||ph=='lobby'){const lb=ph=='lobby';let n=0;const step=()=>{box.textContent='';solo({x:lb?590:564,y:lb?500:400,w:lb?160:150,noTop:1,en:bag('seaEn',['pop','peek','grow','turn','flat','ghost']),lines:lb?'lobbySea':'seaPlace',v:.3,dir:'d',say:{left:lb?566:540,bottom:lb?232:332,width:lb?190:196},snd:a=>voice(a,POS,'good',n%3?.12:.4)});n++;later(step,12000)};later(step,1500)}}
 /* вход с телевизора: вызывается на каждое новое состояние */
 let last='',wasPh='';
 const fit=()=>{if(box)box.style.transform=`scale(${Math.min(innerWidth/1280,innerHeight/720)})`};addEventListener('resize',fit);
 function tv(S,isSea){if(!box){box=document.querySelector('#fun');fit()}box.classList.toggle('ink',isSea);box.hidden=S.paused||mode=='off';
  const k=S.phase+S.step+isSea;if(k==last)return;const was=wasPh;last=k;wasPh=S.phase;
  // снаряд ещё летит: комментатор досматривает
  if(!(S.phase=='seaShot'))clear();if(mode=='off'||S.phase=='question')return;
  later(()=>{if(isSea)return sea(S,was);
   if(S.phase=='lobby')return lobby();
   if(S.phase=='reveal'){const won=S.players.filter(p=>S.unit?p.answer==0:p.gained),ans=S.players.filter(p=>p.answer>=0);return reveal(won.length>1&&won.length==S.players.length?'both':won.length?'one':ans.length?'bad':'none',one(won.map(p=>p.name).concat(won.length?[]:['']))) }
   if(['intro','roundEnd','final'].includes(S.phase))show(S.phase)},isSea?20:350)}
 const setMode=()=>{mode=MODES[(MODES.indexOf(mode)+1)%3];put('funMode',mode);if(A&&mode!='full')A.stop();if(mode=='off')clear();return mode};
 const label=()=>'Сценки: '+{full:'со звуком',quiet:'без звука',off:'выключены'}[mode];
 /* телефон: герой с репликой рядом с текстом */
 function mini(k,sad,big){const w=div('mini-fun'+(big?' big':'')+(document.body.classList.contains('sea')?' ink':'')),who=cast(),a=actor(who,sad&&Math.random()<.5?'no':accFor(),bag(sad?'sad':'happy',(sad?SAD:HAPPY).filter(x=>!/faint|flip/.test(x))),sad);w.append(a);if(k){let t=line(k,who);while(!big&&/\S{12,}/.test(t))t=line(k,who);const s=say(t,{},'l');s.style.setProperty('--ox','0%');w.append(s)}anim(a.en,EN[one(['pop','grow','turn','flat','peek'])][2],{duration:700});return w}
 return {tv,mini,setMode,label,clear,bag,stats:()=>({cast:X.names.length,acc:X.acc.length,en:Object.keys(EN).length,happy:HAPPY.length,sad:SAD.length,veh:Object.keys(X.V).length,bits:Object.keys(BITS).length,eff:Object.keys(EFFECT).length,fx:A?Object.keys(A.F).length:0,tunes:TUNES.length+LOWS.length,lines:Object.values(L).reduce((a,b)=>a+b.length,0)+X.names.length*3}),_:{BIG,parade,flyby,solo,EN,HAPPY,SAD,box:()=>box}};
})();
