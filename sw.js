/* Лабораторія працює й без інтернету. Спершу мережа, тож оновлення видно одразу;
   якщо мережі немає або вона мовчить 6 секунд, відкривається остання збережена копія. */
const NAME='tbzz-10',CORE=['labs.html','stand.html','guide.html','teacher.html','lab-guides.js',
 ...['catalog','kit','core','rig','shell','home','guide','guide-data','how-data','teacher','judge-json',...Array.from({length:10},(_,i)=>'lab'+String(i+1).padStart(2,'0'))].map(x=>'stand/'+x+'.js'),
 ...['stand','home','guide','teacher','skin'].map(x=>'stand/'+x+'.css'),
 ...['golos-text-cyrillic-wght-normal','golos-text-latin-wght-normal','sofia-sans-xc-uk','sofia-sans-xc-latin','jetbrains-mono-cyrillic-400-normal','jetbrains-mono-latin-400-normal'].map(x=>'ai-range/fonts/'+x+'.woff2')].map(x=>'./'+x);
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tbzz-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('range')||u.pathname.includes('/api/'))return;
 const key=u.origin+u.pathname;
 e.respondWith((async()=>{
  const c=await caches.open(NAME),net=fetch(r).then(q=>{if(q.status===200&&q.type==='basic')e.waitUntil(c.put(key,q.clone()).catch(()=>{}));return q});
  const old=await c.match(key,{ignoreSearch:true});if(!old)return net.catch(async x=>{if(r.mode==='navigate'){const h=await c.match('./labs.html');if(h)return h}throw x});
  let t;return Promise.race([net,new Promise(ok=>{t=setTimeout(()=>ok(old),6000)})]).catch(()=>old).finally(()=>clearTimeout(t))})())});
