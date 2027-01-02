/* Оболонка стенда: кроки, перевірка, підказки, журнал, протокол, показ приладу. */
(function(root){
'use strict';
const K=root.K,h=K.h,$=K.$,CAT=root.CAT,CORE=root.CORE;
const Q=new URLSearchParams(location.search),n=K.clamp(parseInt(Q.get('lab'),10)||1,1,10),C=CAT.L[n-1];
/* стенд може працювати у вікні віртуального ПК: номер варіанта тоді змінює робочий стіл, а в згорнутому вікні час не йде */
const hiddenWin=()=>!!window.frameElement?.closest('.window:not(.live),.window[hidden]');
const inDesk=x=>{if(window.parent===window||!window.frameElement?.closest('#windows'))return false;window.parent.postMessage({type:'tbzz:variant',value:x},location.origin);document.querySelector('dialog[open]')?.close();return true};
let v=parseInt(Q.get('v'),10);if(!(v>=1&&v<=99))v=CAT.variant();
const L=root.LABS[n];
let d,S,rig,it=[],api,demo=false;
const fresh=()=>({v,t0:new Date().toISOString(),t1:null,spent:0,step:'predict',ans:{},rows:[],tries:{},hints:{},shown:{},bad:{},saved:false,seq:0});
const save=()=>{if(demo)return;try{localStorage.setItem(CAT.key(n,v),JSON.stringify(S));syncProgress()}catch{warn()}};
let warned=false;const warn=()=>{if(!warned){warned=true;rig&&rig.toast('Браузер не зберігає чернетку. Збережіть протокол, перш ніж закривати вкладку.')}};
/* позначки кабінету: дослід виконано, протокол збережено */
function syncProgress(){try{const k='tbzz.lab.progress.v1',p=JSON.parse(localStorage.getItem(k)||'{}')||{},a=Array.isArray(p[n])?p[n]:[false,false,false];const all=it.length&&it.every(x=>x.ok===true);if(all)a[0]=true;if(S.saved)a[1]=true;p[n]=a;localStorage.setItem(k,JSON.stringify(p))}catch{}}
const st=()=>L.steps[S.step];
const name=id=>CAT.PH.find(x=>x[0]===id)[1];
const T=x=>typeof x==='function'?x(d,S):x;
const el={};

/* ---------- верхня панель ---------- */
function bar(){
 el.phases=h('ol.phases',{'aria-label':'Етапи роботи'},CAT.PH.map(([id,nm])=>h('li',{'data-p':id},h('button',{type:'button',onclick:()=>go(id)},h('span.m',{'aria-hidden':'true'}),nm,h('span.sr')))));
 el.pop=h('nav.pop',{hidden:true,'aria-label':'Усі роботи'});
 el.whichB=h('button',{type:'button','aria-expanded':'false',onclick:()=>pop(el.pop.hidden)},h('b',h('i','ЛР '+n),C.t),K.icon('down'));
 el.time=h('span.chip.time',{title:'Час роботи з 30 запланованих хвилин'});
 el.v=h('button.v',{type:'button',title:'Змінити варіант',onclick:variantDialog});
 el.th=h('button.th',{type:'button','aria-label':'Змінити тему: світла або темна',onclick:()=>{CAT.setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');theme()}});
 const theme=()=>el.th.replaceChildren(K.icon(document.documentElement.dataset.theme==='dark'?'sun':'moon'));theme();
 return h('header.bar',h('a.home',{href:'./labs.html#lab'+n,'aria-label':'До курсу ТБЗЗ',title:'До курсу ТБЗЗ'},K.svg('0 0 68 60','<path d="M3 48h11l5-9 5 9h6l9-41 10 41h5l4-13 5 13h3" fill="none" stroke="#ffd60a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M3 57h62" stroke="#6c7882" stroke-width="3"/>')),
  h('div.which',el.whichB,el.pop),el.phases,h('div.side',el.time,el.v,el.th,h('button',{type:'button','aria-label':'Довідка',onclick:help},K.icon('help'))))}
function pop(open){el.pop.hidden=!open;el.whichB.setAttribute('aria-expanded',open);
 if(open){el.pop.replaceChildren(...CAT.L.map(x=>{const s=v?CAT.read(x.n,v):null;let p='';if(s&&root.LABS[x.n])try{const t=CORE.total(CORE.items(x.n,v,s));p=Math.round(100*t.ok/t.all)+' %'}catch{}else if(s)p='розпочато';return h('a',{href:'?lab='+x.n+(v?'&v='+v:''),...(x.n===n?{'aria-current':'page'}:{})},h('span.num',String(x.n)),h('span',x.t),h('span',p))}));$('a[aria-current]',el.pop).focus()}}
document.addEventListener('pointerdown',e=>{if(el.pop&&!el.pop.hidden&&!e.target.closest('.which'))pop(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el.pop&&!el.pop.hidden){pop(false);el.whichB.focus()}});

/* ---------- кроки ---------- */
function calc(){it=CORE.items(n,v,S)}
const mine=()=>it.filter(x=>x.s===S.step);
const done=id=>CORE.stepDone(it,id);
function go(id,focus=true){S.step=id;save();paint();if(L.enter)L.enter(id,api);rig.refresh();rig.redraw();if(focus){el.task.scrollTop=0;if(innerWidth<=860)el.brief.scrollIntoView({block:'start'});el.h1.focus({preventScroll:true})}}
function next(){const i=CAT.PH.findIndex(x=>x[0]===S.step);if(i<CAT.PH.length-1)go(CAT.PH[i+1][0])}
function paintPhases(){for(const li of el.phases.children){const id=li.dataset.p,ok=done(id),b=li.firstChild;li.className=ok?'done':'';if(id===S.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');const m=b.firstChild;m.replaceChildren(ok?K.svg('0 0 24 24','<path d="M5 12.5l4.6 4.6L19.5 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'):String(CAT.PH.findIndex(x=>x[0]===id)+1));b.lastChild.textContent=ok?', виконано':''}}
function paint(){
 calc();paintPhases();el.app.dataset.step=S.step;const s=st();
 el.h1=h('h1',{tabindex:'-1'},T(s.title));el.brief.replaceChildren(el.h1);el.brief.insertAdjacentHTML('beforeend',T(s.text)||'');
 if(['analyse','defend','conclude'].includes(S.step)&&!done('measure'))el.brief.append(h('div.box.todo',h('b','Вимір ще не завершено'),h('p','Відповіді на цьому кроці спираються на записи з журналу.'),h('button.txt',{type:'button',onclick:()=>go('measure')},'До виміру')));
 el.work.replaceChildren();el.qs={};
 const free=mine().filter(x=>!CORE.inputs(s,d,S).some(q=>q.id===x.id));el.list=free.length?h('ul.list'):null;if(el.list)el.work.append(el.list);
 for(const q of CORE.inputs(s,d,S))el.work.append(field(q));
 el.acts=h('div.acts');el.extra=h('div');el.work.append(el.acts,el.extra);
 for(const x of mine()){const w=el.qs[x.id],b=S.bad[x.id];if(w&&b===(x.ok!==true))mark(w,x)}
 state();rows()}
function field(q){
 const w=h('div.q',{'data-q':q.id}),lab=T(q.label),note=q.note?h('p.note',{html:T(q.note)}):null,a=S.ans[q.id];let body;
 /* довідкова таблиця просто над запитанням, щоб на телефоні не гортати до неї вгору */if(q.pre)w.insertAdjacentHTML('beforeend',T(q.pre));
 const set=x=>{S.ans[q.id]=x;delete S.bad[q.id];w.classList.remove('wrong','good');$('.fb',w)?.remove();touch();calc();save();paintPhases();meter();if(L.change)L.change(q.id,api)};
 if(q.type==='pick'||q.type==='multi'){const multi=q.type==='multi',opts=T(q.opts);body=h('fieldset',h('legend',{html:lab}),note,opts.map(([val,t])=>h('label.opt',h('input',{type:multi?'checkbox':'radio',name:'q-'+q.id,value:String(val),checked:multi?(a||[]).includes(val):a===val,onchange:e=>{if(multi){const c=new Set(S.ans[q.id]||[]);e.target.checked?c.add(val):c.delete(val);set(opts.map(o=>o[0]).filter(x=>c.has(x)))}else set(val)}}),h('span',{html:t}))));w.append(body)}
 else if(q.type==='sel'){const s=h('select',{id:'f-'+q.id},h('option',{value:''},'Оберіть'),T(q.opts).map(([val,t])=>h('option',{value:String(val)},t)));s.value=a??'';s.onchange=()=>set(s.value);w.append(h('label',{for:'f-'+q.id,html:lab}),...(note?[note]:[]),s)}
 else if(q.type==='range'){const o=h('output'),r=h('input',{type:'range',id:'f-'+q.id,min:q.min,max:q.max,step:q.step,value:String(a??q.start??q.min)});const p=()=>o.textContent=(a==null&&S.ans[q.id]==null?'?':K.fmt(+r.value,q.d||0)+(q.unit?' '+q.unit:''));r.oninput=()=>{set(+r.value);p()};p();w.append(h('label',{for:'f-'+q.id,html:lab}),...(note?[note]:[]),h('div.rng',r,o))}
 else if(q.type==='area'){const t=h('textarea',{id:'f-'+q.id,placeholder:q.ph||'',rows:'5'});t.value=a||'';t.oninput=()=>set(t.value);w.append(h('label',{for:'f-'+q.id,html:lab}),...(note?[note]:[]));const ev=[...new Set(L.evidence(v,S,d).filter(Boolean))].slice(0,10);if(ev.length)w.append(h('div.chips',{role:'group','aria-label':'Вставити виміряне значення'},ev.map(x=>h('button',{type:'button',onclick:()=>{const i=t.selectionStart??t.value.length;t.setRangeText(x,i,t.selectionEnd??i,'end');t.focus();set(t.value)}},x))));w.append(t)}
 else{if(!q.text)w.dataset.num='1';const i=h('input',{type:'text',id:'f-'+q.id,inputmode:q.text?'text':'decimal',autocomplete:'off',spellcheck:'false',placeholder:q.ph||''});i.value=a??'';i.oninput=()=>set(i.value);i.onkeydown=e=>{if(e.key==='Enter')check()};w.append(h('label',{for:'f-'+q.id,html:lab}),...(note?[note]:[]),h('div.in',i,/* цифрова клавіатура iPhone не має мінуса */q.neg?h('button.pm',{type:'button','aria-label':'Змінити знак числа',onclick:()=>{const t=i.value.trim();i.value=/^[-−–]/.test(t)?t.replace(/^[-−–]\s*/,''):'−'+t;set(i.value);i.focus()}},'±'):null,h('span',q.unit||'')))}
 return el.qs[q.id]=w}
const fb=(ok,t)=>h('p.fb'+(ok?'.ok':'.no'),K.icon(ok?'ok':'no'),h('span',t));
function mark(w,x){w.classList.toggle('good',x.ok===true);w.classList.toggle('wrong',x.ok!==true);$('.fb',w)?.remove();if(x.ok!==true)w.append(fb(false,x.ok===null?'Ще немає відповіді.':w.dataset.num&&!Number.isFinite(K.num(S.ans[x.id]))?'Тут потрібне число, наприклад 12,5.':x.say||'Перевірте ще раз.'));else if(x.good)w.append(fb(true,x.good))}
function verdicts(){for(const x of mine()){const w=el.qs[x.id];if(w)mark(w,x)}}
function check(){
 touch();calc();const m=mine(),all=m.every(x=>x.ok===true);
 if(S.step==='predict'){if(!all){verdicts();return}go('measure');return}
 if(!all){S.tries[S.step]=(S.tries[S.step]||0)+1}
 for(const x of m)S.bad[x.id]=x.ok!==true;
 verdicts();state();save();
 if(all){finishCheck();$('.box.after',el.extra)?.scrollIntoView({block:'nearest'})}else $('.wrong input,.wrong textarea',el.work)?.focus()}
function finishCheck(){if(it.every(x=>x.ok===true)&&!S.t1){S.t1=new Date().toISOString();save();setTimeout(finish,350)}}
function state(){
 const s=st(),m=mine(),ok=m.every(x=>x.ok===true),id=S.step,hints=T(s.hints)||[],hi=S.hints[id]||0,tr=S.tries[id]||0;
 el.acts.replaceChildren();el.extra.replaceChildren();
 if(el.list)checklist();
 const pas=id==='predict'||id==='measure';
 if(id==='predict')el.acts.append(h('button.btn',{type:'button',onclick:check},ok?'Далі: Вимір':'Записати прогноз'));
 else if(ok&&(pas||m.every(x=>S.bad[x.id]===false)))el.acts.append(id==='conclude'?h('button.btn',{type:'button',onclick:finish},'Відкрити протокол'):h('button.btn',{type:'button',onclick:next},'Далі: '+CAT.PH[CAT.PH.findIndex(x=>x[0]===id)+1][1]));
 else if(!pas)el.acts.append(h('button.btn',{type:'button',onclick:check},'Перевірити'));
 if(!ok&&id!=='predict'){
  if(hi<hints.length)el.acts.append(h('button.txt',{type:'button',onclick:()=>{S.hints[id]=hi+1;save();state()}},hi?'Ще підказка':'Підказка'));
  if(s.where)el.acts.append(h('button.txt',{type:'button',onclick:()=>{[].concat(T(s.where)).forEach((w,i)=>setTimeout(()=>rig.hint(w),i*900))}},'Де це на приладі?'));
  if((tr>=2||hi>=hints.length&&hi>0)&&!S.shown[id])el.acts.append(h('button.txt',{type:'button',onclick:()=>{S.shown[id]=true;save();state()}},'Показати розв’язання'))}
 if(hi)el.extra.append(h('div.box',h('b',hi>1?'Підказки':'Підказка'),hints.slice(0,hi).map(t=>h('p',{html:t}))));
 if(S.shown[id]&&!ok){const w=m.filter(x=>x.ok!==true&&x.want);el.extra.append(h('div.box',h('b','Розв’язання для вашого варіанта'),...(s.solution?[h('p',{html:T(s.solution)})]:[]),...w.map(x=>h('p',x.name+': ',h('b.in2',{style:'display:inline'},x.want))),h('p','Повторіть це на приладі та внесіть відповідь самостійно.')))}
 if(ok&&s.after&&(pas?true:m.every(x=>S.bad[x.id]===false)))el.extra.append(h('div.box.after',{html:T(s.after)}));
 meter()}
function checklist(){el.list.replaceChildren(...mine().filter(x=>!el.qs[x.id]).map(x=>h('li'+(x.ok===true?'.ok':x.ok===false?'.no':''),h('span.s',x.ok===true?K.icon('ok'):x.ok===false?K.icon('no'):null),h('span',x.name,x.ok===false?h('small',x.say):x.note?h('small',x.note):null))))}

/* ---------- журнал ---------- */
function rows(fresh){
 el.rows.replaceChildren(...S.rows.map((r,i)=>{const x=L.row(r,d);return h('div.row'+(fresh&&i===S.rows.length-1?'.new':''),h('div',h('div.t',(i+1)+'. '+x.t),h('div.d',{html:x.h||K.esc(x.d)})),h('button',{type:'button','aria-label':'Вилучити запис '+(i+1),onclick:()=>{S.rows.splice(i,1);after(false)}},K.icon('bin')))}));
 el.rows.hidden=!S.rows.length;el.empty.hidden=!!S.rows.length;el.cnt.textContent=S.rows.length?S.rows.length+' '+K.plural(S.rows.length,'запис','записи','записів'):'';
 /* журнал гортаємо всередині себе: на телефоні сторінка не має тікати від приладу після кожного запису */
 if(fresh&&el.rows.lastChild&&!phone()){const a=el.rows.lastChild.getBoundingClientRect(),b=el.log.getBoundingClientRect(),m=el.track.parentElement.getBoundingClientRect(),low=Math.min(b.bottom,m.top>b.top+90?m.top:b.bottom);if(a.bottom>low)el.log.scrollTop+=a.bottom-low+4;else if(a.top<b.top)el.log.scrollTop-=b.top-a.top+4}}
const phone=()=>innerWidth<=860;
/* was береться до зміни журналу: calc() ще не перерахував пункти */
function after(f,note){touch();const was=S.step==='measure'&&done('measure');calc();save();rows(f);paintPhases();state();if(S.step==='measure'&&!was&&done('measure'))rig.toast('Усі виміри є. Переходьте до аналізу.');else if(note)rig.toast(note);if(f){rig.live.textContent='Записано: '+L.row(S.rows[S.rows.length-1],d).d;if(phone())rig.done('Записано, у журналі '+S.rows.length)}rig.refresh();rig.redraw()}
/* note – коротке пояснення до запису, якщо воно потрібне студентові */
function add(r,note){
 if(S.ans.guess==null||S.ans.guess===''){rig.toast('Спершу запишіть прогноз: перший крок ліворуч.');if(S.step!=='predict')go('predict',false);return false}
 if(S.rows.length>=40){rig.toast('У журналі вже 40 записів. Вилучіть зайві.');return false}
 r.i=++S.seq;S.rows.push(r);after(true,note);return true}
function meter(){const t=CORE.total(it),p=Math.round(100*t.ok/t.all);el.pct.textContent=p+' %';el.fill.style.width=p+'%';el.track.setAttribute('aria-valuenow',p);el.fin.textContent=p===100?'Протокол для ВНС':'Переглянути протокол';el.fin.className='btn'+(p===100?'':' alt')}

/* ---------- час роботи ---------- */
let lastTouch=Date.now();const touch=()=>{lastTouch=Date.now()};for(const e of['pointerdown','keydown'])addEventListener(e,touch,{passive:true});
setInterval(()=>{if(!S||demo||hiddenWin())return;if(!document.hidden&&Date.now()-lastTouch<120000&&!S.t1)S.spent+=5;clock();save()},5000);
const clock=()=>{el.time.textContent=Math.floor((S.spent||0)/60)+' / 30 хв'};

/* ---------- вікна ---------- */
function dlg(title,...kids){const D=h('dialog',{'aria-label':title},h('div.dlg',h('button.x',{type:'button','aria-label':'Закрити',onclick:()=>D.close()},K.icon('no')),h('h2',title),...kids));D.addEventListener('close',()=>D.remove());D.addEventListener('click',e=>{if(e.target===D)D.close()});document.body.append(D);D.showModal();return D}
const down=(name,text,type='text/plain')=>{const a=h('a',{download:name,href:URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:type+';charset=utf-8'}))});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)};
function finish(){
 calc();const t=CORE.total(it),full=t.ok===t.all,file='TBZZ-LR'+n+'-V'+v+'.txt',txt=CORE.text(n,v,S),human=txt.slice(0,txt.indexOf('Дані синтетичні')),nx=CAT.L[n];
 const left=[...new Set(it.filter(x=>x.ok!==true).map(x=>name(x.s)))];
 const D=dlg(full?'Роботу виконано':'Протокол: '+t.ok+' з '+t.all+' пунктів',
  h('p',full?'Час роботи: '+Math.max(1,Math.round(S.spent/60))+' хв. Завантажте один файл і подайте його у ВНС. Висновок оцінює викладач.':'Ще не завершено: '+left.join(', ')+'. Протокол можна зберегти й так, але викладач побачить незавершені пункти.'),
  h('div.acts',h('button.btn',{type:'button',onclick:()=>{down(file,'\ufeff'+txt);S.saved=true;save();note.textContent='Файл '+file+' збережено. Подайте його у ВНС.'}},'Завантажити протокол'),h('button.btn.alt',{type:'button',onclick:()=>{D.close();printout()}},'Друк або PDF'),h('button.txt',{type:'button',onclick:()=>down('TBZZ-LR'+n+'-V'+v+'.csv',CORE.csv(n,v,S),'text/csv')},'Журнал у CSV'),...(L.files?L.files(api).map(f=>h('button.txt',{type:'button',onclick:()=>down(f.name,typeof f.data==='function'?f.data():f.data,f.type)},f.label)):[])));
 const note=h('p',{role:'status'});$('.dlg',D).append(note,h('pre',human.trim()),...(full&&nx?[h('div.acts',h('a.btn.alt',{href:'?lab='+nx.n+'&v='+v},'Далі: ЛР '+nx.n+'. '+nx.t))]:[]))}
function printout(){
 $('.print')?.remove();const p=CORE.parts(n,v,S),shot=rig.shot();
 const E=h('section.print',h('h1','Лабораторна робота № '+n+'. '+C.t),h('p','ТБЗЗ · варіант '+v+' · '+CORE.when(S.t0)+' · час роботи '+Math.max(1,Math.round(S.spent/60))+' хв · виконано '+p.sum.ok+' з '+p.sum.all+' пунктів'));
 for(const x of p.P){E.append(h('h2',x.name===x.title?x.name:x.name+'. '+x.title));if(x.id==='measure'){if(p.rows.length)E.append(h('table',h('tr',h('th','№'),h('th','Умови'),h('th','Показ')),p.rows.map((r,i)=>h('tr',h('td',String(i+1)),h('td',r.t),h('td',r.d)))));if(shot)E.append(h('img',{src:shot,alt:'Екран приладу'}))}for(const y of x.q)E.append(h('p',h('b',y.q+(/[?!.:]$/.test(y.q)?' ':': ')),y.a))}
 E.append(h('p','Дані синтетичні. Для ВНС подайте файл TXT: лише його читає панель викладача.'));document.body.append(E);const im=$('img',E);const go=()=>{const t=document.title;document.title='TBZZ-LR'+n+'-V'+v;print();document.title=t;setTimeout(()=>E.remove(),1500)};im?im.decode().then(go,go):go()}
function variantDialog(){const i=h('input',{type:'text',inputmode:'numeric',id:'vv',value:v&&!demo?String(v):'',autocomplete:'off'}),m=h('p',{role:'status'});
 const set=()=>{const x=+i.value.trim();if(!(Number.isInteger(x)&&x>=1&&x<=99)){m.textContent='Введіть число від 1 до 99.';i.focus();return}if(inDesk(x))return;CAT.setVariant(x);location.search='?lab='+n+'&v='+x};
 const D=dlg('Ваш варіант',h('p','Номер дає викладач, він однаковий для всіх десяти робіт. За номером створюються ваші дані. Для знайомства із сайтом підійде будь-яке число від 1 до 99.'),h('div.q',h('label',{for:'vv'},'Варіант від 1 до 99'),h('div.in',i,h('button.btn',{type:'button',onclick:set},'Відкрити'))),m,...(v&&!demo&&(S.rows.length||Object.keys(S.ans).length)?[h('h3','Почати роботу спочатку'),h('p','Відповіді й журнал варіанта '+v+' у цьому браузері буде вилучено. Збережених файлів це не стосується.'),h('button.btn.alt',{type:'button',onclick:()=>{if(confirm('Вилучити відповіді й журнал ЛР '+n+', варіант '+v+'?')){S=fresh();save();D.close();location.reload()}}},'Очистити цю роботу')]:[]));
 i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();set()}};i.focus();i.select()}
function help(){
 const [op,oh]=C.old.split('#'),ov=n===10?(v-1)%30+1:v,old=op+'?'+(op==='index.html'?'case=':'v=')+ov+(oh?'#'+oh:'');const link=(p,t)=>h('li',h('a',{href:'./'+p},t));
 const D=dlg('Довідка до ЛР '+n,h('p',C.full+'. '+C.lec+'.'),h('h3','Що треба знати'),h('ul',L.know.map(x=>h('li',{html:x}))),
  h('h3','Як працювати з приладом'),h('ul',h('li','Клавіша праворуч від екрана вибирає параметр, жовта смужка показує активний. Ручка, кнопки «−» і «+» або стрілки на клавіатурі змінюють його значення.'),h('li','Значення можна ввести числом просто в полі біля ручки.'),h('li',n===10?'«Перевірити» або клавіша R проводить перевірку й заносить доказ у журнал. Переписувати його вручну не треба.':'«Записати» або клавіша R заносить показ у журнал. Переписувати числа вручну не треба.')),h('div.acts',h('button.btn.alt',{type:'button',onclick:()=>{D.close();coach()}},'Показати на приладі')),
  h('h3','Вигляд'),h('p',h('button.btn.alt',{type:'button',onclick:()=>{CAT.setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');el.th.replaceChildren(K.icon(document.documentElement.dataset.theme==='dark'?'sun':'moon'))}},'Світла або темна тема')),h('h3','Для поглиблення'),h('ul',link('guide.html?lab='+n+(demo?'':'&v='+v)+'#how','Покрокова інструкція зі знімками'),link('guide.html?lab='+n+(demo?'':'&v='+v)+'#prep','Теорія й розв’язані приклади'),link(old,'Додатковий тренажер до цієї роботи'),link('devices.html'+(demo?'':'?v='+v),'Робота з приладами кафедри')));
 if(window.tbzzCredits)$('.dlg',D).append(window.tbzzCredits.cloneNode(true))}

/* ---------- показ приладу ---------- */
function coach(){
 const P=[[()=>el.task,'Завдання','Кожна робота має п’ять коротких етапів. Почніть із прогнозу: він потрібен, щоб порівняти його з виміром.'],[()=>rig.scr,'Екран',T(L.about)],[()=>rig.soft,'Клавіші','Вибирають параметр або перемикають вигляд. Жовта смужка показує, що зараз керує ручка.'],[()=>rig.knob.hidden?rig.deck:rig.knob,'Ручка','Обертайте її, гортайте коліщатком або натискайте стрілки. Точне значення можна ввести поруч.'],[()=>rig.rec||rig.deck,'Записати','Заносить показ у журнал разом із налаштуваннями приладу.'],[()=>el.log,'Журнал','Тут ваші виміри та відсоток виконання. Коли все готово, звідси зберігають протокол для ВНС.']];
 let i=0;const spot=h('div.spot'),box=h('div.coach',{role:'dialog','aria-modal':'true'});document.body.append(spot,box);
 const end=()=>{spot.remove();box.remove();removeEventListener('keydown',key,true);removeEventListener('resize',show);try{localStorage.setItem('tbzz.stand.tour','1')}catch{}rig.scr.focus({preventScroll:true})};
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end()}};
 const show=()=>{const [f,t,x]=P[i],e=f();e.scrollIntoView({block:innerWidth<=860?'center':'nearest'});const r=e.getBoundingClientRect(),pad=6,top=Math.max(4,r.top-pad),bot=Math.min(innerHeight-4,r.bottom+pad),left=Math.max(4,r.left-pad),right=Math.min(innerWidth-4,r.right+pad);Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bot-top+'px'});
  box.replaceChildren(h('b',t),h('div',x),h('div.acts',h('button.txt',{type:'button',onclick:end},'Пропустити'),h('button.btn',{type:'button',onclick:()=>{if(++i<P.length)show();else end()}},i<P.length-1?'Далі':'Почати')));
  const w=box.offsetWidth,H=box.offsetHeight;let bx=right+14,by=top;if(bx+w>innerWidth-10)bx=left-w-14;if(bx<10){bx=K.clamp((left+right)/2-w/2,10,innerWidth-w-10);by=bot+14;if(by+H>innerHeight-10)by=top-H-14;if(by<10)by=innerHeight-H-12}box.style.left=bx+'px';box.style.top=K.clamp(by,10,Math.max(10,innerHeight-H-10))+'px';if(!hiddenWin())$('.btn',box).focus({preventScroll:true})};
 addEventListener('keydown',key,true);addEventListener('resize',show);show()}

/* ---------- запуск ---------- */
function start(){
 demo=!v;if(demo)v=99;else if(window===window.top)CAT.setVariant(v);d=L.make(v);const old=demo?null:CAT.read(n,v);S=old&&Array.isArray(old.rows)?CORE.loc(L,d,{...fresh(),...old}):fresh();calc();
 document.title='ЛР '+n+'. '+C.t+' · ТБЗЗ';
 el.brief=h('div.brief');el.work=h('div.work');el.task=h('section.task',{'aria-label':'Завдання'},el.brief,el.work);
 el.rows=h('div.rows');el.cnt=h('span');el.empty=h('p.empty',n===10?'Поки порожньо. Натисніть «Перевірити», і доказ з’явиться тут.':'Поки порожньо. Натисніть «Записати», і показ з’явиться тут разом із налаштуваннями приладу.');
 el.pct=h('b');el.fill=h('i');el.track=h('div.track',{role:'progressbar','aria-label':'Виконання роботи','aria-valuemin':'0','aria-valuemax':'100'},el.fill);el.fin=h('button.btn',{type:'button',onclick:()=>demo?variantDialog():finish()});
 el.log=h('aside.log',{'aria-label':'Журнал'},h('h2','Журнал',el.cnt),el.rows,el.empty,h('div.meter',h('div.top','Виконано',el.pct),el.track,el.fin));
 const host=h('div',{style:'display:contents'});el.app=h('main.app',el.task,host,el.log);document.body.replaceChildren(bar(),el.app);
 api={n,v,d,get S(){return S},get rows(){return S.rows},get ans(){return S.ans},get step(){return S.step},add,go,host,toast:t=>rig.toast(t),refresh:()=>{calc();state()},demo};
 rig=api.rig=L.mount(api);
 el.v.textContent=demo?'Варіант?':'Варіант '+v;clock();
 if(demo){rig.title(null,'Демонстрація. Вкажіть свій варіант');const i=h('input',{type:'text',inputmode:'numeric',id:'v0',autocomplete:'off',placeholder:'1–99'}),m=h('p.fb.no',{hidden:true}),set=()=>{const x=+i.value.trim();if(!(Number.isInteger(x)&&x>=1&&x<=99)){m.hidden=false;m.textContent='Введіть число від 1 до 99.';i.focus();return}if(inDesk(x))return;CAT.setVariant(x);location.search='?lab='+n+'&v='+x};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();set()}};
  paintPhases();el.brief.replaceChildren(h('h1',C.q));el.brief.insertAdjacentHTML('beforeend','<p>'+K.esc(C.full)+'.</p>');el.work.replaceChildren(h('div.q',h('label',{for:'v0'},'Ваш варіант'),h('p.note','Номер дає викладач. Він однаковий для всіх десяти робіт. Для знайомства із сайтом підійде будь-яке число від 1 до 99.'),h('div.in',i,h('button.btn',{type:'button',onclick:set},'Почати')),m));el.phases.style.visibility='hidden';rig.lock('Спершу вкажіть варіант');rows();meter();el.fin.textContent='Вказати варіант';el.time.textContent='30 хв'}
 else{paint();if(L.enter)L.enter(S.step,api);save();let seen=null;try{seen=localStorage.getItem('tbzz.stand.tour')}catch{}if(!seen&&!S.rows.length&&Q.get('tour')!=='0')setTimeout(()=>{if(!hiddenWin()&&!document.querySelector('dialog[open]')&&!el.whichB.matches('[aria-expanded=true]')&&!document.querySelector('.coach'))coach()},500)}
 root.STAND=api;document.documentElement.dataset.ready='1'}
start();
})(window);
