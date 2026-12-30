'use strict';
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('fg-'+k));return v??d}catch{return d}},set(k,v){try{localStorage.setItem('fg-'+k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem('fg-'+k)}catch{}}};
const main=$('#main'),dlg=$('#dlg');
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600)}
function open_(title,html,after){dlg.innerHTML=`<div class="dh"><h2 id="dlgT">${esc(title)}</h2><button type="button" data-close>Close</button></div><div class="db">${html}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;$('[data-close]',dlg).onclick=()=>dlg.close();after&&after($('.db',dlg))}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const mmss=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const lv=f=>f===0?'Ground':f<0?'Basement '+-f:'Level '+f;
const type=id=>TYPES.find(t=>t.id===id)||TYPES[0];
const seg=(name,opts,val)=>`<div class="seg">${opts.map(([v,n])=>`<label><input type="radio" name="${name}" value="${esc(v)}" ${String(v)===String(val)?'checked':''}><span>${esc(n)}</span></label>`).join('')}</div>`;
const pick=(r,n)=>$(`input[name=${n}]:checked`,r)?.value;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gars=()=>store.get('gars',GARS_DEFAULT),garsFor=p=>{let l=1;gars().forEach(g=>{if(g.n>1&&p>=g.pumps)l=g.n});return l};
const crits=p=>{const c=store.get('crit',null)||CRIT_DEFAULT;return p>=4?[...c[3],...c[4]]:c[3]};
const appURL=()=>location.origin+location.pathname;

/* ---------- drawing ---------- */
function drawBuilding(o){ // o: n floors, base, fires{f:int}, smoke, teams[{f,n}], night, sel, tap
  let fl=[];for(let i=o.n-1;i>=-(o.base||0);i--)fl.push(i);
  const hot=o.ff??0,keep=new Set([0,1,o.n-1,...Array.from({length:7},(_,i)=>hot-3+i),...Object.keys(o.fires||{}).map(Number),...(o.teams||[]).map(t=>t.f)]);
  if(o.base)for(let i=1;i<=o.base;i++)keep.add(-i);
  let rows=[];if(fl.length<=13)rows=fl;else{let gap=false;fl.forEach(f=>{if(keep.has(f)){rows.push(f);gap=false}else if(!gap){rows.push(null);gap=true}})}
  const H=rows.length>9?25:32,W=220,gr=rows.filter(r=>r!==null&&r<0).length,top=46,h=rows.reduce((s,r)=>s+(r===null?12:H),0),tot=top+h+16;
  const sky=o.night?'#1c3f78':'#bcd8ee',ink=o.night?'#fff':'#14213a';let y=top,s='';
  const groundY=top+h-gr*H;
  s+=`<rect width="${W}" height="${tot}" fill="${sky}"/><rect y="${groundY}" width="${W}" height="${tot-groundY}" fill="#74664f"/>`;
  if(o.night)s+=`<circle cx="190" cy="20" r="8" fill="#f4eccb"/>`;
  if(o.n<=3&&o.house)s+=`<path d="M34 ${top}L115 ${top-28}L196 ${top}z" fill="#8a3b32"/>`;else s+=`<rect x="44" y="${top-6}" width="142" height="6" fill="#6b7688"/>`;
  rows.forEach(f=>{if(f===null){s+=`<rect x="44" y="${y}" width="142" height="12" fill="#8f98a6"/><path d="M44 ${y+6}h142" stroke="#fff" stroke-width="2" stroke-dasharray="3 6"/>`;y+=12;return}
    const q=(o.fires||{})[f]||0,sm=(o.smoke||{})[f]||0;
    s+=`<g class="fl" ${o.tap?`data-f="${f}" role="button" tabindex="0" aria-label="${lv(f)}${q?', fire':sm?', smoke':''}"`:''}><rect x="44" y="${y}" width="142" height="${H}" fill="${f<0?'#a7a196':'#e3b965'}"/><path d="M44 ${y+H}h142" stroke="#7d6230"/>`;
    for(let k=0;k<4;k++){const x=52+k*34,on=q>k*24;s+=`<rect x="${x}" y="${y+5}" width="25" height="${H-11}" fill="${sm?'#5d6470':o.night?'#ffe9ad':'#dbeaf5'}"/>`;if(on){const b=y+H-6,h=Math.min(H-9,11+q/8),c=x+12.5;s+=`<path class="fire" d="M${c} ${b}C${c-13} ${b} ${c-8} ${b-h*.6} ${c-2} ${b-h}C${c-2} ${b-h*.55} ${c+3} ${b-h*.6} ${c+4} ${b-h*.75}C${c+11} ${b-h*.4} ${c+10} ${b} ${c} ${b}z" fill="#e2231a"/>`}}
    s+=`<text x="38" y="${y+H/2+4}" text-anchor="end" fill="${f<0?'#fff':ink}">${f===0?'G':f<0?'B'+-f:f}</text>`;
    const tm=(o.teams||[]).filter(t=>t.f===f);if(tm.length)s+=`<circle cx="203" cy="${y+H/2}" r="11" fill="#d4e34f" stroke="#14213a" stroke-width="1.5"/><text x="203" y="${y+H/2+4}" text-anchor="middle" fill="#14213a">${tm.length}</text>`;
    s+='</g>';y+=H});
  const mx=Math.max(0,...Object.values(o.fires||{}));if(mx>30)s+=`<g fill="#5d6470" opacity=".75"><circle cx="150" cy="24" r="${8+mx/9}"/><circle cx="172" cy="12" r="${7+mx/12}"/><circle cx="196" cy="6" r="${5+mx/14}"/></g>`;
  return `<svg class="sky" viewBox="0 0 ${W} ${tot}" role="${o.tap?'group':'img'}" aria-label="Building with ${o.n} floors">${s}</svg>`}

/* ---------- scenario setup ---------- */
let cfg=Object.assign({t:'units',n:4,p:3,time:'night',mode:'practice',ff:'random',seed:0,spd:2,mp:'random',src:'000',addr:'',cross:'',say:'',xtra:'',c1:'',c2:'',c3:''},store.get('cfg',{}));
const SOURCES={'000':'Triple Zero caller',multi:'Multiple calls',afa:'Automatic fire alarm',agency:'Police or ambulance'};
const TEXTS=[['addr','Incident address',80],['cross','Nearest cross street',60],['say','What the caller said',240],['xtra','Extra turnout information',240],['c1','Firecom channel',24],['c2','Fireground channel',24],['c3','Command channel',24]];
function fromLink(){const q=new URLSearchParams(location.search);if(!q.has('t'))return;const t=TYPES.find(x=>x.id===q.get('t'));if(!t)return;
  const i=(k,a,b,d)=>{const v=parseInt(q.get(k),10);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
  cfg.t=t.id;cfg.n=i('n',t.min,t.max,t.def);cfg.p=i('p',2,10,3);cfg.time=q.get('time')==='day'?'day':'night';cfg.mode=q.get('m')==='assess'?'assess':'practice';const f=i('ff',-2,60,null);cfg.ff=f!==null&&f<cfg.n&&f>=-(t.base||0)?f:'random';cfg.seed=i('seed',1,2147483647,0);const mp=i('mp',0,10,null);cfg.mp=mp===null?'random':mp;cfg.src=SOURCES[q.get('src')]?q.get('src'):'000';TEXTS.forEach(([k,,m])=>cfg[k]=(q.get(k)||'').slice(0,m));cfg.linked=!!cfg.seed;history.replaceState(null,'',location.pathname+'#scenario')}
function ffOpts(){const t=type(cfg.t),o=[['random','Surprise me']];for(let i=-(t.base||0);i<cfg.n;i++)o.push([i,lv(i)]);return o}
function viewScenario(){
  if(S&&!S.done){return viewLive()}
  const saved=store.get('run',null),t=type(cfg.t);cfg.n=Math.min(t.max,Math.max(t.min,cfg.n));if(cfg.ff!=='random'&&(cfg.ff>=cfg.n||cfg.ff<-(t.base||0)))cfg.ff='random';
  const lvl=garsFor(cfg.p);
  main.innerHTML=`<h1>Run a structure fire</h1><p>Choose the building and the response. You are the officer on the first pump to arrive.</p>
  ${saved?`<div class="note"><p>You have an unfinished exercise at ${mmss(saved.t)}.</p><div class="row"><button class="btn" id="resume">Resume it</button><button class="btn" id="drop">Discard it</button></div></div>`:''}
  <div class="setup"><div>
  <div class="f"><label class="lab" for="ty">Type of scenario</label><select id="ty">${TYPES.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
  <fieldset><legend id="nl">Total floors</legend><div class="step"><button class="btn" id="nd" aria-label="One less floor">−</button><output id="no">${cfg.n}</output><button class="btn" id="nu" aria-label="One more floor">+</button></div><input type="range" id="nr" aria-labelledby="nl" min="${t.min}" max="${t.max}" value="${cfg.n}"><p class="sm">${esc(t.name)} can have ${t.min} to ${t.max} floors, counting ground.${t.base?` Plus ${t.base} basement levels.`:''}</p></fieldset>
  <fieldset class="pumps"><legend>Number of pumps responding</legend>${seg('p',[2,3,4,5,6].map(x=>[x,x]),cfg.p)}<p class="sm" id="pn">${lvl===1?'Starts as a 1st alarm.':`Matches a ${ord(lvl)} alarm in the app’s GARS table.`} ${cfg.p>=4?'Uses the 4 pump marking sheet.':'Uses the 3 pump marking sheet.'}</p></fieldset>
  <div class="f"><label class="lab" for="ff">Fire floor</label><select id="ff">${ffOpts().map(([v,n])=>`<option value="${v}" ${String(v)===String(cfg.ff)?'selected':''}>${n}</option>`).join('')}</select></div>
  <div class="f"><label class="lab" for="mp">Missing persons</label><select id="mp"><option value="random">Surprise me</option>${Array.from({length:11},(_,i)=>`<option value="${i}" ${String(cfg.mp)===String(i)?'selected':''}>${i||'None'}</option>`).join('')}</select><p class="sm">The number given in the firecall. The exercise tracks each one until found.</p></div>
  <fieldset><legend>Time of day</legend>${seg('time',[['day','Day'],['night','Night']],cfg.time)}</fieldset>
  <details class="fc" ${fcOpen?'open':''}><summary>Firecall and radio channels</summary><div>
  <p class="sm">Leave anything blank and the app fills it in. Use a training address, not someone’s home.</p>
  <div class="f"><label for="src">How the call came in</label><select id="src">${Object.entries(SOURCES).map(([v,n])=>`<option value="${v}" ${v===cfg.src?'selected':''}>${n}</option>`).join('')}</select></div>
  ${TEXTS.map(([k,l,m])=>`${k==='c1'?'<h3>Radio channels</h3><p class="sm">Enter the channels for your area. The app does not assume any.</p>':''}<div class="f"><label for="x_${k}">${l}</label>${m>200?`<textarea id="x_${k}" maxlength="${m}">${esc(cfg[k])}</textarea>`:`<input type="text" id="x_${k}" maxlength="${m}" value="${esc(cfg[k])}" autocomplete="off">`}</div>`).join('')}
  <h3>Turnout message</h3><p class="say" id="tp" aria-live="polite"></p></div></details>
  <fieldset><legend>How to run it</legend>${seg('mode',[['practice','Practice'],['assess','Assessment']],cfg.mode)}<p class="sm">${cfg.mode==='practice'?'The clock stops while you decide, and the app explains the best answers.':'The clock never stops and you get no hints. Best with an assessor beside you.'}</p></fieldset>
  <div class="f"><label class="lab" for="spd">Clock speed</label><select id="spd">${[[1,'Real time'],[2,'2 times faster'],[4,'4 times faster'],[8,'8 times faster']].map(([v,n])=>`<option value="${v}" ${v==cfg.spd?'selected':''}>${n}</option>`).join('')}</select></div>
  </div><div><div class="pre" id="pre"></div><div class="row"><button class="btn go wide" id="go">Turn out</button><button class="btn wide" id="link">Share this scenario</button></div></div></div>
  ${histHTML()}<p class="sm">Unofficial training aid. It is not a QFD product and does not replace QFD doctrine, procedures or your officers’ direction.</p>`;
  const pre=()=>{const f=cfg.ff==='random'?null:+cfg.ff;$('#pre').innerHTML=drawBuilding({n:cfg.n,base:t.base,ff:f??0,fires:f===null?{}:{[f]:50},night:cfg.time==='night',house:t.id==='house'})};pre();
  const re=()=>{cfg.linked=false;store.set('cfg',cfg);const y=scrollY,a=document.activeElement,k=a?.id,nm=a?.name;viewScenario();scrollTo(0,y);(k?$('#'+k):nm?$(`input[name=${nm}]:checked`):null)?.focus({preventScroll:true})};
  $('#ty').onchange=e=>{cfg.t=e.target.value;cfg.n=type(cfg.t).def;cfg.ff='random';re()};
  $('#nd').onclick=()=>{cfg.n--;re()};$('#nu').onclick=()=>{cfg.n++;re()};
  $('#nr').oninput=e=>{cfg.n=+e.target.value;$('#no').textContent=cfg.n;pre()};$('#nr').onchange=re;
  $$('input[name=p]').forEach(e=>e.onchange=()=>{cfg.p=+e.value;re()});$$('input[name=time],input[name=mode]').forEach(e=>e.onchange=()=>{cfg[e.name]=e.value;re()});
  $('#ff').onchange=e=>{cfg.ff=e.target.value==='random'?'random':+e.target.value;re()};$('#spd').onchange=e=>{cfg.spd=+e.target.value;store.set('cfg',cfg)};
  $('#mp').onchange=e=>{cfg.mp=e.target.value==='random'?'random':+e.target.value;re()};$('#src').onchange=e=>{cfg.src=e.target.value;re()};
  const tp=()=>$('#tp').textContent=turnoutText({cfg,addr:cfg.addr||'(address chosen at turnout)',cross:cfg.cross,level:garsFor(cfg.p),ff:null,cas:[]});tp();
  TEXTS.forEach(([k])=>$('#x_'+k).oninput=e=>{cfg[k]=e.target.value;store.set('cfg',cfg);tp()});$('.fc').ontoggle=e=>fcOpen=e.target.open;
  $('#go').onclick=turnout;$('#link').onclick=()=>{if(!cfg.linked)cfg.seed=1+Math.floor(Math.random()*2e9);cfg.linked=true;const u=new URL(appURL());Object.entries({t:cfg.t,n:cfg.n,p:cfg.p,time:cfg.time,m:cfg.mode,ff:cfg.ff,seed:cfg.seed,mp:cfg.mp,src:cfg.src,...Object.fromEntries(TEXTS.map(([k])=>[k,cfg[k]]))}).forEach(([k,v])=>v!==''&&u.searchParams.set(k,v));share('Fireground scenario','Run this structure fire. Everyone who opens the link gets the same incident.',u.href)};
  if(saved){$('#resume').onclick=()=>{S=saved;S.ch??={c1:'',c2:'',c3:''};S.inc??='1000';S.cross??='';S.cfg={...cfg,mp:'random',src:'000',say:'',xtra:'',...S.cfg};S.paused=true;viewLive()};$('#drop').onclick=()=>{store.del('run');viewScenario()}}
}
const ord=n=>n+(['','st','nd','rd'][n]||'th');
function histHTML(){const h=store.get('hist',[]);return h.length?`<h2>Past exercises</h2><table><tbody>${h.map(x=>`<tr><td>${esc(x.d)}</td><td>${esc(x.n)}</td><td>${esc(x.r)}</td></tr>`).join('')}</tbody></table>`:''}
async function share(title,text,url){if(navigator.share){try{await navigator.share({title,text,url});return}catch(e){if(e.name==='AbortError')return}}copy(url||text)}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch{open_('Copy this',`<textarea rows="6" readonly>${esc(t)}</textarea>`,r=>$('textarea',r).select())}}

/* ---------- the incident ---------- */
let S=null,timer=null,last=0;
const CALL=['Pump 1','Pump 2','Pump 3','Pump 4','Pump 5','Pump 6','Pump 7','Pump 8','Pump 9','Pump 10'];
const STREETS=['Wattle Street','Jacaranda Avenue','Harbour Road','Kingfisher Parade','Mill Street','Station Road'];
function newRun(){const t=type(cfg.t),seed=cfg.linked&&cfg.seed?cfg.seed:1+Math.floor(Math.random()*2e9),r=rng(seed);
  let ff;const pickF=Math.floor(r()*Math.min(cfg.n,20));ff=cfg.ff!=='random'?+cfg.ff:t.base?-1-Math.floor(r()*t.base):t.low?0:pickF;
  const cas=[],kr=t.people[0]+Math.floor(r()*(t.people[1]-t.people[0]+1)),k=cfg.mp==='random'?kr:cfg.mp,above=ff+1<cfg.n?ff+1:ff;for(let i=0;i<k;i++)cas.push({f:i%3===2?above:ff,out:null});
  const s={v:1,cfg:{...cfg,seed},t:0,ff,...place(r),inc:String(1000+Math.floor(r()*8999)),ch:{c1:cfg.c1.trim(),c2:cfg.c2.trim(),c3:cfg.c3.trim()},fires:{[ff]:38+Math.floor(r()*18)},smoke:{},hot:{},cas,tank:360,hyd:false,boost:false,panel:false,power:false,evac:false,mode:null,level:garsFor(cfg.p),pumps:0,extras:{},ag:{},teams:[],log:[],msgs:[],ups:[],inj:[],ev:{},sectors:[],safety:null,plan:null,paused:false,done:false,brief:null};
  s.ups0=s.level;addPumps(s,cfg.p,r,true);if(s.level>1)gars()[s.level-1]?.ex.forEach((e,i)=>s.extras[e]=420+i*90+Math.floor(r()*120));
  const pool=INJECTS.filter(j=>(!j.sys||t.sys.includes(j.sys))&&(!j.only||j.only.includes(t.id))&&!(j.not||[]).includes(t.id)&&!(j.id==='mum'&&!k));
  const must=pool.filter(j=>j.only||j.id==='mum'),rest=pool.filter(j=>!must.includes(j)).map(j=>[r(),j]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  s.inj=[...must,...rest].slice(0,cfg.p>=4?7:5).sort((a,b)=>a.at-b.at).map(j=>({id:j.id,at:j.at*60+Math.floor(r()*50)}));return s}
function addPumps(s,total,r,first){while(s.pumps<total&&s.pumps<10){const i=s.pumps,eta=first?(i===0?0:Math.round(60+i*85+r()*50)):Math.round(s.t+420+(i%3)*75+r()*90);
  s.teams.push({id:i+'b',c:CALL[i],n:'BA team',k:'ba',eta,task:null,air:0,rest:0},{id:i+'o',c:CALL[i],n:i?'Officer and driver':'Driver',k:'out',eta,task:null,air:0,rest:0});s.pumps++}}
let fcOpen=false;
function place(r){const n=2+Math.floor(r()*180),i=Math.floor(r()*STREETS.length),j=(i+1+Math.floor(r()*(STREETS.length-1)))%STREETS.length;return{addr:cfg.addr.trim()||`${n} ${STREETS[i]}`,cross:cfg.cross.trim()||(cfg.addr.trim()?'':STREETS[j])}}
const people=n=>n===1?'1 person':n+' people';
function callerSaid(s){const c=s.cfg,t=type(c.t);if(c.say.trim())return c.say.trim();const m=c.mp==='random'?(s.ff===null?'':s.cas.length?' People may be inside.':' Not sure if anyone is inside.'):c.mp?` ${people(c.mp)} missing${s.ff===null?'':', last seen on or near '+lv(s.ff)}.`:' Everyone is believed to be out.';
  return c.src==='afa'?`Alarm activated at the building.${m}`:`Smoke and fire seen at the ${t.name.toLowerCase()}.${m}`}
function turnoutText(s){const c=s.cfg,t=type(c.t),ch=[['c1','Firecom'],['c2','Fireground'],['c3','Command']].filter(([k])=>c[k].trim()).map(([k,n])=>`${n} channel ${c[k].trim()}.`).join(' ');
  return[`Turnout, structure fire.`,`${s.addr}${s.cross?', near '+s.cross:''}.`,`${t.name}, ${c.n} floor${c.n>1?'s':''}.`,c.mp==='random'?'':c.mp?`${people(c.mp)} reported missing.`:'No one reported missing.',c.src==='multi'?'Multiple calls.':'',`${c.p} pumps responding${s.level>1?`, ${ord(s.level)} alarm`:''}.`,c.xtra.trim().replace(/([^.!?])$/,'$1.'),ch].filter(Boolean).join(' ')}
function speak(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-AU';speechSynthesis.speak(u)}catch{toast('This phone cannot read it aloud')}}
const row=(a,b)=>b?`<tr><th scope="row">${a}</th><td>${esc(b)}</td></tr>`:'';
function firecall(s){const c=s.cfg;return`<table class="call"><tbody>${row('Incident',s.inc+' (training)')}${row('Address',s.addr)}${row('Cross street',s.cross)}${row('Call from',SOURCES[c.src])}${row('Caller said',callerSaid(s))}${row('Missing',c.mp==='random'?'Number not known':c.mp?people(c.mp):'None reported')}${row('Response',`${c.p} pumps, ${ord(s.ups0)} alarm`)}${row('Firecom channel',s.ch.c1)}${row('Fireground channel',s.ch.c2)}${row('Command channel',s.ch.c3)}${row('Extra',c.xtra)}</tbody></table>`}
const chanInputs=ch=>[['c1','Firecom channel'],['c2','Fireground channel'],['c3','Command channel']].map(([k,l])=>`<div class="f"><label for="h_${k}">${l}</label><input type="text" id="h_${k}" maxlength="24" value="${esc(ch[k])}" autocomplete="off"></div>`).join('');
const readChans=r=>['c1','c2','c3'].forEach(k=>S.ch[k]=$('#h_'+k,r).value.trim());
function turnout(){S=newRun();const t=type(S.cfg.t),msg=turnoutText(S);
  open_('Turnout',`<p class="say">${esc(msg)}</p><button class="btn" id="pl">Play the message</button><h3 style="margin-top:18px">Firecall information</h3>${firecall(S)}
  <h3 style="margin-top:18px">What you know</h3><ul><li>${esc(t.occ)}</li><li>${esc(t.con)}</li><li>Building systems: ${t.sys.length?esc(t.sys.join(', ')):'none known'}</li><li>${S.cfg.time!=='night'?'Daytime.':['house','units','hrres','hotel','shop','care','carpark'].includes(t.id)?'Night. Expect people asleep.':'Night. Only a few people should be on site.'}</li></ul><button class="btn go wide" id="rsp">Respond</button>`,
  r=>{$('#pl',r).onclick=()=>speak(msg);$('#rsp',r).onclick=respond});
  dlg.addEventListener('close',function f(){dlg.removeEventListener('close',f);try{speechSynthesis.cancel()}catch{}if(!S?.live)S=null})}
function respond(){open_('Tell Firecom you are responding',`<div class="f"><label for="rt">Type of response</label><select id="rt"><option value="">Choose</option><option>Responding</option><option>Proceeding Code 30</option></select></div><h3>Confirm your radio channels</h3>${chanInputs(S.ch)}<button class="btn go wide" id="tx">Transmit</button><p class="sm" style="margin-top:12px">Say it out loud as you send it.</p>`,r=>{$('#tx',r).onclick=()=>{const v=$('#rt',r).value;if(!v)return toast('Choose the type of response');readChans(r);S.resp={v,ch:!!(S.ch.c1&&S.ch.c2)};log(`Firecom, Pump 1. ${v} to ${S.addr}.${S.ch.c2?` Fireground channel ${S.ch.c2}.`:''}`);enroute()}})}
function enroute(){const c=S.cfg,u=[c.src==='multi'?'Multiple calls received for this incident.':c.src==='afa'?'No further information from the alarm.':'Further calls coming in for this address.',c.mp==='random'?'Number of people inside is not confirmed.':c.mp?`${people(c.mp)} still reported missing.`:'Callers say everyone is out.'].join(' ');log('Firecom update: '+u);
  open_('On the way',`<p class="say">Pump 1 from Firecom. ${esc(u)}</p><button class="btn" id="pl">Play the message</button><h3 style="margin-top:18px">Think it through</h3><ul><li>Where is the water and how will you approach?</li><li>What will your team, driver and second pump do first?</li><li>What would make you upgrade straight away?</li></ul><button class="btn go wide" id="arr">Arrive on scene</button>`,r=>{$('#pl',r).onclick=()=>speak('Pump 1 from Firecom. '+u);$('#arr',r).onclick=()=>{log('Pump 1 on scene');S.live=true;dlg.close();go('scenario')}})}
function log(t,bad){S.log.unshift({t:S.t,x:t,bad:!!bad})}
const T=id=>TASKS.find(t=>t.id===id);
const doing=(id,f)=>S.teams.filter(x=>x.task===id&&x.st==='work'&&(f===undefined||x.f===f));
const onTask=id=>S.teams.some(x=>x.task===id);
const showing=()=>{const m=Math.max(0,...Object.values(S.fires));return m>=45?'Fire showing':m>=12?'Smoke showing':'Nothing showing'};
const interior=()=>S.teams.filter(x=>x.task&&T(x.task).ba&&x.task!=='standby');
function first(k){if(S.ev[k]===undefined)S.ev[k]=S.t}
function tick(d){S.t+=d;const t=type(S.cfg.t),m=d/60;
  S.teams.forEach(x=>{
    if(!x.arr&&S.t>=x.eta){x.arr=true;if(x.k==='ba'&&x.eta>0){log(`${x.c} arrived, Code 8. Waiting for a task`)}}
    if(x.rest>0){x.rest-=d;if(x.rest<=0){x.rest=0;log(`${x.c} ${x.n} rested and ready`)}}
    if(!x.task)return;const k=T(x.task);
    if(x.st==='go'){x.go-=d;if(x.go<=0){x.st='work';x.left=k.dur*60;
      if(['baeco','staging','standby','casualty','expo'].includes(k.id)){first(k.id);log(`${x.c} ${x.n}: ${k.n.toLowerCase()} in place`)}
      else if(k.id==='attack'||k.id==='external'){first(k.id);log(`${x.c} ${x.n}: water on the fire at ${lv(x.f)}`)}}}
    else if(k.dur&&k.dur<99){x.left-=d;if(x.left<=0)finish(x,k)}
    if(k.ba&&k.id!=='standby'&&x.task){x.air+=d;if(x.air>1080&&!x.warn){x.warn=true;log(`${x.c} ${x.n} low on air at ${lv(x.f)}. Relieve them`,true)}
      if(x.air>1440){S.ev.airbad=(S.ev.airbad||0)+1;log(`${x.c} ${x.n} low air alarm. Leaving the building`,true);free(x,600)}}});
  Object.entries(S.extras).forEach(([k,v])=>{if(v>0&&S.t>=v){S.extras[k]=-1;log(`${EXTRA[k]} arrived`+(k==='senior'?'. Ready for your briefing':''));if(k==='aerial')S.teams.push({id:'aer',c:'Aerial',n:'crew',k:'aer',eta:S.t,arr:true,task:null,air:0,rest:0})}});
  Object.entries(S.ag).forEach(([k,v])=>{if(v>0&&S.t>=v){S.ag[k]=-1;log(`${AGENCY[k]} on scene`);if(k==='power'){S.power=true}}});
  Object.keys(S.fires).map(Number).forEach(f=>{let v=S.fires[f],g=4*t.g*(t.sys.includes('Sprinklers')&&f>=0?.45:1)*(v>75?.5:1);
    const at=doing('attack',f),wet=f>=3?S.boost:(S.hyd||S.tank>0);if(at.length&&wet){g-=at.length*7+(at.length?1:0);if(!S.hyd)S.tank-=d}
    if(at.length&&!wet&&!S.dry){S.dry=true;log(`Attack crew at ${lv(f)} has no water. ${f>=3?'Building hydrants are not boosted':'Tank is empty'}`,true)}if(wet)S.dry=false;
    doing('external',f).forEach(x=>{const reach=x.k==='aer'?10:3;if(f>=0&&f<=reach&&(S.hyd||S.tank>0)){g-=5;if(!S.hyd)S.tank-=d*2}});
    v=Math.min(100,Math.max(0,v+g*m));if(v<=0){delete S.fires[f];log(`Fire out at ${lv(f)}`);return}S.fires[f]=v;
    S.smoke[f]=1;if(v>35&&f+1<S.cfg.n)S.smoke[f+1]=1;
    S.hot[f]=v>82?(S.hot[f]||0)+d:0;if(S.hot[f]>300&&f+1<S.cfg.n&&!S.fires[f+1]){const pro=doing('expo').length;if(!pro){S.fires[f+1]=22;S.hot[f]=0;log(`Fire has spread to ${lv(f+1)}`,true);S.ev.spread=(S.ev.spread||0)+1}else S.hot[f]=120}});
  S.cas.forEach(c=>{if(c.out===null)c.exp=(c.exp||0)+(S.fires[c.f]||0)*m});
  if(S.mode==='defensive'&&interior().length&&S.t-(S.modeT||0)>180){if(!S.ev.modebad){S.ev.modebad=1;log('Crews are still inside in defensive mode',true)}}
  const ls=S.msgs.filter(x=>x.k!=='req').at(-1);if(S.t>300&&S.t-(ls?ls.t:0)>1200&&!(S.nag>S.t-600)){S.nag=S.t;S.ev.late=(S.ev.late||0)+1;log('Firecom: requesting a situation report',true)}
  if(S.cfg.p>=4||S.level>=2){if(!S.extras.senior&&S.t>480&&!S.sen){S.sen=1;S.extras.senior=S.t+240}}
  S.inj.forEach(j=>{if(!j.on&&S.t>=j.at){j.on=true;j.t=S.t;const d=INJECTS.find(i=>i.id===j.id);log(`${d.who}: ${d.t}`,!!d.crit);if(navigator.vibrate)try{navigator.vibrate(80)}catch{}}});
  if(!S.ev.ctrl&&Math.max(0,...Object.values(S.fires))<12){first('ctrl');log('Crews report the fire is controlled')}
}
function finish(x,k){let done=600;
  if(k.id==='hydrant'){S.hyd=true;first('hyd');log(`${x.c} ${x.n}: hydrant supply secured`)}
  if(k.id==='boost'){S.boost=true;S.hyd=true;first('boost');log(`${x.c} ${x.n}: building hydrants boosted`)}
  if(k.id==='power'){S.power=true;log(`${x.c} ${x.n}: power and gas isolated`)}
  if(k.id==='panel'){S.panel=true;first('panel');const t=type(S.cfg.t);log(t.sys.includes('FIP')?`${x.c} ${x.n}: panel shows activation at ${lv(S.ff)}. ${S.cas.length?'People not accounted for on that floor':'Warden says the floor is clear'}`:`${x.c} ${x.n}: no fire panel. Occupants say it started in ${t.fire}, ${lv(S.ff)}`)}
  if(k.id==='evac'){S.evac=true;first('evac');const c=S.cas.filter(c=>c.f>S.ff&&c.f>=x.f&&c.out===null);c.forEach(c=>c.out=S.t);log(`${x.c} ${x.n}: floors above are clear or protected in place${c.length?`. ${people(c.length)} found and brought out`:''}`);allFound(c.length)}
  if(k.id==='vent'){delete S.smoke[x.f];first('vent');log(`${x.c} ${x.n}: ${lv(x.f)} ventilated`)}
  if(k.id==='search2'){S.ev['s2_'+x.f]=S.t;log(`${x.c} ${x.n}: secondary search complete at ${lv(x.f)}`)}
  if(k.id==='search'){S.ev['s1_'+x.f]=S.t;const c=S.cas.filter(c=>c.f===x.f&&c.out===null);c.forEach(c=>c.out=S.t);log(`${x.c} ${x.n}: primary search complete at ${lv(x.f)}. ${c.length?`${c.length} brought out and handed over for care${c.some(z=>z.exp>700)?', in a serious condition':''}`:'No one found'}`);allFound(c.length)}
  free(x,k.ba?300:0)}
function allFound(n){if(n&&S.cfg.mp!=='random'&&S.cas.every(c=>c.out!==null)){first('found');log(`All ${people(S.cas.length)} reported missing now accounted for`)}}
function free(x,rest){x.task=null;x.st=null;x.f=undefined;x.air=0;x.warn=false;x.rest=S.extras.bahaz===-1?Math.min(rest,240):rest}
function loop(){clearInterval(timer);last=performance.now();timer=setInterval(()=>{const n=performance.now(),dt=Math.min(2,(n-last)/1000);last=n;if(!S||S.done||!S.live||S.paused||(dlg.open&&S.cfg.mode==='practice'))return;let d=dt*S.cfg.spd;while(d>0){tick(Math.min(1,d));d-=1}
  if(tab==='scenario')paint();if(Math.floor(S.t)%5===0)store.set('run',S)},250)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.live&&!S.done){S.paused=true;store.set('run',S);if(tab==='scenario')paint()}});
const cache={};function put(id,h){const e=$('#'+id);if(e&&cache[id]!==h){const a=document.activeElement,k=e.contains(a)?a.dataset.k||a.dataset.f:null;e.innerHTML=h;cache[id]=h;if(k!=null)(e.querySelector(`[data-k="${k}"],[data-f="${k}"]`))?.focus({preventScroll:true})}}
function viewLive(){document.body.classList.add('live');for(const k in cache)delete cache[k];
  main.innerHTML=`<div class="stat" id="stat"><b id="clk" aria-label="Incident clock"></b><span id="st"></span><span id="ms"></span><button id="pz"></button></div><div id="al"></div><div class="board"><div id="bld"></div><div id="tm"></div><div id="log"></div></div><div class="acts"><button class="btn" id="aR">Radio</button><button class="btn" id="aG">GARS</button><button class="btn" id="aC">Command</button><button class="btn" id="aE">End</button></div>`;
  $('#pz').onclick=()=>{S.paused=!S.paused;paint()};$('#aR').onclick=radio;$('#aG').onclick=garsLive;$('#aC').onclick=command;$('#aE').onclick=()=>open_('End the exercise',`<p>${Object.keys(S.fires).length?'The fire is not out yet.':'The fire is out.'} ${S.ev.stop===undefined?'You have not sent a stop message.':''}</p><div class="row"><button class="btn go" id="y">End and review</button><button class="btn" id="nn">Keep going</button></div>`,r=>{$('#y',r).onclick=()=>{dlg.close();end()};$('#nn',r).onclick=()=>dlg.close()});
  main.onclick=e=>{const b=e.target.closest('[data-k]');if(b){b.dataset.k.startsWith('inj:')?answer(b.dataset.k.slice(4)):tasking(b.dataset.k);return}const f=e.target.closest('[data-f]');if(f&&S&&!S.done)floor(+f.dataset.f)};
  main.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('g[data-f]')){e.preventDefault();floor(+e.target.dataset.f)}};
  paint();loop()}
function teamState(x){if(!x.arr)return'Arrives in '+Math.max(1,Math.ceil((x.eta-S.t)/60))+' min';if(x.rest>0)return'Resting, '+Math.ceil(x.rest/60)+' min';if(!x.task)return'Ready for a task';const k=T(x.task),f=x.f!==undefined?', '+lv(x.f):'';return k.n+f+(x.st==='go'?', on the way':'')+(k.ba&&k.id!=='standby'?`, ${Math.max(0,Math.floor((1440-x.air)/60))} min air`:'')}
function paint(){if(!$('#clk'))return;$('#clk').textContent=mmss(S.t);
  put('st',`${ord(S.level)} alarm, ${S.pumps} pumps ${S.mode?`<span class="mode ${S.mode==='defensive'?'def':''}">${S.mode==='defensive'?'Defensive':'Offensive'}</span>`:''}`);put('pz',S.paused?'Resume':'Pause');{const f=S.cas.filter(c=>c.out!==null).length,n=S.cfg.mp;put('ms',(n==='random'?`${f} found`:n?`${f} of ${n} missing found`:'No one missing')+(S.ch?.c2?`, fireground ch ${esc(S.ch.c2)}`:''))}
  const op=S.inj.filter(j=>j.on&&j.a===undefined);put('al',op.slice(0,1).map(j=>{const d=INJECTS.find(i=>i.id===j.id);return`<button class="alert" data-k="inj:${j.id}">${esc(d.who)}: ${esc(d.t)} Tap to respond.${op.length>1?` ${op.length-1} more waiting.`:''}</button>`}).join('')+(S.msgs.length?'':'<button class="alert" data-k="inj:arr">Give Firecom your arrival message.</button>'));
  const fires={};Object.entries(S.fires).forEach(([k,v])=>fires[k]=Math.round(v/8)*8||1);
  put('bld',drawBuilding({n:S.cfg.n,base:type(S.cfg.t).base,ff:S.ff,fires,smoke:S.smoke,night:S.cfg.time==='night',house:S.cfg.t==='house',tap:true,teams:S.teams.filter(x=>x.task&&x.f!==undefined).map(x=>({f:x.f}))}));
  put('tm',`<h2>Teams</h2>`+S.teams.map(x=>{const rdy=x.arr&&!x.rest&&!x.task;return`<button class="team ${rdy?'free':x.task?'work':''} ${x.warn?'low':''}" data-k="${x.id}" ${!x.arr||x.rest>0?'disabled':''}><b>${x.c} ${x.n}</b>${esc(teamState(x))}</button>`}).join('')+Object.entries(S.extras).filter(([,v])=>v).map(([k,v])=>`<p class="sm">${EXTRA[k]}: ${v===-1?'on scene':'on the way'}</p>`).join(''));
  put('log',`<h2>Incident log</h2><ol>${S.log.slice(0,40).map(l=>`<li><time>${mmss(l.t)}</time><span class="${l.bad?'bad':''}">${esc(l.x)}</span></li>`).join('')}</ol>`)}
function floor(f){const q=S.fires[f],tm=S.teams.filter(x=>x.f===f&&x.task);open_(lv(f),`<p>${q?(q>70?'Well-developed fire.':'Fire on this floor.'):S.smoke[f]?'Smoke on this floor.':'No fire or smoke seen.'}</p><p>Primary search: ${S.ev['s1_'+f]!==undefined?'complete':'not done'}. Secondary search: ${S.ev['s2_'+f]!==undefined?'complete':'not done'}.</p>${tm.length?`<ul>${tm.map(x=>`<li>${x.c} ${x.n}: ${esc(teamState(x))}</li>`).join('')}</ul>`:'<p>No teams here.</p>'}<p class="sm">Tap a team to send it here.</p>`)}
function tasking(id){const x=S.teams.find(t=>t.id===id);if(!x||!x.arr||x.rest>0)return;let sel=null,fl=S.ff;
  const list=TASKS.filter(k=>k.who==='any'||k.who===x.k||(x.k==='ba'&&k.who==='out')).filter(k=>x.k!=='aer'||['external','expo'].includes(k.id));
  const t=type(S.cfg.t),opts=[];for(let i=S.cfg.n-1;i>=-(t.base||0);i--)opts.push(i);
  open_(`Task ${x.c} ${x.n}`,`${x.task?`<p>Now: ${esc(teamState(x))}.</p><button class="btn wide" id="wd">Withdraw this team</button><h3 style="margin-top:16px">Or give a new task</h3>`:''}<div class="f"><label for="tf">Floor</label><select id="tf">${opts.map(i=>`<option value="${i}" ${i===fl?'selected':''}>${lv(i)}${S.fires[i]?' (fire)':S.smoke[i]?' (smoke)':''}</option>`).join('')}</select></div>${list.map(k=>`<button class="opt" data-t="${k.id}"><b>${k.n}</b>${k.d}</button>`).join('')}`,
  r=>{if(x.task)$('#wd',r).onclick=()=>{const ba=T(x.task).ba&&x.task!=='standby';log(`${x.c} ${x.n} withdrawn`);free(x,ba?300:0);dlg.close();paint()};
    $$('[data-t]',r).forEach(b=>b.onclick=()=>{const k=T(b.dataset.t),f=+$('#tf',r).value,swap=x.task&&T(x.task).ba&&k.ba&&k.id!=='standby'&&x.task!=='standby',air=x.air;
      x.task=k.id;x.st='go';x.f=k.fl?f:undefined;x.air=swap?air:0;if(!swap)x.warn=false;x.go=k.fl&&k.ba?40+Math.abs(f)*(S.cfg.n>8?22:30):30;
      if(k.ba&&k.id!=='standby'){if(S.ev.firstin===undefined)S.ev.firstin=S.t}first('t_'+k.id);log(`${x.c} ${x.n} tasked: ${k.n.toLowerCase()}${k.fl?' at '+lv(f):''}`);dlg.close();paint()})})}
function answer(id){if(id==='arr')return message('arrival');const j=S.inj.find(i=>i.id===id),d=INJECTS.find(i=>i.id===id);if(!j||!d)return;const ord_=d.o.map((x,i)=>[rng(S.cfg.seed+i+id.length)(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  open_(d.who,`<p class="say">${esc(d.t)}</p><p>What do you do?</p>${ord_.map(i=>`<button class="opt" data-i="${i}">${esc(d.o[i])}</button>`).join('')}<div id="w"></div>`,r=>{$$('[data-i]',r).forEach(b=>b.onclick=()=>{if(j.a!==undefined)return;j.a=+b.dataset.i;j.ta=S.t;log(`Decision: ${d.o[j.a]}`);
    if(S.cfg.mode==='practice'){$$('[data-i]',r).forEach(z=>{if(+z.dataset.i===d.b)z.classList.add('right');else if(z===b)z.classList.add('wrong')});$('#w',r).innerHTML=`<p style="margin-top:12px"><b>${j.a===d.b?'Good call.':'There is a better option.'}</b> ${esc(d.w)}</p><button class="btn go wide" id="ok">Back to the incident</button>`;$('#ok',r).onclick=()=>dlg.close();$('#ok',r).focus()}else dlg.close();paint()})})}
/* radio */
function radio(){open_('Radio Firecom',[['arrival','Arrival message','First on scene, what you see'],['sitrep','Situation report','Conditions, actions and needs'],['under','Under control','The fire is contained and no longer spreading'],['stop','Stop message','No more resources needed'],['red','Red Red Red','Life-critical message, clears the channel']].map(([k,n,d])=>`<button class="opt" data-m="${k}"><b>${n}</b>${d}</button>`).join(''),r=>$$('[data-m]',r).forEach(b=>b.onclick=()=>message(b.dataset.m)))}
function message(k){const names={arrival:'Arrival message',sitrep:'Situation report',under:'Under control',stop:'Stop message',red:'Red Red Red'};
  const f=(id,l,h)=>`<div class="f"><label for="${id}">${l}</label>${h}</div>`,sel=(id,l,o)=>f(id,l,`<select id="${id}"><option value="">Choose</option>${o.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`),tx=(id,l,ph)=>f(id,l,`<textarea id="${id}" placeholder="${esc(ph)}"></textarea>`);
  let h='';if(k==='arrival')h=sel('m_t','Building',TYPES.map(t=>t.name))+f('m_n','Number of floors','<input id="m_n" type="number" min="1" max="80" inputmode="numeric">')+sel('m_s','What you can see',['Nothing showing','Smoke showing','Fire showing'])+sel('m_m','Mode of operation',['Offensive','Defensive'])+`<div class="f"><label><input type="checkbox" id="m_c" style="width:24px;height:24px;vertical-align:middle"> I have command</label></div>`+tx('m_x','What your crew is doing','For example: BA team to search and attack, driver to hydrant');
  else if(k==='sitrep')h=sel('m_s','Conditions now',['Fire growing','Fire holding','Fire reducing','Fire out'])+sel('m_m','Mode of operation',['Offensive','Defensive'])+sel('m_p','People',['All accounted for','People missing, search under way','Not yet known'])+tx('m_x','What crews are doing','Teams, floors and progress')+tx('m_r','What you need','Upgrade, other agencies, or nothing further');
  else if(k==='red')h='<p>A crew can break in with Red Red Red. Firecom then declares Code Red, and only Firecom can lift it.</p>'+tx('m_x','Your critical message','Who, where, what is needed');else h=tx('m_x','Add any detail','Searches, damping down, investigation');
  open_(names[k],(k!=='red'&&S.ch.c1?`<p class="sm">On Firecom channel ${esc(S.ch.c1)}</p>`:'')+h+`<button class="btn go wide" id="send">Transmit</button><p class="sm" style="margin-top:12px">Say it out loud as you send it. That is how you will be assessed.</p>`,r=>{$('#send',r).onclick=()=>{const v=i=>$('#'+i,r)?.value?.trim()||'',m={k,t:S.t,s:v('m_s'),mode:v('m_m'),x:v('m_x'),r:v('m_r'),p:v('m_p'),bt:v('m_t'),n:v('m_n'),cmd:!!$('#m_c',r)?.checked,truth:showing()};
    if((k==='arrival'&&(!m.bt||!m.n||!m.s))||(k==='sitrep'&&!m.s)){toast(k==='arrival'?'Add the building, floors and what you see':'Add the conditions now');return}
    S.msgs.push(m);if(m.mode){S.mode=m.mode.toLowerCase();S.modeT=S.t}if(m.cmd)first('cmd');if(k==='under')first('under');if(k==='stop')first('stop');if(k==='red')first('red');
    const s=k==='arrival'?`Firecom, Pump 1. Code 2, ${S.addr}. ${m.bt}, ${m.n} floors. ${m.s}. ${m.mode?m.mode+' mode. ':''}${m.cmd?'Pump 1 has command. ':''}${m.x}`:k==='sitrep'?`Firecom, situation report. ${m.s}. ${m.mode?m.mode+' mode. ':''}${m.p?m.p+'. ':''}${m.x} ${m.r}`:k==='red'?`Red Red Red. ${m.x}`:`Firecom, ${names[k].toLowerCase()}. ${m.x}`;
    log(s.trim());if(S.cfg.mode==='practice'&&k==='arrival'&&(m.s!==m.truth||+m.n!==S.cfg.n))toast(`Check that: ${m.s!==m.truth?m.truth.toLowerCase():S.cfg.n+' floors'}`);dlg.close();paint()}})}
function garsLive(){const G=gars();open_('Upgrade the response',`<p>You have ${S.pumps} pumps at a ${ord(S.level)} alarm. Numbers below are the total at the scene.</p>${G.filter(g=>g.n>S.level).map(g=>`<button class="opt" data-g="${g.n}"><b>${ord(g.n)} alarm</b>${Math.max(g.pumps,S.pumps)} pumps${g.ex.length?', '+g.ex.map(e=>EXTRA[e]).join(', ').toLowerCase().replace('ba/hazmat','BA/Hazmat'):''}</button>`).join('')||'<p>You are at the highest alarm.</p>'}<h3 style="margin-top:16px">Ask for one thing</h3>${['aerial','bahaz','sci'].filter(e=>!S.extras[e]).map(e=>`<button class="opt" data-e="${e}">${EXTRA[e]}</button>`).join('')}${Object.keys(AGENCY).filter(a=>!S.ag[a]).map(a=>`<button class="opt" data-a="${a}">${AGENCY[a]}</button>`).join('')}`,r=>{
  $$('[data-g]',r).forEach(b=>b.onclick=()=>{const g=G.find(z=>z.n==b.dataset.g);const free_=S.teams.filter(x=>x.arr&&!x.task).length;S.ups.push({t:S.t,n:g.n,free:free_});S.level=g.n;addPumps(S,g.pumps,Math.random);g.ex.forEach((e,i)=>{if(!S.extras[e])S.extras[e]=Math.round(S.t+480+i*60)});S.msgs.push({k:'req',t:S.t});log(`Firecom, make this a ${ord(g.n)} alarm`);dlg.close();paint()});
  $$('[data-e]',r).forEach(b=>b.onclick=()=>{S.extras[b.dataset.e]=S.t+540;S.msgs.push({k:'req',t:S.t});log(`Firecom, request ${EXTRA[b.dataset.e]}`);dlg.close();paint()});
  $$('[data-a]',r).forEach(b=>b.onclick=()=>{S.ag[b.dataset.a]=S.t+480;S.msgs.push({k:'req',t:S.t});log(`Firecom, request ${AGENCY[b.dataset.a]}`);dlg.close();paint()})})}
function command(){open_('Command',[['plan','Set objectives','Put your priorities in order'],['mode','Change mode of operation',S.mode?'Now '+S.mode:'Not stated yet'],['sec','Sectors',S.sectors.length?S.sectors.join(', '):'None set'],['safe','Safety officer',S.safety||'Not appointed'],['call','Firecall information','See the turnout details again'],['chan','Radio channels',[S.ch.c1,S.ch.c2,S.ch.c3].filter(Boolean).join(', ')||'None entered'],['par','Count all crews','Confirm every team is accounted for'],['brief','Brief the senior officer',S.extras.senior===-1?'Waiting for you':'Not on scene yet']].map(([k,n,d])=>`<button class="opt" data-c="${k}"><b>${n}</b>${esc(d)}</button>`).join(''),r=>$$('[data-c]',r).forEach(b=>b.onclick=()=>({plan,mode:modeD,sec,safe,par,brief,chan,call:()=>open_('Firecall information',firecall(S))})[b.dataset.c]()))}
function plan(){const O=['Rescue and protect life','Stop the fire spreading','Put the fire out','Protect property','Recover and hand over'];let p=[];const mix=[3,1,4,0,2];open_('Set objectives',`<p>Tap in priority order.</p>${mix.map(i=>`<button class="opt" data-o="${i}">${O[i]}</button>`).join('')}<div class="row"><button class="btn go" id="s">Save objectives</button><button class="btn" id="c">Clear</button></div>`,r=>{const u=()=>$$('[data-o]',r).forEach(b=>{const i=p.indexOf(+b.dataset.o);b.textContent=(i>=0?i+1+'. ':'')+O[b.dataset.o];b.setAttribute('aria-pressed',i>=0)});$$('[data-o]',r).forEach(b=>b.onclick=()=>{const i=+b.dataset.o;p=p.includes(i)?p.filter(x=>x!==i):[...p,i];u()});$('#c',r).onclick=()=>{p=[];u()};$('#s',r).onclick=()=>{if(p.length<3)return toast('Choose at least three');S.plan={t:S.t,p};log('Objectives set: '+p.map(i=>O[i].toLowerCase()).join(', '));dlg.close();paint()}})}
function modeD(){open_('Mode of operation',`<button class="opt" data-m="offensive"><b>Offensive</b>Crews work inside to reach people and the fire</button><button class="opt" data-m="defensive"><b>Defensive</b>Crews stay outside and protect what is not burning</button>`,r=>$$('[data-m]',r).forEach(b=>b.onclick=()=>{S.mode=b.dataset.m;S.modeT=S.t;log(`Mode of operation: ${S.mode}. All crews told`);dlg.close();paint()}))}
function sec(){const O=['Fire floor','Floors above','Lobby and fire panel','Outside','Water supply','Side A','Side B','Side C','Side D'];let p=[...S.sectors];open_('Sectors',`<p>Pick the sectors you want an officer to run.</p>${O.map(o=>`<button class="opt" data-o="${o}" aria-pressed="${p.includes(o)}">${o}</button>`).join('')}<button class="btn go wide" id="s">Save sectors</button>`,r=>{$$('[data-o]',r).forEach(b=>b.onclick=()=>{const o=b.dataset.o;p=p.includes(o)?p.filter(x=>x!==o):[...p,o];b.setAttribute('aria-pressed',p.includes(o))});$('#s',r).onclick=()=>{S.sectors=p;if(p.length)first('sectors');log(p.length?'Sectors: '+p.join(', '):'Sectors removed');dlg.close();paint()}})}
function safe(){const c=S.teams.filter(x=>x.k==='out'&&x.arr&&x.id!=='0o').map(x=>x.c+' officer');if(S.extras.senior===-1)c.push('Senior officer');open_('Safety officer',c.length?c.map(x=>`<button class="opt" data-o="${x}">${x}</button>`).join(''):'<p>No other officers have arrived yet.</p>',r=>$$('[data-o]',r).forEach(b=>b.onclick=()=>{S.safety=b.dataset.o;first('safety');log(`${S.safety} appointed safety officer`);dlg.close();paint()}))}
function chan(){open_('Radio channels',chanInputs(S.ch)+'<button class="btn go wide" id="s">Save and tell crews</button>',r=>$('#s',r).onclick=()=>{readChans(r);log('Channels confirmed: '+([['c1','Firecom'],['c2','fireground'],['c3','command']].filter(([k])=>S.ch[k]).map(([k,n])=>`${n} ${S.ch[k]}`).join(', ')||'none'));dlg.close();paint()})}
function par(){first('par');log(`All crews counted. ${interior().length} team${interior().length===1?'':'s'} inside, all accounted for`);dlg.close();paint()}
function brief(){if(S.extras.senior!==-1)return toast('No senior officer on scene yet');const O=['Situation','Mission','Execution','Administration and logistics','Command and communications','Safety'];open_('Brief the senior officer',`<p>Say your briefing out loud. Tick each part as you cover it.</p>${O.map((o,i)=>`<div class="tick"><input type="checkbox" id="b${i}"><label for="b${i}">${o}</label></div>`).join('')}<div class="row"><button class="btn go" id="s">Finish briefing</button></div>`,r=>$('#s',r).onclick=()=>{S.brief={t:S.t,n:$$('input:checked',r).length};log(`Senior officer briefed, ${S.brief.n} of 6 parts covered`);dlg.close();paint()})}

/* ---------- evidence for marking ---------- */
function evidence(s){const e=s.ev,t=type(s.cfg.t),am=s.msgs.find(m=>m.k==='arrival'),at=x=>x===undefined?null:mmss(x),R=(ok,x)=>({ok:!!ok,x}),reports=s.msgs.filter(m=>m.k!=='req'),sit=s.msgs.filter(m=>m.k==='sitrep');
  let gap=0,p=0;[...reports.map(m=>m.t),s.t].forEach(x=>{gap=Math.max(gap,x-p);p=x});
  const best=s.inj.filter(j=>j.on),good=best.filter(j=>j.a===INJECTS.find(i=>i.id===j.id).b).length,up=s.ups[0],outs=['baeco','standby'],hi=s.ff>=3;
  const ag=Object.keys(s.ag),sw=Object.keys(s.ev).filter(k=>k.startsWith('s2_')).length,ord1=s.plan&&s.plan.p[0]===0;
  const rel=(k)=>e[k]===undefined?R(0,'Not set up'):e.firstin===undefined?R(1,`In place at ${at(e[k])}`):R(e[k]-e.firstin<=(s.cfg.p>=4||k==='baeco'?180:420),`In place at ${at(e[k])}, first team in at ${at(e.firstin)}`);
  return{respond:s.resp?R(s.resp.ch,`${s.resp.v}. ${s.resp.ch?`Firecom ${s.ch.c1}, fireground ${s.ch.c2}`:'Firecom or fireground channel not entered'}`):R(0,'Not sent'),
  missing:s.cas.length?R(s.cas.every(c=>c.out!==null),`${s.cas.filter(c=>c.out!==null).length} of ${s.cas.length} found`):R(1,'No one was missing'),
  arrival:am?R(am.t<=120,`Sent at ${at(am.t)}`):R(0,'Not sent'),
  sizeup:am?R(am.bt===t.name&&+am.n===s.cfg.n&&am.s===am.truth,`Said ${am.bt.toLowerCase()}, ${am.n} floors, ${am.s.toLowerCase()}. Actual: ${s.cfg.n} floors, ${am.truth.toLowerCase()}`):R(0,'No arrival message'),
  command:R(e.cmd!==undefined,e.cmd!==undefined?`Stated at ${at(e.cmd)}`:'Not stated on air'),
  mode:s.mode?R(!e.modebad,`${s.mode==='defensive'?'Defensive':'Offensive'}${e.modebad?', but crews stayed inside':''}`):R(0,'Not stated'),
  plan:s.plan?R(ord1&&s.plan.t<=420,`Set at ${at(s.plan.t)}, life ${ord1?'first':'not first'}`):R(0,'No objectives set'),
  info:R(e.panel!==undefined,e.panel!==undefined?`Gathered by ${at(e.panel)}`:'No crew sent'),
  gars:up?R(up.free>0||up.t<=600,`${ord(up.n)} alarm at ${at(up.t)}, ${up.free} teams free then`):R(0,'No upgrade. Assessor to decide if one was needed'),
  agency:R(ag.includes('qas')&&ag.length>=2,ag.length?`Requested: ${ag.map(a=>AGENCY[a]).join(', ')}`:'None requested'),
  attack:R(e.attack!==undefined||e.external!==undefined,e.attack!==undefined?`Water on at ${at(e.attack)}`:e.external!==undefined?`External stream at ${at(e.external)}`:'No line on the fire'),
  water:R(hi?e.boost!==undefined:(e.hyd!==undefined||e.boost!==undefined),e.boost!==undefined?`Boosted at ${at(e.boost)}`:e.hyd!==undefined?`Hydrant at ${at(e.hyd)}${hi?', but upper floors were not boosted':''}`:'No continuous supply'),
  search:R(e['s1_'+s.ff]!==undefined,e['s1_'+s.ff]!==undefined?`Complete at ${at(e['s1_'+s.ff])}`:'Not completed'),
  above:s.ff+1>=s.cfg.n?R(1,'No floors above the fire'):R(e.evac!==undefined||e['s1_'+(s.ff+1)]!==undefined,e.evac!==undefined?`Cleared by ${at(e.evac)}`:e['s1_'+(s.ff+1)]!==undefined?'Floor above searched':'Not addressed'),
  baeco:rel('baeco'),standby:rel('standby'),air:R(!e.airbad,e.airbad?`${e.airbad} low air alarm${e.airbad>1?'s':''}`:'No team ran low enough to alarm'),
  sitrep:R(sit.length&&gap<=1200,`${sit.length} sent, longest gap ${mmss(gap)}`),
  injects:best.length?R(good/best.length>=.7,`${good} of ${best.length} best responses`):R(1,'None arose'),
  second:R(sw,sw?`${sw} floor${sw>1?'s':''} done`:'Not completed'),
  stop:R(e.under!==undefined&&e.stop!==undefined,`Under control: ${at(e.under)||'not sent'}. Stop: ${at(e.stop)||'not sent'}`),
  sectors:R(e.sectors!==undefined,s.sectors.length?s.sectors.join(', '):'None set'),
  span:R(s.sectors.length>=1&&s.sectors.length<=5,`${s.sectors.length} sectors, ${s.pumps} pumps`),
  safety:R(e.safety!==undefined,s.safety?`${s.safety} at ${at(e.safety)}`:'Not appointed'),
  staging:R(e.staging!==undefined,e.staging!==undefined?`In place at ${at(e.staging)}`:'Not set up'),
  handover:s.brief?R(s.brief.n>=5,`${s.brief.n} of 6 parts at ${at(s.brief.t)}`):R(0,'No briefing given')}}
function end(){S.done=true;clearInterval(timer);store.del('run');document.body.classList.remove('live');const ev=evidence(S),c=crits(S.cfg.p),tk={},E={};c.forEach(([,x,k])=>{if(k&&ev[k]){E[x]=ev[k];if(ev[k].ok)tk[x]=1}});
  const m=mk();mkSave({p:S.cfg.p>=4?4:3,tk,ev:E,nt:{},name:m.name||'',assr:m.assr||'',date:new Date().toLocaleDateString('en-CA'),sc:`${type(S.cfg.t).name}, ${S.cfg.n} floors, ${S.cfg.p} pumps`});
  const h=store.get('hist',[]);h.unshift({d:new Date().toLocaleDateString('en-AU'),n:`${type(S.cfg.t).name}, ${S.cfg.n} floors, ${S.cfg.p} pumps`,r:`${Object.keys(tk).length} of ${c.length} seen`});store.set('hist',h.slice(0,12));debrief()}
function debrief(){const s=S,t=type(s.cfg.t),out=s.cas.filter(c=>c.out!==null).length,ev=mk().ev||{},miss=crits(s.cfg.p).filter(([,x])=>ev[x]&&!ev[x].ok);
  main.onclick=null;main.onkeydown=null;main.innerHTML=`<h1>Exercise review</h1><p>${esc(t.name)}, ${s.cfg.n} floors, ${s.cfg.p} pump response. Ran for ${mmss(s.t)} and finished at a ${ord(s.level)} alarm.</p>
  <ul><li>Fire: ${Object.keys(s.fires).length?'still burning at '+Object.keys(s.fires).map(f=>lv(+f)).join(', '):'out'}${s.ev.spread?`. It spread ${s.ev.spread} time${s.ev.spread>1?'s':''}`:''}</li><li>${s.cas.length?`People: ${out} of ${s.cas.length} brought out`:'No one was inside'}</li></ul>
  <div class="row"><button class="btn go" id="tomark">Open the marking sheet</button><button class="btn" id="again">New scenario</button></div>
  <h2>Work on next</h2>${miss.length?`<ul>${miss.map(([,x])=>`<li><b>${esc(x)}.</b> ${esc(ev[x].x)}</li>`).join('')}</ul>`:'<p>The app saw evidence for every automatic check. Ask your assessor about the quality of your communication.</p>'}
  <h2>Decisions</h2>${s.inj.filter(j=>j.on).map(j=>{const d=INJECTS.find(i=>i.id===j.id);return`<details><summary>${esc(d.t)}</summary><div><p>You chose: ${j.a===undefined?'no response':esc(d.o[j.a])}</p>${j.a===d.b?'':`<p>Better: ${esc(d.o[d.b])}</p>`}<p>${esc(d.w)}</p></div></details>`}).join('')||'<p>None came up.</p>'}
  <h2>Timeline</h2><ol class="tl">${[...s.log].reverse().map(l=>`<li><time>${mmss(l.t)}</time><span class="${l.bad?'bad':''}">${esc(l.x)}</span></li>`).join('')}</ol>`;
  $('#tomark').onclick=()=>go('marking');$('#again').onclick=()=>{S=null;cfg.linked=false;go('scenario')};scrollTo(0,0)}

/* ---------- marking ---------- */
const mk=()=>store.get('mark',{p:3,tk:{},nt:{},ev:{}}),mkSave=m=>store.set('mark',m);
function viewMarking(){const m=mk(),c=crits(m.p),own=store.get('crit',null);let sec='';
  main.innerHTML=`<h1>Marking criteria</h1><p>Tick each item as you see it. Works for a scenario in this app or a live drill.</p><div class="note noprint"><p>${own?'Using the criteria loaded on this device.':esc(CRIT_DEFAULT.note)}</p><button class="btn" id="edit">${own?'Edit criteria':'Load the official criteria'}</button></div>
  <fieldset><legend>Response</legend>${seg('mp',[[3,'3 pumps'],[4,'4 pumps']],m.p)}</fieldset>
  <div class="two"><div class="f"><label for="nm">Candidate</label><input id="nm" type="text" value="${esc(m.name)}" autocomplete="off"></div><div class="f"><label for="as">Assessor</label><input id="as" type="text" value="${esc(m.assr)}" autocomplete="off"></div></div>${m.sc?`<p class="sm">Scenario: ${esc(m.sc)}. Items the app saw evidence for are already ticked. Check them and change any you disagree with.</p>`:''}
  <p class="lab" id="cnt" aria-live="polite"></p>
  ${c.map(([s,x],i)=>{const e=m.ev?.[x],h=s!==sec?`<h2 style="margin-top:22px">${esc(sec=s)}</h2>`:'';return h+`<div class="tick"><input type="checkbox" id="k${i}" data-x="${i}" ${m.tk[x]?'checked':''}><label for="k${i}">${esc(x)}</label>${e?`<p class="ev ${e.ok?'y':'n'}">${esc(e.x)}</p>`:''}</div>`}).join('')}
  <div class="f" style="margin-top:22px"><label class="lab" for="cm">Assessor comments</label><textarea id="cm" rows="5">${esc(m.cm)}</textarea></div>
  <div class="row"><button class="btn go" id="pr">Print or save as PDF</button><button class="btn" id="sh">Share result</button><button class="btn" id="cl">Clear sheet</button></div><p class="sm noprint">Names and marks stay on this device unless you share them.</p>`;
  const cnt=()=>$('#cnt').textContent=`${c.filter(([,x])=>m.tk[x]).length} of ${c.length} demonstrated`;cnt();
  $$('[data-x]').forEach(b=>b.onchange=()=>{const x=c[b.dataset.x][1];if(b.checked)m.tk[x]=1;else delete m.tk[x];mkSave(m);cnt()});
  $$('input[name=mp]').forEach(b=>b.onchange=()=>{m.p=+b.value;mkSave(m);viewMarking()});
  [['nm','name'],['as','assr'],['cm','cm']].forEach(([i,k])=>$('#'+i).oninput=e=>{m[k]=e.target.value;mkSave(m)});
  $('#pr').onclick=()=>print();$('#sh').onclick=()=>share('Marking sheet',`Structural command marking sheet, ${m.p} pumps\nCandidate: ${m.name||''}\nAssessor: ${m.assr||''}\n${m.sc||''}\n\n${c.map(([,x])=>(m.tk[x]?'[x] ':'[ ] ')+x).join('\n')}\n\nComments: ${m.cm||''}`);
  $('#cl').onclick=()=>open_('Clear this sheet','<p>This removes the ticks, names and comments.</p><div class="row"><button class="btn go" id="y">Clear sheet</button></div>',r=>$('#y',r).onclick=()=>{mkSave({p:m.p,tk:{},nt:{},ev:{}});dlg.close();viewMarking()});
  $('#edit').onclick=editCrit}
function editCrit(){const c=store.get('crit',null)||CRIT_DEFAULT,txt=a=>a.map(([s,x])=>`${s} | ${x}`).join('\n');
  open_('Load criteria',`<p>One item per line. Put the heading first, then a bar, then the item. This stays on your device.</p><div class="f"><label for="c3">3 pump sheet</label><textarea id="c3" rows="9">${esc(txt(c[3]))}</textarea></div><div class="f"><label for="c4">Extra items for the 4 pump sheet</label><textarea id="c4" rows="6">${esc(txt(c[4]))}</textarea></div><div class="row"><button class="btn go" id="s">Save criteria</button><button class="btn" id="d">Use the draft criteria</button></div>`,r=>{
  const all=[...CRIT_DEFAULT[3],...CRIT_DEFAULT[4]],p=t=>t.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const i=l.indexOf('|'),s=i>0?l.slice(0,i).trim():'Criteria',x=(i>0?l.slice(i+1):l).trim(),k=all.find(z=>z[1]===x);return k?[s,x,k[2]]:[s,x]});
  $('#s',r).onclick=()=>{const a=p($('#c3',r).value);if(!a.length)return toast('Add at least one item');store.set('crit',{3:a,4:p($('#c4',r).value)});dlg.close();viewMarking();toast('Criteria saved')};$('#d',r).onclick=()=>{store.del('crit');dlg.close();viewMarking()}})}

/* ---------- documents kept on the device ---------- */
const db=()=>new Promise((y,n)=>{const r=indexedDB.open('fireground',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const dbDo=async(m,f)=>{const d=await db();return new Promise((y,n)=>{const q=f(d.transaction('docs',m).objectStore('docs'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)}).finally(()=>d.close())};
async function docs(el,where,label){let L=[];try{L=(await dbDo('readonly',s=>s.getAll())).filter(d=>d.w===where)}catch{el.innerHTML='<p>This browser is not letting the app store documents. Turn off private browsing and try again.</p>';return}
  el.innerHTML=`${L.map(d=>d.file?`<div class="row" style="align-items:center"><button class="btn" data-o="${d.id}">Open ${esc(d.n)}</button><button class="btn" data-r="${d.id}" aria-label="Remove ${esc(d.n)}">Remove</button></div>`:`<details ${L.length===1?'open':''}><summary>${esc(d.n)}</summary><div><div class="doc">${esc(d.text)}</div><div class="row"><button class="btn" data-r="${d.id}">Remove</button></div></div></details>`).join('')}
  <div class="row"><label class="btn go">Add a PDF or photo<input type="file" accept="application/pdf,image/*" hidden></label><button class="btn" data-p>Paste text</button></div><p class="sm">${label} Documents stay on this device. People you share the app with will not see them.</p>`;
  const re=()=>docs(el,where,label);
  $('input[type=file]',el).onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>4e7)return toast('That file is over 40 MB');try{await dbDo('readwrite',s=>s.add({w:where,n:f.name,file:f}));re();toast('Document added')}catch{toast('Not enough space to save that file')}};
  $('[data-p]',el).onclick=()=>open_('Paste text',`<div class="f"><label for="dn">Title</label><input type="text" id="dn"></div><div class="f"><label for="dt">Text</label><textarea id="dt" rows="10"></textarea></div><button class="btn go wide" id="s">Save text</button>`,r=>$('#s',r).onclick=async()=>{const t=$('#dt',r).value.trim();if(!t)return toast('Paste some text first');try{await dbDo('readwrite',s=>s.add({w:where,n:$('#dn',r).value.trim()||'Untitled',text:t}));dlg.close();re()}catch{toast('Could not save that text')}});
  $$('[data-o]',el).forEach(b=>b.onclick=()=>{const d=L.find(x=>x.id==b.dataset.o),u=URL.createObjectURL(d.file),a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)});
  $$('[data-r]',el).forEach(b=>b.onclick=()=>open_('Remove document','<p>This deletes the app’s copy from this device.</p><button class="btn go wide" id="y">Remove document</button>',r=>$('#y',r).onclick=async()=>{await dbDo('readwrite',s=>s.delete(+b.dataset.r));dlg.close();re()}))}
function viewGuide(){main.innerHTML=`<h1>Operational Guide 13</h1><p>Keep the guide here so it is one tap away while you train.</p><div class="note"><p>No public copy of this guide was found, so it is not built in. Add your copy below. Use the current version from the QFD intranet.</p></div><div id="docs"></div>`;docs($('#docs'),'guide13','')}
function viewDoctrine(){main.innerHTML=`<h1>Doctrine</h1><p>Short notes for study. Each one shows where it came from. Current QFD doctrine always takes priority.</p><div class="f"><label for="q">Search doctrine</label><input id="q" type="text" autocomplete="off"></div><details id="gd"><summary>GARS alarm levels</summary><div id="gt"></div></details><div id="dl"></div><h2 style="margin-top:26px">Your QFD documents</h2><p>Most QFD doctrine is internal. Add the documents you are allowed to keep on your phone.</p><div id="docs"></div>`;
  const draw=()=>{const q=$('#q').value.toLowerCase(),L=DOCTRINE.filter(d=>(d.h+d.b.join(' ')).toLowerCase().includes(q));$('#gd').hidden=q&&!'gars greater alarm response system levels pumps upgrade'.includes(q);$('#dl').innerHTML=L.map(d=>`<details ${q?'open':''}><summary>${esc(d.h)}</summary><div><ul>${d.b.map(b=>`<li>${esc(b)}</li>`).join('')}</ul><p class="sm">Source: ${d.u?`<a href="${d.u}" target="_blank" rel="noopener">${esc(d.s)}</a>`:esc(d.s)}</p></div></details>`).join('')||($('#gd').hidden?'<p>Nothing matches. Try a shorter word.</p>':'')};draw();$('#q').oninput=draw;garsTable();docs($('#docs'),'doctrine','')}
function garsTable(){const G=gars();$('#gt').innerHTML=`<p>Greater Alarm Response System. Pump numbers are the total at the scene.</p><table><thead><tr><th>Alarm</th><th>Pumps</th><th>Also responding</th></tr></thead><tbody>${G.map(g=>`<tr><td>${ord(g.n)}</td><td>${g.pumps}</td><td>${g.ex.map(e=>EXTRA[e]).join(', ')||'None'}<br><span class="sm">${esc(g.src)}</span></td></tr>`).join('')}</tbody></table><p class="sm">Regions differ. Check these against your region’s GARS table and correct them here.</p><button class="btn" id="ge">Edit GARS levels</button>`;
  $('#ge').onclick=()=>open_('Edit GARS levels',G.filter(g=>g.n>1).map(g=>`<h3>${ord(g.n)} alarm</h3><div class="f"><label for="g${g.n}">Total pumps</label><input type="number" id="g${g.n}" min="2" max="10" value="${g.pumps}"></div><div class="f">${Object.keys(EXTRA).map(e=>`<label style="font-weight:400;padding:6px 0"><input type="checkbox" data-n="${g.n}" value="${e}" ${g.ex.includes(e)?'checked':''} style="width:24px;height:24px;vertical-align:middle"> ${EXTRA[e]}</label>`).join('')}</div>`).join('')+'<div class="row"><button class="btn go" id="s">Save levels</button><button class="btn" id="d">Reset</button></div>',r=>{
  $('#s',r).onclick=()=>{let prev=0,bad=false;const N=G.map(g=>{if(g.n===1)return g;const p=+$('#g'+g.n,r).value;if(!(p>=2&&p<=10&&p>=prev))bad=true;prev=p;const ex=$$(`[data-n="${g.n}"]:checked`,r).map(x=>x.value);return{...g,pumps:p,ex,src:p===g.pumps&&ex.join()===g.ex.join()?g.src:'Edited on this device'}});if(bad)return toast('Use 2 to 10 pumps, rising with each alarm');store.set('gars',N);dlg.close();garsTable()};$('#d',r).onclick=()=>{store.del('gars');dlg.close();garsTable()}})}
function viewAct(){main.innerHTML=`<h1>Fire Services Act 1990</h1><p>Read the full Act on the Queensland legislation website.</p><div class="row"><a class="btn go" href="${ACT_URL}" target="_blank" rel="noopener">Open the full Act</a><a class="btn" href="${ACT_PDF}" target="_blank" rel="noopener">PDF</a></div><div class="note"><p>Older notes may use different names and section numbers. The Act was called the Fire and Emergency Services Act 1990 until 2024, when many sections were renumbered.</p></div><div class="f"><label for="q">Search these summaries</label><input id="q" type="text" autocomplete="off"></div><div id="al2"></div><p class="sm" style="margin-top:12px">Plain-language summaries, not legal advice. ${ACT_VER}.</p><h2>Related law and sources</h2><ul>${LAWS.map(([n,d,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>. ${esc(d)}.</li>`).join('')}</ul>`;
  const draw=()=>{const q=$('#q').value.toLowerCase();$('#al2').innerHTML=ACT.map(([h,L])=>{const m=L.filter(x=>x.join(' ').toLowerCase().includes(q));return m.length?`<h2 style="margin-top:20px">${esc(h)}</h2>${m.map(([n,t,x])=>`<div class="sec"><b>${n}</b><div><h3>${esc(t)}</h3><p>${esc(x)}</p></div></div>`).join('')}`:''}).join('')||'<p>Nothing matches. Try the full Act.</p>'};draw();$('#q').oninput=draw}

/* ---------- navigation ---------- */
let tab='scenario';const V_={scenario:()=>S?.done?debrief():viewScenario(),doctrine:viewDoctrine,act:viewAct,guide13:viewGuide,marking:viewMarking};
function go(t){tab=V_[t]?t:'scenario';if(location.hash!=='#'+tab)history.pushState(null,'','#'+tab);render()}
function render(){document.body.classList.remove('live');main.onclick=null;main.onkeydown=null;$$('#nav button').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));V_[tab]();scrollTo(0,0)}
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.tab));
addEventListener('popstate',()=>{if(dlg.open)dlg.close();if(S&&S.live&&!S.done){S.paused=true;store.set('run',S)}const h=location.hash.slice(1);tab=V_[h]?h:'scenario';render()});
$('#shareBtn').onclick=()=>open_('Share the app',`<img class="qr" src="qr.png" alt="QR code that opens Fireground" width="240" height="240"><p>Scan this with a phone camera, or send the link. Anyone can use it without an account.</p><div class="row"><button class="btn go" id="s">Send the link</button><button class="btn" id="c">Copy the link</button></div><h3>Put it on your Home Screen</h3><p>iPhone: open the link in Safari, tap Share, then Add to Home Screen. Android: open it in Chrome, open the menu, then tap Add to Home screen. After the first visit it also works without reception.</p>`,r=>{$('#s',r).onclick=()=>share('Fireground','Structural command trainer',appURL());$('#c',r).onclick=()=>copy(appURL())});
fromLink();tab=V_[location.hash.slice(1)]?location.hash.slice(1):'scenario';render();
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
