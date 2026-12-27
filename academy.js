/* Local self-assessment, independent of the course grade or the LMS. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const all=(sel,scope=document)=>[...scope.querySelectorAll(sel)];
const labs=all('.lab'), keys=['tbzz.lab.progress.v1','tbzz.academy.variant'];
let state={},variants={},ok=true;
function get(k){try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{ok=false;return {}}}
function message(){$('storageNotice').textContent=ok?'Позначки зберігаються на цьому пристрої.':'Сховище недоступне. Завантажте позначки перед закриттям вкладки.'}
function put(k,d){try{localStorage.setItem(k,JSON.stringify(d))}catch{ok=false}message()}
function steps(id){return state[id]||[false,false,false]}
function load(){
 const raw=get(keys[0]);state={};variants=get(keys[1]);
 labs.forEach(({dataset:{id}})=>{if(Array.isArray(raw[id]))state[id]=[0,1,2].map(j=>raw[id][j]===true)});
 message();render()
}
function num(n){
 const v=variants[n===10?'audit':'regular'];return Number.isInteger(v)&&v>=1&&v<=(n===10?30:99)?v:0;
}
function address(path,n){
 let v=num(n);if(!v)return path;
 let [page,hash]=path.split('#'),[base,qs]=page.split('?'),p=new URLSearchParams(qs||'');
 p.set(base.endsWith('index.html')?'case':'v',String(v));
 return base+'?'+p.toString()+(hash?'#'+hash:'')
}
const textNorm=v=>v.toLocaleLowerCase('uk').replace(/[‐‑–—\s-]/g,'');
function apply(){
 const q=textNorm($('search').value),topic=$('topic').value,f=$('filter').value;let count=0;
 labs.forEach(c=>{
  let n=steps(c.dataset.id).filter(Boolean).length;
  let show=(!q||textNorm(c.dataset.search+' '+c.textContent).includes(q))&&(topic==='all'||c.dataset.theme===topic)&&({all:true,new:n===0,doing:n===1||n===2,todo:n<3,done:n===3})[f];
  c.hidden=!show;if(show)count++;
 });
 $('total').textContent=count;$('matches').textContent='Показано '+count+' із 10 робіт';$('empty').hidden=count>0
}
function clearSearch(){$('search').value='';$('filter').value=$('topic').value='all';apply()}
function render(){
 let done=0,doing=0,first=0,started=0;
 $('stepsList').replaceChildren();
 labs.forEach(c=>{
  const i=Number(c.dataset.id),s=steps(i),n=s.filter(Boolean).length;
  const type=n===3?'done':n?'doing':'new';
  if(n===3)done++;else{if(!first)first=i;if(n){doing++;if(!started)started=i}}
  $('state'+i).className='tag '+type;
  $('state'+i).textContent=n===3?'Завершено':n?'У процесі · '+n+'/3':'Не розпочато';
  $('rail').children[i-1].className=type;
  all('[data-check]',c).forEach(el=>el.checked=s[+el.dataset.check]);
  let row=document.createElement('a');row.href='#lab'+i;
  row.textContent='ЛР '+i+' · '+c.querySelector('h3').textContent;
  let count=document.createElement('span');count.textContent=n+'/3';row.append(count);$('stepsList').append(row);
 });
 all('a[data-path]').forEach(a=>a.setAttribute('href',address(a.dataset.path,+a.dataset.n)));
 $('count').textContent=done+' з 10';$('percent').textContent=done*10+'%';$('rail').setAttribute('aria-valuenow',done);
 $('progressText').textContent='Завершено '+done+' із 10. У процесі — '+doing+'. Залишилося виконати '+(10-done)+'.';
 const pick=started||first;
 $('next').href=pick?address('./guide.html?lab='+pick,pick):'#progress';
 $('cta').textContent=pick?(doing||done?'Продовжити · ЛР '+pick:'Почати з ЛР 1'):'Переглянути прогрес';
 $('varName').textContent=num(1)?'Варіант '+num(1)+(num(10)&&num(10)!==num(1)?' / '+num(10):''):num(10)?'ЛР 10 · '+num(10):'Мій варіант';
 apply()
}
function expand(c,open){
 const btn=c.querySelector('.more');btn.setAttribute('aria-expanded',String(open));
 $('extra'+c.dataset.id).hidden=!open;c.classList.toggle('expanded',open)
}
labs.forEach(c=>{
 c.querySelector('.more').onclick=()=>expand(c,!c.classList.contains('expanded'));
 all('[data-check]',c).forEach(el=>el.onchange=()=>{
  const id=c.dataset.id,s=steps(id).slice();s[+el.dataset.check]=el.checked;state[id]=s;put(keys[0],state);render()
 })
});
$('topic').onchange=$('filter').onchange=apply;
$('resetFilters').onclick=()=>{clearSearch();$('search').focus()};
$('search').oninput=()=>{apply();if($('labs').hidden){location.hash='labs'}};
$('search').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const a=document.querySelector('article.lab:not([hidden]) h3 a');if(a)a.focus()}};
function menu(open){document.body.classList.toggle('mobileMenu',open);$('openMenu').setAttribute('aria-expanded',String(open));$('veil').hidden=!open;
 if(matchMedia('(max-width:980px)').matches){$('sidebar').inert=!open;document.querySelector('.shell').inert=open;if(open)$('closeMenu').focus();else if($('sidebar').contains(document.activeElement))$('openMenu').focus()}
 else{$('sidebar').inert=false;document.querySelector('.shell').inert=false}
}
menu(false);matchMedia('(max-width:980px)').addEventListener('change',()=>menu(false));
$('openMenu').onclick=()=>menu(true);$('closeMenu').onclick=$('veil').onclick=()=>{menu(false);$('openMenu').focus()};
all('#sidebar a').forEach(a=>a.addEventListener('click',()=>menu(false)));
document.addEventListener('keydown',e=>{
 if($('variant').open)return;
 if(e.key==='Escape'&&!$('veil').hidden){menu(false);$('openMenu').focus()}
 if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,select,textarea')){e.preventDefault();menu(false);$('search').focus()}
});
$('varBtn').onclick=()=>{$('regular').value=num(1)||'';$('audit').value=num(10)||'';$('variant').showModal()};
$('cancel').onclick=()=>$('variant').close();
$('clear').onclick=()=>{$('regular').value=$('audit').value='';$('regular').focus()};
$('variantForm').onsubmit=e=>{
 e.preventDefault();if(!$('variantForm').reportValidity())return;
 variants={regular:Number($('regular').value),audit:Number($('audit').value)};
 put(keys[1],variants);render();$('variant').close()
};
$('reset').onclick=()=>{
 if(!confirm('Скинути лише позначки самоперевірки всіх робіт? Файли звітів і чернетки залишаться.'))return;
 state={};put(keys[0],state);render()
};
$('export').onclick=()=>{
 const payload={version:1,course:'ТБЗЗ',type:'self-reported progress',labs:labs.map(c=>({lab:+c.dataset.id,steps:steps(c.dataset.id),completed:steps(c.dataset.id).every(Boolean)}))};
 const u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
 let a=document.createElement('a');a.href=u;a.download='TBZZ_progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)
};
function show(){
 const hash=location.hash.slice(1),lab=/^lab(10|[1-9])$/.test(hash);
 const target=lab?'labs':/^topic[1-8]$/.test(hash)?'topics':['illustrated-guide','devices'].includes(hash)?'help':['topics','labs','progress','practice','help'].includes(hash)?hash:'overview';
 const home=target==='overview';
 $('overview').hidden=document.querySelector('.meter').hidden=!home;
 all('section.area').forEach(el=>el.hidden=home?el.id!=='labs':el.id!==target);
 let active;all('#sidebar a:not(.logo)').forEach(el=>{el.removeAttribute('aria-current');if(el.getAttribute('href')==='#'+target){el.setAttribute('aria-current','page');active=el}});
 $('crumb').textContent=active?.textContent||'Огляд курсу';document.title=$('crumb').textContent+' · ТБЗЗ';
 if(lab||home)clearSearch();if(lab)expand($(hash),true);
 if(target!=='labs'&&!home)clearSearch();
 if(lab||/^topic[1-8]$/.test(hash)||hash==='devices')$(hash).scrollIntoView({block:'start'});else window.scrollTo(0,0)
}
window.addEventListener('hashchange',show);
window.addEventListener('storage',e=>{if(keys.includes(e.key)||e.key===null)load()});
window.addEventListener('pageshow',e=>{if(e.persisted)load()});
load();show();
})();
