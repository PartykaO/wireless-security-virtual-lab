/* Exercise at the fictional node "Yavir": a rule-driven adversary against a defending team.
   The whole run is a function of the variant and the list of decisions, so any computer can replay it. */
const Range=(()=>{
  const TURNS=12,POINTS=3,STEP=5;
  const kit=(v,k)=>{let a=(v*2654435761+k*40503+977)>>>0;const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};const int=(a,b)=>a+Math.floor(r()*(b-a+1));return {r,int,pick:a=>a[int(0,a.length-1)],mix:a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}return a}}};
  const SRC={wlan:'WLAN monitor',links:'Links and traffic',auth:'Login log',sensors:'Perimeter sensors',radio:'868 MHz spectrum',gnss:'Time and GNSS'};
  const ROLES={radio:{name:'Radio operator',src:['radio','gnss'],act:['locate','band','clock']},admin:{name:'Network administrator',src:['wlan','links'],act:['pmf','cert','vlan','mfa','fcnt']},analyst:{name:'Analyst',src:['auth','sensors'],act:['revoke']},chief:{name:'Shift leader',src:[],act:['gate','source','notify']}};
  /* ev: evidence sources that justify the action. */
  const ACT={
    locate:{t:'Locate the unknown source by signal level',c:1,once:false},
    band:{t:'Switch the sensors to the backup frequency',n:'sensors on the backup frequency',c:1,ev:['radio'],ctl:1},clock:{t:'Switch to the reference clock',n:'reference clock',c:1,ev:['gnss'],ctl:1},
    pmf:{t:'Make PMF mandatory',n:'mandatory PMF',c:1,ev:['wlan'],ctl:1},cert:{t:'Require clients to verify the server certificate',n:'server certificate verification',c:1,ev:['wlan'],ctl:1},
    vlan:{t:'Block guest access to the control segment',n:'guest network isolation',c:1,ev:['auth','links'],ctl:1},mfa:{t:'Turn on two-factor login for the panel',n:'two-factor login for the panel',c:2,ev:['auth'],ctl:1},
    fcnt:{t:'Turn on frame counter checks for the sensors',n:'frame counter checks',c:1,ev:['sensors'],ctl:1},revoke:{t:'Lock the operator2 account',c:1,ev:['auth'],ctl:1},
    gate:{t:'Send a patrol to the gate for 15 min',c:2,ev:['sensors','radio'],once:false},source:{t:'Send a patrol to the located source',c:2,once:false},notify:{t:'Report the incident following the procedure',c:1}};
  /* need: turns to succeed; from: what must already be held; gives: what is gained; stop: defence that blocks it. */
  const TECH={
    twin:{src:'wlan',name:'Evil twin access point',need:2,gives:'creds',stop:c=>c.cert,slow:c=>c.pmf,hurt:c=>c.pmf?0:3,
      low:'Clients on the staff network are reconnecting more often than usual.',hi:'An access point named LAB-NET has a BSSID that is not in the registry, level −41 dBm. A series of deauthentication frames carries a sequence counter that does not match.',fix:['cert','source']},
    guest:{src:'links',name:'Scanning for the panel from the guest network',need:1,gives:'inside',stop:c=>c.vlan,hurt:()=>0,
      low:'There are more short connections inside the site than before.',hi:'In 5 minutes, one guest address, 10.20.0.57, contacted 38 addresses in the control segment.',fix:['vlan']},
    login:{src:'auth',name:'Login with a stolen password',need:1,from:'creds',gives:'panel',stop:c=>c.revoke||c.mfa,hurt:()=>0,
      low:'The operator2 account logged in to the panel.',hi:'operator2 logged in from a new device while the same employee was working at their desk.',fix:['revoke','mfa']},
    hop:{src:'auth',name:'Password guessing from the guest network',need:2,from:'inside',gives:'panel',stop:c=>c.vlan||c.mfa,hurt:()=>0,
      low:'Several failed attempts to log in to the panel.',hi:'62 failed attempts in 5 minutes from 10.20.0.57, with usernames in alphabetical order.',fix:['vlan','mfa']},
    export:{src:'links',name:'Log exfiltration',need:2,from:'panel',gives:'GOAL',stop:()=>false,hurt:()=>0,
      low:'Outgoing traffic is higher than usual.',hi:'The panel sent 240 MB of logs to an external address that is not on the approved list.',fix:['revoke','mfa','vlan']},
    noise:{src:'radio',name:'Interference on the sensor frequency',need:2,gives:'blind',stop:c=>c.band,hurt:c=>c.band?0:4,
      low:'The noise level at 868 MHz has risen.',hi:'Noise has stayed 18 dB higher for several minutes without a pause. The sensors are transmitting, but the gateway receives less than half of the frames.',fix:['band','source','gate']},
    replay:{src:'sensors',name:'Replay of old sensor frames',need:2,gives:'blind',stop:c=>c.fcnt,hurt:()=>0,
      low:'The gate sensor reports more often than scheduled.',hi:'The gate sensor sent FCnt 201 after 240. The authentication code is valid and the state is “closed”.',fix:['fcnt','gate']},
    pass:{src:'sensors',name:'Entry through the gate',need:2,from:'blind',gives:'GOAL',stop:c=>c.gate>0,hurt:()=>0,
      low:'The gate camera lost its picture for a moment.',hi:'The motion sensor behind the gate was triggered while the gate sensor shows “closed”.',fix:['gate']},
    spoof:{src:'gnss',name:'GNSS signal spoofing',need:2,gives:'time',stop:c=>c.clock,hurt:()=>1,
      low:'The server clock correction is larger than usual.',hi:'All satellites have almost the same C/N₀. GNSS time drifts from the reference clock by 40 ms every minute.',fix:['clock','source']},
    order:{src:'links',name:'Clock mismatch in the logs',need:2,from:'time',gives:'GOAL',stop:c=>c.clock,hurt:()=>3,
      low:'Some messages were rejected as stale.',hi:'Gateway and server timestamps differ by 9 s. Genuine messages were rejected and the order of events is lost.',fix:['clock']}};
  const PLAN={A:{name:'Steal the site’s logs',steps:[['twin','guest'],['login','hop'],['export']]},B:{name:'Enter through the gate unnoticed',steps:[['noise','replay'],['pass']]},C:{name:'Disrupt the clocks and logs',steps:[['spoof'],['order']]}};
  /* Half of the ordinary events look exactly like hostile ones in the feed; only the check tells them apart. */
  const NOISE={
    wlan:[['A new network has appeared nearby.','It is called Kafe-Guest, level −83 dBm, and has nothing to do with the site.'],['A client moved between access points several times.','An employee was walking down the corridor. Both access points are in the registry.'],[TECH.twin.low,'Access point AP-2 was restarted after an update. Its BSSID is in the registry, and no unknown access points use the name LAB-NET.']],
    links:[[TECH.export.low,'A scheduled update from the vendor’s address, and the signature is valid.'],['The fiber link switched routes for 2 s.','The provider confirmed scheduled maintenance.'],[TECH.guest.low,'The monitoring system polls the servers on schedule. The address is internal.'],[TECH.order.low,'Two messages waited in the queue for 7 s after the gateway restarted. The clocks match.']],
    auth:[[TECH.hop.low,'Three failed logins in a row from the duty officer’s workstation, then a correct one.'],['A panel login outside the schedule.','The duty officer was covering for a colleague, and the shift leader confirmed it.'],[TECH.login.low,'A known device and workstation, and the time matches the schedule.']],
    sensors:[['The fence sensor missed a message.','One frame was lost, the next arrived on schedule, and FCnt grew by 2.'],['The motion sensor was triggered twice.','The camera shows a dog.'],[TECH.replay.low,'The gate really was opened for a car. FCnt is increasing, and security confirmed it.'],[TECH.pass.low,'Headlights dazzled the camera. The motion sensor stayed silent.']],
    radio:[['A short burst at 868 MHz.','It lasted 0.4 s and repeated once: a car key fob.'],[TECH.noise.low,'A 3 dB change, the same as yesterday at this hour. No sensor frames were lost.']],
    gnss:[['Several satellites got weaker.','Three satellites went behind the corner of a building for 40 s and the rest did not change: signal blockage.'],['The number of satellites has changed.','Two satellites went below the horizon, and the clock correction is stable.'],[TECH.spoof.low,'The oscillator was warming up after being switched on. Within 10 minutes the correction was back to normal, and the satellites have different C/N₀ values.']]};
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
        while(st.step>0){const need=[...pref[st.step]].map(t=>TECH[t].from);if(need.some(n=>st.held[n]))break;st.step--;st.tech=null;st.prog=0;note='lost the access it had gained'}
        if(st.wait>turn){}
        else{
          if(st.tech&&!usable(st.tech)){note='the “'+TECH[st.tech].name+'” route is closed';st.tech=null;st.prog=0;st.wait=turn+1}
          else{
            if(!st.tech){const opt=pref[st.step].find(t=>usable(t)&&(!TECH[t].from||st.held[TECH[t].from]));
              if(opt){st.tech=opt;st.prog=0}
              else{note='gave up on the goal “'+plan.name+'”';st.plan++;st.step=0;st.held={};if(st.plan>=S.order.length){st.left=true;note='stopped trying'}else st.wait=turn+1}}
            if(st.tech){const T=TECH[st.tech];if(st.firstHostile===null)st.firstHostile=turn;st.prog++;st.service-=T.hurt(c);
              events.push({id:++ids,turn,src:T.src,text:T.low,more:T.hi,hostile:true,tech:st.tech});note=T.name;
              if(st.prog>=T.need+(T.slow?.(c)?2:0)){if(T.gives==='GOAL'){st.goal=turn;note+=': goal “'+plan.name+'” reached'}else{st.held[T.gives]=st.tech;st.step++;note+=': succeeded'}st.tech=null;st.prog=0}}
          }}
      }
      st.hist.push({turn,note:note||(turn<S.begin?'watching from a distance':st.left?'left':st.goal?'goal reached':'preparing'),tech:events.at(-1)?.turn===turn?events.at(-1).tech:null});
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
        if(op==='locate'){const t=['twin','noise','spoof'].find(t=>events.some(e=>e.tech===t&&e.turn>=turn-1)&&!st.gone[t]);st.located=t||null;res.push([d,t?'The level is highest '+{twin:'near the north parking lot',noise:'outside the fence on the gate side',spoof:'on the roof of the building next door'}[t]+'. The patrol has a lead.':'No unknown source found.']);continue}
        if(op==='source'){if(st.located&&!st.gone[st.located]){st.gone[st.located]=true;res.push([d,'The patrol seized the device. The source has gone silent.']);st.located=null;st.wait=Math.max(st.wait,turn+2)}else{st.service-=5;unjust++;res.push([d,'The patrol found nothing because it had no lead.'])}continue}
        if(op==='gate'){c.gate=4;if(!just){st.service-=4;unjust++}res.push([d,just?'Patrol at the gate until '+clock(turn+3)+'.':'Patrol at the gate. The log gives no reason for the call-out.']);continue}
        if(op==='notify'){if(proof.size){st.notified=turn;res.push([d,'The incident is registered with the evidence attached.'])}else{st.service-=5;unjust++;res.push([d,'The report was returned because there is no confirmed evidence.'])}continue}
        c[op]=true;const loss=op==='revoke'&&!st.held.creds&&!proof.has('auth')?8:just?1:6;st.service-=loss;if(!just)unjust++;
        res.push([d,just?'Applied on confirmed evidence.':'Applied without confirmed evidence, so some services were interrupted.']);
      }
      if(c.gate>0)c.gate--;
      out.at(-1).results=res;out.at(-1).spent=POINTS-left;
    }
    const over=log.length>=TURNS||!!st.goal&&log.length>=st.goal;
    const delay=st.firstProof===null?null:st.firstProof-(st.firstHostile??st.firstProof);
    const parts={goal:st.goal?0:40,service:Math.round(Math.max(0,st.service)/5),detect:st.firstHostile===null?20:delay===null?0:Math.max(0,20-4*delay),care:Math.max(0,10-3*unjust),notify:st.notified===null?0:Math.max(0,10-3*Math.max(0,st.notified-st.firstProof-1))};
    return {v,S,initial,turn:Math.min(log.length+1,TURNS),over,out,events,st,controls:c,proof:[...proof],parts,score:Object.values(parts).reduce((a,b)=>a+b,0),delay,unjust,now:out.at(-1)};
  }
  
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
