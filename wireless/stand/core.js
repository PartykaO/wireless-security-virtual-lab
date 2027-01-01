/* Перевірка робіт і протокол. Спільне для стенда та панелі викладача, працює і в Node. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K,CAT=node?require('./catalog.js'):root.CAT;
const A='=== ДАНІ ДЛЯ ПАНЕЛІ ВИКЛАДАЧА ===',Z='=== КІНЕЦЬ ДАНИХ ===';
const lab=n=>node?require('./lab'+K.pad(n)+'.js'):root.LABS&&root.LABS[n];
/* рядок без пробілів, з єдиним мінусом і комою – щоб знайти виміряне число у висновку */
/* одиниці після числа зводимо до латинських, щоб висновок однією мовою читала й панель іншою */
const UN={'дбгц':'dbhz','дбм':'dbm','дб':'db','ггц':'ghz','мгц':'mhz','кгц':'khz','гц':'hz','мс':'ms','м/с':'m/s','хв':'min','год':'h','с':'s','м':'m'};
const norm=s=>String(s??'').toLowerCase().replace(/дб[-·]гц/g,'дбгц').replace(/db[-·]hz/g,'dbhz').replace(/(\d)[\s\u202f\u00a0]*(дбгц|дбм|дб|ггц|мгц|кгц|гц|мс|м\/с|хв|год|с|м)(?![а-яіїєґ])/g,(w,a,u)=>a+UN[u]).replace(/[\s\u202f\u00a0]/g,'').replace(/[−–—]/g,'-').replace(/(\d)\.(\d)/g,'$1,$2');
const has=(text,list)=>{const t=norm(text);return list.find(x=>{const y=norm(x);if(!y)return false;let i=t.indexOf(y);while(i>=0){const a=t[i-1]||' ',b=t[i+y.length]||' ';if(!(/[\d]/.test(y[0])&&/[\d,]/.test(a))&&!(/\d$/.test(y)&&/\d/.test(b)))return true;i=t.indexOf(y,i+1)}return false})};
const MIN=60;
/* журнал, записаний іншою мовою: кожна робота сама відтворює свої назви, якщо запис справді з цього варіанта */
const loc=(L,d,s)=>L.local&&Array.isArray(s.rows)?{...s,rows:s.rows.map(r=>{try{return L.local(r,d)||r}catch{return r}})}:s;
function items(n,v,s){
 const L=lab(n),d=L.make(v);s=loc(L,d,s);const out=[{id:'guess',s:'predict',k:'e',name:'Прогноз записано до вимірювань',ok:s.ans.guess!=null&&s.ans.guess!==''?true:null}];
 out.push(...L.check(v,s,d));
 const t=String(s.ans.text||'').trim(),ev=L.evidence(v,s,d).filter(Boolean),hit=has(t,ev);
 out.push({id:'text',s:'conclude',k:'e',name:'Висновок спирається на виміряні дані',ok:!t?null:t.length>=MIN&&!!hit,say:t.length<MIN?'Замало: поясніть у 2–3 реченнях, щонайменше '+MIN+' знаків.':'Додайте хоча б одне значення зі свого журналу, наприклад '+(ev[0]||'')+'.',want:'2–3 речення з виміряним значенням'});
 return out}
const total=it=>({ok:it.filter(x=>x.ok===true).length,all:it.length});
const stepDone=(it,s)=>it.filter(x=>x.s===s).every(x=>x.ok===true);
const val=(L,q,s,d)=>{const a=s.ans[q.id];if(a==null||a===''||Array.isArray(a)&&!a.length)return '—';const o=q.opts&&(typeof q.opts==='function'?q.opts(d):q.opts);if(o){const f=x=>(o.find(y=>String(y[0])===String(x))||[,x])[1];return Array.isArray(a)?a.map(f).join('; '):f(a)}return typeof a==='number'?K.fmt(a,q.d||0)+(q.unit?' '+q.unit:''):a+(q.unit?' '+q.unit:'')};
const inputs=(st,d,s)=>typeof st.inputs==='function'?st.inputs(d,s):st.inputs||[];
const label=(q,d,s)=>typeof q.label==='function'?q.label(d,s):q.label;
const when=t=>{const d=new Date(t);return isNaN(d)?'—':K.pad(d.getDate())+'.'+K.pad(d.getMonth()+1)+'.'+d.getFullYear()+' '+K.pad(d.getHours())+':'+K.pad(d.getMinutes())};
const strip=h=>String(h).replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ');
/* частини протоколу: для тексту, друку й панелі викладача */
function parts(n,v,s){
 const L=lab(n),d=L.make(v);s=loc(L,d,s);const it=items(n,v,s),by=Object.fromEntries(it.map(x=>[x.id,x])),c=CAT.L[n-1],P=[];
 for(const [id,name] of CAT.PH){const st=L.steps[id],q=[];
  for(const x of inputs(st,d,s)){const r=by[x.id];q.push({q:strip(label(x,d,s)),a:strip(val(L,x,s,d)),ok:id==='predict'?null:r?r.ok:null})}
  P.push({id,name,title:strip(typeof st.title==='function'?st.title(d):st.title),q,items:it.filter(x=>x.s===id),hints:s.hints?.[id]||0,tries:s.tries?.[id]||0,shown:!!s.shown?.[id]})}
 return {n,v,c,L,d,it,P,rows:s.rows.map(r=>{try{return L.row(r,d)}catch{return{t:'Пошкоджений запис',d:'–'}}}),sum:total(it),s}}
