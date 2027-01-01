'use strict';
(() => {
const en=document.documentElement.lang==='en';
const t=(ua,eg)=>en?eg:ua;
const $=s=>document.querySelector(s);
// Time, recommended answer, then parallel records with title, evidence, question, choices, rationale.
const cases=[
['07:00',1,
['Захист шпиталю',['Реєстратура й гостьова мережа мають спільний сегмент.','Система обліку пацієнтів працює.','Підтверджених інцидентів немає.'],'Яку зміну запропонувати першою?',['Змінити назву спільної мережі.','Відокремити гостьовий доступ і перевірити потрібні медичні сервіси.','Вимкнути всі точки доступу на час зміни.'],'Сегментація обмежує доступ гостей до медичних систем. Перевірка потрібних з’єднань допомагає зберегти роботу реєстратури.'],
['Hospital security',['Admissions and guest Wi-Fi share a network segment.','Patient registration is online.','No incident has been confirmed.'],'Which change should you propose first?',['Rename the shared network.','Separate guest access and verify essential medical services.','Disable all access points for the shift.'],'Segmentation restricts guest access to medical systems. Testing required connections helps keep admissions running.']],
['07:12',2,
['Стійкість зв’язку',['Основний канал втрачає 18 зі 100 пакетів.','Резервний канал втрачає 1 зі 100.','Допустима втрата для повідомлень за умовою вправи — до 2%.'],'Що робити з терміновими повідомленнями?',['Чекати до кінця зміни.','Перезапустити обидва канали одночасно.','Скористатися перевіреним резервом і підтвердити отримання.'],'Резервний канал вкладається у встановлену для вправи межу. Окреме підтвердження потрібне, бо втрата навіть одного пакета можлива.'],
['Link resilience',['Primary link lost 18 of 100 packets.','Backup link lost 1 of 100.','The exercise permits at most 2% loss for messages.'],'How should urgent messages be handled?',['Wait until the shift ends.','Restart both links at once.','Use the tested backup and confirm delivery.'],'The backup meets the exercise limit. Confirm delivery because individual packets may still be lost.']],
['07:18',0,
['Радіозавади',['На двох приймачах рівень шуму зріс на 12 дБ.','Частка повторних передавань зросла з 3% до 21%.','О 07:17 запрацював новий генератор.'],'Що записати в журналі?',['Є ознаки завад. Зіставити час подій і перевірити можливі джерела.','Підтверджено навмисне глушіння.','Причину встановлено — генератор.'],'Зростання шуму й кількості повторів узгоджується із завадами. Збіг у часі ще не встановлює причину чи намір.'],
['Radio interference',['Noise rose by 12 dB at two receivers.','Retransmissions increased from 3% to 21%.','A new generator started at 07:17.'],'What should the log say?',['Possible interference. Compare timestamps and check plausible sources.','Deliberate jamming confirmed.','The generator is the proven cause.'],'Noise and retries are consistent with interference. Timing alone cannot establish the cause or intent.']],
['07:27',1,
['Моніторинг БпЛА',['Акустичний класифікатор видав оцінку 0,82 для БпЛА.','Відеокамера тимчасово недоступна.','Поруч працює техніка.'],'Який статус має подія?',['Ворожий БпЛА підтверджено.','Непідтверджене сповіщення. Передати черговому для незалежної перевірки.','Хибна тривога через відсутність відео.'],'Оцінка моделі не встановлює належність об’єкта. Відсутність відео залишає прогалину в даних.'],
['UAV monitoring',['An acoustic classifier returned a UAV score of 0.82.','The camera is temporarily unavailable.','Machinery is running nearby.'],'How should this event be labelled?',['Hostile UAV confirmed.','Unverified alert. Request an independent check by the duty officer.','False alarm because no video is available.'],'A model score cannot establish affiliation. Missing video leaves an evidence gap.']],
['07:35',0,
['Довіра до GNSS',['Машина стоїть біля шпиталю.','GNSS показує стрибок на 480 м за 2 с.','Одометр не зафіксував руху.'],'Як позначити нові координати?',['Сумнівні. Зберегти останню перевірену позицію з часом і запросити звірку.','Точні, бо повідомлення найновіше.','Підтверджена підміна сигналу.'],'Незалежні показники суперечать новій позиції. Стрибок не встановлює механізм збою. Попередня точка теж потребує позначки часу.'],
['GNSS integrity',['A vehicle is parked at the hospital.','GNSS reports a 480 m jump in 2 seconds.','The odometer shows no movement.'],'How should the new coordinates be marked?',['Questionable. Keep the last verified fix with its timestamp and request a check.','Accurate because the report is recent.','Confirmed spoofing.'],'Independent observations contradict the new position. The jump alone cannot identify the cause. The previous fix also needs a timestamp.']],
['07:42',2,
['Спільна оцінка сенсорів',['Панелі A і B показують тривогу з одного приймача R1.','Приймач R2 повідомив про норму 14 хв тому.','У вправі дані чинні 5 хв.'],'Скільки незалежних актуальних джерел підтверджують тривогу?',['Два, адже є дві панелі.','Жодного, бо R2 показав норму.','Одне. Потрібне свіже незалежне вимірювання.'],'A і B дублюють R1. Звіт R2 застарів, тому його не можна використати для висновку про поточний стан.'],
['Sensor fusion',['Displays A and B show the same alert from receiver R1.','R2 reported normal conditions 14 minutes ago.','Reports are valid for 5 minutes in this exercise.'],'How many independent current sources support the alert?',['Two because there are two displays.','None because R2 reported normal conditions.','One. Request a fresh independent measurement.'],'A and B duplicate R1. The report from R2 is too old to assess current conditions.']],
['08:00',1,
['Передавання зміни',['Резервний канал доступний.','Причина завад невідома.','Дані GNSS досі потребують перевірки.'],'Який підсумок передати наступній команді?',['Усі системи в нормі, бо доступний резерв.','Передати стан каналів, невизначеність, час подій і відповідальних за перевірку.','Повідомити про підтверджену координовану атаку.'],'Робочий резерв підтримує зв’язок. Наступній команді потрібні окремі факти, відкриті питання й чітка відповідальність за наступну перевірку.'],
['Shift handover',['The backup link is available.','The cause of interference remains unknown.','GNSS data still need verification.'],'What should the next team receive?',['All systems normal because the backup works.','Link status, uncertainties, event times and assigned follow-up checks.','A report of a confirmed coordinated attack.'],'The backup keeps communications available. The next team needs facts, open questions and named responsibilities for verification.']]
];
$('.range-path a:first-child').textContent=t('Усі кіберполігони','All cyber ranges');
$('.range-path a:nth-child(2)').textContent=t('Курс ТБЗЗ','TBZZ course');
$('.range-path a:last-child').textContent=t('Декларація про ШІ','AI disclosure');
$('footer .wrap').innerHTML=`<p class="authorship"><strong>${t('Авторка ідеї, концепції та навчальних вправ — Ольга Партика.','Olha Partyka conceived the project, developed its educational concept and wrote the exercises.')}</strong></p><section class="ai-note"><h2>${t('Використання ШІ','Use of AI')}</h2><p>${t('Утілити цей задум допомогли інструменти генеративного ШІ Claude, ChatGPT і Codex. Їх використано для програмування, підготовки текстів і графіки, перекладу англійською й тестування.','The generative AI tools Claude, ChatGPT and Codex helped bring this concept to life. They were used for programming, preparing texts and graphics, English translation and testing.')}</p><a href="../ranges/#ai" target="_blank" rel="noopener">${t('Повна декларація про використання ШІ →','Full AI disclosure →')}</a></section>`;
const title=t('Польовий шпиталь','Field hospital');
document.title=title+' · SMEREKA Tactical Range';
$('#intro').innerHTML='<div class="tag">'+t('Навчальна зміна / 01','Training shift / 01')+'</div><h1>'+title+'</h1><p>'+t('Ви відповідаєте за зв’язок у польовому шпиталі. Ухваліть сім рішень за даними чергової зміни. Після кожного вибору ви отримаєте пояснення.','You are responsible for communications at a field hospital. Make seven decisions using the duty log. Each choice comes with an explanation.')+'</p><small>'+t('Синтетичні дані · Самоперевірка без оцінки за курс','Synthetic data · Ungraded practice')+'</small>';
$('#back').textContent=t('← До цивільного полігону','← Return to the civilian range');
const box=$('#task'), answers=[];
const record=i=>cases[i][en?3:2];
function render(){
 const n=answers.length;
 $('.steps').innerHTML=cases.map((_,i)=>'<i class="'+(i<n?'done':i===n?'now':'')+'"></i>').join('');
 if(n===cases.length){
  box.innerHTML='<div class="tag">'+t('Зміну завершено','Shift complete')+'</div><h2>'+t('Правильних рішень','Correct decisions')+' · '+answers.filter(Boolean).length+' / '+n+'</h2><p>'+t('Підготуйте короткий звіт. Що команда знає напевно? Що варто перевірити і хто це зробить?','Prepare a short handover. What does the team know for sure? What needs checking, and who will do it?')+'</p><ul class="data">'+answers.map((ok,i)=>'<li>'+cases[i][0]+' · '+record(i)[0]+' — '+(ok?t('правильно','correct'):t('повторіть','review')+'<p>'+record(i)[4]+'</p>')+'</li>').join('')+'</ul><button class="next">'+t('Пройти ще раз','Try again')+'</button>';
  $('.next').onclick=()=>{answers.length=0;render();box.focus()};return;
 }
 const [name,data,q,choices,why]=record(n),[time,right]=cases[n];
 box.innerHTML='<div class="row"><div class="tag">'+t('Рішення','Decision')+' 0'+(n+1)+' / 07</div><div class="clock">'+time+'</div></div><h2>'+name+'</h2><div class="grid"><aside class="panel"><div class="tag">'+t('Журнал зміни','Duty log')+'</div><ul class="data">'+data.map(d=>'<li>'+d+'</li>').join('')+'</ul></aside><section><h3>'+q+'</h3><div id="opts">'+choices.map((s,i)=>'<button><span class="num">'+String.fromCharCode(65+i)+'</span>'+s+'</button>').join('')+'</div><div id="result" tabindex="-1" role="status"></div></section></div>';
 const buttons=[...document.querySelectorAll('#opts button')];
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(x=>x.disabled=true);
  const ok=i===right;
  answers.push(ok);
  b.className=ok?'yes':'no';buttons[right].className='yes';
  const result=$('#result');
  result.innerHTML='<div class="explain"><strong>'+(ok?t('Правильно','Correct'):t('Варто обрати ','Best choice is ')+String.fromCharCode(65+right))+'</strong><p>'+why+'</p></div><button class="next">'+(answers.length===cases.length?t('Підсумки зміни','Review shift'):t('Далі →','Next →'))+'</button>';
  result.focus();$('.next').onclick=()=>{render();box.focus();box.scrollIntoView()};
 });
}
render();
})();
