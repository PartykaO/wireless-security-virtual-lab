/* Головна сторінка: спектр курсу, стан робіт, уміння, пошук, перенесення роботи. */
(function(root){
'use strict';
const K=root.K,CAT=root.CAT,CORE=root.CORE,{$,$$,h}=K,C=K.C;
const SHORT=['Радіоканал','Wi-Fi','IoT','Стільниковий','Спектр','Моніторинг','БпЛА','Платформа','ГНСС','Аудит'],EMPTY={rows:[],ans:{}};
let v=0,R=[],nx=0,rig=null,cur=1;
const prog=()=>{try{return JSON.parse(localStorage.getItem('tbzz.lab.progress.v1')||'{}')||{}}catch{return {}}};
function load(){
 v=CAT.variant();const P=prog();
 R=CAT.L.map(L=>{let s=v?CAT.read(L.n,v):null,it;try{it=CORE.items(L.n,v||1,s||EMPTY)}catch{s=null;it=CORE.items(L.n,v||1,EMPTY)}
  const t=CORE.total(it),sk={};for(const k in CAT.SK){const q=it.filter(x=>x.k===k);sk[k]=[s?q.filter(x=>x.ok===true).length:0,q.length]}
  return{L,s,ok:s?t.ok:0,all:t.all,p:s?t.ok/t.all:0,min:s?Math.round((s.spent||0)/60):0,step:s&&s.step,steps:CAT.PH.map(([id])=>!!s&&CORE.stepDone(it,id)),sk,saved:!!(P[L.n]&&P[L.n][1]),sent:!!(P[L.n]&&P[L.n][2])}});
 const g=R.find(r=>r.p>0&&r.p<1)||R.find(r=>r.p===0);nx=g?g.L.n:0;paint()}
/* варіант додається до кожного посилання, щоб усі тренажери відкрилися з тими самими даними */
const addr=(p,n)=>{if(!v)return p;const [a,b]=p.split('#'),[f,q]=a.split('?'),u=new URLSearchParams(q||''),old=/index\.html$/.test(f);u.set(old?'case':'v',String(n===10&&!/stand\.html$|guide\.html$/.test(f)?(v-1)%30+1:v));return f+'?'+u+(b?'#'+b:'')};
function paint(){
 $$('a[data-p]').forEach(a=>a.setAttribute('href',addr(a.dataset.p,+a.dataset.n)));
 R.forEach(r=>{const e=$('#lab'+r.L.n);e.classList.toggle('next',r.L.n===nx);e.classList.toggle('full',r.p===1);[...$('.ph',e).children].forEach((i,k)=>i.className=r.steps[k]?'on':r.p>0&&r.p<1&&r.step===CAT.PH[k][0]?'now':'');
  $('.st b',e).textContent=r.sent?'подано у ВНС':r.p===1?(r.saved?'протокол збережено':'виконано'):r.p>0?Math.round(r.p*100)+' %, '+r.min+' хв':'30 хв';$('.ln .btn',e).textContent=r.p>0&&r.p<1?'Продовжити':'Відкрити';$('[data-sent]',e).checked=r.sent});
 $('#skills').replaceChildren(...R.map(r=>h('tr',h('th',{scope:'row'},h('a',{href:addr('./stand.html?lab='+r.L.n,r.L.n)},h('span',String(r.L.n)),h('i.l',r.L.t),h('i.s',SHORT[r.L.n-1]))),...Object.keys(CAT.SK).map(k=>{const [a,b]=r.sk[k];return h('td',a?String(a):h('small',String(a)),h('small',' з '+b),h('i',{style:'--p:'+100*a/b+'%'}))}))));
 const ok=R.reduce((a,r)=>a+r.ok,0),all=R.reduce((a,r)=>a+r.all,0),m=R.reduce((a,r)=>a+r.min,0),full=R.filter(r=>r.p===1).length;
 $('#totals').replaceChildren(...[['Завершено робіт',full+' з 10'],['Виконано пунктів',ok+' з '+all],['Час на стенді',m>=60?Math.floor(m/60)+' год '+m%60+' хв':m+' хв'],['Подано у ВНС',R.filter(r=>r.sent).length+' з 10']].map(([a,b])=>h('div',h('dt',a),h('dd',b))));
 $('#variant').textContent=v?'Варіант '+v:'Вказати варіант';if(rig){rig.refresh();rig.redraw()}search()}

/* ---------- спектр курсу ---------- */
const noise=new Float32Array(1400);let A=null;
const lobe=u=>{const q=1+(u/.13)**2;return 1/(q*q)};
function draw(c,w,H){
 const small=w<560,r=R[cur-1],m=small?12:20;if(!r)return;const big=small?29:38;let x=m;
 const put=(l,s,col)=>{const a=K.text(c,l,x,small?20:23,{size:small?15:16,color:C.dim}),b=K.text(c,s,x,(small?21:24)+big,{size:big,w:700,color:col});x+=Math.max(a,b)+(small?16:36)};
 if(small){K.text(c,r.L.t,m,28,{size:25,w:700,color:'#fff'});K.text(c,'ЛР '+cur+(r.p?', виконано '+Math.round(r.p*100)+' %, '+r.min+' хв':', 30 хвилин'),m,50,{size:18,w:600,color:C.ch1})}
 else{put('Робота','ЛР '+cur,C.ch1);put('Назва',r.L.t,'#fff');put('Виконано',Math.round(r.p*100)+' %',r.p===1?C.ch4:'#fff');if(w>820)put('Час',r.min+' з 30 хв','#fff')}
 const y0=small?66:88,yb=H-(small?34:58);A={x:small?36:52,y:y0,w:0,h:yb-y0};A.w=w-A.x-(small?8:18);const Y=q=>A.y+A.h-q*A.h*.9,sp=A.w/10,X=i=>A.x+(i-.5)*sp;
 for(const q of[0,.5,1]){K.line(c,A.x,Y(q),A.x+A.w,Y(q),q?C.grid:C.grid2);K.text(c,q*100+(q===1&&!small?' %':''),A.x-7,Y(q)+5,{align:'right',size:15})}
 c.fillStyle='#ffffff12';c.fillRect(X(cur)-sp/2,A.y,sp,A.h);
 /* пунктир – повне виконання, суцільна лінія – зроблено */
 const n=Math.round(A.w/(small?1.2:1.5));c.setLineDash([3,4]);c.strokeStyle='#7d8993';c.lineWidth=1.3;for(let i=1;i<=10;i++){c.beginPath();for(let k=-40;k<=40;k++){const u=k/80,y=Y(lobe(u));k===-40?c.moveTo(X(i)+u*sp,y):c.lineTo(X(i)+u*sp,y)}c.stroke()}c.setLineDash([]);
 const val=i=>{const f=(i/n)*10,k=K.clamp(Math.floor(f),0,9),u=f-k-.5,p=R[k].p;return[Math.max(.012+Math.abs(noise[i%1400])*.022,p*lobe(u)*(1+noise[(i*7)%1400]*.012)),k]};
 for(let k=0;k<10;k++){const col=R[k].p===1?C.ch4:C.ch1,a=Math.round(k*n/10),b=Math.round((k+1)*n/10);c.beginPath();for(let i=a;i<=b;i++){const y=Y(val(Math.min(i,n))[0]);i===a?c.moveTo(A.x+i/n*A.w,y):c.lineTo(A.x+i/n*A.w,y)}c.strokeStyle=col;c.lineWidth=2.2;c.lineJoin='round';c.stroke();if(R[k].p>0){c.lineTo(A.x+b/n*A.w,Y(0));c.lineTo(A.x+a/n*A.w,Y(0));c.closePath();c.globalAlpha=.2;c.fillStyle=col;c.fill();c.globalAlpha=1}}
 /* маркер вибраної роботи */
 const my=Y(Math.max(r.p,.03))-6,s=small?8:10;c.beginPath();c.moveTo(X(cur),my);c.lineTo(X(cur)-s,my-s*1.5);c.lineTo(X(cur)+s,my-s*1.5);c.closePath();c.fillStyle='#fff';c.fill();
 if(nx&&!small){const on=nx===cur;K.text(c,R[nx-1].p>0?'продовжити':nx===1?'почати тут':'наступна',X(nx),on?my-s*1.5-7:Y(.03)-12,{align:'center',size:17,w:600,color:C.ch1,halo:4})}
 for(let i=1;i<=10;i++){const on=i===cur;K.text(c,String(i),X(i),yb+(small?24:25),{align:'center',size:small?21:25,w:700,color:on?C.ch1:R[i-1].p===1?C.ch4:'#fff'});if(!small)K.text(c,SHORT[i-1],X(i),yb+46,{align:'center',size:w>1000?17:15,color:on?C.ch1:C.text})}
 rig&&rig.say('ЛР '+cur+'. '+r.L.t+', виконано '+Math.round(r.p*100)+' відсотків')}
const roll=()=>{for(let i=0;i<1400;i++)noise[i]=Math.random()*2-1};roll();
function open(n){if(!v)return variantDialog(n);location.href=addr('./stand.html?lab='+n,n)}
function mount(){
 let t0=0;const host=$('#spectrum');
 rig=new K.Rig(host,{title:'Спектр курсу',sim:'Висота піка – скільки виконано',aria:'Десять піків, по одному на лабораторну роботу. Висота показує виконання.',nowheel:true,draw:(c,w,H,t)=>{if(t-t0>180){t0=t;roll()}draw(c,w,H)},
  keys:[{id:'lab',label:'Робота',val:()=>cur+' з 10',param:{name:'Вибрана робота',min:1,max:10,step:1,big:3,unit:'',d:0,get:()=>cur,set:x=>cur=x}},{id:'next',label:'Наступна',val:()=>nx?'ЛР '+nx:'усе готово',off:()=>!nx||nx===cur,press:()=>{cur=nx}},{id:'var',label:'Варіант',val:()=>v?String(v):'вказати',press:()=>variantDialog()}],
  record:{label:'Відкрити',small:'ЛР 1',fn:()=>open(cur)},
  state:q=>{const r=R[cur-1];if(!r)return;q.rec.firstChild.textContent=r.p>0&&r.p<1?'Продовжити':'Відкрити';q.rec.lastChild.textContent='ЛР '+cur+' · R';q.pn.textContent=r.L.t}});
 $('.screen',host).setAttribute('aria-label','Спектр курсу. Стрілки ліворуч і праворуч вибирають роботу, клавіша R відкриває її.');
 let was=0;K.pointer(rig.canvas,{down:x=>{if(!A||x<A.x-20)return false;was=cur;const n=K.clamp(Math.floor((x-A.x)/A.w*10)+1,1,10);if(n===was)return{same:true};cur=n;rig.refresh();rig.redraw();return{}},up:(x,y,o)=>{if(o&&o.same)open(cur)},hover:()=>'pointer'});
 rig.play(6)}

/* ---------- пошук ---------- */
const norm=t=>t.toLocaleLowerCase('uk').replace(/[‐‑–—\s\-’'ʼ]/g,'');
function search(){
 const q=norm($('#q').value),only=$('#only').checked;let a=0,b=0;
 R.forEach(r=>{const e=$('#lab'+r.L.n),ok=(!q||norm(e.dataset.s+' '+r.L.t+' '+r.L.q+' ЛР '+r.L.n).includes(q))&&(!only||r.p<1);e.hidden=!ok;if(ok)a++});
 const T=$$('#practice li');T.forEach(e=>{const ok=!q||norm(e.textContent).includes(q);e.hidden=!ok;if(ok)b++});
 $$('#practice h3').forEach(e=>e.parentElement.hidden=!!q&&![...e.parentElement.querySelectorAll('li')].some(x=>!x.hidden));
 $('#found').textContent=q?(a||b?'Знайдено: '+a+' '+K.plural(a,'робота','роботи','робіт')+', '+b+' '+K.plural(b,'тренажер','тренажери','тренажерів')+' у розділі «Додатково».':'Нічого не знайдено. Спробуйте інше слово.'):only&&!a?'Незавершених робіт немає.':''}
$('#q').oninput=search;$('#only').onchange=search;
addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea,select')&&!$('dialog[open]')){e.preventDefault();$('#q').focus()}});

/* ---------- деталі, позначка, варіант ---------- */
const expand=(e,on)=>{const b=$('.mo',e);b.setAttribute('aria-expanded',on);b.textContent=on?'Згорнути':'Деталі';$('.ex',e).hidden=!on};
$$('.lab').forEach(e=>{$('.mo',e).onclick=()=>expand(e,$('.ex',e).hidden);$('[data-sent]',e).onchange=x=>{const p=prog(),n=x.target.dataset.sent,a=Array.isArray(p[n])?p[n]:[false,false,false];a[2]=x.target.checked;p[n]=a;try{localStorage.setItem('tbzz.lab.progress.v1',JSON.stringify(p))}catch{}load()}});
function dlg(title,...kids){const D=h('dialog',{'aria-label':title},h('div.dlg',h('button.x',{type:'button','aria-label':'Закрити',onclick:()=>D.close()},K.icon('no')),h('h2',title),...kids));D.addEventListener('close',()=>D.remove());D.addEventListener('click',e=>{if(e.target===D)D.close()});document.body.append(D);D.showModal();return D}
function variantDialog(go){
 const i=h('input',{type:'text',inputmode:'numeric',id:'vv',value:v?String(v):'',autocomplete:'off',placeholder:'1–99'}),m=h('p.fb.no',{role:'alert',hidden:true});
 const set=()=>{const x=+i.value.trim();if(!(Number.isInteger(x)&&x>=1&&x<=99)){m.hidden=false;m.textContent='Введіть число від 1 до 99.';i.focus();return}CAT.setVariant(x);D.close();load();if(go)open(go)};
 const D=dlg('Ваш варіант',h('p','Номер дає викладач. Він однаковий для всіх десяти робіт: за ним створюються ваші дані. Для знайомства із сайтом підійде будь-яке число від 1 до 99.'),h('div.q',h('label',{for:'vv'},'Варіант від 1 до 99'),h('div.in',i,h('button.btn',{type:'button',onclick:set},go?'Відкрити ЛР '+go:'Зберегти')),m));i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();set()}};i.focus();i.select()}
$('#variant').onclick=()=>variantDialog();
const th=$('#theme'),icon=()=>th.replaceChildren(K.icon(document.documentElement.dataset.theme==='dark'?'sun':'moon'));icon();th.onclick=()=>{CAT.setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');icon()};

/* ---------- перенесення роботи між комп’ютерами ---------- */
const mine=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('tbzz.')&&k!=='tbzz.theme'&&k!=='tbzz.lang')o[k]=localStorage.getItem(k)}return o};
const note=(t,bad)=>{const e=$('#note');e.textContent=t;e.style.color=bad?'var(--bad)':''};
$('#save').onclick=()=>{let o;try{o=mine()}catch{return note('Браузер не дає доступу до сховища.',true)}const d=new Date(),name='TBZZ-robota'+(v?'-V'+v:'')+'-'+d.getFullYear()+K.pad(d.getMonth()+1)+K.pad(d.getDate())+'.json',a=h('a',{download:name,href:URL.createObjectURL(new Blob([JSON.stringify({type:'tbzz-work',version:1,saved:d.toISOString(),data:o},null,1)],{type:'application/json'}))});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);note('Файл '+name+' збережено.')};
$('#open').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o;try{if(f.size>8e6)throw 0;o=JSON.parse(await f.text());if(o.type!=='tbzz-work'||typeof o.data!=='object'||!o.data)throw 0}catch{return note('Це не файл роботи ТБЗЗ. Потрібен файл, збережений кнопкою «Зберегти мою роботу».',true)}
 const E=Object.entries(o.data).filter(([k,x])=>/^tbzz\.[\w.\-]+$/.test(k)&&typeof x==='string'),n=E.filter(([k])=>k.startsWith('tbzz.stand.')).length,have=Object.keys(mine()).filter(k=>o.data[k]!=null&&localStorage.getItem(k)!==o.data[k]).length;if(!E.length)return note('У файлі немає збережених робіт.',true);
 if(have&&!confirm('У цьому браузері вже є інші відповіді до тих самих робіт. Замінити їх даними з файлу?'))return;try{for(const [k,x] of E)localStorage.setItem(k,x);load();note('Роботу відкрито: '+n+' '+K.plural(n,'лабораторна','лабораторні','лабораторних')+'.')}catch{note('Не вистачило місця у сховищі браузера.',true)}};
