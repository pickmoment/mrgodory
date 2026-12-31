// The build supplies revision and paths for the current deployment.
const prefix='godory:'+self.registration.scope+':'
const version=prefix+revision
const urls=new Set(paths.map(path=>new URL(path,self.registration.scope).href))
const local=['127.0.0.1','localhost','[::1]'].includes(self.location.hostname)

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>
    cache.addAll(Array.from(urls,url=>new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      const legacy=/^godory-v\d+$/.test(key)
      if(legacy || (key.startsWith(prefix) && key!==version)) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET' || !urls.has(request.url)) return
  const cached=async()=>(await caches.open(version)).match(request)
  // Local edits should be visible on reload without rebuilding the worker.
  event.respondWith(local
    ? fetch(request).catch(cached)
    : cached().then(response=>response || fetch(request)))
})
