/* ЛР 7. Радіосигнатури БпЛА: водоспад 2,4 ГГц із вимірювальною рамкою. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
/* навчальні профілі, не паспорти справжніх апаратів: тривалість, мс; період, мс; ширина, МГц */
const PF={A:[4,20,2],B:[7,35,1],C:[2.5,11,3]},LEN=240,F0=2400,F1=2480,TOL=.15;
const near=(x,y)=>Math.abs(x/y-1)<=TOL;
const SG={hop:'сплески, схожі на канал керування',none:'сигналу немає, приймач справний',wifi:'лише Wi-Fi і Bluetooth',dead:'запису немає: приймач не працював'};
const EP={a:{r:'hop',m:'гармоніки 190 Гц, тон змінюється',c:'об’єкта не видно, туман',ans:'uav'},b:{r:'none',m:'гармоніки 170 Гц, тон змінюється',c:'об’єкт рухається за прямою',ans:'uav'},c:{r:'hop',m:'тиша',c:'об’єкта не видно, небо чисте',ans:'unk'},d:{r:'wifi',m:'тиша',c:'птахи, траєкторія ламана',ans:'no'},e:{r:'dead',m:'гармоніки 205 Гц, тон змінюється',c:'об’єкта не видно, туман',ans:'unk'}};
const DEC=[['uav','БпЛА ймовірний: дві незалежні ознаки або більше'],['unk','Даних замало: є одна ознака, потрібна перевірка'],['no','Ознак БпЛА немає, давачі справні']];
function make(v){
 const r=K.rng(v*991+31),b='ABC'[(v-1)%3],mode=Math.floor((v-1)/3)%3,p=PF[b],j=()=>1+(r()-.5)*.07,x=[p[0]*j(),p[1]*j(),p[2]*(1+(r()-.5)*.05)],off=mode===0?[]:mode===1?[v%3]:[0,1,2].filter(i=>i!==v%3);
 /* значення, що відрізняються від кожного профілю щонайменше на чверть */
 const FR=[[1.6,1.7,5.1,9.3,9.9],[8,14.2,25.5,45,48],[.7,1.35,4,4.5]];if(off.length){let g=0;do{for(const i of off)x[i]=K.pick(r,FR[i])}while(x[0]/x[1]>.5&&++g<500)}
 x[0]=Math.round(x[0]*10)/10;x[1]=Math.round(x[1]*10)/10;x[2]=Math.round(x[2]*20)/20;
 const cnt=k=>[0,1,2].filter(i=>near(x[i],PF[k][i])).length,B=[];const ch=Array.from({length:9},(_,i)=>2405+i*8.2+r()*1.5),seq=K.shuffle(r,ch.slice(0,8));let t=1+r()*x[1]*.6,i=0;while(t+x[0]<LEN){const q=seq[i%8];B.push({t:+t.toFixed(2),f:q});t+=x[1];i++}
 const best=Object.keys(PF).sort((m,n)=>cnt(n)-cnt(m))[0],tie=Object.keys(PF).filter(k=>cnt(k)===cnt(best)).length>1;
 const eps=K.shuffle(r,['b',v%2?'a':'c',v%3?'d':'e']);return{v,T:x[0],P:x[1],B:x[2],bursts:B,b,mode,cnt:cnt(b),cntAll:cnt,best,tie,eps,video:mode===0,vf:2421+r()*38,seed:v*37+5}}
