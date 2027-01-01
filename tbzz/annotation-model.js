/* Reproducible synthetic observations. Neither CSV nor student reports carry reference marks. */
const GNSSLab=(()=>{
 const labels=['глушіння','підміна','природне погіршення','впливу немає','невизначено'];
 /* розмітку могли зробити в іншій мовній версії: назви типів зводимо до поточної */
 const alias=[/^(глушіння|jamming)$/,/^(підміна|spoofing)$/,/^(природне погіршення|natural degradation)$/,/^(впливу немає|no effect)$/,/^(невизначено|undetermined)$/],native=t=>labels[alias.findIndex(r=>r.test(t))]??t;
 const columns=['t_s','cn0_median_dbhz','agc_rel','n_used','hacc_m','diff_m'];
 const numberV=n=>Number.isInteger(n)&&n>=1&&n<=99;
 function create(v){
  if(!numberV(v)) throw Error('Варіант має бути цілим числом від 1 до 99.');
  let seed=(Math.imul(591673,v)^8392441)>>>0;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const jitter=()=>rand()+rand()+rand()-1.5;
  const kinds=[0,1,2,3,4,Math.floor(rand()*4)];
  for(let j=5;j>0;j--){const k=Math.floor(rand()*(j+1));[kinds[j],kinds[k]]=[kinds[k],kinds[j]]}
  return kinds.map((mode,i)=>{
   const begin=22+Math.floor(rand()*15),end=begin+19+Math.floor(rand()*17),base=40+6*rand(),sat=18+Math.floor(rand()*7);
   const rows=Array.from({length:90},(_,t)=>{
    const active=t>=begin&&t<end;
    let cn=base+.6*jitter(),agc=1+.02*jitter(),used=sat+Math.round(jitter()),acc=.6+.09*jitter(),diff=Math.abs(.7+.65*jitter());
    if(active){
     const edge=Math.min((t-begin+1)/3,(end-t)/3,1);
     if(mode===0){cn-=edge*10;agc-=edge*.31;used-=Math.round(edge*8);acc+=edge*2.7;diff+=edge*3}
     if(mode===1){diff+=Math.min(25,(t-begin+1)*1.15)*edge;cn+=.8*edge}
     if(mode===2){cn-=edge*(5+jitter()*2);used-=Math.round(edge*(5+jitter()*2));acc+=edge*1.4;diff+=edge*2.4}
     if(mode===4){cn-=edge*3.2;used-=Math.round(3*edge);agc=null;diff=null}
    }
    return [t,+cn.toFixed(1),agc==null?null:+agc.toFixed(3),used,+acc.toFixed(2),diff==null?null:+diff.toFixed(1)];
   });
   return {id:'V'+String(v).padStart(2,'0')+'-S'+(i+1),rows};
  })
 }
 function complete(a){
  const ok=t=>Number.isInteger(t)&&t>=0&&t<=89;
  if(!a||!labels.includes(a.type)||![1,2,3].includes(a.confidence)||typeof a.evidence!=='string'||!a.evidence.trim()||a.evidence.length>600)return false;
  if(a.type===labels[3])return a.onset_s===null&&a.end_s===null;
  if(a.type===labels[4]&&a.onset_s===null&&a.end_s===null)return true;
  return ok(a.onset_s)&&ok(a.end_s)&&a.onset_s<=a.end_s;
 }
 function validate(d,v){
  if(!d||d.type!=='TBZZ_GNSS_annotation'||d.version!==1||d.lab!==9||d.variant!==v||!Array.isArray(d.segments)||d.segments.length!==6||!/^P[0-9]{2,4}$/.test(d.annotator))throw Error('Потрібен JSON розмітки для ЛР 9 і того самого варіанта.');
  const ids=create(v).map(s=>s.id);
  return ids.map(id=>{const z=d.segments.find(s=>s&&s.segment_id===id),a=z&&{...z,type:native(z.type)};
   if(!complete(a))throw Error('Не вистачає коректної розмітки для '+id+'.');return a});
 }
 function compare(d,e){
  const a=validate(d,d.variant),b=validate(e,d.variant);
  if(d.annotator===e.annotator)throw Error('Використайте різні коди для двох розмітників.');
  const differences=a.filter((v,i)=>v.type!==b[i].type).map(v=>v.segment_id);
  const expected=labels.reduce((sum,k)=>sum+a.filter(x=>x.type===k).length*b.filter(x=>x.type===k).length,0);
  const tt=a.flatMap((v,i)=>v.onset_s===null||b[i].onset_s===null?[]:[Math.abs(v.onset_s-b[i].onset_s)]).sort((x,y)=>x-y);
  const hits=6-differences.length;
  return {hits,differences,kappa:expected===36?null:(6*hits-expected)/(36-expected),median:tt.length?(tt[Math.floor(tt.length/2)]+tt[Math.floor((tt.length-1)/2)])/2:null,pairs:tt.length};
 }
 function csv(rows){return '\ufeff'+rows.map(row=>row.map(x=>{let s=String(x??'');if(typeof x==='string'&&/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')+'\r\n'}
 return {labels,native,columns,create,validate,complete,compare,csv,numberV};
})();
if(typeof module!=='undefined')module.exports=GNSSLab;
