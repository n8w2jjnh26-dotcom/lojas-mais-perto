// Loja Inteligente: funciona sem internet depois da primeira abertura.
const APP='lmp-app-v21', TILES='lmp-tiles-v1',DADOS='lmp-dados-v1', MAXT=2500;
const CORE=['./','index.html','leaflet.js','leaflet.css','jspdf.umd.min.js','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','images/layers.png','images/layers-2x.png','images/marker-icon.png','images/marker-shadow.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==APP&&k!==TILES&&k!==DADOS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(){const c=await caches.open(TILES);const ks=await c.keys();if(ks.length>MAXT)for(const k of ks.slice(0,ks.length-MAXT))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return; const u=new URL(r.url);
  if(u.hostname.endsWith('tile.openstreetmap.org')){ // fundo do mapa: usa o que já foi visto
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(r);if(hit)return hit;
      try{const res=await fetch(r);if(res.ok||res.type==='opaque'){c.put(r,res.clone());trim()}return res}catch(_){return new Response('',{status:504})}}));return}
  if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('/version.txt')){e.respondWith(fetch(r).catch(()=>new Response('',{status:504})));return}
  if(u.pathname.includes('/dados/')){ // visão do mês: tenta a mais nova, senão usa a guardada
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(DADOS).then(c=>c.put(u.pathname,cp))}return res}).catch(()=>caches.open(DADOS).then(c=>c.match(u.pathname)).then(x=>x||new Response('',{status:504}))));return}
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')){ // página: tenta a versão nova, senão usa a guardada
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(APP).then(c=>c.put('index.html',cp))}return res}).catch(()=>caches.match('index.html',{ignoreSearch:true}).then(x=>x||caches.match('./'))));return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(APP).then(c=>c.put(r,cp))}return res})));
});
