/* стани приладу для знімків: ЛР → [етап, код] */
window.SETUPS={
 1:[
  ['measure',`setsel('avg','50');add(0,1);setk('dist',20);await w(2800)`],
  ['analyse',`add(0,1,2,3);A.go('analyse');await w(150);setsel('avg','50');setk('dist',40);press('fit');await w(2800)`],
  ['defend',`add(0,1,2,3);A.go('defend');await w(150);setsel('avg','50');setk('dist',60);add(4);setk('pow',-10);await w(2800)`]],
 2:[
  ['measure',`setk('frame',2);await w(80);press('rsn');await w(300)`],
  ['analyse',`add(0,1);A.go('analyse');await w(150);setk('frame',2);await w(100);press('rsn');await w(300)`],
  ['defend',`add(0,1);A.go('defend');await w(150);setsel('type','від');await w(250)`]],
 3:[
  ['measure',`setk('a',1);setk('b',2);press('rec');await w(80);setk('a',3);setk('b',4);await w(200)`],
  ['measure',`add(0,1,2);await w(100);const f=[...document.querySelectorAll('.over button,.rig button')].find(e=>/^Профіль/.test(e.textContent.trim()));f&&f.click();await w(250)`],
  ['analyse',`add(0,1,2,3,4);A.go('analyse');await w(250)`],
  ['defend',`add(0,1,2,3,4);A.go('defend');await w(150);press('guard');await w(250)`]],
 4:[
  ['measure',`press('jump');await w(900);press('rec');await w(100)`],
  ['analyse',`add(0,1);A.go('analyse');await w(300);setk('time',M.rows[0].t)`],
  ['defend',`add(0,1);A.go('defend');await w(150);setk('time',M.rows[2].t+4);await w(700)`]],
 5:[
  ['measure',`press('peak');await w(80);press('rec');setsel('fft','2048');await w(300);press('peak');setsel('span','100 кГц');await w(500);press('rec');press('peak');await w(900)`],
  ['analyse',`add(0,1,2);A.go('analyse');await w(150);setsel('view','Сузір’я');await w(1200)`],
  ['defend',`add(0,1,2);A.go('defend');await w(150);setsel('fft','2048');setsel('win','Ганна');setsel('span','500 кГц');await w(300);setk('marker',M.rows[3].f);await w(900)`],
  ['defend',`add(0,1,2,3,4);A.go('defend');await w(150);setsel('fft','2048');setsel('win','Ганна');setsel('span','500 кГц');setk('gain',15);await w(300);setk('marker',M.rows[4].f);await w(900)`]],
 6:[
  ['measure',`setk('ev',2);await w(300)`],
  ['measure',`add(0);setk('thr',-65);await w(300)`],
  ['analyse',`add(0,1,2);A.go('analyse');await w(150);setk('thr',-75);await w(300)`],
  ['defend',`add(0,1,2);A.go('defend');await w(150);press('reg');setk('thr',-74);await w(150);add(3);setk('ev',2);setk('px',M.rows[4].x);setk('py',M.rows[4].y);await w(400)`]],
 7:[
  ['measure',`setsel('zoom','60 мс');await w(200);setk('t1',M.rows[0].t1);setk('t2',M.rows[0].t2);setk('f1',M.rows[0].f1);setk('f2',M.rows[0].f2);press('bw');await w(700)`],
  ['measure',`add(0,1);setsel('zoom','60 мс');await w(150);press('mode');await w(100);setk('t1',M.rows[2].t1);setk('t2',M.rows[2].t2);await w(700)`],
  ['analyse',`add(0,1,2);A.go('analyse');await w(700)`],
  ['defend',`add(0,1,2);A.go('defend');await w(200);press('ep');await w(900)`]],
 8:[
  ['measure',`setk('msg',M.rows[0].no);await w(300)`],
  ['measure',`add(0,1);press('fly');await w(100);setk('fly',M.rows[2].t);await w(300)`],
  ['analyse',`add(0,1,2,3);A.go('analyse');await w(150);press('lim');await w(300)`],
  ['defend',`add(0,1,2,3);A.go('defend');await w(150);press('rule');await w(300)`]],
 9:[
  ['measure',`setk('time',20);press('ref');await w(150);press('rec');await w(300)`],
  ['analyse',`setk('time',20);press('ref');add(0,1);A.go('analyse');await w(150);setk('time',M.rows[1].t);await w(400)`],
  ['defend',`setk('time',20);press('ref');add(0,1);A.go('defend');await w(150);setk('thr',2);await w(400)`]],
 10:[
  ['measure',`add(0);await w(100);setk('req',3);await w(300)`],
  ['analyse',`add(0,1,2,3,4,5);A.go('analyse');await w(150);setk('req',4);await w(300)`],
  ['defend',`add(0,1,2,3,4,5);A.go('defend');await w(200);A.st.plan.add(A.d.need[0]);A.st.f=A.d.need[0];A.rig.refresh();await w(300)`]]};
window.RUN=async(n,i)=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),A=STAND,M=LABS[n].solve(A.v),$=s=>document.querySelector(s);
 const kb=k=>k==='rec'?$('.rec'):$('[data-k="'+k+'"]'),press=k=>kb(k).click(),add=(...a)=>a.forEach(j=>{const{i:_,...x}=M.rows[j];A.add(x)});
 const keyo=k=>A.rig.o.keys.find(x=>x.id===k),setk=(k,x)=>{const o=keyo(k);if(o.param){press(k);o.param.set(x)}A.rig.refresh();A.rig.redraw&&A.rig.redraw()},setsel=(k,t)=>{for(let z=0;z<12&&!kb(k).querySelector('b').textContent.startsWith(t);z++)press(k)};
 const g=A.S.ans;for(const q of CORE.inputs(LABS[n].steps.predict,A.d,A.S))g[q.id]=M.ans[q.id];A.go('measure');await w(200);
 await (new Function('w','A','M','$','press','add','setk','setsel','return (async()=>{'+SETUPS[n][i][1]+'})()'))(w,A,M,$,press,add,setk,setsel);await w(200);scrollTo(0,0);return A.step};
