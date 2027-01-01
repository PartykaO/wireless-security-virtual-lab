/* ЛР 5. Частота, смуга та модуляція: аналізатор спектра. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const FS=2000,MODS=['BPSK','QPSK','8PSK','16QAM'],F=(x,d=1)=>(x>0?'+':'')+K.fmt(x,d);
const F0=2440;
/* Реєстр передавачів об'єкта. Зерно окреме, тож решта чисел варіанта така сама, як була.
   Три випадки: частоти немає в реєстрі, частота є, але години інші, дозвіл чинний. Є й рядок-пастка для того, хто загубить мінус у зсуві */
const HRS=[[8,18],[7,15],[22,5],[20,6]],MIC=[[8,18],[9,13],[14,20]],inH=(h,t)=>{const m=t[0]*60+t[1],a=h[0]*60,b=h[1]*60;return a<b?m>=a&&m<=b:m>=a||m<=b},hr=h=>h?K.pad(h[0])+':00–'+K.pad(h[1])+':00':'завжди';
const reg=d=>{const r=K.rng(d.v*4049+17),st=['none','time','ok'][d.v%3],R=[],r10=x=>Math.round(x/10)*10,s=Math.sign(d.fw-d.f1),h=HRS[K.int(r,0,3)],add=(who,a,b,h)=>R.push({who,lo:Math.min(r10(a),r10(b)),hi:Math.max(r10(a),r10(b)),h});
 let t;do t=[K.int(r,0,23),K.int(r,1,59)];while(inH(h,t)!==(st==='ok'));
 /* сусідні смуги не перекриваються, а край будь-якої смуги далі від лінії, ніж похибка вимірювання */
 add('Телеметрія',d.f1-(s<0?8:18),d.f2+(s>0?8:18),null);add('Канал даних',d.f3-90,d.f3+90,null);
 if(st==='none')add('Датчик воріт',d.fw+s*24,d.fw+s*(24+K.int(r,3,5)*10),h);else add('Датчик воріт',d.fw-s*13,d.fw+s*K.int(r,16,27),h);
 const m=-d.fw;if(Math.abs(m-d.f3)>125)add('Мікрофон',m-20,m+20,st==='ok'?MIC.find(q=>!inH(q,t)):null);else add('Мікрофон',820,860,MIC[d.v%2]);
 return{st,t,at:K.pad(t[0])+':'+K.pad(t[1]),rows:R.sort((a,b)=>a.lo-b.lo)}};
const make=v=>{const d=base(v);d.reg=reg(d);d.fa=+(F0+d.fw/1000).toFixed(4);return d};
const base=v=>{const r=K.rng(v*7919+5),bin=FS/2048,b=K.int(r,-700,-330),f1=(b+.37)*bin,D=K.int(r,40,74)/10,s=r()<.5?-1:1;
 return {v,f1,f2:f1+D,D,fw:f1+s*K.int(r,38,66)+.3,f3:K.int(r,16,58)*10,mod:MODS[(v*3+Math.floor(v/4))%4],a1:.4,a2:.3,aw:.4*10**(-47/20),seed:v*31+7}};
