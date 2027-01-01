/* Перемикач мови: українська сторінка й така сама англійська в теці en. Вибір запам’ятовує браузер.
   Підключено першим у <head>, щоб сторінка вибраною мовою відкривалася без мигання. */
(function(){
'use strict';
if(window.top!==window)return;
const src=document.currentScript.src,home=new URL('../',src).href,en=/\/en\/$/.test(home),uk=en?new URL('../',home).href:home,KEY='tbzz.lang';
const other=()=>{const[a,b]=location.href.split(/(?=[?#])/,2),p=a.slice(home.length);return(en?uk:uk+'en/')+p+location.href.slice(a.length)};
let want=null;try{want=localStorage.getItem(KEY)}catch{}
if(!en&&want==='en'&&location.href.startsWith(home))return location.replace(other());
const go=e=>{try{localStorage.setItem(KEY,en?'uk':'en')}catch{}e.currentTarget.href=other()};
const css='.tlang{display:inline-flex;align-items:center;gap:2px;font:600 17px/1 Sofia,"Arial Narrow",sans-serif;white-space:nowrap}.tlang a,.tlang b{display:grid;place-items:center;min-width:34px;min-height:44px;padding:0 5px;color:inherit;text-decoration:none;font-weight:600;border-radius:4px}.tlang b{opacity:1;box-shadow:inset 0 -3px #ffd60a}.tlang a{opacity:.82}.tlang a:hover{opacity:1;background:#ffffff1f}.tlang a:focus-visible{outline:3px solid #ffd60a;outline-offset:1px;opacity:1}'
 +'header:not(.bar):not(.top):not(#bar)>.tlang{position:absolute;top:10px;right:max(14px,calc((100vw - 1200px)/2));color:#fff}header.tl{position:relative}.ws-top-inner>.tlang{margin-left:auto;color:#fff}header nav>.tlang{margin-left:auto}@media(max-width:700px){.tlang b{display:none}.tlang a{min-width:40px}}@media print{.tlang{display:none}}';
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
const run=()=>{if(put())return;const o=new MutationObserver(()=>{if(put())o.disconnect()});o.observe(document.documentElement,{childList:true,subtree:true})};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run();
})();
