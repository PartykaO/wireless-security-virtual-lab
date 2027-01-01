
(function(root){
const L=[
 {n:1,t:'Radio channel parameters',q:'How does signal power change when the distance doubles?',topic:1,rig:'Level meter',lec:'Lecture 1, sections 1, 3–6',full:'Determining radio channel parameters and estimating the reliable reception range',old:'index.html#channel'},
 {n:2,t:'Wi-Fi network security',q:'Do two access points offer the same protection?',topic:2,rig:'Frame analyzer',lec:'Lecture 2, sections 2, 4–7',full:'Determining the security mode of a wireless network from its management traffic',old:'wifi-security.html'},
 {n:3,t:'IoT device profiles',q:'Which features let you recognize a device?',topic:3,rig:'IoT receiver',lec:'Lecture 3, sections 2–8',full:'Reconstructing the profile of an IoT device from its radio exchange',old:'iot-security.html'},
 {n:4,t:'Cellular networks',q:'What changed during the handover between cells?',topic:4,rig:'Drive test',lec:'Lecture 4, sections 1–4; lecture 6, section 4',full:'Determining the identifiers and parameters of a cellular network from simulator data',old:'mobile-security.html'},
 {n:5,t:'Frequency, bandwidth and modulation',q:'How do spectrum settings affect which peaks you can see?',topic:5,rig:'Spectrum analyzer',lec:'Lecture 5, sections 1–7; lecture 1, section 2',full:'Determining the center frequency, bandwidth and modulation type of an unknown signal',old:'sdr-modulation.html'},
 {n:6,t:'Transmitter monitoring',q:'When does the detector raise an alarm?',topic:6,rig:'Sensor network',lec:'Lecture 6, sections 1–6; lecture 7, section 7',full:'Building a detector of unauthorized transmitters and estimating its errors',old:'index.html#perimeter'},
 {n:7,t:'UAV radio signatures',q:'How does burst duration differ from the period?',topic:7,rig:'2.4 GHz waterfall',lec:'Lecture 7, sections 2–4 and 7',full:'Detecting the presence of an unmanned aircraft from a radio recording',old:'index.html#signatures'},
 {n:8,t:'Platform recognition',q:'Can you trust the last mode message?',topic:7,rig:'Telemetry monitor',lec:'Lecture 7, sections 2, 6 and 10',full:'Recognizing the platform type and determining the limits of the radio method',old:'index.html#flightlog'},
 {n:9,t:'Navigation data integrity',q:'Do two sensors estimate the position equally?',topic:8,rig:'GNSS monitor',lec:'Lecture 8, sections 2–8',full:'Detecting jamming or spoofing of a navigation signal from a receiver recording',old:'index.html#gnss'},
 {n:10,t:'Node security audit',q:'How do you tell a violation from missing evidence?',topic:8,rig:'Auditor’s desk',lec:'Lecture 8, sections 9–13; lecture 7, sections 8 and 10; lecture 2, section 7; lecture 4, section 7',full:'Assessing the security of a communication node and justifying protective measures',old:'index.html#audit'}
];
const PH=[['predict','Predict',3],['measure','Measure',10],['analyse','Analyze',8],['defend','Defend',5],['conclude','Conclude',4]];

const SK={m:'Measure',a:'Calculate and identify',d:'Defend',e:'Support the conclusion'};
const C={L,PH,SK,ver:'4.2',
 key:(n,v)=>'tbzz.stand.v1.'+n+'.'+v,
 read(n,v){try{return JSON.parse(localStorage.getItem(C.key(n,v))||'null')}catch{return null}},
 
 variant(){try{const o=JSON.parse(localStorage.getItem('tbzz.academy.variant')||'{}')||{};return Number.isInteger(o.regular)&&o.regular>0&&o.regular<100?o.regular:0}catch{return 0}},
 setVariant(v){try{const o=JSON.parse(localStorage.getItem('tbzz.academy.variant')||'{}')||{};o.regular=v;if(!o.audit)o.audit=(v-1)%30+1;localStorage.setItem('tbzz.academy.variant',JSON.stringify(o))}catch{}},
 theme(){let t=null;try{t=localStorage.getItem('tbzz.theme')}catch{}return t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'},
 setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('tbzz.theme',t)}catch{}}
};
root.CAT=C;if(typeof module!=='undefined')module.exports=C;else C.setTheme&&document.documentElement&&(document.documentElement.dataset.theme=C.theme());

if(typeof window==='object'&&'serviceWorker' in navigator&&window===window.top&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('../sw.js').catch(()=>{}));
})(typeof window==='object'?window:globalThis);
