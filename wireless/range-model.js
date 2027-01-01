/* Exercise at the fictional node "Yavir": a rule-driven adversary against a defending team.
   The whole run is a function of the variant and the list of decisions, so any computer can replay it. */
const Range=(()=>{
  const TURNS=12,POINTS=3,STEP=5;
  const kit=(v,k)=>{let a=(v*2654435761+k*40503+977)>>>0;const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};const int=(a,b)=>a+Math.floor(r()*(b-a+1));return {r,int,pick:a=>a[int(0,a.length-1)],mix:a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}return a}}};
  const SRC={wlan:'Ефір WLAN',links:'Канали й трафік',auth:'Журнал входів',sensors:'Датчики периметра',radio:'Спектр 868 МГц',gnss:'Час і GNSS'};
  const ROLES={radio:{name:'Радіопост',src:['radio','gnss'],act:['locate','band','clock']},admin:{name:'Адміністратор мережі',src:['wlan','links'],act:['pmf','cert','vlan','mfa','fcnt']},analyst:{name:'Аналітик',src:['auth','sensors'],act:['revoke']},chief:{name:'Керівник зміни',src:[],act:['gate','source','notify']}};
  /* ev: evidence sources that justify the action. */
  const ACT={
    locate:{t:'Знайти стороннє джерело за рівнем сигналу',c:1,once:false},
    band:{t:'Перевести датчики на запасну частоту',n:'датчики на запасній частоті',c:1,ev:['radio'],ctl:1},clock:{t:'Перейти на опорний генератор часу',n:'опорний генератор часу',c:1,ev:['gnss'],ctl:1},
    pmf:{t:'Зробити PMF обов’язковим',n:'обов’язковий PMF',c:1,ev:['wlan'],ctl:1},cert:{t:'Вимагати перевірки сертифіката сервера на клієнтах',n:'перевірка сертифіката сервера',c:1,ev:['wlan'],ctl:1},
    vlan:{t:'Закрити гостьовому сегменту доступ до керування',n:'ізоляція гостьового сегмента',c:1,ev:['auth','links'],ctl:1},mfa:{t:'Увімкнути другий чинник для входу в панель',n:'другий чинник для панелі',c:2,ev:['auth'],ctl:1},
    fcnt:{t:'Увімкнути перевірку лічильника кадрів датчиків',n:'перевірка лічильника кадрів',c:1,ev:['sensors'],ctl:1},revoke:{t:'Заблокувати обліковий запис operator2',c:1,ev:['auth'],ctl:1},
    gate:{t:'Надіслати наряд до воріт на 15 хв',c:2,ev:['sensors','radio'],once:false},source:{t:'Надіслати наряд до знайденого джерела',c:2,once:false},notify:{t:'Повідомити про інцидент за процедурою',c:1}};
  /* need: turns to succeed; from: what must already be held; gives: what is gained; stop: defence that blocks it. */
  const TECH={
    twin:{src:'wlan',name:'Двійник точки доступу',need:2,gives:'creds',stop:c=>c.cert,slow:c=>c.pmf,hurt:c=>c.pmf?0:3,
      low:'Клієнти службової мережі перепідключаються частіше, ніж зазвичай.',hi:'BSSID з назвою LAB-NET немає в реєстрі, рівень −41 дБм. Серія Deauthentication має чужий лічильник seq.',fix:['cert','source']},
    guest:{src:'links',name:'Пошук панелі з гостьової мережі',need:1,gives:'inside',stop:c=>c.vlan,hurt:()=>0,
      low:'Зросла кількість коротких з’єднань усередині вузла.',hi:'Одна адреса гостьового сегмента 10.20.0.57 за 5 хв звернулася до 38 адрес сегмента керування.',fix:['vlan']},
    login:{src:'auth',name:'Вхід за викраденим паролем',need:1,from:'creds',gives:'panel',stop:c=>c.revoke||c.mfa,hurt:()=>0,
      low:'Обліковий запис operator2 увійшов до панелі.',hi:'operator2 увійшов з нового пристрою, поки той самий працівник працював за своїм місцем.',fix:['revoke','mfa']},
    hop:{src:'auth',name:'Добір пароля з гостьового сегмента',need:2,from:'inside',gives:'panel',stop:c=>c.vlan||c.mfa,hurt:()=>0,
      low:'Кілька невдалих спроб входу до панелі.',hi:'62 невдалі спроби за 5 хв з адреси 10.20.0.57, логіни йдуть за абеткою.',fix:['vlan','mfa']},
    export:{src:'links',name:'Вивантаження журналів',need:2,from:'panel',gives:'GOAL',stop:()=>false,hurt:()=>0,
      low:'Вихідний трафік більший за звичайний.',hi:'Панель віддала 240 МБ журналів на зовнішню адресу, якої немає в переліку.',fix:['revoke','mfa','vlan']},
    noise:{src:'radio',name:'Завада на частоті датчиків',need:2,gives:'blind',stop:c=>c.band,hurt:c=>c.band?0:4,
      low:'Рівень шуму на 868 МГц зріс.',hi:'Шум вищий на 18 дБ без пауз уже кілька хвилин. Датчики передають, шлюз приймає менше ніж половину.',fix:['band','source','gate']},
    replay:{src:'sensors',name:'Повтор старих кадрів датчика',need:2,gives:'blind',stop:c=>c.fcnt,hurt:()=>0,
      low:'Датчик воріт повідомляє частіше, ніж за розкладом.',hi:'Датчик воріт надіслав FCnt 201 після 240. Код автентичності правильний, стан «зачинено».',fix:['fcnt','gate']},
    pass:{src:'sensors',name:'Прохід через ворота',need:2,from:'blind',gives:'GOAL',stop:c=>c.gate>0,hurt:()=>0,
      low:'Камера біля воріт на мить утратила зображення.',hi:'Датчик руху за воротами спрацював, а датчик воріт показує «зачинено».',fix:['gate']},
    spoof:{src:'gnss',name:'Підміна сигналів GNSS',need:2,gives:'time',stop:c=>c.clock,hurt:()=>1,
      low:'Поправка годинника сервера більша за звичайну.',hi:'C/N₀ усіх супутників майже однакова. Час GNSS відходить від опорного генератора на 40 мс щохвилини.',fix:['clock','source']},
    order:{src:'links',name:'Розлад часу в журналах',need:2,from:'time',gives:'GOAL',stop:c=>c.clock,hurt:()=>3,
      low:'Частину повідомлень відхилено як застарілі.',hi:'Мітки часу шлюзу й сервера розійшлися на 9 с. Справжні повідомлення відхилено, порядок подій утрачено.',fix:['clock']}};
  const PLAN={A:{name:'Викрасти журнали вузла',steps:[['twin','guest'],['login','hop'],['export']]},B:{name:'Непомітно пройти через ворота',steps:[['noise','replay'],['pass']]},C:{name:'Розладнати час і журнали',steps:[['spoof'],['order']]}};
  /* Half of the ordinary events look exactly like hostile ones in the feed; only the check tells them apart. */
  const NOISE={
    wlan:[['З’явилася нова мережа поруч.','Назва Kafe-Guest, рівень −83 дБм. Вузла не стосується.'],['Клієнт кілька разів перейшов між точками доступу.','Працівник ішов коридором. Обидві точки є в реєстрі.'],[TECH.twin.low,'Точку AP-2 перезавантажили після оновлення. Її BSSID є в реєстрі, чужих точок із назвою LAB-NET немає.']],
    links:[[TECH.export.low,'Планове оновлення з адреси виробника, підпис перевірено.'],['Оптична лінія на 2 с змінила маршрут.','Оператор підтвердив планові роботи.'],[TECH.guest.low,'Система моніторингу опитує сервери за розкладом. Адреса службова.'],[TECH.order.low,'Два повідомлення пролежали в черзі 7 с після перезапуску шлюзу. Годинники збігаються.']],
    auth:[[TECH.hop.low,'Три помилки поспіль з робочого місця чергового, потім правильний вхід.'],['Вхід до панелі поза графіком.','Черговий вийшов на заміну, керівник підтвердив.'],[TECH.login.low,'Звичний пристрій і робоче місце, час збігається з графіком.']],
    sensors:[['Датчик паркану пропустив повідомлення.','Один кадр утрачено, наступний прийшов за розкладом, FCnt зріс на 2.'],['Датчик руху спрацював двічі.','На кадрі камери собака.'],[TECH.replay.low,'Ворота справді відчиняли для машини. FCnt зростає, охорона підтвердила.'],[TECH.pass.low,'Камеру засліпили фари. Датчик руху мовчить.']],
    radio:[['Короткий сплеск на 868 МГц.','Тривав 0,4 с і повторився один раз: брелок від авто.'],[TECH.noise.low,'Зміна на 3 дБ, як учора о цій самій годині. Кадрів датчиків не втрачено.']],
    gnss:[['Кілька супутників ослабли.','Три супутники за рогом будівлі на 40 с, решта без змін: затінення.'],['Змінилася кількість супутників.','Два супутники зайшли за обрій, поправка часу стала.'],[TECH.spoof.low,'Генератор прогрівався після ввімкнення. За 10 хв поправка повернулася до норми, C/N₀ супутників різна.']]};
  const base=['pmf','cert','vlan','fcnt','clock'];
  function start(v){
    const k=kit(v,501),order=k.mix(['A','B','C']),on=k.mix(base).slice(0,2),pref={};for(const p in PLAN)pref[p]=PLAN[p].steps.map(s=>k.mix(s));
    return {v,order,on,pref,begin:k.int(2,3)};
  }
  /* log[t] is the list of decisions of turn t: 'chk:<event id>' or an action id. */
  function run(v,log){
    const S=start(v),k=kit(v,777),c={gate:0},out=[],st={plan:0,step:0,tech:null,prog:0,wait:S.begin,held:{},gone:{},goal:null,left:false,service:100,firstHostile:null,firstProof:null,notified:null,bad:[],located:null,hist:[]};
    for(const id of S.on)c[id]=true;const initial={...c};let proof=new Set(),ids=0,events=[],unjust=0;
    const usable=t=>!st.gone[t]&&!TECH[t].stop(c);
    const alive=()=>{ // what is held stays only while its way in is open
      for(const [g,t] of Object.entries(st.held)){const way=TECH[t];if(way.stop(c)||st.gone[t]&&g!=='creds'||way.from&&!st.held[way.from])delete st.held[g]}};
    for(let turn=1;turn<=TURNS;turn++){
      /* adversary */
      let note='';
      if(!st.goal&&!st.left&&turn>=S.begin){
        alive();
        let plan=PLAN[S.order[st.plan]],pref=S.pref[S.order[st.plan]];
        // lost a foothold: go back to the step that gives it
        while(st.step>0){const need=[...pref[st.step]].map(t=>TECH[t].from);if(need.some(n=>st.held[n]))break;st.step--;st.tech=null;st.prog=0;note='втратив здобутий доступ'}
        if(st.wait>turn){}
        else{
          if(st.tech&&!usable(st.tech)){note='шлях «'+TECH[st.tech].name+'» закрито';st.tech=null;st.prog=0;st.wait=turn+1}
          else{
            if(!st.tech){const opt=pref[st.step].find(t=>usable(t)&&(!TECH[t].from||st.held[TECH[t].from]));
              if(opt){st.tech=opt;st.prog=0}
              else{note='відмовився від мети «'+plan.name+'»';st.plan++;st.step=0;st.held={};if(st.plan>=S.order.length){st.left=true;note='припинив спроби'}else st.wait=turn+1}}
            if(st.tech){const T=TECH[st.tech];if(st.firstHostile===null)st.firstHostile=turn;st.prog++;st.service-=T.hurt(c);
              events.push({id:++ids,turn,src:T.src,text:T.low,more:T.hi,hostile:true,tech:st.tech});note=T.name;
              if(st.prog>=T.need+(T.slow?.(c)?2:0)){if(T.gives==='GOAL'){st.goal=turn;note+=': мети «'+plan.name+'» досягнуто'}else{st.held[T.gives]=st.tech;st.step++;note+=': вдалося'}st.tech=null;st.prog=0}}
          }}
      }
      st.hist.push({turn,note:note||(turn<S.begin?'спостерігає здалеку':st.left?'пішов':st.goal?'мети досягнуто':'готується'),tech:events.at(-1)?.turn===turn?events.at(-1).tech:null});
      /* ordinary life of the node */
      const busy=events.filter(e=>e.turn===turn).map(e=>e.src);
      for(const s of k.mix(Object.keys(SRC)).filter(s=>!busy.includes(s)).slice(0,2)){const fresh=NOISE[s].filter(n=>!events.some(e=>e.text===n[0]&&e.turn>=turn-2)),n=k.pick(fresh.length?fresh:NOISE[s]);events.push({id:++ids,turn,src:s,text:n[0],more:n[1],hostile:false})}
      const now=k.mix(events.filter(e=>e.turn===turn));events.splice(events.length-now.length,now.length,...now);
      /* defenders */
      const D=log[turn-1];out.push({turn,service:Math.max(0,st.service),controls:{...c},proof:[...proof],located:st.located});
      if(D===undefined)break;
      let left=POINTS;const res=[];
      for(const d of D){
        const [op,arg]=d.split(':');
        if(op==='chk'){const e=events.find(e=>e.id===+arg);if(!e||e.seen||left<1)continue;left--;e.seen=turn;if(e.hostile){proof.add(e.src);if(st.firstProof===null)st.firstProof=turn}res.push([d,e.more]);continue}
        const A=ACT[op];if(!A||left<A.c||A.ctl&&c[op]||op==='notify'&&st.notified!==null)continue;left-=A.c;
        const just=!A.ev||A.ev.some(s=>proof.has(s));
        if(op==='locate'){const t=['twin','noise','spoof'].find(t=>events.some(e=>e.tech===t&&e.turn>=turn-1)&&!st.gone[t]);st.located=t||null;res.push([d,t?'Рівень найвищий '+{twin:'біля північної стоянки',noise:'за огорожею з боку воріт',spoof:'на даху сусідньої будівлі'}[t]+'. Наряд має орієнтир.':'Стороннього джерела не знайдено.']);continue}
        if(op==='source'){if(st.located&&!st.gone[st.located]){st.gone[st.located]=true;res.push([d,'Наряд вилучив пристрій. Джерело більше не працює.']);st.located=null;st.wait=Math.max(st.wait,turn+2)}else{st.service-=5;unjust++;res.push([d,'Наряд нічого не знайшов: немає орієнтира.'])}continue}
        if(op==='gate'){c.gate=4;if(!just){st.service-=4;unjust++}res.push([d,just?'Наряд біля воріт до '+clock(turn+3)+'.':'Наряд біля воріт. Підстав для виїзду в журналі немає.']);continue}
        if(op==='notify'){if(proof.size){st.notified=turn;res.push([d,'Інцидент зареєстровано, докази додано.'])}else{st.service-=5;unjust++;res.push([d,'Повідомлення повернули: немає жодного підтвердженого доказу.'])}continue}
        c[op]=true;const loss=op==='revoke'&&!st.held.creds&&!proof.has('auth')?8:just?1:6;st.service-=loss;if(!just)unjust++;
        res.push([d,just?'Застосовано за підтвердженим доказом.':'Застосовано без підтвердженого доказу: частина служб перервалася.']);
      }
      if(c.gate>0)c.gate--;
      out.at(-1).results=res;out.at(-1).spent=POINTS-left;
    }
    const over=log.length>=TURNS||!!st.goal&&log.length>=st.goal;
    const delay=st.firstProof===null?null:st.firstProof-(st.firstHostile??st.firstProof);
    const parts={goal:st.goal?0:40,service:Math.round(Math.max(0,st.service)/5),detect:st.firstHostile===null?20:delay===null?0:Math.max(0,20-4*delay),care:Math.max(0,10-3*unjust),notify:st.notified===null?0:Math.max(0,10-3*Math.max(0,st.notified-st.firstProof-1))};
    return {v,S,initial,turn:Math.min(log.length+1,TURNS),over,out,events,st,controls:c,proof:[...proof],parts,score:Object.values(parts).reduce((a,b)=>a+b,0),delay,unjust,now:out.at(-1)};
  }
  /* Що команда може стверджувати за власними доказами (перевірені ворожі події) і що було насправді. */
  function facts(r){
    const goalOf=t=>Object.keys(PLAN).find(p=>PLAN[p].steps.some(s=>s.includes(t))),seen=r.events.filter(e=>e.hostile&&e.seen).sort((a,b)=>a.turn-b.turn),e=seen[0],h=r.st.hist.find(h=>h.tech),
      ops=r.out.flatMap(o=>o.results||[]).map(([d])=>d.split(':')[0]);
    return {goals:[...new Set(seen.map(e=>goalOf(e.tech)))],tech:e?e.tech:null,delay:e?(e.seen-e.turn)*STEP:null,
      act:h?h.tech:null,actTurn:h?h.turn:null,actGoal:h?goalOf(h.tech):null,intent:r.S.order[0],
      checks:ops.filter(o=>o==='chk').length,confirmed:seen.length,measures:ops.filter(o=>o!=='chk'&&o!=='locate').length};
  }
  const clock=turn=>{const m=9*60+(turn-1)*STEP;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  /* Short code of the run, so that the team can open the same state on another computer. */
  const AK=Object.keys(ACT);
  const encode=(v,log)=>v+'-'+log.map(t=>t.map(d=>{const [o,a]=d.split(':');return o==='chk'?'z'+(+a).toString(36):AK.indexOf(o).toString(36)}).join('')||'_').join('.');
  function decode(s){const m=/^(\d{1,2})-([0-9a-z._]*)$/.exec(String(s).trim());if(!m||+m[1]<1)return null;const log=m[2]===''?[]:m[2].split('.').map(t=>{const o=[];if(t==='_')return o;for(let i=0;i<t.length;){if(t[i]==='z'){const n=parseInt(t[i+1],36);if(!(n>0))return null;o.push('chk:'+n);i+=2}else{const a=AK[parseInt(t[i],36)];if(!a)return null;o.push(a);i++}}return o});return log.length>TURNS||log.includes(null)?null:{v:+m[1],log}}
  return {TURNS,POINTS,SRC,ROLES,ACT,TECH,PLAN,run,start,facts,clock,encode,decode,kit};
})();
if(typeof module!=='undefined')module.exports=Range;
