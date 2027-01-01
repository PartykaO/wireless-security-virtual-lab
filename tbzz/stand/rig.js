/* Корпус приладу: екран, софт-клавіші, ручка активного параметра, клавіша «Записати». */
(function(root){
'use strict';
const K=root.K,h=K.h;
const I={ok:'<path d="M5 12.5l4.6 4.6L19.5 7"/>',no:'<path d="M6 6l12 12M18 6L6 18"/>',down:'<path d="M6 9l6 6 6-6"/>',help:'<circle cx="12" cy="12" r="9.2"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4 2.9c-.9.5-1.3 1-1.3 1.9M12 17.2v.1"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',moon:'<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z"/>',bin:'<path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7"/>',right:'<path d="M5 12h14M13 6l6 6-6 6"/>',wait:'<circle cx="12" cy="12" r="3"/>',info:'<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5M12 7.4v.1"/>'};
K.icon=n=>K.svg('0 0 24 24',I[n],'i');

K.Rig=class{
 constructor(host,o){
  this.o=o;this.keys=o.keys||[];this.cur=this.keys.findIndex(k=>k.param&&!(k.off&&k.off()));this.turn=0;
  this.canvas=o.draw?h('canvas',{role:'img','aria-label':o.aria||o.title}):null;
  this.live=h('p.sr',{'aria-live':'polite'});
  this.scr=h('div.screen',{tabindex:'0',role:'group','aria-label':'Екран приладу. Стрілки ліворуч і праворуч змінюють активний параметр, клавіша R записує вимір.'},this.canvas);
  if(o.over)this.scr.append(this.over=h('div.over'));
  this.soft=h('div.soft',{role:'toolbar','aria-label':'Клавіші приладу'});
  this.capL=h('b',o.title);this.capR=h('span.sim',o.sim||'Навчальна симуляція');
  this.knob=h('button.knob',{type:'button',role:'slider','aria-label':'Ручка налаштування'});
  this.knob.append(K.svg('0 0 100 100','<circle cx="50" cy="50" r="47" fill="none" stroke="var(--keyln)" stroke-width="2"/><path class="arc" fill="none" stroke="#d9b200" stroke-width="5" d=""/><g class="dial"><circle cx="50" cy="50" r="37" fill="#1a2127"/><g stroke="#46525d" stroke-width="2">'+Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return '<path d="M'+(50+33*Math.cos(a)).toFixed(1)+' '+(50+33*Math.sin(a)).toFixed(1)+'L'+(50+37*Math.cos(a)).toFixed(1)+' '+(50+37*Math.sin(a)).toFixed(1)+'"/>'}).join('')+'</g><circle cx="50" cy="50" r="28" fill="#2b353e"/><path d="M50 16V32" stroke="#ffd60a" stroke-width="5" stroke-linecap="round"/></g>'));
  this.pn=h('div.p');this.inp=h('input',{type:'text',inputmode:'decimal',autocomplete:'off','aria-label':'Значення активного параметра'});this.pu=h('span');
  const rep=(b,dir)=>{let t=0,i=0;const go=()=>{this.step(dir);t=setTimeout(go,i++?60:380)},stop=()=>{clearTimeout(t);i=0};b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();b.setPointerCapture(e.pointerId);go()});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,stop);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.step(dir)}})};
  const minus=h('button',{type:'button','aria-label':'Менше'},'−'),plus=h('button',{type:'button','aria-label':'Більше'},'+');rep(minus,-1);rep(plus,1);
  this.pm=h('div.step2',minus,plus);
  this.rec=o.record?h('button.rec',{type:'button',onclick:()=>this.record()},o.record.label||'Записати',h('small',o.record.small||'у журнал · клавіша R')):null;
  this.runB=o.run?h('button.run',{type:'button',onclick:()=>{o.run.set(!o.run.get());this.refresh()}}):null;
  this.deck=h('div.deck',this.knob,h('div.read',this.pn,h('div.n',this.inp,this.pu)),this.pm,this.runB,this.rec);
  this.el=h('section.rig'+(o.tall?'.tall':''),{'aria-label':'Прилад: '+o.title},h('div.cap',this.capL,this.capR),h('div.rig-in',this.scr,this.soft),this.deck,this.live);
  host.append(this.el);
  if(this.canvas)this.s=new K.Screen(this.canvas,(c,w,hh,t)=>o.draw(c,w,hh,t));
  this.bind();this.refresh();
 }
 get p(){const k=this.keys[this.cur];return k&&k.param}
 bind(){
  this.scr.addEventListener('keydown',e=>{if(e.target!==this.scr)return;this.onKey(e)});this.knob.addEventListener('keydown',e=>this.onKey(e));
  let a0=0,acc=0,on=false;const ang=e=>{const r=this.knob.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI};
  this.knob.addEventListener('pointerdown',e=>{if(!this.p)return;on=true;a0=ang(e);acc=0;this.knob.setPointerCapture(e.pointerId);this.knob.focus({preventScroll:true});e.preventDefault()});
  this.knob.addEventListener('pointermove',e=>{if(!on)return;const a=ang(e);let d=a-a0;if(d>180)d-=360;if(d<-180)d+=360;a0=a;acc+=d;this.turn+=d;const p=this.p,per=Math.max(1,Math.round((p.max-p.min)/p.step/120));while(Math.abs(acc)>=9){this.step(Math.sign(acc)*per,true);acc-=9*Math.sign(acc)}this.paintKnob()});
  for(const n of['pointerup','pointercancel'])this.knob.addEventListener(n,()=>{on=false});
  let wa=0;const wheel=e=>{if(!this.p)return;e.preventDefault();wa+=Math.sign(e.deltaY||e.deltaX);this.step(-Math.sign(wa)*(e.shiftKey?10:1));wa=0};
  this.knob.addEventListener('wheel',wheel,{passive:false});if(this.canvas&&!this.o.nowheel)this.scr.addEventListener('wheel',e=>{if(document.activeElement===this.scr)wheel(e)},{passive:false});
  this.inp.addEventListener('input',()=>{this.dirty=true});for(const n of['change','blur'])this.inp.addEventListener(n,()=>this.commit());
  this.inp.addEventListener('keydown',e=>{if(e.key==='Enter')this.commit();if(e.key==='ArrowUp'){e.preventDefault();this.step(1)}if(e.key==='ArrowDown'){e.preventDefault();this.step(-1)}});
  this.inp.addEventListener('focus',()=>this.inp.select());
 }
 onKey(e){if(e.ctrlKey||e.metaKey||e.altKey)return;const p=this.p,k=e.key,big=p?p.big||p.step*10:0;let d=null;
  if((k==='r'||k==='R'||k==='к'||k==='К')&&this.rec&&!this.rec.disabled){e.preventDefault();return this.record()}
  if(!p)return;if(k==='ArrowRight'||k==='ArrowUp')d=e.shiftKey?big:p.step;else if(k==='ArrowLeft'||k==='ArrowDown')d=-(e.shiftKey?big:p.step);else if(k==='PageUp')d=big;else if(k==='PageDown')d=-big;else if(k==='Home')return e.preventDefault(),this.put(p.min);else if(k==='End')return e.preventDefault(),this.put(p.max);
  if(d!==null){e.preventDefault();this.put(p.get()+d)}}
 /* число, введене в поле, набуває чинності за Enter, після виходу з поля або перед наступною дією з приладом.
    Поле завжди показує те, що прилад справді встановив; для суто від’ємних величин мінус можна не писати */
 txt(x){const p=this.p;return(p.fmt||(z=>K.fmt(z,p.d||0)))(x??p.get())}
 show(){if(!this.p||this.dirty)return;const s=this.txt();if(this.inp.value!==s){this.inp.value=s;if(document.activeElement===this.inp)this.inp.select()}}
 commit(){if(!this.dirty)return;this.dirty=false;const p=this.p,s=this.inp.value.trim();if(!p)return;let x=K.num(s);if(p.max<=0&&x>0)x=-x;
  if(Number.isFinite(x)){this.put(x);if(x<p.min-p.step||x>p.max+p.step)this.toast('Можливі значення: від '+this.txt(p.min)+' до '+this.txt(p.max)+(p.unit&&!/^(з|of) /.test(p.unit)?' '+p.unit:'')+'.')}else if(s)this.toast('Тут потрібне число.');this.show()}
 step(n){this.commit();const p=this.p;if(p){this.turn+=n*9;this.put(p.get()+n*p.step)}}
 put(x){const p=this.p;x=K.clamp(Math.round((x-p.min)/p.step)*p.step+p.min,p.min,p.max);p.set(+x.toFixed(6));this.refresh();this.s&&this.s.redraw()}
 /* зробити параметр активним: з клавіші або програмно */
 pick(id){this.commit();const i=this.keys.findIndex(k=>k.id===id);if(i>=0&&this.keys[i].param){this.cur=i;this.refresh()}}
 press(k,i){this.commit();if(k.param)this.cur=i;else if(k.press)k.press();this.refresh();this.s&&this.s.redraw();this.o.onkey&&this.o.onkey(k.id)}
 refresh(){
  if(this.cur>=0){const k=this.keys[this.cur];if(k.off&&k.off())this.cur=this.keys.findIndex(q=>q.param&&!(q.off&&q.off()))}
  const vis=this.keys.map((k,i)=>[k,i]).filter(([k])=>!(k.hide&&k.hide()));
  if(this.soft.childElementCount!==vis.length||vis.some(([k],j)=>this.soft.children[j].dataset.k!==k.id)){this.soft.replaceChildren(...vis.map(([k,i])=>h('button.key'+(k.press&&!k.val?'.act':''),{type:'button','data-k':k.id,onclick:()=>this.press(k,i)},h('span'),h('b'))))}
  vis.forEach(([k,i],j)=>{const b=this.soft.children[j];b.firstChild.textContent=k.label;b.lastChild.textContent=k.val?k.val():'';b.lastChild.hidden=!k.val;b.disabled=!!(k.off&&k.off());if(k.param)b.setAttribute('aria-pressed',i===this.cur);else if(k.on)b.setAttribute('aria-pressed',!!k.on());else b.removeAttribute('aria-pressed')});
  const p=this.p,k=this.keys[this.cur];this.knob.hidden=this.pm.hidden=!p;this.inp.parentElement.hidden=!p;this.pn.textContent=p?p.name||k.label:(this.o.nopar||'');
  if(p){this.show();this.inp.style.width=(Math.max(3,this.inp.value.length)+.6)+'ch';this.inp.inputMode=p.min<0&&p.max>0?'text':'decimal';this.pu.textContent=p.unit||'';this.knob.setAttribute('aria-valuemin',p.min);this.knob.setAttribute('aria-valuemax',p.max);this.knob.setAttribute('aria-valuenow',p.get());this.knob.setAttribute('aria-valuetext',k.label+': '+this.txt()+' '+(p.unit||''));this.paintKnob()}
  if(this.runB){const r=this.o.run.get();this.runB.classList.toggle('off',!r);this.runB.replaceChildren(h('i'),r?(this.o.run.on||'Стоп'):(this.o.run.offt||'Пуск'));this.runB.setAttribute('aria-pressed',r)}
  this.poke();if(this.o.state)this.o.state(this)}
 paintKnob(){const p=this.p;if(!p)return;const t=(p.get()-p.min)/(p.max-p.min||1),a0=-225,a=a0+270*K.clamp(t,0,1),P=x=>(50+47*Math.cos(x*Math.PI/180)).toFixed(2)+' '+(50+47*Math.sin(x*Math.PI/180)).toFixed(2);K.$('.arc',this.knob).setAttribute('d','M'+P(a0)+'A47 47 0 '+(a-a0>180?1:0)+' 1 '+P(a));K.$('.dial',this.knob).setAttribute('transform','rotate('+(a+90).toFixed(1)+' 50 50)')}
 record(){this.commit();if(this.rec&&this.rec.disabled)return;const r=this.o.record.fn();this.refresh();return r}
 lock(why){if(!this.rec)return;this.rec.disabled=!!why;this.rec.title=why||''}
 toast(t){K.$('.toast',this.scr)?.remove();const e=h('div.toast',{role:'status'},t);this.scr.append(e);clearTimeout(this.tt);this.tt=setTimeout(()=>e.remove(),3200)}
 /* коротке підтвердження просто на клавіші «Записати»: на телефоні журналу поруч не видно */
 done(t){const b=this.rec;if(!b)return;b.dataset.ok=t;b.classList.remove('okd');void b.offsetWidth;b.classList.add('okd');clearTimeout(this.ot);this.ot=setTimeout(()=>b.classList.remove('okd'),1300)}
 /* озвучення для читача з екрана: останній показ через пів секунди після дії. Прилад, що малює безперервно, не відсуває його */
 say(t){this.sn=t}
 poke(){clearTimeout(this.st);this.st=setTimeout(()=>{if(this.sn&&this.live.textContent!==this.sn)this.live.textContent=this.sn},500)}
 title(l,r){if(l!=null)this.capL.textContent=l;if(r!=null)this.capR.textContent=r}
 redraw(){this.s&&this.s.redraw()}
 play(f){this.s&&this.s.play(K.calm()?Math.min(f,2):f)}
 shot(){try{if(!this.canvas)return null;const c=document.createElement('canvas'),x=c.getContext('2d');c.width=this.canvas.width;c.height=this.canvas.height;x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(this.canvas,0,0);return c.toDataURL('image/png')}catch{return null}}
 hint(sel){const e=sel==='rec'?this.rec:sel==='knob'?this.knob:sel==='screen'?this.scr:K.$('[data-k="'+sel+'"]',this.soft);if(!e)return;e.classList.remove('hint');void e.offsetWidth;e.classList.add('hint');e.scrollIntoView({block:'nearest',behavior:'smooth'});setTimeout(()=>e.classList.remove('hint'),4200)}
 dead(){this.s&&this.s.stop();this.el.remove()}
};
})(window);
