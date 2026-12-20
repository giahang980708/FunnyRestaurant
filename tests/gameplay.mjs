import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

// Exercise the shipped script offline without a rendering loop.
const src=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
const noop=()=>{}
const el={setAttribute:noop,style:{},hidden:true,classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
 getContext:()=>({scale:noop}),addEventListener:noop,getBoundingClientRect:()=>({height:0})}
el.parentElement=el
const shade={...el}
const storage=new Map()
const context=createContext({assert,structuredClone,URLSearchParams,performance,console,
 location:{protocol:'file:'},devicePixelRatio:1,innerWidth:1280,innerHeight:720,
 document:{body:el,addEventListener:noop,getElementById:id=>id==="shade"?shade:el,createElement:()=>el,querySelectorAll:()=>[]},
 localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,removeItem:k=>storage.delete(k)},
 setInterval:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,requestAnimationFrame:noop})
const run=code=>runInContext(code,context)
run('window=globalThis; Math.random=()=>0.42')
run(src+'\nfunction icon(){}')
run(`
 const legacy=structuredClone(starter)
 legacy.items.find(([,x,y])=>x===6&&y===0)[2]=2
 legacy.cash=987
 loadRestaurant(legacy)
 assert.equal(D.cash,987)
 assert.deepEqual(D.items,starter.items)
 const custom=structuredClone(legacy)
 custom.items.pop()
 assert.deepEqual(upgradeFloor(structuredClone(custom)),custom)
 build(2)
 arrange(11,5)
 commitPlacement()
 assert.equal(tables().length,12)
 assert.equal(D.cash,987)
 finish()
 build(2)
 assert.ok(placement.size)
 assert.ok(!placement.has(115))
 const spotTest=[...placement][0]
 arrange(Math.floor(spotTest/10),spotTest%10)
 assert.equal(D.cash,987)
 assert.equal(tables().length,12)
 commitPlacement()
 assert.equal(tables().length,13)
 assert.ok(D.cash<987)
 const start=snapshot()
 function simulate(fps){
  loadRestaurant(JSON.parse(start))
  remainder=0
  for(let i=0;i<90*fps;i++)advance(1/fps)
  return snapshot()
 }
 const after=simulate(60)
 assert.notEqual(start,after)
 assert.equal(simulate(10),after)
 assert.equal(simulate(30),after)
 loadRestaurant(JSON.parse(after))
 assert.equal(snapshot(),after)
 const invalid=JSON.parse(after)
 invalid.shift.workers=[]
 loadRestaurant(invalid)
 assert.equal(workers.length,2)
 assert.equal(D.sold,invalid.sold)
 loadRestaurant(JSON.parse(after))
 D.energy=[100,49,99]
 D.cash=100
 assert.equal(giveMeal(0),false)
 assert.equal(D.cash,100)
 D.cash=24
 D.autoFeed=true
 updateEnergy(0)
 assert.equal(D.cash,24)
 D.cash=25
 updateEnergy(0)
 assert.equal(D.cash,0)
 assert.equal(D.energy[1],99)
`)
export const sample=JSON.parse(run('snapshot()'))
await run(`(async()=>{
 account={revision:'a',id:'test',name:'Test'}
 const writes=[]
 api=async(route,body)=>{writes.push(body);return {revision:String(writes.length)}}
 const first=sync()
 D.cash=52
 const second=sync()
 assert.equal(await first,true)
 assert.equal(await second,true)
 assert.equal(writes.length,2)
 assert.equal(writes[1].revision,'1')
 assert.equal(writes[1].game.cash,52)
 api=async()=>{throw Object.assign(Error('conflict'),{status:409})}
 D.cash++
 assert.equal(await sync(),false)
 assert.equal(conflict,true)
})()`)
console.log('Placement, migration, shift restoration, frame rates, meals and queued saves passed')