function pack(n,v,s){
 const o={k:'tbzz3',n,v,a:s.ans,r:s.rows,m:{t0:s.t0,t1:s.t1||null,sp:Math.round(s.spent||0),tr:s.tries||{},hi:s.hints||{},sh:s.shown||{}}};const j=JSON.stringify(o);return K.b64e(j)+'.'+K.code('Явір'+j+n+'/'+v)}
function text(n,v,s){
 const p=parts(n,v,s),o=[];const mark=x=>x===true?' [вірно]':x===false?' [потребує уваги]':'';
 o.push('ТБЗЗ · Протокол лабораторної роботи № '+n,p.c.t,'Варіант '+v,'');
 o.push('Розпочато: '+when(s.t0)+(s.t1?' · завершено: '+when(s.t1):'')+' · час роботи: '+Math.max(1,Math.round((s.spent||0)/60))+' хв','Виконано пунктів: '+p.sum.ok+' з '+p.sum.all,'');
 for(const x of p.P){
  o.push('— '+x.name.toUpperCase()+' —');if(x.title!==x.name)o.push(x.title);
  if(x.id==='measure'){p.rows.forEach((r,i)=>o.push((i+1)+'. '+r.t+': '+r.d));if(!p.rows.length)o.push('Вимірів немає.');for(const y of x.items)o.push((y.ok?'+ ':'– ')+y.name)}
  for(const y of x.q)o.push(y.q,'  '+y.a+mark(y.ok));
  const f=[];if(x.hints)f.push('підказок: '+x.hints);if(x.shown)f.push('відкрито розв’язання');if(f.length)o.push('('+f.join(', ')+')');o.push('')}
 o.push('Дані синтетичні, їх створено за номером варіанта. Нижче – ті самі відповіді для автоматичної перевірки, їх не змінюйте.','',A,...pack(n,v,s).match(/.{1,76}/g),Z,'');
 return o.join('\r\n')}
/* зворотне читання: {n,v,s,sure} або null */
function parse(t){
 /* позначки блоку залежать від мови протоколу, тож шукаємо сам блок */
 const m=/===[^=\r\n]{6,60}===\s*([\w+\/=.\s]+?)\s*===[^=\r\n]{6,60}===/.exec(String(t));if(!m)return null;
 const raw=m[1].replace(/\s+/g,''),k=raw.lastIndexOf('.');if(k<0)return null;
 try{const j2=K.b64d(raw.slice(0,k)),o=JSON.parse(j2);if(o.k!=='tbzz3'||!(o.n>=1&&o.n<=10)||!(o.v>=1&&o.v<=99)||!Array.isArray(o.r)||typeof o.a!=='object')return null;
  return {n:o.n,v:o.v,sure:K.code('Явір'+j2+o.n+'/'+o.v)===raw.slice(k+1),s:{ans:o.a||{},rows:o.r.slice(0,200),t0:o.m?.t0,t1:o.m?.t1,spent:o.m?.sp||0,tries:o.m?.tr||{},hints:o.m?.hi||{},shown:o.m?.sh||{}}}}catch{return null}}
const csv=(n,v,s)=>{const L=lab(n),d=L.make(v);s=loc(L,d,s);const q=x=>{x=String(x??'');return /[";\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x};return '\ufeff'+[['№',...L.cols.map(c=>c[1])],...s.rows.map((r,i)=>[i+1,...L.cols.map(c=>{const x=typeof c[0]==='function'?c[0](r,d):r[c[0]];return typeof x==='number'?String(+x.toFixed(4)).replace('.',','):x})])].map(r=>r.map(q).join(';')).join('\r\n')};
const C={loc,items,total,stepDone,parts,text,parse,pack,csv,inputs,label,val,lab,when,has,strip,MIN};
root.CORE=C;if(node)module.exports=C;
})(typeof window==='object'?window:globalThis);
