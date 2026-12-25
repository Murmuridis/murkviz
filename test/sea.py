"""Морской бой: целые партии в браузере, телевизор и два телефона. Сервер: java Run <assets> <dir> 20000 <мс на выстрел>"""
import asyncio,json,random,sys
from playwright.async_api import async_playwright as P
B='http://127.0.0.1:8099'; O='/tmp/shots/'; errs=[]
cells=lambda s:[(s[0],s[1]+i) if s[3] else (s[0]+i,s[1]) for i in range(s[2])]
async def main():
  async with P() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    tv=await (await b.new_context(viewport=dict(width=960,height=540),device_scale_factor=1.5)).new_page()
    sizes=[(390,664),(360,600)]
    ph=[await (await b.new_context(viewport=dict(width=w,height=h),has_touch=True,device_scale_factor=2)).new_page() for w,h in sizes]
    for n,x in zip(['tv ','a ','b '],[tv]+ph): x.on('pageerror',lambda e,n=n:errs.append(n+str(e)))
    st=lambda pg:pg.evaluate('S&&JSON.parse(JSON.stringify(S))')
    async def until(f,t=15,pg=tv):
      for _ in range(int(t*50)):
        s=await st(pg)
        if s and f(s): return s
        await asyncio.sleep(.02)
      raise Exception('timeout '+json.dumps(await st(pg),ensure_ascii=False))
    async def shot(x,n,w=.9): await asyncio.sleep(w); await x.screenshot(path=O+n+'.png')
    async def fit(x,n):
      r=await x.evaluate('[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth]')
      if max(r)>1: print('не влезает',n,r)
    await tv.goto(B+'/tv'); await until(lambda s:1); await shot(tv,'s00-quiz')
    [await tv.keyboard.press(k) for k in ['ArrowDown']*3+['Enter']]; await until(lambda s:s['seaMode']); await shot(tv,'s01-lobby0')
    await tv.evaluate('''()=>{window.played=[];const o=AudioContext.prototype.createDynamicsCompressor;for(const k in Sea.snd){const f=Sea.snd[k];Sea.snd[k]=(...a)=>{played.push(k);return f(...a)}}}''')
    for x in ph: await x.goto(B+'/')
    await ph[0].wait_for_selector('.name'); await shot(ph[0],'s02-p-join'); await ph[0].click('.name:has-text("Бася")'); await until(lambda s:len(s['players'])==1)
    await tv.keyboard.press('Enter'); await asyncio.sleep(.3); assert (await st(tv))['phase']=='lobby'   # одному начать нельзя
    await shot(ph[1],'s02-p-join2'); assert await ph[1].locator('.name:has-text("Бася")').is_disabled()
    await ph[1].click('.name:has-text("Мурочка")'); await until(lambda s:len(s['players'])==2); await shot(tv,'s03-lobby2'); await shot(ph[0],'s03-p-lobby')
    for x,n in zip(ph,'ab'): await fit(x,'lobby '+n)
    # в викторину и обратно
    await tv.keyboard.press('ArrowDown'); await until(lambda s:not s['seaMode']); await shot(ph[0],'s04-p-quiz'); await shot(tv,'s04-quiz'); await ph[0].click('text=Морской бой'); await until(lambda s:s['seaMode'])
    starts=[]; wins={'Бася':0,'Мурочка':0}; loser=None
    for g in range(int(sys.argv[1]) if len(sys.argv)>1 else 2):
      if g==0: await tv.keyboard.press('Enter')
      s=await until(lambda s:s['phase']=='seaPlace')
      await until(lambda s:s['phase']=='seaPlace' and s['sea']['me']==0,pg=ph[0])
      cell=lambda x,c:x.locator('.cells button').nth(c)
      if g==0:
        await cell(ph[0],0).click(); await cell(ph[0],11).click(); m=await ph[0].inner_text('.msg'); assert 'касаются' in m,m
        await ph[0].click('.l >> nth=0'); await cell(ph[0],95).click()     # вертикальный у нижнего края сдвигается внутрь
        await until(lambda s:s['sea']['sides'][0]['placed']==[0,0,1,1]); await shot(ph[0],'s05-p-place'); await shot(tv,'s05-place')
        assert all(not d['ships'] for d in (await st(tv))['sea']['sides'])   # телевизор не знает, где корабли
        await ph[0].reload(); await ph[0].wait_for_selector('.tray'); assert 'Ваш флот: 2 из 10' in await ph[0].inner_text('h1')
        await tv.keyboard.press('Escape'); await until(lambda s:s['paused']); await shot(tv,'s06-pause'); await tv.keyboard.press('Enter'); await until(lambda s:not s['paused']); await ph[0].wait_for_selector('.tray')
      for i,x in enumerate(ph):
        await x.click('text=Случайно'); await until(lambda s:sum(s['sea']['sides'][i]['placed'])==10); await fit(x,'place'+str(i))
        if g==0 and i==0: await shot(x,'s07-p-full')
        await x.click('.r:has-text("Готово")')
        if i==0:
          await until(lambda s:s['sea']['sides'][0]['ready'])
          if g==0: await shot(tv,'s07-place'); await shot(x,'s08-p-wait')
      s=await until(lambda s:s['phase']=='seaFire'); fleets=[]
      for i,x in enumerate(ph):
        q=await until(lambda s:s['phase']=='seaFire',pg=x); fleets.append([k[:4] for k in q['sea']['sides'][i]['ships']]); assert len(fleets[i])==10 and not q['sea']['sides'][1-i]['ships']
      starts.append(s['sea']['sides'][s['sea']['turn']]['name'])
      if loser: assert starts[-1]==loser
      M=[['.']*100,['.']*100]; done=set(); n=0; hits=[0,0]; shots=[0,0]
      while True:
        s=await until(lambda s:s['phase'] in('seaFire','seaWin'))
        if s['phase']=='seaWin': break
        t=s['sea']['turn']; f=1-t; free=[c for c in range(100) if M[f][c]=='.']
        ship={x+y*10 for k in fleets[f] for x,y in cells(k)}
        good=[c for c in free if c in ship]; c=random.choice(good if random.random()<(.55 if t==0 else .4) else free)
        x=ph[t]; await until(lambda q:q['step']==s['step'],pg=x)
        if n==0 and g==0:
          await shot(x,'s09-p-first'); await fit(x,'battle'); await fit(ph[f],'wait'); await shot(ph[f],'s09-p-first2')
          # чужой ход и повторный шаг не проходят
          r=await ph[f].evaluate(f"post('fire',{{c:5,step:S.step}})"); assert not r['ok']
        await cell(x,c).click(); await x.click('.r')
        if n==6 and g==0: await until(lambda s:s['phase']=='seaShot'); await shot(tv,'s10-shot',.55)
        n+=1; shots[t]+=1; st0=s['step']
        s=await until(lambda q:q['step']>=st0+2)
        L=s['sea']['last']; hit=c in ship; assert L['c']==c and L['by']==t and (L['r']>0)==hit,L
        if hit:
          M[f][c]='x'; hits[t]+=1; k=next(k for k in fleets[f] if (c%10,c//10) in cells(k)); dead=all(M[f][y*10+x]=='x' for x,y in cells(k)); assert (L['r']==2)==dead
          if dead:
            assert s['phase']=='seaSunk'
            for a,d in cells(k):
              for X in range(max(0,a-1),min(9,a+1)+1):
                for Y in range(max(0,d-1),min(9,d+1)+1):
                  if M[f][Y*10+X]=='.': M[f][Y*10+X]='h'
        else: M[f][c]='o'; assert s['sea']['turn']==f
        assert s['sea']['sides'][f]['marks']==''.join(M[f])
        # с телевизора видны только потопленные корабли
        for i in(0,1): assert all(z[4]==1 for z in s['sea']['sides'][i]['ships'])
        key={0:'miss',1:'hit',2:'sunk'}[L['r']]
        if g==0 and key not in done and n>8:
          done.add(key); await shot(tv,'s11-'+key,.8 if key=='sunk' else .6); await shot(ph[t],'s11-p-'+key,.1); await shot(ph[f],'s11-q-'+key,.1)
        if s['phase']=='seaSunk':
          await tv.keyboard.press('Enter')
      W=s['sea']; w=0 if W['sides'][0]['afloat'] else 1; nm=W['sides'][w]['name']; wins[nm]+=1; loser=W['sides'][1-w]['name']
      assert [d['shots'] for d in W['sides']]==shots and [d['hits'] for d in W['sides']]==hits and hits[w]==20 and all(d['wins']==wins[d['name']] for d in W['sides'])
      print('партия',g+1,'победа',nm,'выстрелы',shots,'попадания',hits,'первый ход',starts[-1])
      if g==0: await shot(tv,'s12-win'); await shot(ph[w],'s12-p-win'); await shot(ph[1-w],'s12-p-lose')
      for x in ph: await fit(x,'win')
      if g==0: await ph[1-w].click('text=Реванш')
      else: await tv.keyboard.press('Enter')
    await until(lambda s:s['phase']=='seaPlace'); await tv.keyboard.press('Escape'); await until(lambda s:s['paused']); await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('Enter'); await until(lambda s:s['phase']=='lobby' and s['seaMode'])
    # викторина после боя
    await tv.keyboard.press('ArrowDown'); await until(lambda s:not s['seaMode']); [await tv.keyboard.press(k) for k in ['ArrowUp']*3+['Enter']]; await until(lambda s:s['phase']=='intro'); await shot(tv,'s13-quiz'); await shot(ph[0],'s13-p-quiz')
    print('звуки',{k:(await tv.evaluate('played')).count(k) for k in('tick','pencil','splash','boom','sunk','win')})
    await b.close(); print('ошибок на страницах:',errs)
asyncio.run(main())
