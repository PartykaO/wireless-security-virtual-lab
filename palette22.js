(()=>{
const key='tbzz.palette',root=document.documentElement;
const options={cobalt:'Кобальт',night:'Нічна',iris:'Ірис'};
const fallback='cobalt';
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