/* Поділ коду й розмітки на фрагменти для перекладу та зворотне складання.
   Фрагмент – текст між блоковими тегами. У ньому {0}, {1} – вставлені значення, <1>…</1> – теги з атрибутами, <b>, <i>, <br> лишаються як є. */
'use strict';
const acorn=require('acorn');
const CYR=/[\u0400-\u04FF]/;
/* невидимі позначки вставок усередині тексту */
const P0=0xE000,isP=c=>{const k=c.charCodeAt(0);return k>=P0&&k<P0+2000},ph=i=>String.fromCharCode(P0+i);
const INLINE=/^(a|b|i|em|strong|small|span|sub|sup|code|kbd|u|s|q|abbr|mark|var|br|wbr|bdi|time|output|samp)$/i,VOID=/^(br|wbr|img|input|hr|meta|link|source|path|circle|rect|line|polyline|polygon|use|stop|col|area|base|embed|param|track)$/i;
const TAG=/<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
/* обов’язково повертає рядок; tr(фрагмент) дає переклад або той самий текст */
function text(s,tr){
 if(!CYR.test(s))return s;
 const T=[];let p=0,m;TAG.lastIndex=0;while((m=TAG.exec(s))){if(m.index>p)T.push({t:'x',s:s.slice(p,m.index)});T.push(m[1]?{t:'g',s:m[0],n:m[1].toLowerCase(),close:m[0][1]==='/',void:VOID.test(m[1])||/\/>$/.test(m[0])}:{t:'k',s:m[0]});p=TAG.lastIndex}if(p<s.length)T.push({t:'x',s:s.slice(p)});
 let out='',run=[];const flush=()=>{if(run.length){out+=run.some(x=>x.t==='x'&&CYR.test(x.s))?piece(run,tr):run.map(x=>x.t==='g'?attrs(x.s,tr):x.s).join('');run=[]}};
 for(const x of T){if(x.t==='x'||x.t==='g'&&INLINE.test(x.n))run.push(x);else{flush();out+=x.t==='k'?(CYR.test(x.s)?'':x.s):attrs(x.s,tr)}}flush();return out}
