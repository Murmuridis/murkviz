/* Морской бой на телевизоре. post, qrcode, bell и ac — из tv.html */
const Sea=(()=>{
 const A=SeaArt,{INK,RED,esc}=A;let box,step=-1,phase='',html='',cnt=0,placed=0;
 const T=(x,y,size,t,o={})=>{const w=o.w||0,len=String(t).length*.46*size,s=w&&len>w?size*w/len:size;return `<text x="${x}" y="${y}" font-size="${s.toFixed(1)}" fill="${o.c||INK}" text-anchor="${o.a||'middle'}"${o.r?` transform="rotate(${o.r} ${x} ${y})"`:''}>${esc(t)}</text>`};
 const check=(x,y)=>`<path transform="translate(${x} ${y})" d="M5 22L18 36L45 5" fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
 const boat=(x,y,k,sink)=>`<g transform="translate(${x} ${y}) scale(${k})">${A.boat(sink)}</g>`;
 const page=b=>`<svg viewBox="0 0 1280 720"><defs><pattern id="kl" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 .5H44M.5 0V44" stroke="#b9cfe6" fill="none"/></pattern></defs><path d="M-2200 -1100H3520V1804H-2200Z" fill="url(#kl)"/><path d="M1232 -1100V1804" stroke="#dd6a6a" stroke-width="2"/>${b}</svg>`;
 const labels=x=>{let s='';for(let i=0;i<10;i++)s+=T(x+i*44+22,166,34,A.ABC[i])+T(x-25,209+i*44,34,i+1);return s};
 const field=(x,d,o)=>`<g transform="translate(${x} 176)">${A.board(d,o)}</g>`;
 const name=(d)=>d.name+(d.online?'':' (нет связи)');
 const afloat=(x,d)=>T(x+220,674,38,d.online?'на плаву '+d.afloat+' из 10':'телефон не на связи',d.online?{}:{c:RED});

 function lobby(S){
  let b=T(88,166,118,'Морской бой',{a:'start'})+boat(120,196,1.55);
  const on=S.players.filter(p=>p.online),two=on.slice(0,2);
  [0,1].forEach(i=>{const y=568+i*62,p=two[i];b+=p?T(88,y,54,p.name,{a:'start',w:250})+check(350,y-38)+T(418,y,40,'на борту',{a:'start'}):T(88,y,40,i?'Ждём второго игрока...':'Ждём первого игрока...',{a:'start',c:RED})});
  if(S.url){const q=qrcode(0,'M');q.addData(S.url);q.make();const n=q.getModuleCount(),k=296/n;let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
   b+=`<rect x="792" y="88" width="352" height="352" fill="#fff" stroke="${INK}" stroke-width="4"/><path transform="translate(820 116) scale(${k})" d="${d}" fill="${INK}" shape-rendering="crispEdges"/>`+T(968,488,40,'Наведите камеру телефона')+T(968,530,32,S.url)}
  else b+=T(968,260,40,'Телевизор не в сети')+T(968,310,34,'Подключите его к домашнему Wi-Fi');
  b+=(two.length==2?`<g data-k="ok" style="cursor:pointer"><rect x="792" y="556" width="352" height="66" rx="10" fill="${RED}"/>${T(968,601,40,'OK — начать',{c:'#fff'})}</g>`:'')+`<g data-k="down" style="cursor:pointer">${T(968,664,32,'▼ вернуться к викторине')}</g>`;
  return b}
 function place(S,s){
  const col=(x,d)=>{let b=T(x,170,56,name(d),{a:'start',w:440}),y=220;[4,3,2,1].forEach(n=>{for(let i=0;i<5-n;i++){const X=x+i*(n+1)*44;b+=i<d.placed[n-1]?`<g transform="translate(${X} ${y})">${A.ship([0,0,n,0])}</g>`:`<rect x="${X+3}" y="${y+3}" width="${n*44-6}" height="38" fill="none" stroke="#6d80b8" stroke-width="3" stroke-dasharray="8 8"/>`}y+=88});
   const k=d.placed.reduce((a,b)=>a+b);return b+(d.ready?T(x,612,52,'Готово!',{a:'start',c:RED})+check(x+150,574):T(x,612,52,k+' из 10',{a:'start'}))};
  return T(638,84,60,'Расставляем корабли',{c:RED})+col(88,s.sides[0])+col(748,s.sides[1])+T(638,682,36,'Корабли не касаются друг друга даже углами')}
 function battle(S,s,fresh){
  const shot=S.phase=='seaShot',foe=1-s.turn,l=s.last;
  let b='';s.sides.forEach((d,i)=>{const x=i?748:88;b+=T(x+220,112,56,A.of('Море',d.name),{w:440})+labels(x)+field(x,d,{aim:shot&&i==foe?s.aim:-1,anim:fresh,fresh:fresh&&!shot&&l&&1-l.by==i?l.c:-1})+afloat(x,d)});
  const me=s.sides[s.turn];b+=`<rect x="544" y="214" width="150" height="180" fill="#f8f9f4"/>`+T(618,254,38,'стреляет',{c:RED})+T(618,316,68,me.name,{c:RED,w:152})+`<path transform="translate(548 330)${foe?' translate(140 0) scale(-1 1)':''}" d="M132 24Q70 14 10 26M30 8L9 26L32 42" fill="none" stroke="${RED}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(shot||l)b+=`<rect x="544" y="430" width="150" height="124" fill="#f8f9f4"/>`+T(618,458,30,s.sides[shot?s.turn:l.by].name,{w:146})+T(618,494,34,A.cell(shot?s.aim:l.c))+T(618,542,48,shot?'...':['Мимо','Ранен!','Убит!'][l.r],shot||!l.r?{}:{c:RED});
  return b}
 function sunk(S,s,fresh){const l=s.last,d=s.sides[1-l.by],end=!d.afloat;
  return T(308,112,56,A.of('Море',d.name),{w:440})+labels(88)+field(88,d,{fresh:fresh?l.c:-1})+afloat(88,d)+T(914,200,170,'Убит!',{c:RED,r:-4})+boat(680,220,1.75,true)+T(914,580,46,A.deck(l.n)+' на '+A.cell(l.c))+T(914,646,46,end?'Это был последний корабль!':'Ещё выстрел: '+s.sides[l.by].name,{c:RED,w:560})}
 function win(S,s){const w=s.sides[0].afloat?0:1,W=s.sides[w],L=s.sides[1-w];
  const col=(x,d,v)=>{let b=T(x,346,60,d.name,{a:'start',w:240})+T(x+345,362,130,A.mark(v,d.hits),{c:RED,r:-6});[['выстрелов',d.shots],['попаданий',d.hits],['точность',(d.shots?Math.round(d.hits/d.shots*100):0)+'%']].forEach(([a,n],i)=>{b+=T(x,428+i*44,40,a,{a:'start'})+T(x+440,428+i*44,40,n,{a:'end'})});return b};
  return T(88,152,124,A.of('Победа',W.name)+'!',{a:'start',c:RED,w:740})+T(88,232,46,A.of('Весь флот',L.name)+' на дне',{a:'start',w:700})+boat(850,20,1.4)+col(88,W,1)+col(748,L,0)+T(638,626,50,`Счёт вечера: ${W.name} ${W.wins}, ${L.name} ${L.wins}`,{w:1100})+T(638,684,36,'OK — реванш, «Назад» — закончить')}

 /* ---------- звуки: без файлов, собираются на ходу ---------- */
 let nb;const noise=c=>{if(nb&&nb.sampleRate==c.sampleRate)return nb;const n=c.sampleRate*2;nb=c.createBuffer(1,n,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return nb};
 const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
 const N=(c,o,t,type,f0,f1,q,v,a,d)=>{const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noise(c);s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,a,v,d);s.connect(f).connect(g).connect(o);s.start(t,Math.random()*1.5);s.stop(t+d+.05)};
 const O=(c,o,t,type,f0,f1,v,a,d)=>{const s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,a,v,d);s.connect(g).connect(o);s.start(t);s.stop(t+d+.05)};
 const bubbles=(c,o,t,n,span,v)=>{for(let i=0;i<n;i++){const f=260+Math.random()*420;O(c,o,t+span*(i+Math.random()*.6)/n,'sine',f,f*2.1,v,.01,.13)}};
 const snd={
  tick:(c,o,t)=>{N(c,o,t,'bandpass',3200,2300,1.4,1.5,.01,.12);N(c,o,t+.13,'bandpass',2600,3400,1.4,1.3,.01,.1)},
  pencil:(c,o,t)=>{for(let i=0;i<6;i++)N(c,o,t+i*.13,'bandpass',i%2?2400:3600,i%2?3600:2400,1.3,1.3+.3*(i%3),.03,.15)},
  splash:(c,o,t)=>{N(c,o,t,'lowpass',2600,260,.7,1.7,.02,.75);N(c,o,t+.05,'highpass',2600,5200,.5,.5,.08,.9);O(c,o,t,'sine',230,70,.35,.01,.28);bubbles(c,o,t+.35,5,.6,.4)},
  boom:(c,o,t)=>{N(c,o,t,'lowpass',2400,70,.8,1.1,.005,1.3);N(c,o,t,'bandpass',900,220,.6,.9,.004,.7);O(c,o,t,'sine',130,34,.9,.005,.8);O(c,o,t,'triangle',210,48,.4,.005,.3);for(let i=0;i<7;i++)N(c,o,t+.25+Math.random()*.8,'bandpass',900+Math.random()*1500,500,2,.28,.004,.07)},
  sunk:(c,o,t)=>{snd.boom(c,o,t);snd.boom(c,o,t+.42);O(c,o,t+.9,'sawtooth',105,42,.13,.3,2.1);O(c,o,t+.9,'triangle',158,60,.2,.3,2.1);N(c,o,t+1.2,'lowpass',700,180,.7,.5,.5,2.3);bubbles(c,o,t+1.7,16,2.1,.17)},
  win:(c,o,t)=>{[[392,0,.16],[523.25,.17,.16],[659.26,.34,.16],[783.99,.51,.34],[659.26,.87,.16],[783.99,1.04,1.3]].forEach(([f,at,d])=>{O(c,o,t+at,'triangle',f,f,.38,.02,d+.25);O(c,o,t+at,'sawtooth',f,f,.09,.03,d+.2);O(c,o,t+at,'triangle',f/2,f/2,.22,.02,d+.25)});[523.25,659.26].forEach(f=>O(c,o,t+1.04,'triangle',f,f,.2,.02,1.5));N(c,o,t+1.04,'highpass',5000,8000,.5,.16,.01,1.2)}};
 let out;const play=(n,at=0)=>{try{ac=ac||new AudioContext();if(ac.state=='suspended')ac.resume();if(!out||out.context!=ac){out=ac.createDynamicsCompressor();out.threshold.value=-14;const g=ac.createGain();g.gain.value=.6;out.connect(g).connect(ac.destination)}snd[n](ac,out,ac.currentTime+.02+at)}catch(e){}};

 const on=S=>S.phase.startsWith('sea')||S.phase=='lobby'&&S.seaMode;
 function render(S){
  if(!box){box=document.createElement('div');box.id='sea';document.body.insertBefore(box,document.querySelector('#menu'));box.onclick=e=>{const k=e.target.closest('[data-k]');if(k)remote(k.dataset.k)}}
  const s=S.sea,fresh=step!=S.step,was=phase;box.hidden=false;
  const h=page(S.phase=='lobby'?lobby(S):S.phase=='seaPlace'?place(S,s):S.phase=='seaSunk'?sunk(S,s,1):S.phase=='seaWin'?win(S,s):battle(S,s,1));
  if(h!=html||fresh){html=h;box.innerHTML=h}
  if(S.phase=='lobby'){const n=S.players.filter(p=>p.online).length;if(was=='lobby'&&n>cnt)play('tick');cnt=n}
  if(S.phase=='seaPlace'){const n=s.sides.reduce((a,d)=>a+d.placed.reduce((x,y)=>x+y)+(d.ready?50:0),0);if(was=='seaPlace'&&n>placed)n-placed>40?bell(784,0,.14):play('tick');placed=n}
  if(fresh&&was){if(S.phase=='seaShot')play('pencil');
   else if(S.phase=='seaSunk')play('sunk');else if(S.phase=='seaWin')play('win');
   else if(S.phase=='seaFire'&&was=='seaShot')play(s.last.r?'boom':'splash');
   else if(S.phase=='seaFire'&&was=='seaPlace'){bell(523.25);bell(783.99,.15)}}
  step=S.step;phase=S.phase}
 const hide=()=>{phase='';html='';if(box)box.hidden=true};
 function remote(k){
  if(S.phase=='lobby'){if(k=='ok')next();if(k=='down'||k=='back')post('mode',{m:'quiz'});return}
  if(S.phase=='seaWin'){if(k=='ok')next();if(k=='back')post('stop');return}
  if(k=='back')return post('pause',{on:1});if(k=='ok'&&S.phase=='seaSunk')next()}
 return {on,render,hide,remote,snd};
})();
