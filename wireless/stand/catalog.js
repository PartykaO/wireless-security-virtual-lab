/* Перелік робіт: спільний для кабінету, стенда й панелі викладача. */
(function(root){
const L=[
 {n:1,t:'Параметри радіоканалу',q:'Як зміниться потужність сигналу, якщо подвоїти відстань?',topic:1,rig:'Вимірювач рівня',lec:'Лекція 1, розділи 1, 3–6',full:'Визначення параметрів радіоканалу та оцінювання дальності впевненого приймання',old:'index.html#channel'},
 {n:2,t:'Захист мереж Wi-Fi',q:'Чи однаковий захист пропонують дві точки доступу?',topic:2,rig:'Аналізатор кадрів',lec:'Лекція 2, розділи 2, 4–7',full:'Визначення режиму захисту бездротової мережі за її службовим трафіком',old:'wifi-security.html'},
 {n:3,t:'Профілі пристроїв IoT',q:'За якими ознаками можна розпізнати пристрій?',topic:3,rig:'Приймач IoT',lec:'Лекція 3, розділи 2–8',full:'Відновлення профілю пристрою Інтернету речей за його радіообміном',old:'iot-security.html'},
 {n:4,t:'Стільникові мережі',q:'Що змінилося під час переходу між стільниками?',topic:4,rig:'Тестовий проїзд',lec:'Лекція 4, розділи 1–4; лекція 6, розділ 4',full:'Визначення ідентифікаторів і параметрів стільникової мережі за даними симулятора',old:'mobile-security.html'},
 {n:5,t:'Частота, смуга та модуляція',q:'Як налаштування спектра впливає на видимість піків?',topic:5,rig:'Аналізатор спектра',lec:'Лекція 5, розділи 1–7; лекція 1, розділ 2',full:'Визначення центральної частоти, смуги та типу модуляції невідомого сигналу',old:'sdr-modulation.html'},
 {n:6,t:'Моніторинг передавачів',q:'Коли детектор подасть сигнал?',topic:6,rig:'Мережа сенсорів',lec:'Лекція 6, розділи 1–6; лекція 7, розділ 7',full:'Побудова детектора несанкціонованого передавача та оцінювання його помилок',old:'index.html#perimeter'},
 {n:7,t:'Радіосигнатури БпЛА',q:'Чим тривалість сплеску відрізняється від періоду?',topic:7,rig:'Водоспад 2,4 ГГц',lec:'Лекція 7, розділи 2–4 і 7',full:'Виявлення присутності безпілотного апарата за записом радіоефіру',old:'index.html#signatures'},
 {n:8,t:'Розпізнавання платформи',q:'Чи можна довіряти останньому повідомленню про режим?',topic:7,rig:'Монітор телеметрії',lec:'Лекція 7, розділи 2, 6 і 10',full:'Розпізнавання типу платформи та визначення меж застосовності радіометоду',old:'index.html#flightlog'},
 {n:9,t:'Цілісність навігаційних даних',q:'Чи однаково два датчики оцінюють положення?',topic:8,rig:'Монітор ГНСС',lec:'Лекція 8, розділи 2–8',full:'Виявлення факту глушіння або підміни навігаційного сигналу за записом приймача',old:'index.html#gnss'},
 {n:10,t:'Аудит захищеності вузла',q:'Як відрізнити порушення від браку доказів?',topic:8,rig:'Стіл аудитора',lec:'Лекція 8, розділи 9–13; лекція 7, розділи 8 і 10; лекція 2, розділ 7; лекція 4, розділ 7',full:'Оцінювання захищеності вузла зв’язку та обґрунтування заходів захисту',old:'index.html#audit'}
];
const PH=[['predict','Прогноз',3],['measure','Вимір',10],['analyse','Аналіз',8],['defend','Захист',5],['conclude','Висновок',4]];
/* уміння, які показує карта прогресу */
const SK={m:'Вимірювати',a:'Рахувати й розпізнавати',d:'Захищати',e:'Доводити висновок'};
const C={L,PH,SK,ver:'4.2',
 key:(n,v)=>'tbzz.stand.v1.'+n+'.'+v,
 read(n,v){try{return JSON.parse(localStorage.getItem(C.key(n,v))||'null')}catch{return null}},
 /* обраний варіант: одне число на всі роботи */
 variant(){try{const o=JSON.parse(localStorage.getItem('tbzz.academy.variant')||'{}')||{};return Number.isInteger(o.regular)&&o.regular>0&&o.regular<100?o.regular:0}catch{return 0}},
 setVariant(v){try{const o=JSON.parse(localStorage.getItem('tbzz.academy.variant')||'{}')||{};o.regular=v;if(!o.audit)o.audit=(v-1)%30+1;localStorage.setItem('tbzz.academy.variant',JSON.stringify(o))}catch{}},
 theme(){let t=null;try{t=localStorage.getItem('tbzz.theme')}catch{}return t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'},
 setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('tbzz.theme',t)}catch{}}
};
root.CAT=C;if(typeof module!=='undefined')module.exports=C;else C.setTheme&&document.documentElement&&(document.documentElement.dataset.theme=C.theme());
/* після першого відкриття сторінки доступні й без інтернету */
if(typeof window==='object'&&'serviceWorker' in navigator&&window===window.top&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('../sw.js').catch(()=>{}));
})(typeof window==='object'?window:globalThis);
