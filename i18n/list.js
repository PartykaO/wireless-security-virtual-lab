/* node list.js – які фрагменти ще не перекладено. Пише todo.json: порядок файлів і фрагментів. */
'use strict';
const fs=require('fs'),path=require('path'),S=require('./seg.js'),C=require('./files.js');
const seen=new Map(),by={};const warn=[];
for(const f of C.files()){const src=fs.readFileSync(path.join(C.root,f),'utf8');if(!S.CYR.test(src)||C.SAME.test(f)||/\.(webp|woff2|pdf|complex|png)$/.test(f))continue;const L=by[f]=[];const tr=k=>{L.push(k);if(!seen.has(k))seen.set(k,f);return undefined};const o={warn:(a,b)=>warn.push([f,a,b]),skip:C.skip(f)};
 try{/\.html$/.test(f)?S.html(src,tr,o):/\.js$/.test(f)?S.js(src,tr,o):/\.css$/.test(f)?S.css(src,tr):/\.(py|csv)$/.test(f)?C.lines(src,tr):0}catch(e){console.log('ERR',f,e.message)}}
if(require.main===module){let n=0,c=0;for(const f in by){const own=[...new Set(by[f])].filter(k=>seen.get(k)===f);const l=own.reduce((a,x)=>a+x.length,0);n+=own.length;c+=l;console.log(String(own.length).padStart(5),String(l).padStart(7),f)}console.log('фрагментів',n,'знаків',c);if(process.argv[2]==='-w')for(const w of warn)console.log(w.join(' | '))}
module.exports={by,seen,warn};
