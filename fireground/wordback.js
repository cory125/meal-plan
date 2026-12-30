/* Listening: one recording that runs from Start to Stop. Speech is turned into text as it goes, split into messages, and matched to the marking criteria. */
const SRec=window.SpeechRecognition||window.webkitSpeechRecognition,canAudio=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
const WBK={resp:'Response',crew:'Crew brief on the way',arrival:'Arrival message',imt:'IMT message',iap:'Incident action plan',hauleto:'HAULETO',sitrep:'Situation report',order:'Order to a crew',contact:'Checking on inside crews',ask:'On-site contact',brief:'SMEACS brief',under:'Under control',stop:'Stop message',red:'Red Red Red',post:'After the scenario',other:'Other'};
const PHQ=[['people','P',/how many|people|persons?|any ?one|anybody|missing|head ?count|occupants?|residents?/],['hazards','H',/hazard|dangerous|chemical|cylinder|flammable|solar|batter/],['access','A',/access|layout|stairs?|entry|entrance|doors?|way in|where is the fire|which (?:floor|unit|room)/],['gas','G',/\bgas\b/],['electricity','E',/electric|power|switchboard|main board/],['water','W',/water|hydrant|booster|sprinkler/]];

/* ---------- reading the words ---------- */
const N1={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19},N10={twenty:20,thirty:30,forty:40,fifty:50,sixty:60},ORD={first:'1st',second:'2nd',third:'3rd',fourth:'4th',fifth:'5th',sixth:'6th'};
function normWB(t){let s=' '+t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9.\s]/g,' ').replace(/\.(?!\d)/g,' . ')+' ';
  s=s.replace(/\bcode (to|too)\b/g,'code 2').replace(/\bcode won\b/g,'code 1').replace(/\bstor(y|ies|ey|eys)\b/g,'storey').replace(/\bsit ?(rep|wrap|reps)\b/g,'sitrep').replace(/\bfire ?(?:com|comm|coms|comms|come|calm)\b/g,'firecom').replace(/\b(?:bassed|best|bust|based|past) team\b/g,'bast team').replace(/\bb ?a ?e ?o\b|\bbayo\b/g,'baeo').replace(/\bsm(?:acks|eaks|eax|eacks|ex)\b/g,'smeacs').replace(/\bq a s\b/g,'qas').replace(/\bq p s\b/g,'qps').replace(/\bi a p\b/g,'iap').replace(/\bb a\b/g,'ba').replace(/\bf i u\b/g,'fiu').replace(/\btalk groups?\b/g,'tg').replace(/\bsingle (?=storey|level)/g,'1 ').replace(/\bdouble (?=storey)/g,'2 ').replace(/\bunaccounted\b/g,'not-accounted');
  s=s.replace(/\b(twenty|thirty|forty|fifty|sixty)(?: (one|two|three|four|five|six|seven|eight|nine))?\b/g,(_,a,b)=>N10[a]+(b?N1[b]:0)).replace(/\b[a-z]+\b/g,w=>w in N1?N1[w]:ORD[w]||w);
  return s.replace(/\s+/g,' ')}
