/* Спільне для всіх курсів. Перемикач мови: українська сторінка й така сама англійська в теці en. Вибір запам’ятовує браузер.
   Підключено першим у <head>, щоб сторінка вибраною мовою відкривалася без мигання. */
(function(){
'use strict';
if(window.top!==window)return;
const src=document.currentScript.src,home=new URL('../',src).href,en=/\/en\/$/.test(home),uk=en?new URL('../',home).href:home,KEY='tbzz.lang';
const other=()=>{const[a,b]=location.href.split(/(?=[?#])/,2),p=a.slice(home.length);return(en?uk:uk+'en/')+p+location.href.slice(a.length)};
let want=null;try{want=localStorage.getItem(KEY)}catch{}
if(!en&&want==='en'&&location.href.startsWith(home)&&!document.referrer.startsWith(uk))return location.replace(other());
const go=e=>{try{localStorage.setItem(KEY,en?'uk':'en')}catch{}e.currentTarget.href=other()};
const css='.tlang{display:inline-flex;align-items:center;gap:2px;font:600 17px/1 Sofia,"Arial Narrow",sans-serif;white-space:nowrap}.tlang a,.tlang b{display:grid;place-items:center;min-width:34px;min-height:44px;padding:0 5px;color:inherit;text-decoration:none;font-weight:600;border-radius:4px}.tlang b{opacity:1;box-shadow:inset 0 -3px #ffd60a}.tlang a{opacity:.82}.tlang a:hover{opacity:1;background:#ffffff1f}.tlang a:focus-visible{outline:3px solid #ffd60a;outline-offset:1px;opacity:1}'
 +'header:not(.bar):not(.top):not(#bar)>.tlang{position:absolute;top:10px;right:max(14px,calc((100vw - 1200px)/2));color:#fff}header.tl{position:relative}.ws-top-inner>.tlang{margin-left:auto;color:#fff}header nav>.tlang{margin-left:auto}@media(max-width:700px){.tlang b{display:none}.tlang a{min-width:40px}}@media print{.tlang{display:none}}'
 +'.tft{padding:20px 16px;margin-top:28px;font:400 13px/1.55 Golos,system-ui,sans-serif;opacity:.72;text-align:center;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent)}.tft .wrap{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:3px 14px;justify-content:center;align-items:baseline}.tft-r{display:block;flex-basis:100%;width:100%;margin-top:5px;opacity:.85;font-size:12.5px}.tft-a{font-weight:600}.tft-h{font-weight:600;color:inherit;text-underline-offset:3px;padding:6px 0;display:inline-block}';
function make(){
 const a=document.createElement('a'),b=document.createElement('b'),s=document.createElement('span');s.className='tlang';
 a.href=other();a.textContent=en?'UA':'EN';a.lang=a.hreflang=en?'uk':'en';a.title=en?'Українська версія':'English version';a.setAttribute('aria-label',a.textContent+', '+a.title);a.addEventListener('click',go);a.addEventListener('pointerenter',()=>a.href=other());
 b.textContent=en?'EN':'UA';b.setAttribute('aria-hidden','true');s.append(...(en?[a,b]:[b,a]));return s}
/* місце в шапці: стенд і сторінки читання, окремі тренажери, віртуальний ПК, «Смерека», старі сторінки */
function put(){
 if(document.querySelector('.tlang'))return true;let e;
 if(e=document.querySelector('.bar>.side')){e.insertBefore(make(),e.querySelector('.th')||null);return true}
 if(e=document.querySelector('header#bar')){e.insertBefore(make(),e.querySelector('#variant'));return true}
 if(e=document.querySelector('.ws-top-inner')||document.querySelector('header.top>.wrap')||document.querySelector('body>header>nav')){e.append(make());return true}
 if(e=document.querySelector('body>header:not(.bar)')){e.classList.add('tl');e.append(make());return true}
 return false}
const st=document.createElement('style');st.textContent=css;document.head.append(st);
/* куди покласти створений підвал: у кінець body, а якщо сторінка не гортається — у найбільшу прокрутну область */
function place(f){
 const body=document.body||document.documentElement;body.append(f);
 const se=document.scrollingElement||body;
 if(se.scrollHeight>se.clientHeight+4)return;
 let best=null,bh=0;
 document.querySelectorAll('main,section,article,div').forEach(el=>{if(el.contains(f))return;const cs=getComputedStyle(el);if(/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+8&&el.clientHeight>bh){best=el;bh=el.clientHeight}});
 if(best)best.append(f);
}
/* підпис авторки: на сторінках без підвалу створюємо його, наявний доповнюємо іменем і правами */
function foot(){
 const i=en?0:1,
  NAME=['© Olha Partyka, 2026–2027','© Ольга Партика, 2026–2027'][i],
  DEPT=['Department of Information Protection, Lviv Polytechnic National University','Кафедра захисту інформації, Львівська політехніка'][i],
  ALL=['All courses','Усі курси'][i],
  RIGHTS=['Free to use in teaching with a link to the site; other uses by the author’s permission. Device photos and fonts belong to their authors.','У навчанні — вільно з посиланням на сайт; інше використання — за згодою авторки. Фото приладів і шрифти належать їхнім авторам.'][i];
 const hub=home===location.href.split(/[?#]/)[0].replace(/index\.html$/,''),way=()=>{const a=document.createElement('a');a.href=home;a.textContent=ALL;a.className='tft-h';return a};
 const mk=(t,c)=>{const s=document.createElement('span');if(c)s.className=c;s.textContent=t;return s};
 let f=document.querySelector('footer');
 /* сторінка лабораторної займає рівно один екран, тому підпис на ній – у довідці */
 const lab=/\/stand\.html$/.test(location.pathname);if(lab&&window.tbzzCredits)return;
 if(!f){f=document.createElement('footer');f.className='tft';const w=document.createElement('div');w.className='wrap';w.append(mk(NAME,'tft-a'),mk(DEPT),mk(RIGHTS,'tft-r'));if(!hub)w.append(way());f.append(w);if(lab){window.tbzzCredits=f;return}place(f);return}
 const box=f.querySelector('.wrap')||f,txt=f.textContent||'';
 if(!/Партика|Partyka/.test(txt))box.insertBefore(mk(NAME+' · ','tft-a'),box.firstChild);
 if(!hub&&!f.querySelector('.tft-h'))box.append(way());
 if(!/посиланням на сайт|link to the site/.test(txt))box.append(mk(RIGHTS,'tft-r'));
}
/* смужка переходів довша за екран телефона: прокручуємо її до поточного місця */
function spot(){const c=document.querySelector('.range-path [aria-current]'),b=c&&c.parentElement;if(b&&b.scrollWidth>b.clientWidth+1){const r=c.getBoundingClientRect(),q=b.getBoundingClientRect();b.scrollLeft+=r.left-q.left-(b.clientWidth-r.width)/2}}
const run=()=>{foot();spot();if(put())return;const o=new MutationObserver(()=>{if(put())o.disconnect()});o.observe(document.documentElement,{childList:true,subtree:true})};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run();
/* деякі сторінки-застосунки перебудовують body після старту — повторюємо підпис після повного завантаження */
addEventListener('load',()=>setTimeout(foot,400));
})();
