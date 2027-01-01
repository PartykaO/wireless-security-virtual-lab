/* Панель викладача: читає протоколи TXT (і JSON розширених робіт), перераховує їх і зводить групу. */
(function(root){
'use strict';
const K=root.K,CAT=root.CAT,CORE=root.CORE,{$,$$,h}=K;let list=[],view='works';
const th=$('#theme'),icon=()=>th.replaceChildren(K.icon(document.documentElement.dataset.theme==='dark'?'sun':'moon'));icon();th.onclick=()=>{CAT.setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');icon()};

/* ---------- читання файлів ---------- */
/* архіви ВНС: «Прізвище Ім’я_12345_assignsubmission_file_/файл» або те саме без папки */
function who(path){
 const a=path.split('/').filter(Boolean),f=a.at(-1),re=/^(.+?)_\d+_assignsubmission_[a-z]+_?(.*)$/;let m=a.length>1&&re.exec(a.at(-2));if(m)return{who:m[1],file:f};m=re.exec(f);if(m)return{who:m[1],file:m[2]||f};
 return{who:a.length>1&&!/^(tbzz|wireless[ _-]?labs?|роботи|works?)$/i.test(a.at(-2))?a.at(-2):f.replace(/\.[a-z]+$/i,''),file:f}}
async function unzip(buf){
 const d=new DataView(buf),u=new Uint8Array(buf),out=[];let e=buf.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('архів пошкоджено');let n=d.getUint16(e+10,true),p=d.getUint32(e+16,true),total=0;
 while(n--&&d.getUint32(p,true)===0x02014b50){const flag=d.getUint16(p+8,true),m=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),us=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),o=d.getUint32(p+42,true),nb=u.subarray(p+46,p+46+nl);let name;try{name=new TextDecoder('utf-8',{fatal:true}).decode(nb)}catch{name=new TextDecoder(flag&2048?'utf-8':'ibm866').decode(nb)}p+=46+nl+xl+cl;
  if(!/\.(json|txt|html?)$/i.test(name)||us>5e6||(total+=us)>3e8||m!==0&&m!==8)continue;const s=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true),raw=u.subarray(s,s+cs);out.push([name,text(m===0?raw:new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()))])}
 return out}
/* студенти іноді перезберігають файл у Блокноті: UTF-16 або Windows-1251 */
function text(b){if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b);try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1251').decode(b)}}
async function one(path,t){
 const r={...who(path),T:[],text:'',flags:[]},f=path.split('/').at(-1);
 try{
  if(/\.json$/i.test(f)){const j=await root.JUDGE(JSON.parse(t.replace(/^\uFEFF/,'')),f);Object.assign(r,j,{kind:'json',n:j.lab,ok:j.T.filter(x=>x[1]).length,all:j.T.length})}
  else{if(/\.html?$/i.test(f))t=new DOMParser().parseFromString(t.replace(/<\/p>|<br\s*\/?>/gi,'$&\n'),'text/html').body.textContent;
   const p=CORE.parse(t);if(!p)throw Error(/Протокол віртуальної лабораторної/.test(t)?'протокол попередньої версії, прочитайте його вручну':/ТБЗЗ|TBZZ|Wireless Labs/.test(t)?'блоку даних немає або його пошкоджено, попросіть новий файл':'це не протокол стенда');
   const it=CORE.items(p.n,p.v,p.s),c=CORE.total(it);Object.assign(r,{kind:'txt',n:p.n,v:p.v,s:p.s,it,ok:c.ok,all:c.all,sure:p.sure,task:CAT.L[p.n-1].t,min:Math.round((p.s.spent||0)/60),text:String(p.s.ans.text||'').replace(/\s+/g,' ').trim()});
   const sh=Object.values(p.s.shown||{}).filter(Boolean).length,hi=Object.values(p.s.hints||{}).reduce((a,x)=>a+x,0);
   if(!p.sure)r.flags.push(['дані змінено після збереження',1]);if(c.ok===c.all&&r.min<5)r.flags.push(['усе виконано за '+Math.max(1,r.min)+' хв',1]);if(sh)r.flags.push(['відкрито розв’язання: '+sh]);if(hi)r.flags.push(['підказок: '+hi]);r.sh=p.s.shown||{}}
 }catch(e){r.err=e instanceof SyntaxError?'файл не читається':e.message;r.flags.push([r.err,1])}
 return r}
