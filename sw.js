const version='godory-v33'
const assets=['./','./index.html','./game.webmanifest','./style.css','./art.js','./game.js','./app.js','./room.js','./rules.js','./settings.js','./effects.js','./icon-192.png','./icon-512.png','./felt.png']
assets.push('./friends.js','./qrcodegen.js','./board.js','./travel.js','./journal.js','./arcade.js','./arcade.css','./magpie.svg','./masks.js',
  ...['thief','seasons','moon','dungeon'].flatMap(mode=>['./'+mode+'.js','./'+mode+'.css']))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets.map(url=>new Request(url,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('godory-') && key!==version) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===url.href)) return
  e.respondWith(caches.open(version).then(async c=>(await c.match(e.request))||fetch(e.request)))
})
