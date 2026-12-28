(()=>{
const key='tbzz.palette',root=document.documentElement;
const options={copper:'Мідь',cobalt:'Кобальт',night:'Нічна',iris:'Ірис'};
const fallback='copper';
function apply(v){root.dataset.palette=Object.hasOwn(options,v)?v:fallback;document.querySelectorAll('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===root.dataset.palette)))}
try{apply(localStorage.getItem(key))}catch{apply(fallback)}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(e.newValue)});
const css=document.createElement('style');css.media='screen';css.textContent=`
:root[data-palette]{--sheet:#f2f5fa;--paper:#fff;--fg:#141d30;--sub:#485773;--rule:#d7dfe9;--night:#101a30;--instrument:#1b2949;--wave:#88bfff;--beam:#c2dfff;--action:#244fd1;--on:#fff;--link:#2048b7;--faint:#e9efff;--signal:#9ecaff}
:root[data-palette=night]{color-scheme:dark;--sheet:#0b1120;--paper:#141e32;--fg:#f3f7ff;--sub:#becbe0;--rule:#35445e;--night:#080f20;--instrument:#192a45;--wave:#77d8ff;--beam:#b5ebff;--action:#88d6ff;--on:#0b1b30;--link:#9bdcff;--faint:#22344e;--signal:#8edaff}
:root[data-palette=iris]{--sheet:#f4f3f9;--paper:#fff;--fg:#211d35;--sub:#554f6a;--rule:#dcd9ea;--night:#201b37;--instrument:#352c53;--wave:#bba8ff;--beam:#e0d5ff;--action:#603bc1;--on:#fff;--link:#5933ad;--faint:#f0ebff;--signal:#d4c2ff}
#tones{margin:4px 0 14px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;color:var(--sub);font:600 13px/1.4 system-ui}
#tones>span{width:100%;margin-bottom:3px}
#tones button{display:flex;align-items:center;justify-content:center;gap:6px;flex:1;min-height:36px;padding:7px 5px;border-radius:6px;border:1px solid var(--rule);background:var(--paper);color:var(--fg);font:600 12px system-ui;cursor:pointer}
#tones button[aria-pressed=true]{outline:2px solid var(--link);outline-offset:-2px;background:var(--faint);color:var(--link)}
#tones button:focus-visible{outline:3px solid var(--link);outline-offset:1px}
#tones button:before{content:'';height:10px;width:10px;border-radius:50%;background:#3056d9}
#tones button[data-tone=night]:before{background:#121d35;border:1px solid #89cfff}
#tones button[data-tone=iris]:before{background:#8657db}
.reading #tones{margin:0 0 14px auto;max-width:345px}.reading #tones>span{width:auto}

html[data-palette] body:has(#sidebar),html[data-palette] body.reading,html[data-palette] body.ws-legacy{background:var(--sheet)!important;color:var(--fg)!important;--ink:var(--fg);--muted:var(--sub);--blue:var(--link);--line:var(--rule);--text:var(--fg);--sky:var(--signal);--light:var(--faint)}
body:has(#sidebar) :is(#sidebar,.top,.catalog,.card,.lesson,.meter,.tools a,#ops,.filters label,dialog,#varBtn,.more,.controls button),body.reading :is(#sims,#field,#deep,.panel,.step,.bar,.prep),body.ws-legacy .panel{background:var(--paper)!important;color:var(--fg)!important;border-color:var(--rule)!important}
body #sidebar a:not(.logo),#sidebar :is(.foot,small),.shell :is(.meta p,.dur,.opsMsg,.extra p,#ops>div:first-child p,.search input::placeholder),body.reading #field :is(.tip,#saved30){color:var(--sub)!important}
body #sidebar a[aria-current],body #sidebar a:not(.logo):hover,.shell :is(.tile,.enter,.routes a,.search,.tag.new,#ops select,#ops .flow a:not(.hot),#ops .hand,.tools a:hover,.filters select),.reading #field .hint21,.reading .pick a:not([aria-current]){background:var(--faint)!important;color:var(--link)!important;border-color:var(--rule)!important}
body #sidebar a[aria-current]{box-shadow:inset 3px 0 var(--link)!important}
body #sidebar .logo>span,.shell :is(#ops .flow a.hot,.enter:hover),.reading .pick a[aria-current],.reading #field :is(#launch21,#txt30){background:var(--action)!important;color:var(--on)!important;border-color:var(--action)!important}
.shell :is(.line:hover,.extra,.expanded .line),body.reading :is(#field textarea,#gv){background:var(--sheet)!important;color:var(--fg)!important;border-color:var(--rule)!important}
.shell :is(.area h2,.meta h3 a,.card h3,.lesson h3,.extra h4,#ops>div:first-child h2,.search input),.reading :is(#sims h2,#field section h2,#field section label,#field .hint21 p),body.ws-legacy .panel :is(h2,h3,h4){color:var(--fg)!important;background:transparent!important}
.shell :is(#ops>div:first-child small,#ops summary,.lesson small,.meta span,.extra small),body.reading :is(#sims label,#field section small,#deep>summary,#field .hint21 summary,#field .start30){color:var(--link)!important}
body .hero,body #ops .yav,body.reading :is(.summary14,#field aside,#status21,#station,.strip21),body .ws-top,body:is(.ws-module,.ws-legacy)>header,body .lab-help,body.ws-module .panel :is(h2,h3,h4){background:var(--night)!important;color:white!important;border-color:var(--wave)!important}
body #ops .yav{background:var(--instrument)!important}
body .hero :is(.badge,.metas a),body #ops .yav small,body.reading :is(.summary14 small,.summary14 strong,#field aside small,#status21 a){color:var(--beam)!important}
body .hero :is(.start,.badge i),body #ops .yav a,body .lab-help a.lh-main{background:var(--signal)!important;color:#0a1628!important;box-shadow:none!important}
.hero .receiver path[stroke-width="2"]{stroke:var(--wave)}.hero .receiver path[opacity]{fill:var(--wave)}.hero .receiver path[stroke-dasharray]{stroke:var(--beam)}.hero .receiver :is(circle,text){fill:var(--beam)}.hero .receiver pattern path{stroke:#526787}
#status21 progress,.shell input{accent-color:var(--action)!important}
body.reading #field .strip21 button{background:var(--instrument)!important;color:white!important;border-color:var(--wave)!important}
body.reading #field .hint21{border-left-color:var(--link)!important}
body.reading #field textarea::placeholder{color:var(--sub)}

body.reading #field .hint21 summary,body.reading #field a.start30{color:var(--link)!important}
html[data-palette] body #sidebar #tones button{min-width:0;letter-spacing:-.03em;padding:6px 2px;gap:4px}
html[data-palette] .shell #ops .yav h2,html[data-palette] .shell #ops .yav p{color:#fff!important}
html[data-palette] .shell #ops .yav small{color:var(--beam)!important}
html[data-palette] .shell #ops .flow a.hot{background:var(--action)!important;color:var(--on)!important}
html[data-palette] .shell #ops .flow a:not(.hot){background:var(--faint)!important;color:var(--link)!important}
html[data-palette] body.reading #field #launch21,html[data-palette] body.reading #field #txt30{background:var(--action)!important;color:var(--on)!important}
html[data-palette] body.reading #field aside h2{color:white!important}
html[data-palette] .shell #ops>div:first-child :is(small,summary){color:var(--link)!important}
html[data-palette] .shell #ops>div:first-child p{color:var(--sub)!important}
html[data-palette] .shell .hero .pc{color:white!important}
html[data-palette] .reading #deep .concept :is(h2,h3){color:white!important}
html[data-palette=night] .shell :is(.tag.new,.more,.meta span,.search kbd,.filters label,.filters select,.controls button,.sectionHead h2 span){background:var(--faint)!important;color:var(--beam)!important}
html[data-palette=night] body.reading #deep :is(.step,.bar,.sec,.panel,.prep) :is(h2,h3,h4){color:var(--fg)}
html[data-palette=night] body.reading #deep :is(.sec,.step,.prep,.bar) a:not(.primary){color:var(--link)}
html[data-palette=night] body.reading #deep .simlist a{color:#15264b!important}
html[data-palette=night] .shell .search input::placeholder{color:var(--sub)}
html[data-palette=night] .shell .logo small{color:var(--sub)}
html[data-palette=night] .shell :is(.meta h3,.lesson h3,.card h3,.area h2,.extra h4,.label){color:var(--fg)!important}
html[data-palette] body.ws-legacy{--line:#d7dfe9!important;--text:#141d30!important;--muted:#485773!important;background:#f2f5fa!important;color:#141d30!important}
html[data-palette] body.ws-legacy .panel{background:white!important;color:#141d30!important}
html[data-palette] body.ws-legacy .panel :is(h2,h3,h4){color:#141d30!important}
html[data-palette] body.ws-legacy main{color:#141d30}
html[data-palette] body.ws-legacy main>h2,html[data-palette] body.ws-legacy main>h3{color:#141d30!important}
html[data-palette=night] body.ws-legacy{background:#e6ebf3!important;color:#141d30!important}

html[data-palette=copper]{--sheet:#f3f2ed;--paper:#fffefa;--fg:#192426;--sub:#48575a;--rule:#d4d8d3;--night:#122226;--instrument:#20383b;--wave:#ff9662;--beam:#ffceaa;--action:#a73311;--on:white;--link:#95300d;--faint:#fbece1;--signal:#ffab7a}
#sidebar #tones{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#sidebar #tones span{grid-column:1/-1}
#tones button[data-tone=copper]::before{background:#c45020}
body.reading #tones{max-width:none;justify-content:flex-end;gap:6px}
body.reading #tones button{flex:0 1 auto;padding-inline:10px}
body.reading #tones span{display:none}
body.reading main{display:flex;flex-direction:column}
body.reading .pick{margin-bottom:10px}
body .hero,body.reading .summary14{border:0!important;border-radius:14px!important;box-shadow:inset 0 -4px var(--wave)!important;position:relative;isolation:isolate;overflow:hidden}
html[data-palette] body .hero,html[data-palette] body.reading .summary14{background:linear-gradient(105deg,var(--night) 36%,var(--instrument))!important}
body .hero:before,.reading .summary14:before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(circle at 83% 60%,color-mix(in srgb,var(--wave) 14%,transparent),transparent 32%),radial-gradient(#ffffff38 .85px,transparent 1px) 0 0/16px 16px;mask-image:linear-gradient(90deg,transparent 28%,black)}
body .hero .receiver{width:94%;filter:drop-shadow(0 3px 9px #0004)}
body .hero .receiver path[opacity]{opacity:.24}
body .hero .receiver path[stroke-width="2"]{stroke-width:2.6}
body .hero .copy{padding:clamp(23px,2.4vw,40px)}
body .hero :is(.pc,.start),body.reading #field :is(#launch21,#txt30),body .catalog .enter,body #ops a.hot{border-radius:8px!important}
body .hero h1,body.reading .summary14 h1,body.reading .summary14 p,body.reading #field aside p,body.ws-module .panel :is(h2,h3,h4),body .lab-help :is(h2,h3),body .ws-top .ws-brand{color:white!important}
body .shell :is(#ops,.meter,.catalog){border-radius:12px!important;overflow:hidden}
body .shell .lab .line{border-inline-start:4px solid transparent}
body .shell .lab .line:hover,body .shell .lab.expanded .line{border-inline-start-color:var(--link)}
body.reading .summary14{padding:22px 28px!important;margin-bottom:0!important}
body.reading .summary14 h1{font-size:clamp(25px,2.4vw,37px);line-height:1.12;margin:10px 0}
body.reading .summary14 p{margin:8px 0;font-size:17px}
body.reading .summary14 small{font-size:12px;letter-spacing:.1em;color:var(--beam)}
body.reading .summary14 strong{font-size:14px}
#out .nav24{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--rule);border:1px solid var(--rule);border-radius:9px;overflow:hidden;margin:12px 0}
#out .nav24 a{display:flex;align-items:center;gap:9px;padding:13px;background:var(--paper);font-size:14px;font-weight:600;color:var(--fg);text-decoration:none}
#out .nav24 a:hover{background:var(--faint)}
#out .nav24 b{font:700 13px monospace;color:var(--link)}
#out .nav24 small{font-size:12px;color:var(--sub);margin-left:auto}
body.reading #sims{margin:0 0 12px;padding:14px 20px;border-radius:10px}
body.reading #sims h2{font-size:18px}
body.reading #vNote{color:var(--sub);margin:3px 0}
body.reading #gv[aria-invalid=true]{outline:2px solid var(--link)}
body.reading #status21{border-radius:10px 10px 0 0;margin-bottom:0}
body.reading #field :is(section,aside){border-color:var(--rule);scroll-margin-top:82px}
body.reading #field :is(h2,p,textarea){overflow-wrap:anywhere}
body.reading #field section{background:var(--paper);color:var(--fg)}
body.reading #field section small{font-size:13px}
body.reading #field section h2{font-size:22px;letter-spacing:-.03em}
body.reading #field section p{font-size:16px;line-height:1.56}
body.reading #field section .tip{font-size:14px}
body.reading #experiment strong{display:block;font-size:16px;white-space:pre-wrap;margin-bottom:12px}
body.reading #field textarea{border-radius:6px;border:1px solid var(--sub)!important}
body.reading #field #record button:not([hidden]){border-radius:7px;background:var(--action);color:var(--on);border:none;padding:11px 16px;font:600 14px system-ui;cursor:pointer;margin-top:10px}
body.reading #field #record [role=status]{color:var(--fg);font-weight:500}
#book24,#preview24{margin:14px 0;padding:12px 16px;background:var(--faint);border-radius:8px}
:is(#book24,#preview24) summary{cursor:pointer;color:var(--link);font-weight:650;font-size:15px}
.grid24{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:10px}
#record .grid24 label{display:flex;flex-direction:column;justify-content:space-between;font-size:14px}
.grid24 :is(input,select){margin-top:4px;display:block;min-width:0;width:100%;padding:10px;border-radius:5px;background:var(--paper);color:var(--fg);border:1px solid var(--sub);font:inherit;box-sizing:border-box}
.grid24 input::placeholder{color:var(--sub)}
#preview24 pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:390px;overflow:auto;font:15px/1.55 system-ui;background:var(--paper);color:var(--fg);padding:16px}
#book24 button[hidden]{display:none!important}
body.reading #field aside{border-radius:0 0 10px 10px}
body.reading #field aside small{color:var(--beam)!important}
body.reading .summary14 svg{position:absolute;top:0;right:0;height:100%;width:32%;pointer-events:none;z-index:-1;color:var(--wave)}
@media(min-width:860px){body.reading .summary14{padding-right:32%!important}}
@media(max-width:859px){body.reading .summary14 svg{display:none}#out .nav24{grid-template-columns:1fr 1fr}body.reading #tones{justify-content:flex-start}body.reading #tones button{padding:7px 5px;font-size:12px}}
@media(max-width:480px){#out .nav24 a{font-size:12px;gap:4px;padding:9px 6px}#out .nav24 small{font-size:11px}body.reading #tones{display:grid;grid-template-columns:repeat(4,1fr)}body.reading #tones button{min-width:0;gap:3px}body.reading .summary14{padding:20px!important}}

`;
document.head.append(css);
function mount(){
const spot=document.querySelector('#sidebar .logo,body.reading #pick');
if(!spot)return;
const row=document.createElement('div');row.id='tones';row.setAttribute('role','group');row.setAttribute('aria-label','Колірна тема');
row.innerHTML='<span>Палітра</span>'+Object.entries(options).map(([v,t])=>'<button type="button" data-tone="'+v+'">'+t+'</button>').join('');
spot.after(row);apply(root.dataset.palette);
row.onclick=e=>{const v=e.target.dataset.tone;if(!v)return;apply(v);try{localStorage.setItem(key,v)}catch{}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();