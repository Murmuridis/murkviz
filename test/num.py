"""Раунд «Кто ближе»: очки, точный ответ, поровну, один ответил, шкала. Сервер: java Run <assets> <dir> 9000"""
import asyncio
from playwright.async_api import async_playwright as P
B='http://127.0.0.1:8099'
async def main():
  async with P() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    er=[];tv=await b.new_page(viewport=dict(width=960,height=540));tv.on('pageerror',lambda e:er.append(str(e)));await tv.goto(B+'/tv');await asyncio.sleep(.5)
    ans={l.split('|')[0]:int(l.split('|')[1]) for l in open('app/src/main/assets/questions.txt',encoding='utf8') if l.strip().endswith('|num')}
    ph=[]
    for n,(w,h) in zip(['Бася','Мурочка'],[(375,648),(360,600)]):
      x=await(await b.new_context(viewport=dict(width=w,height=h),has_touch=True)).new_page();x.on('pageerror',lambda e:er.append('т '+str(e)));await x.goto(B);await x.click('text='+n);ph.append(x)
    await tv.evaluate("(async()=>{await post('topic',{i:'all'});await post('topic',{i:S.topics.findIndex(t=>t.name=='Кто ближе')})})()");await asyncio.sleep(.5);assert await tv.evaluate("S.topics.filter(t=>t.on).length")==1
    await tv.evaluate('next()');await asyncio.sleep(.6);await tv.screenshot(path='/tmp/shots/n-intro.png');await tv.evaluate('next()')
    async def until(ph_,i):
      for _ in range(400):
        s=await tv.evaluate('S')
        if s['phase']==ph_ and s['index']==i:return s
        await asyncio.sleep(.05)
      raise Exception(('ждали',ph_,i,s['phase'],s['index']))
    async def typ(x,v):
      for d in str(v):await x.click(f'.keys button:text-is("{d}")')
      await x.click('text=Готово')
    cases=[lambda v:(v,v+max(1,v//30)),lambda v:(v+3,v-3),lambda v:(v+max(6,v//4),v*3+20),lambda v:(max(0,v-1),None),lambda v:(v*50,v+2)]
    for i,c in enumerate(cases):
      s=await until('question',i);v=ans[s['q']];assert s['total']==13500 and 'value' not in s and s['answers']==[];a=c(v)
      if i==0:await tv.screenshot(path='/tmp/shots/n-q.png');await ph[1].click('.keys button:text-is("4")');await ph[1].screenshot(path='/tmp/shots/n-pq.png');await ph[1].click('[aria-label=Стереть]')
      await typ(ph[0],a[0])
      if i==0:await asyncio.sleep(.3);await ph[0].screenshot(path='/tmp/shots/n-ps.png');assert 'num' not in (await tv.evaluate('S'))['players'][0]
      if a[1] is not None:await typ(ph[1],a[1])
      s=await until('reveal',i);g=[p['gained'] for p in s['players']];d=[abs(x-v) if x is not None else None for x in a];year=s['unit']=='год'
      best=min(x for x in d if x is not None);exp=[0 if x is None else 15 if x==0 else 10 if x==best else 5 if (x<=5 if year else x*100<=v*5) else 0 for x in d]
      print(s['q'],v,a,g);assert g==exp,(g,exp);await asyncio.sleep(3.2);await tv.screenshot(path=f'/tmp/shots/n-r{i}.png');await ph[0].screenshot(path=f'/tmp/shots/n-p{i}.png');await ph[1].screenshot(path=f'/tmp/shots/n-o{i}.png');await tv.evaluate('next()')
    # шесть игроков: метки не налезают друг на друга и не вылезают
    bad=await tv.evaluate("""()=>{let n=0;for(let t=0;t<300;t++){const v=[7,102,1830,384,9000][t%5],P=['Бася','Мурочка','Александрина','Вася','Гость','Женечка Женя'].slice(0,2+t%2).map((name,i)=>({name,score:9,answer:i,gained:0,online:true,num:Math.round(v*(t%7==0?Math.pow(10,Math.random()*4-1):.5+Math.random()))}));S={...S,phase:'reveal',step:S.step+1,unit:'километр,километра,километров',value:v,players:P};render();
      const r=[...document.querySelectorAll('.pin span,.val')].map(e=>e.getBoundingClientRect());r.forEach((a,i)=>{if(a.left<0||a.right>innerWidth)n++;r.slice(i+1).forEach(b=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)n++})})}return n}""");print('наложений',bad,'ошибки',er);assert not er and not bad
asyncio.run(main())
