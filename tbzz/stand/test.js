/* Перевірка всіх робіт на 99 варіантах: node stand/test.js [номери робіт]
   1) зразкове розв'язання проходить повністю; 2) протокол читається назад без змін;
   3) порожня робота не проходить; 4) кожна зіпсована відповідь відхиляється;
   5) робота, списана з іншого варіанта, не проходить повністю; 6) у текстах немає undefined чи NaN. */
'use strict';
const C=require('./core.js'),K=require('./kit.js'),CAT=require('./catalog.js');
const labs=process.argv.slice(2).map(Number).filter(Boolean),clone=o=>JSON.parse(JSON.stringify(o));let fail=0;
const say=(...a)=>{fail++;if(fail<=20)console.log('  помилка:',...a)};
for(const n of labs.length?labs:CAT.L.map(x=>x.n)){
 const L=C.lab(n);let items=0,spoiled=0,copied=0,best=0;
 for(let v=1;v<=99;v++){
  const d=L.make(v),m=L.solve(v),s={ans:m.ans,rows:m.rows,t0:'2026-12-28T10:00:00.000Z',spent:900},it=C.items(n,v,s);items=it.length;
  for(const x of it)if(x.ok!==true)say('ЛР',n,'варіант',v,'зразок не проходить:',x.id,x.ok);
  const p=C.parse(C.text(n,v,s));if(!p||!p.sure||p.n!==n||p.v!==v||JSON.stringify(p.s.ans)!==JSON.stringify(s.ans)||JSON.stringify(p.s.rows)!==JSON.stringify(s.rows))say('ЛР',n,'варіант',v,'протокол не читається назад');
  if(C.items(n,v,{ans:{},rows:[]}).some(x=>x.ok===true))say('ЛР',n,'варіант',v,'порожня робота проходить');
  /* псуємо по одній відповіді */
  for(const [id,st] of Object.entries(L.steps))for(const q of C.inputs(st,d,s)){
   if(q.id==='guess'||q.id==='text')continue;const w=clone(s),a=w.ans[q.id];
   if(q.type==='pick'||q.type==='sel'){const o=(typeof q.opts==='function'?q.opts(d):q.opts).find(o=>String(o[0])!==String(a));w.ans[q.id]=String(o[0])}
   else if(q.type==='multi')w.ans[q.id]=a.slice(1);
   else{const x=K.num(a);w.ans[q.id]=Number.isFinite(x)?String(x*1.35+7).replace('.',','):'xyz'}
   const y=C.items(n,v,w).find(x=>x.id===q.id);spoiled++;if(y&&y.ok===true)say('ЛР',n,'варіант',v,'зіпсована відповідь проходить:',q.id,a,'→',w.ans[q.id])}
  /* чужа робота: виміри й відповіді сусіднього варіанта */
  const o=L.solve(v%99+1),t=C.total(C.items(n,v,{ans:o.ans,rows:o.rows}));best=Math.max(best,t.ok/t.all);if(t.ok===t.all){copied++;say('ЛР',n,'варіант',v,'чужа робота проходить повністю')}
  for(const st of Object.values(L.steps))for(const k of['title','text','after','solution','hints']){const x=st[k];if(x!=null&&/undefined|NaN|\[object/.test(String(typeof x==='function'?x(d,s):x)))say('ЛР',n,'варіант',v,'текст',k)}
  C.csv(n,v,s)}
 console.log('ЛР '+n+': пунктів '+items+', зіпсованих відповідей відхилено '+spoiled+', чужа робота набирає щонайбільше '+Math.round(100*best)+' %')}
/* номер версії внизу кабінету має збігатися з каталогом */
{const f=require('path').join(__dirname,'..','labs.html'),m=/<span>(?:Версія|Version) ([\d.]+)<\/span>/.exec(require('fs').readFileSync(f,'utf8'));
 if(!m||m[1]!==CAT.ver)say('у labs.html версія',m&&m[1],'а в каталозі',CAT.ver)}
console.log(fail?'Помилок: '+fail:'Усе гаразд');process.exitCode=fail?1:0;
