/* Calculation checks for the short practicals. No server or grade. */
(function(root){
const profiles=['WPA3-Personal','WPA2-Personal','WPA2/WPA3 transition','OWE','Enterprise (EAP-TLS)','Open'];
const pair=v=>[profiles[(v-1)%6],profiles[((v-1)%6+1+2*(Math.floor((v-1)/6)%3))%6]];
const profile=v=>({f:[868,2400,5000][(v-1)%3],p:5+Math.floor((v-1)/3)%11,n:[2,2.5,3][Math.floor((v-1)/33)],g:2});
const db=(v,d)=>{const p=profile(v);return p.p+p.g-2-20*Math.log10(4*Math.PI*p.f*1e6/299792458)-10*p.n*Math.log10(d)};
const pmf=['1 / 0','1 / 1','no RSN'],choices=['completed','violated','evidence is missing'];
const fmt=x=>String(+x.toFixed(3));
function model(n,v){
 const names=pair(v);
 const schemas=[
 ['At 5 m, dBm','At 10 m, dBm','Decrease, dB','Margin at 10 m, dB'],
 names.map(t=>[t+' · MFPC / MFPR',...pmf]),
 ['Field 1','Value 1','Field 2','Value 2'],
 ['Time before','Cell before','Generation before','Time after','Cell after','Generation after'],
 ['Step 256, Hz','Step 2048, Hz','Peak shape · 256','Peak shape · 2048'],
 ['Event number','Reading 1, dBm','Reading 2, dBm','Reading 3, dBm','Number ≥ −65','Number ≥ −75'],
 ['Width, cells','Between the starts, cells','Duration, ms','Period, ms','Pause, ms'],
 ['Session','“Status” time, ms','Age, ms',...['500','1000'].map(m=>['Limit '+m+' ms','accept','reject'])],
 ['Session',...[1,2].flatMap(i=>['Time '+i,'GNSS '+i+', m','Odometer '+i+', m','Difference '+i+', m'])],
 ['Fact or gap 1',['Decision 1',...choices],'Fact or gap 2',['Decision 2',...choices]]
 ];
 const numeric=[[0,1,2,3],[],[],[],[0,1],[1,2,3,4,5],[0,1,2,3,4],[1,2],[2,3,4,6,7,8],[]][n-1];
 function check(values){
  const s=values.map(x=>String(x).trim()),x=s.map(a=>Number(a.replace('−','-').replace(',','.')));
  if(s.some(a=>!a))return 'Fill in every field of this check.';
  if(numeric.some(i=>!/^[-+−]?\d+(?:[.,]\d+)?$/.test(s[i])||!Number.isFinite(x[i])))return 'Enter numeric readings without units, with a comma or a point.';
  const near=(a,b,t=.01)=>Math.abs(a-b)<=t+1e-8;
  switch(n){
   case 1:
    if(!near(x[0],db(v,5),.06)||!near(x[1],db(v,10),.06))return 'Check the sign, the variant and the distance. Write the readings to tenths of a dBm.';
    if(!near(x[2],x[0]-x[1],.11)||!near(x[3],x[1]+80,.11))return 'Subtract the second level from the first. For the margin subtract the threshold of −80 dBm from the second one.';
    return [s[0],s[1]];
   case 2:
    for(let i=0;i<2;i++)if(s[i]!==pmf[[1,0,0,1,1,2][profiles.indexOf(names[i])]])return 'Check profile '+names[i]+' in the Beacon. MFPC means support, MFPR means a requirement. Without an RSN choose the separate answer.';
    return names.map((a,i)=>a+' · '+(s[i]===pmf[2]?s[i]:'MFPC / MFPR = '+s[i]));
   case 3:
    if(s[0].toLowerCase()===s[2].toLowerCase())return 'Choose two different fields of one device.';
    return [s[0]+' = '+s[1],s[2]+' = '+s[3]];
   case 4:
    if(s[0]===s[3])return 'Two different moments from the log are needed.';
    return [0,3].map(i=>s.slice(i,i+3).join(' · '));
   case 5:
    if(!near(x[0],2e6/256)||!near(x[1],2e6/2048))return 'Divide 2 000 000 Hz by the FFT length. When the number of points grows eightfold, the step becomes eight times smaller. Round to hundredths.';
    return [0,1].map(i=>s[i]+' Hz · '+s[i+2]);
   case 6:
    if([-65,-75].some((t,i)=>x.slice(1,4).filter(z=>z>=t).length!==x[4+i]))return 'Equality to the threshold counts. For example, −70 is above −75 but below −65.';
    return [4,5].map(i=>(i===4?s.slice(0,4).join(' · ')+' dBm → ':'')+s[i]+' of 3, '+(x[i]>=2?'alert':'no alert'));
   case 7:
    if(x[0]<=0||x[1]<x[0]||!near(x[2],5*x[0])||!near(x[3],5*x[1])||!near(x[4],x[3]-x[2]))return 'Measure the period from start to start. One cell is 5 ms. Subtract the duration from the period.';
    return [0,1].map(i=>s[i]+' cells × 5 ms = '+s[i+2]+' ms'+(i?' · pause '+s[4]+' ms':''));
   case 8:
    if(x[1]<0||x[1]>2000||!near(x[2],2000-x[1]))return 'Check the “Status” timestamp. The age equals 2000 ms minus this timestamp.';
    if([500,1000].some((t,i)=>s[i+3]!== (x[2]<=t?'accept':'reject')))return 'Compare the age with each limit. Equality is allowed.';
    return ['Session '+s[0]+', t = '+s[1]+' ms · '+s[2]+' ms, '+s[3],s[2]+' ms, '+s[4]];
   case 9:
    if(s[1]===s[5]||x[1]===x[5])return 'Take two different moments of one session.';
    if([1,5].some(i=>!near(x[i+3],Math.abs(x[i+1]-x[i+2]))))return 'Subtract the readings at the same moment and take the absolute value. Round to hundredths of a meter.';
    return [1,5].map(i=>'Session '+s[0]+' · t = '+s[i]+' · |'+s[i+1]+' − ('+s[i+2]+')| = '+s[i+3]+' m');
   case 10:
    if([0,2].some(i=>choices.includes(s[i].toLowerCase())))return 'Apart from the decision, name a specific record or the data that are missing.';
    return [0,2].map(i=>s[i]+' → '+s[i+1]);
  }
 }
 return {schema:schemas[n-1],numeric,check};
}
root.TB24={model,pair,db};
})(typeof window==='object'?window:module.exports);
