/* Лабораторія працює й без інтернету. Спершу мережа, тож оновлення видно одразу;
   якщо мережі немає або вона мовчить 6 секунд, відкривається остання збережена копія. */
const NAME='tbzz-16',CORE=['labs.html','stand.html','guide.html','teacher.html','tasks.html','index.html','shared/lang.js','shared/path.css','shared/waterfall.js','wireless/yavir.svg','tactical/badge.png','smereka/smereka.svg',...['labs.html','stand.html','guide.html','teacher.html','tasks.html','lab-guides.js','tasks/tasks.css','tasks/urh.webp'].map(x=>'wireless/'+x),
 ...['data','live','app','sets'].map(x=>'wireless/tasks/'+x+'.js'),
 ...['catalog','kit','core','rig','shell','home','guide','guide-data','how-data','teacher','judge-json',...Array.from({length:10},(_,i)=>'lab'+String(i+1).padStart(2,'0'))].map(x=>'wireless/stand/'+x+'.js'),
 ...['stand','home','guide','teacher','skin'].map(x=>'wireless/stand/'+x+'.css'),
 ...['golos-text-cyrillic-wght-normal','golos-text-latin-wght-normal','sofia-sans-xc-uk','sofia-sans-xc-latin','jetbrains-mono-cyrillic-400-normal','jetbrains-mono-latin-400-normal','unbounded-uk','unbounded-latin'].map(x=>'shared/fonts/'+x+'.woff2')].map(x=>'./'+x);
const NOEN='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wireless Labs</title><body style="font:18px/1.55 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 24px"><p>The English version is not stored on this device yet. Open it once while online.</p><p>Англійську версію ще не збережено на цьому пристрої. Відкрийте її один раз з інтернетом.</p><p><a href="'+new URL('./wireless/labs.html',self.location)+'" onclick="try{localStorage.setItem(&quot;tbzz.lang&quot;,&quot;uk&quot;)}catch(e){}">До лабораторних робіт українською</a></p>';
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tbzz-')&&!x.startsWith('tbzz-en-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('range')||u.pathname.includes('/api/'))return;
 const key=u.origin+u.pathname;
 e.respondWith((async()=>{
  const c=await caches.open(NAME),net=fetch(r).then(q=>{if(q.status===200&&q.type==='basic')e.waitUntil(c.put(key,q.clone()).catch(()=>{}));return q});
  const old=await c.match(key,{ignoreSearch:true});if(!old)return net.catch(async x=>{if(r.mode==='navigate'){/* англійську версію без мережі видно, лише якщо її вже відкривали */if(u.pathname.includes('/en/')&&!self.location.pathname.includes('/en/'))return new Response(NOEN,{headers:{'content-type':'text/html;charset=utf-8'}});const h=await c.match('./wireless/labs.html');if(h)return Response.redirect(new URL('./wireless/labs.html',self.location))}throw x});
  let t;return Promise.race([net,new Promise(ok=>{t=setTimeout(()=>ok(old),6000)})]).catch(()=>old).finally(()=>clearTimeout(t))})())});
