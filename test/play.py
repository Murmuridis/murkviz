import asyncio,sys,json
from playwright.async_api import async_playwright as P
B='http://127.0.0.1:8099'; O='/tmp/shots/'
errs=[]
async def main():
  async with P() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    tv=await (await b.new_context(viewport=dict(width=960,height=540),device_scale_factor=1.5)).new_page()
    ph=[await (await b.new_context(viewport=dict(width=375,height=667),has_touch=True)).new_page() for _ in range(2)]
    for n,x in zip(['tv','a','b'],[tv]+ph):
      x.on('pageerror',lambda e,n=n:errs.append(n+str(e))); 
    st=lambda pg:pg.evaluate('S&&JSON.parse(JSON.stringify(S))')
    async def until(f,t=20):
      for _ in range(int(t*20)):
        s=await st(tv)
        if s and f(s): return s
        await asyncio.sleep(.05)
      raise Exception('timeout '+json.dumps(await st(tv),ensure_ascii=False))
    async def shot(x,n): await asyncio.sleep(.35); await x.screenshot(path=O+n+'.png')
    await tv.goto(B+'/tv'); await until(lambda s:1); await shot(tv,'01-empty')
    for x in ph: await x.goto(B+'/')
    await shot(ph[0],'p1-join')
    await ph[0].click('text=Бася')
    await until(lambda s:len(s['players'])==1)
    await ph[1].click('text=Бася'); await asyncio.sleep(.3); print('dup:',await ph[1].inner_text('#err'))
    await ph[1].click('text=Мурочка'); await until(lambda s:len(s['players'])==2)
    await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('ArrowRight'); await until(lambda s:not s['single']); await tv.keyboard.press('ArrowLeft'); await until(lambda s:s['single']); await shot(tv,'02-one')
    await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('Enter'); await shot(tv,'12-topics')
    for _ in range(6): await tv.keyboard.press('ArrowDown')
    for _ in range(2): await tv.keyboard.press('ArrowRight')
    await tv.keyboard.press('Enter'); await until(lambda s:not any(t['on'] for t in s['topics'])); await tv.keyboard.press('Escape'); await asyncio.sleep(.2); assert not await tv.evaluate("document.querySelector('#topics').hidden")
    for want in ('Правда или выдумка','Картина и художник','Угадай мелодию'):
      i=await tv.evaluate("n=>S.topics.findIndex(t=>t.name==n)",want)
      for _ in range(20):
        c=await tv.evaluate('cur')
        if c==i: break
        await tv.keyboard.press(('ArrowUp' if c//3>i//3 else 'ArrowDown') if c//3!=i//3 else ('ArrowRight' if c<i else 'ArrowLeft'))
      assert await tv.evaluate('cur')==i; await tv.keyboard.press('Enter'); await until(lambda s:s['topics'][i]['on'])
    await shot(tv,'13-topics3'); await tv.keyboard.press('Escape'); await asyncio.sleep(.2); assert await tv.evaluate("document.querySelector('#topics').hidden")
    await tv.keyboard.press('ArrowUp'); await tv.keyboard.press('ArrowRight'); await until(lambda s:not s['single']); await tv.keyboard.press('ArrowUp')
    await shot(tv,'02-lobby'); await shot(ph[0],'p2-lobby')
    seen=[]; done=set(); exp=[0,0]; 
    await tv.keyboard.press('Enter')
    for r in range(3):
      s=await until(lambda s:s['phase']=='intro' and s['round']==r); await shot(tv,f'03-intro{r}'); await tv.keyboard.press('Enter')
      for i in range(23):
        s=await until(lambda s:s['phase']=='question' and s['index']==i and s['round']==r)
        assert 'correct' not in s; seen.append(s['q']+str(s.get('mel',''))+str(s.get('img',''))); N=len(s['answers'])
        kind='mel' if 'mel' in s else 'img' if 'img' in s else 'tf'
        if kind not in done:
          done.add(kind); await asyncio.sleep(1.2); await shot(tv,'14-'+kind); await shot(ph[0],'p7-'+kind); assert (await tv.evaluate('!!tune'))==(kind=='mel')
        if r==0 and i==0:
          await shot(tv,'04-q'); await shot(ph[0],'p3-q')
          await tv.keyboard.press('Escape'); await until(lambda s:s['paused']); l=(await st(tv))['left']; await shot(tv,'05-pause'); await asyncio.sleep(2)
          assert (await st(tv))['left']==l; await tv.keyboard.press('Enter'); await until(lambda s:not s['paused'])
        await asyncio.sleep(.15)
        if r==1 and i==1: s=await until(lambda s:s['phase']=='reveal',9)   # никто не ответил
        else:
          await ph[0].click(f'.a >> nth={i%N}')
          if r==1 and i==2: await ph[1].reload(); await ph[1].wait_for_selector('.a')
          if i==1 and r==0: await shot(tv,'06-one'); await shot(ph[0],'p4-sent')
          await ph[1].click(f'.a >> nth={(i+r)%N}')
          s=await until(lambda s:s['phase']=='reveal',2)
        if kind=='img' and 'full' not in done: done.add('full'); await shot(tv,'15-full')
        for k,pl in enumerate(s['players']):
          ok=pl['answer']==s['correct']; m=2 if r==2 else 1
          assert (10*m<=pl['gained']<=15*m) if ok else pl['gained']==0,pl
          exp[k]+=pl['gained']; assert pl['score']==exp[k]
        if i<2: await shot(tv,f'07-rev{r}{i}'); await shot(ph[1],f'p5-rev{r}{i}')
        if i%2: await tv.keyboard.press('Enter'); await tv.keyboard.press('Enter')
        else: await ph[1].click('text=Дальше')
      if r<2:
        await until(lambda s:s['phase']=='roundEnd'); await asyncio.sleep(1.3); await shot(tv,f'08-end{r}'); await tv.keyboard.press('Enter')
    s=await until(lambda s:s['phase']=='final'); await asyncio.sleep(1.3); await shot(tv,'09-final'); await shot(ph[0],'p6-final')
    print('final',exp,len(set(seen)))
    # один раунд, все темы
    await tv.evaluate('next()'); await until(lambda s:s['phase']=='lobby'); await tv.evaluate("post('topic',{i:'all'})"); await until(lambda s:all(t['on'] for t in s['topics'])); await shot(tv,'02-lobby')
    top=[]; allq=[]
    for g in range(6):
      if g: await tv.evaluate('next()'); await until(lambda s:s['phase']=='lobby')
      await tv.evaluate('setLen(1)'); await until(lambda s:s['single']); await tv.evaluate('next()')
      s=await until(lambda s:s['phase']=='intro')
      if g==0: await shot(tv,'10-intro1')
      for n in range(23):
        while True:
          s=await st(tv)
          if s['phase']=='question' and s['index']==n: break
          if s['phase'] in('intro','reveal') : await tv.evaluate('next()')
          await asyncio.sleep(.03)
        allq.append(s['q']+str(s.get('mel',''))+str(s.get('img',''))+'|'.join(sorted(s['answers']))); top.append(s['topic'])
        await asyncio.gather(*[x.evaluate(f"post('answer',{{a:0,n:7,step:{s['step']}}})") for x in ph])
        s=await until(lambda s:s['phase']=='reveal'); assert all(p['gained']<=15 for p in s['players'])
      await tv.evaluate('next()'); await until(lambda s:s['phase']=='final')
    from collections import Counter
    print('партия по темам:',dict(Counter(top[:23])))
    print('одна тема подряд:',sum(1 for i in range(1,len(top)) if i%23 and top[i]==top[i-1]),'| вопросов',len(allq),'разных',len(set(allq)))
    # самые длинные тексты: влезают ли
    qs=[l.strip().split('|') for l in open('app/src/main/assets/questions.txt',encoding='utf8') if l.count('|')==6 and l[0]!='#']
    bad=await tv.evaluate('''qs=>{const out=[];for(const q of qs){S={...S,phase:'reveal',step:S.step+1,paused:false,index:0,round:1,unit:q[6]=='num'?q[2]:undefined,value:+q[1],mel:q[6].startsWith('mel:')?q[6].slice(4):undefined,img:q[6].startsWith('img:')?'p-'+q[6].split(':')[2]+'.jpg':undefined,topic:'Нидерланды и нидерландский',q:q[0],answers:q[6]=='num'?[]:q.slice(1,5).filter(Boolean),correct:0,fact:q[5],players:[{name:'Мурочка Женечка',score:150,answer:0,gained:30,online:true,num:q[6]=='num'?+q[1]:undefined},{name:'Бася',score:99,answer:0,gained:0,online:true,num:q[6]=='num'?+q[1]*3+9:undefined}]};render();
      const m=document.querySelector('main');if(m.scrollHeight>m.clientHeight+1||m.scrollWidth>m.clientWidth+1)out.push([q[0],m.scrollHeight,m.clientHeight])}return out}''',qs)
    print('overflow tv',bad)
    await ph[0].set_viewport_size(dict(width=360,height=600))
    bp=await ph[0].evaluate('''qs=>{const out=[];let n=9000;for(const q of qs){S={...S,phase:'question',step:n++,paused:false,unit:q[6]=='num'?q[2]:undefined,mel:q[6].startsWith('mel:')?'x':undefined,img:q[6].startsWith('img:')?'x':undefined,q:q[0],answers:q[6]=='num'?[]:q.slice(1,5).filter(Boolean),players:[{name:'Мурочка',me:true,score:150,mine:-1,online:true}]};render();
      const d=document.documentElement;if(d.scrollHeight>innerHeight+1||d.scrollWidth>innerWidth+1)out.push([q[0],d.scrollHeight])}return out}''',qs)
    print('вопросов проверено',len(qs),'overflow phone 360x600',len(bp),bp[:5])
    await b.close(); print('errors',errs)
asyncio.run(main())
