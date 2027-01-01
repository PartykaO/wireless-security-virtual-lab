/* ЛР 4. Стільникові мережі: тестовий проїзд із сервісним екраном телефона. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const T=180,hx=(x,n)=>K.hex(x,n);
function make(v){
 const r=K.rng(v*3331+17),e1=K.int(r,70000,880000),e2=e1+K.int(r,3,60),same=v%2===0,type=v%3,tac=K.int(r,0x1100,0x6f00),p=()=>K.int(r,0,503);
 const C=[{e:e1,s:1},{e:same?e1:e2,s:2},{e:same?e2:e2+K.int(r,2,9),s:1}].map((c,i)=>({...c,i,id:c.e*256+c.s,tac:i<2?tac:tac+1,pci:p(),c:[14,78,142][i]+K.int(r,-5,5),top:-76-K.int(r,0,6),k:.36+r()*.08}));
 const gsm={lac:K.int(r,0x0a00,0x2f00),ci:K.int(r,0x1000,0xfff0)},fake={lac:K.int(r,0x7000,0xf000),ci:K.int(r,0x0001,0x0fff)},cow={e:e2+K.int(r,900,5000),s:1,tac:tac,pci:p()};cow.id=cow.e*256+1;
 const ph=C.map(()=>r()*6),lev=(c,t)=>c.top-c.k*Math.abs(t-c.c)-.0022*(t-c.c)**2+1.3*Math.sin(t/5+ph[c.i])+.8*Math.sin(t/2.3+2*ph[c.i]);
 const t0=v%4<2||type===1?K.int(r,112,126):K.int(r,22,30),L=type===2?16:13,R=[];let cur=0,hold=0,h1=0;
 for(let t=0;t<=T;t++){const lv=C.map(c=>lev(c,t));let b=[0,1,2].filter(i=>i!==cur).sort((x,y)=>lv[y]-lv[x])[0];if(lv[b]>lv[cur]+3){if(++hold>=2){cur=b;hold=0;if(!h1)h1=t;b=[0,1,2].filter(i=>i!==cur).sort((x,y)=>lv[y]-lv[x])[0]}}else hold=0;
  const c=C[cur];R.push({t,rat:'LTE',id:c.id,z:c.tac,pci:c.pci,p:Math.round(lv[cur]*2)/2,q:Math.round(lv[b]*2)/2,n:2+(t%7===3?1:0),enc:'EEA2',cell:cur,lv:lv.map(x=>Math.round(x*2)/2)})}
 const h=h1;/* незвичний відрізок не перетинає перший перехід */const a0=Math.abs(t0-h)<18||h>t0&&h<t0+L?K.int(r,h+16,h+20):t0;
 for(let t=a0;t<a0+L&&t<=T;t++){const o=R[t],w=Math.sin(t*1.7)*1.2;if(type===0)Object.assign(o,{rat:'GSM',id:fake.ci,z:fake.lac,pci:null,p:Math.round((R[a0-1].p+22+w)*2)/2,q:null,n:0,enc:'A5/0',cell:-1});else if(type===1)Object.assign(o,{id:cow.id,pci:cow.pci,z:cow.tac,p:Math.round((R[a0-1].p+6+w)*2)/2,cell:-2,n:3});else Object.assign(o,{rat:'GSM',id:gsm.ci,z:gsm.lac,pci:null,p:Math.round((-93+w)*2)/2,q:Math.round((-99+w)*2)/2,n:3,enc:'A5/3',cell:-3,lv:o.lv.map(x=>x-26)})}
 return{v,C,R,h,same,type,a0,a1:Math.min(T,a0+L-1),gsm,fake,cow,seed:v}}
