import assert from 'node:assert/strict'
import {social} from '../server/social.mjs'
const map=new Map(),b={
 async get(k){const r=map.get(k);return r&&{etag:r.etag,json:async()=>JSON.parse(r.v)}},
 async head(k){return map.get(k)},
 async put(k,v,o){const p=o?.onlyIf;if(p?.etagDoesNotMatch&&map.has(k)||p?.etagMatches&&map.get(k)?.etag!==p.etagMatches)return null
 map.set(k,{v,etag:crypto.randomUUID()});return true},
 async list({prefix}){return {objects:[...map.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}},
 async delete(keys){keys.forEach(k=>map.delete(k))}
}
async function call(user,route,body,status=200){
 const r=await social(new Request('https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site/api/'+route,{method:body?'POST':'GET',headers:{origin:'https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site','content-type':'application/json','oai-authenticated-user-id':user},body:body?JSON.stringify(body):undefined}),b,route)
 assert.equal(r.status,status,route)
 return r.json()
}
await call('','me',null,401)
const game={cash:260,lvl:1,xp:0,rep:86,sold:0,goal:1,energy:[100,96,92],lv:[1,1,1],active:[true,true,true],items:[['table',4,3]]}
const [a,c]=await Promise.all(['Alice','Bob'].map(async user=>{
 const {id}=await call(user,'me')
 const save={id,name:user,game,revision:null}
 const first=await call(user,'save',save)
 await call(user,'save',save,409)
 await call(user,'save',{...save,revision:first.revision,game:{...game,cash:888}})
 assert.equal((await call(user,'me')).game.cash,888)
 return id
}))
const ac={id:a,other:c},ca={id:c,other:a}
await call('Alice','save',{...ca,name:'Bob',game},403)
await call('Alice','request',ac)
assert.equal((await call('Bob','friends'))[0].state,'received')
await call('Alice','accept',ac,403)
await call('Bob','visit',ca,403)
await call('Bob','accept',ca)
for(const [u,p] of [['Alice',ac],['Bob',ca]]){
 const v=await call(u,'visit',p)
 assert.deepEqual(v.game.items,game.items)
 assert.equal(v.game.cash,undefined)
}
await call('Bob','remove',ca)
await call('Alice','visit',ac,403)
console.log('Online save, conflict, invitations, visits and revocation passed')

const {sample}=await import('./gameplay.mjs')
const owner=await call('Alice','me')
const payload={id:a,name:'Alice',revision:owner.revision,game:sample}
await call('Alice','save',{...payload,game:{...sample,shift:{...sample.shift,queue:[999]}}},400)
await call('Alice','save',payload)
assert.deepEqual((await call('Alice','me')).game,sample)
await call('Alice','request',ac)
await call('Bob','accept',ca)
const view=await call('Bob','visit',ca)
assert.equal(view.game.shift,undefined)
assert.equal(view.game.autoFeed,undefined)
console.log('Shift saved privately and malformed queue rejected')