// Import an active guest shift, then reload before the first autosave on a 0.14 Worker.
await run(`(async()=>{
 conflict=false
 account={id:'import'}
 $('shopName').value='Quán thử'
 socialPanel=()=>{}
 D.autoFeed=true
 const before=snapshot()
 let remote
 api=async(route,body)=>{
  if(route==='me')return {id:'import',revision:'r1',game:structuredClone(remote)}
  assert.equal(route,'save')
  remote=structuredClone(body.game)
  delete remote.shift
  delete remote.autoFeed
  return {revision:'r1'}
 }
 await openShop(false)
 assert.equal(account.revision,'r1')
 location.protocol='https:'
 await connect()
 assert.equal(D.autoFeed,true)
 assert.equal(snapshot(),before)
 // Never restore a local shift over another revision.
 api=async()=>({id:'import',revision:'r2',game:{...remote,cash:765}})
 await connect()
 assert.equal(D.cash,765)
 assert.equal(!!D.autoFeed,false)
})()`)
console.log('First import backup and revision isolation passed')

run(`
 loadRestaurant(structuredClone(starter))
 const opening=D.cash
 assert.equal(sessionTotals().net,0)
 D.xp=40*D.lvl-1
 const price=12+4*D.lv[0]+items.filter(v=>v.k==='arcade').length
 gain({x:2,y:2,d:0})
 assert.equal(sessionTotals().other,90)
 D.lv[0]++
 gain({x:2,y:2,d:0})
 assert.equal(sessionTotals().revenue,2*price+4)
 assert.equal(sessionTotals().portions,2)
 D.energy[0]=10
 assert.ok(giveMeal(0))
 assert.ok(spend(35,'decor'))
 assert.ok(spend(65,'upgrades'))
 assert.equal(spend(D.cash+1,'decor'),false)
 assert.equal(sessionTotals().spent,125)
 assert.equal(sessionTotals().net,D.cash-opening)
 assert.equal(sessionTotals().other,90)
 const saved=snapshot()
 assert.equal('ledger' in JSON.parse(saved),false)
 loadRestaurant(JSON.parse(saved))
 assert.equal(sessionTotals().portions,0)
 assert.equal(sessionTotals().net,0)
 assert.equal(sessionTotals().spent,0)
 visiting=true
 gain({x:2,y:2,d:0})
 assert.equal(spend(1,'meals'),false)
 assert.equal(sessionTotals().revenue,0)
 assert.equal(sessionTotals().spent,0)
`)
console.log('Session report, prices, rewards, expenses, reload and visits passed')

run(`
 visiting=false
 paused=false
 conflict=false
 loading=false
 editing=false
 loadRestaurant(structuredClone(starter))
 const target=queue[0]
 target.wait=23
 assert.equal(kitchenOrders()[0].o,target)
 const priceBefore=D.cash, countBefore=queue.length
 for(const block of [v=>visiting=v,v=>paused=v,v=>loading=v,v=>editing=v,v=>conflict=v]){
  block(true)
  assert.equal(assistOrder(target),false)
  block(false)
 }
 assert.equal(assistOrder(target),true)
 assert.equal(assistOrder(target),false)
 assert.equal(target.ready,true)
 assert.equal(queue.length,countBefore-1)
 assert.equal(D.cash,priceBefore)
 const afterAssist=snapshot()
 loadRestaurant(JSON.parse(afterAssist))
 assert.equal(kitchenOrders()[0].o.ready,true)
 assert.equal(queue.length,countBefore-1)
 assert.equal(assistOrder(target),false)
 for(const table of tables().filter(o=>o.phase==='eat').slice(0,4))order(table)
 const backlog=queue.slice()
 assert.ok(backlog.length>3)
 assert.ok(assistOrder(backlog[3]))
 assert.equal(queue[0],backlog[0])
 assert.equal(queue[2],backlog[2])
`)
console.log('Kitchen priority, assist guards, double click and restored orders passed')
