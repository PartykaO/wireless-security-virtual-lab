/* node merge.js партія… – додає переклад /tmp/tr/<партія>.txt: рядки «номер|текст» або «номер!|текст» (лише для цього файлу). */
'use strict';
const fs=require('fs'),{load,save}=require('./dict.js'),D=load();
for(const b of process.argv.slice(2)){let K=JSON.parse(fs.readFileSync('/tmp/tr/'+b+'.json','utf8'));const T=fs.readFileSync('/tmp/tr/'+b+'.txt','utf8').split('\n'),got=new Set(),bad=[];
 for(const l of T){if(!l.trim()||l.startsWith('##'))continue;const m=/^(\d+)(!?)\|(.*)$/.exec(l);if(!m){bad.push('не рядок: '+l.slice(0,80));continue}const e=K[m[1]-1];if(!e||e[0]==='##'){bad.push('зайвий номер '+m[1]);continue}const[k,f]=e,v=m[3].trim();
  const sig=s=>(s.match(/\{\d+\}|<\/?\d+\/?>/g)||[]).sort().join(' ');if(sig(k)!==sig(v))bad.push(m[1]+' вставки: '+sig(k)+' ≠ '+sig(v)+' :: '+v.slice(0,70));if(/[\u0400-\u04FF]/.test(v))bad.push(m[1]+' кирилиця: '+v.slice(0,70));if(!v)bad.push(m[1]+' порожньо');
  if(m[2])(D['@'][f]??={})[k]=v;else D[k]=v;got.add(+m[1])}
 const miss=K.map((x,i)=>x[0]==='##'?0:i+1).filter(i=>i&&!got.has(i));console.log(b,'додано',got.size,miss.length?'бракує: '+miss.slice(0,40).join(' '):'');bad.forEach(x=>console.log('  !',x))}
save(D);console.log('у словнику',Object.keys(D).length-1);
