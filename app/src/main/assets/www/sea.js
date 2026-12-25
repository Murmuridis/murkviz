/* Морской бой: общее для телевизора и телефона — рисунки ручкой и слова */
const SeaArt=(()=>{
 const INK='#1f3f9e',RED='#cc2f2f',ABC='АБВГДЕЖЗИК';
 const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const cell=c=>ABC[c%10]+'-'+(Math.floor(c/10)+1);
 // корабль в клетках 44×44
 const ship=([x,y,n,v])=>{const L=44*n;return `<g transform="${v?`translate(${x*44+44} ${y*44}) rotate(90)`:`translate(${x*44} ${y*44})`}"><path d="M2 3L${L-1} 1L${L-3} 43L1 41Z" fill="${INK}" fill-opacity=".16" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`};
 const marks=(m,fresh)=>{let s='';for(let c=0;c<100;c++){const k=m[c];if(k=='.')continue;const x=c%10*44,y=Math.floor(c/10)*44,f=c===fresh;
  s+=k=='x'?`<g transform="translate(${x} ${y})" fill="none" stroke="${RED}" stroke-width="5" stroke-linecap="round"><path pathLength="100"${f?' class="draw"':''} d="M9 8Q24 20 36 37"/><path pathLength="100"${f?' class="draw b"':''} d="M36 7Q22 22 7 36"/></g>`
   :`<circle cx="${x+22}" cy="${y+22}" r="5" fill="${INK}"${f?' class="pop"':''}/>`}return s};
 const aim=(c,anim)=>`<path transform="translate(${c%10*44} ${Math.floor(c/10)*44})" pathLength="100"${anim?' class="scrib"':''} d="M8 20C10 3 38 4 39 22C39 42 7 42 6 22C6 12 18 2 32 4" fill="none" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>`;
 const frame=`<path d="M-3 1Q200 -3 443 2M440 -4Q443 210 439 444M443 440Q220 443 -4 439M0 444Q-3 200 1 -5" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
 let g='';for(let i=1;i<10;i++)g+=`M${i*44} 0V440M0 ${i*44}H440`;
 const grid=`<path d="M0 0H440V440H0Z" fill="#f8f9f4"/><path d="${g}" stroke="#c3d5e9" stroke-width="1.4" fill="none"/>`;
 const board=(d,o={})=>(o.grid?grid:'')+d.ships.map(ship).join('')+frame+marks(d.marks,o.fresh)+(o.aim>=0?aim(o.aim,o.anim):'');
 // кораблик, 270×175
 const boat=(sink)=>{const hull=`<path d="M14 60L4 42L40 43L41 30L66 31L67 14L84 13L85 31L104 30L105 42L176 40L160 62Q80 57 14 60Z" fill="${INK}" fill-opacity=".14"/><path d="M75 14L76 -8M76 -7L96 -2L76 5M34 36L8 29M112 35L142 26M46 37h4M56 37h4M90 37h4M30 51h3M52 51h3M74 51h3M96 51h3M118 51h3"/>`,
   w=n=>'q10 -9 20 0'+' t20 0'.repeat(n);
  return `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="translate(30 80)">`+(sink?`<clipPath id="wl"><path d="M-60 -90H260V63H-60Z"/></clipPath><g clip-path="url(#wl)"><g class="sink"><g transform="translate(10 0) rotate(-22 90 60)">${hull}</g></g></g><path stroke="${RED}" d="M104 4q-12 -11 0 -22q12 -11 0 -22M126 -4q-12 -11 0 -22q12 -11 0 -22M148 -10q-12 -11 0 -22"/><path d="M14 40a5 5 0 1 0 .1 0M-2 24a4 4 0 1 0 .1 0M16 14a3 3 0 1 0 .1 0"/>`:hull)+`<path d="M-24 66${w(10)}M-4 80${w(8)}"/></g>`};
 // «Море Баси»: родительный падеж имени
 const gen=n=>{const l=n.slice(-1).toLowerCase(),b=n.slice(0,-1);if(!/[а-яё]/.test(l))return null;if(l=='а')return b+(/[гкхжчшщ]$/i.test(b)?'и':'ы');if(l=='я')return b+'и';if(l=='й')return b+'я';if(l=='ь')return null;return /[бвгдзклмнпрстфхжшчщц]/.test(l)?n+'а':null};
 const of=(w,n)=>{const g=gen(n);return g?w+' '+g:w+': '+n};
 const deck=n=>['','Однопалубный','Двухпалубный','Трёхпалубный','Четырёхпалубный'][n];
 const mark=(win,h)=>win?'5+':h>14?'5-':h>9?'4+':h>4?'4':'4-';
 const svg=(b,i='')=>`<svg viewBox="0 0 440 440" aria-hidden="true">${b}</svg>${i}`;
 return {INK,RED,ABC,esc,cell,ship,board,aim,boat,of,deck,mark,svg};
})();
