/* ЛР 6. Моніторинг передавачів: три сенсори, поріг і реєстр дозволів. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const S=[[7,8],[53,9],[30,35]],P0=-33,lvl=(x,y)=>S.map(q=>P0-26*Math.log10(Math.max(1,Math.hypot(x-q[0],y-q[1])))),N=12;
const hm=m=>'09:'+K.pad(m);
const TY={viol:'порушення',ok:'дозволено',out:'за межами'};
const mx=(d,T,k,reg)=>{const o={tp:0,fp:0,fn:0,tn:0};for(const e of d.E){const a=(e.p.filter(x=>x>=T).length>=k)&&!(reg&&e.reg);o[e.ty==='viol'?(a?'tp':'fn'):a?'fp':'tn']++}return o};
const alert=(e,T,k,reg)=>e.p.filter(x=>x>=T).length>=k&&!(reg&&e.reg);
const fit=m=>m.tp>=3&&m.fp<=1;
function make(v){
 for(let tr=0;tr<400;tr++){const r=K.rng(v*1777+tr*7919+3),E=[];const add=(ty,code,ch,m,x,y,reg)=>E.push({ty,code,ch,m,x,y,reg,p:lvl(x,y).map(q=>Math.round(q+K.gauss(r)*.9))});
  const ins=()=>[K.int(r,6,54),K.int(r,6,34)],out=()=>{const s=K.int(r,0,3);return s===0?[K.int(r,-14,-5),K.int(r,2,38)]:s===1?[K.int(r,65,74),K.int(r,2,38)]:s===2?[K.int(r,4,56),K.int(r,-12,-5)]:[K.int(r,4,56),K.int(r,45,53)]};
  add('viol','М2',6,K.int(r,36,57),...ins(),false);add('viol','X'+K.int(r,3,9),11,K.int(r,3,55),...ins(),false);add('viol','М1',11,K.int(r,3,55),...ins(),false);add('viol','X'+K.int(r,3,9),[1,6,11][v%3],K.int(r,3,55),...ins(),false);
  add('ok','М1',1,K.int(r,3,55),...ins(),true);add('ok','М1',1,K.int(r,3,55),...ins(),true);add('ok','М2',6,K.int(r,2,28),...ins(),true);add('ok','М2',6,K.int(r,2,28),...ins(),true);
  for(let i=0;i<4;i++)add('out','X'+K.int(r,3,9),K.pick(r,[1,6,11]),K.int(r,3,55),...out(),false);
  E.sort((a,b)=>a.m-b.m);if(new Set(E.map(e=>e.m)).size<N)continue;E.forEach((e,i)=>e.no=i+1);const d={v,E};
  let any=false,off=false;for(let k=1;k<=3;k++)for(let T=-95;T<=-40;T++){if(fit(mx(d,T,k,true)))any=true;if(fit(mx(d,T,k,false)))off=true}if(!any||off)continue;let two=0;for(let T=-95;T<=-40;T++)if(fit(mx(d,T,2,true)))two++;if(two<3)continue;
  const a=mx(d,-65,2,false),b=mx(d,-75,2,false);if(a.tp+a.fp===b.tp+b.fp||b.tp<=a.tp||a.tp+a.fp<1)continue;
  const e0=E.find(e=>{const x=e.p.filter(q=>q>=-65).length,y=e.p.filter(q=>q>=-75).length;return x!==y&&x>0});if(!e0)continue;const ex=E.find(e=>e.ty==='viol'&&e.code==='М2'),t=E.find(e=>e.ty==='viol'&&e.code!=='М2'&&Math.min(e.x,60-e.x)>8);if(!t)continue;
  return{...d,e0:e0.no,ex:ex.no,t:t.no}}
 throw Error('варіант '+v)}
/* Місце джерела: похибка точки за трьома рівнями. Межу беремо з найкращої точки цього варіанта, щоб прилад і перевірка казали те саме */
const r1=x=>Math.round(x*10)/10,pinErr=(e,x,y)=>Math.sqrt(K.mean(lvl(x,y).map((q,i)=>(q-e.p[i])**2)));
const best=d=>{if(d.bp)return d.bp;const e=d.E[d.t-1];let b=9e9,x0=0,y0=0;for(let x=-15;x<=75;x++)for(let y=-14;y<=54;y++){const q=pinErr(e,x,y);if(q<b){b=q;x0=x;y0=y}}return d.bp={x:x0,y:y0,e:b,lim:Math.max(1,Math.ceil((b+.25)*2)/2)}};
const pinOk=(d,r)=>{const t=d.E[d.t-1];return r.k==='pin'&&r.no===d.t&&(r1(pinErr(t,r.x,r.y))<=best(d).lim||Math.hypot(r.x-t.x,r.y-t.y)<=6)};
const pct=(s,x,t)=>{const a=K.num(String(s).replace('%',''));return K.near(a,x,t)||K.near(a/100,x,t)};
const lab={n:6,make,best,
 cols:[[r=>r.k==='ev'?'подія '+r.no:r.k==='pin'?'місце, подія '+r.no:'матриця','Запис'],[r=>r.k==='ev'?r.p.join(' / '):'','Рівні S1 / S2 / S3, дБм'],[r=>r.k==='mx'?r.T:'','Поріг, дБм'],[r=>r.k==='mx'?r.q+' з 3':'','Правило'],[r=>r.k==='mx'?(r.g?'так':'ні'):'','Реєстр'],[r=>r.k==='mx'?r.tp:'','TP'],[r=>r.k==='mx'?r.fp:'','FP'],[r=>r.k==='mx'?r.fn:'','FN'],[r=>r.k==='mx'?r.tn:'','TN'],[r=>r.k==='pin'?r.x+'; '+r.y:'','Точка X; Y, м']],
 row:r=>r.k==='ev'?{t:'Подія '+r.no+', сенсори S1, S2, S3',d:r.p.map(x=>K.fmt(x,0)).join(', ')+' дБм'}:r.k==='mx'?{t:'Поріг '+K.fmt(r.T,0)+' дБм, правило '+r.q+' з 3, реєстр '+(r.g?'враховано':'не враховано'),d:'TP '+r.tp+', FP '+r.fp+', FN '+r.fn+', TN '+r.tn}:{t:'Місце джерела події '+r.no,d:'X '+K.fmt(r.x,0)+' м, Y '+K.fmt(r.y,0)+' м, похибка '+K.fmt(r.e)+' дБ'},
 check(v,s,d=make(v)){
  /* рівні й матриці мають належати саме цьому варіанту */
  const R=s.rows.filter(r=>{if(r.k==='ev'){const q=d.E[r.no-1];return!!q&&q.p.join()===[].concat(r.p).join()}if(r.k==='mx'){const q=mx(d,r.T,r.q,r.g);return q.tp===r.tp&&q.fp===r.fp&&q.fn===r.fn&&q.tn===r.tn}return true}),a=s.ans,e=d.E[d.e0-1],c=T=>e.p.filter(x=>x>=T).length,b=mx(d,-75,2,false),M=T=>R.some(r=>r.k==='mx'&&r.T===T&&r.q===2&&!r.g),t=d.E[d.t-1],pr=b.tp/(b.tp+b.fp),re=b.tp/(b.tp+b.fn),pins=R.filter(r=>r.k==='pin'&&r.no===d.t),rule=T=>{const r=!M(T)&&R.filter(r=>r.k==='mx'&&r.T===T&&r.q!==2).pop();return r?'Записано за правилом '+r.q+' з 3. Клавішею «Правило» поверніть 2 з 3.':null};
  return [
   {id:'ev',s:'measure',k:'m',name:'Три рівні події № '+d.e0,ok:R.some(r=>r.k==='ev'&&r.no===d.e0)||null},
   {id:'m65',s:'measure',k:'m',name:'Матриця за порога −65 дБм, правило 2\u00a0з\u00a03',ok:M(-65)||null,note:rule(-65)},{id:'m75',s:'measure',k:'m',name:'Матриця за порога −75 дБм, правило 2\u00a0з\u00a03',ok:M(-75)||null,note:rule(-75)},
   {id:'c65',s:'analyse',k:'a',name:'Показів, не нижчих за −65 дБм',ok:a.c65!=null&&a.c65!==''?K.num(a.c65)===c(-65):null,say:'Число ближче до нуля – сильніший сигнал: −60 вище за −65, а −70 нижче. Рівність зараховується.',want:e.p.join(', ')+': '+c(-65)},
   {id:'c75',s:'analyse',k:'a',name:'Показів, не нижчих за −75 дБм',ok:a.c75!=null&&a.c75!==''?K.num(a.c75)===c(-75):null,say:'Порахуйте ті самі три покази з нижчим порогом.',want:e.p.join(', ')+': '+c(-75)},
   {id:'pr',s:'analyse',k:'a',name:'Точність за порога −75 дБм',ok:a.pr?pct(a.pr,pr,.011):null,say:'Точність = TP / (TP + FP): яка частка сповіщень правильна.',want:b.tp+' / ('+b.tp+' + '+b.fp+') = '+K.fmt(pr,2)},
   {id:'re',s:'analyse',k:'a',name:'Повнота за порога −75 дБм',ok:a.re?pct(a.re,re,.011):null,say:'Повнота = TP / (TP + FN): яку частку порушень помічено.',want:b.tp+' / ('+b.tp+' + '+b.fn+') = '+K.fmt(re,2)},
   {id:'fit',s:'defend',k:'d',name:'Налаштування, що виконує вимогу',ok:R.some(r=>r.k==='mx'&&fit(r)&&(()=>{const q=mx(d,r.T,r.q,r.g);return q.tp===r.tp&&q.fp===r.fp})())||null,say:'Увімкніть «Реєстр» і рухайте поріг, доки TP не стане 3 або більше, а FP – 1 або менше. Запишіть матрицю.'},
   {id:'pin',s:'defend',k:'m',name:'Місце джерела події № '+d.t,ok:pins.length?pins.some(r=>pinOk(d,r)):null,say:pins.length?'Записана похибка '+K.fmt(Math.min(...pins.map(r=>r1(pinErr(t,r.x,r.y)))))+' дБ, а потрібно не більше ніж '+K.fmt(best(d).lim)+' дБ. Рухайте точку туди, де похибка меншає, і запишіть ще раз.':'',note:!pins.length&&R.some(r=>r.k==='pin')?'Записано місце іншої події. Поверніться до клавіші «Подія» і виберіть № '+d.t+'.':null},
   {id:'why',s:'defend',k:'d',name:'Чому з реєстром помилок менше',ok:a.why?a.why==='two':null,say:'Дозволений передавач усередині теж сильний. Чи може це побачити сам поріг?',want:'рівень показує силу сигналу, а дозвіл перевіряють окремо'},
   {id:'ex',s:'defend',k:'d',name:'Дозвіл для події № '+d.ex,ok:a.ex?a.ex==='exp':null,say:'Порівняйте час події зі строком дії дозволу М2.',want:'дозвіл М2 діяв до 09:30, подія сталася о '+hm(d.E[d.ex-1].m)}]},
 solve(v){const d=make(v),e=d.E[d.e0-1],c=T=>String(e.p.filter(x=>x>=T).length),b=mx(d,-75,2,false),q=(T,k,g,i)=>({i,k:'mx',T,q:k,g,...mx(d,T,k,g)});let T=-95;while(!fit(mx(d,T,2,true)))T++;const p=best(d);return{rows:[{i:1,k:'ev',no:d.e0,p:e.p},q(-65,2,false,2),q(-75,2,false,3),q(T,2,true,4),{i:5,k:'pin',no:d.t,x:p.x,y:p.y,e:+p.e.toFixed(2)}],ans:{guess:'less',c65:c(-65),c75:c(-75),pr:K.fmt(b.tp/(b.tp+b.fp),2),re:K.fmt(b.tp/(b.tp+b.fn),2),why:'two',ex:'exp',text:'За порога −75 дБм повнота становить '+K.fmt(b.tp/(b.tp+b.fn),2)+'. Рівень показує лише силу сигналу, тому дозвіл треба звіряти з реєстром.'}}},
 evidence:(v,s)=>s.rows.flatMap(r=>r.k==='ev'?r.p.map(x=>K.fmt(x,0)):r.k==='mx'?['TP '+r.tp,'FP '+r.fp,K.fmt(r.T,0)]:[]).concat(s.ans.pr,s.ans.re),
 know:['Сповіщення виникає, коли поріг перевищено на заданій кількості сенсорів, наприклад на двох із трьох.','Точність = TP / (TP + FP). Повнота = TP / (TP + FN). Нижчий поріг підвищує повноту, але додає хибних тривог.','Рівень показує силу сигналу. Чи дозволено передавачу працювати, видно лише з реєстру.'],
 about:'Угорі план об’єкта з трьома сенсорами. Нижче дванадцять подій: три крапки – рівні на трьох сенсорах, пунктир – поріг. Лампа над подією світиться, якщо є сповіщення.',
 steps:{
  predict:{title:'Де поставити поріг?',text:()=>'<p>Три сенсори стежать за радіоефіром об’єкта. Детектор подає сигнал, якщо принаймні <b>два з трьох</b> показів не нижчі за поріг. Черговий скаржиться на зайві тривоги й просить підняти поріг.</p>',
   inputs:[{id:'guess',type:'pick',label:'Поріг піднімають з −75 до −65 дБм. Як зміниться кількість сповіщень у цьому записі?',opts:[['more','Стане більше'],['less','Стане менше'],['same','Не зміниться']]}]},
  measure:{title:'Зніміть покази й матрицю',text:d=>'<ul><li>Клавішею <span class="k">Подія</span> виберіть подію <b>№ '+d.e0+'</b> і запишіть три рівні.</li><li>Клавішею <span class="k">Поріг</span> поставте <b>−65</b> дБм і запишіть матрицю, потім <b>−75</b> дБм і запишіть ще раз.</li></ul>',where:['ev','thr','rec'],
   hints:['Поки активна клавіша «Подія», записується подія. Коли активна «Поріг» – матриця.','Поріг можна ввести числом біля ручки: −65 і Enter.'],
   after:(d,s)=>{const a=mx(d,-65,2,false),b=mx(d,-75,2,false);return '<b>'+(s.ans.guess==='less'?'Прогноз справдився':'Прогноз був інший')+'</b>За −65 дБм сповіщень '+(a.tp+a.fp)+', за −75 дБм – '+(b.tp+b.fp)+'. Менше тривог, але й порушень помічено менше: '+a.tp+' замість '+b.tp+'. Вищий поріг ніколи не додає сповіщень, проте на іншому записі їхня кількість могла б і не змінитися.'}},
  analyse:{title:'Порахуйте якість детектора',text:d=>'<p>Для події № '+d.e0+' порахуйте, скільки показів не нижчі за кожен поріг. Точність і повноту візьміть із матриці за −75 дБм.</p>',
   inputs:d=>[{id:'c65',label:'Подія № '+d.e0+': показів, не нижчих за −65 дБм',unit:'з 3'},{id:'c75',label:'Подія № '+d.e0+': показів, не нижчих за −75 дБм',unit:'з 3'},{id:'pr',label:'Точність за порога −75 дБм',unit:'',note:'Частка від 0 до 1 або відсотки.'},{id:'re',label:'Повнота за порога −75 дБм',unit:''}],
   hints:['Намалюйте числову пряму: що правіше показ, то сильніший сигнал. −60 правіше за −65.','TP – помічені порушення, FP – зайві тривоги, FN – пропущені порушення.','Точність = TP / (TP + FP), повнота = TP / (TP + FN).'],
   solution:d=>{const b=mx(d,-75,2,false);return 'Матриця за −75 дБм: TP '+b.tp+', FP '+b.fp+', FN '+b.fn+', TN '+b.tn+'.'},
   after:'<b>Обидві величини потрібні разом</b>Детектор, що мовчить, має нуль хибних тривог і нульову повноту. Детектор, що спрацьовує завжди, має повноту 1, але черговий перестає йому вірити.'},
  defend:{title:'Знайдіть порушника',text:d=>'<p>Вимога до поста: помітити щонайменше <b>3 з 4</b> порушень і мати не більше ніж <b>1</b> хибну тривогу.</p><table class="reg"><tr><th>Реєстр дозволів</th><th>Канал</th><th>Час</th></tr><tr><td>М1</td><td>1</td><td>увесь день</td></tr><tr><td>М2</td><td>6</td><td>09:00–09:30</td></tr></table><ul><li>Увімкніть <span class="k">Реєстр</span>, доберіть поріг і запишіть матрицю.</li><li>Виберіть подію <b>№ '+d.t+'</b> і клавішами <span class="k">Точка X</span> та <span class="k">Точка Y</span> поставте точку там, де сходяться пунктирні кола: вони показують відстань до джерела від кожного сенсора. Точку можна перетягнути на плані. Коли похибка не більша за <b>'+K.fmt(best(d).lim)+' дБ</b>, запишіть місце.</li></ul>',where:['reg','thr','px'],
   inputs:d=>[{id:'why',type:'pick',label:'Чому без реєстру вимогу виконати не вдалося?',opts:[['noise','Сенсори шумлять'],['two','Дозволені передавачі всередині так само сильні, як порушники'],['few','Сенсорів замало']]},{id:'ex',type:'pick',label:'Подія № '+d.ex+' має код М2. Чи дозволено їй працювати?',opts:[['yes','Так, код є в реєстрі'],['exp','Ні, строк дії дозволу минув'],['lvl','Так, бо сигнал сильний']]}],
   hints:['З увімкненим реєстром повільно знижуйте поріг і стежте за TP та FP.','Через шум три кола рідко сходяться в одній точці. Поставте точку поміж ними, а тоді зсувайте її по метру вздовж X і Y, доки похибка не вкладеться в межу з умови.','Час кожної події показано вгорі, коли активна клавіша «Подія».'],
   solution:d=>{let T=-95;while(!fit(mx(d,T,2,true)))T++;let Z=T;while(fit(mx(d,Z+1,2,true)))Z++;const p=best(d);return 'Вимогу виконує поріг від '+K.fmt(T,0)+' до '+K.fmt(Z,0)+' дБм за правилом 2 з 3 з реєстром. Найменшу похибку місця події № '+d.t+' дає точка X = '+K.fmt(p.x,0)+' м, Y = '+K.fmt(p.y,0)+' м: '+K.fmt(p.e)+' дБ.'},
   after:(d,s)=>{const t=d.E[d.t-1],q=s.rows.filter(r=>pinOk(d,r)).pop();return '<b>Рівень і дозвіл – різні докази</b>Реєстр каже, чи має передавач право працювати, а рівні – де він приблизно стоїть. '+(q?'Насправді джерело події № '+d.t+' було в точці X = '+t.x+' м, Y = '+t.y+' м, тобто за '+K.fmt(Math.hypot(q.x-t.x,q.y-t.y),0)+' м від вашої. ':'')+'Три рівні з шумом дають місце лише з точністю до кількох метрів, а код у кадрі можна скопіювати, тому остаточну відповідь дає огляд місця.'}},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, як поріг вплинув на рішення детектора і чому рівень сигналу не підтверджує наявності дозволу.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої записи. Натисніть на значення, щоб вставити його в текст.',ph:'Коли поріг знизили до −75 дБм, …'}],
   hints:['Порівняйте дві матриці: як змінилися TP і FP.','Назвіть подію, у якої сигнал сильний, а дозволу немає, або навпаки.'],
   after:'<b>На реальному стенді</b>Сенсор на Raspberry Pi слухає власну точку доступу. Спершу поставте всі сенсори поруч і перевірте, чи однаково вони вимірюють той самий сигнал.'}},
 enter(step,ctx){if(ctx.st&&step!=='defend'&&step!=='conclude')ctx.st.reg=false},
 mount(ctx){
  const {d}=ctx,C=K.C,st={e:1,T:-70,k:2,reg:false,x:30,y:20};ctx.st=st;let G=null,geo=null;
  const pinOn=()=>ctx.step==='defend',ev=()=>d.E[st.e-1],err=()=>pinErr(ev(),st.x,st.y);
  const mode=()=>{const id=rig&&rig.keys[rig.cur]?.id;return id==='px'||id==='py'?'pin':id==='thr'?'mx':'ev'};let rig=null;
  function draw(c,w,h){
   const small=w<520,m=small?10:16,e=ev(),M=mx(d,st.T,st.k,st.reg),big=small?26:34,md=mode();
   const it=md==='mx'?[['Помічено порушень','TP '+M.tp,C.ch4],['Хибні тривоги','FP '+M.fp,M.fp?C.bad:'#fff'],['Пропущено','FN '+M.fn,M.fn?C.ch3:'#fff'],['Спокійно','TN '+M.tn,'#fff']]:md==='pin'?[['Похибка, подія '+e.no,K.fmt(err())+' дБ',e.no===d.t&&r1(err())<=best(d).lim?C.ch4:C.ch1],['Точка X',K.fmt(st.x,0)+' м','#fff'],['Точка Y',K.fmt(st.y,0)+' м','#fff']]:[['Подія','№ '+e.no,C.ch1],['Час',hm(e.m),'#fff'],['Код',e.code,'#fff'],['Канал',String(e.ch),'#fff']];
   let x=m;for(const [l,s,col] of it){const a=K.text(c,l,x,19,{size:15,color:C.dim}),b=K.text(c,s,x,19+big,{size:big,w:700,color:col});x+=Math.max(a,b)+(small?12:28)}
   /* план */
   const mt=small?60:68,mh=Math.round((h-mt)*(small?.47:.5)),X0=-18,X1=78,s=Math.min(w/(X1-X0),mh/70),ox=w/2-30*s,oy=mt+mh/2-20*s,X=q=>ox+q*s,Y=q=>oy+q*s;G={s,ox,oy,mt,mh};
   c.save();c.beginPath();c.rect(0,mt,w,mh);c.clip();c.fillStyle='#0a1014';c.fillRect(0,mt,w,mh);c.fillStyle='#141c22';c.fillRect(X(0),Y(0),60*s,40*s);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(X(0),Y(0),60*s,40*s);
   for(const [a,b,q,z] of[[20,0,20,14],[20,22,20,40],[40,0,40,22],[40,30,40,40],[0,24,13,24],[47,24,60,24]])K.line(c,X(a),Y(b),X(q),Y(z),'#3b4751',1.5);const lo=8*s<23;lo?K.text(c,'периметр 60 × 40 м',m,mt+17,{size:14,color:C.dim,halo:4}):K.text(c,'периметр об’єкта, 60 × 40 м',X(0),Y(0)-8,{size:14,color:C.dim,halo:4});
   const pr=lvl(st.x,st.y);S.forEach((q,i)=>{const hot=e.p[i]>=st.T,cx=X(q[0]),cy=Y(q[1]);if(md!=='mx'){const R=10**((P0-e.p[i])/26);if(pinOn()&&md==='pin'){c.beginPath();c.arc(cx,cy,R*s,0,7);c.strokeStyle='#ffd60aaa';c.lineWidth=1.5;c.setLineDash([5,5]);c.stroke();c.setLineDash([])}}
    K.dot(c,cx,cy,small?9:12,'#000',md!=='mx'&&hot?C.ch1:'#fff');K.text(c,'S'+(i+1),cx,cy+5,{align:'center',size:small?14:16,w:700,color:'#fff'});if(md!=='mx'){const up=i===2?26:-17;K.text(c,K.fmt(e.p[i],0),cx,cy+up+(i===2?4:0),{align:'center',size:small?17:21,w:700,color:C.ch1,halo:4});if(md==='pin')K.text(c,K.fmt(pr[i],0),cx,cy+(i===2?-17:32),{align:'center',size:small?17:21,w:700,color:C.ch2,halo:4})}});
   if(pinOn()&&md==='pin'){const px=X(st.x),py=Y(st.y);S.forEach(q=>K.line(c,X(q[0]),Y(q[1]),px,py,'#45d2ff40',1));K.dot(c,px,py,12,'#45d2ff33',C.ch2);K.line(c,px-18,py,px+18,py,C.ch2,1.5);K.line(c,px,py-18,px,py+18,C.ch2,1.5);if(lo){K.text(c,'жовте – виміряно',m,mt+mh-26,{size:14,color:C.ch1,halo:4});K.text(c,'блакитне – очікувано',m,mt+mh-9,{size:14,color:C.ch2,halo:4})}else K.text(c,'жовте – виміряно, блакитне – очікувано'+(small?'':' для точки'),w/2,mt+mh-8,{align:'center',size:small?14:15,color:C.text,halo:4})}
   c.restore();
   /* події та поріг */
   const A={x:small?38:52,y:mt+mh+(small?34:38),w:0,h:0,x0:.4,x1:N+.6,y0:-100,y1:-30};A.w=w-A.x-(small?8:16);A.h=h-A.y-(small?56:60);const ax=K.axes(c,{...A,xt:[],yt:[-90,-75,-60,-45],fy:y=>Math.abs(y-st.T)/70*A.h<19?'':K.fmt(y,0),yl:null});geo={ax,A};const sx=ax.X(st.e);c.fillStyle='#ffd60a24';c.fillRect(sx-A.w/N/2+1,A.y,A.w/N-2,A.h);
   for(const q of d.E){const cx=ax.X(q.no),on=alert(q,st.T,st.k,st.reg);q.p.forEach((z,i)=>K.dot(c,cx+(i-1)*(small?6:9),ax.Y(z),small?3.5:5,z>=st.T?C.ch1:'#74808a'));K.line(c,cx-(small?6:9),ax.Y(q.p[0]),cx,ax.Y(q.p[1]),'#ffffff22');K.line(c,cx,ax.Y(q.p[1]),cx+(small?6:9),ax.Y(q.p[2]),'#ffffff22');
    c.beginPath();c.arc(cx,A.y-12,small?6:8,0,7);c.fillStyle=on?(q.ty==='viol'?C.ch4:C.bad):'#000';c.fill();c.strokeStyle=on?'#000':'#4b5863';c.lineWidth=1.5;c.stroke();
    K.text(c,String(q.no),cx,A.y+A.h+16,{align:'center',size:15,w:q.no===st.e?700:500,color:q.no===st.e?C.ch1:C.text});const t=q.ty==='viol'?'✕':q.ty==='ok'?'✓':'–';K.text(c,t,cx,A.y+A.h+33,{align:'center',size:16,w:700,color:q.ty==='viol'?C.ch3:q.ty==='ok'?C.ch4:C.dim})}
   const ty=ax.Y(st.T);K.line(c,A.x,ty,A.x+A.w,ty,'#fff',1.5,[7,5]);K.tag(c,K.fmt(st.T,0),A.x-2,ty-11,'#fff',{align:'right',size:15});if(ty-11>A.y+4)K.text(c,'дБм',A.x-7,A.y+2,{align:'right',size:14,color:C.dim});K.text(c,'✕ порушення    ✓ дозволено    – за межами об’єкта',A.x+A.w/2,h-7,{align:'center',size:15,color:C.dim});
   rig.say(md==='mx'?'Поріг '+K.fmt(st.T,0)+' децибел-міліват: помічено порушень '+M.tp+', хибних тривог '+M.fp+', пропущено '+M.fn:md==='pin'?'Точка X '+K.fmt(st.x,0)+', Y '+K.fmt(st.y,0)+', похибка '+K.fmt(err())+' децибела':'Подія '+e.no+', код '+e.code+', канал '+e.ch+', рівні '+e.p.map(q=>K.fmt(q,0)).join('; '))}
  const off=()=>!pinOn();
  rig=new K.Rig(ctx.host,{title:'Мережа сенсорів',tall:true,aria:'План об’єкта з трьома сенсорами та рівні дванадцяти подій',draw,
   keys:[{id:'ev',label:'Подія',val:()=>'№ '+st.e,param:{name:'Номер події',min:1,max:N,step:1,big:3,unit:'',d:0,get:()=>st.e,set:x=>st.e=x}},
    {id:'thr',label:'Поріг',val:()=>K.fmt(st.T,0)+' дБм',param:{name:'Поріг сповіщення',min:-95,max:-40,step:1,big:5,unit:'дБм',d:0,get:()=>st.T,set:x=>st.T=x}},
    {id:'rule',label:'Правило',val:()=>st.k+' з 3',press:()=>{st.k=st.k%3+1;rig.pick('thr')}},
    {id:'reg',label:'Реєстр',val:()=>st.reg?'враховано':'не враховано',on:()=>st.reg,off:()=>ctx.step!=='defend'&&ctx.step!=='conclude',press:()=>{st.reg=!st.reg;rig.pick('thr')}},
    {id:'px',label:'Точка X',val:()=>K.fmt(st.x,0)+' м',off,param:{name:'Точка на плані, X',min:-15,max:75,step:1,big:5,unit:'м',d:0,get:()=>st.x,set:x=>st.x=x}},
    {id:'py',label:'Точка Y',val:()=>K.fmt(st.y,0)+' м',off,param:{name:'Точка на плані, Y',min:-14,max:54,step:1,big:5,unit:'м',d:0,get:()=>st.y,set:x=>st.y=x}}],
   record:{small:'подію · R',fn:()=>{const md=mode(),R=ctx.rows;if(md==='mx'){if(R.some(r=>r.k==='mx'&&r.T===st.T&&r.q===st.k&&r.g===st.reg))return rig.toast('Таку матрицю вже записано.');return ctx.add({k:'mx',T:st.T,q:st.k,g:st.reg,...mx(d,st.T,st.k,st.reg)})}
     if(md==='pin'){if(R.some(r=>r.k==='pin'&&r.no===st.e&&r.x===st.x&&r.y===st.y))return rig.toast('Цю точку вже записано.');const e=r1(err()),lim=best(d).lim;return ctx.add({k:'pin',no:st.e,x:st.x,y:st.y,e:+err().toFixed(2)},st.e!==d.t?'Записано місце події '+st.e+'. У завданні потрібна подія '+d.t+'.':e>lim?'Записано, але похибка '+K.fmt(e)+' дБ ще більша за '+K.fmt(lim)+' дБ. Рухайте точку далі.':'')}if(R.some(r=>r.k==='ev'&&r.no===st.e))return rig.toast('Цю подію вже записано.');return ctx.add({k:'ev',no:st.e,p:ev().p})}},
   state:q=>{if(!q.rec)return;rig=q;const m=mode();q.rec.lastChild.textContent=m==='mx'?'матрицю · R':m==='pin'?'місце події '+st.e+' · R':'рівні події '+st.e+' · R'}});
  K.pointer(rig.canvas,{down:(x,y)=>{if(geo&&y>geo.A.y-24)return{z:'ev'};if(pinOn()&&G&&y>G.mt&&y<G.mt+G.mh)return{z:'pin'};return false},move:(x,y,o)=>{if(o.z==='ev'){const k=K.clamp(Math.round(geo.ax.ix(x)),1,N),ty=geo.ax.Y(st.T);if(o.t==null)o.t=Math.abs(y-ty)<14;if(o.t){st.T=K.clamp(Math.round(geo.ax.iy(y)),-95,-40);rig.pick('thr')}else{st.e=k;rig.pick('ev')}}else{st.x=K.clamp(Math.round((x-G.ox)/G.s),-15,75);st.y=K.clamp(Math.round((y-G.oy)/G.s),-14,54);rig.pick('px')}rig.refresh();rig.redraw()},hover:(x,y)=>geo&&y>geo.A.y-24?(Math.abs(y-geo.ax.Y(st.T))<14?'ns-resize':'pointer'):pinOn()&&G&&y>G.mt?'crosshair':'default'});
  rig.scr.classList.add('grab');return rig}
};
(root.LABS=root.LABS||{})[6]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
