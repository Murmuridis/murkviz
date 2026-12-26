"""Сценки: выключатель в паузе, все герои, выходы и пляски без ошибок. Сервер: java Run <assets> <dir> 9000"""
import asyncio
from playwright.async_api import async_playwright as P
async def main():
  async with P() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    tv=await b.new_page(viewport=dict(width=960,height=540));e=[];tv.on('pageerror',lambda x:e.append(str(x)));tv.on('console',lambda m:m.type=='error' and '404' not in m.text and e.append(m.text));await tv.goto('http://127.0.0.1:8099/tv')
    ph=await b.new_page(viewport=dict(width=360,height=600));ph.on('pageerror',lambda x:e.append('т '+str(x)));await ph.goto('http://127.0.0.1:8099/');await ph.click('text=Бася');await asyncio.sleep(.5)
    n=await tv.evaluate("""async()=>{let n=0;const X=FunCast,E=Fun._;for(const w of X.names)for(const a of X.acc){X.svg(w,a);n++}
      for(const en in E.EN)for(const l of [...E.HAPPY,...E.SAD]){Fun.clear();E.solo({x:500,y:300,w:150,en,loop:l,sad:E.SAD.includes(l),text:'!',dir:'d',say:{left:500,bottom:500}});n++;await new Promise(r=>setTimeout(r,5))}
      for(const k in E.BIG){Fun.clear();E.BIG[k]('mid',1);await new Promise(r=>setTimeout(r,2500))}for(const f in FunSound.F)FunSound.play(f,.1);return n}""");print('вариантов без ошибок:',n)
    wide=await ph.evaluate("""()=>{const r=[];for(const k in FunLines)if(k[0]=='p')for(let i=0;i<40;i++){main.textContent='';const h=el('div','revh');h.append(el('h2','','Верно! +15'),Fun.mini(k,i%2));main.append(h);const q=h.querySelector('.say'),z=q.getBoundingClientRect();if(document.documentElement.scrollWidth>innerWidth||z.right>innerWidth-10||q.scrollWidth>q.clientWidth+1)r.push(k+' '+q.textContent)}return r}""");print('вылезло на телефоне:',wide)
    await tv.keyboard.press('Enter');await asyncio.sleep(.6);await tv.keyboard.press('Enter');await asyncio.sleep(.6)
    await tv.keyboard.press('Escape');await asyncio.sleep(.4);await tv.keyboard.press('ArrowDown');await tv.keyboard.press('ArrowDown')
    for want in ('Сценки: без звука','Сценки: выключены'):
      await tv.keyboard.press('Enter');t=await tv.inner_text('#menu button.on');assert t==want,t
    await tv.keyboard.press('Escape');await tv.wait_for_function("S.phase=='reveal'",timeout=20000);await asyncio.sleep(.8);assert await tv.evaluate("S.phase=='reveal'&&document.querySelector('#fun').hidden&&!document.querySelector('#fun *')&&!document.querySelector('#q.open')")
    await tv.reload();await asyncio.sleep(.7);assert await tv.evaluate('Fun.label()')=='Сценки: выключены'
    print('выключатель работает и запоминается; ошибки:',e);assert not e and not wide
asyncio.run(main())
