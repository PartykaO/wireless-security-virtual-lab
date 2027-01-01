/* ЛР 1. Параметри радіоканалу: вимірювач рівня на плані місцевості. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
/* смуга, потужність і показник загасання різні в сусідніх варіантів; до 5 м сигнал завжди вищий за поріг */
const make=v=>{const f=[868,2400,5200][(v-1)%3],P=5+(v+2)%14,n=[2,2.7,3.1,1.8,2.5,3,2.3,2.8,1.9,3.2,2.6,2.9,3.4][(v*2)%13],p1=P-20*Math.log10(4*Math.PI*f*1e6/299792458);return{v,f,P,n,p1,lev:(d,a=0)=>p1+a-10*n*Math.log10(Math.max(d,.5)),seed:v*131+3}};
const own=(R,d,a=0)=>{const x=R.filter(r=>K.near(r.d,d,.3)&&r.a===a);return x.length?x[x.length-1].p:NaN};
const good=(R,d,D)=>R.some(r=>r.a===0&&K.near(r.d,d,.3)&&K.near(r.p,D.lev(d),1.1));
const PT=[5,10,20,40];
const lab={n:1,make,
 cols:[['d','Відстань, м'],['p','Рівень, дБм'],['N','Усереднено відліків'],['a','Зміна потужності, дБ']],
 row:r=>({t:'Відстань '+K.fmt(r.d,r.d%1?1:0)+' м, усереднення '+r.N+(r.a?', потужність '+(r.a>0?'+':'')+K.fmt(r.a,0)+' дБ':''),d:K.fmt(r.p)+' дБм',h:K.fmt(r.p)+' <em>дБм</em>'}),
 check(v,s,D=make(v)){
  const R=s.rows,a=s.ans,x=k=>K.num(a[k]),p5=own(R,5),p10=own(R,10),p20=own(R,20),p40=own(R,40);
  const xs=[],ys=[];for(const r of R)if(r.a===0&&r.d>=2&&K.near(r.p,D.lev(r.d),2)){xs.push(Math.log10(r.d));ys.push(r.p)}const nf=xs.length>2?-K.fit(xs,ys).b/10:NaN;
  const p60=own(R,60,0),d26=p20-p60;
  return [
   ...PT.map(d=>{const any=R.some(r=>r.a===0&&K.near(r.d,d,.3)),ok=good(R,d,D);return{id:'p'+d,s:'measure',k:'m',name:'Рівень на '+d+' м',ok:ok?true:any?false:null,say:'Показ випадково відхилився. Увімкніть усереднення 50 і запишіть ще раз.'}}),
   {id:'drop',s:'analyse',k:'a',name:'Зменшення рівня від 5 до 10 м',ok:a.drop?K.near(Math.abs(x('drop')),Math.abs(p5-p10),.26)||K.near(Math.abs(x('drop')),D.lev(5)-D.lev(10),.35):null,say:'Від показу на 5 м відніміть показ на 10 м. Обидва числа від’ємні.',want:Number.isFinite(p5-p10)?K.fmt(p5)+' − ('+K.fmt(p10)+') = '+K.fmt(p5-p10)+' дБ':'різниця двох ваших показів'},
   {id:'n',s:'analyse',k:'a',name:'Показник загасання n',ok:a.n?K.near(x('n'),D.n,.2)||K.near(x('n'),nf,.12):null,say:Math.abs(x('n'))>10?'Це нахил прямої на декаду. Поділіть його на 10.':x('n')<0?'Показник загасання – додатне число: мінус має лише нахил.':'Увімкніть пряму на графіку й поділіть нахил у децибелах на декаду на 10.',want:K.fmt(D.n)+' (у ваших вимірах близько '+K.fmt(nf,2)+')'},
   {id:'marg',s:'analyse',k:'a',name:'Запас на 40 м відносно −80 дБм',ok:a.marg?K.near(x('marg'),p40+80,.26)||K.near(x('marg'),D.lev(40)+80,.35):null,say:'Від показу на 40 м відніміть −80. Якщо рівень нижчий за поріг, запас від’ємний.',want:Number.isFinite(p40)?K.fmt(p40)+' − (−80) = '+K.fmt(p40+80)+' дБ':'показ на 40 м плюс 80'},
   {id:'f60',s:'defend',k:'m',name:'Рівень за огорожею, 60 м, зведено нижче ніж −80 дБм',/* лампа на плані світить за рівнем без шуму, тож показ на межі теж приймаємо */ok:R.some(r=>K.near(r.d,60,.6)&&(r.p<-80||D.lev(60,r.a)<-80)&&K.near(r.p,D.lev(60,r.a),1.6))||null,say:'Поставте приймач на 60 м, змінюйте потужність і запишіть показ, нижчий за −80 дБм.'},
   {id:'d26',s:'defend',k:'a',name:'Різниця рівнів між 20 і 60 м',ok:a.d26?K.near(Math.abs(x('d26')),D.lev(20)-D.lev(60),.9)||K.near(Math.abs(x('d26')),d26,.26):null,say:'Візьміть обидва покази за однакової потужності й відніміть менший від більшого.',want:K.fmt(D.lev(20)-D.lev(60))+' дБ за моделлю, похибка до 0,9 дБ допустима'},
   {id:'can',s:'defend',k:'d',name:'Чи вистачить самої потужності',ok:a.can?a.can===(D.lev(20)-D.lev(60)>10?'yes':'no'):null,say:'Змінюйте потужність і стежте за двома лампами на плані: чи є значення, за якого вимогу виконано і на 20, і на 60 м?',want:D.lev(20)-D.lev(60)>10?'так: різниця більша за 10 дБ':'ні: різниця менша за 10 дБ'},
   {id:'enc',s:'defend',k:'d',name:'Захист від перехоплення',ok:a.enc?a.enc==='enc':null,say:'Чутлива антена приймає й слабкий сигнал, а назву мережі видно в інших кадрах.',want:'шифрування WPA3 з обов’язковим захистом керівних кадрів'}]},
 solve(v){const D=make(v),R=[...PT,60].map((d,i)=>({i,d,p:+D.lev(d).toFixed(1),N:50,a:0})),a=Math.floor(-80.5-D.lev(60));R.push({i:9,d:60,p:+D.lev(60,a).toFixed(1),N:50,a});return{rows:R,ans:{guess:6,drop:K.fmt(R[0].p-R[1].p),n:K.fmt(D.n),marg:K.fmt(R[3].p+80),d26:K.fmt(R[2].p-R[4].p),can:D.lev(20)-D.lev(60)>10?'yes':'no',enc:'enc',text:'На 5 м рівень становив '+K.fmt(R[0].p)+' дБм, на 10 м менше. У приміщенні є відбиття й стіни, тому запас моделі не гарантує зв’язку.'}}},
 evidence:(v,s)=>[...s.rows.map(r=>K.fmt(r.p)),s.ans.drop,s.ans.n,s.ans.marg,s.ans.d26],
 know:['Рівень падає лінійно за логарифмом відстані: P(d) = P(1 м) − 10·n·lg d. У вільному просторі n = 2, у довгому коридорі трохи менше, у забудові 3–4.','Запас лінії – різниця між прийнятим рівнем і чутливістю приймача. Мінус на мінус: −65 − (−80) = 15 дБ.','Рівень миттєво стрибає через відбиття. Усереднення 50 відліків зменшує розкид приблизно в сім разів.'],
 about:'Угорі план: точка доступу ліворуч, огорожа за 60 м. Приймач можна перетягувати. Унизу графік ваших записів, відстань на ньому логарифмічна.',
 steps:{
  predict:{title:'Удвічі далі',text:D=>'<p>Адміністратор переносить робоче місце з 5 на 10 метрів від точки доступу. Він питає, чи вистачить сигналу і чи не чути мережу на вулиці.</p><p class="why">Ваш варіант: змодельована радіолінія на '+K.group(D.f)+' МГц, передавач '+D.P+' дБм.</p>',
   inputs:[{id:'guess',type:'range',label:'На скільки децибелів упаде рівень, коли відстань зросте з 5 до 10 м?',min:0,max:20,step:1,start:10,unit:'дБ'}]},
  measure:{title:'Виміряйте рівень у чотирьох точках',text:()=>'<ul><li>Увімкніть <span class="k">Усереднення</span> 50: миттєвий рівень стрибає.</li><li>Запишіть показ на <b>5, 10, 20 і 40 м</b>. Приймач рухає ручка, його також можна перетягнути на плані.</li></ul>',where:['avg','next','rec'],
   hints:['«Наступна точка» по черзі ставить приймач на 5, 10, 20, 40 і 60 м.','Зачекайте, доки прилад набере всі 50 відліків, і лише тоді записуйте.'],
   after:(D,s)=>'<b>Порівняйте з прогнозом</b>Ви очікували '+K.fmt(+s.ans.guess,0)+' дБ. Виміряне зменшення порахуєте на наступному кроці.'},
  analyse:{title:'Знайдіть закон',text:()=>'<p>Клавіша <span class="k">Пряма</span> проводить лінію через ваші точки. Її нахил показано в децибелах на декаду, тобто на десятикратне збільшення відстані.</p>',where:'fit',
   inputs:[{id:'drop',label:'Зменшення рівня від 5 до 10 м',unit:'дБ'},{id:'n',label:'Показник загасання n',unit:'',note:'Прилад показує нахил k зі знаком, тому n = −k / 10.'},{id:'marg',label:'Запас на 40 м, якщо чутливість приймача −80 дБм',unit:'дБ',neg:true}],
   hints:['Щоб отримати зменшення, від показу на 5 м відніміть показ на 10 м: −48,2 − (−55,7) = 7,5 дБ.','P(d) = P(1 м) − 10·n·lg d. За десятикратної відстані рівень падає на 10·n децибелів.','Запас = показ − (−80). Якщо показ −92 дБм, запас становить −12 дБ: приймач сигналу не почує.'],
   solution:D=>'За моделлю на 5 м '+K.fmt(D.lev(5))+' дБм, на 10 м '+K.fmt(D.lev(10))+' дБм, на 40 м '+K.fmt(D.lev(40))+' дБм.',
   after:(D,s)=>'<b>За моделлю кожне подвоєння відстані коштує '+K.fmt(3.0103*D.n)+' дБ</b>Ваші виміри: '+[0,1,2].map(i=>'від '+PT[i]+' до '+PT[i+1]+' м: '+K.fmt(own(s.rows,PT[i])-own(s.rows,PT[i+1]))+' дБ').join(', ')+'. Невеликі відмінності – це похибка вимірювання, закон той самий. Ваш прогноз був '+K.fmt(+s.ans.guess,0)+' дБ.'},
  defend:{title:'Чи чути мережу за огорожею?',text:()=>'<p>Вимоги до об’єкта:</p><ul><li>на робочому місці, <b>20 м</b>, не менше ніж −70 дБм;</li><li>за огорожею, <b>60 м</b>, нижче ніж −80 дБм.</li></ul><p>Поставте приймач на 60 м, запишіть рівень. Потім клавішею <span class="k">Потужність</span> доберіть значення й запишіть показ, що виконує вимогу за огорожею. Лампи на плані показують обидві вимоги.</p>',where:['next','pow'],
   inputs:[{id:'d26',label:'Різниця рівнів між 20 і 60 м за тієї самої потужності',unit:'дБ'},{id:'can',type:'pick',label:'Чи можна виконати обидві вимоги, змінюючи лише потужність?',opts:[['yes','Так, є значення, за якого світяться обидві лампи'],['no','Ні, потрібна спрямована антена або інше місце точки доступу']]},{id:'enc',type:'pick',label:'Сторонній спостерігач узяв антену з підсиленням 15 дБ. Що захистить дані?',opts:[['hide','Приховати назву мережі'],['enc','WPA3 з обов’язковим захистом керівних кадрів'],['low','Зменшити потужність ще на 1 дБ']]}],
   hints:['«Наступна точка» має й позицію 60 м. Запишіть там рівень без зміни потужності.','Зміна потужності зсуває обидва рівні однаково. Тому важить лише різниця між ними.','Вимоги розділяє 10 дБ: −70 і −80. Якщо різниця рівнів менша, жодна потужність не підійде.'],
   solution:D=>'На 20 м '+K.fmt(D.lev(20))+' дБм, на 60 м '+K.fmt(D.lev(60))+' дБм. Різниця '+K.fmt(D.lev(20)-D.lev(60))+' дБ, а вимоги розділяє 10 дБ.',
   after:D=>'<b>Потужність – не шифр</b>'+(D.lev(20)-D.lev(60)>10?'У вашому варіанті вимоги сумісні. ':'У вашому варіанті сама потужність не допоможе. ')+'Проте чутливіша антена почує сигнал і далі, тому дані захищає шифрування, а зменшене покриття лише звужує коло спостерігачів.'},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, як рівень залежить від відстані, і чому запас, порахований за моделлю, ще не гарантує зв’язку в реальній аудиторії.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої виміри. Натисніть на значення, щоб вставити його в текст.',ph:'Коли відстань зросла з 5 до 10 м, рівень …'}],
   hints:['Назвіть два виміряні рівні та різницю між ними.','Згадайте, чого немає в моделі: стін, людей, інших передавачів, повороту антени.'],
   after:'<b>На реальному стенді</b>Повторіть вимір із власною точкою доступу. Не змінюйте орієнтації антен між точками й робіть щонайменше 50 відліків у кожній.'}},
 enter(step,ctx){if(ctx.st){if(step!=='defend')ctx.st.a=0;ctx.rig.refresh();ctx.heat()}},
 mount(ctx){
  const {d:D}=ctx,C=K.C,r=K.rng(D.seed+Date.now()%1000),st={d:3,N:1,a:0,fit:false,run:true};ctx.st=st;let buf=[],hist=[],heatC=null,hk='';
  const reset=()=>{buf=[];hist=[]},sig=()=>{const x=D.lev(st.d,st.a)+K.gauss(r)*2.1;return x},cur=()=>buf.length?K.mean(buf.slice(-st.N)):NaN,full=()=>buf.length>=st.N;
  const W0=-24,W1=82;let last=0,G={};
  ctx.heat=()=>{hk=''};
  function heat(w,h){const k=w+'x'+h+'/'+st.a;if(k===hk)return heatC;hk=k;const cw=Math.ceil(w/5),ch=Math.ceil(h/5);heatC=heatC||document.createElement('canvas');heatC.width=cw;heatC.height=ch;const x=heatC.getContext('2d'),im=x.createImageData(cw,ch),s=(W1-W0)/w*5;for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const px=W0+(i+.5)*s,py=(j+.5-ch/2)*s,q=K.clamp((D.lev(Math.hypot(px,py),st.a)+97)/72,0,1),k=Math.round(q*255)*3,o=(j*cw+i)*4;im.data[o]=K.lut[k]*.72;im.data[o+1]=K.lut[k+1]*.72;im.data[o+2]=K.lut[k+2]*.72;im.data[o+3]=255}x.putImageData(im,0,0);return heatC}
  function draw(c,w,h,t){
   if(st.run&&t-last>38){/* за рідких кадрів відліків за раз більше, щоб усереднення не затягувалося */let k=K.clamp(Math.round((t-last)/40),1,25);last=t;while(k--){const x=sig();buf.push(x);if(buf.length>50)buf.shift();hist.push(x);if(hist.length>120)hist.shift()}}
   const small=w<520,m=small?10:16,top=small?64:72,mh=Math.round((h-top)*(small?.5:.54)),s=(w)/(W1-W0),X=x=>(x-W0)*s,cy=top+mh/2;G={s,X,cy,top,mh};
   const p=cur();K.text(c,'Відстань',m,20,{size:15,color:C.dim});const a=K.text(c,K.fmt(st.d,st.d%1?1:0)+' м',m,small?52:56,{size:small?31:38,w:700,color:'#fff'}),x2=m+a+(small?18:34);
   K.text(c,'Рівень',x2,20,{size:15,color:C.dim});K.text(c,K.fmt(p)+' дБм',x2,small?52:56,{size:small?31:38,w:700,color:C.ch1});
   const sd=2.1/Math.sqrt(Math.min(buf.length||1,st.N));K.text(c,full()?'похибка ±'+K.fmt(sd)+' дБ':'усереднення '+buf.length+' / '+st.N,w-m,20,{align:'right',size:15,color:full()?C.dim:C.ch2});K.text(c,K.group(D.f)+' МГц, '+K.fmt(D.P+st.a,0)+' дБм',w-m,41,{align:'right',size:small?15:17});
   /* план */
   c.save();c.beginPath();c.rect(0,top,w,mh);c.clip();c.imageSmoothingEnabled=true;c.drawImage(heat(w,mh),0,top,w,mh);
   for(const q of PT){c.beginPath();c.arc(X(0),cy,q*s,0,7);c.strokeStyle='#ffffff38';c.lineWidth=1;c.stroke();if((q>5||!small)&&cy-q*s*.72-18>top)K.text(c,q+' м',X(0)+q*s*.72,cy-q*s*.72-3,{size:14,color:'#e9eef2',halo:3})}
   const d80=10**((D.p1+st.a+80)/(10*D.n));c.beginPath();c.arc(X(0),cy,d80*s,0,7);c.strokeStyle=C.ch2;c.lineWidth=2;c.setLineDash([7,5]);c.stroke();c.setLineDash([]);
   c.fillStyle='#ffffff14';c.fillRect(X(60),top,w-X(60),mh);K.line(c,X(60),top,X(60),top+mh,'#fff',2,[2,6]);K.line(c,X(60)+3,top,X(60)+3,top+mh,'#fff',1);
   c.save();c.translate(X(60)+17,top+mh-10);c.rotate(-Math.PI/2);K.text(c,'огорожа, 60 м',0,0,{size:15,color:'#fff',halo:3});c.restore();if(!small)K.text(c,'вулиця',X(71),top+20,{align:'center',size:16,color:'#fff',halo:3});
   /* робоче місце та вимоги */
   const wx=X(19.4),wy=cy+4.8*s,def=ctx.step==='defend',l20=D.lev(20,st.a),l60=D.lev(60,st.a);c.fillStyle='#fff';c.fillRect(wx-8,wy-6,16,10);c.fillRect(wx-2,wy+4,4,4);if(!small||def)K.text(c,'робоче місце, 20 м',wx,wy+24,{align:'center',size:15,color:'#fff',halo:3});
   if(def){for(const [x,y,ok,s1] of[[wx,wy-20,l20>=-70,'≥ −70'],[X(60)-(small?26:34),cy-30,l60<-80,'< −80']]){K.dot(c,x-22,y-5,7,ok?C.ch4:C.bad,'#000');K.text(c,s1,x-11,y,{size:17,w:700,color:'#fff',halo:4})}}
   /* точка доступу */
   K.dot(c,X(0),cy,6,'#fff');for(const q of[11,17]){c.beginPath();c.arc(X(0),cy,q,-2.3,-.85);c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}
   /* приймач */
   const rx=X(st.d*Math.cos(st.th||0)),ry=cy+st.d*Math.sin(st.th||0)*s;G.rx=rx;G.ry=ry;K.line(c,X(0),cy,rx,ry,'#ffffffa0',1,[3,4]);K.dot(c,rx,ry,13,'#0009',C.ch1);K.dot(c,rx,ry,4,C.ch1);
   /* напис біля пунктиру: перше місце на самому колі, де він не торкається огорожі та інших написів */
   const r80=d80*s;if(r80<X(W1)-X(0)-10){const bw=48,OB=[[X(60)-4,top,X(60)+6,top+mh],[X(60),top+mh-98,X(60)+21,top+mh-6],[rx-15,ry-15,rx+15,ry+15],[wx-12,wy-10,wx+12,wy+10],[X(0)-19,cy-19,X(0)+19,cy+10]];if(!small)OB.push([X(71)-26,top+4,X(71)+26,top+26]);if(!small||def)OB.push([wx-60,wy+9,wx+60,wy+30]);if(def)OB.push([wx-36,wy-36,wx+34,wy-12],[X(60)-(small?26:34)-36,cy-48,X(60),cy-22]);for(const q of PT)if(q>5||!small)OB.push([X(0)+q*s*.72-2,cy-q*s*.72-16,X(0)+q*s*.72+32,cy-q*s*.72+2]);
    const free=(x,y,O)=>x>3&&x+bw<w-3&&y-14>top&&y+4<top+mh&&!O.some(o=>x<o[2]&&x+bw>o[0]&&y-13<o[3]&&y+3>o[1]);
    search:for(const O of[OB,OB.slice(1)])/* на телефоні місця за огорожею замало, тоді напис може лягти на саму лінію */for(const u of[r80*.6,.3*mh,.2*mh,.38*mh,-.3*mh,-.2*mh,-.38*mh,.1*mh,-.1*mh,r80*.8,-r80*.8,r80*.95,-r80*.95])for(const k of[1,-1]){if(Math.abs(u)>r80*.96)continue;const x=X(0)+Math.sqrt(r80*r80-u*u)+(k>0?7:-7-bw),y=cy+u+5;if(free(x,y,O)){K.text(c,'−80 дБм',x,y,{size:15,color:C.ch2,halo:4});break search}}}
   c.restore();
   /* графік */
   const A={x:small?40:54,y:top+mh+26,w:0,h:0,x0:2,x1:80,y0:Math.min(-100,Math.floor((D.lev(60)-6)/10)*10),y1:Math.ceil((D.lev(2)+4)/10)*10,log:true};A.w=w-A.x-(small?12:18);A.h=h-A.y-(small?38:40);const yt=[],ys=(A.y1-A.y0)/20>4||A.h*10/(A.y1-A.y0)<16?20:10;for(let y=Math.ceil(A.y0/ys)*ys;y<=A.y1;y+=ys)yt.push(y);
   const ax=K.axes(c,{...A,xt:[2,5,10,20,40,60],yt,fy:y=>K.fmt(y,0),yl:'дБм',xl:'відстань, м'});c.save();c.beginPath();c.rect(A.x,A.y-8,A.w+1,A.h+8);c.clip();K.line(c,A.x,ax.Y(-80),A.x+A.w,ax.Y(-80),C.ch2,1.5,[7,5]);
   const R=ctx.rows.filter(q=>q.a===0&&q.d>=2),dx=ax.X(st.d);K.line(c,dx,A.y,dx,A.y+A.h,'#ffffff40',1,[3,4]);
   if(st.fit&&new Set(R.map(q=>q.d)).size>1){const F=K.fit(R.map(q=>Math.log10(q.d)),R.map(q=>q.p)),f=x=>F.a+F.b*Math.log10(x);K.line(c,ax.X(2),ax.Y(f(2)),ax.X(80),ax.Y(f(80)),'#fff',2);const y=ax.Y(f(26));K.text(c,K.fmt(F.b)+' дБ на декаду',Math.min(ax.X(14),A.x+A.w-150),Math.max(A.y+20,ax.Y(f(14))-14),{size:19,w:700,color:'#fff',halo:5})}
   if(buf.length)K.dot(c,dx,ax.Y(p),4,'#ffd60a88');for(const q of ctx.rows)if(q.d>=2)K.dot(c,ax.X(q.d),ax.Y(q.p),q.a?4:6,q.a?null:C.ch1,q.a?C.ch3:'#000');c.restore();
   if(!R.length)K.text(c,'тут з’являться ваші записи',A.x+A.w/2,A.y+A.h/2,{align:'center',size:18,color:C.dim});
   rig.say('Відстань '+K.fmt(st.d)+' метрів, рівень '+K.fmt(p)+' децибел-міліват')}
  const go=x=>{if(x!==st.d){st.d=x;reset()}},NP=[...PT,60];
  const rig=new K.Rig(ctx.host,{title:'Вимірювач рівня',aria:'План місцевості з точкою доступу та приймачем і графік рівня від відстані',draw,run:{get:()=>st.run,set:x=>st.run=x},
   keys:[{id:'dist',label:'Відстань',val:()=>K.fmt(st.d,st.d%1?1:0)+' м',param:{name:'Відстань до точки доступу',min:2,max:80,step:.5,big:5,unit:'м',d:1,get:()=>st.d,set:go}},
    {id:'next',label:'Наступна точка',press:()=>{const i=NP.findIndex(x=>x>st.d+.01);st.th=0;go(NP[i<0?0:i]);rig.pick('dist')}},
    {id:'avg',label:'Усереднення',val:()=>st.N===1?'вимкнено':st.N+' відліків',on:()=>st.N>1,press:()=>{st.N=st.N===1?10:st.N===10?50:1}},
    {id:'fit',label:'Пряма',val:()=>st.fit?'показано':'сховано',on:()=>st.fit,press:()=>{if(!st.fit&&new Set(ctx.rows.filter(q=>q.a===0).map(q=>q.d)).size<2)return rig.toast('Спершу запишіть щонайменше дві точки.');st.fit=!st.fit}},
    {id:'pow',label:'Потужність',val:()=>(st.a>0?'+':'')+K.fmt(st.a,0)+' дБ',off:()=>ctx.step!=='defend',param:{name:'Зміна потужності передавача',min:-50,max:20,step:1,big:5,unit:'дБ',d:0,get:()=>st.a,set:x=>{if(x!==st.a){st.a=x;reset()}}}}],
   record:{small:'середній рівень · R',fn:()=>{if(!full())return rig.toast('Прилад ще усереднює: '+buf.length+' з '+st.N+'.');return ctx.add({d:st.d,p:+cur().toFixed(1),N:st.N,a:st.a})}}});
  K.pointer(rig.canvas,{down:(x,y)=>y>G.top&&y<G.top+G.mh,move:(x,y)=>{const px=W0+x/G.s,py=(y-G.cy)/G.s,q=Math.hypot(px,py);let a=Math.atan2(py,px);if(Math.abs(a)<.09)a=0;st.th=a;go(K.clamp(Math.round(q*2)/2,2,80));rig.pick('dist');rig.refresh();rig.redraw()},hover:(x,y)=>y>G.top&&y<G.top+G.mh?'grab':'default'});
  rig.scr.classList.add('grab');rig.play(25);return rig}
};
(root.LABS=root.LABS||{})[1]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
