// Run with playwright-core installed and CHROME_PATH set to a Chromium binary.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror',err=>errors.push(err.message))
  // Drive frames explicitly so balances and tables remain stable while checking the UI.
  await page.addInitScript(()=>{ window.requestAnimationFrame=()=>0 })
  await page.goto(new URL('../dist/index.html',import.meta.url).href)
  await page.waitForFunction(()=>!document.body.classList.contains('connecting'),null,{polling:100})
  for (const [width,height] of [[1478,646],[1182,517],[1280,720],[390,844],[320,568],[740,360],[768,1024]]) {
    await page.setViewportSize({width,height})
    const result = await page.evaluate(()=>{
      resize()
      draw()
      const controls=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth)
      const invalid=controls.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.left<0 || r.top<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
          !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      })
      if(invalid.length) return invalid.map(b=>b.outerHTML.slice(0,100))
      const check=(condition,label)=>{if(!condition) throw Error(label)}
      const open=(button,title)=>{
        button.click()
        check(!$('shade').hidden && $('panelTitle').textContent===title,title)
        $('panel').querySelector('button').click()
        check($('shade').hidden,'close '+title)
      }
      check($('shade').hidden && !$('team'),'no persistent staff panel')
      const save=snapshot()
      $('teamBtn').click()
      check($('panelTitle').textContent==='Nhân viên','staff panel')
      // A compact title previously let the floating close button shrink the first row.
      $('panelTitle').style.lineHeight='24px'
      for(const part of ['button','meter']){
        const rects=[...document.querySelectorAll('.roster .row '+part)].map(el=>el.getBoundingClientRect())
        check(rects.length===3 && rects.every(r=>r.width>0 && r.left===rects[0].left && r.right===rects[0].right),'aligned '+part)
      }
      check($('panel').scrollWidth<=$('panel').clientWidth+1,'staff overflow')
      $('panel').querySelector('button').click()
      check($('shade').hidden,'close staff')
      open($('kitchen'),'Nhà bếp')
      kitchenPanel()
      $('panel').querySelector('.kBoard details').open=true
      check($('panel').scrollWidth<=$('panel').clientWidth+1,'kitchen overflow')
      check($('panel').querySelectorAll('.ticket').length===kitchenOrders().length,'all tickets')
      closeBox()
      open($('settingsBtn'),'Cài đặt')
      open($('news'),'Thông báo')
      open($('quests').children[0],'Khách quen')
      open($('quests').children[1],'Thành tựu')
      open($('quests').children[2],'Trong ca')
      open($('dock').children[1],'Thực đơn')
      menu()
      check($('panel').scrollWidth<=$('panel').clientWidth+1,'menu overflow')
      $('panel').querySelector('.dishActions button').click()
      check($('panel').scrollWidth<=$('panel').clientWidth+1,'preview overflow')
      $('cancelDish').click()
      check(snapshot()===save,'preview charged or changed dish')
      closeBox()
      for(const [i,name] of ['Cửa hàng','Kho đồ','Sổ quán'].entries()){
        if($('extra').offsetWidth){
          $('extra').click()
          open($('panel').querySelectorAll('.secondary')[i],name)
        }else open($('dock').children[4+i],name)
      }
      $('fold').click()
      check(!$('dock').offsetWidth,'collapse')
      $('fold').click()
      check($('dock').offsetWidth,'expand')
      $('pause').click()
      check(paused,'pause')
      $('pause').click()
      $('speed').click()
      check(rate===2,'speed')
      $('speed').click()
      $('resetZoom').click()
      check(z===1 && !dx && !dy,'reset zoom')
      $('dock').children[3].click()
      check(editing && $('foot').hidden,'edit')
      finish()
      build(2)
      const spot=[...placement][0]
      arrange(Math.floor(spot/10),spot%10)
      check(!$('placeNow').hidden,'preview')
      finish()
      check(snapshot()===save,'UI changed save')
      return []
    })
    assert.deepEqual(result,[],width+'x'+height)
    console.log('OK',width,height)
  }
  await page.evaluate(()=>{
    for(const d of [0,1,1,2])gain({x:2,y:2,d})
    report()
    document.querySelector('.book details').open=true
  })
  for(const [width,height] of [[320,568],[740,360],[1280,720]]){
    await page.setViewportSize({width,height})
    assert.equal(await page.evaluate(()=>{
      const panel=$('panel')
      return $('money').textContent===String(D.cash) && panel.querySelector('.overview').getBoundingClientRect().top >= $('panelTitle').getBoundingClientRect().bottom && panel.scrollWidth<=panel.clientWidth+1 &&
        panel.querySelectorAll('.book .row').length===3 &&
        $('netChange').textContent.startsWith('+')
    }),true)
  }
  await page.evaluate(()=>closeBox())
  await page.evaluate(()=>{
    const before=snapshot()
    queue[0].wait=22
    hud()
    if(!$('kitchen').classList.contains('notice'))throw Error('missing alert')
    kitchenPanel()
    const target=queue[0], btn=document.querySelector('.ticket.urgent button')
    const size=queue.length
    btn.click()
    btn.click()
    if(!target.ready||queue.length!==size-1)throw Error('assist failed')
    closeBox()
    loadRestaurant(JSON.parse(before))
  })
  await page.setViewportSize({width:320,height:568})
  await page.evaluate(()=>{
    const before=snapshot()
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    D.energy=[60.4,56.4,52.4]
    D.cash=49
    D.autoFeed=false
    roster()
    const buttons=()=>document.querySelectorAll('.roster .row button')
    buttons()[0].click()
    check($('panel').scrollWidth<=$('panel').clientWidth+1,'confirm overflow')
    document.querySelector('.mealActions button:last-child').click()
    check(D.cash===49 && D.energy[0]===60.4,'cancel meal')
    buttons()[1].click()
    const confirm=$('confirmMeal')
    confirm.click()
    confirm.click()
    check(D.energy.join(',')==='60.4,100,52.4' && D.cash===24 && ledger.meals===25,'one paid meal')
    check([...buttons()].every(b=>b.disabled),'low balance')
    document.querySelector('.autoMeal input').click()
    check(JSON.parse(snapshot()).autoFeed,'auto feed saved')
    closeBox()
    D.cash=50
    D.energy=[50,50.1,100]
    updateEnergy(0)
    check(D.energy.join(',')==='100,50.1,100' && D.cash===25,'auto feed threshold')
    roster()
    check(buttons()[0].disabled && !buttons()[1].disabled,'full energy')
    closeBox()
    loadRestaurant(JSON.parse(before))
  })
  await page.evaluate(()=>{
    const before=snapshot()
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    const toggles=()=>document.querySelectorAll('.dishActions input')
    const upgrades=()=>document.querySelectorAll('.dishActions button')
    D.cash=65
    D.lv=[1,1,1]
    D.active=[true,true,true]
    menu()
    toggles()[0].click()
    toggles()[1].click()
    check(toggles()[2].disabled,'last dish unlocked')
    toggleDish(2)
    check(D.active.join(',')==='false,false,true','all dishes disabled')
    toggles()[0].click()
    const price=16+items.filter(o=>o.k==='arcade').length
    upgrades()[0].click()
    const preview=$('panel').textContent
    check(preview.includes(price+' → '+(price+4)+' xu')&&preview.includes('6 → 7'),'wrong preview')
    const confirm=$('confirmDish')
    confirm.click()
    confirm.click()
    check(D.cash===0&&ledger.upgrades===65&&D.lv[0]===2,'duplicate upgrade')
    check([...upgrades()].every(b=>b.disabled),'insufficient funds')
    closeBox()
    const state=JSON.parse(snapshot())
    loadRestaurant(state)
    check(D.lv[0]===2&&!D.active[1]&&D.cash===0,'menu restore')
    D.xp=0
    gain({x:2,y:2,d:0})
    check(D.cash===price+4&&D.xp===7,'actual payout differs from preview')
    menu()
    check($('panel').textContent.includes('Phiên này · 1 phần'),'session sales')
    closeBox()
    loadRestaurant(JSON.parse(before))
  })
  // Load an existing shop, then visit a friend without touching production.
  const game = await page.evaluate(()=>JSON.parse(snapshot()))
  const index = new URL('../dist/index.html',import.meta.url)
  const writes=[]
  await page.route('https://portal.test/**',route=>{
    const req=route.request(), path=new URL(req.url()).pathname
    if(path==='/index.html')return route.fulfill({path:index.pathname})
    if(path==='/api/save')writes.push(req.postDataJSON())
    const savedAt=Date.now()
    const json={
      '/api/me':{id:'owner',name:'Quán của tôi',revision:'r1',savedAt,game},
      '/api/save':{revision:'r2',savedAt},
      '/api/visit':{name:'Quán bạn',savedAt,game},
      '/api/friends':[]
    }[path]
    return json?route.fulfill({json}):route.abort()
  })
  await page.goto('https://portal.test/index.html')
  await page.waitForFunction(()=>!loading,null,{polling:100})
  assert.equal(await page.textContent('#shopTitle'),'Quán của tôi')
  await page.evaluate(async()=>{
    advance(.2)
    draw()
    await manualSave()
    await socialPanel()
  })
  assert.equal(writes[0].revision,'r1')

  assert.equal(await page.textContent('#panelTitle'),'Quán của tôi')
  await page.goto('https://portal.test/index.html?visit=friend')
  await page.waitForFunction(()=>!loading,null,{polling:100})
  assert.match(await page.textContent('#tourTitle'),/Quán bạn/)
  assert.ok(await page.isHidden('#foot'))
  assert.ok(await page.isVisible('#social'))
  const before=writes.length
  await page.evaluate(()=>sync())
  assert.equal(writes.length,before)
  assert.deepEqual(errors,[])
  console.log('OK API · shop, save, social panel and read-only visit')
} finally {
  await browser.close()
}