const points=m=>({BPSK:[[1,0],[-1,0]],QPSK:[1,3,5,7].map(k=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]),'8PSK':Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]),'16QAM':[-3,-1,1,3].flatMap(a=>[-3,-1,1,3].map(b=>[a/Math.sqrt(10),b/Math.sqrt(10)]))})[m];
const lab={n:5,make,
 cols:[['f','Зсув частоти, кГц'],['p','Рівень, дБ'],['N','Точок ШПФ'],[r=>r.w==='hann'?'Ганна':'прямокутне','Вікно'],['g','Підсилення, дБ']],
 row:r=>({t:'ШПФ '+r.N+', '+(r.w==='hann'?'вікно Ганна':'прямокутне вікно')+', підсилення '+r.g+' дБ',d:F(r.f)+' кГц, '+K.fmt(r.p)+' дБ',h:F(r.f)+' <em>кГц</em>'+K.fmt(r.p)+' <em>дБ</em>'}),
 check(v,s,d=make(v)){
  const R=s.rows,a=s.ans,at=(f,t,q)=>R.some(r=>K.near(r.f,f,t)&&q(r)),x1=K.num(a.b1),x2=K.num(a.b2),D=K.num(a.D),w=K.num(a.fa),g=d.reg,row=g.rows.find(q=>d.fw>q.lo&&d.fw<q.hi);
  /* останній запис із дрібною сіткою, що не потрапив на жодну лінію пари */
  const l1=at(d.f1,.9,r=>r.N>=2048),l2=at(d.f2,.9,r=>r.N>=2048),fine=R.filter(r=>r.N>=2048).pop(),off=fine&&!K.near(fine.f,d.f1,.9)&&!K.near(fine.f,d.f2,.9)?'Записано '+F(fine.f)+' кГц, а це не одна з двох найвищих ліній. Натисніть «Наступний пік».':l1!==l2?'Одну лінію записано. Ще раз натисніть «Наступний пік» і запишіть другу.':null;
  return [
   {id:'r1',s:'measure',k:'m',name:'Пік за 256 точок ШПФ',ok:R.some(r=>r.N===256&&r.f>d.f1-9&&r.f<d.f2+9)||null},
   {id:'r2',s:'measure',k:'m',name:'Перша лінія пари за 2048 точок або більше',ok:l1||null,note:l1?null:off},
   {id:'r3',s:'measure',k:'m',name:'Друга лінія пари за 2048 точок або більше',ok:l2||null,note:l1&&!l2?off:null},
   {id:'b1',s:'analyse',k:'a',name:'Крок сітки за 256 точок',ok:a.b1?K.near(x1,7812.5,8):null,say:K.near(x1,7.8125,.02)?'Це значення в кілогерцах. Запишіть у герцах.':'Поділіть 2 000 000 Гц на кількість точок.',want:'2 000 000 / 256 = 7812,5 Гц'},
   {id:'b2',s:'analyse',k:'a',name:'Крок сітки за 2048 точок',ok:a.b2?K.near(x2,976.5625,1.6):null,say:K.near(x2,.9766,.01)?'Це значення в кілогерцах. Запишіть у герцах.':'Точок увосьмеро більше, тож крок має бути увосьмеро меншим.',want:'2 000 000 / 2048 = 976,6 Гц'},
   {id:'D',s:'analyse',k:'a',name:'Відстань між лініями',ok:a.D?K.near(Math.abs(D),d.D,1.05):null,say:'Відніміть менший зсув частоти від більшого. Візьміть два записи за 2048 точок або більше.',want:K.fmt(d.D)+' кГц (похибка до 1 кГц допустима)'},
   {id:'mod',s:'analyse',k:'a',name:'Модуляція широкого сигналу',ok:a.mod?a.mod===d.mod:null,say:'Порахуйте скупчення точок на сузір’ї: 2, 4, 8 чи 16.',want:d.mod},
   {id:'w1',s:'defend',k:'m',name:'Слабку лінію записано за підсилення 27 дБ або більше',ok:at(d.fw,1.3,r=>r.g>=27)||null,say:'Потрібен запис слабкої лінії осторонь від пари.'},
   {id:'w2',s:'defend',k:'m',name:'Ту саму лінію записано за підсилення 18 дБ або менше',ok:at(d.fw,1.3,r=>r.g<=18)||null,say:'Зменште підсилення й запишіть ту саму лінію ще раз.'},
   {id:'art',s:'defend',k:'a',name:'Походження ліній по боках пари',ok:a.art?a.art==='imd':null,say:'Порівняйте, на скільки децибелів вони впали, коли підсилення зменшилося на 12 дБ.',want:'спотворення перевантаженого приймача'},
   {id:'fa',s:'defend',k:'d',name:'Частота справжнього слабкого передавача',ok:a.fa?K.near(w,d.fa,.003):null,say:K.near(w,F0-d.fw/1000,.004)?'Зсув від’ємний, тож частота нижча за 2440 МГц.':K.near(w,d.fw,2)||K.near(w,-d.fw,2)?'Це зсув у кілогерцах. Поділіть його на 1000 й додайте до 2440 МГц.':K.near(w,F0+d.fw,2)?'Зсув записано в кілогерцах. Поділіть його на 1000.':K.near(w,F0+(d.f2+d.D)/1000,.002)||K.near(w,F0+(d.f1-d.D)/1000,.002)?'Ця лінія зникає, якщо зменшити підсилення. Шукайте ту, що лишається.':K.near(w,F0+d.f1/1000,.002)||K.near(w,F0+d.f2/1000,.002)?'Це одна з двох сильних ліній. Потрібна слабка, осторонь від них.':K.near(w,d.fa,.006)?'Запишіть точніше: три знаки після коми.':'Потрібна лінія, яку видно за обох підсилень осторонь від пари. До 2440 МГц додайте її зсув, поділений на 1000.',want:'2440 − '+K.fmt(-d.fw/1000,3)+' = '+K.fmt(d.fa,3)+' МГц'},
   {id:'reg',s:'defend',k:'d',name:'Статус передавача за реєстром',ok:a.reg?a.reg===g.st:null,say:'Знайдіть рядок, у межах якого лежить частота передавача. Потім порівняйте години з часом запису.',want:g.st==='none'?'цієї частоти немає в жодному рядку':'рядок «'+row.who+'», години '+hr(row.h)+', запис о '+g.at+': '+(g.st==='ok'?'дозволено':'поза дозволеними годинами')},
   {id:'act',s:'defend',k:'d',name:'Дія чергового',ok:a.act?a.act===(g.st==='ok'?'note':'alarm'):null,say:a.act==='jam'?'Завада без дозволу незаконна й може зупинити власні системи об’єкта.':a.act==='skip'?'Рівень не показує відстані: прихований передавач навмисно працює з малою потужністю.':a.act==='alarm'?'Дозвіл чинний, тож підстав для тривоги немає.':'Передавання без дозволу або поза годинами – це подія, про яку повідомляють.',want:g.st==='ok'?'занести показ у журнал без тривоги':'зберегти запис, повідомити відповідального й шукати джерело'}]},
 solve(v){const d=make(v),q=(f,N,g,i)=>{const b=FS/N;return{i,f:+(Math.round(f/b)*b).toFixed(3),p:-20,N,w:'hann',g}};return{rows:[q(d.f1,256,30,1),q(d.f1,2048,30,2),q(d.f2,2048,30,3),q(d.fw,4096,30,4),q(d.fw,4096,15,5)],ans:{guess:'one',b1:'7812,5',b2:'976,6',D:K.fmt(d.D),mod:d.mod,art:'imd',fa:K.fmt(d.fa,3),reg:d.reg.st,act:d.reg.st==='ok'?'note':'alarm',text:'За 2048 точок видно дві лінії на відстані '+K.fmt(d.D)+' кГц. Слабка лінія лишається за меншого підсилення, тому вона справжня. Її частота '+K.fmt(d.fa,3)+' МГц, час запису '+d.reg.at+'.'}}},
 evidence:(v,s)=>[...s.rows.map(r=>F(r.f)),...s.rows.map(r=>K.fmt(r.f)),s.ans.D,s.ans.fa,s.ans.b2,s.ans.mod],
 know:['Крок частотної сітки Δf = f<sub>д</sub> / N, де f<sub>д</sub> – частота дискретизації, N – кількість точок ШПФ. Більше точок означає довший запис і дрібніший крок.','Вікно Ганна зменшує витік сильного сигналу в сусідні частоти, але вдвічі розширює саму лінію.','Коли підсилення зменшують на 1 дБ, справжня лінія падає на 1 дБ, а спотворення третього порядку – приблизно на 3 дБ.','Частота в ефірі дорівнює частоті центра плюс зсув. Зсув у кілогерцах ділять на 1000, щоб додати до мегагерців.','Рівень не показує відстані. Слабкий сигнал може належати прихованому передавачу поруч.'],
 about:'Верхній графік – спектр: частота по горизонталі, рівень по вертикалі. Нижче водоспад: нові рядки з’являються зверху. Жовта цифра – показ маркера.',
 steps:{
  predict:{title:'Одна лінія чи дві?',text:()=>'<p>Черговий радіопоста бачить на спектрі один високий пік. Напарник каже, що поруч працюють два передавачі, а аналізатор їх зливає.</p><p class="why">Приймач оцифровує смугу 2 МГц. Зараз аналізатор бере 256 точок.</p>',
   inputs:[{id:'guess',type:'pick',label:'Що покаже аналізатор, якщо взяти 2048 точок замість 256?',opts:[['two','Дві окремі лінії'],['one','Той самий один пік'],['high','Той самий пік, але вищий']]}]},
  measure:{title:'Розділіть пару ліній',text:()=>'<ul><li>Натисніть <span class="k">Наступний пік</span>: маркер стане на найвищу лінію. Запишіть її за <b>256</b> точок.</li><li>Виберіть <b>2048</b> точок або більше, звузьте <span class="k">Огляд</span> до 100 кГц.</li><li>Запишіть <b>обидві</b> найвищі лінії окремо.</li></ul>',
   where:['peak','fft','span'],
   hints:['Кожне натискання «Наступний пік» переводить маркер на наступну за висотою лінію.','Якщо лінії досі зливаються, перевірте, чи справді вибрано 2048 точок, і ввімкніть вікно Ганна.','Дві найвищі лінії стоять поруч. По боках можуть бути нижчі: до них повернемося в етапі «Захист».'],
   after:(d,s)=>'<b>Лінії дві</b>'+(s.ans.guess==='two'?'Ваш прогноз справдився. ':'Прогноз був інший, і саме для цього потрібен вимір. ')+'Сигнали не змінилися: змінилася лише здатність приладу їх розрізняти.'},
  analyse:{title:'Порахуйте роздільність',text:()=>'<p>Частота дискретизації дорівнює 2 000 000 Гц. 2048 точок – це довший відрізок запису: 1,024 мс замість 0,128 мс. Якби 256 точок доповнили нулями, сітка стала б густішою, але лінії не розділилися б.</p><p>Відстань між лініями візьміть із журналу.</p><p>Праворуч від центру видно широкий сигнал. Клавіша <span class="k">Вигляд</span> відкриває його сузір’я: кожна точка – один прийнятий символ.</p>',where:'view',
   inputs:[{id:'b1',label:'Крок сітки за 256 точок',unit:'Гц'},{id:'b2',label:'Крок сітки за 2048 точок',unit:'Гц',note:'Округліть до десятих.'},{id:'D',label:'Відстань між двома лініями',unit:'кГц'},{id:'mod',type:'pick',label:'Модуляція широкого сигналу',opts:[['BPSK','BPSK: 2 стани фази'],['QPSK','QPSK: 4 стани фази'],['8PSK','8PSK: 8 станів фази'],['16QAM','16-QAM: 16 станів, різні амплітуди']]}],
   hints:['Δf = 2 000 000 / N. Для 256 точок це кілька тисяч герців.','Щоб отримати відстань, відніміть зсув однієї лінії від зсуву іншої. Не загубіть знаки мінус.','На сузір’ї порахуйте окремі скупчення. Якщо вони стоять квадратною решіткою, амплітуда теж змінюється.'],
   solution:d=>'2 000 000 / 256 = 7812,5 Гц і 2 000 000 / 2048 = 976,6 Гц. Лінії стоять на '+F(d.f1)+' та '+F(d.f2)+' кГц.',
   after:d=>'<b>Чому 256 точок не вистачило</b>Лінії розділяє '+K.fmt(d.D)+' кГц, а крок сітки за 256 точок становить 7,8 кГц. Обидві потрапили в сусідні точки й злилися. Модуляція описує спосіб передавання, але не називає власника передавача.'},
  defend:{title:'Чужий передавач чи помилка приймача?',text:()=>'<p>На максимальному підсиленні з’явилися слабкі лінії. Частина з них народилася в самому приймачі. Одна належить справжньому передавачу.</p><ul><li>Знайдіть слабку лінію <b>осторонь від пари</b>, на відстані 30–70 кГц. Запишіть її.</li><li>Зменште <span class="k">Підсилення</span> на 12 дБ або більше й запишіть ту саму лінію знову.</li><li>Порахуйте її частоту в ефірі та звірте з реєстром передавачів об’єкта.</li></ul>',where:['win','gain','peak'],
   inputs:[{id:'art',type:'pick',label:'Що це за лінії по боках пари, на такій самій відстані від неї?',opts:[['tx','Ще два передавачі'],['imd','Спотворення перевантаженого приймача'],['noise','Випадковий шум']]},{id:'fa',label:'Частота справжнього слабкого передавача',unit:'МГц',note:'Три знаки після коми.',pre:d=>'<p class="note">Запис зроблено о <b>'+d.reg.at+'</b>, центр приймача – <b>2440 МГц</b>.</p><table class="reg"><tr><th>Реєстр</th><th>Частоти, МГц</th><th>Години</th></tr>'+d.reg.rows.map(q=>'<tr><td>'+q.who+'</td><td>'+K.fmt(F0+q.lo/1000,2)+'–'+K.fmt(F0+q.hi/1000,2)+'</td><td>'+hr(q.h)+'</td></tr>').join('')+'</table>'},{id:'reg',type:'pick',label:'Що каже про нього реєстр?',opts:[['ok','Дозволено: частота й години збігаються'],['time','Порушено умови: частота є, але години інші'],['none','Немає в реєстрі: частоту нікому не виділено']]},{id:'act',type:'pick',label:'Що зробить черговий?',opts:[['note','Занесе показ у журнал без тривоги'],['alarm','Збереже запис і налаштування, повідомить відповідального, шукатиме джерело'],['jam','Заглушить цю частоту, доки не знайдено джерела'],['skip','Нічого: сигнал слабкий, отже джерело далеко']]}],
   hints:['Прямокутне вікно розмиває сильний сигнал і ховає слабкий. Увімкніть вікно Ганна та щонайменше 2048 точок.','Поставте огляд 500 кГц і «Наступний пік» кілька разів, доки маркер не стане на лінію осторонь.','Зменште підсилення з 30 до 15 дБ. Лінія, що впала на 15 дБ, справжня. Лінії по боках пари падають утричі швидше й зникають.','Зсув −250 кГц – це 2440 − 0,250 = 2439,750 МГц. Так само порахуйте для своєї лінії.','Спершу знайдіть у реєстрі рядок за частотою, а вже потім порівняйте години з часом запису.'],
   solution:d=>'Справжня лінія стоїть на '+F(d.fw)+' кГц: за меншого підсилення вона лишається. Лінії на '+F(d.f1-d.D)+' та '+F(d.f2+d.D)+' кГц створив перевантажений приймач. Частота передавача '+K.fmt(d.fa,3)+' МГц. '+(d.reg.st==='none'?'У реєстрі її немає в жодному рядку, тож про передавач повідомляють.':d.reg.st==='time'?'Реєстр дозволяє її в інші години, а запис зроблено о '+d.reg.at+', тож про передавач повідомляють.':'Реєстр дозволяє її в цей час, тож досить запису в журналі.'),
   after:d=>'<b>Перевірка перед тривогою</b>Лінії 2f₁ − f₂ і 2f₂ − f₁ зникли разом із перевантаженням, а '+F(d.fw)+' кГц лишилася. '+(d.reg.st==='none'?'У реєстрі її немає, тож це подія. Слабкий рівень не заспокоює: прихований передавач навмисно працює з малою потужністю.':d.reg.st==='time'?'Частоту виділено, але на інші години. Можливо, власник порушив умови, а можливо, частотою скористався хтось інший. З’ясувати це допоможе пошук джерела.':'Дозвіл чинний, тож тривоги немає. Проте збіг із реєстром не доводить, хто саме передає: частоту може зайняти будь-хто.')},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, чому частина ліній існувала лише в приймачі, який передавач справжній і чи має він дозвіл.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої виміри. Натисніть на значення, щоб вставити його в текст.',ph:'Після зменшення підсилення …, тому …'}],
   hints:['Назвіть частоту передавача, час запису й те, що сталося з лініями після зменшення підсилення.','Поясніть, чого не доводить збіг із реєстром. Згадайте, які параметри приймача записують, щоб інший черговий міг повторити вимір.'],
   after:'<b>На реальному стенді</b>Перед порівнянням двох спектрів зафіксуйте частоту дискретизації, кількість точок, вікно й підсилення. З HackRF One це роблять ключами команди запису.'}},
 files:ctx=>[{label:'Запис I/Q, cf32',name:'TBZZ-LR5-V'+K.pad(ctx.v)+'.sigmf-data',type:'application/octet-stream',data:()=>new Blob([lab.iq(ctx.d,1<<17,30).buffer])},{label:'Опис запису SigMF',name:'TBZZ-LR5-V'+K.pad(ctx.v)+'.sigmf-meta',type:'application/json',data:()=>new Blob([lab.meta(ctx.d)])}],
 /* той самий ефір, що на екрані, безперервним записом для GNU Radio, Python або MATLAB */
 iq(d,n,g){const r=K.rng(d.seed+9),o=new Float32Array(2*n),G=10**((g-30)/20),L=[[d.a1,d.f1],[d.a2,d.f2],[d.aw,d.fw]].map(([a,f])=>[a,2*Math.PI*f/FS,r()*6.283]),w3=2*Math.PI*d.f3/FS,P=points(d.mod);let q=K.pick(r,P),nx=K.pick(r,P),p3=0;
  for(let i=0;i<n;i++){let x=0,y=0;for(const l of L){x+=l[0]*Math.cos(l[2]);y+=l[0]*Math.sin(l[2]);l[2]=(l[2]+l[1])%(2*Math.PI)}const k=i%16;if(!k){q=nx;nx=K.pick(r,P)}const u=k/16,e=u*u*(3-2*u),si=q[0]*(1-e)+nx[0]*e,sq=q[1]*(1-e)+nx[1]*e,cc=Math.cos(p3),ss=Math.sin(p3);p3=(p3+w3)%(2*Math.PI);x+=.05*(si*cc-sq*ss)+K.gauss(r)*.0011;y+=.05*(si*ss+sq*cc)+K.gauss(r)*.0011;x*=G;y*=G;const z=1-.24*Math.min(x*x+y*y,1.2);o[2*i]=x*z+K.gauss(r)*9e-5;o[2*i+1]=y*z+K.gauss(r)*9e-5}return o},
 meta:d=>JSON.stringify({global:{'core:datatype':'cf32_le','core:sample_rate':FS*1000,'core:version':'1.0.0','core:hw':'synthetic signal generator, no radio hardware','core:description':'TBZZ LR5 variant '+d.v+', synthetic training recording'},captures:[{'core:sample_start':0,'core:frequency':2440000000}],annotations:[]},null,2),
 /* сузір’я потрібне лише в аналізі: на інших кроках повертаємо спектр, бо клавіші виміру працюють тільки там */
 enter(step,ctx){if(ctx.st&&step!=='analyse')ctx.st.view='spec'},
 mount(ctx){
  const {d}=ctx,C=K.C,rnd=K.rng(d.seed),NB=new Float32Array(1<<16);for(let i=0;i<NB.length;i++)NB[i]=K.gauss(rnd);
  const st={N:256,w:'rect',g:30,m:0,c:0,span:2000,view:'spec',run:true},NS=[256,1024,2048,4096,8192],SP=[2000,500,100,40];
  let avg=null,avgN=0,wf=null,wctx=null,ph=[0,0,0],seen=[],sym=[];
  const pts=points(d.mod);
  const rnd2=K.rng(d.seed+1);
  function frame(){
   const N=st.N,re=new Float64Array(N),im=new Float64Array(N),g=10**((st.g-30)/20),win=K.windows[st.w](N),o=Math.floor(rnd2()*60000),o2=Math.floor(rnd2()*60000);
   const L=[[d.a1,d.f1],[d.a2,d.f2],[d.aw,d.fw]].map(([a,f],i)=>{const w=2*Math.PI*f/FS,p=rnd2()*6.283;return{c:a*Math.cos(p),s:a*Math.sin(p),dc:Math.cos(w),ds:Math.sin(w)}});
   const sp=16,w3=2*Math.PI*d.f3/FS;let ap=[0,0],p3=rnd2()*6.283,off=Math.floor(rnd2()*sp),q=K.pick(rnd2,pts),nx=K.pick(rnd2,pts);
   let ws=0;
   for(let i=0;i<N;i++){let x=0,y=0;for(const l of L){x+=l.c;y+=l.s;const t=l.c*l.dc-l.s*l.ds;l.s=l.c*l.ds+l.s*l.dc;l.c=t}
    const k=(i+off)%sp;if(k===0){q=nx;nx=K.pick(rnd2,pts)}const u=k/sp,e=u*u*(3-2*u),si=q[0]*(1-e)+nx[0]*e,sq=q[1]*(1-e)+nx[1]*e,cc=Math.cos(p3),ss=Math.sin(p3);p3+=w3;x+=.05*(si*cc-sq*ss);y+=.05*(si*ss+sq*cc);
    x+=NB[(o+i)&65535]*.0011;y+=NB[(o2+i)&65535]*.0011;x*=g;y*=g;const a=x*x+y*y,z=1-.24*Math.min(a,1.2);
    re[i]=(x*z+NB[(o2+3*i)&65535]*9e-5)*win[i];im[i]=(y*z+NB[(o+5*i)&65535]*9e-5)*win[i];ws+=win[i]}
   K.fft(re,im);const P=new Float64Array(N);for(let i=0;i<N;i++){const j=(i+N/2)%N;P[i]=(re[j]*re[j]+im[j]*im[j])/(ws*ws)}
   if(!avg||avg.length!==N){avg=P;avgN=1}else{avgN=Math.min(avgN+1,8);const a=1/avgN;for(let i=0;i<N;i++)avg[i]+=(P[i]-avg[i])*a}
   for(let i=0;i<24;i++){const c=K.pick(rnd2,pts),r=.07;sym.push([c[0]*1.02+K.gauss(rnd2)*r-c[1]*.04,c[1]*.98+K.gauss(rnd2)*r+c[0]*.04])}if(sym.length>700)sym.splice(0,sym.length-700);
   return P}
  const bin=()=>FS/st.N,idx=f=>K.clamp(Math.round(f/bin())+st.N/2,0,st.N-1),fr=i=>(i-st.N/2)*bin(),lev=f=>avg?K.dB(avg[idx(f)]):-120,x0=()=>st.c-st.span/2,x1=()=>st.c+st.span/2;
  const wipe=()=>{if(wctx){wctx.fillStyle='#000';wctx.fillRect(0,0,600,150)}};
  const reset=()=>{avg=null;seen=[];wipe();for(let i=0;i<4;i++)frame()};
  const clampC=()=>{const m=(FS-st.span)/2;st.c=K.clamp(st.c,-m,m)};
  function peaks(){if(!avg)return[];const a=Math.max(1,idx(x0())),b=Math.min(st.N-2,idx(x1())),fl=K.median(Array.from(avg.subarray(a,b+1),K.dB)),o=[];for(let i=a;i<=b;i++){const p=avg[i];if(p>=avg[i-1]&&p>avg[i+1]&&K.dB(p)>fl+9){const w=Math.max(2,Math.round(st.w==='hann'?2:1));let top=true;for(let j=Math.max(0,i-w);j<=Math.min(st.N-1,i+w);j++)if(avg[j]>p)top=false;if(top)o.push([fr(i),K.dB(p)])}}return o.sort((x,y)=>y[1]-x[1]).filter((p,i,A)=>!A.slice(0,i).some(q=>Math.abs(q[0]-p[0])<1.5*bin()))}
  let last=0;
  function draw(c,w,h,t){
   if(st.run&&(!avg||t-last>70)){last=t;const P=frame();if(st.view==='spec')fall(P)}else if(!avg)frame();
   if(st.view==='iq')return iq(c,w,h);
   const small=w<520,A={x:small?38:52,y:small?80:88,w:0,h:0,x0:x0(),x1:x1(),y0:-110,y1:0};A.w=w-A.x-(small?10:18);const H=h-A.y,wh=Math.round(H*(small?.3:.34));A.h=H-wh-46;
   const step=st.span>=2000?(small?500:200):st.span>=500?(small?100:50):st.span>=100?(small?20:10):5,xt=[];for(let f=Math.ceil(A.x0/step)*step;f<=A.x1;f+=step)xt.push(f);
   const ax=K.axes(c,{...A,xt,yt:[-100,-80,-60,-40,-20],fx:x=>F(x,0),fy:x=>K.fmt(x,0),yl:'дБ від повної шкали'});
   c.save();c.beginPath();c.rect(A.x,A.y,A.w,A.h);c.clip();
   const i0=Math.max(0,idx(A.x0)-1),i1=Math.min(st.N-1,idx(A.x1)+1);c.beginPath();const px=A.w/(i1-i0);
   if(px>=.8)for(let i=i0;i<=i1;i++){const x=ax.X(fr(i)),y=ax.Y(Math.max(-112,K.dB(avg[i])));i===i0?c.moveTo(x,y):c.lineTo(x,y)}
   else{let lx=-1,mx=-200;for(let i=i0;i<=i1;i++){const x=Math.round(ax.X(fr(i)));mx=Math.max(mx,K.dB(avg[i]));if(x!==lx){lx<0?c.moveTo(x,ax.Y(mx)):c.lineTo(x,ax.Y(mx));lx=x;mx=-200}}}
   c.strokeStyle=C.ch1;c.lineWidth=1.6;c.lineJoin='round';c.stroke();c.lineTo(ax.X(fr(i1)),A.y+A.h);c.lineTo(ax.X(fr(i0)),A.y+A.h);c.fillStyle='#ffd60a1f';c.fill();
   const m=fr(idx(st.m)),l=lev(m),mx=ax.X(m),my=ax.Y(l);if(m>=A.x0&&m<=A.x1){K.line(c,mx,A.y,mx,A.y+A.h,'#ffffff66',1,[3,4]);c.beginPath();c.moveTo(mx,my-3);c.lineTo(mx-8,my-17);c.lineTo(mx+8,my-17);c.closePath();c.fillStyle='#fff';c.fill()}c.restore();
   if(wf){c.imageSmoothingEnabled=false;c.drawImage(wf,A.x,A.y+A.h+34,A.w,wh);c.strokeStyle=C.grid2;c.strokeRect(A.x+.5,A.y+A.h+34.5,A.w,wh);if(m>=A.x0&&m<=A.x1)K.line(c,mx,A.y+A.h+34,mx,A.y+A.h+34+wh,'#ffffff55',1,[3,4])}
   head(c,w,small,F(m)+' кГц',K.fmt(l)+' дБ','Маркер');
   K.text(c,'крок '+K.fmt(bin()*1000,0)+' Гц',w-(small?10:18),small?58:62,{align:'right',size:small?15:17,color:C.dim});
   rig.say('Маркер '+F(m)+' кілогерців, рівень '+K.fmt(l)+' децибелів')}
  function head(c,w,small,a,b,t){const x=small?10:16;K.text(c,t,x,20,{size:15,color:C.dim});const q=K.text(c,a,x,small?50:56,{size:small?30:38,w:700,color:C.ch1});K.text(c,b,x+q+(small?14:22),small?50:56,{size:small?30:38,w:700,color:'#fff'});K.text(c,'центр 2440 МГц',w-(small?10:18),20,{align:'right',size:15,color:C.dim});if(!small)K.text(c,(st.w==='hann'?'вікно Ганна':'прямокутне вікно')+', '+st.N+' точок',w-18,41,{align:'right',size:17,color:C.text})}
  function fall(P){const W=600,H=150;if(!wf){wf=document.createElement('canvas');wf.width=W;wf.height=H;wctx=wf.getContext('2d');wctx.fillStyle='#000';wctx.fillRect(0,0,W,H)}
   wctx.drawImage(wf,0,0,W,H-1,0,1,W,H-1);const im=wctx.createImageData(W,1),a=x0(),s=st.span/W,fl=-104+st.g*.55;for(let x=0;x<W;x++){const i=Math.max(0,idx(a+x*s)),j=Math.max(i,idx(a+(x+1)*s)-1);let p=0;for(let k=i;k<=j;k++)if(P[k]>p)p=P[k];const v=K.clamp((K.dB(p)-fl)/72,0,1),q=Math.round(v*255)*3;im.data[x*4]=K.lut[q];im.data[x*4+1]=K.lut[q+1];im.data[x*4+2]=K.lut[q+2];im.data[x*4+3]=255}wctx.putImageData(im,0,0)}
  function iq(c,w,h){const s=Math.min(w-40,h-110),cx=w/2,cy=78+(h-100)/2,R=s/2;K.text(c,'Сузір’я сигналу біля '+F(d.f3,0)+' кГц',16,28,{size:20,w:700,color:'#fff'});K.text(c,'частоту й фазу вирівняно, 125 тисяч символів за секунду',16,48,{size:16,color:C.dim});
   for(const k of[-1,-.5,0,.5,1]){K.line(c,cx+k*R,cy-R,cx+k*R,cy+R,k?C.grid:C.grid2);K.line(c,cx-R,cy+k*R,cx+R,cy+k*R,k?C.grid:C.grid2)}c.fillStyle='#45d2ffb0';for(const p of sym)c.fillRect(cx+p[0]*R*.68-1.5,cy-p[1]*R*.68-1.5,3,3);K.text(c,'I',cx+R+6,cy+5,{size:17});K.text(c,'Q',cx-4,cy-R-6,{size:17})}
  const rig=new K.Rig(ctx.host,{title:'Аналізатор спектра',aria:'Спектр і водоспад смуги 2 МГц',draw,
   run:{get:()=>st.run,set:x=>st.run=x},
   keys:[
    {id:'marker',label:'Маркер',val:()=>F(fr(idx(st.m)))+' кГц',off:()=>st.view==='iq',param:{name:'Маркер, зсув від центру',get min(){return -FS/2},get max(){return FS/2-bin()},get step(){return bin()},get big(){return st.span/20},unit:'кГц',d:1,get:()=>fr(idx(st.m)),set:x=>{st.m=x;seen=[];if(x<x0()||x>x1()){st.c=x;clampC()}}}},
    {id:'peak',label:'Наступний пік',off:()=>st.view==='iq',press:()=>{const p=peaks();if(!p.length)return rig.toast('Піків у цьому огляді не видно.');/* рівні трохи коливаються, тож беремо найвищий із ще не показаних піків: жодного не пропустимо */let q=p.find(x=>!seen.some(f=>Math.abs(f-x[0])<1.6*bin()));if(!q){seen=[];q=p[0]}seen.push(q[0]);st.m=q[0];rig.pick('marker')}},
    {id:'span',label:'Огляд',val:()=>st.span>=1000?'2 МГц':st.span+' кГц',off:()=>st.view==='iq',press:()=>{st.span=SP[(SP.indexOf(st.span)+1)%SP.length];if(st.span<FS)st.c=st.m;clampC();seen=[];wipe()}},
    {id:'center',label:'Центр',val:()=>F(st.c,0)+' кГц',off:()=>st.view==='iq'||st.span===FS,param:{name:'Центр огляду',min:-1000,max:1000,get step(){return st.span/50},get big(){return st.span/5},unit:'кГц',d:0,get:()=>st.c,set:x=>{st.c=x;clampC();seen=[];wipe()}}},
    {id:'fft',label:'Точок ШПФ',val:()=>String(st.N),off:()=>st.view==='iq',press:()=>{st.N=NS[(NS.indexOf(st.N)+1)%NS.length];reset()}},
    {id:'win',label:'Вікно',val:()=>st.w==='hann'?'Ганна':'Прямокутне',off:()=>st.view==='iq',press:()=>{st.w=st.w==='hann'?'rect':'hann';reset()}},
    {id:'gain',label:'Підсилення',val:()=>st.g+' дБ',off:()=>st.view==='iq',param:{min:0,max:30,step:3,big:6,unit:'дБ',d:0,get:()=>st.g,set:x=>{if(x!==st.g){st.g=x;reset()}}}},
    {id:'view',label:'Вигляд',val:()=>st.view==='spec'?'Спектр':'Сузір’я',press:()=>{st.view=st.view==='spec'?'iq':'spec'}}],
   record:{small:'показ маркера · R',fn:()=>{const f=fr(idx(st.m));if(ctx.rows.some(r=>K.near(r.f,f,.002)&&r.N===st.N&&r.w===st.w&&r.g===st.g))return rig.toast('Цю точку з такими налаштуваннями вже записано.');return ctx.add({f:+f.toFixed(3),p:+lev(f).toFixed(1),N:st.N,w:st.w,g:st.g})}},
   state:r=>{r.lock(st.view==='iq'?'Поверніться до спектра':'');if(r.rec)r.rec.lastChild.textContent=st.view==='iq'?'лише у вигляді «Спектр»':'показ маркера · R'}});
  K.pointer(rig.canvas,{down:(x,y)=>{if(st.view!=='spec')return false;const small=rig.s.w<520,ax=small?38:52,aw=rig.s.w-ax-(small?10:18);if(x<ax-8||x>ax+aw+8||y<60)return false;return{ax,aw}},move:(x,y,o)=>{const f=x0()+K.clamp((x-o.ax)/o.aw,0,1)*st.span;st.m=f;seen=[];rig.pick('marker');rig.refresh();rig.redraw()},hover:()=>st.view==='spec'?'crosshair':'default'});
  st.m=fr(idx(d.f3+90));for(let i=0;i<6;i++)frame();rig.refresh();rig.play(12);
  ctx.st=st;ctx.peaks=peaks;return rig}
};
(root.LABS=root.LABS||{})[5]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
