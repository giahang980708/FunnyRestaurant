const audience='https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site'
const reply=(body,status,type)=>new Response(body,{status,headers:{'content-type':type,'cache-control':'no-store'}})
const json=(data,status=200)=>reply(JSON.stringify(data),status,'application/json; charset=utf-8')
const error=(message,status=400)=>json({error:message},status)
const validId=id=>typeof id==='string'&&/^[0-9A-F]{16}$/.test(id)
const getJSON=async(b,k)=>(await b.get(k))?.json()
async function userCode(id){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bepmo:v1:'+id))
 return [...new Uint8Array(bytes).slice(0,8)].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
}
// The client rebuilds references after reload. Only accept bounded data tuples.
function validShift(s,items,count){
 const list=(a,n)=>Array.isArray(a)&&a.length===n
 const index=(i,k)=>Number.isInteger(i)&&items[i]?.[0]===k
 const point=(x,y)=>Number.isFinite(x)&&x>=0&&x<=13&&Number.isFinite(y)&&y>=-4&&y<=9
 const bool=x=>typeof x==='boolean'
 function actor(a){
  if(!list(a,12))return false
  const [x,y,i,o,g,path,face,carry,pick,arriving,leaving,play]=a
  return point(x,y)&&Number.isInteger(i)&&i>=0&&i<12&&(o===-1||index(o,'table'))&&
   (g===-1||index(g,'arcade'))&&Array.isArray(path)&&path.length<=120&&
   path.every(p=>list(p,2)&&point(...p))&&[1,-1].includes(face)&&
   [carry,pick,arriving,leaving].every(bool)&&Number.isFinite(play)
 }
 function table(a){
  if(!list(a,8))return false
  const [phase,g,d,wait,cook,ready,warn,left]=a
  return ['','in','wait','eat','dirty'].includes(phase)&&Number.isInteger(g)&&g>=0&&g<12&&
   [0,1,2].includes(d)&&[wait,cook,left].every(Number.isFinite)&&bool(ready)&&bool(warn)
 }
 return s?.version===1&&Number.isFinite(s.spawn)&&s.spawn>=0&&s.spawn<=1&&
  list(s.tables,count)&&s.tables.every(table)&&list(s.workers,2)&&
  s.workers.every((a,j)=>actor(a)&&a[2]===j+1)&&Array.isArray(s.visitors)&&
  s.visitors.length<=120&&s.visitors.every(actor)&&Array.isArray(s.queue)&&
  s.queue.length<=count&&s.queue.every(i=>index(i,'table'))&&new Set(s.queue).size===s.queue.length
}
function cleanGame(g){
 const int=x=>Number.isSafeInteger(x)&&x>=0&&x<1e13
 const triple=(a,fn)=>Array.isArray(a)&&a.length===3&&a.every(fn)
 if(!g||!['cash','lvl','xp','rep','sold','goal'].every(k=>int(g[k]))||!g.goal||!g.lvl||g.rep>100||
 !triple(g.energy,x=>Number.isFinite(x)&&x>=0&&x<=100)||!triple(g.lv,x=>int(x)&&x>0)||
 !triple(g.active,x=>typeof x==='boolean')||!g.active.some(Boolean)||!Array.isArray(g.items)||g.items.length>120)return
 let tables=0
 for(const a of g.items){
 if(!Array.isArray(a)||a.length!==3||!['jukebox','table','plant','arcade','drinks','trophy','cake','juice','palm'].includes(a[0])||!int(a[1])||a[1]>11||!int(a[2])||a[2]>9)return
 if(a[0]==='table')tables++
 }
 if(!tables)return
 const {cash,lvl,xp,rep,sold,goal,energy,lv,active,items}=g
 const result={cash,lvl,xp,rep,sold,goal,energy,lv,active,items}
 if(g.autoFeed!==undefined){
  if(typeof g.autoFeed!=='boolean')return
  result.autoFeed=g.autoFeed
 }
 if(g.shift!==undefined){
  if(!validShift(g.shift,items,tables))return
  const {version,spawn,tables:rows,workers,visitors,queue}=g.shift
  result.shift={version,spawn,tables:rows,queue,workers,visitors}
 }
 return result
}
const pairKey=(a,b)=>'bep/pair/'+[a,b].sort().join('-')
const indexKey=(a,b)=>'bep/list/'+a+'/'+b
const saveKey=id=>'bep/player/'+id
async function social(req,b,route){
 const auth=req.headers.get('oai-authenticated-user-id')
 if(!auth)return error('Bạn cần đăng nhập.',401)
 const id=await userCode(auth)
 if(req.method==='GET'&&route==='me')return json({id,...await getJSON(b,saveKey(id))})
 if(req.method==='GET'&&route==='friends'){
 const prefix='bep/list/'+id+'/'
 const list=await b.list({prefix,limit:100})
 const friends=await Promise.all(list.objects.map(async item=>{
 const other=item.key.slice(prefix.length)
 const pair=await getJSON(b,pairKey(id,other))
 if(!pair)return
 const p=await getJSON(b,saveKey(other))
 if(p)return {id:other,name:p.name,lvl:p.game.lvl,state:pair.accepted?'friend':pair.from===id?'sent':'received'}
 }))
 return json(friends.filter(Boolean))
 }
 if(req.method!=='POST'||req.headers.get('origin')!==audience||!req.headers.get('content-type')?.startsWith('application/json'))return error('Yêu cầu không hợp lệ.',403)
 if(Number(req.headers.get('content-length'))>20000)return error('Dữ liệu quá lớn.')
 const input=await req.json().catch(()=>null)
 if(!input||input.id!==id)return error('Tài khoản đã thay đổi. Hãy tải lại.',403)
 if(route==='save'){
 const game=cleanGame(input.game)
 if(!game||typeof input.name!=='string'||!/^[-\p{L}\p{M}\p{N} _]{1,24}$/u.test(input.name.trim()))return error('Kiểm tra tên quán và dữ liệu lưu.')
 const before=await b.get(saveKey(id))
 const prior=before&&await before.json()
 const conflict=()=>error('Quán đã lưu ở nơi khác. Tải lại để lấy bản mới.',409)
 if((prior?.revision??null)!==input.revision)return conflict()
 const revision=crypto.randomUUID(),savedAt=Date.now()
 const ok=await b.put(saveKey(id),JSON.stringify({game,name:input.name.trim(),revision,savedAt}),
 {onlyIf:before?{etagMatches:before.etag}:{etagDoesNotMatch:'*'}})
 return ok?json({revision,savedAt}):conflict()
 }
 const other=input.other
 if(!validId(other)||other===id)return error('Mã quán không hợp lệ.')
 const key=pairKey(id,other)
 const record=await b.get(key),pair=record&&await record.json()
 if(route==='visit'){
 if(!pair?.accepted)return error('Chỉ bạn bè mới được ghé quán.',403)
 const p=await getJSON(b,saveKey(other))
 if(!p)return error('Không tìm thấy quán.',404)
 const {items,lvl,rep,active,lv}=p.game
 return json({name:p.name,savedAt:p.savedAt,game:{items,lvl,rep,active,lv}})
 }
 if(route==='request'){
 if(pair)return error('Đã có kết nối hoặc lời mời.')
 if(!await b.head(saveKey(id))||!await b.head(saveKey(other)))return error('Không tìm thấy mã quán.',404)
 for(const code of [id,other]){
 const count=await b.list({prefix:'bep/list/'+code+'/',limit:100})
 if(count.objects.length>=100)return error('Danh sách đã đầy.')
 }
 if(!await b.put(key,JSON.stringify({from:id,accepted:false}),{onlyIf:{etagDoesNotMatch:'*'}}))return error('Đã có lời mời.',409)
 await Promise.all([b.put(indexKey(id,other),'1'),b.put(indexKey(other,id),'1')])
 return json({ok:true})
 }
 if(route==='accept'&&pair?.from===other&&!pair.accepted){
 const ok=await b.put(key,JSON.stringify({...pair,accepted:true}),{onlyIf:{etagMatches:record.etag}})
 return ok?json({ok:true}):error('Hãy cập nhật danh sách.',409)
 }
 if(route==='remove'&&pair){
 await b.delete([key,indexKey(id,other),indexKey(other,id)])
 return json({ok:true})
 }
 return error('Không có lời mời phù hợp.',403)
}

export {social}
