(()=>{
 'use strict';
 const M=GNSSLab,$=id=>document.getElementById(id),qp=new URLSearchParams(location.search),pad=n=>String(n).padStart(2,'0'),fmt=n=>n===null?'—':n.toLocaleString('en-GB',{maximumFractionDigits:3});
 const validCode=c=>/^P[0-9]{2,4}$/.test(c);
 let v,code,samples,ans,idx=0,key,comparison=null;
 const active=()=>M.numberV(v)&&v===Number($('v').value)&&validCode(code)&&code===$('code').value;
 const ready=()=>active()&&ans.every(M.complete);
 function resetComparison(){comparison=null;$('result').textContent='';$('comparison').hidden=true;$('peer').value=''}
 function update(){
  const n=ans.filter(M.complete).length;
  $('progress').textContent=''+n+' of 6 done';
  for(const id of ['csv','json','peer'])$(id).disabled=!ready();
  for(const id of ['kind','start','end','confidence','evidence','next','from','to'])$(id).disabled=!active();
  if(active()&&ans[idx].type===M.labels[3])for(const id of ['start','end','from','to'])$(id).disabled=true;
  for(const [i,b] of [...$('tabs').children].entries()){b.classList.toggle('done',M.complete(ans[i]));b.setAttribute('aria-pressed',String(i===idx))}
  $('next').textContent=idx===5?'Check readiness':'Save and go on';
  $('status').textContent=active()?'':'Enter the variant number and your personal code, then press “Open”.';
 }
 function start(n,c){
  v=n;code=c;key='tbzz.annotation.1.'+n+'.'+c;idx=0;samples=M.create(n);
  const blank=()=>({type:'',onset_s:null,end_s:null,confidence:0,evidence:''});
  let saved=[];if(c)try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
  ans=samples.map((z,i)=>{const a={...blank(),...saved?.[i],segment_id:z.id};a.type=M.native(a.type);return a});
  $('v').value=n;$('code').value=c;
  $('guide').href='./guide.html?lab=9&v='+v+'#transfer';$('report').href='./report-studio.html?lab=9&v='+v;
  $('stored').textContent='';resetComparison();show(0);
 }
 function report(){return {type:'TBZZ_GNSS_annotation',version:1,lab:9,variant:v,annotator:code,source:'synthetic',segments:ans,conclusion:'Annotation of six GNSS training fragments. Code '+code+'.'}}
 function record(){
  if(!active())return;
  resetComparison();
  const time=k=>$(k).value===''?null:+$(k).value;
  const item=ans[idx];item.type=$('kind').value;
  if(item.type===M.labels[3])$('start').value=$('end').value='';
  Object.assign(item,{onset_s:time('start'),end_s:time('end'),confidence:+$('confidence').value,evidence:$('evidence').value});
  try{localStorage.setItem(key,JSON.stringify(ans));$('stored').textContent='Saved in the browser · '+code+' · variant '+v}
  catch{$('stored').textContent='Storage is unavailable. Save the files before closing the tab.'}
  update();graph();
 }
 const axes=[['Median C/N₀, dB·Hz',25,50,'#7eddd3'],['AGC, share',.5,1.1,'#f1c277'],['Satellites',5,28,'#87bafb'],['Error, m',0,4,'#d8b8fb'],['Discrepancy, m',0,30,'#ff9a9c']];
 const x=t=>67+543*t/89;
 function graph(){
  const data=samples[idx].rows,a=ans[idx],t=+$('time').value;
  let svg='<svg viewBox="0 0 632 440" role="img" aria-label="Five series of observations over 90 seconds">';
  if(a.onset_s!==null&&a.end_s!==null&&a.onset_s>=0&&a.onset_s<=a.end_s&&a.end_s<=89)svg+='<rect x="'+x(a.onset_s)+'" y="18" height="402" width="'+Math.max(2,x(a.end_s)-x(a.onset_s))+'" fill="#9db5ef" opacity=".11"/>';
  axes.forEach(([title,lo,hi,color],i)=>{
   const y=23+i*85,h=52;
   svg+='<text x="67" y="'+(y-6)+'">'+title+'</text>';
   for(const [value,dy] of [[hi,0],[lo,h]])svg+='<text x="58" text-anchor="end" y="'+(y+dy+4)+'">'+fmt(value)+'</text><path stroke="#384e69" d="M67 '+(y+dy)+'H610"/>';
   let d='',mov=true;for(const r of data){const z=r[i+1];if(z===null){mov=true;continue}d+=(mov?'M':'L')+x(r[0]).toFixed(2)+' '+(y+h*(hi-z)/(hi-lo)).toFixed(2);mov=false}
   svg+='<path fill="none" stroke-width="2" stroke="'+color+'" d="'+d+'"/>';
  });
  for(const i of [0,15,30,45,60,75,89])svg+='<text x="'+x(i)+'" y="435" text-anchor="middle">'+i+' s</text>';
  svg+='<path d="M'+x(t)+' 20V416" stroke="#f7fafc" stroke-dasharray="3 3"/></svg>';
  $('graph').innerHTML=svg;$('at').textContent=t;
  $('readout').textContent=axes.map(([title],i)=>title+' '+fmt(data[t][i+1])).join(' · ');
 }
 function show(j){
  idx=j;const z=samples[j],a=ans[j];$('name').textContent='Fragment '+z.id;
  $('start').value=a.onset_s??'';$('end').value=a.end_s??'';$('kind').value=a.type;$('time').value=0;
  $('confidence').value=a.confidence||'';$('evidence').value=a.evidence;
  $('rows').innerHTML=z.rows.map(r=>'<tr>'+r.map(c=>'<td>'+fmt(c)+'</td>').join('')+'</tr>').join('');
  graph();update();
 }
 function file(name,data,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
 const saveCSV=(name,r)=>file(name+'.csv',M.csv(r),'text/csv;charset=utf-8');
 for(const title of M.labels)$('kind').add(new Option(title[0].toUpperCase()+title.slice(1),title));
 for(let j=0;j<6;j++){const b=document.createElement('button');b.textContent='0'+(j+1);b.onclick=()=>show(j);$('tabs').append(b)}
 $('setup').onsubmit=e=>{e.preventDefault();const n=+$('v').value,c=$('code').value;if(!validCode(c)||!M.numberV(n))return;
  start(n,c);try{const u=new URL(location.href);u.searchParams.set('v',v);history.replaceState(null,'',u)}catch{}};
 for(const id of ['v','code'])$(id).oninput=()=>{$('code').value=$('code').value.toUpperCase().replace(/^Р/,'P');resetComparison();update()};
 for(const k of ['start','end','confidence','kind','evidence'])$(k).oninput=record;
 $('time').oninput=graph;
 $('graph').onclick=e=>{const b=$('graph').querySelector('svg').getBoundingClientRect();$('time').value=Math.round((632*(e.clientX-b.left)/b.width-67)*89/543);graph()};
 for(const [id,field] of [['from','start'],['to','end']])$(id).onclick=()=>{$(field).value=$('time').value;record()};
 $('next').onclick=()=>{if(!active())return;record();
  if(!M.complete(ans[idx])){$('status').textContent='Check the hypothesis, the interval 0–89 s, the confidence and the explanation.';return}
  if(idx<5)show(idx+1);else if(!ready())show(ans.findIndex(a=>!M.complete(a)));else $('finish').scrollIntoView({block:'center'})};
 $('one').onclick=()=>saveCSV('GNSS_'+samples[idx].id,[M.columns,...samples[idx].rows]);
 $('raw').onclick=()=>saveCSV('Wireless_Lab09_segments_v'+pad(v),[['segment_id',...M.columns],...samples.flatMap(z=>z.rows.map(r=>[z.id,...r]))]);
 const stem=()=>'Wireless_Lab09_annotation_'+code+'_v'+pad(v);
 $('json').onclick=()=>{if(ready())file(stem()+'.json',JSON.stringify(report(),null,2),'application/json')};
 $('csv').onclick=()=>{if(ready())saveCSV(stem(),[['segment_id','annotator','onset_s','end_s','type','evidence','confidence'],...ans.map(a=>[a.segment_id,code,a.onset_s,a.end_s,a.type,a.evidence,a.confidence])])};
 $('peer').onchange=async()=>{
  const f=$('peer').files[0],before=JSON.stringify(report());resetComparison();if(!ready()||!f)return;
  try{
   if(f.size>150000)throw Error('The file exceeds 150 KB.');
   const b=JSON.parse((await f.text()).replace(/^\uFEFF/,''));if(!ready()||before!==JSON.stringify(report()))return;
   const r=M.compare(report(),b);comparison={...report(),comparison:r,conclusion:'Matches: '+r.hits+' of 6. Cohen’s kappa '+(r.kappa===null?'undetermined':fmt(r.kappa))+'. Median difference of the starts '+(r.median===null?'undetermined':fmt(r.median)+' s')+'. Shared time estimates '+r.pairs+'. Differences in type: '+(r.differences.join(', ')||'none')+'.'};
   $('comparison').hidden=false;$('result').textContent=comparison.conclusion+' Explain in the report which observations support your choice.';
  }catch(e){$('result').textContent=e instanceof SyntaxError?'The JSON could not be read. Choose an annotation file.':e.message}
 };
 $('comparison').onclick=()=>{if(comparison)file('Wireless_Lab09_comparison_'+code+'_v'+pad(v)+'.json',JSON.stringify(comparison,null,2),'application/json')};
 const wanted=Number(qp.get('v'));start(M.numberV(wanted)?wanted:1,'');
})();
