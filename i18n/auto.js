/* node auto.js файл… – фрагменти файлів, що вже були перекладені для іншого файлу (перевірити, чи той самий зміст). Фрагменти зі списку /tmp/tr/<партія>.json цього файлу не показує. */
'use strict';
const fs=require('fs'),{by}=require('./list.js'),{dict}=require('./dict.js');const D=dict(),own={};
for(const j of fs.readdirSync('/tmp/tr').filter(x=>x.endsWith('.json')))for(const[k,f]of JSON.parse(fs.readFileSync('/tmp/tr/'+j,'utf8')))if(k!=='##')(own[f]??=new Set()).add(k);
for(const f of Object.keys(by).filter(f=>process.argv.slice(2).some(x=>f===x||x.endsWith('*')&&f.startsWith(x.slice(0,-1))))){const s=[...new Set(by[f])].filter(k=>!own[f]?.has(k));console.log('## '+f+' ('+s.length+')');for(const k of s)console.log(k.slice(0,70)+'  →  '+String(D.get(f,k)).slice(0,90))}