async function take(files){
 files=[...files];if(!files.length)return;$('#msg').textContent='Перевіряю…';const bad=[];let add=0,skip=0;
 for(const f of files){let items=[];try{if(/\.zip$/i.test(f.name))items=await unzip(await f.arrayBuffer());else if(/\.(json|txt|html?)$/i.test(f.name)&&f.size<5e6)items=[[f.webkitRelativePath||f.name,text(new Uint8Array(await f.arrayBuffer()))]];else skip++}catch(e){bad.push(f.name+': '+e.message);continue}
  for(const [p,t] of items){const r=await one(p,t);if(list.some(x=>x.who===r.who&&x.file===r.file&&x.src===t))continue;r.src=t;list.push(r);add++}}
 marks();draw();$('#msg').textContent=[add?'Додано робіт: '+add+'.':list.length?'Нових робіт немає.':'Протоколів не знайдено. Потрібні файли TXT або архів ZIP із ВНС.',skip?'Пропущено інших файлів: '+skip+'.':'',...bad].filter(Boolean).join(' ')}

/* ---------- схожість ---------- */
const grams=s=>{const w=s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[],g=new Set();for(let i=0;i+2<w.length;i++)g.add(w.slice(i,i+3).join(' '));return g};
let P=[];
function marks(){
 P=[];list.forEach(r=>{r.flags=r.flags.filter(f=>!f[2]);delete r.tw});const G=list.map(r=>grams(r.text));
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j];if(a.err||b.err||a.n!==b.n||a.kind!==b.kind||a.task!==b.task||a.who===b.who)continue;const w=[],n=Math.min(G[i].size,G[j].size);
  if(a.s&&a.s.t0&&a.s.t0===b.s.t0)w.push('однаковий час початку, тобто це той самий файл');if(n>=5){let k=0;for(const x of G[i])if(G[j].has(x))k++;const q=k/n;if(q>=.5)w.push('текст висновку на '+Math.round(100*q)+' %')}if(a.sha?.some(x=>b.sha?.includes(x)))w.push('той самий файл із приладу (одна група?)');
  if(w.length){if(a.v===b.v)w.push('варіант '+a.v);P.push([a,b,w.join(', ')]);(a.tw??=new Set()).add(b.who);(b.tw??=new Set()).add(a.who)}}
 list.forEach(r=>{if(r.tw){const w=[...r.tw].sort((a,b)=>a.localeCompare(b,'uk'));r.flags.push([(w.length>1?'схожа на роботи: ':'схожа на роботу: ')+w.slice(0,2).join(', ')+(w.length>2?' та ще '+(w.length-2):''),1,1])}});
 const V={};list.filter(r=>r.v).forEach(r=>(V[r.who]??=new Set()).add(r.v));list.forEach(r=>{if(r.v&&V[r.who].size>1)r.flags.push(['студент має різні варіанти: '+[...V[r.who]].join(', '),0,1])})}

