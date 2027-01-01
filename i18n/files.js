/* Які файли входять до англійської версії, що лишається як є і які правки коду потрібні для англійської. */
'use strict';
const path=require('path'),fs=require('fs'),root=path.join(__dirname,'..');
const OUT=/^(en|i18n|server|tools|\.git|node_modules)(\/|$)|^(README\.md|TEST_REPORT\.md|\.gitignore|\.nojekyll|404\.html)$|(^|\/)(README\.(md|txt)|test\.js)$/;
const walk=(d='',o=[])=>{for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const f=d?d+'/'+e.name:e.name;if(OUT.test(f))continue;e.isDirectory()?walk(f,o):o.push(f)}return o};
const files=()=>walk().sort();
/* файли без перекладу: однакові в обох версіях */
const SAME=/^(shared\/lang\.js|tactical\/(index\.html|tactical\.js))$/;
/* зображення й PDF з написами: англійські знімають окремо, збирач їх не чіпає, якщо вони вже є */
const SHOTS=/^(tbzz|smereka)\/guide\/.*\.webp$|^tbzz\/illustrated-guide\.pdf$|^(smereka\/smereka-|ranges\/)?share\.png$/;
/* рядки, які лишаються українськими: секрет контрольного коду, клавіші української розкладки */
const KEEP={'tbzz/stand/core.js':[/^Явір[\ue000-\uf8ff]/,/^(дбгц|дбм|дб|ггц|мгц|кгц|гц|мс|м\/с|хв|год|с|м)$/],'tbzz/stand/rig.js':[/^[кК]$/]};
const skip=f=>s=>(KEEP[f]||[]).some(r=>r.test(s));
/* правки готового англійського коду: [що, чим, скільки разів]; без третього числа – рівно раз */
const FIX={
 'index.html':[
   ['rel="canonical" href="https://partykao.github.io/cyber-range/"','rel="canonical" href="https://partykao.github.io/cyber-range/en/"'],
   ['property="og:url" content="https://partykao.github.io/cyber-range/"','property="og:url" content="https://partykao.github.io/cyber-range/en/"'],
   ['content="https://partykao.github.io/cyber-range/share.png"','content="https://partykao.github.io/cyber-range/en/share.png"'],
   ['content="uk_UA"','content="en_US"']
 ],
 'ranges/index.html':[
   ['rel="canonical" href="https://partykao.github.io/cyber-range/ranges/"','rel="canonical" href="https://partykao.github.io/cyber-range/en/ranges/"'],
   ['property="og:url" content="https://partykao.github.io/cyber-range/ranges/"','property="og:url" content="https://partykao.github.io/cyber-range/en/ranges/"'],
   ['content="https://partykao.github.io/cyber-range/ranges/share.png"','content="https://partykao.github.io/cyber-range/en/ranges/share.png"'],
   ['content="uk_UA"','content="en_US"']
 ],
 'smereka/index.html':[
   ['rel="canonical" href="https://partykao.github.io/cyber-range/smereka/"','rel="canonical" href="https://partykao.github.io/cyber-range/en/smereka/"'],
   ['property="og:url" content="https://partykao.github.io/cyber-range/smereka/"','property="og:url" content="https://partykao.github.io/cyber-range/en/smereka/"'],
   ['content="https://partykao.github.io/cyber-range/smereka/smereka-share.png"','content="https://partykao.github.io/cyber-range/en/smereka/smereka-share.png"'],
   ['content="uk_UA"','content="en_US"']
 ],
 'tbzz/stand/kit.js':[["const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k===1?a:k>1&&k<5?b:c","return Math.abs(n)===1?a:c"]],
 'tbzz/stand/core.js':[["return /[\";\\n]/.test(x)","return /[\",\\n]/.test(x)"],[".map(r=>r.map(q).join(';'))",".map(r=>r.map(q).join(','))"]],
 'tbzz/stand/lab10.js':[["+K.pad(day,2)+'.11'","+day+' Nov'",2]],
 'tbzz/stand/teacher.js':[["x.name.replace(/No. \\d+/,'No. …')","x.name.replace(/([Ee]vent) \\d+/,'$1 …')"],["T.map(r=>r.map(q).join(';'))","T.map(r=>r.map(q).join(','))"]],
 'tbzz/tasks/live.js':[[".map(r=>r.join(';')).join('\\r\\n')",".map(r=>r.join(',')).join('\\r\\n')"]],
 'smereka/js/teacher.js':[[".map(r => r.map(q).join(';'))",".map(r => r.map(q).join(','))"]],
 'tbzz/stand/lab05.js':[["b1:'7812,5',b2:'976,6'","b1:'7812.5',b2:'976.6'"]],
 'tbzz/gear/steps.js':[["'61,44'","'61.44'"],["'30,72'","'30.72'"]],
 'smereka/js/posts/p10.js':[["'0,91'","'0.91'"]],
 'smereka/js/posts/p14.js':[["['0–0,2', '0,2–0,4', '0,4–0,6', '0,6–0,8', '0,8–1']","['0–0.2', '0.2–0.4', '0.4–0.6', '0.6–0.8', '0.8–1']"]],
 'tbzz/stand/lab03.js':[["['868,1','868,3','868,5']","['868.1','868.3','868.5']"]],
 'smereka/js/ui.js':[["const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c;","return Math.abs(n) === 1 ? a : c;"],["num(100 * x, d) + '\\u00a0%'","num(100 * x, d) + '%'"],["s.slice(0, o).includes(',')","s.slice(0, o).includes('.')"]],
 'smereka/js/posts/p01.js':[["3) + '\\u00a0%'","3) + '%'",2]],
 'smereka/js/posts/p13.js':[["+ '\\u00a0%'","+ '%'",2]],
 'sw.js':[["'ranges-1'","'ranges-en-1'"],["x.startsWith('ranges-')&&!x.startsWith('ranges-en-')","x.startsWith('ranges-en-')"]]
};
/* десяткова крапка замість коми, англійські дати й числа */
const MON='January February March April May June July August September October November December'.split(' ');
const all=s=>s.replace(/\b(\d{1,2})\.(0[1-9]|1[0-2])\.(20\d\d)\b/g,(_,d,m,y)=>+d+' '+MON[m-1]+' '+y).replace(/K\.pad\((\w+)\.getDate\(\)\)\+'\.'\+K\.pad\(\1\.getMonth\(\)\+1\)\+'\.'\+\1\.getFullYear\(\)/g,"$1.getFullYear()+'-'+K.pad($1.getMonth()+1)+'-'+K.pad($1.getDate())").replace(/№/g,'No.').replace(/«/g,'“').replace(/»/g,'”').replace(/\.replace\('\.', ?','\)/g,'').replace(/'uk-UA'/g,"'en-GB'").replace(/(['"`]|\d)[ \u00a0\u202f]%(?![\w(])/g,'$1%').replace(/(\.localeCompare\([\w.]+, ?)'uk'/g,"$1'en'");
const lines=(s,tr)=>s.split('\n').map(l=>{if(!/[\u0400-\u04FF]/.test(l))return l;const a=/^\s*/.exec(l)[0],k=l.slice(a.length).trimEnd();return a+(tr(k)??k)}).join('\n');
module.exports={root,files,skip,lines,OUT,SAME,SHOTS,FIX,all,KEEP};
