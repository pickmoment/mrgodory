import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {modes} from '../src/arcade/catalog.js'

const scope='https://example.org/mrgodory/'

// Exercise install and fetch without a browser or a live network.
async function install(root){
  const handlers={},urls=new Set()
  const cache={
    addAll(requests){
      for(const {url} of requests){
        assert.ok(url.startsWith(scope),url)
        urls.add(url.slice(scope.length))
      }
    },
    match:request=>request.url
  }
  const self={
    registration:{scope},location:new URL(scope),
    addEventListener:(name,handler)=>{handlers[name]=handler}
  }
  runInNewContext(await readFile(join(root,'sw.js'),'utf8'),{
    self,URL,Request,caches:{open:async()=>cache}
  })
  let ready
  handlers.install({waitUntil:task=>{ready=task}})
  await ready
  for(const path of urls){
    const request=new Request(scope+path)
    let result
    handlers.fetch({request,respondWith:promise=>{result=promise}})
    assert.equal(await result,request.url)
  }
  handlers.fetch({request:new Request(scope+'unrelated'),respondWith:()=>assert.fail()})
  return urls
}

for(const root of ['.','dist']){
  test(root+' · 하위 경로에서 시작 파일과 모든 실행 리소스를 오프라인으로 제공한다',async()=>{
    const files=await install(root)
    assert.ok(files.has(''))
    const html=await readFile(join(root,'index.html'),'utf8')
    const manifest=JSON.parse(await readFile(join(root,'game.webmanifest'),'utf8'))
    const refs=Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1])
    for(const path of [...refs,...manifest.icons.map(icon=>icon.src),'assets/magpie.svg']){
      assert.ok(files.has(path),path)
    }
    const dirs=root==='dist'?['bundles','assets']:['src','assets']
    const expected=new Set(['','index.html','game.webmanifest'])
    for(const dir of dirs){
      for(const file of await readdir(join(root,dir),{recursive:true,withFileTypes:true})){
        if(file.isFile()) expected.add(join(file.parentPath,file.name).replaceAll('\\','/').replace(/^dist\//,''))
      }
    }
    assert.deepEqual(files,expected)
  })
}

test('배포판은 각 게임과 QR 생성 코드를 별도 모듈로 로드한다',async()=>{
  const files=await readdir('dist/bundles')
  const main=await readFile(join('dist/bundles',files.find(name=>name.startsWith('main-'))),'utf8')
  for(const name of [...Object.keys(modes),'qrcodegen']){
    const chunk=files.find(file=>file.startsWith(name+'-') && file.endsWith('.js'))
    assert.ok(chunk,name)
    assert.ok(main.includes('import("./'+chunk+'")'),chunk)
  }
})
