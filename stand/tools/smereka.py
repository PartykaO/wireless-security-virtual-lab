"""Знімки кіберполігона «Смерека» для покрокових інструкцій: ai-range/guide/p01-1.webp … shift-5.webp.
Запуск із кореня репозиторію: python3 stand/tools/smereka.py [вираз або -] [uk|en] [тека]
Англійські знімки йдуть в en/ai-range/guide, висоти – в i18n/range-size.json; українські – в ai-range/guide,
висоти – в ai-range/js/guide-size.js. Після цього: node i18n/build.js -s. Варіант 99, ширина знімка 900."""
import sys,json,io,os,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..');ONLY=sys.argv[1] if len(sys.argv)>1 and sys.argv[1]!='-' else '';L=sys.argv[2] if len(sys.argv)>2 else 'en';EN=L=='en'
OUT=sys.argv[3] if len(sys.argv)>3 else ROOT+('/en/ai-range/guide/' if EN else '/ai-range/guide/')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
SRV=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT));SRV.handle_error=lambda *a:None;threading.Thread(target=SRV.serve_forever,daemon=True).start();BASE=f'http://127.0.0.1:{SRV.server_port}/'+('en/' if EN else '')+'ai-range/index.html'
HELP='''window.w=ms=>new Promise(r=>setTimeout(r,ms));window.Q=(s,r=document)=>[...r.querySelectorAll(s)];window.q1=(s,r=document)=>r.querySelector(s);window.P=n=>POSTS.find(p=>p.n===n);window.V=99;
window.idle=async()=>{for(let k=0;k<1200;k++){await w(50);if(!q1('.busy'))return}throw Error('надто довго')};
window.clk=async s=>{const e=typeof s==='string'?q1(s):s;if(!e)throw Error('немає '+s);e.click();await w(60);await idle()};
window.set=(s,v)=>{const e=q1(s);if(!e)throw Error('немає '+s);e.value=v;for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))};
window.hide=s=>Q(s).forEach(e=>{e.style.display='none'});
window.go=async(n,a)=>{Site.data.posts[n]={a:{...P(n).blank(),...a},done:false,note:'',tries:0};Site.save();location.hash='#post-'+n;await w(250);await idle();await w(200);if(!q1('.ask')?.children.length)throw Error('пост не відкрився')};
/* перебір відповідей: яка з них правильна, каже сам пост */
window.right=(n,a,key,opts,i)=>{for(const o of opts){const z={...a,[key]:o};if(P(n).judge(V,z)[i].ok)return o}throw Error('немає правильної '+key)};
window.rows=(s,f=0,t)=>Q(s+' tbody tr').slice(f,t);window.col=(s,i,j=i)=>Q(s+' tbody tr').flatMap(r=>[...r.children].slice(i,j+1)).map(e=>(e.snug=true,e));
window.A1=()=>{const d=P(1).make(V),o=d.offers[d.ask];return{f:String(Math.round(o.f)),p:UI.num(o.prec*100,2),pick:String(d.best),who:Object.fromEntries(d.tasks.map((t,i)=>[i,t.w])),view:1}};
window.A2=()=>({f:Core.BASE.slice(),s:'plc',log:[{f:P(2).ALL,s:'rnd'},{f:Core.BASE.slice(),s:'plc'}],bad:P(2).make(V).audit.f.map((x,i)=>x.bad?i:-1).filter(i=>i>=0),why:'desk'});
window.A3=()=>{const p=P(3),b=p.make(V).budget,k='HGB';let pos=0;for(let i=0;i<=1000;i+=2)if(p.at(V,k,p.toT(V,k,i)).hour<=b)pos=i;const a={run:true,kind:k,pos};return{...a,weak:p.weakest(V,a)[0]}};
window.A4=(ep=60)=>{const p=P(4),d=p.make(V),e=p.ae(V,5,60);let sel=-1;d.test.forEach((r,i)=>{if(r.y===d.u&&(sel<0||e.test[i]>e.test[sel]))sel=i});return{m:5,ep,tried:{5:[ep,p.ae(V,5,ep).hist.at(-1)[1]]},pct:99,type:d.u,plan:'both',sel}};
window.A5=()=>{const p=P(5),f=RF.STABLE.slice();return{f,days:3,t:+p.fair(p.system(V,f,3)).toFixed(1),trip:true,see:p.make(V).clone}};
window.A6=()=>{const k=P(6).make(V).kind;return{inc:0,cause:k,act:P(6).RIGHT[k]}};
window.A8=()=>{const bad=P(8).make(V).bad;return{out:bad,rule:'avg',log:[{rule:'avg',out:[]},{rule:'avg',out:bad}],q:'no'}};
window.A10={p:{hi:.55,lo:.25,n:2,k:1,known:'yes',human:'crit',back:5},see:'twin',ep:0,chk:true,ran:true,guard:['data','limit']};
window.A11=()=>{const p=P(11),a={see:'control',no:0,f:Uav.SHAPE.slice(),m:'RF',s:'ses',log:[{m:'RF',f:Uav.ALL.slice(),s:'rnd'},{m:'RF',f:Uav.ALL.slice(),s:'ses'},{m:'RF',f:Uav.SHAPE.slice(),s:'ses'}],hide:'fiber'};a.t=p.best(V,a)[0];a.f1=UI.num(p.conf(V,'RF',a.f,'ses').f1,2);return a};
window.A12=()=>({ev:P(12).make(V).ev.map(e=>e.k),view:'agc',ind:'agc',rel:'own',base:100,k:4,spoof:'ref'});
window.A13=()=>{const p=P(13),d=p.make(V);let q=1;while(q<30&&!p.good(p.at(V,q)))q++;q+=2;const G=p.groups(V,q,.4).G,g=G.findIndex(z=>z.share>=.75&&z.of>=.5);return{q,e:.4,g:String(g),type:d.h,why:'must'}};
window.A14=()=>{const p=P(14),b=p.blind(V),K=p.DEF.map(k=>k[0]);return{def:'base',tried:['base'],h:b.h,d:b.d,move:p.verdict(V).ok[0],pick:p.top(V)[0],say:'cond'}};
window.A16=()=>{const p=P(16),K=p.PLAN.map(k=>k[0]);return{part:'',ids:p.make(V).D.map((d,i)=>d.heard?i:-1).filter(i=>i>=0),m:40,plan:K.at(-1),eps:4,log:[],gb:'144',odd:'ask'}};
window.A17=()=>{const p=P(17),d=p.make(V);return{day:0,k:2,w:30,pair:d.pair,rate:UI.num(p.per(d),p.per(d)%1?1:0),two:d.pair,lone:'show'}};
/* нічна зміна: три ходи з доказом о 23:10, четвертий відкрито */
window.SH={turn:async()=>{await clk('#end');await w(80)},act:async x=>{const b=q1('[data-x="'+x+'"]');if(!b||b.disabled)return false;await clk(b);return true},chk:async re=>{const b=Q('[data-x^="chk:"]').find(b=>!re||re.test(b.closest('li').textContent));if(!b)return false;await clk(b);return true},
 start:async()=>{location.hash='#start';await w(200);delete Site.data.shift;Site.save();location.hash='#shift';await w(300);await idle();await clk('#in');await w(200)},
 three:async()=>{await SH.start();await SH.chk();await SH.turn();await SH.turn();await SH.chk(/SMEREKA-MED/);await SH.act('block');await SH.act('notify');await SH.act('find');await SH.turn()},
 rest:async()=>{await SH.act('patrol');await SH.chk(/SMEREKA-MED/);await SH.act('block');await SH.turn();for(let k=0;k<12&&q1('#end');k++){await SH.chk();await SH.chk();const a=Q('[data-x^="ask:"]')[0];if(a&&!a.disabled)await clk(a);await SH.turn()}}};'''