const own=(s,d)=>{const b=s.rows.filter(r=>r.k==='b'&&hit(d,r)),p=s.rows.filter(r=>r.k==='p'&&K.near(r.t2-r.t1,d.P,.07*d.P));return{T:K.mean(b.map(r=>r.t2-r.t1)),B:K.mean(b.map(r=>r.f2-r.f1)),P:K.mean(p.map(r=>r.t2-r.t1)),b,p}};
/* рамка накрила саме стрибковий сплеск і має його розміри */
const hit=(d,r)=>{const i=d.bursts.findIndex(q=>Math.abs((r.t1+r.t2)/2-(q.t+d.T/2))<d.T*.4&&Math.abs((r.f1+r.f2)/2-q.f)<d.B*.6);return i>=0&&Math.abs((r.t2-r.t1)/d.T-1)<=.16&&Math.abs((r.f2-r.f1)/d.B-1)<=.3?i+1:0};
const lab={n:7,make,
 cols:[[r=>r.k==='b'?'сплеск':'період','Вимір'],['t1','Початок, мс'],['t2','Кінець, мс'],[r=>+(r.t2-r.t1).toFixed(2),'Різниця, мс'],['f1','Нижня частота, МГц'],['f2','Верхня частота, МГц'],[r=>+(r.f2-r.f1).toFixed(2),'Ширина, МГц']],
 row:r=>r.k==='b'?{t:'Сплеск на '+K.fmt(r.t1)+' мс, '+K.fmt((r.f1+r.f2)/2)+' МГц',d:'тривалість '+K.fmt(r.t2-r.t1)+' мс, ширина '+K.fmt(r.f2-r.f1)+' МГц',h:K.fmt(r.t2-r.t1)+' <em>мс</em>'+K.fmt(r.f2-r.f1)+' <em>МГц</em>'}:{t:'Період: від '+K.fmt(r.t1)+' до '+K.fmt(r.t2)+' мс',d:K.fmt(r.t2-r.t1)+' мс',h:K.fmt(r.t2-r.t1)+' <em>мс, від початку до початку</em>'},
 check(v,s,d=make(v)){
  const a=s.ans,o=own(s,d),bs=new Set(o.b.map(r=>hit(d,r))),x=k=>K.num(a[k]),wrongB=s.rows.some(r=>r.k==='b'&&!hit(d,r)),wrongP=s.rows.some(r=>r.k==='p'&&!K.near(r.t2-r.t1,d.P,.07*d.P)),duty=100*d.T/d.P,pause=d.P-d.T;
  return [
   {id:'b2',s:'measure',k:'m',name:'Два різні сплески, що стрибають за частотою',ok:bs.size>=2||null,note:bs.size?'Виміряно сплесків: '+bs.size:wrongB?'Рамка не збіглася зі стрибковим сплеском. Обведіть його точніше за огляду 60 мс.':null},
   {id:'p1',s:'measure',k:'m',name:'Період: від початку сплеску до початку наступного',ok:o.p.length?true:null,note:!o.p.length&&wrongP?'Це не період: перевірте, чи між курсорами рівно один повний крок від початку до початку.':null},
   {id:'pause',s:'analyse',k:'a',name:'Пауза між сплесками',ok:a.pause?K.near(x('pause'),o.P-o.T,.11)||K.near(x('pause'),pause,.07*d.P):null,say:'Пауза – це період мінус тривалість сплеску.',want:K.fmt(d.P)+' − '+K.fmt(d.T)+' = '+K.fmt(pause)+' мс'},
   {id:'duty',s:'analyse',k:'a',name:'Частка часу в ефірі',ok:a.duty?K.near(x('duty'),100*o.T/o.P,.6)||K.near(x('duty')*100,100*o.T/o.P,.6)||K.near(x('duty'),duty,.12*duty):null,say:'Поділіть тривалість на період і помножте на 100 %.',want:K.fmt(d.T)+' / '+K.fmt(d.P)+' = '+K.fmt(duty,0)+' %'},
   {id:'cnt',s:'analyse',k:'a',name:'Кількість ознак, що збіглися з найближчим профілем',ok:a.cnt?+a.cnt===d.cnt:null,say:'Порівняйте кожну ознаку окремо. Відхилення до 15 % вважайте збігом.',want:d.cnt+' з 3, профіль '+d.b},
   ...d.eps.map((e,i)=>({id:'e'+(i+1),s:'defend',k:'d',name:'Рішення для епізоду '+(i+1),ok:a['e'+(i+1)]?a['e'+(i+1)]===EP[e].ans:null,say:'Порахуйте незалежні ознаки: радіо, звук, зображення. Несправний давач ознакою не є.',want:DEC.find(q=>q[0]===EP[e].ans)[1].split(':')[0]})),
   {id:'why',s:'defend',k:'e',name:'Межа радіометоду',ok:a.why?a.why==='sil':null,say:'Згадайте епізод, де радіозапис порожній, а приймач справний.',want:'апарат може летіти автономно або на оптоволокні й нічого не передавати'}]},
 solve(v){const d=make(v),q=(b,i)=>({i,k:'b',t1:b.t,t2:+(b.t+d.T).toFixed(2),f1:+(b.f-d.B/2).toFixed(2),f2:+(b.f+d.B/2).toFixed(2)});const[a,b]=d.bursts;return{rows:[q(a,1),q(b,2),{i:3,k:'p',t1:a.t,t2:b.t,f1:2400,f2:2480}],ans:{guess:'no',pause:K.fmt(d.P-d.T),duty:K.fmt(100*d.T/d.P,0),cnt:String(d.cnt),e1:EP[d.eps[0]].ans,e2:EP[d.eps[1]].ans,e3:EP[d.eps[2]].ans,why:'sil',text:'Сплеск триває '+K.fmt(d.T)+' мс, період '+K.fmt(d.P)+' мс. Збіг ознак ще не доводить, що це апарат: такий самий ритм може мати інший пристрій.'}}},
 evidence:(v,s)=>s.rows.flatMap(r=>r.k==='b'?[K.fmt(r.t2-r.t1)+' мс',K.fmt(r.f2-r.f1)+' МГц']:[K.fmt(r.t2-r.t1)+' мс']).concat(s.ans.duty&&s.ans.duty+' %',s.ans.pause&&s.ans.pause+' мс'),
 know:['Тривалість вимірюють від початку сплеску до його кінця, період – від початку одного сплеску до початку наступного.','Канал керування часто передає короткі вузькі сплески, що стрибають за частотою. Відеоканал широкий і майже безперервний.','Відсутність радіосигналу не доводить відсутності апарата: він може летіти автономно або на оптоволокні.'],
 about:'Час іде праворуч, частота вгору, яскравість показує рівень. Обведіть сплеск рамкою: прилад порахує тривалість і ширину. Нижче рівень у смузі рамки.',
 steps:{
  predict:{title:'Невідомі сплески',text:()=>'<p>Приймач записав 240 мілісекунд ефіру в діапазоні 2,4 ГГц. Серед звичайних Wi-Fi і Bluetooth видно сплески, що рівномірно повторюються й стрибають за частотою.</p>',
   inputs:[{id:'guess',type:'pick',label:'Чи достатньо збігу тривалості та періоду, щоб назвати джерело?',opts:[['yes','Так, ритм унікальний для кожного апарата'],['no','Ні, такий самий ритм можуть мати різні пристрої']]}]},
  measure:{title:'Обведіть сплески рамкою',text:()=>'<ul><li>Зменште <span class="k">Огляд</span> до 60 мс.</li><li>У режимі «сплеск» обведіть рамкою один зі <b>стрибкових</b> сплесків і запишіть. Повторіть для іншого.</li><li>Перемкніть <span class="k">Режим</span> на «період»: поставте курсори на <b>початки</b> двох сусідніх сплесків і запишіть.</li></ul>',where:['zoom','mode','rec'],
   hints:['Стрибкові сплески однакові за розміром і повторюються через рівні проміжки, але щоразу на іншій частоті. Bluetooth вужчий і без сталого ритму.','Після рамки уточніть межі ручкою: клавіші «Початок» і «Кінець» мають крок 0,1 мс.','У режимі «період» обидва курсори стоять на передніх краях. Частота тут не важить.'],
   after:'<b>Три ознаки є</b>Тривалість, ширина й період описують сигнал. Далі порівняйте їх із профілями.'},
  analyse:{title:'Порівняйте з профілями',text:()=>'<table class="reg"><tr><th>Навчальний профіль</th><th>Тривалість</th><th>Період</th><th>Ширина</th></tr>'+Object.entries(PF).map(([k,p])=>'<tr><td>'+k+'</td><td>'+K.fmt(p[0],p[0]%1?1:0)+' мс</td><td>'+p[1]+' мс</td><td>'+p[2]+' МГц</td></tr>').join('')+'</table><p>Ознака збігається, якщо відрізняється від профілю не більше ніж на 15 %.</p>',
   inputs:[{id:'pause',label:'Пауза між сплесками',unit:'мс'},{id:'duty',label:'Частка часу, коли передавач в ефірі',unit:'%'},{id:'cnt',type:'pick',label:'Скільки ознак збіглося з найближчим профілем?',opts:[['3','Усі три'],['2','Дві з трьох'],['1','Лише одна']]}],
   hints:['Пауза = період − тривалість. Частка = тривалість / період · 100 %.','15 % від 20 мс – це 3 мс. Тож період від 17 до 23 мс збігається з профілем A.','Перевірте всі три профілі й виберіть той, у якого найбільше збігів.'],
   solution:d=>'Тривалість '+K.fmt(d.T)+' мс, період '+K.fmt(d.P)+' мс, ширина '+K.fmt(d.B)+' МГц. Найближчий профіль '+d.b+'.',
   after:d=>'<b>'+['','Збіглася лише одна ознака','Збіглися дві ознаки','Збіглися всі три ознаки'][d.cnt]+'</b>'+(d.cnt===3?'Сигнал сумісний із профілем '+d.b+'. Це підстава перевірити, а не готовий висновок: той самий ритм може мати інший пристрій.':'Повного збігу немає. Видавати такий сигнал за профіль '+d.b+' не можна, потрібне інше джерело даних.')},
  defend:{title:'Три епізоди з трьома давачами',text:()=>'<p>Пост має радіоприймач, мікрофон і камеру. Рішення «БпЛА ймовірний» дозволено лише за <b>двох незалежних ознак</b>. Клавіша <span class="k">Епізод</span> показує записи, а рядок під водоспадом – дані мікрофона та камери.</p><p>Радіо дає ознаку, якщо на водоспаді видно стрибкові сплески зі сталим ритмом, як у вашому вимірі. Мікрофон – якщо чути гармоніки зі змінним тоном. Камера – якщо об’єкт рухається рівною траєкторією.</p>',where:'ep',
   inputs:d=>[1,2,3].map(i=>({id:'e'+i,type:'pick',label:'Епізод '+i,opts:DEC})).concat({id:'why',type:'pick',label:'Чому правило «лише радіо» іноді пропускає апарат?',opts:[['sil','Він може летіти автономно або на оптоволокні й нічого не передавати'],['far','Радіосигнал не поширюється далі ніж на 10 м'],['wifi','Wi-Fi завжди заглушує його сигнал']]}),
   hints:['Для кожного епізоду порахуйте ознаки: радіо, звук, камера. Дві або три – ймовірний апарат.','Порожній запис за справного приймача означає, що радіоознаки немає. Несправний приймач не говорить нічого.','Птахи летять ламаною траєкторією, тому камера в такому разі ознаки не дає.'],
   solution:d=>d.eps.map((e,i)=>'Епізод '+(i+1)+': радіо – '+SG[EP[e].r]+'; мікрофон – '+EP[e].m+'; камера – '+EP[e].c).join('. ')+'.',
   after:'<b>Давачі мають помилятися по-різному</b>Апарат без радіосигналу видно й чути. Туман засліплює камеру, вітер заважає мікрофону. Тому рішення спирається на два незалежні джерела, а справність кожного перевіряють окремо.'},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, чим тривалість відрізняється від періоду і чи вистачає виміряних ознак, щоб однозначно назвати джерело.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої виміри. Натисніть на значення, щоб вставити його в текст.',ph:'Сплеск триває …, а повторюється через …'}],
   hints:['Назвіть обидва виміряні значення та поясніть, звідки до звідки їх міряли.','Скажіть, яке незалежне джерело ви залучили б наступним.'],
   after:'<b>На реальному стенді</b>Щоб побачити період, запис має бути довшим за два періоди. Для HackRF One достатньо кількох сотень мілісекунд на приймання.'}},
 enter(step,ctx){if(ctx.st&&step!=='defend'&&ctx.st.ep){ctx.st.ep=0;ctx.gen()}else if(ctx.st&&step==='defend'&&!ctx.st.ep){ctx.st.ep=1;ctx.st.span=240;ctx.st.t0=0;ctx.gen()}},
 mount(ctx){
  const {d}=ctx,C=K.C,NT=960,NF=320,DT=LEN/NT,DF=(F1-F0)/NF,st={mode:'b',t1:60,t2:66,f1:2436,f2:2442,span:240,t0:0,ep:0};ctx.st=st;let P=null,img=null,geo=null;
  const cv=document.createElement('canvas');cv.width=NT;cv.height=NF;
  function gen(){const e=st.ep?EP[d.eps[st.ep-1]]:null,kind=e?e.r:'main',r=K.rng(d.seed+st.ep*101);P=new Float32Array(NT*NF);const add=(t,dt,f,b,a,edge=.35)=>{const i0=Math.max(0,Math.round(t/DT)),i1=Math.min(NT,Math.round((t+dt)/DT)),j0=Math.floor((f-b/2-F0)/DF-3),j1=Math.ceil((f+b/2-F0)/DF+3);for(let j=Math.max(0,j0);j<Math.min(NF,j1);j++){const q=Math.abs((j+.5)*DF+F0-f),g=q<=b/2?1:Math.exp(-(((q-b/2)/edge)**2)*3);if(g<.02)continue;for(let i=i0;i<i1;i++)P[j*NT+i]+=a*g*(.75+.5*r())}};
   if(kind!=='dead'){
    if(kind==='main'||kind==='wifi'||kind==='hop'){const ch=[2412,2437,2462][d.v%3];for(let t=r()*60;t<LEN;t+=102.4)add(t,.9,ch,17,.5,1.5);for(let i=0;i<26;i++)add(r()*LEN,.4+r()*1.6,ch,17,.3+r()*.25,1.5);const bt=kind==='wifi'?64:34;for(let i=0;i<bt;i++)add(r()*LEN,[.4,1.6,2.9][K.int(r,0,2)],2402+K.int(r,0,77),.9,.38+r()*.3,.2)}
    if(kind==='main'||kind==='hop'){const o=st.ep?r()*d.P:0;for(const b of d.bursts)add((b.t+o)%LEN,d.T,b.f,d.B,1.05,.18)}
    if(kind==='main'&&d.video||kind==='hop'&&d.eps[st.ep-1]==='a'){for(let t=0;t<LEN;t+=10)add(t,9.4,d.vf,9.5,.42,.5)}
    add(0,LEN,2479.2,.3,.3,.12)}
   const x=cv.getContext('2d'),im=x.createImageData(NT,NF);for(let j=0;j<NF;j++)for(let i=0;i<NT;i++){const n=.10+.075*Math.abs(K.gauss(r)),q=kind==='dead'?0:K.clamp(n+P[j*NT+i]*.86,0,1),k=Math.round(q*255)*3,o=((NF-1-j)*NT+i)*4;im.data[o]=K.lut[k];im.data[o+1]=K.lut[k+1];im.data[o+2]=K.lut[k+2];im.data[o+3]=255}x.putImageData(im,0,0);img=cv;rig&&rig.redraw()}
  const dt=()=>Math.abs(st.t2-st.t1),df=()=>Math.abs(st.f2-st.f1);let rig=null;
  function draw(c,w,h){
   const small=w<520,m=small?10:16,big=small?28:36,per=st.mode==='p',top=small?64:72,e=st.ep?EP[d.eps[st.ep-1]]:null,A={x:small?44:56,y:top+14,w:0,h:0,x0:st.t0,x1:st.t0+st.span,y0:F0,y1:F1};A.w=w-A.x-(small?8:16);A.h=Math.round((h-A.y)*(e?.6:.66));
   if(st.ep){K.text(c,'Епізод',m,19,{size:15,color:C.dim});K.text(c,String(st.ep),m,19+big,{size:big,w:700,color:C.ch1});K.text(c,'Радіоприймач',m+60,19,{size:15,color:C.dim});K.text(c,e.r==='dead'?'не працював':'справний, контрольний тон є',m+60,19+big-4,{size:small?20:26,w:700,color:e.r==='dead'?C.bad:'#fff'})}
   else{const it=per?[['Період',K.fmt(dt())+' мс',C.ch1],['Від',K.fmt(Math.min(st.t1,st.t2))+' мс','#fff'],['До',K.fmt(Math.max(st.t1,st.t2))+' мс','#fff']]:[['Тривалість',K.fmt(dt())+' мс',C.ch1],['Ширина',K.fmt(df())+' МГц',C.ch2],['Початок',K.fmt(Math.min(st.t1,st.t2))+' мс','#fff']];let x=m;for(const [l,s,q] of it){const a=K.text(c,l,x,19,{size:15,color:C.dim}),b=K.text(c,s,x,19+big,{size:big,w:700,color:q});x+=Math.max(a,b)+(small?16:32)}}
   const step=st.span>=240?40:st.span>=120?20:10,xt=[];for(let t=Math.ceil(st.t0/step)*step;t<=st.t0+st.span+.01;t+=step)xt.push(t);
   if(img){c.imageSmoothingEnabled=false;c.drawImage(img,st.t0/DT,0,st.span/DT,NF,A.x,A.y,A.w,A.h)}
   const X=t=>A.x+(t-st.t0)/st.span*A.w,Y=f=>A.y+A.h-(f-F0)/(F1-F0)*A.h;for(const f of[2400,2420,2440,2460,2480]){const y=Math.round(Y(f))+.5;K.line(c,A.x,y,A.x+A.w,y,'#ffffff1c');K.text(c,String(f),A.x-6,K.clamp(y+5,A.y+11,A.y+A.h),{align:'right',size:15})}for(const t of xt)K.line(c,X(t),A.y,X(t),A.y+A.h,'#ffffff1c');c.strokeStyle=C.grid2;c.strokeRect(A.x+.5,A.y+.5,A.w,A.h);K.text(c,'МГц',A.x-6,A.y-4,{align:'right',size:14,color:C.dim});geo={A,X,Y};
   const a=Math.min(st.t1,st.t2),b=Math.max(st.t1,st.t2),lo=Math.min(st.f1,st.f2),hi=Math.max(st.f1,st.f2);
   c.save();c.beginPath();c.rect(A.x,A.y,A.w,h);c.clip();
   if(!st.ep){if(per){for(const t of[a,b])K.line(c,X(t),A.y,X(t),h-20,C.ch1,2,[6,4])}else{c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(X(a),Y(hi),X(b)-X(a),Y(lo)-Y(hi));for(const [q,z] of[[X(a),Y(hi)],[X(b),Y(lo)]])K.dot(c,q,z,5,'#fff','#000')}}c.restore();
   /* рівень у смузі рамки */
   const E={x:A.x,y:A.y+A.h+(small?12:14),w:A.w,h:h-(A.y+A.h)-(e?(small?80:86):(small?46:50))};if(P&&E.h>16){const J0=st.ep||per?0:Math.max(0,Math.floor((lo-F0)/DF)),J1=st.ep||per?NF:Math.min(NF,Math.max(J0+1,Math.ceil((hi-F0)/DF)));c.beginPath();const n=Math.round(E.w),i0=st.t0/DT,di=st.span/DT/n;for(let q=0;q<=n;q++){const i=Math.min(NT-1,Math.floor(i0+q*di));let s=0;for(let j=J0;j<J1;j+=per||st.ep?2:1)s=Math.max(s,P[j*NT+i]);const y=E.y+E.h-Math.min(1,s/1.3)*E.h*.92-2;q?c.lineTo(E.x+q,y):c.moveTo(E.x,y)}c.strokeStyle=C.ch1;c.lineWidth=1.4;c.stroke();c.strokeStyle=C.grid2;c.strokeRect(E.x+.5,E.y+.5,E.w,E.h);if(!small)K.text(c,per||st.ep?'найбільший рівень у всьому діапазоні':'рівень у смузі рамки',E.x+8,E.y+16,{size:15,color:C.text,halo:4});if(!st.ep&&!per){c.fillStyle='#ffffff1a';c.fillRect(K.clamp(X(a),E.x,E.x+E.w),E.y,Math.max(0,Math.min(X(b),E.x+E.w)-Math.max(X(a),E.x)),E.h)}}
   for(const t of xt)K.text(c,K.fmt(t,0),K.clamp(X(t),A.x+8,A.x+A.w-8),E.y+E.h+16,{align:'center',size:15});K.text(c,'мс',w-(small?8:16),E.y+E.h+(small?30:32),{align:'right',size:14,color:C.dim});
   if(e){const y=h-(small?26:30);K.text(c,'Мікрофон: '+e.m,A.x,y,{size:small?16:19,w:700,color:/гарм/.test(e.m)?C.ch3:C.text});K.text(c,'Камера: '+e.c,A.x,y+(small?19:22),{size:small?16:19,w:700,color:/рухається/.test(e.c)?C.ch2:C.text})}
   if(e&&e.r!=='dead'&&!small)K.text(c,'контрольний тон',A.x+A.w-8,A.y+20,{align:'right',size:15,color:C.text,halo:4});if(e&&e.r==='dead')K.text(c,'запису немає',A.x+A.w/2,A.y+A.h/2,{align:'center',size:30,w:700,color:C.dim});
   rig.say(st.ep?'Епізод '+st.ep+'. Радіо: '+SG[e.r]+'. Мікрофон: '+e.m+'. Камера: '+e.c:(per?'Період ':'Тривалість ')+K.fmt(dt())+' мілісекунди'+(per?'':', ширина '+K.fmt(df())+' мегагерца'))}
  const seen=()=>{const a=Math.min(st.t1,st.t2),b=Math.max(st.t1,st.t2);if(a<st.t0||b>st.t0+st.span)st.t0=K.clamp(Math.round((a+b)/2-st.span/2),0,LEN-st.span)};
  const tp=(id,label,name,k)=>({id,label,val:()=>K.fmt(st[k])+' мс',off:()=>!!st.ep,param:{name,min:0,max:LEN,step:.1,big:1,unit:'мс',d:1,get:()=>st[k],set:x=>{st[k]=x;seen()}}}),fp=(id,label,name,k)=>({id,label,val:()=>K.fmt(st[k])+' МГц',off:()=>!!st.ep||st.mode==='p',param:{name,min:F0,max:F1,step:.1,big:1,unit:'МГц',d:1,get:()=>st[k],set:x=>st[k]=x}});
  rig=new K.Rig(ctx.host,{title:'Водоспад 2,4 ГГц',tall:true,aria:'Водоспад діапазону 2,4 гігагерца з вимірювальною рамкою',draw,
   keys:[{id:'zoom',label:'Огляд',val:()=>st.span+' мс',press:()=>{const c=(st.t1+st.t2)/2;st.span=st.span===240?120:st.span===120?60:240;st.t0=K.clamp(Math.round(c-st.span/2),0,LEN-st.span)}},
    {id:'pan',label:'Зсув',val:()=>'від '+K.fmt(st.t0,0)+' мс',off:()=>st.span===LEN,param:{name:'Початок огляду',min:0,get max(){return LEN-st.span},step:1,big:10,unit:'мс',d:0,get:()=>st.t0,set:x=>st.t0=x}},
    {id:'mode',label:'Режим',val:()=>st.mode==='b'?'сплеск':'період',on:()=>st.mode==='p',off:()=>!!st.ep,press:()=>{st.mode=st.mode==='b'?'p':'b'}},
    tp('t1','Початок','Перший курсор часу','t1'),tp('t2','Кінець','Другий курсор часу','t2'),fp('f1','Частота 1','Нижня межа рамки','f1'),fp('f2','Частота 2','Верхня межа рамки','f2'),
    {id:'ep',label:'Епізод',val:()=>st.ep?st.ep+' з 3':'–',off:()=>!st.ep,press:()=>{st.ep=st.ep%3+1;ctx.gen()}}],
   record:{small:'рамку · R',fn:()=>{if(st.ep)return;const a=Math.min(st.t1,st.t2),b=Math.max(st.t1,st.t2),lo=Math.min(st.f1,st.f2),hi=Math.max(st.f1,st.f2);if(b-a<.3)return rig.toast('Рамка завузька. Обведіть увесь сплеск.');return ctx.add({k:st.mode,t1:+a.toFixed(2),t2:+b.toFixed(2),f1:+lo.toFixed(2),f2:+hi.toFixed(2)})}},
   state:q=>{q.lock(st.ep?'Рішення щодо епізодів записують ліворуч':'');if(q.rec)q.rec.lastChild.textContent=(st.mode==='p'?'період':'сплеск')+' · R'}});
  K.pointer(rig.canvas,{down:(x,y)=>{if(st.ep||!geo)return false;const{A,X,Y}=geo;if(x<A.x-6||x>A.x+A.w+6||y<A.y-6||y>A.y+A.h+90)return false;const t=st.t0+(x-A.x)/A.w*st.span,f=F0+(A.y+A.h-y)/A.h*(F1-F0),nt=['t1','t2'].map(k=>[k,Math.abs(X(st[k])-x)]).sort((a,b)=>a[1]-b[1])[0],nf=['f1','f2'].map(k=>[k,Math.abs(Y(st[k])-y)]).sort((a,b)=>a[1]-b[1])[0];
    if(st.mode==='p')return{k:nt[1]<14?nt[0]:Math.abs(st.t1-t)<Math.abs(st.t2-t)?'t1':'t2'};if(nt[1]<12&&nf[1]<12)return{k:nt[0],q:nf[0]};st.t1=st.t2=K.clamp(Math.round(t*10)/10,0,LEN);st.f1=st.f2=K.clamp(Math.round(f*10)/10,F0,F1);return{k:'t2',q:'f2'}},
   move:(x,y,o)=>{const{A}=geo;st[o.k]=K.clamp(Math.round((st.t0+(x-A.x)/A.w*st.span)*10)/10,0,LEN);if(o.q)st[o.q]=K.clamp(Math.round((F0+(A.y+A.h-y)/A.h*(F1-F0))*10)/10,F0,F1);rig.pick(o.k);rig.redraw()},hover:()=>st.ep?'default':'crosshair'});
  rig.scr.classList.add('grab');ctx.gen=gen;gen();rig.refresh();return rig}
};
(root.LABS=root.LABS||{})[7]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
