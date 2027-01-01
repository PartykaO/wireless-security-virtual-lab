/* node set.js – правки словника зі стандартного входу: «файл або *|ключ|переклад» у JSON-рядках [файл,ключ,переклад] */
'use strict';
const {load,save}=require('./dict.js'),D=load();let n=0;
for(const l of require('fs').readFileSync(0,'utf8').split('\n')){if(!l.trim())continue;const[f,k,v]=JSON.parse(l);if(f==='*'){if(!Object.hasOwn(D,k))console.log('немає ключа',k);D[k]=v}else(D['@'][f]??={})[k]=v;n++}
save(D);console.log('правок',n);