const asked=(s,re)=>{const r=new RegExp(`(\\bno |\\bnot |\\bdont )?\\b(request|require|requesting|need|send|notify|contact|get|respond)\\b(?! no\\b)[^.]{0,90}?\\b(${re})\\b|\\b(${re})\\b[^.]{0,25}?\\b(not |no longer )?(required|requested|needed|to attend|to respond)\\b`,'g');return[...s.matchAll(r)].some(m=>!m[1]&&!m[5])};
const BT=[['carpark',/car ?park/],['build',/construction|building site/],['care',/aged care|nursing home|hospital/],['school',/school|classroom/],['factory',/factory|warehouse|industrial/],['hotel',/hotel|motel|hostel|backpacker/],['shop',/\bshops?\b|retail/],['hroff',/\boffices?\b/],['units',/\bunits?\b|apartment|\bflats?\b/],['house',/house|dwelling|residence|\bhome\b/]];
function readWB(text,c){const s=normWB(text),has=r=>r.test(s),p={s,codes:[...s.matchAll(/\bcode (\d+)\b/g)].map(m=>+m[1])};
  const n=s.match(/\b(\d+) (?:storey|floors|levels?)\b/);p.n=n?+n[1]:null;
  p.bt=(BT.find(([,r])=>r.test(s))||[])[0]||null;if(p.bt==='units'&&(p.n>=9||has(/high ?rise/)))p.bt='hrres';
  p.see=has(/nothing showing|nothing visible|no (?:signs?|sign of|visible)? ?(?:of )?(?:fire or smoke|smoke or fire)/)?'Nothing showing':has(/fire showing|flames?|well involved|well alight|fully involved|fire (?:is )?(?:issuing|visible|through)/)?'Fire showing':has(/smoke/)?'Smoke showing':has(/on fire|alight/)?'Fire showing':null;
  const loc=x=>{const m=x.match(/\bbasement(?: (?:level )?(\d+))?|\bground (?:floor|level)|\b(?:level|floor) (\d+)(?! (?:storey|floors|levels))\b|\b(\d+)(?:st|nd|rd|th) (?:floor|level|storey)\b/);return!m?null:/^basement/.test(m[0])?-(m[1]||1):/^ground/.test(m[0])?0:+(m[2]??m[3])};
  const f=s.search(/\b(fire|smoke|flames)\b/);p.loc=(f>=0?loc(s.slice(f)):null)??loc(s);
  p.mode=(s.match(/\b(offensive|defensive|marginal)\b/)||[])[1]||null;
  p.ic=has(/incident controll?er|incident commander|\bassum\w* (?:command|control)|i have (?:command|control)|taking (?:command|control)/);p.cp=has(/control point|command point|\bicp\b/);p.cpok=p.cp&&has(/upwind|clear view|clear of the/);p.cv=has(/control vehicle|command vehicle/);p.cl=(s.match(/control (?:location|name)(?: is| will be| to be)? ([a-z0-9 ]{3,40}?)(?= \.| control\b| (?:and|with|the)\b|$)/)||[])[1]?.trim()||null;p.cln=!!p.cl||has(/control location/);
  p.iap=has(/\biap\b|action plan|my plan|the plan is|priorit(?:y|ies)/);
  const R=[/\brescue\b|\bsearch/,/exposure/,/\bcontain|confin/,/extinguish|fire attack|suppress/,/overhaul/,/ventilat|salvage/];p.pri=R.map((r,i)=>[s.search(r),i]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  p.crews=has(/all crews|all personnel|all stations|fireground from|crews from/);
  p.haz=has(/hazard|\brisks?\b|danger|collapse|powerline|cylinder|asbestos|solar/);
  p.occ=has(/\b(persons?|people|occupants?|residents?|casualt\w+|missing|evacuated|accounted|not-accounted|everyone)\b/);
  p.act=has(/\b(teams?|crews?|lines?|hose|search\w*|attack\w*|committed|hydrant|working)\b/);
  p.area=has(/\b\d+ (?:by|x|times) \d+\b|square met|\bmet(?:re|er)s? (?:by|wide|long)|area (?:is|of) /);p.expo=has(/exposure|adjoining|next door|neighbour|adjacent|floors? above|above the fire/);p.use=!!p.bt||has(/residential|commercial|vacant|used (?:as|for)/);
  p.cond=has(/fire (?:is )?out|extinguished/)?'Fire out':has(/reducing|knocked down|knock down|decreas/)?'Fire reducing':has(/holding|contained|no change/)?'Fire holding':has(/growing|spreading|increas|extending|spread to/)?'Fire growing':null;
  const al=[...s.matchAll(/\b(\d)(?:st|nd|rd|th)? alarm\b/g)].map(m=>+m[1]);p.up=al.length&&has(/\bmake\b|upgrade|request|escalat|raise|go to|increase|require|need/)&&!has(/\b(?:no|not|dont) (?:need|require|upgrade|request)/)?Math.max(...al):0;
  p.ag=[['qas','ambulance|qas|paramedics?'],['qps','police|qps'],['power','energex|ergon|electricity (?:supplier|distributor|company|authority|provider)|electrical authority|power (?:company|authority|supplier)'],['gas','gas (?:supplier|company|authority|provider)'],['fiu','fiu|fire investigat(?:ion|or|ors)(?: unit)?'],['council','council|structural engineer']].filter(([,r])=>asked(s,r)).map(x=>x[0]);
  p.ex=[['rescue','rescue (?:appliance|truck|unit|pump)'],['aerial','aerial|ladder platform|telesquirt'],['bahaz','hazmat'],['sci','scientific(?: officer)?']].filter(([,r])=>asked(s,r)).map(x=>x[0]);
  p.zones=[['Hot zone',/hot zone|\bhot\b[^.]{0,20}\bwarm\b/],['Warm zone',/warm zone|\bwarm\b[^.]{0,25}\bzones?\b/],['Cold zone',/cold zone|\bcold\b[^.]{0,20}\bzones?\b/],['Structural collapse zone',/collapse zone/],['Scene secured and preserved',/scene[^.]{0,25}(?:secur|preserv)|preserv\w+[^.]{0,15}scene|cordon/]].filter(([,r])=>has(r)).map(x=>x[0]);
  p.par=has(/personnel accountability|\bpar\b|roll call/);p.stop=has(/stop message|send(?:ing)? (?:the |a )?stop|\bstop for\b|no further (?:assistance|resources|appliances|pumps)/);p.under=has(/under control/)&&!has(/not (?:yet |currently )?under control|bring\w* (?:it |the fire )?under control/);p.red=has(/red red red/);
  p.patt=has(/(?:left|right) hand|\blhs\b|\brhs\b|defined area/);p.can=has(/\bcan report|\blap report|conditions actions (?:and )?needs/);p.srep=has(/sitrep|situation report/);
  p.haul={Height:p.n!==null,Area:p.area,Usage:p.use,Location:p.loc!==null,Exposures:p.expo,'Taking action':p.act,Occupants:p.occ};
  p.sm={Situation:has(/situation|on arrival|we have|fire (?:on|in|at)/),Mission:has(/mission|\baim\b|objective|priorit/),Execution:has(/execution|crews? (?:is|are|have)|teams?|tasked/),Administration:has(/admin|logistic|staging|water supply|hydrant|resources/),Command:has(/command|communicat|channel|\btg\b|control point|sector/),Safety:has(/safety|hazard|\bbast\b|collapse|\brisk/)};
  const st=(c?.addr||'').toLowerCase().replace(/^[\d\s/a-z]*?\d+[a-z]?\s+/,'').replace(/[^a-z ]/g,'').split(' ')[0];p.addr=!!st&&st.length>2&&s.includes(' '+st);return p}
const LIVEK=['arrival','imt','iap','hauleto','sitrep','contact','ask','brief','under','stop','red'];
/* everything one message counts as. seen = an arrival message has already been heard */
function kindsWB(p,seen){const s=p.s,h=Object.values(p.haul).filter(Boolean).length,sm=Object.values(p.sm).filter(Boolean).length,F=/firecom/.test(s),K=[];
  if(p.red)K.push('red');if(p.stop)K.push('stop');if(p.under)K.push('under');
  if(!seen&&(p.codes.some(c=>c===1||c===2)||/\bon scene\b|\barriv/.test(s)&&p.see))K.push('arrival');
  if(/smeacs/.test(s)||sm>=5&&/mission|objective/.test(s))K.push('brief');
  if(p.ic&&(p.cp||p.cv||p.cln))K.push('imt');if(p.iap)K.push('iap');
  if(p.can||/\b(?:team|crew)s?\b[^.]{0,30}\b(?:status|progress|how are you|update|report)\b/.test(s)&&!F)K.push('contact');
  if(/hauleto/.test(s)||h>=5&&!K.includes('arrival')&&!K.includes('brief'))K.push('hauleto');
  if(p.srep||K.includes('hauleto')||F&&(p.cond||p.see)&&!K.includes('arrival'))K.push('sitrep');
  if(!F&&/\b(?:how many|is (?:there )?any ?one|is everyone|where (?:is|are) the|are you the|do you (?:know|have)|can you (?:tell|show)|whats? the)\b/.test(s)&&!/\bteam\b/.test(s))K.push('ask');
  if(!F&&!K.includes('ask')&&!K.includes('brief')&&/\b(?:teams?|crews?|pump \d|driver|you two|bast|baeo)\b[^.]{0,80}\b(?:search|attack|take|go|enter|establish|set up|isolate|locate|get|grab|protect|cover|connect|find|stand ?by|you are)\b/.test(s))K.push('order');
  return K.length?K:['other']}
const toWB=(p,K)=>{const F=/firecom/.test(p.s),C=p.crews||K.includes('order')||K.includes('contact');return K.includes('ask')?'P':F&&p.crews?'B':C&&!F?'C':'F'};

/* ---------- the audio sheet ---------- */
let AU=null;try{AU=JSON.parse(localStorage.getItem('fg-aud'))}catch{}if(AU&&(!AU.id||!AU.wb?.every(v=>v.ks)))AU=null;
const saveAU=()=>AU&&store.set('aud',AU);
const recsAll=async()=>{try{return(await dbDo('readonly',s=>s.getAll())).filter(d=>d.w==='rec')}catch{return[]}};
async function dropRecs(keep){for(const r of await recsAll())if(r.run!==keep)await dbDo('readwrite',s=>s.delete(r.id)).catch(()=>{})}
function newAU(){AU={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:new Date().toLocaleDateString('en-AU'),wb:[],man:{},parts:[],len:0,ctx:null,cfg:{...cfg}};dropRecs(AU.id);saveAU()}
const snapS=s=>JSON.parse(JSON.stringify({cfg:s.cfg,addr:s.addr,ff:s.ff,cas:s.cas,inj:s.inj,ev:s.ev,extras:s.extras,en:s.en,t:s.t,done:true}));
const mine=()=>S&&AU&&S.aid===AU.id;
function ctxOf(a){if(S&&S.aid===a.id)return S;if(a.ctx)return a.ctx;const c=a.cfg;return{drill:1,cfg:c,addr:c.addr,ff:c.ff==='random'?null:+c.ff,cas:Array.from({length:c.mp==='random'?0:c.mp},()=>({out:null})),inj:[],ev:{},extras:{},en:null,t:a.len,done:!LS}}

/* ---------- listening ---------- */
const PART=60;let LS=null,deaf=false;
const wbMode=()=>{const m=store.get('wbm',null);return m==='type'?null:m};
function modeUI(done){const O=[['both','Audio and text'],['text','Text only'],['audio','Audio only']].filter(([v])=>v==='audio'?canAudio:SRec&&(v==='text'||canAudio));
  if(!O.length)return open_('Listening','<p>This browser cannot use the microphone. Try Safari on iPhone, or Chrome on Android or a computer.</p>');
  open_('Before you start',`<ul><li>It keeps recording until you tap <b>Stop</b>. Tell everyone nearby.</li><li>It cannot tell voices apart, so words from anyone close by can count.</li><li>Do not say real names or real incident details.</li><li>Recordings and text stay on this device.</li>${SRec?'<li>To turn speech into text, this browser may send the sound to its own speech service, such as Apple or Google.</li>':'<li>This browser cannot turn speech into text, so it can record but not mark for you.</li>'}</ul>${seg('wbm',O,wbMode()||O[0][0])}<p class="sm" style="margin-top:8px">Marking needs text. Audio only keeps the sound, and you mark every item yourself.</p><button type="button" class="btn go wide" id="ok" style="margin-top:8px">Start listening</button>`,r=>$('#ok',r).onclick=()=>{store.set('wbm',pick(r,'wbm')||O[0][0]);if(!preLive())dlg.close();done()})}
const preLive=()=>S&&!S.live&&!S.done;
function startListening(){if(LS)return;const go_=()=>{const live=S&&!S.done;
    if(live){if(!mine()){newAU();S.aid=AU.id}listen_();if(preLive())showTurnout();return}
    if(AU&&(AU.wb.length||AU.parts.length))return open_('Start listening',`<p>There is already an audio sheet${AU.ctx?' from your last scenario':''}.</p><button class="opt" id="co"><b>Carry on with it</b>${AU.ctx?'For example, for the questions after the scenario':'Adds to what has been heard so far'}</button><button class="opt" id="ne"><b>Start a new sheet</b>Deletes the old one and its recordings</button>`,r=>{$('#co',r).onclick=()=>{dlg.close();listen_()};$('#ne',r).onclick=()=>{dlg.close();newAU();listen_()}});
    newAU();listen_()};
  modeOK()?go_():modeUI(go_)}
const modeOK=()=>{const m=wbMode();return m&&(m==='audio'?canAudio:SRec&&(m==='text'||canAudio))};
async function listen_(){const m=wbMode(),L=LS={m,t0:Date.now(),base:AU.len,F:[],utt:null,inter:'',openT:null,msg:'',got:false,stream:null,mr:null,sr:null,wake:null,iv:0,err:''};
  if(m!=='text'){try{L.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){LS=null;listenUI();const x=e.name==='NotAllowedError'?'The microphone is blocked. Allow it for this site in your browser settings, then try again.':'No microphone was found.';if(preLive()){showTurnout();return toast(x)}return open_('Microphone',`<p>${x}</p>`)}
    if(LS!==L){L.stream.getTracks().forEach(t=>t.stop());return}if(!startPart(L)){L.stream.getTracks().forEach(t=>t.stop());LS=null;listenUI();return toast('This browser could not start recording')}}
  if(m!=='audio')hear(L);try{L.wake=await navigator.wakeLock?.request('screen')}catch{}
  L.iv=setInterval(()=>{if(LS!==L)return;AU.len=now_();if(L.mr&&(Date.now()-L.pt)/1000>=PART)startPart(L);closeOld(L);
    if(m==='both'&&!L.got&&!L.msg&&Date.now()-L.t0>40000)L.msg='The audio is recording, but no words are coming through. Some phones cannot do both at once.';listenUI(true)},500);listenUI()}
const now_=()=>LS?LS.base+(Date.now()-LS.t0)/1000:AU?.len||0;
/* audio is kept in one minute pieces, so a crash loses little and any message can be played */
function startPart(L){endPart(L);const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(x=>MediaRecorder.isTypeSupported?.(x));try{const mr=new MediaRecorder(L.stream,{...(mt?{mimeType:mt}:{}),audioBitsPerSecond:32000}),ch=[],id=AU.id,a=now_();mr.ondataavailable=e=>e.data.size&&ch.push(e.data);mr.onstop=()=>{if(!ch.length||AU?.id!==id){L.done?.();return}const b=new Blob(ch,{type:(mr.mimeType||'audio/mp4').split(';')[0]}),rid=id+'-'+Math.round(a*10);dbDo('readwrite',s=>s.add({w:'rec',rid,run:id,file:b})).then(()=>{if(AU?.id===id){AU.parts.push({rid,a});saveAU()}}).catch(()=>{L.msg='This device is out of space for audio. Text is still being kept.'}).finally(()=>L.done?.())};mr.start();L.mr=mr;L.pt=Date.now();return true}catch{return false}}
function endPart(L){if(L.mr&&L.mr.state!=='inactive')try{L.mr.stop()}catch{}L.mr=null}
/* speech to text, restarted whenever the browser ends it */
function hear(L){if(LS!==L||deaf)return;let F=[],fail=false;const sr=L.sr=new SRec();sr.lang='en-AU';sr.continuous=true;sr.interimResults=true;
  sr.onresult=e=>{if(LS!==L||deaf||L.sr!==sr)return;L.openT??=now_();let inter='';const N=[];for(const r of e.results){const x=r[0].transcript.trim();if(!x)continue;if(r.isFinal){const l=N.at(-1);/* Android repeats earlier words in each result */if(l&&x.toLowerCase().startsWith(l.toLowerCase()))N[N.length-1]=x;else N.push(x)}else inter+=' '+x}
    L.inter=inter.trim();const old=F.join(' '),all=N.join(' ');if(all.length>old.length){L.got=true;L.msg='';add(L,all.toLowerCase().startsWith(old.toLowerCase())?all.slice(old.length).trim():N.at(-1),L.openT);L.openT=L.inter?now_():null}F=N;L.lastT=Date.now();listenUI(true)};
  sr.onerror=e=>{if(['not-allowed','service-not-allowed'].includes(e.error)){fail=true;L.msg=L.stream?'Speech to text is blocked here, so only the audio is being kept. On iPhone, open the app in Safari instead of from the Home Screen.':'Speech to text is blocked here. On iPhone, open the app in Safari instead of from the Home Screen, or choose Audio only.'}else if(e.error==='network')L.msg='Speech to text needs a connection. It will carry on when you are back online.';else if(e.error==='audio-capture'&&L.stream)L.msg='The audio is recording, but this phone will not turn it into text at the same time.'};
  sr.onend=()=>{if(L.sr!==sr)return;if(L.inter&&LS===L&&!deaf)add(L,L.inter,L.openT??now_());L.inter='';L.openT=null;L.sr=null;if(LS===L&&!fail&&!deaf)setTimeout(()=>{if(LS===L&&!L.sr)hear(L)},L.msg?2500:200)};
  try{sr.start()}catch{L.sr=null;setTimeout(()=>{if(LS===L&&!L.sr)hear(L)},1500)}}
/* the app's own voice must not be marked */
function hush(on){deaf=on;if(!LS)return;if(on){const s=LS.sr;LS.sr=null;LS.inter='';LS.openT=null;try{s?.abort()}catch{}}else if(LS.m!=='audio'&&!LS.sr)hear(LS)}
const phase=()=>mine()?(S.done?'post':S.live?'live':S.resp?'crew':'resp'):AU.ctx?'post':'drill';
/* words join into one message until there is a pause */
function add(L,x,a){if(!x)return;const ph=phase(),nw=/^(?:fire ?com|all crews|ba team|pump \w+ from)/i.test(x);if(L.utt&&(L.utt.ph!==ph||nw||L.utt.x.split(' ').length>90))closeU(L);if(L.utt){L.utt.x+=' '+x}else L.utt={a,x,ph,t:S&&mine()?S.t:0,truth:mine()&&S.live?showing():''};L.utt.z=now_();L.uT=Date.now();fillForm(L.utt.x)}
function closeOld(L){if(L.utt&&!L.inter&&Date.now()-L.uT>3500)closeU(L)}
function closeU(L){const u=L.utt;L.utt=null;if(!u)return;heard(u)}
function classify(v){const p=readWB(v.x,ctxOf(AU)),i=AU.wb.indexOf(v),B=i<0?AU.wb:AU.wb.slice(0,i),seen=B.some(o=>o.ks.includes('arrival'));let K=kindsWB(p,seen);
  if(v.ph==='post')K=['post'];else if(v.ph==='resp'||v.ph==='crew')K=[v.ph];else if(v.ph==='drill'&&!K.some(k=>LIVEK.includes(k))&&!B.some(o=>o.ks.some(k=>LIVEK.includes(k))))K=[/respond|proceed/.test(p.s)?'resp':'crew'];
  v.ks=K;v.to=v.ph==='crew'?'C':toWB(p,K);return p}
function heard(u){const v={a:Math.round(u.a*10)/10,z:Math.round(u.z*10)/10,t:u.t,x:u.x,ph:u.ph,truth:u.truth};const p=classify(v);AU.wb.push(v);if(u.ph==='live'&&mine()&&!S.done)actOn(v,p);AU.len=now_();saveAU();listenUI(true,true)}
async function stopListening(){const L=LS;if(!L)return;const s=L.sr;if(s){await new Promise(y=>{const o=s.onend;s.onend=()=>{o();y()};setTimeout(y,1500);try{s.stop()}catch{y()}})}if(LS!==L)return;if(L.inter)add(L,L.inter,L.openT??now_());closeU(L);AU.len=now_();const w=L.mr&&new Promise(y=>{L.done=y;setTimeout(y,2500)});endPart(L);clearInterval(L.iv);LS=null;deaf=false;try{L.wake?.release()}catch{}await w;L.stream?.getTracks().forEach(t=>t.stop());saveAU();listenUI(false,true);toast('Stopped listening')}
document.addEventListener('visibilitychange',async()=>{const L=LS;if(!L)return;if(document.hidden){if(L.stream&&L.mr)startPart(L);saveAU();return}try{L.wake=await navigator.wakeLock?.request('screen')}catch{}if(L.stream&&L.stream.getTracks().some(t=>t.readyState==='ended')){try{L.stream=await navigator.mediaDevices.getUserMedia({audio:true});startPart(L)}catch{L.msg='The phone stopped the recording while the app was in the background. Tap Stop, then start again.'}}if(L.m!=='audio'&&!L.sr)hear(L)});
/* shows the state wherever you are in the app */
function listenUI(quick,fresh){const on=!!LS,tm=on?mmss(now_()):'';const h=$('#lis');h.hidden=!on;h.textContent=on?`Listening ${tm}`:'';const w=$('#aW');if(w){w.textContent=on?`Listening ${tm}. Stop`:'Start listening';w.classList.toggle('on',on)}
  const n=$('#aA');if(n&&(fresh||!quick||!n.textContent))n.textContent=S.cfg.mode==='assess'||!AU||!mine()?'Audio':`Audio: ${Object.values(audioMarks(S,AU.wb)).filter(r=>r.st==='met').length} met`;
  if(tab==='audio'&&!route){if(!quick||!!$('#lt')!==on)return viewAudio();if($('#lt')){$('#lt').textContent=tm;$('#lw').textContent=[LS.utt?.x,LS.inter].filter(Boolean).join(' ').slice(-220)||(LS.m==='audio'?'Audio only. Nothing will be marked for you.':deaf?'Waiting for the app to finish speaking':'Listening for speech');$('#lm').hidden=!LS.msg;$('#lm').firstElementChild.textContent=LS.msg}if(fresh)audFresh?.()}}
/* fills the response and crew brief forms from what was said */
function fillForm(x){if(!dlg.open)return;const s=normWB(x);if($('#rt',dlg)){if(/proceeding|code 30/.test(s))$('#rt',dlg).value='Proceeding Code 30';else if(/respond/.test(s))$('#rt',dlg).value='Responding';[['c1',/\b(?:inc\w*|firecom) (?:tg|channel) (?:is )?([a-z]* ?\d+)/],['c2',/\b(?:tac\w*|fireground) (?:tg|channel) (?:is )?([a-z]* ?\d+)/],['c3',/\bcommand (?:tg|channel) (?:is )?([a-z]* ?\d+)/]].forEach(([k,q])=>{const m=s.match(q);if(m)$('#h_'+k,dlg).value=m[1].trim().toUpperCase()})}
  if($('#cb0',dlg))[/hazard|collapse|asbestos|solar|powerline|gas\b/,/\bppe\b|breathing apparatus|\bba\b|level (?:1|2) (?:ensemble|kit)|gloves|helmet/,/\biap\b|\bplan\b|priorit|offensive|defensive/,/\bbast\b|safety team|\brole|(?:you are|youre|youll be) (?:the |on )?(?:ba|driver|pump|first aid)|pump operator/,/\bsearch|\bhydrant|\bline\b|\battack|\btask/].forEach((q,i)=>{if(q.test(s))$('#cb'+i,dlg).checked=true})}
/* messages heard during a scenario also happen in the scenario */
function actOn(v,p){const K=v.ks,to=v.to,t=v.t,c=S.cfg,x=v.x,F=/firecom/.test(p.s),has=k=>K.includes(k),push=(k,o={})=>S.msgs.push({k,t,...o}),at=k=>{S.ev[k]??=t};log(`Heard: ${x}`);if(K[0]==='other'&&!p.ag.length&&!p.up&&!p.zones.length&&!p.par)return paintIf();
  if(p.mode&&/mode|strategy|\bgo(?:ing)?\b|attack/.test(p.s)){S.mode=p.mode;S.modeT=S.t}if(p.ic)at('cmd');
  if(has('arrival')&&!S.msgs.some(m=>m.k==='arrival'))push('arrival',{code:p.codes.includes(2)?'Code 2':p.codes.includes(1)?'Code 1':'No code',bt:p.bt?type(p.bt).name:'',n:p.n??'no number of',s:p.see||'Nothing stated',mode:p.mode||'',x,cmd:p.ic,c20:p.codes.includes(20),c99:p.codes.includes(99),truth:v.truth});
  if(has('imt')){push('imt');at('imt')}if(p.cp)S.cp=p.cpok?'1':S.cp||'said';if(p.cl)S.cn=p.cl;
  if(has('iap')){if(p.pri.length>=3){S.plan0??={t,p:p.pri};S.plan={t,p:p.pri}}if(to!=='C')push('iapF');if(to!=='F')push('iapC')}
  if(has('sitrep')&&to!=='C'){push('sitrep',{s:p.cond||p.see||''});const n=Object.values(p.haul).filter(Boolean).length;if(has('hauleto')&&n>=3){const h={n,ok:p.n===c.n&&p.loc===S.ff,t};if(!S.hau||n>S.hau.n||(h.ok&&!S.hau.ok))S.hau=h}}
  if(has('contact'))push('contact');if(has('brief')&&S.extras.senior===-1&&!S.brief)S.brief={t:S.t,n:Object.values(p.sm).filter(Boolean).length};
  ['under','stop','red'].forEach(k=>{if(has(k)){push(k);at(k)}});if(p.par)at('par');if(p.zones.length)S.zones=[...new Set([...(S.zones||[]),...p.zones])];
  if(has('ask')){const A=S.asked??=[];PHQ.forEach(([,z,q])=>{if(q.test(p.s)&&!A.includes(z)){A.push(z);if(z==='P'){S.know=true;at('people')}}});at('contact');toast('The contact has answered. See Size up')}
  if(to!=='C'){p.ag.forEach(a=>{if(!S.ag[a]){S.ag[a]=S.t+480;push('req')}});p.ex.forEach(e=>{if(!S.extras[e]){S.extras[e]=S.t+540;push('req')}})}
  if(p.up>S.level&&(F||/\bmake (?:this|it|that)\b|upgrade/.test(p.s))){const g=gars().find(g=>g.n===p.up);if(g)upgrade(g)}
  store.set('run',S);paintIf()}
const paintIf=()=>{if(tab==='scenario'&&!route&&S?.live&&!S.done)paint()};

/* ---------- playback ---------- */
async function playRec(v,at){if(LS)return toast('Stop listening first, or the microphone will hear the playback');const P=[...AU.parts].sort((a,b)=>a.a-b.a);let i=P.findLastIndex(p=>p.a<=v.a+.05);if(i<0)i=0;const R=await recsAll(),next=(el,j,from)=>{const r=R.find(x=>x.rid===P[j]?.rid);if(!r)return toast('That audio is no longer on this device');el.src=URL.createObjectURL(r.file);el.onloadedmetadata=()=>{if(from>0)try{el.currentTime=from}catch{}el.play().catch(()=>{})};el.ontimeupdate=()=>{if(P[j].a+el.currentTime>v.z+1.5){el.pause();el.ontimeupdate=null}};el.onended=()=>{if(P[j+1]&&P[j+1].a<v.z)next(el,j+1,0)}};
  if(!P.length||!R.length)return toast('There is no audio for this');const el=document.createElement('audio');el.controls=true;el.style.width='100%';at.replaceWith(el);next(el,i,Math.max(0,v.a-P[i].a-1.5))}
const wirePlay=r=>$$('[data-play]',r).forEach(b=>b.onclick=()=>playRec(AU.wb[+b.dataset.play],b));
const saidHTML=(v,i,edit)=>`<p class="sm wbq">${mmss(v.ph==='drill'?v.a:v.t)}, ${esc(v.ks.map(k=>WBK[k]).join(' and '))}: “${esc(v.x)}”${v.ed?' (words changed)':''}</p><div class="row noprint" style="margin:4px 0">${AU.parts.length&&!LS&&!v.ty?`<button type="button" class="btn" data-play="${i}">Play</button>`:''}${edit?`<button type="button" class="btn" data-fix="${i}">Fix words</button>`:''}</div>`;
function fixWords(i){const v=AU.wb[i];open_('Fix words',`<div class="f"><label for="fx">What was said</label><textarea id="fx" rows="5" maxlength="2000">${esc(v.x)}</textarea></div><button class="btn go wide" id="y">Save and mark again</button><button class="btn wide" id="n" style="margin-top:8px">Delete this message</button>`,r=>{const re=()=>{AU.wb.forEach(classify);saveAU();dlg.close();viewAudio()};$('#y',r).onclick=()=>{const x=$('#fx',r).value.trim();if(!x)return toast('Add the words, or delete the message');if(x!==v.x){v.x=x;v.ed=true}re()};$('#n',r).onclick=()=>{AU.wb.splice(i,1);re()}})}