$('#wipe').onclick=()=>{const k=Object.keys(mine());if(!k.length)return note('Збережених робіт у цьому браузері немає.');if(!confirm('Прибрати з цього браузера всі відповіді, журнали й позначки ТБЗЗ? Якщо вони потрібні, спершу збережіть файл.'))return;k.forEach(x=>localStorage.removeItem(x));cur=1;load();note('Роботи прибрано з цього браузера.')};

/* ---------- розділи ---------- */
const nav=$$('.nav a'),io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){nav.forEach(a=>a.getAttribute('href')==='#'+e.target.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));const on=$('.nav [aria-current]');if(on&&innerWidth<=860)on.parentElement.scrollTo({left:on.offsetLeft-60})}},{rootMargin:'-35% 0px -60% 0px'});$$('main>section').forEach(s=>io.observe(s));
const hash=()=>{const m=/^#lab(10|[1-9])$/.exec(location.hash);if(m){const e=$('#lab'+m[1]);expand(e,true);cur=+m[1];if(rig){rig.refresh();rig.redraw()}setTimeout(()=>e.scrollIntoView({block:'start'}),60)}};
load();cur=nx||1;mount();load();hash();
addEventListener('hashchange',hash);addEventListener('storage',load);addEventListener('pageshow',e=>{if(e.persisted)load()});document.documentElement.dataset.ready='1';
})(window);
