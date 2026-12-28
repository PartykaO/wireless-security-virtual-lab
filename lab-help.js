/* Adds the step list and the security part to a lab page. Content comes from lab-guides.js. */
(()=>{"use strict";
const page=location.pathname.split('/').pop()||'index.html',fixed={'wifi-security.html':2,'packet-analyzer-v2.html':2,'iot-security.html':3,'mobile-security.html':4,'sdr-modulation.html':5,'sdr-security.html':5}[page];
const byHash={channel:1,mod:1,measure:1,guide:1,frames:2,wifi:2,sdrLab:5,perimeter:6,signatures:7,flightlog:8,gnss:9,audit:10,resilience:10};
const main=document.querySelector('main');if(!main||!window.TBZZ_GUIDES)return;
const css=document.createElement('style');css.textContent='.lab-help{margin:0 0 14px;padding:13px 16px;background:#0b3337;color:#e8f1fb;border:1px solid #35607a;border-radius:12px;font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}.lab-help .lh-top{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap}.lab-help .lh-top b{font-size:16px;flex:1 1 220px}.lab-help a{color:#8fe9e4!important}.lab-help a.lh-main{background:#7edbdc;color:#0b2230!important;padding:8px 14px;border-radius:8px;font-weight:700;text-decoration:none}.lab-help details{margin-top:9px;border-top:1px solid #2c4a60;padding-top:8px}.lab-help summary{cursor:pointer;font-weight:650;color:#cfe3f5}.lab-help ol,.lab-help ul{margin:7px 0;padding-left:23px}.lab-help li{margin:4px 0;color:#d5e2f0}.lab-help p{margin:7px 0;color:#d5e2f0}@media print{.lab-help{display:none}}';
document.head.append(css);const box=document.createElement('section');box.className='lab-help';box.setAttribute('aria-label','Інструкція до роботи');main.prepend(box);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function show(){
  const n=fixed||byHash[location.hash.slice(1)],g=window.TBZZ_GUIDES.find(g=>g.n===n);box.hidden=!g;if(!g||box.dataset.n===String(n))return;box.dataset.n=n;
  const pageParams=new URLSearchParams(location.search),assigned=Number(fixed?pageParams.get('v'):pageParams.get('case')),tail=Number.isInteger(assigned)&&assigned>=1&&assigned<=(n===10?30:99)?'&v='+assigned:'';
  const u='./guide.html?lab='+n+tail;
  function forward(url){
   if(!tail)return url;
   const dst=new URL(url,location.href);
   dst.searchParams.set(dst.pathname.endsWith('/index.html')?'case':'v',assigned);
   return dst.href;
  }
  const prompt30=["На вкладці «Канал» задайте n = 2. Запишіть потужність на відстані 5 м, потім на 10 м. Решту параметрів залиште незмінними.","Застосуйте варіант. На вкладці «02 Кадри» відкрийте маяки точок A і B. Для кожної знайдіть обидва біти.","Створіть запис свого варіанта. Виберіть тільки перший пристрій. Знайдіть у його подіях два різні поля й запишіть значення.","Створіть журнал. На вкладці «03 Журнал мережі» знайдіть першу зміну стільника. Якщо зміни немає, порівняйте перший і останній рядки.","Відкрийте запис A. Увімкніть вікно Ганна. Порівняйте вигляд одного й того самого піка для 256 і 2048 точок. Не змінюйте масштаб.","Виберіть набір і першу подію. Для тих самих трьох показів порахуйте, скільки з них досягають кожного порога.","Виберіть перший запис із двома видимими сплесками. Порахуйте клітинки вздовж осі часу для обох інтервалів і переведіть їх у мілісекунди.","Виберіть один сеанс із повідомленням «Стан». Від 2000 мс відніміть мітку останнього такого повідомлення. Порівняйте вік із двома межами.","В одному сеансі знайдіть дві секунди, для яких є покази ГНСС та одометра. Для кожної запишіть час, обидва покази й модуль різниці.","Виберіть варіант від 1 до 30. Для перших двох вимог знайдіть у журналі відповідний факт або вкажіть, якого запису бракує."][n-1];
  box.innerHTML='<div class="lh-top"><b>ЛР '+n+' · '+esc(g.short)+'</b><a class="lh-main" href="'+u+'#record">До протоколу ↗</a></div><p><b>30 хв · обов’язкова частина</b></p><p>'+esc(prompt30)+'</p><details><summary>Додаткові вправи та матеріали</summary>'+
    '<p class="lh-sims">Симулятори: '+g.sims.map(s=>'<a href="'+esc(forward(s[0]))+'">'+esc(s[1])+'</a>').join(' · ')+'</p>'+
    '<details><summary>Теорія до досліду</summary><p>'+esc(g.know[0])+'</p><p>'+esc(g.ex)+'</p><a target="_blank" rel="noopener" href="'+u+'#prep">Пояснення та самоперевірка у новій вкладці ↗</a></details>'+
    '<details><summary>Кроки роботи ('+g.steps.length+')</summary><ol>'+g.steps.map((s,i)=>'<li><a href="'+u+'#step'+(i+1)+'">'+esc(s.t)+'</a>. '+esc(s.ok)+'</li>').join('')+'</ol></details>'+
    '<details><summary>Кібербезпека в цій роботі</summary><p><b>Захищаємо:</b> '+esc(g.sec.asset)+' <b>Загроза:</b> '+esc(g.sec.threat)+'</p><p>Дайте відповіді за своїми результатами:</p><ol>'+g.sec.tasks.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol><p><a href="'+u+'#security">Відкрити безпекову частину</a> · <a href="./cyber-defense.html?lab='+n+tail+'">Перевірити політики захисту</a></p></details></details>';
}
// A restored draft must not leave the section menu pointing at another lab.
const menu=()=>{const q=document.getElementById('quickTab'),h=location.hash.slice(1);if(q&&h&&[...q.options].some(o=>o.value===h))q.value=h};menu();
// A link from the instruction brings the student's variant; a saved draft is never replaced.
const own=+new URLSearchParams(location.search).get('v'),field=document.getElementById('variant');
if(fixed&&field&&own>0&&own<100&&+field.value!==own){
  const near=document.getElementById('apply'),btn=near&&near.closest('.panel')?.contains(field)?near:document.getElementById('load'),old=field.value,ask=window.confirm;let kept=false;
  window.confirm=()=>{kept=true;return false};try{field.value=own;btn?.click()}finally{window.confirm=ask}if(kept)field.value=old;
}
show();addEventListener('hashchange',show);document.addEventListener('click',()=>setTimeout(show,0));
})();

