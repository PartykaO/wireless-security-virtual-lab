/* Один і той самий сайт за двома адресами: cyber-range і wireless-security-virtual-lab.
   node tools/address.js wireless-security-virtual-lab   – підготувати файли для першої адреси сайту
   node tools/address.js cyber-range                     – для нової
   Міняє повні адреси в сторінках, назви сховищ для роботи без інтернету й створює сторінки-переходи
   зі старих адрес (labs.html, stand.html, ai-range/…), які вже роздано студентам.
   Далі: node i18n/build.js -s, python3 tools/pdf.py, python3 tools/pdf.py en і ще раз ця програма (копії PDF). */
'use strict';
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..')+'/',NEW='cyber-range',OLD='wireless-security-virtual-lab',name=process.argv[2];
if(name!==NEW&&name!==OLD){console.error('Вкажіть адресу: '+NEW+' або '+OLD);process.exit(1)}
const other=name===NEW?OLD:NEW,rd=f=>fs.readFileSync(R+f,'utf8'),wr=(f,s)=>{fs.mkdirSync(path.dirname(R+f),{recursive:true});fs.writeFileSync(R+f,s)};
/* 1. Повні адреси. Рядок README з обома адресами не чіпаємо. */
const files=['404.html','AI.md','README.md','i18n/files.js','index.html','ranges/index.html','smereka/README.md','smereka/index.html','tactical/index.html','tools/pdf.py','wireless/desktop.html','wireless/devices.html','wireless/labs.html','wireless/range.html'];
let n=0;
for(const f of files){const a=rd(f),b=a.split('\n').map(l=>/обидві адреси/.test(l)?l:l.replaceAll('partykao.github.io/'+other+'/','partykao.github.io/'+name+'/').replaceAll('PartykaO/'+other,'PartykaO/'+name).replaceAll('"/'+other+'/','"/'+name+'/').replaceAll('(/'+other+'/','(/'+name+'/').replaceAll("'/"+other+"/","'/"+name+'/').replaceAll('\\/'+other+'\\/','\\/'+name+'\\/')).join('\n');if(a!==b){wr(f,b);n++}}
/* 2. Сховища різні: обидві адреси належать одному домену, інакше вони стирали б одне одного. */
const cache=name===NEW?[/tbzz-(en-)?(\d*)/g,(m,e,d)=>'ranges-'+(e||'')+(d?d-12:'')]:[/ranges-(en-)?(\d*)/g,(m,e,d)=>'tbzz-'+(e||'')+(d?+d+12:'')];
/* старі адреси зберігаються для роботи без інтернету разом з новими */
const BACK="'labs.html','stand.html','guide.html','teacher.html','tasks.html',";
wr('sw.js',rd('sw.js').replace(...cache).replace('CORE=['+BACK,'CORE=[').replace('CORE=[','CORE=['+(name===OLD?BACK:'')));
wr('i18n/files.js',rd('i18n/files.js').split('\n').map(l=>/^\s*'sw\.js':/.test(l)?l.replace(...cache):l).join('\n'));
/* 3. Переходи зі старих адрес. */
const pages=fs.readdirSync(R+'wireless').filter(f=>f.endsWith('.html')&&f!=='index.html'),MARK='<!-- перехід зі старої адреси -->';
/* картку посилання в соцмережах переносимо з нової сторінки */
const card=f=>(rd(f).match(/<meta (?:property="og:|name="(?:description|twitter:))[^>]*>/g)||[]).map(x=>'\n'+x).join('');
const way=(up,to,t,en,og)=>`<!doctype html>
<html lang="${en?'en':'uk'}"><head><meta charset="utf-8">${MARK}
<script>(function(){${en?'':"var e=false;try{e=localStorage.getItem('tbzz.lang')==='en'}catch(x){}"}location.replace(${en?`'${up}${to}'`:`'${up}'+(e?'en/':'')+'${to}'`}+location.search+location.hash)})()</script>
<meta http-equiv="refresh" content="1;url=${up}${to}"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t}</title><link rel="canonical" href="https://partykao.github.io/${name}/${en?'en/':''}${to}">${og}
</head><body><p><a href="${up}${to}">${t}</a></p></body></html>
`;
const title=f=>(rd(f).match(/<title>([^<]*)<\/title>/)||[,'Wireless Labs'])[1];
const list=[...pages.map(f=>[f,'wireless/'+f]),['ai-range/index.html','smereka/'],['ai-range/tactical.html','tactical/']],copies=['sensor.py','illustrated-guide.pdf'];
const HOOK=/\n?<script>\/\* розділи практичного курсу[^\n]*?<\/script>/,KEYS='channel|mod|measure|guide|wifi|sdrLab|frames|flightlog|signatures|perimeter|threat|security5|gnss|course|resilience|audit|pr[1-5]';
for(const en of ['','en/']){
 for(const [from,to] of list){const f=en+from;const page=en+(to.endsWith('/')?to+'index.html':to);if(name===OLD)wr(f,way('../'.repeat(from.split('/').length-1),to,title(page),en,card(page)));else if(fs.existsSync(R+f)&&rd(f).includes(MARK))fs.unlinkSync(R+f)}
 /* ці файли завантажують і поза браузером, тож на старій адресі лежать копії */
 for(const f of copies){if(name===OLD)fs.copyFileSync(R+en+'wireless/'+f,R+en+f);else if(fs.existsSync(R+en+f))fs.unlinkSync(R+en+f)}
}
/* головна: посилання на розділ практичного курсу (index.html#pr1) ведуть туди, де він тепер лежить */
{let s=rd('index.html').replace(HOOK,'');if(name===OLD)s=s.replace(/(<meta charset="utf-8">)/,`$1\n<script>/* розділи практичного курсу раніше були на головній */if(/^#(${KEYS})$/.test(location.hash)||/[?&]case=/.test(location.search))location.replace('wireless/index.html'+location.search+location.hash)</script>`);wr('index.html',s)}
/* решта старих файлів (знімки, стилі) – через сторінку 404 */
{let s=rd('404.html').replace(/<script>\/\* теку [^\n]*\n?/,'');const js=name===NEW
 ?`<script>/* теку tbzz перейменовано на wireless: старі посилання ведуть на нове місце */if(/^\\/${NEW}\\/(en\\/)?tbzz(\\/|$)/.test(location.pathname))location.replace(location.pathname.replace(/\\/tbzz(\\/|$)/,'/wireless/')+location.search+location.hash);`
 :`<script>/* теку з лабораторними названо wireless, «Смереку» – smereka: старі посилання ведуть на нове місце */(function(){var b='/${OLD}/',p=location.pathname.slice(b.length),e=p.slice(0,3)==='en/'?'en/':'';p=p.slice(e.length);var t=/^ai-range\\//.test(p)?'smereka/'+p.slice(9):/^(guide|stand|gear|tasks)\\//.test(p)||/^[\\w.-]+\\.\\w+$/.test(p)&&p!=='index.html'?'wireless/'+p:'';if(t)location.replace(b+e+t+location.search+location.hash)})();`;
 s=s.replace(/\n(\/\* мову беремо з адреси)/,'\n'+js+'\n$1');wr('404.html',s)}
console.log('Адреса '+name+': змінено файлів '+n+(name===OLD?', переходів '+list.length*2+', копій '+copies.length*2:''));
