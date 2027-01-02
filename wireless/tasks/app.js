/* Сторінка завдань до лекцій: перелік, одне завдання, збереження відповідей, протокол. */
(function(root){
'use strict';
const K=root.K,CAT=root.CAT,T=root.TASKS,{$,$$,h}=K,Q=new URLSearchParams(location.search),t=T.find(x=>x.id===Q.get('t'));
let v=parseInt(Q.get('v'),10);if(!(v>=1&&v<=99))v=CAT.variant();
const url=(f,p)=>'./'+f+'.html'+(p||v?'?':'')+(p||'')+(p&&v?'&':'')+(v?'v='+v:'');
document.title=(t?t.s:'Завдання до лекцій')+' · ТБЗЗ';

/* ---------- верхня панель ---------- */
const pop=h('nav.pop',{hidden:true,'aria-label':'Усі завдання'},T.map(x=>h('a',{href:url('tasks','t='+x.id),...(x===t?{'aria-current':'page'}:{})},h('span'),h('span',x.s),h('span',x.min+' хв')))),open=x=>{pop.hidden=!x;wb.setAttribute('aria-expanded',x);if(x)($('a[aria-current]',pop)||$('a',pop)).focus()},wb=h('button',{type:'button','aria-expanded':'false',onclick:()=>open(pop.hidden)},h('b',h('i','Завдання'),t?t.s:'до лекцій'),K.icon('down'));
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!e.target.closest('.which'))open(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);wb.focus()}});
const th=h('button.th',{type:'button','aria-label':'Змінити тему: світла або темна',onclick:()=>{CAT.setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');ic()}}),ic=()=>th.replaceChildren(K.icon(document.documentElement.dataset.theme==='dark'?'sun':'moon'));ic();
const vb=t&&t.vars?h('button.v',{type:'button',onclick:()=>ask()},v?'Варіант '+v:'Вказати варіант'):null;if(vb&&!v)vb.classList.add('need');
const bar=h('header.bar',h('a.home',{href:'./labs.html#practice','aria-label':'До кабінету'},K.svg('0 0 68 60','<path d="M3 48h11l5-9 5 9h6l9-41 10 41h5l4-13 5 13h3" fill="none" stroke="#ffd60a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M3 57h62" stroke="#6c7882" stroke-width="3"/>')),h('div.which',wb,pop),h('div.side',vb,th));
function ask(){
 const i=h('input',{type:'text',inputmode:'numeric',id:'vv',value:v?String(v):'',autocomplete:'off',placeholder:'1–99'}),m=h('p.fb.no',{role:'alert',hidden:true}),set=()=>{const x=+i.value.trim();if(!(Number.isInteger(x)&&x>=1&&x<=99)){m.hidden=false;m.textContent='Введіть число від 1 до 99.';i.focus();return}CAT.setVariant(x);location.href='./tasks.html?t='+t.id+'&v='+x};
 const D=h('dialog',{'aria-label':'Ваш варіант'},h('div.dlg',h('button.x',{type:'button','aria-label':'Закрити',onclick:()=>D.close()},K.icon('no')),h('h2','Ваш варіант'),h('p','Номер дає викладач. Він однаковий для лабораторних і завдань. Для знайомства із сайтом підійде будь-яке число від 1 до 99.'),h('div.q',h('label',{for:'vv'},'Варіант від 1 до 99'),h('div.in',i,h('button.btn',{type:'button',onclick:set},'Зберегти')),m)));
 D.addEventListener('close',()=>D.remove());D.addEventListener('click',e=>{if(e.target===D)D.close()});document.body.append(D);D.showModal();i.onkeydown=e=>{if(e.key==='Enter')set()};i.focus();i.select()}

const app=$('#app');
if(!t){
 /* ---------- перелік ---------- */
 const done=x=>{try{const s=JSON.parse(localStorage.getItem('tbzz.task.v1.'+x.id+(x.vars?'.'+(v||1):''))||'null');return s&&s.n?s.n:null}catch{return null}};
 app.append(bar,h('main.pg.one',h('article.tx',h('h1','Завдання до лекцій'),h('p.le','За бажанням або на занятті. Протокол кожного завдання – окремий файл TXT, на прогрес лабораторних він не впливає.'),h('ul.tl',T.map(x=>{const n=done(x);return h('li',h('a',{href:url('tasks','t='+x.id)},h('b',x.t),h('span',x.lec+' · '+x.min+' хв · '+x.d+(n?' · заповнено '+n[0]+' з '+n[1]:''))))})))));
}else{
 /* ---------- одне завдання ---------- */
 const V=t.vars?v||1:0,key='tbzz.task.v1.'+t.id+(t.vars?'.'+V:'');let st;try{st=JSON.parse(localStorage.getItem(key)||'null')}catch{}st=st&&typeof st.a==='object'&&st.a?st:{a:{}};
 const P=[],ask1=[],save=()=>{st.at=Date.now();st.n=count();try{localStorage.setItem(key,JSON.stringify(st));return true}catch{return false}};let fields=[];
 const count=()=>[fields.filter(f=>String(st.a[f]??'').trim()).length,fields.length];
 const c={v:V,get:k=>st.a[k]??'',set:(k,x)=>{st.a[k]=x;save();nav()},mark:(e,ok)=>{e.classList.toggle('ok',ok===true);e.classList.toggle('bad',ok===false)},
  ask:(k,q,r=3,ro)=>{const a=h('textarea',{id:'f-'+k,rows:r,readOnly:!!ro,oninput:()=>c.set(k,a.value)});a.value=c.get(k);if(!ask1.some(x=>x[0]===k))ask1.push([k,q]);return h('div.q',h('label',{for:'f-'+k},q),a)},
  log:(r,cap)=>h('div.jr',cap?h('p.note',cap):null,h('dl',r.map(([a,b])=>h('div',h('dt',a),h('dd',b))))),
  sec:(id,title,...kids)=>h('section',{id,'data-t':title},h('h2',title),...kids),nav:()=>nav(),
  file:(name,text,type)=>{const a=h('a',{download:name,href:URL.createObjectURL(new Blob(['\ufeff'+text],{type:type+';charset=utf-8'}))});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}};
 const live=[];let cur=null,ns=0;const put=e=>{if(e.tagName==='SECTION'){P.push(e);cur=null}else{if(!cur){cur=h('section');P.push(cur)}cur.append(e)}};
 for(const b of t.b){const[k,x,y,z]=b;
  if(k==='h'){cur=c.sec('p'+(++ns),x);P.push(cur)}
  else if(k==='p')put(h('p',x));
  else if(k==='n')put(h('div.box',h('p',x)));
  else if(k==='f'){const e=h('dl.fa',x.flatMap(([a,d])=>[h('dt',a),h('dd',d)]));put(y?h('div',h('h3',y),e):e)}
  else if(k==='l')put(c.log(x,y));
  else if(k==='q'){fields.push(x);put(c.ask(x,y,z))}
  else if(k==='live'){const L=root.TASKLIVE[x](c);live.push(L);fields.push(...L.fields);L.parts.forEach(put)}
  else if(k==='s'){cur=null;put(h('div.src',h('h3','Джерела'),h('ul',x.map(([a,u])=>h('li',h('a',{href:u,target:'_blank',rel:'noopener'},a))))))}}
 const sm=h('small'),note=h('p.note',{role:'status'}),links=P.filter(e=>e.id).map(e=>h('li',h('a',{href:'#'+e.id},e.dataset.t)));
 function nav(){const[a,b]=count();sm.textContent='заповнено '+a+' з '+b;note.textContent=''}
 function proto(){
  if(t.vars&&!v)return ask();const d=new Date(),[a,b]=count(),o=['ТБЗЗ · Завдання до лекції',t.t,t.lec];if(t.vars)o.push('Варіант '+V);o.push('Збережено: '+K.pad(d.getDate())+'.'+K.pad(d.getMonth()+1)+'.'+d.getFullYear()+' '+K.pad(d.getHours())+':'+K.pad(d.getMinutes()),'Заповнено полів: '+a+' з '+b,'');
  let own=false;for(const L of live){const x=L.lines();if(x.length)o.push(...x,'');own=own||L.own}
  if(!own)ask1.forEach(([k,q],i)=>o.push((i+1)+'. '+q,'  '+(String(c.get(k)).trim().replace(/\n/g,'\r\n  ')||'–'),''));
  o.push('Дані навчальні. Відповіді з поясненнями перевіряє викладач.','');save();c.file('TBZZ_'+t.id+(t.vars?'_V'+V:'')+'.txt',o.join('\r\n'),'text/plain');
  note.textContent=a===b?'Протокол збережено. Подайте файл у ВНС, якщо цього просить викладач.':'Протокол збережено, але порожніх полів: '+(b-a)+'.'}
 const wipe=()=>{const D=h('dialog',{'aria-label':'Очистити відповіді'},h('div.dlg',h('h2','Очистити відповіді?'),h('p','Відповіді цього завдання зникнуть із браузера. Збережені файли протоколів залишаться.'),h('div.acts',h('button.btn',{type:'button',onclick:()=>{try{localStorage.removeItem(key)}catch{}location.reload()}},'Очистити'),h('button.btn.alt',{type:'button',onclick:()=>D.close()},'Скасувати'))));D.addEventListener('close',()=>D.remove());document.body.append(D);D.showModal()};
 const more=()=>h('p.more',h('a',{href:url('guide','lab='+t.lab)+'#prep'},'Теорія до ЛР '+t.lab),h('a',{href:url('tasks')},'Усі завдання'),h('button.txt',{type:'button',onclick:wipe},'Очистити відповіді'));
 const dl=()=>h('button.btn.dl',{type:'button',onclick:proto},'Завантажити протокол'),top=dl();top.append(sm);
 app.append(bar,h('main.pg',h('aside.toc',top,note,h('ul',links),more()),
  h('article.tx',h('h1',t.t),h('p.le',t.lec+' · '+t.min+' хв'),h('p',t.lead),...P,h('div.fin',dl(),more()))));nav();
 /* розділ, який зараз читають */
 const mk=()=>{let k=0;const S=P.filter(e=>e.id);S.forEach((e,i)=>{if(e.getBoundingClientRect().top<170)k=i});links.forEach((l,i)=>i===k?l.firstChild.setAttribute('aria-current','true'):l.firstChild.removeAttribute('aria-current'))};addEventListener('scroll',mk,{passive:true});mk();
 if(t.vars&&!v)ask();if(location.hash)setTimeout(()=>{const e=document.getElementById(location.hash.slice(1));e&&e.scrollIntoView()});
 root.TASKAPP={c,proto,get st(){return st}}}
document.documentElement.dataset.ready='1';
})(window);
