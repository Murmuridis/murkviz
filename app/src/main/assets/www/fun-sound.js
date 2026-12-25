/* Звуки сценок: файлов нет, всё собирается на ходу. Мелодии — народные и старинные */
const FunSound=(()=>{
 let c,out,nb;
 const init=()=>{ac=ac||new AudioContext();if(ac.state=='suspended')ac.resume();if(c!=ac){c=ac;out=c.createGain();const k=c.createDynamicsCompressor();k.threshold.value=-16;out.connect(k).connect(c.destination);nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}};
 let vol=1,live=[];
 const reg=(s,t,end)=>{s.start(t);s.stop(end);live.push(s);s.onended=()=>{live=live.filter(x=>x!=s)}};
 const env=(g,t,a,v,d,hold)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*vol,t+a);if(hold&&d>a*2)g.gain.linearRampToValueAtTime(v*vol*.6,t+d*.75);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
 const fr=(p,t,f,d)=>{f=[].concat(f);p.setValueAtTime(f[0],t);for(let i=1;i<f.length;i++)p.exponentialRampToValueAtTime(f[i],t+d*i/(f.length-1))};
 // тон; f — частота или путь частот; o.vib — дрожание, o.bp — «рот»
 const O=(t,type,f,v,d,o={})=>{const s=c.createOscillator(),g=c.createGain();s.type=type;fr(s.frequency,t,f,d);env(g,t,o.a||.008,v,d,o.bp||o.vib||o.lp);
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib;lg.gain.value=[].concat(f)[0]*(o.dep||.03);l.connect(lg).connect(s.frequency);reg(l,t,t+d)}
  if(o.bp){[].concat(o.bp[0]).length;o.bp.forEach(b=>{const q=c.createBiquadFilter();q.type='bandpass';q.Q.value=o.q||5;fr(q.frequency,t,b,d);s.connect(q).connect(g)})}else if(o.lp){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=o.lp;s.connect(q).connect(g)}else s.connect(g);
  g.connect(out);reg(s,t,t+d+.03)};
 const N=(t,type,f,q,v,d,a=.005)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;fr(b.frequency,t,f,d);env(g,t,a,v,d);s.connect(b).connect(g).connect(out);reg(s,t,t+d+.03)};
 const rep=(n,dt,f)=>t=>{for(let i=0;i<n;i++)f(t+i*dt,i)};
 const bell=(t,f,v=.15,d=.8)=>[[1,1],[2.76,.35],[5.4,.12]].forEach(([m,k])=>O(t,'sine',f*m,v*k,d/m**.5));
 const vow=(t,f,d,fm,v=.9)=>O(t,'sawtooth',f,v,d,{bp:fm,q:6,a:.03});
 const bub=(t,f=400)=>O(t,'sine',[f,f*2.2],.3,.11);
 const F={
 boing:t=>O(t,'triangle',[160,420,220,360,260],.4,.55,{vib:22,dep:.18}),
 boing2:t=>{O(t,'square',[90,300],.12,.22,{lp:900});O(t+.2,'triangle',[420,180,320,200],.3,.4)},
 up:t=>O(t,'sine',[300,1500],.25,.55,{vib:7}),down:t=>O(t,'sine',[1500,220],.25,.8,{vib:7}),
 updown:t=>O(t,'sine',[400,1300,400,1300,300],.24,1,{vib:8}),
 wah:t=>[[311,.3],[294,.3],[277,.3],[262,1]].forEach(([f,d],i)=>O(t+i*.33,'sawtooth',i==3?[f,f*.94]:f,.3,d,{bp:[[500,1100,500]],q:2,vib:i==3?6:0})),
 wah2:t=>[[233,.22],[220,.22],[208,.9]].forEach(([f,d],i)=>O(t+i*.26,'square',f,.16,d,{lp:800,vib:i==2?7:0,dep:.05})),
 quack:rep(3,.2,t=>O(t,'sawtooth',[300,240],.6,.15,{bp:[1100,1900],q:7})),
 honk:t=>[0,.28].forEach(k=>O(t+k,'sawtooth',[420,520,380],.7,.24,{bp:[900,1700],q:6})),
 meow:t=>vow(t,[480,720,640,390],.75,[[700,1500,900],[1700,2500,1500]]),
 meow2:t=>{vow(t,[620,900,560],.3,[[900,1500,800]]);vow(t+.36,[560,800,400],.7,[[800,1400,700],[2000,2600,1700]])},
 purr:rep(14,.055,(t,i)=>N(t,'lowpass',[260,120],1,.5,.05)),
 growl:t=>O(t,'sawtooth',[95,125,75],.5,.8,{bp:[300,800],q:3,vib:28,dep:.2}),
 goat:t=>O(t,'sawtooth',[430,400,370],.7,.85,{bp:[850,1900],q:5,vib:11,dep:.12}),
 oink:rep(3,.24,t=>{N(t,'bandpass',[500,900],5,.9,.13);O(t,'sawtooth',[150,210],.3,.13,{bp:[700],q:4})}),
 moo:t=>vow(t,[140,175,130],1.1,[[300,650,350],[900,1100,800]]),
 croak:rep(2,.34,t=>O(t,'square',[130,190],.3,.24,{bp:[800,1500],q:5,vib:36,dep:.3})),
 cuckoo:t=>{O(t,'triangle',784,.3,.25);O(t+.3,'triangle',622,.3,.4)},
 rooster:t=>[[500,.12],[600,.12],[800,.16],[1000,.7]].forEach(([f,d],i)=>vow(t+i*.16,i==3?[f,f*1.15,f*.6]:f,d,[[1200,1900,1000],[2600]],.7)),
 crow:rep(3,.3,t=>O(t,'sawtooth',[620,480],.6,.22,{bp:[1300,2200],q:4,vib:60,dep:.2})),
 squeak:rep(2,.2,t=>O(t,'sine',[900,1900,1100],.25,.16)),squeak2:t=>[1,1.3,.9,1.5].forEach((k,i)=>O(t+i*.12,'triangle',[1100*k,1700*k],.2,.09)),
 sniff:rep(3,.17,t=>N(t,'bandpass',[1800,3400],2,.6,.1,.04)),
 sneeze:t=>{[0,.3,.55].forEach((k,i)=>vow(t+k,[300+i*60,380+i*70],.2,[[800],[1300]],.5));N(t+.95,'bandpass',[3500,900],1,1.6,.4);vow(t+.95,[520,200],.35,[[900,500]],.8)},
 snore:t=>{N(t,'bandpass',[250,480],4,1.3,.7,.3);O(t+.8,'sine',[1100,700],.14,.7,{a:.1})},
 hic:rep(2,.55,t=>{O(t,'sine',[380,1050],.35,.09);bub(t+.1,700)}),
 hoho:t=>[0,.3,.6].forEach((k,i)=>vow(t+k,[150-i*8,118-i*8],.25,[[480],[850]],1.3)),
 haha:t=>[0,.15,.3,.45,.6].forEach((k,i)=>vow(t+k,[330-i*18,270-i*18],.13,[[850],[1400]],1)),
 giggle:t=>[0,.11,.22,.33,.44,.6].forEach((k,i)=>vow(t+k,[620+(i%2)*90,520],.1,[[1000],[2600]],.8)),
 ooh:t=>vow(t,[260,420,240],.9,[[380,600,360],[900]],1),aww:t=>vow(t,[360,300,190],1.1,[[800,650,450],[1200,900]],1),wow:t=>vow(t,[230,470,250],.7,[[350,1000,350],[900,1500,800]],1.1),
 uhoh:t=>{vow(t,[330,310],.18,[[600],[1100]]);vow(t+.28,[250,230],.4,[[450],[800]])},
 crowd:t=>{for(let i=0;i<7;i++)vow(t+Math.random()*.2,[180+i*37,230+i*45,200+i*40],1.3,[[600,900,700],[1200]],.3)},
 clap:t=>{for(let i=0;i<46;i++)N(t+Math.random()*1.7,'bandpass',1000+Math.random()*1300,2,.5*Math.random()+.15,.05)},
 cork:t=>{O(t,'sine',[300,1100],.7,.06);N(t,'bandpass',1200,1,1,.05);N(t+.07,'highpass',[3500,6000],.6,.5,1.2,.05);for(let i=0;i<8;i++)bub(t+.3+i*.1,500+Math.random()*700)},
 fizz:t=>N(t,'highpass',[4000,7500],.7,.4,1.4,.1),clink:t=>{[2100,3150,4400].forEach(f=>O(t,'sine',f,.14,.9));[2300,3400].forEach(f=>O(t+.13,'sine',f,.12,.8))},
 bubble:t=>{for(let i=0;i<9;i++)bub(t+i*.08,280+Math.random()*500)},plop:t=>{O(t,'sine',[700,180,460],.4,.2);N(t+.03,'lowpass',[1400,300],1,.6,.18)},drip:rep(4,.24,(t,i)=>O(t,'sine',[1500-i*180,700-i*60],.25,.1)),
 pop:t=>{O(t,'sine',[250,900],.5,.07);N(t,'bandpass',1500,1,.4,.04)},pops:rep(8,.09,(t,i)=>O(t,'sine',[220+i*70,700+i*130],.35,.06)),
 crunch:rep(5,.21,(t,i)=>{N(t,'bandpass',[2600,1300],1.4,.7,.09);N(t+.05,'highpass',4200,1,.25,.07)}),
 sleigh:rep(8,.16,(t,i)=>[3200,4100,5300,6400].forEach(f=>O(t,'sine',f+Math.random()*90,.045*(i%2?1:1.6),.12))),
 tinkle:rep(8,.07,(t,i)=>bell(t,1200*2**([0,4,7,12,16,19,24,28][i]/12),.09,.7)),tinkleD:rep(8,.08,(t,i)=>bell(t,3600/2**([0,3,7,10,12,15,19,24][i]/12),.09,.7)),
 slip:t=>{O(t,'sine',[1800,2400,500],.18,.5);N(t,'bandpass',[5000,1500],2,.5,.5);N(t+.52,'lowpass',[700,90],1,1.6,.25)},
 splat:t=>{N(t,'lowpass',[2600,300],1,1.5,.18);O(t,'sine',[220,70],.5,.16);for(let i=0;i<3;i++)N(t+.12+i*.09,'bandpass',900+i*300,4,.4,.06)},
 whoosh:t=>N(t,'bandpass',[300,2600,500],1.4,1,.7,.25),rocket:t=>{N(t,'lowpass',[400,2600,700],.8,1.1,1.4,.2);O(t,'sawtooth',[70,260],.15,1.2,{lp:700})},
 crack:t=>{for(let i=0;i<12;i++)N(t+i*.06+Math.random()*.03,'bandpass',900+Math.random()*2600,1.5,1.2,.05)},
 firework:t=>{O(t,'sine',[500,2200],.12,.6);N(t+.65,'lowpass',[1800,120],.8,1.5,.7);for(let i=0;i<14;i++)N(t+.85+Math.random()*.8,'highpass',4000,1,.35,.04)},
 cannon:t=>{N(t,'lowpass',[1500,60],1,1.8,.7);O(t,'sine',[140,38],.9,.5)},
 drum:t=>{for(let i=0;i<20;i++)N(t+i*.045,'bandpass',420,1.2,.25+i*.02,.05);N(t+.95,'highpass',5200,.6,.8,.7);O(t+.95,'sine',[160,55],.7,.2)},
 badum:t=>{O(t,'sine',[190,90],.8,.13);O(t+.17,'sine',[150,70],.8,.15);N(t+.42,'highpass',5000,.7,.8,.6);O(t+.42,'sine',[120,50],.6,.15)},
 party:t=>{O(t,'sawtooth',[340,380],.45,.5,{bp:[1200,2400],q:3,vib:30,dep:.07});O(t+.52,'sawtooth',[380,200],.35,.3,{bp:[1000],q:3,vib:30,dep:.1})},
 toot:t=>[0,.18].forEach(k=>[466,587].forEach(f=>O(t+k,'square',f,.1,k?.4:.12,{lp:2200}))),
 choo:t=>{[523,659,784].forEach(f=>{O(t,'triangle',f,.14,.25);O(t+.32,'triangle',f,.14,.7)});for(let i=0;i<8;i++)N(t+1.1+i*.15,'bandpass',[900,500],1.2,.6,.1)},
 kettle:t=>{N(t,'highpass',[2000,5000],.8,.35,1.3,.3);O(t+.2,'sine',[900,2300,2350],.16,1.2,{a:.4,vib:9,dep:.01})},
 spoon:rep(5,.13,(t,i)=>[1900,2750,4100].forEach(f=>O(t,'sine',f*(1+i%2*.12),.1,.22))),
 stomp:rep(4,.24,(t,i)=>{O(t,'sine',[i%2?120:150,48],.8,.15);N(t,'lowpass',500,1,.5,.08)}),
 ratchet:rep(12,.05,(t,i)=>N(t,'bandpass',1400+i*110,5,.7,.03)),saw:rep(4,.22,(t,i)=>N(t,'bandpass',i%2?[1700,2600]:[2600,1700],3,.6,.19,.04)),
 theremin:t=>O(t,'sine',[440,880,620,990,500],.22,1.5,{vib:6,dep:.03,a:.1}),ufo:t=>O(t,'triangle',[600,900,600,900,600,900],.18,1.1,{vib:13,dep:.15}),laser:rep(4,.13,(t,i)=>O(t,'square',[1800-i*150,200],.1,.12)),
 coin:t=>{O(t,'square',988,.12,.09);O(t+.09,'square',1319,.12,.5)},level:rep(6,.08,(t,i)=>O(t,'square',392*2**([0,4,7,12,16,19][i]/12),.09,.1)),over:rep(5,.15,(t,i)=>O(t,'square',392/2**([0,2,4,7,12][i]/12),.09,.16)),
 doorbell:t=>{bell(t,659,.22,.9);bell(t+.4,523,.22,1.2)},knock:rep(4,.17,(t,i)=>{if(i!=2){O(t,'sine',[260,130],.8,.07);N(t,'bandpass',800,2,.6,.05)}}),phone:rep(2,.55,t=>rep(8,.045,(u,i)=>bell(u,i%2?1500:1250,.09,.1))(t)),
 clock:t=>{for(let i=0;i<6;i++)N(t+i*.25,'bandpass',i%2?2400:3200,6,.9,.03)},chime:t=>[0,.9,1.8].forEach(k=>[196,392,470,784].forEach((f,i)=>O(t+k,'sine',f,.22/(i+1),1.5))),
 wind:t=>N(t,'bandpass',[300,900,350,1100,300],6,1.6,1.9,.3),teeth:rep(16,.06,t=>N(t,'bandpass',2700,5,.8,.025)),
 spring:t=>O(t,'triangle',[200,300,180,260,190,230],.4,1.1,{vib:15,dep:.3}),zip:t=>N(t,'bandpass',[600,5200],7,1.2,.32,.05),unzip:t=>N(t,'bandpass',[5200,600],7,1.2,.32,.05),
 toy:rep(3,.19,(t,i)=>O(t,'square',[700+i*120,1200+i*140],.12,.12,{lp:3500})),camera:t=>{N(t,'highpass',3000,1,.7,.03);N(t+.09,'highpass',2200,1,.6,.05);O(t+.15,'sine',[2000,5200],.05,.7)},
 harp:rep(14,.045,(t,i)=>O(t,'triangle',262*2**([0,2,4,7,9][i%5]/12+(i/5|0)),.14,.8)),harpD:rep(14,.05,(t,i)=>O(t,'triangle',2093/2**([0,3,5,8,10][i%5]/12+(i/5|0)),.13,.7)),
 tuba:rep(4,.24,(t,i)=>O(t,'sawtooth',[98,73,98,65][i],.5,.2,{lp:420})),tiptoe:rep(8,.13,(t,i)=>O(t,'triangle',220*2**([0,3,1,4,2,5,3,6][i]/12),.25,.07)),
 sad:t=>[[330,.3],[294,.3],[262,.3],[247,1.1]].forEach(([f,d],i)=>O(t+i*.32,'sawtooth',f,.22,d+.1,{lp:1300,vib:6,dep:.02,a:.05})),glug:rep(6,.13,(t,i)=>O(t,'sine',[240+i*35,420+i*50],.4,.1)),
 yahoo:t=>{vow(t,[300,420],.2,[[700],[1500]]);vow(t+.22,[420,980,700],.6,[[500,900,700],[1000,1700]],1)},mice:rep(6,.1,t=>O(t,'sine',[2200+Math.random()*900,2800+Math.random()*900],.12,.06)),horse:rep(9,.12,(t,i)=>{if(i%3<2){O(t,'sine',[i%3?900:700,350],.5,.05);N(t,'bandpass',1200,3,.5,.04)}}),
 gong:t=>[110,167,223,301,389].forEach((f,i)=>O(t,'sine',[f*1.02,f],.28/(i*.5+1),2)),magic:t=>{for(let i=0;i<14;i++)bell(t+Math.random()*.9,1400+Math.random()*2800,.05,.5)}};
 // инструменты для мелодий
 const I={
 колокольчики:(t,f,d)=>bell(t,f*2,.17,Math.max(.5,d*1.6)),гармошка:(t,f,d)=>[1,1.007,2].forEach(k=>O(t,'sawtooth',f*k,.09,d+.04,{lp:2400,a:.03,vib:6,dep:.004})),
 казу:(t,f,d)=>O(t,'sawtooth',[f*.97,f],.5,d+.02,{bp:[1000,2200],q:2,vib:25,dep:.02}),туба:(t,f,d)=>O(t,'sawtooth',f/4,.55,d*.8,{lp:500,a:.02}),
 балалайка:(t,f,d)=>{for(let k=0;k<d;k+=.085){O(t+k,'triangle',f,.24,.16);O(t+k,'sawtooth',f*2,.03,.09)}},свист:(t,f,d)=>O(t,'sine',[f*1.9,f*2,f*2],.2,d+.03,{vib:6,dep:.012,a:.03}),
 коты:(t,f,d)=>vow(t,[f*.9,f*1.03,f*.92],Math.max(.2,d),[[800,1500,900],[2100]],.8),утки:(t,f,d)=>O(t,'sawtooth',[f*1.03,f*.97],.7,Math.min(.24,d),{bp:[1050,1900],q:5}),
 лягушки:(t,f,d)=>O(t,'square',f/2,.32,Math.min(.3,d),{bp:[800,1500],q:4,vib:32,dep:.12}),шкатулка:(t,f,d)=>{O(t,'sine',f*4,.13,.7);O(t,'triangle',f*2,.1,.4)},
 пружинки:(t,f,d)=>O(t,'triangle',[f*.8,f*1.1,f],.3,d,{vib:18,dep:.06}),орган:(t,f,d)=>[.5,1,2,3].forEach(k=>O(t,'square',f*k,.05,d+.08,{lp:1800,a:.03})),
 козы:(t,f,d)=>O(t,'sawtooth',f,.7,d,{bp:[850,1900],q:4,vib:11,dep:.05}),ложки:(t,f,d)=>[1,2.7].forEach(k=>O(t,'sine',f*2*k,.2/k,.16)),приставка:(t,f,d)=>O(t,'square',f,.1,d*.9),бутылки:(t,f,d)=>{O(t,'sine',f,.35,d+.1);N(t,'bandpass',f*2,5,.2,.05)}};
 const M={up:{
 ёлочка:'c2 a2 a2 g2 a2 f2 c2 c2 c2 a2 a2 bb2 g2 c\'6',jingle:'e2 e2 e4 e2 e2 e4 e2 g2 c3 d1 e6',wish:'d2 g2 g1 a1 g1 f#1 e2 e2 e2 a2 a1 b1 a1 g1 f#2 d2',deck:"g3 f1 e2 d2 c2 d2 e2 c2 d1 e1 f1 d1 e3 d1 c2 b,2 c4",joy:"c'4 b3 a1 g6 f2 e4 d4 c6",щедрик:"c'2 b1 c'1 a2 c'2 b1 c'1 a2 c'2 b1 c'1 a2 c'2 b1 c'1 a2",tannen:'c2 f3 f1 f4 g2 a3 a1 a6',
 калинка:'b4 a2 f#1 g1 a2 f#1 g1 a2 g1 f#1 e2 b4 a2 f#1 g1 a2 f#1 g1 a2 g1 f#1 e2',коробейники:"e'2 b1 c'1 d'2 c'1 b1 a2 a1 c'1 e'2 d'1 c'1 b3 c'1 d'2 e'2 c'2 a2 a4",берёза:"e'2 e'2 e'2 e'2 d'4 c'2 c'2 b4 a4",чижик:"e'2 c'2 e'2 c'2 f'2 e'2 d'4 g2 g2 g2 a1 b1 c'2 c'2 c'4",августин:'g3 a1 g1 f1 e2 c2 c2 d2 g,2 g,2 e2 c2 c2',
 канкан:"g4 a1 c'1 b1 a1 d'2 d'2 d'1 e'1 b1 c'1 a2 a2 a1 c'1 b1 a1 g1 g'1 f#'1 e'1 d'1 c'1 b1 a1 g4",тореадор:"c'2 d'3 c'1 a2 a2 a3 g1 a1 bb1 a4",телль:'c1 c1 c2 c1 c1 c2 c1 c1 f2 g2 a2 c1 c1 c2 c1 c1 f1 a1 g2 e2 c2',турецкий:"b1 a1 g#1 a1 c'4 d'1 c'1 b1 c'1 e'4 f'1 e'1 d#'1 e'1 b'1 a'1 g#'1 a'1 b'1 a'1 g#'1 a'1 c''4",весна:'c2 e2 e2 e2 d1 c1 g6 g1 f1 e2 e2 e2 d1 c1 g6',радость:'e2 e2 f2 g2 g2 f2 e2 d2 c2 c2 d2 e2 e3 d1 d4',святые:'c2 e2 f2 g8 c2 e2 f2 g8 c2 e2 f2 g4 e4 c4 e4 d6',сусанна:'c1 d1 e2 g2 g3 a1 g2 e2 c3 d1 e2 e2 d2 c2 d6',кукарача:'c1 c1 c1 f3 a2 c1 c1 c1 f3 a4 f2 f1 e1 e1 d1 d1 c4',дуди:'c2 c2 d2 e2 c2 e2 d4 c2 c2 d2 e2 c4 b,4',красавицы:"e'2 e'2 e'2 g'3 f'1 d'4 d'2 d'2 d'2 f'3 e'1 c'4"},
 low:{пятая:'g1 g1 g1 eb6 f1 f1 f1 d8',токката:"a'1 g'1 a'6 g'1 f'1 e'1 d'1 c#'3 d'6",ухнем:"d'3 bb1 c'2 g4 d'3 bb1 c'2 g6",лебедь:"f#'8 b2 c#'2 d'2 e'2 f#'6 d'2 f#'6",король:'b,1 c#1 d1 e1 f#1 d1 f#2 f1 c#1 f2 e1 c1 e2'}};
 const base={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
 const tune=(t,str,inst,sp=.125,max=5)=>{let at=0;for(const k of str.split(' ')){const m=k.match(/^([a-g])([#b]?)([',]*)(\d+)$/);if(!m)continue;let n=base[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0);for(const x of m[3])n+=x==','?-12:12;const d=m[4]*sp;if(at+d>max+.6)break;I[inst](t+at,523.25*2**(n/12),d*.92);at+=d;if(at>max)break}return at};
 // выровненная громкость: замерено для каждого звука
 const GAIN={"boing":0.45,"boing2":0.79,"up":0.45,"down":0.45,"updown":0.45,"wah":1.18,"wah2":0.51,"quack":1.18,"honk":0.62,"meow":0.45,"meow2":0.65,"purr":5,"growl":0.71,"goat":0.52,"oink":2.65,"moo":0.58,"croak":1.73,"rooster":0.67,"crow":0.65,"squeak":1.22,"squeak2":1.73,"sniff":1.67,"sneeze":0.64,"snore":1.55,"hoho":0.51,"haha":0.59,"giggle":0.82,"ooh":0.45,"aww":0.45,"wow":0.45,"uhoh":0.52,"crowd":0.53,"clap":2.62,"cork":0.52,"fizz":0.63,"bubble":0.73,"drip":1.45,"pops":0.8,"sleigh":2.25,"slip":1.25,"whoosh":0.78,"rocket":0.64,"cannon":0.45,"drum":0.47,"badum":0.45,"toot":0.62,"choo":1.62,"kettle":0.48,"stomp":0.45,"ratchet":3.21,"saw":2.05,"theremin":0.45,"ufo":0.65,"laser":2.14,"coin":1.41,"level":2.05,"over":2.14,"doorbell":0.85,"knock":0.61,"phone":1.88,"clock":2.75,"chime":0.8,"wind":1.45,"teeth":3.21,"spring":0.45,"zip":2.81,"harp":0.68,"harpD":0.78,"tuba":0.45,"tiptoe":1.5,"sad":0.6,"glug":0.71,"yahoo":0.45,"mice":2.37,"horse":0.82,"gong":0.64,"magic":1.8,"~колокольчики":1.18,"~казу":0.5,"~туба":0.45,"~свист":0.56,"~коты":0.58,"~утки":0.73,"~шкатулка":1.32,"~пружинки":0.47,"~орган":0.85,"~козы":0.47,"~ложки":1.73,"~приставка":2.37,"~бутылки":0.75};
 const safe=f=>{try{init();f(c.currentTime+.03)}catch(e){}};
 return {F,I,M,play:(n,v=1,at=0)=>safe(t=>{vol=v*.8*(GAIN[n]||1);F[n](t+at)}),tune:(m,i,v=1,at=0,max)=>safe(t=>{vol=v*.7*(GAIN['~'+i]||1);tune(t+at,M.up[m]||M.low[m],i,M.low[m]?.15:.125,max)}),stop:()=>{if(c&&live.length){const o=out;o.gain.setTargetAtTime(0,c.currentTime,.04);const l=live;live=[];c=null;setTimeout(()=>l.forEach(s=>{try{s.stop()}catch(e){}}),300)}}};
})();