const attrs=(s,tr)=>CYR.test(s)?s.replace(/([a-zA-Z_:][-\w:.]*)(\s*=\s*)("[^"]*"|'[^']*')/g,(w,n,e,q)=>CYR.test(q)?n+e+q[0]+plain(q.slice(1,-1),tr).split(q[0]).join(q[0]==='"'?'&quot;':'&#39;')+q[0]:w):s;
/* звичайний рядок без тегів */
function plain(s,tr){return s.split(/(\r?\n)/).map(x=>{if(!CYR.test(x))return x;const a=/^\s*/.exec(x)[0],b=/\s*$/.exec(x)[0];return a+local(x.slice(a.length,x.length-b.length),tr)+b}).join('')}
/* вставки нумеруємо з нуля в кожному фрагменті */
function local(s,tr){const map=[],k=[...s].map(c=>{if(!isP(c))return c;let i=map.indexOf(c);if(i<0)i=map.push(c)-1;return'{'+i+'}'}).join(''),r=tr(k);return r===undefined?s:r.replace(/\{(\d+)\}/g,(w,i)=>map[i]??w)}
function piece(run,tr){
 run=run.slice();let pre='',post='';
 for(;;){const a=run[0],b=run[run.length-1];
  if(a&&a.t==='x'&&!CYR.test(a.s)&&/^\s*$/.test(a.s)){pre+=a.s;run.shift();continue}
  if(b&&b!==a&&b.t==='x'&&/^\s*$/.test(b.s)){post=b.s+post;run.pop();continue}
  if(a&&a.t==='g'&&a.void&&run.length>1){pre+=attrs(a.s,tr);run.shift();continue}
  if(b&&b!==a&&b.t==='g'&&b.void){post=attrs(b.s,tr)+post;run.pop();continue}
  /* зайві закривальні теги на початку, відкривальні в кінці */
  if(a&&a.t==='g'&&a.close&&run.length>1){pre+=a.s;run.shift();continue}
  if(b&&b!==a&&b.t==='g'&&!b.close&&!b.void){post=attrs(b.s,tr)+post;run.pop();continue}
  if(a&&b&&a!==b&&a.t==='g'&&!a.close){/* тег охоплює весь фрагмент або не закритий у ньому */let d=0,j=0;for(;j<run.length;j++){const x=run[j];if(x.t!=='g'||x.void)continue;d+=x.close?-1:1;if(!d)break}if(j===run.length-1){pre+=attrs(a.s,tr);post=b.s+post;run.shift();run.pop();continue}if(j>=run.length){pre+=attrs(a.s,tr);run.shift();continue}}
  if(b&&a!==b&&b.t==='g'&&b.close){let d=0,j=run.length-1;for(;j>=0;j--){const x=run[j];if(x.t!=='g'||x.void)continue;d+=x.close?1:-1;if(!d)break}if(j<0){post=b.s+post;run.pop();continue}}
  break}
 let n=0;const tg=[],st=[],k=run.map(x=>{if(x.t==='x')return x.s.replace(/\s*\n\s*/g,' ');const bare=/^<\/?[a-z]+\s*\/?>$/i.test(x.s);if(x.close){const o=st.pop();return o&&!o.bare?'</'+o.i+'>':x.s}if(bare){if(!x.void)st.push({bare:true});return x.s}const i=++n;tg[i]=attrs(x.s,tr);if(x.void)return'<'+i+'/>';st.push({i,n:x.n});tg['c'+i]='</'+x.n+'>';return'<'+i+'>'}).join('');
 const a=/^\s*/.exec(k)[0],b=/\s*$/.exec(k)[0],r=local(k.slice(a.length,k.length-b.length),tr);
 return pre+a+r.replace(/<(\/?)(\d+)(\/?)>/g,(w,c,i)=>c?tg['c'+i]:tg[i])+b+post}

/* ---------- JavaScript ---------- */
const isStr=n=>n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral';
const hasStr=n=>isStr(n)||n.type==='BinaryExpression'&&n.operator==='+'&&!n.paren&&(hasStr(n.left)||isStr(n.right));
function js(src,tr,o={}){
 const com=[],ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:o.module?'module':'script',allowReturnOutsideFunction:true,allowHashBang:true,onComment:(b,t,s,e)=>com.push([s,e,t,b]),preserveParens:true});
 const rep=[];for(const[s,e,t,b]of com)if(CYR.test(t))rep.push([s,e,b&&/\n/.test(t)?'\n':'']);
 const flat=n=>{if(n.type==='BinaryExpression'&&n.operator==='+'&&hasStr(n))return[...flat(n.left),...flat1(n.right)];return[n]},flat1=n=>[n];
 const q=(s,c)=>c+s.replace(/\\/g,'\\\\').split(c).join('\\'+c).replace(/\n/g,'\\n').replace(/\r/g,'\\r').replace(/\u2028/g,'\\u2028').replace(/[\ufeff\u00a0\u202f\u2009\u200b]/g,x=>'\\u'+x.charCodeAt(0).toString(16).padStart(4,'0'))+c;
 const out=(a,b,R)=>{let r='',p=a;for(const[s,e,t]of R.filter(x=>x[0]>=a&&x[1]<=b).sort((x,y)=>x[0]-y[0])){if(s<p)continue;r+=src.slice(p,s)+t;p=e}return r+src.slice(p,b)};
 const sub=n=>{const R=[];visit(n,R);return out(n.start,n.end,[...R,...rep])};
 function chain(n,R){
  /* операнди ланцюжка: рядки й вирази */
  const parts=flat(n),units=[];let s='';
  for(const x of parts){if(x.type==='Literal'&&typeof x.value==='string')s+=x.value;else if(x.type==='TemplateLiteral')x.quasis.forEach((y,i)=>{s+=y.value.cooked;if(i<x.expressions.length){units.push({n:x.expressions[i],tpl:true});s+=ph(units.length-1)}});else{units.push({n:x});s+=ph(units.length-1)}}
  if(!CYR.test(s))return false;
  if(o.skip&&o.skip(s,src,n)){for(const u of units)visit(u.n,R);return true}
  /* рядок із переносами й без тегів (термінал, TXT): перекладаємо кожен рядок окремо, щоб переноси лишилися */
  const r=(/\n/.test(s)&&!/<[a-z!\/]/i.test(s)?plain:text)(s,tr),one=parts.length===1,tpl=one&&n.type==='TemplateLiteral',first=src[parts.find(x=>x.type==='Literal'&&typeof x.value==='string')?.start]||"'";
  let code='';
  if(tpl)code='`'+[...r].map(c=>isP(c)?'${'+sub(units[c.charCodeAt(0)-P0].n)+'}':c==='`'?'\\`':c==='\\'?'\\\\':c==='$'?'\\$':c).join('').replace(/\\\$(?!\{)/g,'$')+'`';
  else{const L=[];let buf='';for(const c of r){if(isP(c)){if(buf){L.push(q(buf,first));buf=''}const u=units[c.charCodeAt(0)-P0],t=sub(u.n);L.push({t,u})}else buf+=c}if(buf||!L.length)L.push(q(buf,first));
   /* порядок вставок міг змінитися: ланцюжок має починатися з рядка, складні вирази – у дужках */
   const same=L.filter(x=>x.t!==undefined).every((x,i,A)=>!i||units.indexOf(A[i-1].u)<units.indexOf(x.u));
   const need=x=>x.u.tpl||!same||/^(BinaryExpression|ConditionalExpression|LogicalExpression|AssignmentExpression|ArrowFunctionExpression|SequenceExpression)$/.test(x.u.n.type);
   if(typeof L[0]!=='string'&&!(same&&parts[0]===L[0].u.n))L.unshift(first+first);
   code=L.map((x,i)=>typeof x==='string'?x:need(x)&&!(i===0&&same)?'('+x.t+')':x.t).join('+')}
  R.push([n.start,n.end,code]);return true}
 function visit(n,R){
  if(!n||typeof n.type!=='string')return;
  if(n.type==='ImportDeclaration'||n.type==='ExportAllDeclaration')return;
  if(n.type==='TaggedTemplateExpression'){visit(n.tag,R);n.quasi.expressions.forEach(x=>visit(x,R));if(n.quasi.quasis.some(x=>CYR.test(x.value.raw)))o.warn&&o.warn('tagged',src.slice(n.start,n.start+80));return}
  if(n.type==='BinaryExpression'&&n.operator==='+'&&hasStr(n)||isStr(n)){if(chain(n,R))return;
   if(n.type==='BinaryExpression'){visit(n.left,R);visit(n.right,R);return}if(n.type==='TemplateLiteral')n.expressions.forEach(x=>visit(x,R));return}
  if(n.type==='Literal'&&n.regex&&CYR.test(n.regex.pattern))o.warn&&o.warn('regex',src.slice(n.start,n.end));
  if(n.type==='Identifier'&&CYR.test(n.name))o.warn&&o.warn('name',n.name);
  for(const k in n){if(k==='type'||k==='start'||k==='end'||k==='regex'||k==='value'&&n.type==='Literal')continue;const x=n[k];if(Array.isArray(x))x.forEach(y=>y&&typeof y.type==='string'&&visit(y,R));else if(x&&typeof x.type==='string')visit(x,R)}}
 const R=[];visit(ast,R);return out(0,src.length,[...R,...rep])}

/* ---------- HTML: скрипти окремо, решта як текст ---------- */
function html(src,tr,o={}){
 return src.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/gi).map(p=>{
  const m=/^<script\b([^>]*)>([\s\S]*?)<\/script>$/i.exec(p);if(m)return m[2].trim()&&!/type\s*=\s*["']?(application\/|text\/(?!javascript))/i.test(m[1])?'<script'+m[1]+'>'+js(m[2],tr,{...o,module:/type=["']?module/.test(m[1])}).replace(/<\/script/gi,'<\\/script')+'</script>':p;
  if(/^<style/i.test(p))return css(p,tr);return text(p,tr)}).join('')}
const css=(s,tr)=>s.replace(/\/\*[\s\S]*?\*\//g,c=>CYR.test(c)?'':c).replace(/content:\s*("[^"]*"|'[^']*')/g,(w,q)=>CYR.test(q)?'content:'+q[0]+plain(q.slice(1,-1),tr)+q[0]:w);
module.exports={js,html,text,plain,css,CYR};