const cell=o=>o.rat==='LTE'?hx(o.id,7):hx(o.id,4),IND=[['rat','Покоління знизилося до GSM'],['reg','Стільника або зони немає в реєстрі'],['nb','Сусідніх стільників не видно'],['enc','Шифрування вимкнено'],['lvl','Рівень різко зріс, на 20 дБ або більше']];
const want=d=>[['rat','reg','nb','enc','lvl'],['reg'],['rat']][d.type],CON=['sus','ask','norm'];
const lab={n:4,make,
 cols:[['t','Час, с'],['rat','Мережа'],[r=>cell(r),'Стільник, hex'],[r=>hx(r.z,4),'Зона, hex'],['p','Рівень, дБм'],[r=>r.q??'','Найсильніший сусід, дБм'],['n','Сусідів'],['enc','Шифрування']],
 row:r=>({t:K.fmt(r.t,0)+' с, '+r.rat+', зона '+hx(r.z,4)+', сусідів '+r.n+', '+r.enc,d:cell(r)+', '+K.fmt(r.p)+' дБм, сусід '+(r.q==null?'немає':K.fmt(r.q)+' дБм'),h:cell(r)+' <em>'+K.fmt(r.p)+' дБм</em>'+(r.q==null?'':'<em>сусід '+K.fmt(r.q)+'</em>')}),
 check(v,s,d=make(v)){
  const R=s.rows,a=s.ans,h=d.h,B=d.R[h-1],A=d.R[h],bf=R.filter(r=>r.t<h&&r.t>=h-3),af=R.filter(r=>r.t>=h&&r.t<=h+2),e1=Math.floor(B.id/256),e2=Math.floor(A.id/256),x=k=>K.num(a[k]),own=bf.map(r=>r.q-r.p);
  const ind=(a.ind||[]).slice().sort().join(),w=want(d).slice().sort().join();
  const eb=(k,o,e)=>({id:k,s:'analyse',k:'a',name:o===B?'Базова станція до переходу':'Базова станція після переходу',ok:a[k]?x(k)===e:null,say:x(k)===o.id?'Це весь ідентифікатор. Відкиньте два останні шістнадцяткові знаки – номер сектора.':'Візьміть перші п’ять шістнадцяткових знаків ідентифікатора й переведіть у десяткове число.',want:'0x'+hx(e,5)+' = '+e});
  return [
   {id:'bf',s:'measure',k:'m',name:'Останній показ перед першим переходом',ok:bf.length?true:null,note:!bf.length&&R.some(r=>r.t>=d.a0-1&&r.t<=d.a1+1)?'Це незвичний відрізок. Він знадобиться пізніше, а зараз потрібен перехід між стільниками LTE.':null},
   {id:'af',s:'measure',k:'m',name:'Перший показ після нього',ok:af.length?true:null},
   eb('enb1',B,e1),eb('enb2',A,e2),
   {id:'kind',s:'analyse',k:'a',name:'Вид переходу',ok:a.kind?a.kind===(e1===e2?'in':'out'):null,say:'Порівняйте два номери базових станцій.',want:e1===e2?'між секторами однієї станції':'між різними станціями'},
   {id:'dr',s:'analyse',k:'a',name:'Перевага нового стільника перед переходом',ok:a.dr?own.some(q=>K.near(Math.abs(x('dr')),q,.26))||K.near(Math.abs(x('dr')),B.q-B.p,.6):null,say:'У показі перед переходом відніміть рівень обслуговувального стільника від рівня найсильнішого сусіда.',want:K.fmt(B.q)+' − ('+K.fmt(B.p)+') = '+K.fmt(B.q-B.p)+' дБ'},
   {id:'an',s:'defend',k:'m',name:'Показ із незвичного відрізка',ok:R.some(r=>r.t>=d.a0&&r.t<=d.a1)||null,say:'Знайдіть на графіку відрізок, де змінюється стільник, якого не було на решті маршруту.'},
   {id:'ind',s:'defend',k:'d',name:'Ознаки незвичного відрізка',ok:(a.ind||[]).length?ind===w:null,say:'Звірте кожну ознаку з показом телефона. Позначте лише те, що справді видно в записі.',want:want(d).map(k=>IND.find(q=>q[0]===k)[1].toLowerCase()).join('; ')},
   {id:'con',s:'defend',k:'d',name:'Обережний висновок',ok:a.con?a.con===CON[d.type]:null,say:'Одна ознака має звичайні пояснення. Вагомим є збіг кількох незалежних.',want:['підозріла станція','нова станція, потрібне уточнення оператора','штатний перехід через слабке покриття'][d.type]},
   {id:'act',s:'defend',k:'d',name:'Дія користувача',ok:a.act?a.act==='2g':null,say:'У GSM телефон не перевіряє справжність мережі. Що це усуває?',want:'вимкнути 2G у налаштуваннях телефона'}]},
 solve(v){const d=make(v),h=d.h,q=(t,i)=>{const o=d.R[t];return{i,t,rat:o.rat,id:o.id,z:o.z,p:o.p,q:o.q,n:o.n,enc:o.enc}},B=d.R[h-1],A=d.R[h],e1=Math.floor(B.id/256),e2=Math.floor(A.id/256);return{rows:[q(h-1,1),q(h,2),q(d.a0+3,3)],ans:{guess:'more',enb1:String(e1),enb2:String(e2),kind:e1===e2?'in':'out',dr:K.fmt(B.q-B.p),ind:want(d),con:CON[d.type],act:'2g',text:'Стільник змінився з '+cell(B)+' на '+cell(A)+', покоління лишилося LTE. Бракує даних оператора про дозволені станції.'}}},
 evidence:(v,s)=>s.rows.flatMap(r=>[cell(r),K.fmt(r.p)]).concat(s.ans.enb1,s.ans.enb2),
 know:['Ідентифікатор стільника LTE (ECI) має 28 бітів: 20 бітів номера базової станції та 8 бітів номера сектора.','Телефон переходить, коли сусід стабільно сильніший за поточний стільник на кілька децибелів. Так мережа уникає зайвих перемикань.','У GSM телефон не перевіряє справжності мережі. У LTE та 5G автентифікація взаємна.'],
 about:'Угорі план поїздки: жовта лінія веде до стільника, який обслуговує телефон. Нижче рівні сигналу за три хвилини. Ручка пересуває телефон у часі.',
 steps:{
  predict:{title:'Телефон змінив стільник',text:()=>'<p>Телефон їде містом і тричі за поїздку змінює стільник. Колега хвилюється: «Хтось перехоплює зв’язок».</p>',
   inputs:[{id:'guess',type:'pick',label:'Чи є зміна стільника ознакою атаки?',opts:[['yes','Так, стільник не має змінюватися'],['no','Ні, ніколи'],['more','Сама по собі ні, потрібні додаткові ознаки']]}]},
  measure:{title:'Знайдіть перший перехід',text:()=>'<ul><li>Рухайте <span class="k">Час</span> і стежте за номером стільника.</li><li>Запишіть останній показ <b>перед</b> першим переходом між стільниками LTE та перший показ <b>після</b> нього.</li></ul>',where:['time','jump'],
   hints:['«До переходу» переносить на секунду перед найближчою зміною стільника.','Один крок ручки – одна секунда. Після переходу зробіть один крок уперед і запишіть ще раз.'],
   after:'<b>Перехід зафіксовано</b>Покоління зв’язку не змінилося, змінився лише стільник.'},
  analyse:{title:'Прочитайте ідентифікатор',text:()=>'<p>Ідентифікатор стільника LTE записано сімома шістнадцятковими знаками. Перші <b>п’ять</b> – номер базової станції, останні <b>два</b> – сектор.</p><p>Приклад: у числі <b>1A2B3</b>01 базова станція 0x1A2B3 = 107 187, сектор 1.</p>',where:'time',
   inputs:[{id:'enb1',label:'Номер базової станції до переходу, десятковий',unit:''},{id:'enb2',label:'Номер базової станції після переходу, десятковий',unit:''},{id:'kind',type:'pick',label:'Який це перехід?',opts:[['in','Між секторами однієї базової станції'],['out','Між різними базовими станціями']]},{id:'dr',label:'На скільки децибелів сусід був сильніший перед переходом?',unit:'дБ'}],
   hints:['Калькулятор телефона або комп’ютера в режимі програміста переводить HEX у DEC. Вручну: 0x1A2B3 = 1·65536 + 10·4096 + 2·256 + 11·16 + 3.','Перевагу рахують за показом «перед»: рівень сусіда мінус рівень поточного стільника.','Перехід відбувається, коли перевага тримається понад 3 дБ кілька секунд.'],
   solution:d=>{const B=d.R[d.h-1],A=d.R[d.h];return 'До переходу '+cell(B)+', після '+cell(A)+'.'},
   after:d=>'<b>Звичайна робота мережі</b>Сусід став сильнішим на '+K.fmt(d.R[d.h-1].q-d.R[d.h-1].p)+' дБ, і мережа перемкнула телефон. Так відбувається під час руху.'},
  defend:{title:'Незвичний відрізок',text:d=>'<p>Окрім звичайних переходів, у записі є відрізок зі стільником, якого не було на решті маршруту. Знайдіть і запишіть його.</p><table class="reg"><tr><th>Реєстр оператора</th><th>Стільник</th><th>Зона</th></tr>'+d.C.map(c=>'<tr><td>LTE</td><td class="mono">'+hx(c.id,7)+'</td><td class="mono">'+hx(c.tac,4)+'</td></tr>').join('')+'<tr><td>GSM</td><td class="mono">'+hx(d.gsm.ci,4)+'</td><td class="mono">'+hx(d.gsm.lac,4)+'</td></tr></table>',where:['time','jump'],
   inputs:[{id:'ind',type:'multi',label:'Які ознаки видно на цьому відрізку?',note:'Позначте всі, що підтверджує екран.',opts:IND},{id:'con',type:'pick',label:'Який висновок обґрунтований?',opts:[['sus','Підозріла станція: збіглося кілька незалежних ознак'],['ask','Нової станції немає в реєстрі, решта ознак звичайна: уточнити в оператора'],['norm','Штатний перехід через слабке покриття']]},{id:'act',type:'pick',label:'Що користувач може зробити, щоб телефон не приєднався до мережі без взаємної автентифікації?',opts:[['bt','Вимкнути Bluetooth'],['2g','Вимкнути 2G у налаштуваннях'],['sim','Замінити SIM-картку']]}],
   hints:['Подивіться на графік: відрізок виділено іншим кольором жовтої лінії обслуговування.','Порівняйте рівень на першій секунді відрізка з рівнем за секунду до нього.','Одна ознака – привід уточнити. Кілька незалежних разом – привід вважати станцію підозрілою.'],
   solution:d=>'Відрізок триває з '+d.a0+'-ї до '+d.a1+'-ї секунди.',
   after:d=>['<b>П’ять ознак разом</b>Рівень стрибнув, зона невідома, сусідів немає, шифрування вимкнено, покоління знизилося. Це підстава повідомити оператора й службу безпеки. Остаточний доказ може дати лише оператор або пеленгування.','<b>Невідома – ще не ворожа</b>Станції немає в реєстрі, але шифрування працює, сусідів видно, рівень звичайний. Так виглядає мобільна станція, яку оператор ставить під час ремонту.','<b>Старіша мережа без атаки</b>У тунелі LTE зникло, і телефон перейшов на відомий стільник GSM із шифруванням A5/3. Проте взаємної автентифікації в GSM немає, тож 2G краще вимкнути там, де він не потрібен.'][d.type]},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, що змінилося й що лишилося незмінним під час першого переходу, і якого доказу бракує, щоб назвати подію небезпечною.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої записи. Натисніть на значення, щоб вставити його в текст.',ph:'Стільник змінився з … на …, але …'}],
   hints:['Назвіть обидва ідентифікатори та покоління зв’язку.','Згадайте, хто знає напевно, чи справжня станція.'],
   after:'<b>На реальному стенді</b>Сервісний режим телефона показує ті самі величини. Записуйте час і місце кожної точки, інакше показ не можна зіставити з картою.'}},
 mount(ctx){
  const {d}=ctx,C=K.C,st={t:0,run:false};ctx.st=st;let last=0,geo=null;
  const path=u=>{const x=.04+.92*u;return[x,.6+.2*Math.sin(u*5.2+.4)-.12*Math.sin(u*11)]},TW=d.C.map((c,i)=>({x:[.14,.45,.8][i],y:[.24,.2,.27][i]}));if(d.same){TW[1]={x:TW[0].x+.17,y:.2};TW[0]={...TW[1]}}
  /* невідома станція стоїть на одному місці весь епізод: подалі від веж, їхніх написів і дороги */
  const spot=(c,s,w,X,Y)=>{let a=st.t,b=st.t;while(a>0&&d.R[a-1].cell<0)a--;while(b<T&&d.R[b+1].cell<0)b++;const m=path((a+b)/2/T),up=m[1]>=.7,y=up?.2:.88,x=X(m[0]),k=x>w*.6?-1:1;c.font=K.font(16,700);const half=c.measureText(s).width/2;
   const free=q=>q>half+6&&q<w-half-6&&(up?d.C.every((z,i)=>Math.abs(X(TW[i].x)-q)>half+22):Math.abs(path(K.clamp((q/w-.04)/.92,0,1))[1]-y)>.2);
   const q=[105,-105,80,-80,130,-130,55,-55,155,-155,180,-180].map(o=>x+o*k).find(free);return[q??K.clamp(x+105*k,64,w-64),Y(y)]};
  function draw(c,w,h,t){
   if(st.run&&t-last>110){last=t;st.t=st.t>=T?0:st.t+1;rig.refresh()}
   const small=w<520,o=d.R[st.t],m=small?10:16,an=o.cell<0,col=an?C.ch3:C.ch1,big=small?26:34;
   const items=[['Мережа',o.rat],['Стільник',cell(o)],['Рівень',K.fmt(o.p)+' дБм'],['Сусід',o.q==null?'немає':K.fmt(o.q)+' дБм']];let x=m;const gap=small?14:28;items.forEach(([l,s],i)=>{K.text(c,l,x,19,{size:15,color:C.dim});const q=K.text(c,s,x,19+big,{size:big,w:700,color:i===0&&o.rat==='GSM'||i===1?col:i===3?C.ch2:'#fff'});x+=Math.max(q,small?44:60)+gap});
   K.text(c,'час '+st.t+' с    зона '+hx(o.z,4)+(o.pci==null?'':'    PCI '+o.pci)+'    сусідів '+o.n+'    шифрування '+(o.enc==='A5/0'?'вимкнено, A5/0':o.enc),m,small?66:78,{size:small?15:18,color:C.text});
   const mt=small?78:92,mh=Math.round((h-mt)*(small?.4:.44)),X=u=>w*u,Y=u=>mt+mh*u;c.save();c.beginPath();c.rect(0,mt,w,mh);c.clip();c.fillStyle='#0a1014';c.fillRect(0,mt,w,mh);c.strokeStyle='#141c22';c.lineWidth=1;for(let i=1;i<14;i++){K.line(c,w*i/14,mt,w*i/14,mt+mh,'#131b21');}for(let i=1;i<6;i++)K.line(c,0,mt+mh*i/6,w,mt+mh*i/6,'#131b21');
   c.beginPath();for(let i=0;i<=80;i++){const p=path(i/80);i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))}c.strokeStyle='#33404a';c.lineWidth=small?9:13;c.lineCap='round';c.lineJoin='round';c.stroke();c.strokeStyle='#5d6b76';c.lineWidth=1.5;c.setLineDash([8,8]);c.stroke();c.setLineDash([]);c.lineCap='butt';
   const pp=path(st.t/T),px=X(pp[0]),py=Y(pp[1]);
   if(d.type===2){const a=path(d.a0/T),b=path(d.a1/T);c.fillStyle='#1b242b';c.fillRect(X(a[0]),Y(Math.min(a[1],b[1]))-16,X(b[0])-X(a[0]),40);const ly=Y(Math.max(a[1],b[1]))+38;K.text(c,'тунель',(X(a[0])+X(b[0]))/2,ly>mt+mh-6?Y(Math.min(a[1],b[1]))-23:ly,{align:'center',size:15,color:C.dim})}
   d.C.forEach((q,i)=>{const T0=TW[i],tx=X(T0.x),ty=Math.max(Y(T0.y),mt+38),on=o.cell===i;if(on){K.line(c,tx,ty,px,py,C.ch1,2.5);const a=Math.atan2(py-ty,px-tx);c.beginPath();c.moveTo(tx,ty);c.arc(tx,ty,mh*.62,a-.5,a+.5);c.closePath();c.fillStyle='#ffd60a1f';c.fill()}
    c.beginPath();c.moveTo(tx,ty-15);c.lineTo(tx-9,ty+13);c.lineTo(tx+9,ty+13);c.closePath();c.fillStyle=on?C.ch1:'#8b97a1';c.fill();if(!(d.same&&i===0))K.text(c,hx(q.e,5),tx,ty-21,{align:'center',size:small?15:17,w:700,color:on?C.ch1:C.text,halo:4})});
   if(an){const lbl=o.cell===-3?'GSM':o.cell===-2?'нова станція':'невідома станція',[qx,qy]=spot(c,lbl,w,X,Y);K.line(c,qx,qy,px,py,C.ch3,2.5,[6,5]);K.dot(c,qx,qy,15,'#000',C.ch3);K.text(c,'?',qx,qy+7,{align:'center',size:22,w:700,color:C.ch3});K.text(c,lbl,qx,qy-21<mt+16?qy+33:qy-21,{align:'center',size:16,w:700,color:C.ch3,halo:4})}
   K.dot(c,px,py,11,'#000',an?C.ch3:'#fff');K.dot(c,px,py,5,an?C.ch3:'#fff');c.restore();
   const A={x:small?38:52,y:mt+mh+26,w:0,h:0,x0:0,x1:T,y0:-115,y1:-55};A.w=w-A.x-(small?10:18);A.h=h-A.y-38;const ax=K.axes(c,{...A,xt:small?[0,60,120,180]:[0,30,60,90,120,150,180],yt:[-100,-80,-60],fy:y=>K.fmt(y,0),yl:'рівень, дБм',xl:'секунди'});geo={ax,A};c.save();c.beginPath();c.rect(A.x,A.y,A.w,A.h);c.clip();
   d.C.forEach((q,i)=>{c.beginPath();d.R.forEach((z,k)=>{const y=ax.Y(z.lv[i]);k?c.lineTo(ax.X(k),y):c.moveTo(ax.X(k),y)});c.strokeStyle=['#45d2ff66','#46e08c66','#b9c3cc66'][i];c.lineWidth=1.5;c.stroke()});
   for(let k=1;k<=T;k++){const a=d.R[k-1],b=d.R[k];c.beginPath();c.moveTo(ax.X(k-1),ax.Y(a.p));c.lineTo(ax.X(k),ax.Y(b.p));c.strokeStyle=b.cell<0?C.ch3:C.ch1;c.lineWidth=3;c.stroke();if(a.id!==b.id)K.line(c,ax.X(k),A.y,ax.X(k),A.y+A.h,'#ffffff30',1,[3,4])}
   K.line(c,ax.X(st.t),A.y,ax.X(st.t),A.y+A.h,'#fff',1.5);K.dot(c,ax.X(st.t),ax.Y(o.p),5,'#fff');c.restore();
   rig.say('Час '+st.t+' секунд, '+o.rat+', стільник '+cell(o)+', рівень '+K.fmt(o.p)+' децибел-міліват')}
  const rig=new K.Rig(ctx.host,{title:'Тестовий проїзд',aria:'План поїздки та графік рівнів стільників',draw,run:{get:()=>st.run,set:x=>st.run=x,on:'Стоп',offt:'Їхати'},
   keys:[{id:'time',label:'Час',val:()=>st.t+' с',param:{name:'Час від початку поїздки',min:0,max:T,step:1,big:10,unit:'с',d:0,get:()=>st.t,set:x=>{st.t=x}}},
    {id:'jump',label:'До переходу',press:()=>{let k=st.t+2;while(k<=T&&d.R[k].id===d.R[k-1].id)k++;if(k>T){k=1;while(k<=T&&d.R[k].id===d.R[k-1].id)k++}st.t=Math.max(0,k-1);st.run=false;rig.pick('time')}},
    {id:'back',label:'На початок',press:()=>{st.t=0;rig.pick('time')}}],
   record:{small:'показ телефона · R',fn:()=>{const o=d.R[st.t];if(ctx.rows.some(r=>r.t===o.t))return rig.toast('Цю секунду вже записано.');return ctx.add({t:o.t,rat:o.rat,id:o.id,z:o.z,p:o.p,q:o.q,n:o.n,enc:o.enc})}}});
  K.pointer(rig.canvas,{down:(x,y)=>geo&&y>geo.A.y-6,move:x=>{st.run=false;st.t=K.clamp(Math.round(geo.ax.ix(x)),0,T);rig.pick('time');rig.redraw()},hover:(x,y)=>geo&&y>geo.A.y-6?'crosshair':'default'});rig.play(12);return rig}
};
(root.LABS=root.LABS||{})[4]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