/* ---------- подання ---------- */
const sorted=()=>{const l=$('#lab').value,o=$('#only').checked;return list.filter(r=>(!l||String(r.n)===l)&&(!o||r.flags.some(f=>f[1])||r.err)).sort((a,b)=>a.who.localeCompare(b.who,'uk')||(a.n||0)-(b.n||0))};
const flags=r=>r.flags.length?h('ul.fl',r.flags.map(f=>h('li'+(f[1]?'.b':''),f[0]))):'';
function draw(){
 $('#res').hidden=!list.length;const cur=$('#lab').value,L=[...new Set(list.map(r=>r.n).filter(Boolean))].sort((a,b)=>a-b);$('#lab').replaceChildren(h('option',{value:''},'Усі роботи'),...L.map(n=>h('option',{value:String(n)},'ЛР '+n+'. '+CAT.L[n-1].t)));$('#lab').value=L.includes(+cur)?cur:'';
 const S=sorted(),good=list.filter(r=>!r.err),full=good.filter(r=>r.ok===r.all).length;$('#sum').replaceChildren(...[['Робіт',list.length],['Студентів',new Set(list.map(r=>r.who)).size],['Виконано повністю',full+' з '+good.length],['Потребують уваги',list.filter(r=>r.flags.some(f=>f[1])).length]].map(([a,b])=>h('div',h('dt',a),h('dd',String(b)))));
 $('#rows').replaceChildren(...S.map(r=>h('tr',h('th',{scope:'row'},r.who),h('td',r.n?'ЛР '+r.n+(r.kind==='json'?', '+r.task:''):r.file),h('td',r.v?String(r.v):'–'),h('td',r.err?'–':[h('div.pc',Math.round(100*r.ok/r.all)+' %',h('small',r.ok+' з '+r.all)),h('div.tr',h('i',{style:'width:'+100*r.ok/r.all+'%'}))]),h('td',r.it?h('div.ph',{role:'img','aria-label':CAT.PH.map(([id,n])=>n+': '+(CORE.stepDone(r.it,id)?'виконано':'не завершено')).join(', ')},CAT.PH.map(([id])=>{const on=CORE.stepDone(r.it,id);return h('i'+(on?'.on':''),on?K.icon('ok'):'')})):'–'),h('td.n',r.min!=null?Math.max(1,r.min)+' хв':'–'),h('td',flags(r)),h('td',r.err?'':h('button.btn.alt',{type:'button',onclick:()=>show(r)},'Переглянути')))));$('#none').hidden=!!S.length;
 /* група */
 const W=[...new Set(list.map(r=>r.who))].sort((a,b)=>a.localeCompare(b,'uk'));$('#gh').replaceChildren(h('tr',h('th',{scope:'col'},'Студент'),...CAT.L.map(c=>h('th',{scope:'col',title:c.t},'ЛР '+c.n))));$('#gb').replaceChildren(...W.map(w=>h('tr',h('th',{scope:'row'},w),...CAT.L.map(c=>{const q=best(w,c.n);if(!q)return h('td.e','–');const p=Math.round(100*q.ok/q.all);return h('td'+(p===100?'.f':''),h('button',{type:'button','aria-label':w+', ЛР '+c.n+', '+p+' відсотків',onclick:()=>show(q)},String(p)))}))));
 /* складні пункти */
 const H=hard();$('#hard').replaceChildren(...(H.length?H.slice(0,25).map(x=>h('tr',h('td','ЛР '+x.n),h('td',x.name),h('td',h('div.pc',x.ok+' з '+x.all,h('small',x.sh?'розв’язання відкрили: '+x.sh:'')),h('div.tr',h('i',{style:'width:'+100*x.ok/x.all+'%'}))))):[h('tr',h('td',{colspan:'3'},'Невиконаних пунктів немає.'))]));
 $('#dup').hidden=!P.length;$('#pairs').replaceChildren(...P.map(([a,b,t])=>h('tr',h('td',a.who+', ЛР '+a.n),h('td',b.who+', ЛР '+b.n),h('td',t))))}
const best=(w,n)=>list.filter(r=>r.who===w&&r.n===n&&!r.err&&r.kind==='txt').sort((a,b)=>b.ok/b.all-a.ok/a.all)[0];
function hard(){const l=$('#lab').value,M={};for(const r of list)if(r.it&&(!l||String(r.n)===l))for(const x of r.it){if(x.s==='predict')continue;const k=r.n+x.id,m=M[k]??={n:r.n,name:x.name.replace(/№ \d+/,'№ …'),ok:0,all:0,sh:0};m.all++;if(x.ok===true)m.ok++;if(r.sh[x.s])m.sh++}return Object.values(M).filter(m=>m.ok<m.all||m.sh).sort((a,b)=>a.ok/a.all-b.ok/b.all||b.sh-a.sh)}
function tab(id){view=id;for(const t of['works','group','hard']){$('#p-'+t).hidden=t!==id;const b=$('#t-'+t);b.setAttribute('aria-selected',t===id);b.tabIndex=t===id?0:-1}}
$$('[role=tab]').forEach((b,i,A)=>{b.onclick=()=>tab(b.id.slice(2));b.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){const n=A[(i+d+A.length)%A.length];n.click();n.focus()}}});