F='.form .ask';T='.tool'
# id: [дії, [місця номерів], ділянка, {поля}]; місце – селектор CSS (усі видимі збіги разом) або js:вираз; |b – номер унизу
S={
'p01-1':["await go(1,{view:1})",['js:Q(".brief b")[0]','js:Q(".brief b")[1]','js:Q(".brief b")[2]'],'.brief'],
'p01-2':["await go(1,A1())",['.tool .tabs','#p1f','js:q1("#p1n p")'],'js:[q1(".tool .tabs"),q1("#p1n")]'],
'p01-3':["await go(1,A1())",['label[for=p1a]','label[for=p1b]','.ask fieldset'],F],
'p01-4':["await go(1,A1())",['.trio tbody'],'js:[q1(".tool>h3"),q1(".trio")]'],
'p01-5':["await go(1,A1());await clk('.fix .go');await w(900);await idle();hide('#rev');hide('.review>h2');",['.review .checks','#note','#dl'],'.review'],
'p02-1':["await go(2,{bad:[P(2).make(V).audit.f.findIndex(x=>x.rssi===0||x.rssi===127)]})",['js:q1("[data-d]:checked").closest("td")'],'js:[q1(".tool>h3"),q1("table.marks")]'],
'p02-2':["await go(2,{})",['label:has(#p2-n_frames)','label:has(#p2-win)'],'js:[Q(".tool>h3")[1],q1(".feats")]'],
'p02-3':["await go(2,A2())",['.tool fieldset.pick','#p2go','#p2log'],'js:[q1(".tool fieldset.pick"),q1("#p2log")]'],
'p02-4':["await go(2,A2())",['.ask p','.ask fieldset','.fix .go'],'.form'],
'p03-1':["await go(3,{})",['#p3go'],'js:[q1(".brief"),q1(".tool")]'],
'p03-2':["await go(3,A3())",['js:col(".tool .tb",4)|b','label:has(#p3k-HGB)'],'js:[q1(".tool .tb"),q1("fieldset.seg")]'],
'p03-3':["await go(3,A3())",['label[for=p3t]','#p3h','js:q1("#p3n .figs>div")'],'js:[q1("#p3h").previousElementSibling.previousElementSibling,q1("#p3n")]'],
'p03-4':["await go(3,A3())",['.ask fieldset'],'.form'],
'p04-1':["await go(4,{...A4(40)})",['.tool fieldset.seg','#p4go','#p4l'],'js:[q1(".tool fieldset.seg"),q1("#p4l")]'],
'p04-2':["await go(4,A4())",['label[for=p4p]','#p4n'],'js:[q1("label[for=p4p]"),q1("#p4n")]'],
'p04-3':["await go(4,A4())",['js:q1("#p4w .bars")','js:q1("#p4w .fr")'],'#p4w'],
'p04-4':["await go(4,A4())",['js:Q(".ask fieldset")[0]','js:Q(".ask fieldset")[1]'],'.form'],
'p05-1':["await go(5,{})",['.feats fieldset','#p5m'],'js:[q1(".feats"),q1("#p5v")]'],
'p05-2':["await go(5,A5())",['.tool fieldset.seg>div','label[for=p5t]|b','#p5v .figs'],'js:[q1(".tool fieldset.seg"),q1("label[for=p5t]")]'],
'p05-3':["await go(5,A5())",['#p5n tbody','.tool .tabs','#p5c'],'js:[q1("#p5n"),q1("#p5c")]'],
'p05-4':["await go(5,{})",['.ask fieldset'],'.form'],
'p06-1':["await go(6,{})",['#p6a','#p6f','#p6p'],'js:[q1(".tool>h3"),q1("#p6p")]'],
'p06-2':["await go(6,{})",['.tool .tabs','js:q1("#p6i .tb")'],'js:[q1("#p6p").nextElementSibling,q1("#p6i .tb")]'],
'p06-3':["await go(6,A6())",['js:Q(".ask fieldset")[0]','js:Q(".ask fieldset")[1]'],F],
'p07-1':["await go(7,{seen:[{rate:4,off:12,sync:false}]})",['.tool fieldset.seg>div','js:q1("[data-r=\\"1\\"][data-o=\\"3\\"]").closest("td")'],'js:[q1(".tool fieldset.seg"),q1("table.heat")]'],
'p07-2':["await go(7,{seen:[.12,.25,.5,1,2].flatMap(rate=>[6,12].map(off=>({rate,off,sync:false})))})",['js:q1("table.heat .miss").closest("td")','table.heat tfoot'],'js:[q1("table.heat"),q1(".tool .key")]'],
'p07-3':["await go(7,{def:['adv','effect']})",['.ask fieldset'],'.form'],
'p08-1':["await go(8,{log:[{rule:'avg',out:[]}]})",['#p8go','#p8c'],'js:[q1(".tool fieldset.pick"),q1("#p8c")]'],
'p08-2':["await go(8,{log:[]})",['js:col("table.chk",1)|b','js:col("table.chk",2,4)|b','js:col("table.chk",0)|b'],'js:[q1(".tool>h3"),q1("table.chk")]',{'w':680}],
'p08-3':["await go(8,A8())",['.tool fieldset.pick','js:rows("#p8l")'],'js:[q1(".tool fieldset.pick"),q1("#p8l")]',{'w':560}],
'p08-4':["await go(8,A8())",['.ask fieldset'],'.form'],
'p09-1':["await go(9,{})",['[data-t=rec]','js:q1("#p9b .tb")'],T],
'p09-2':["await go(9,{tab:'shap'})",['#p9b .bars'],T],
'p09-3':["await go(9,{tab:'rel'})",['#p9r','#p9k|b'],T],
'p09-4':["const o=[...new Set(Q('a').map(()=>''))];await go(9,{});const c=Q('[name=p9q]').map(e=>e.value),d=Q('[name=p9w]').map(e=>e.value),a={...P(9).blank()};a.cause=right(9,a,'cause',c,0);a.act=right(9,a,'act',d,1);location.hash='#start';await w(200);await go(9,a)",['js:Q(".ask fieldset")[0]','js:Q(".ask fieldset")[1]'],'.form'],
'p10-1':["await go(10,A10)",['.pol','#p10m .figs'],'js:[q1(".tool>h3"),q1("#p10m")]'],
'p10-2':["await go(10,A10);hide('#p10m,.pol,.tool>h3:first-child,.tool>p.hint:not(#p10h)')",['.tool .tabs','#p10e'],'js:[q1(".tool .tabs"),q1("#p10h")]'],
'p10-3':["await go(10,A10)",['#p10c','js:rows("#p10l").slice(-1)'],'js:[q1("#p10h").nextElementSibling,q1("#p10l")]',{'w':680}],
'p10-4':["await go(10,{});const a={...A10};a.rec=right(10,{...P(10).blank(),...a},'rec',[...q1('#p10r').options].map(o=>o.value).filter(Boolean),1);location.hash='#start';await w(200);await go(10,a)",['label[for=p10r]','.ask fieldset'],'.form'],
'p11-1':["await go(11,{see:'control'})",['.tool .tabs','#p11c','js:col("#p11q .tb",2)|b'],'js:[q1(".tool>h3"),q1("#p11q")]'],
'p11-2':["await go(11,{})",['js:Q(".feats fieldset")[1]','.tool fieldset.pick','#p11go'],'js:[Q(".tool>h3")[1],q1("#p11go")]'],
'p11-3':["await go(11,A11())",['js:col("#p11l .tb",6)|b'],'js:[q1("#p11l").previousElementSibling,q1("#p11l")]',{'w':640}],
'p11-4':["await go(11,A11())",['label[for=p11r]','js:Q("#p11g>div")[2]'],'#p11t'],
'p11-5':["await go(11,A11())",['label[for=p11f]','.ask fieldset'],'.form'],
'p12-1':["await go(12,A12())",['#p12a','.tool .tabs','#p12b'],'js:[q1(".tool>h3"),q1("#p12b")]'],
'p12-2':["await go(12,A12())",['js:q1("fieldset:has([name=p12i])>div")','js:q1("fieldset:has([name=p12r])>div")','js:q1("fieldset:has([name=p12s])>div")','label[for=p12k]|b','js:rows("#p12t")'],'js:[q1("#p12b").nextElementSibling,q1("#p12t")]'],
'p12-3':["await go(12,A12())",['label[for^=p12e]','.ask fieldset'],'.form'],
'p13-1':["await go(13,A13())",['label[for=p13q]','#p13f','#p13h'],'js:[q1(".tool>h3"),q1(".tool .key")]'],
'p13-2':["await go(13,A13())",['label[for=p13e]','#p13p','js:rows("#p13g")'],'js:[Q(".tool>h3")[1],q1("#p13g")]',{'w':680}],
'p13-3':["await go(13,A13())",['label[for=p13n]','js:Q(".ask fieldset")[0]','js:Q(".ask fieldset")[1]'],'.form'],
'p14-1':["await go(14,A14())",['js:q1("#p14m [aria-pressed=true]").closest("td")','#p14g','#p14c'],'js:[q1("#p14m"),q1("#p14c").parentElement]'],
'p14-2':["await go(14,A14());for(const k of P(14).DEF.map(z=>z[0]).slice(1)){await clk('#p14d-'+k)}await clk('#p14d-'+P(14).top(V)[0]);hide('#p14m');hide('.tool .two')",['.tool fieldset.seg>div','js:rows("#p14t")'],'js:[q1(".tool fieldset.seg"),q1("#p14t")]',{'w':640}],
'p14-3':["await go(14,A14())",['js:rows("#p14b",0,1)'],'js:[q1("#p14b").previousElementSibling,q1("#p14b")]',{'w':640}],
'p14-4':["await go(14,A14())",['js:Q(".ask fieldset")[0]','.ask>p','js:Q(".ask fieldset")[1]','js:Q(".ask fieldset")[2]'],'.form'],
'p15-1':["await go(15,{k:3});await clk(Q('.tool [data-c]')[1])",['.tool .tabs','#p15c','js:rows(".tool .two")'],'js:[q1(".tool>h3"),q1(".tool .two")]'],
'p15-2':["await go(15,{});for(const[k,s]of[[1,6],[3,6],[3,48]]){await clk('#p15k-'+k);await clk('#p15s-'+s);await clk('#p15go')}",['js:q1("fieldset:has([name=p15k])>div")','js:q1("fieldset:has([name=p15s])>div")','#p15go','js:col("#p15l .tb",3)|b'],'js:[q1("fieldset:has([name=p15k])").previousElementSibling,q1("#p15l")]',{'w':640}],
'p15-3':["await go(15,{k:3,s:48,rf:'18',mb:String(P(15).rate(V)),why:'order',send:'ans'})",['label[for=p15r]','label[for=p15m]','js:Q(".ask fieldset")[0]'],'.form'],
'p16-1':["await go(16,A16());await clk(Q('.tool [data-w]')[0])",['.tool .tabs','#p16u'],'js:[q1(".tool>h3"),q1("#p16u")]'],
'p16-2':["await go(16,A16());await clk('#p16go');hide('#p16r')",['js:q1("fieldset:has([name=p16m])>div")','.tool fieldset.pick','js:q1("fieldset:has([name=p16e])>div")','#p16f .figs'],'js:[q1("fieldset:has([name=p16m])").previousElementSibling,q1("#p16f .figs")]'],
'p16-3':["await go(16,A16())",['.ask fieldset.nums','label[for=p16g]','js:Q(".ask fieldset")[1]'],'.form'],
'p17-1':["await go(17,A17())",['.tool .tabs','#p17t'],'js:[q1(".tool>h3"),q1(".tool .key")]'],
'p17-2':["await go(17,A17())",['js:q1("fieldset:has([name=p17k])>div")','label[for=p17w]','.tool fieldset.pick','#p17f .figs'],'js:[q1("fieldset:has([name=p17k])"),q1("#p17f")]'],
'p17-3':["await go(17,A17())",['js:col(".tool .tb",1,2)|b'],'js:[q1("#p17f").nextElementSibling,q1(".tool").lastElementChild]'],
'p17-4':["await go(17,A17())",['label[for=p17r]','js:Q(".ask fieldset")[0]','js:Q(".ask fieldset")[1]'],'.form'],
'shift-1':["location.hash='#shift';await w(500);await idle();hide('.night.first .wrap>:nth-child(2)')",['js:q1("dl.gear")','#in'],'js:[q1(".night.first h1"),q1("dl.gear").parentElement]'],
'shift-2':["await SH.three();scrollTo(0,0)",['[data-x^="chk:"]','[data-x^="ask:"]','.pt'],'js:[q1(".watch"),Q(".feed").at(-1)]'],
'shift-3':["await SH.three();await clk('[data-role=chief]');scrollTo(0,0)",['js:Q(".todo small").find(e=>/23:10/.test(e.textContent))'],'js:q1(".todo").parentElement'],
'shift-4':["await SH.three();await SH.rest();Q('.jr .rec,.duty .rec').slice(2).forEach(e=>e.remove());scrollTo(0,0)",['#qs fieldset','#show'],'js:[q1(".head h1"),q1("#show")]'],
'shift-5':["await SH.three();await SH.rest();const s=Site.data.shift,R=ShiftModel.run(V,s.cfg,s.log);for(const[k,z]of[['first',R.S.order[0]],['got',R.st.reached.length],['blind','clone']])q1('#q-'+k+'-'+z).click();await clk('#show');await idle();await w(400);rows('.tl',6).forEach(e=>e.remove());scrollTo(0,0)",['.tl','#cmp'],'js:[q1(".tl").closest(".scroll").previousElementSibling,q1("#cmp")]'],
}
MARK='''([M,area,w0])=>{const box=document.createElement('div');const get=s=>{let r=s.startsWith('js:')?(0,eval)(s.slice(3)):[...document.querySelectorAll(s)];r=(r instanceof Element?[r]:[...r]).filter(Boolean).map(e=>e.tagName==='TEXTAREA'&&e.closest('label')||e);
  const v=r.map(e=>{let b=e.getBoundingClientRect();if(e.snug){/* стовпець таблиці: рамка за текстом клітинок */const g=document.createRange();g.selectNodeContents(e);const t=[...g.getClientRects()].filter(q=>q.width>1);if(!t.length)return{left:0,right:0,top:0,bottom:0};b={left:Math.min(...t.map(q=>q.left))-3,right:Math.max(...t.map(q=>q.right))+4,top:b.top,bottom:b.bottom}}const c=e.closest('.scroll')?.getBoundingClientRect();return c?{left:Math.max(b.left,c.left),right:Math.min(b.right,c.right),top:b.top,bottom:b.bottom}:b}).filter(b=>b.right-b.left>2&&b.bottom-b.top>2);if(!v.length)throw Error('не знайдено '+s);const x=Math.min(...v.map(b=>b.left)),y=Math.min(...v.map(b=>b.top));return{x:x+scrollX,y:y+scrollY,w:Math.max(...v.map(b=>b.right))-x,h:Math.max(...v.map(b=>b.bottom))-y}};
 const A=get(area),R=M.map(s=>{const[q,b]=s.split(/\\|(?=b$)/);return{...get(q),b}}),W=document.documentElement.clientWidth;box.style.cssText='position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';document.body.append(box);
 const N=[];R.forEach((r,i)=>{const p=3,x=Math.max(2,r.x-p),e=Math.min(W-3,r.x+r.w+p),f=document.createElement('div');f.style.cssText=`position:absolute;left:${x}px;top:${r.y-p}px;width:${e-x}px;height:${r.h+2*p}px;box-sizing:border-box;border:2px solid #10141f;border-radius:5px;box-shadow:0 0 0 2px #ffd02e`;box.append(f);
  const n=document.createElement('div');n.textContent=i+1;n.style.cssText=`position:absolute;left:${Math.min(W-26,e-12)}px;top:${r.b?r.y+r.h+p-10:r.y-p-14}px;width:24px;height:24px;box-sizing:border-box;border:2px solid #10141f;border-radius:5px;background:#ffd02e;color:#10141f;font:800 14px/20px system-ui,sans-serif;text-align:center`;N.push(n)});box.append(...N);
 const X=document.documentElement,low=Math.max(A.y+A.h,...R.map(r=>r.y+r.h+(r.b?14:3))),high=Math.min(A.y,...R.map(r=>r.y-(r.b?4:16)));let y0=Math.max(0,high-12),y1=Math.min(X.scrollHeight,low+14);
 /* межа знімка не має різати рядок тексту чи кнопку навпіл */const T=[],add=(b,e)=>{if(b.width>1&&b.height>1&&b.height<60&&e.checkVisibility())T.push([b.top+scrollY,b.bottom+scrollY])};const K=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=K.nextNode();)if(n.data.trim()&&!box.contains(n)){const g=document.createRange();g.selectNodeContents(n);for(const b of g.getClientRects())add(b,n.parentElement)}for(const e of document.querySelectorAll('button,select,input,textarea,.btn,.seg label,hr'))add(e.getBoundingClientRect(),e);
 const cut=(y,d)=>T.filter(t=>t[0]<y-.5&&t[1]>y+.5);{const c=cut(y0);if(c.length){const t=Math.max(...c.map(t=>t[1]))+3;if(t<=high-1)y0=t;else for(let k=0;k<5;k++){const c=cut(y0);if(!c.length)break;y0=Math.max(0,Math.min(...c.map(t=>t[0]))-5)}}}
 {const c=cut(y1);if(c.length){const t=Math.min(...c.map(t=>t[0]))-3;if(t>=low+1)y1=t;else for(let k=0;k<5;k++){const c=cut(y1);if(!c.length)break;y1=Math.min(X.scrollHeight,Math.max(...c.map(t=>t[1]))+5)}}}
 return{x:0,y:y0,width:w0,height:y1-y0}}'''
