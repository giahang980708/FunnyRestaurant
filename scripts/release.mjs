import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {createHash} from 'node:crypto'
const site='https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site'
const files=Object.create(null)
function scan(dir=''){
 for(const f of fs.readdirSync('dist/'+dir,{withFileTypes:true})){
  const path=dir+f.name
  assert(!f.isSymbolicLink() && /^[a-zA-Z0-9_./-]+$/.test(path)&&!path.includes('..'),path)
  if(f.isDirectory()){scan(path+'/');continue}
  assert(f.isFile() && /\.(html|css|m?js|png|gif|svg|jpe?g|webp|mp3|woff2|ico|wasm|webmanifest|json)$/.test(path),path)
  files[path]=fs.readFileSync('dist/'+path,'base64')
 }
}
scan()
const bytes=fs.readFileSync('dist/index.html')
const html=bytes.toString()
assert(html.includes('<canvas') && html.includes('</script>'))
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
const sha=process.env.GITHUB_SHA
const body=JSON.stringify({files,sha})
assert(body.length<24000000 && Object.keys(files).length<=100)
console.log('Checked',Object.keys(files).length,'files')
if(process.argv.includes('--publish')){
 const url=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL)
 url.searchParams.set('audience',site)
 const id=await fetch(url,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}})
 assert(id.ok,'OIDC '+id.status)
 const {value}=await id.json()
 assert(value)
 console.log('::add-mask::'+value)
 const r=await fetch(site+'/__deploy',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Release-Identity':value},body})
 const result=await r.text()
 assert(r.ok && result===sha,'Upload '+r.status+' '+result.slice(0,120))
 const hash=b=>createHash('sha256').update(b).digest('hex')
 for(let i=0;i<4;i++){
   const live=await fetch(site+'/?revision='+sha+'&try='+i,{headers:{'accept-encoding':'identity','cache-control':'no-cache'}})
   const data=Buffer.from(await live.arrayBuffer())
   const rev=live.headers.get('x-game-revision')
   console.log('Live check',live.status,rev,bytes.length,data.length,hash(bytes),hash(data))
   // The hosting edge can append a variable trailer after the full source HTML.
   // Require every original byte, in order from offset zero, plus the exact Git revision.
   if(live.ok && rev===sha && data.subarray(0,bytes.length).equals(bytes)){
     console.log('Verified full source, additional response bytes:',data.length-bytes.length)
     break
   }
   if(i===3){
     console.log('Content type',live.headers.get('content-type'),'First difference',bytes.findIndex((v,j)=>v!==data[j]),'Game found',data.includes('Bếp Mơ'))
     assert.fail('Live HTML differs')
   }
   await new Promise(resolve=>setTimeout(resolve,3000))
 }
 const version=await fetch(site+'/__version?revision='+sha)
 assert.equal(await version.text(),sha)
 console.log('Verified',site,sha,hash(bytes))
}
