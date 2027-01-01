/* node i18n/test.js – англійська версія: ті самі перевірки робіт, протокол однією мовою читає панель іншою, не лишилося кирилиці. */
'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process'),root=path.join(__dirname,'..'),en=path.join(root,'en');let bad=0;const say=(...a)=>{if(++bad<=25)console.log('  помилка:',...a)};
/* 1. перевірка робіт англійською */
{const t=path.join(en,'wireless','stand','_test.js');fs.copyFileSync(path.join(root,'wireless','stand','test.js'),t);const r=cp.spawnSync('node',[t],{encoding:'utf8'});fs.unlinkSync(t);if(r.status)say('en/stand',r.stdout.split('\n').slice(-12).join('\n'),r.stderr.slice(0,600));else console.log('en/stand: 10 робіт, 99 варіантів')}
/* 2. протоколи між мовами */
{const U=require(root+'/wireless/stand/core.js'),E=require(en+'/wireless/stand/core.js');let k=0;
 for(let n=1;n<=10;n++)for(let v=1;v<=99;v++)for(const[A,B,nm]of[[U,E,'укр → англ'],[E,U,'англ → укр']]){const m=A.lab(n).solve(v),s={ans:m.ans,rows:m.rows,t0:'2026-12-28T10:00:00.000Z',spent:900},p=B.parse(A.text(n,v,s));if(!p||!p.sure){say(nm,n,v,'не читається');continue}const a=A.items(n,v,s),b=B.items(n,v,p.s);k++;a.forEach((x,i)=>{if(x.ok!==b[i].ok)say(nm,'ЛР',n,'вар.',v,x.id,x.ok,b[i].ok)});if(JSON.stringify(A.lab(n).make(v)).replace(/"[^"]*[^\x00-\x7f][^"]*"/g,'').length<10)say('порожні дані',n,v);B.parts(n,v,p.s)}
 console.log('протоколів між мовами:',k)}
/* 3. та сама будова даних: числа в моделях збігаються */
{const num=o=>JSON.stringify(o,(k,x)=>typeof x==='number'?+x.toFixed(6):typeof x==='string'?undefined:x);for(let n=1;n<=10;n++)for(const v of[1,2,3,4,50,99]){const f=x=>require(x+'/wireless/stand/core.js').lab(n).make(v);if(num(f(root))!==num(f(en)))say('дані різняться',n,v)}}
console.log(bad?'Помилок: '+bad:'Усе гаразд');process.exitCode=bad?1:0;
