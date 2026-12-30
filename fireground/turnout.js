/* Turnout tab: builds the turnout message and the further information given 90 seconds later, and turns them into a PDF on the device. */
const callOf=c=>CALLS.find(x=>x.id===c.call)||CALLS[0];
const nature=c=>c.call==='other'?(c.nat.trim()||'Incident'):callOf(c).say;
const dot=s=>{s=s.trim();return s&&!/[.!?]$/.test(s)?s+'.':s};
const chansText=(c,ch=c)=>['c1','c2','c3'].filter(k=>ch[k].trim()).map(k=>`${chs(c.net,k)} ${ch[k].trim().replace(/^(inc |tac )?(tg|talk ?group|channel|ch)\s+(?=\S)/i,'')}.`).join(' ');
const respText=(c,l=garsFor(c.p))=>`${c.p} pumps${l>1?`, ${ord(l)} alarm`:''}`;
const bldText=c=>`${type(c.t).name}, ${c.n} floor${c.n>1?'s':''}`;
const ATT={'':'Not stated',yes:'In attendance',no:'Not in attendance'};
function attText(c){const m=c.mgmt,s=c.sec,w=v=>v==='yes'?'in attendance':'not in attendance';if(!m&&!s)return'';if(m===s)return m==='yes'?'Management and security are in attendance.':'Management and security are not in attendance.';return[m&&`Management ${w(m)}.`,s&&`Security ${w(s)}.`].filter(Boolean).join(' ')}
function autoTurnout(c,addr=c.addr,cross=c.cross){return[`Turnout. ${dot(nature(c))}`,`${c.biz.trim()?c.biz.trim()+', ':''}${addr}${cross?', near '+cross:''}.`,`${bldText(c)}.`,`${respText(c)} responding.`,c.fi==='no'?attText(c):'',chansText(c)].filter(Boolean).join(' ')}
const missText=c=>c.mp==='random'?'It is not known if anyone is inside.':c.mp?`${people(c.mp)} reported missing.`:'Everyone is believed to be out.';
function autoFurther(c){return[callOf(c).more,c.ff==='random'||callOf(c).ground||c.call==='afa'?'':`It is reported to be at ${lv(+c.ff).replace(/^(Ground)$/,'ground level')}.`,c.src==='multi'?'Multiple calls received.':'',missText(c),attText(c)].filter(Boolean).join(' ')}
const turnoutText=s=>s.cfg.tmsg.trim()||autoTurnout(s.cfg,s.addr,s.cross);
const furtherText=c=>c.fi==='no'?'':c.fmsg.trim()||autoFurther(c);
const newPlace=()=>{const o=cfg.addr,x=cfg.cross;cfg.addr=cfg.cross='';const p=place(Math.random);cfg.addr=o;cfg.cross=x;return p};
function setCall(id){if(callOf(cfg).ground)cfg.ff='random';cfg.call=id;cfg.fi=id==='afa'?'no':'yes';if(id==='afa')cfg.src='afa';else if(cfg.src==='afa')cfg.src='000';if(callOf(cfg).ground)cfg.ff=0;cfg.tmsg=cfg.fmsg='';cfg.linked=false}
const callSelect=()=>`<select id="cl">${CALLS.map(x=>`<option value="${x.id}" ${x.id===callOf(cfg).id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;

let pdfWhat='both';
function viewTurnout(){
  if(!cfg.addr.trim()){const p=newPlace();cfg.addr=p.addr;cfg.cross=p.cross;store.set('cfg',cfg)}
  const t=type(cfg.t),none=cfg.fi==='no',f=(k,l,m,x='')=>`<div class="f"><label for="x_${k}">${l}</label><input type="text" id="x_${k}" maxlength="${m}" value="${esc(cfg[k])}" autocomplete="off" ${x}></div>`;
  main.innerHTML=`<h1>Turnout</h1><p>Set up the call, then share the turnout sheet as a PDF or run it with your crew. The Scenario tab uses the same details.</p>
  <div class="setup tset"><div>
  <div class="f"><label class="lab" for="cl">Type of call</label>${callSelect()}</div>
  ${cfg.call==='other'?f('nat','What the call is for',60,'placeholder="For example: gas leak in a kitchen"'):''}
  <div class="f"><label class="lab" for="ty">Building</label><select id="ty">${TYPES.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
  <div class="two"><div class="f"><label for="fn">Total floors</label><input type="number" id="fn" inputmode="numeric" min="${t.min}" max="${t.max}" value="${cfg.n}"></div><div class="f"><label for="mp">Missing persons</label><select id="mp"><option value="random">Not known</option>${Array.from({length:11},(_,i)=>`<option value="${i}" ${String(cfg.mp)===String(i)?'selected':''}>${i||'None'}</option>`).join('')}</select></div></div>
  <fieldset class="pumps"><legend>Pumps responding</legend>${seg('p',[2,3,4,5,6].map(x=>[x,x]),cfg.p)}</fieldset>
  ${f('biz','Business name',60,'placeholder="Leave blank if there is none"')}<div class="two">${[['mgmt','Management'],['sec','Security']].map(([k,l])=>`<div class="f"><label for="${k}">${l}</label><select id="${k}">${Object.entries(ATT).map(([v,n])=>`<option value="${v}" ${v===cfg[k]?'selected':''}>${n}</option>`).join('')}</select></div>`).join('')}</div><p class="sm">${none?'Attendance is given in the turnout message, because nothing further is coming.':`Attendance is given with the further information at ${FURTHER} seconds.`}</p>
  ${f('addr','Address',80)}${f('cross','Nearest cross street',60)}<div class="row" style="margin-top:0"><button class="btn" id="na">New made-up address</button></div><p class="sm">Use a training address, not someone’s home. If you name a real business, keep it to your own drills.</p>
  <div class="two">${f('inc','Incident number',12)}<div class="f"><label for="ct">Time of call</label><input type="time" id="ct" value="${esc(cfg.ct)}"></div></div>
  <div class="f"><label for="src">How the call came in</label><select id="src" ${cfg.call==='afa'?'disabled':''}>${Object.entries(SOURCES).filter(([v])=>v!=='afa'||cfg.call==='afa').map(([v,n])=>`<option value="${v}" ${v===cfg.src?'selected':''}>${n}</option>`).join('')}</select></div>
  <fieldset><legend>Radio channels</legend>${seg('net',[['dcn','Digital (DCN)'],['arn','Analogue (ARN)']],cfg.net)}</fieldset>${['c1','c2','c3'].map(k=>f(k,chn(cfg.net,k),24)).join('')}
  </div><div>
  <h2>At turnout</h2><div class="f"><label for="tm1">Turnout message</label><textarea id="tm1" rows="5" maxlength="600"></textarea><p class="sm" id="n1"></p></div>
  <h2>${FURTHER} seconds after turnout</h2>${seg('fi',[['yes','Further information'],['no','Nothing further']],cfg.fi)}
  <div class="f" style="margin-top:12px" ${none?'hidden':''}><label for="tm2">Further information</label><textarea id="tm2" rows="5" maxlength="600"></textarea><p class="sm" id="n2"></p></div>
  ${none?'<p class="sm" style="margin-top:12px">Crews get no more detail before they arrive.</p>':''}
  <h2 style="margin-top:22px">Share</h2>${none?'':`<fieldset style="margin-bottom:12px"><legend class="sm">What to put in the PDF</legend>${seg('pw',[['both','Both'],['first','Turnout only'],['more','Further info only']],pdfWhat)}</fieldset><p class="sm">Each part is on its own page, so you can hold the second one back.</p>`}
  <button class="btn go wide" id="ps">Share PDF</button><div class="row"><button class="btn" id="pd">Save PDF</button><button class="btn" id="rl">Run it with a timer</button><button class="btn" id="us">Use in a scenario</button></div>
  </div></div>`;
  const save=()=>{cfg.linked=false;store.set('cfg',cfg)};
  const fill=()=>{[['tm1','tmsg','n1',()=>autoTurnout(cfg)],['tm2','fmsg','n2',()=>autoFurther(cfg)]].forEach(([id,k,n,au])=>{const e=$('#'+id);if(document.activeElement!==e)e.value=cfg[k].trim()||au();e.placeholder=au();$('#'+n).innerHTML=cfg[k].trim()?`Your wording. It will not change with the details. <button class="lnk" data-rs="${k}">Use automatic wording</button>`:'Updates as you change the details. Tap to write your own.'});
    $$('[data-rs]').forEach(b=>b.onclick=()=>{cfg[b.dataset.rs]='';save();fill()})};fill();
  const re=()=>{save();const y=scrollY,a=document.activeElement,k=a?.id,nm=a?.name;viewTurnout();scrollTo(0,y);(k?$('#'+k):nm?$(`input[name=${nm}]:checked`):null)?.focus({preventScroll:true})};
  $('#cl').onchange=e=>{setCall(e.target.value);re()};$('#ty').onchange=e=>{cfg.t=e.target.value;cfg.n=type(cfg.t).def;cfg.ff=callOf(cfg).ground?0:'random';re()};
  $('#fn').onchange=e=>{const v=Math.min(t.max,Math.max(t.min,parseInt(e.target.value,10)||t.def));if(v!==+e.target.value)toast(`${t.name}: ${t.min} to ${t.max} floors`);cfg.n=v;if(cfg.ff!=='random'&&cfg.ff>=v)cfg.ff='random';re()};
  $('#mp').onchange=e=>{cfg.mp=e.target.value==='random'?'random':+e.target.value;save();fill()};['mgmt','sec'].forEach(k=>$('#'+k).onchange=e=>{cfg[k]=e.target.value;save();fill()});$('#src').onchange=e=>{cfg.src=e.target.value;save();fill()};$('#ct').onchange=e=>{cfg.ct=e.target.value;save()};
  $$('input[name=p]').forEach(e=>e.onchange=()=>{cfg.p=+e.value;save();fill()});$$('input[name=net],input[name=fi]').forEach(e=>e.onchange=()=>{cfg[e.name]=e.value;re()});$$('input[name=pw]').forEach(e=>e.onchange=()=>pdfWhat=e.value);
  ['nat','biz','addr','cross','inc','c1','c2','c3'].forEach(k=>{const e=$('#x_'+k);if(e)e.oninput=()=>{cfg[k]=e.value;save();fill()}});
  $('#na').onclick=()=>{const p=newPlace();cfg.addr=p.addr;cfg.cross=p.cross;re()};
  [['tm1','tmsg',()=>autoTurnout(cfg)],['tm2','fmsg',()=>autoFurther(cfg)]].forEach(([id,k,au])=>{const e=$('#'+id);e.oninput=()=>{cfg[k]=e.value.trim()===au()?'':e.value;save();fill()};e.onblur=()=>setTimeout(()=>$('#'+id)&&fill())});
  const file=()=>new File([turnoutPDF(cfg,none?'first':pdfWhat)],`Fireground turnout ${(cfg.addr.replace(/[^A-Za-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()||'sheet').slice(0,40)}.pdf`,{type:'application/pdf'});
  const down=()=>{const x=file(),u=URL.createObjectURL(x),a=document.createElement('a');a.href=u;a.download=x.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
  $('#pd').onclick=()=>{down();toast('PDF saved')};
  $('#ps').onclick=async()=>{const x=file();if(navigator.canShare?.({files:[x]})){try{await navigator.share({files:[x],title:'Turnout sheet'});return}catch(e){if(e.name==='AbortError')return}}down();toast('Sharing is not available here, so the PDF was saved')};
  $('#rl').onclick=runTurnout;$('#us').onclick=()=>go('scenario')}

/* read out the turnout, then the further information 90 seconds later */
function runTurnout(){const a=turnoutText({cfg,addr:cfg.addr,cross:cfg.cross}),b=furtherText(cfg);
  open_('Turnout timer',`<p class="big" id="tk" role="timer">0:00</p><p class="say">${esc(a)}</p><div id="fb"><p class="sm">Further information comes at ${FURTHER} seconds. Keep this screen on.</p></div><div class="row"><button class="btn" id="pl">Play the turnout again</button><button class="btn" id="sk">Skip to ${FURTHER} seconds</button></div>`,r=>{let t0=Date.now(),done=false;speak(a);
    const show=()=>{done=true;$('#sk',r).hidden=true;$('#fb',r).innerHTML=b?`<h3>Further information</h3><p class="say">${esc(b)}</p>`:'<h3>No further information</h3><p>Nothing more is known before arrival.</p>';if(b)speak('Further information. '+b);try{navigator.vibrate?.(200)}catch{}};
    const iv=setInterval(()=>{if(!r.isConnected||!dlg.open){clearInterval(iv);try{speechSynthesis.cancel()}catch{}return}const s=(Date.now()-t0)/1000;$('#tk',r).textContent=mmss(s);if(!done&&s>=FURTHER)show()},250);
    $('#pl',r).onclick=()=>speak(a);$('#sk',r).onclick=()=>{t0=Date.now()-FURTHER*1000;show()}})}

/* ---------- small PDF writer: A4, built-in Helvetica ---------- */
const HW=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]];
const pdfTxt=s=>String(s).normalize('NFC').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—−]/g,'-').replace(/…/g,'...').replace(/\s+/g,' ').replace(/[^\x20-\x7e\xa1-\xff]/g,'?');
const txtW=(s,z,b)=>[...s].reduce((w,c)=>w+(HW[b?1:0][c.charCodeAt(0)-32]??600),0)*z/1000;
function wrapPDF(s,z,b,max){const out=[];let l='';for(let w of pdfTxt(s).trim().split(' ')){while(txtW(w,z,b)>max){let i=w.length;while(txtW(w.slice(0,i),z,b)>max)i--;if(l){out.push(l);l=''}out.push(w.slice(0,i));w=w.slice(i)}const n=l?l+' '+w:w;if(txtW(n,z,b)>max){out.push(l);l=w}else l=n}if(l)out.push(l);return out}
function makePDF(pages){const objs=[],add=s=>objs.push(s),n=pages.length;add('<</Type/Catalog/Pages 2 0 R/Lang(en-AU)>>');add(`<</Type/Pages/Count ${n}/Kids[${pages.map((_,i)=>5+i*2+' 0 R').join(' ')}]>>`);
  add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
  pages.forEach((p,i)=>{add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F0 3 0 R/F1 4 0 R>>>>/Contents ${6+i*2} 0 R>>`);add(`<</Length ${p.length}>>\nstream\n${p}\nendstream`)});
  let s='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];objs.forEach((o,i)=>{off.push(s.length);s+=`${i+1} 0 obj\n${o}\nendobj\n`});const x=s.length;s+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${objs.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Uint8Array.from(s,c=>c.charCodeAt(0))}
function turnoutPDF(c,what){const M=48,W=595-M*2,pages=[];
  const page=(title,sub,rows,head,msg)=>{let o='',y;const text=(s,x,yy,z,b,col='0.08 0.13 0.23')=>o+=`BT /F${b?1:0} ${z} Tf ${col} rg ${x} ${yy} Td (${pdfTxt(s).replace(/([\\()])/g,'\\$1')}) Tj ET\n`,rect=(x,yy,w,h,col)=>o+=`${col} rg ${x} ${yy} ${w} ${h} re f\n`;
    const start=()=>{o='';rect(0,752,595,90,'0.08 0.19 0.36');text(title,M,798,28,1,'1 1 1');text(sub,M,774,13,0,'1 1 1');rect(0,726,595,26,'0.89 0.73 0.4');text('Training exercise only. This is not a real incident.',M,734.5,12,1);text('Made with the Fireground training app. Unofficial, not a QFD document.',M,30,9,0,'0.3 0.35 0.44');y=700};
    const room=h=>{if(y-h<52){pages.push(o);start()}};start();
    rows.filter(r=>r[1]).forEach(([a,b])=>{const L=wrapPDF(b,14,1,W-172);room(L.length*18+14);text(a,M,y-14,12,0,'0.3 0.35 0.44');L.forEach((l,i)=>text(l,M+172,y-14-i*18,14,1));y-=L.length*18+10;rect(M,y+2,W,.7,'0.77 0.81 0.86');y-=4});
    y-=22;room(60);text(head,M,y-8,15,1,'0.76 0.09 0.11');y-=24;const z=msg.length>330?15:19,g=z*1.42;wrapPDF(msg,z,0,W).forEach(l=>{room(g);text(l,M,y-z,z,0);y-=g});pages.push(o)};
  const att=[['Management',c.mgmt&&ATT[c.mgmt]],['Security',c.sec&&ATT[c.sec]]],id=[['Incident number',c.inc.trim()?c.inc.trim()+' (training)':'']];
  if(what!=='more')page('Turnout',nature(c),[...id,['Time of call',c.ct],['Business',c.biz.trim()],['Address',c.addr],['Cross street',c.cross],['Building',bldText(c)],['Call from',SOURCES[c.src]],['Response',respText(c)],...(c.fi==='no'?att:[]),...['c1','c2','c3'].map(k=>[chn(c.net,k),c[k].trim()])],'Turnout message',turnoutText({cfg:c,addr:c.addr,cross:c.cross}));
  if(what!=='first'&&c.fi!=='no')page('Further information',`Give this to crews ${FURTHER} seconds after turnout`,[...id,['Business',c.biz.trim()],['Address',c.addr],['Missing persons',c.fmsg.trim()?'':c.mp==='random'?'Not known':c.mp?people(c.mp):'None reported'],...att],'Message from Firecom',furtherText(c));
  return makePDF(pages)}
