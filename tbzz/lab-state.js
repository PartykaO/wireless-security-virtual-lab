/* Local simulator drafts v2. No external transfer; files are not stored. */
(()=>{"use strict";
const eligible=e=>!["file","button","submit","reset","image","password","hidden"].includes(e.type);
function fields(){let list=[...document.querySelectorAll("main input,main select,main textarea")].filter(eligible),counts={};return list.map(el=>{let section=el.closest("section,[id].work"),scope=section?.id||"main",base=scope+":"+el.tagName;let k=el.id?"id:"+el.id:base+":"+(counts[base]=(counts[base]||0)+1);return [k,el]})}
/* У списках зберігаємо ще й номер пункту: текст пунктів в іншій мовній версії інший. Чого не вдалося відновити, не стираємо. */
const kept=new Map();
function values(){return Object.fromEntries(fields().map(([k,e])=>[k,["checkbox","radio"].includes(e.type)?{checked:e.checked}:e.tagName!=="SELECT"?{value:e.value}:kept.has(e)&&kept.get(e)[1]===e.selectedIndex?kept.get(e)[0]:{value:e.value,i:e.selectedIndex}]))}
function fill(saved){if(!saved||typeof saved!=="object")return;for(const [k,e] of fields()){let x=saved[k];if(!x)continue;if(["checkbox","radio"].includes(e.type)&&typeof x.checked==="boolean")e.checked=x.checked;else if(typeof x.value!=="string")continue;else if(e.tagName!=="SELECT")e.value=x.value.slice(0,20000);else if([...e.options].some(o=>o.value===x.value)){e.value=x.value;kept.delete(e)}else if(/[^\d.,−-]/.test(x.value)&&Number.isInteger(x.i)&&e.options[x.i]){e.selectedIndex=x.i;kept.delete(e)}else if(x.value)kept.set(e,[x,e.selectedIndex])}}
function attach(opts){const requested=Number(new URLSearchParams(location.search).get("v"));
 const perVariant=!opts.key.startsWith("practicum")&&Number.isInteger(requested)&&requested>=1&&requested<=99;
 let key="tbzz.sim.v2."+opts.key+(perVariant?".v"+requested:""),restoring=true,timer,notice=document.createElement("div");notice.className="ws-draft-status";notice.setAttribute("role","status");let text=document.createElement("span"),reset=document.createElement("button");reset.type="button";reset.textContent="Очистити локальну чернетку";notice.append(text,reset);let main=document.querySelector("main");if(main)main.prepend(notice);else document.body.append(notice);
 function message(x){text.textContent=x}
 function save(){if(restoring)return;clearTimeout(timer);try{let state=opts.snapshot?opts.snapshot():{};if(state===null){message("Імпортовані записи не зберігаються. Експортуйте звіт перед виходом.");return}localStorage.setItem(key,JSON.stringify({version:2,fields:values(),state,tab:document.querySelector("[data-tab][aria-selected=true]")?.dataset.tab||null}));message("Чернетку збережено в цьому браузері.")}catch(e){message("Локальне сховище недоступне. Збережіть звіт вручну.")}}
 try{let d=JSON.parse(localStorage.getItem(key)||"null");if(d?.version===2){opts.restore?.(d,fill);fill(d.fields);opts.after?.(d,fill);message("Локальну чернетку відновлено.")}else message("Автозбереження ввімкнено. На спільному ПК очистьте чернетку після роботи.")}catch(e){message("Чернетку не відновлено; перевірте дані або почніть заново.")}
 restoring=false;function schedule(){if(restoring)return;clearTimeout(timer);timer=setTimeout(save,250)}for(let n of ["input","change","click","submit"])document.addEventListener(n,schedule);window.addEventListener("pagehide",save);reset.onclick=e=>{e.stopPropagation();if(confirm("Видалити чернетку цієї роботи? Завантажені файли залишаться.")){restoring=true;clearTimeout(timer);try{localStorage.removeItem(key)}catch(e){}location.reload()}};
 return {save,fill}
}
window.TBZZDraft={attach,fill};
})();