/* ---------- одна робота ---------- */
function show(r){
 $('dialog')?.close();const S=sorted().filter(x=>!x.err),i=S.indexOf(r),go=j=>()=>show(S[j]),B=[];
 if(r.kind==='json')B.push(h('p',r.task+'. Файл '+r.file),h('table.tb',h('tbody',r.T.map(([t,ok])=>h('tr',h('td',t),h('td'+(ok?'.yes':'.no'),ok?'збігається':'не збігається'))))),r.text?h('blockquote',r.text):null);
 else{const p=CORE.parts(r.n,r.v,r.s),by=Object.fromEntries(p.it.map(x=>[x.id,x])),rows=[];
  for(const x of p.P){const extra=[x.hints?'підказок: '+x.hints:'',x.tries?'невдалих спроб: '+x.tries:'',x.shown?'розв’язання відкрито':''].filter(Boolean).join(', ');rows.push(h('tr',h('td.st',{colspan:'3'},x.name,extra?h('small',{style:'font:400 15px Golos,sans-serif;margin-left:12px;color:var(--sub)'},extra):null)));
   const st=p.L.steps[x.id],In=CORE.inputs(st,p.d,r.s),ids=new Set(In.map(q=>q.id));
   for(const y of x.items)if(!ids.has(y.id))rows.push(h('tr',h('td',y.name),h('td',''),h('td'+(y.ok===true?'.yes':'.no'),y.ok===true?'виконано':'не виконано')));
   In.forEach((q,k)=>{if(q.id==='text')return;const y=by[q.id];rows.push(h('tr',h('td',x.q[k].q),h('td',h('b',x.q[k].a)),h('td'+(x.id==='predict'?'':y&&y.ok===true?'.yes':'.no'),x.id==='predict'?'не оцінюють':!y?'':y.ok===true?'вірно':(y.ok===null?'немає відповіді':'невірно')+(y.want?', має бути '+y.want:''))))})}
  const t=by.text;B.push(h('p',CAT.L[r.n-1].full+'. Час роботи '+Math.max(1,r.min)+' хв, розпочато '+CORE.when(r.s.t0)+(r.sure?'':'. ')),r.sure?null:h('p.no',h('b','Блок даних змінено після збереження.')),h('h3','Висновок студента'),h('blockquote',String(r.s.ans.text||'').trim()||'Висновку немає.'),h('p.note','Знаків: '+r.text.length+'. '+(t.ok===true?'Є посилання на виміряне значення.':t.say||'')),h('h3','Відповіді'),h('div.sc',h('table.tb',h('tbody',rows))),h('h3','Журнал вимірів'),p.rows.length?h('div.sc',h('table.tb',h('tbody',p.rows.map((q,k)=>h('tr',h('td',String(k+1)),h('td',q.t),h('td',q.d)))))):h('p','Вимірів немає.'))}
 const D=h('dialog',{'aria-label':r.who},h('div.dlg.big',h('button.x',{type:'button','aria-label':'Закрити',onclick:()=>D.close()},K.icon('no')),h('h2',r.who),h('p',h('b','ЛР '+r.n+', варіант '+r.v+', виконано '+r.ok+' з '+r.all)),h('div.flip',{style:'margin-top:10px'},h('button.btn.alt',{type:'button',disabled:i<=0,onclick:go(i-1)},'Попередня'),h('button.btn.alt',{type:'button',disabled:i<0||i>=S.length-1,onclick:go(i+1)},'Наступна')),...B));
 D.addEventListener('close',()=>D.remove());D.addEventListener('click',e=>{if(e.target===D)D.close()});document.body.append(D);D.showModal()}

/* ---------- таблиця ---------- */
$('#csv').onclick=()=>{
 const q=x=>{x=String(x??'');if(/^[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};let T,name;
 if(view==='group'){name='TBZZ_group.csv';const W=[...new Set(list.map(r=>r.who))].sort((a,b)=>a.localeCompare(b,'uk'));T=[['Студент',...CAT.L.map(c=>'ЛР '+c.n+', %')],...W.map(w=>[w,...CAT.L.map(c=>{const b=best(w,c.n);return b?Math.round(100*b.ok/b.all):''})])]}
 else if(view==='hard'){name='TBZZ_items.csv';T=[['ЛР','Пункт','Виконали','Усього робіт','Відкрили розв’язання'],...hard().map(x=>[x.n,x.name,x.ok,x.all,x.sh])]}
 else{name='TBZZ_works.csv';T=[['Студент','Файл','ЛР','Варіант','Виконано','Усього','Час, хв','Звернути увагу','Не виконано','Висновок'],...sorted().map(r=>[r.who,r.file,r.n||'',r.v||'',r.ok??'',r.all??'',r.min??'',r.flags.map(f=>f[0]).join('; '),r.it?r.it.filter(x=>x.ok!==true).map(x=>x.name).join('; '):r.T.filter(x=>!x[1]).map(x=>x[0]).join('; '),r.text])]}
 const a=h('a',{download:name,href:URL.createObjectURL(new Blob(['\ufeff'+T.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('#bf').onclick=()=>$('#files').click();$('#bd').onclick=()=>$('#dir').click();for(const id of['files','dir'])$('#'+id).onchange=e=>{const f=[...e.target.files];e.target.value='';take(f)};
$('#lab').onchange=$('#only').onchange=draw;$('#clear').onclick=()=>{list=[];P=[];$('#msg').textContent='';draw()};
const D=$('#drop');addEventListener('dragover',e=>{e.preventDefault();D.classList.add('over')});addEventListener('dragleave',e=>{if(!e.relatedTarget)D.classList.remove('over')});addEventListener('drop',e=>{e.preventDefault();D.classList.remove('over');take(e.dataTransfer.files)});
root.PANEL={take:one,add:async F=>{for(const [p,t] of F)list.push({...await one(p,t),src:t});marks();draw()},get list(){return list}};document.documentElement.dataset.ready='1';
})(window);
