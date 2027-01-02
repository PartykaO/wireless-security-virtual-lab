/* node build.js – складає англійську версію сайту в теку en. Ключ -s: помилка, якщо чогось не перекладено. */
'use strict';
const fs=require('fs'),path=require('path'),S=require('./seg.js'),C=require('./files.js'),{dict}=require('./dict.js');
const D=dict(),EN=path.join(C.root,'en'),miss=[],warn=[],left=[],seen=new Set();let n=0;
for(const f of C.files()){
 const g=C.NAME[f]||f,a=path.join(C.root,f),b=path.join(EN,g);seen.add(g);fs.mkdirSync(path.dirname(b),{recursive:true});
 if(!/\.(html|js|css|py|csv|json|txt)$/.test(f)){if(C.SHOTS.test(f)&&fs.existsSync(b))continue;fs.copyFileSync(a,b);continue}
 let s=fs.readFileSync(a,'utf8');if(C.SAME.test(f)){fs.writeFileSync(b,s);continue}
 const tr=k=>{const v=D.get(f,k);if(v===undefined)miss.push([f,k]);return v},o={warn:(x,y)=>warn.push([f,x,y]),skip:C.skip(f),module:/^smereka\/js\//.test(f)&&/^\s*(import|export)\b/m.test(s)};
 if(/\.html$/.test(f))s=S.html(s,tr,o).replace(/(<html[^>]*lang=")uk"/,'$1en"');else if(/\.js$/.test(f))s=S.js(s,tr,o);else if(/\.css$/.test(f))s=S.css(s,tr);else s=C.lines(s,tr);
 if(/\.(js|html)$/.test(f))s=C.names(C.all(s));
 for(const[x,y,z=1]of C.FIX[f]||[]){const a=s.split(x);if(a.length-1!==z)throw Error(f+': правка трапляється '+(a.length-1)+' разів: '+x);s=a.join(y)}
 /* розміри англійських знімків */ if(f==='wireless/stand/how-data.js'){const z=path.join(__dirname,'how-size.json');if(fs.existsSync(z))s=s.replace(/(\/\*size\*\/size:)[^]*?(\/\*size\*\/)/,(_,x,y)=>x+fs.readFileSync(z,'utf8')+y)}
 if(f==='smereka/js/guide-size.js'){const z=path.join(__dirname,'range-size.json');if(fs.existsSync(z))s=s.replace(/(GSIZE = )(\{[^}]*\})/,(_,x,y)=>x+JSON.stringify({...JSON.parse(y),...JSON.parse(fs.readFileSync(z,'utf8'))}))}
 if(f==='wireless/lab-guides.js'){const z=path.join(__dirname,'shot-size.json');if(fs.existsSync(z))s=s.replace(/(window\.TBZZ_SHOTS=)(\{[^}]*\})/,(_,x,y)=>x+JSON.stringify({...JSON.parse(y),...JSON.parse(fs.readFileSync(z,'utf8'))}))}
 if(/\.js$/.test(f))try{require('./node_modules/acorn').parse(s,{ecmaVersion:'latest',sourceType:o.module?'module':'script'})}catch(e){throw Error(f+': '+e.message+' '+s.slice(e.pos-60,e.pos+40))}
 /* кирилиця, якої не мало лишитися */
 const t=s.replace(/\/(?:[^\/\\\n\[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[gimsuy]*/g,r=>S.CYR.test(r)?'':r);if(S.CYR.test(t))left.push([f,(t.match(/[\u0400-\u04FF][^'"`<>\n]{0,40}/g)||[]).slice(0,3).join(' ¦ ')]);
 fs.writeFileSync(b,s);n++}
/* позначки версій у файлах «Смереки»: перші вісім знаків SHA-256 */
for(const d of[C.root,EN]){const p=path.join(d,'smereka/index.html'),a=fs.readFileSync(p,'utf8'),b=a.replace(/"((?:js|css)\/[\w\/.-]+)\?h=[0-9a-f]+"/g,(_,f)=>'"'+f+'?h='+require('crypto').createHash('sha256').update(fs.readFileSync(path.join(d,'smereka',f))).digest('hex').slice(0,8)+'"');if(a!==b)fs.writeFileSync(p,b)}
/* зайві файли попередніх складань */
const rm=(d='')=>{for(const e of fs.readdirSync(path.join(EN,d),{withFileTypes:true})){const f=d?d+'/'+e.name:e.name;if(e.isDirectory()){rm(f);if(!fs.readdirSync(path.join(EN,f)).length)fs.rmdirSync(path.join(EN,f))}else if(!seen.has(f)&&!fs.existsSync(path.join(C.root,f))/* переходи зі старих адрес створює tools/address.js */){fs.unlinkSync(path.join(EN,f));console.log('вилучено',f)}}};rm();
const by={};for(const[f]of miss)by[f]=(by[f]||0)+1;
console.log('складено',n,'файлів; словник',D.size,'; не перекладено',miss.length);if(miss.length)console.log(Object.entries(by).map(([f,k])=>f+' '+k).join(', '));
if(process.argv.includes('-v')){for(const w of warn)console.log('увага',w.join(' | ').slice(0,200));if(!miss.length||process.argv.includes('-l'))for(const l of left)console.log('кирилиця',l.join(': '))}
if(process.argv.includes('-s')&&(miss.length||left.length))process.exit(1);