sizes={};bad=0
with sync_playwright() as p:
    b=p.chromium.launch()
    for k,v in S.items():
        if ONLY and not re.search(ONLY,k):continue
        js,m,area=v[:3];o=v[3] if len(v)>3 else {};W=o.get('w',450)
        c=b.new_context(viewport={'width':W,'height':900},device_scale_factor=900/W,locale='en-US' if EN else 'uk-UA',timezone_id='Europe/Kyiv',color_scheme='light',reduced_motion='reduce');g=c.new_page();g.set_default_timeout(120000)
        try:
            g.goto(BASE);g.evaluate("localStorage.setItem('aiws.smereka.last','99')");g.reload();g.wait_for_timeout(300);g.add_script_tag(content=HELP)
            g.add_style_tag(content='*{caret-color:transparent!important;scroll-behavior:auto!important}#toast,#tip{display:none!important}');g.evaluate('async js=>await (0,eval)("(async()=>{"+js+"})()")',js);g.wait_for_timeout(300);g.evaluate('document.activeElement&&document.activeElement.blur();scrollTo(0,0)')
            r=g.evaluate(MARK,[m,area,W]);im=Image.open(io.BytesIO(g.screenshot(clip=r,full_page=True))).convert('RGB')
            if im.size[0]!=900:im=im.resize((900,round(im.size[1]*900/im.size[0])),Image.LANCZOS)
            im.save(OUT+k+'.webp','WEBP',quality=80,method=6);sizes[k+'.webp']=im.size[1]
        except Exception as e:bad+=1;print('ПОМИЛКА',k,' '.join(str(e).split())[:240])
        c.close()
    b.close()
if len(sys.argv)<4:
    if EN:
        f=ROOT+'/i18n/range-size.json';old=json.load(open(f,encoding='utf-8')) if os.path.exists(f) else {};old.update(sizes);open(f,'w',encoding='utf-8').write(json.dumps(old,separators=(',',':')))
    else:
        f=ROOT+'/ai-range/js/guide-size.js';t=open(f,encoding='utf-8').read();q=re.search(r'GSIZE = (\{[^}]*\})',t);old=json.loads(q.group(1));old.update(sizes);open(f,'w',encoding='utf-8').write(t[:q.start(1)]+json.dumps(old,separators=(',',':'))+t[q.end(1):])
print('знімків',len(sizes),'помилок',bad)
