/* node dump.js партія файл… – неперекладені фрагменти, по одному в рядку; рядок «## файл» – заголовок. Номер рядка – номер фрагмента. */
'use strict';
const fs=require('fs'),{by}=require('./list.js'),{dict}=require('./dict.js');const D=dict();
const [b,...F]=process.argv.slice(2),K=[],seen=new Set();
for(const f of Object.keys(by).filter(f=>F.some(x=>f===x||x.endsWith('*')&&f.startsWith(x.slice(0,-1))))){let h=false;for(const k of by[f]){if(seen.has(k)||D.has(f,k))continue;seen.add(k);if(!h){K.push(['##',f]);h=true}K.push([k,f])}}
fs.mkdirSync('/tmp/tr',{recursive:true});fs.writeFileSync('/tmp/tr/'+b+'.json',JSON.stringify(K));const out=K.map(([k,f])=>k==='##'?'## '+f:k).join('\n')+'\n';fs.writeFileSync('/tmp/tr/'+b+'.src',out);console.log(K.length+' рядків, '+out.length+' знаків');
