/* Словник: en.json – спільний переклад, у розділі "@" – винятки для окремих файлів. */
'use strict';
const fs=require('fs'),p=__dirname+'/en.json';
const load=()=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{'@':{}};
const save=D=>{const o=Object.entries(D).filter(([k])=>k!=='@').map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n'),w=Object.entries(D['@']).map(([f,m])=>JSON.stringify(f)+':{'+Object.entries(m).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+'}').join(',\n');fs.writeFileSync(p,'{"@":{\n'+w+'\n},\n'+o+'\n}\n')};
const dict=()=>{const D=load(),W=D['@'];return{get:(f,k)=>W[f]&&Object.hasOwn(W[f],k)?W[f][k]:Object.hasOwn(D,k)?D[k]:undefined,has(f,k){return this.get(f,k)!==undefined},size:Object.keys(D).length-1}};
module.exports={load,save,dict};
