// A page that reads any text aloud in a narrator voice. The voices run on DeepInfra (Qwen3-TTS);
// the key, the texts and the finished audio stay in this browser.
const API='https://api.deepinfra.com/v1',MODEL='Qwen/Qwen3-TTS',DESIGN='Qwen/Qwen3-TTS-VoiceDesign';
const PRICE=20/1e6;   // dollars per character, both models
const MAX=450;        // characters sent at a time: short enough to start quickly
const AHEAD=3;        // passages made ahead of the one playing
const SAMPLE='The airlock groaned, and for a moment nobody moved. Forty years I\'d been fixing machines that other people broke, and I had never once heard metal make a sound like that. "Well," I said, "that\'s probably not good."';
const $=s=>document.querySelector(s);
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('nar-'+k))??d}catch{return d}};
const keep=(k,v)=>localStorage.setItem('nar-'+k,JSON.stringify(v));
const money=n=>n<.01?'under 1 cent':n<1?`about ${Math.round(n*100)} cents`:`about $${n.toFixed(2)}`;
let toastT;const toast=t=>{$('#toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').textContent='',7000)};

/* ---------- storage ---------- */
const db=new Promise((res,rej)=>{const r=indexedDB.open('narrator',1);r.onupgradeneeded=()=>{r.result.createObjectStore('items',{keyPath:'id'});r.result.createObjectStore('audio')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(s,mode,f)=>{const d=await db;return new Promise((res,rej)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error||new Error('This device is out of storage space.'))})};
const saveItem=i=>tx('items','readwrite',s=>s.put(i));

/* ---------- voices ---------- */
// id: our own name for the voice; vid: DeepInfra's id for it, made the first time a key is used
let voices=load('voices',[{id:'v3',name:'Voice 3',desc:'Deep, warm storyteller',file:'voice3.wav'}]);
let voiceId=load('voice','v3');
const voice=()=>voices.find(v=>v.id===voiceId)||voices[0];

async function call(path,opt){
 const key=load('key','');if(!key){showSetup();throw new Error('Add your DeepInfra key first.')}
 for(let n=0;;n++){
  let r;
  try{r=await fetch(API+path,{method:'POST',...opt,headers:{...opt.headers,Authorization:'Bearer '+key}})}
  catch{throw new Error('Could not reach the voice service. Check your connection and try again.')}
  if(r.ok)return r;
  if((r.status===429||r.status>=500)&&n<2){await new Promise(f=>setTimeout(f,1500*(n+1)));continue}
  if(r.status===401||r.status===403)throw new Error('DeepInfra did not accept your key. Check it in Settings.');
  if(r.status===402)throw new Error('Your DeepInfra account needs more credit.');
  let d='';try{const j=await r.json();d=j.error||j.detail;if(typeof d!=='string')d=d?.error||JSON.stringify(d)}catch{}
  throw new Error('The voice service returned an error ('+r.status+'). '+String(d||'').slice(0,160));
 }
}
// the service answers with audio, or with JSON holding the audio in base64
async function audioOf(r){
 if(!/json/.test(r.headers.get('content-type')||''))return r.blob();
 const a=(await r.json()).audio;if(!a)throw new Error('The voice service sent no audio. Try again.');
 const m=/^data:([^;,]+)[^,]*,(.*)$/s.exec(a),raw=atob(m?m[2]:a);
 return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:m?m[1]:'audio/wav'});
}
async function clone(name,desc,blob,filename){
 const f=new FormData();f.append('name',name);f.append('description',desc||name);f.append('files',blob,filename);
 const j=await(await call('/voices/add',{body:f})).json();
 if(!j.voice_id)throw new Error('The voice service did not save that voice. Try again.');
 return j.voice_id;
}
const making=new Map();
function vidOf(v){
 if(v.vid)return Promise.resolve(v.vid);
 if(!making.has(v.id))making.set(v.id,(async()=>{
  const r=await fetch(v.file);if(!r.ok)throw new Error('Could not load the voice sample.');
  v.vid=await clone(v.name,v.desc,await r.blob(),v.file);keep('voices',voices);return v.vid;
 })().finally(()=>making.delete(v.id)));
 return making.get(v.id);
}
async function speak(text,v){
 const vid=await vidOf(v);
 return audioOf(await call(`/text-to-speech/${encodeURIComponent(vid)}?output_format=mp3`,{headers:{'Content-Type':'application/json'},body:JSON.stringify({text,model_id:MODEL,output_format:'mp3'})}));
}

/* ---------- texts ---------- */
// passages of up to MAX characters; paragraphs in a passage are separated by a line break
function passages(doc){
 const out=[];
 doc.chapters.forEach((c,ci)=>{
  let cur='';const push=()=>{if(/[\p{L}\p{N}]/u.test(cur))out.push({c:ci,t:cur.trim()});cur=''};
  if(doc.chapters.length>1){cur=c.title+(/[.!?:]$/.test(c.title)?'':'.')+'\n'}
  for(const p of c.paras){
   for(const s of sentences(p)){if(cur&&cur.length+s.length>MAX)push();cur+=s}
   cur=cur&&cur.trimEnd()+'\n';
  }
  push();
 });
 return out;
}
async function add(doc){
 const ps=passages(doc);if(!ps.length)throw new Error('There are no words to read in that.');
 const it={id:crypto.randomUUID(),title:doc.title.slice(0,120)||'Untitled',chapters:doc.chapters.map(c=>c.title),ps,pos:0,at:Date.now()};
 await saveItem(it);navigator.storage?.persist?.().catch(()=>{});return it;
}
const chars=it=>it.ps.reduce((n,p)=>n+p.t.length,0);
async function shelf(){
 const all=(await tx('items','readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at);
 $('#shelf').hidden=!all.length;
 $('#items').replaceChildren(...all.map(it=>{
  const open=el('button',{type:'button',className:'open'},el('span',{},it.title,el('small',{textContent:`${Math.round(it.pos/it.ps.length*100)}% heard, ${money(chars(it)*PRICE)} in full`})));
  open.onclick=()=>openItem(it);
  const del=el('button',{type:'button',className:'link',textContent:'Delete'});
  del.onclick=async()=>{if(del.textContent==='Delete'){del.textContent='Tap to confirm';setTimeout(()=>del.textContent='Delete',4000);return}
   await tx('audio','readwrite',s=>s.delete(IDBKeyRange.bound(it.id+'|',it.id+'|\uffff')));await tx('items','readwrite',s=>s.delete(it.id));shelf()};
  return el('li',{},open,del);
 }));
}

/* ---------- player ---------- */
const au=new Audio();let it=null,i=0,want=false,turn=0,url='',saving=false;
let speed=load('speed',1);
const jobs=new Map();
const akey=(x,v,n)=>`${x.id}|${v.id}|${n}`;
function audioFor(x,v,n){
 const k=akey(x,v,n);
 if(!jobs.has(k))jobs.set(k,(async()=>{
  const old=await tx('audio','readonly',s=>s.get(k));if(old)return old;
  const b=await speak(x.ps[n].t,v);await tx('audio','readwrite',s=>s.put(b,k));return b;
 })().finally(()=>jobs.delete(k)));
 return jobs.get(k);
}
async function ahead(x,v,from,my){for(let n=from;n<Math.min(from+AHEAD,x.ps.length);n++){if(my!==turn)return;try{await audioFor(x,v,n)}catch{return}}}
const stat=t=>{$('#stat').textContent=t};
function ui(){
 $('#play').textContent=want?'Pause':'Play';$('#bar i').style.width=(i/it.ps.length*100)+'%';
 $('#body .on')?.classList.remove('on');const e=$('#body').children[i];
 if(e){e.classList.add('on');const r=e.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-200)scrollTo({top:scrollY+r.top-120,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 $('#chap').value=it.ps[i].c;$('#voiceBtn').textContent=voice().name;$('#speed').textContent=speed+'×';
 if(navigator.mediaSession)navigator.mediaSession.playbackState=want?'playing':'paused';
}
let loaded='';
async function go(n,play){
 i=Math.max(0,Math.min(n,it.ps.length-1));want=play;const my=++turn,x=it,v=voice();
 x.pos=i;saveItem(x).catch(()=>{});ui();
 const k=akey(x,v,i);
 if(!play){au.pause();if(loaded!==k)loaded='';return}
 if(loaded!==k){
  loaded='';au.pause();stat('Preparing the voice…');
  let b;try{b=await audioFor(x,v,i)}catch(e){if(my===turn){want=false;stat('');ui();toast(e.message)}return}
  if(my!==turn)return;
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);au.src=url;loaded=k;
 }
 au.defaultPlaybackRate=au.playbackRate=speed;stat('');
 try{await au.play()}catch(e){if(my===turn&&e.name!=='AbortError'){want=false;ui();stat('Tap Play to start.')}return}
 if(navigator.mediaSession)navigator.mediaSession.metadata=new MediaMetadata({title:x.title,artist:v.name,artwork:[{src:new URL('../icon-512.png',location).href,sizes:'512x512',type:'image/png'}]});
 ahead(x,v,i+1,my);
}
au.addEventListener('ended',()=>{
 if(!it||!loaded)return;
 if(i+1<it.ps.length)go(i+1,want);
 else{want=false;loaded='';turn++;it.pos=0;saveItem(it).catch(()=>{});ui();stat('Finished.')}
});
au.addEventListener('pause',()=>{if(want&&loaded&&au.paused&&!au.ended){want=false;ui()}});
au.addEventListener('play',()=>{if(!want&&loaded){want=true;ui()}});
// Safari only lets sound start from a tap, so a moment of silence plays on the first tap while the voice is prepared
let unlocked=false;
function unlock(){if(unlocked)return;unlocked=true;const n=800,b=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,j)=>b.setUint8(o+j,c.charCodeAt(0)));w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n,true);au.src=URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'}));au.play().catch(()=>{})}
const toggle=()=>{unlock();if(want){want=false;turn++;au.pause();stat('');ui()}else go(i,true)};

function openItem(x){
 it=x;i=Math.min(x.pos,x.ps.length-1);want=false;loaded='';turn++;
 $('#home').hidden=true;$('#player').hidden=false;$('#title').textContent=x.title;stat('');
 $('#chap').hidden=x.chapters.length<2;$('#chap').replaceChildren(...x.chapters.map((c,n)=>el('option',{value:n,textContent:c})));
 $('#body').replaceChildren(...x.ps.map((p,n)=>{const d=el('div',{},...p.t.split('\n').map(t=>el('p',{textContent:t})));d.onclick=()=>{unlock();go(n,true)};return d}));
 scrollTo(0,0);ui();x.at=Date.now();saveItem(x).catch(()=>{});
}
$('#play').onclick=toggle;
$('#prev').onclick=()=>go(i-1,want);$('#next').onclick=()=>go(i+1,want);
$('#chap').onchange=e=>go(it.ps.findIndex(p=>p.c===+e.target.value),want);
$('#speed').onclick=()=>{const s=[1,1.25,1.5,1.75,2,.85];speed=s[(s.indexOf(speed)+1)%s.length];keep('speed',speed);au.playbackRate=speed;ui()};
$('#back').onclick=()=>{want=false;turn++;au.pause();loaded='';saving=false;$('#player').hidden=true;$('#home').hidden=false;shelf()};
if(navigator.mediaSession)for(const [a,f] of [['play',()=>it&&!want&&toggle()],['pause',()=>it&&want&&toggle()],['previoustrack',()=>it&&go(i-1,want)],['nexttrack',()=>it&&go(i+1,want)]])navigator.mediaSession.setActionHandler(a,f);

// Save: makes every passage, then hands over one MP3. The first tap shows what is left to pay for.
let ready=null,saveAsk='';
$('#save').onclick=async()=>{
 if(saving){saving=false;return}
 const x=it,v=voice(),tag=x.id+'|'+v.id;
 if(ready?.tag===tag){const f=ready.file;if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
  const a=el('a',{href:URL.createObjectURL(f),download:f.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return}
 const have=new Set(await tx('audio','readonly',s=>s.getAllKeys(IDBKeyRange.bound(tag+'|',tag+'|\uffff'))));
 const left=x.ps.reduce((n,p,j)=>have.has(akey(x,v,j))?n:n+p.t.length,0);
 if(left&&saveAsk!==tag){saveAsk=tag;stat(`Making the rest costs ${money(left*PRICE)}. Tap Save again to start.`);return}
 saveAsk='';saving=true;$('#save').textContent='Stop';const parts=[];
 try{for(let n=0;n<x.ps.length;n++){if(!saving||it!==x){stat('Stopped. What was made is kept.');return}stat(`Making the audio: ${n+1} of ${x.ps.length}`);parts.push(await audioFor(x,v,n))}
  ready={tag,file:new File(parts,x.title.replace(/[\\/:*?"<>|]+/g,' ').replace(/[. ]+$/,'')+'.mp3',{type:'audio/mpeg'})};stat('Ready. Tap Save to keep the MP3.')}
 catch(e){stat('');toast(e.message)}
 finally{saving=false;$('#save').textContent='Save'}
};

/* ---------- voices window ---------- */
const pv=new Audio();let draft=null;
const vstat=t=>{$('#vStat').textContent=t};
function listVoices(){
 $('#vList').replaceChildren(...voices.map(v=>{
  const b=el('button',{type:'button',className:'open'},el('span',{},(v.id===voice().id?'✓ ':'')+v.name,el('small',{textContent:v.desc})));
  b.onclick=()=>{const was=want;voiceId=v.id;keep('voice',v.id);listVoices();if(it)go(i,was)};
  const li=el('li',{},b);
  if(v.id!=='v3'){const d=el('button',{type:'button',className:'link',textContent:'Remove'});d.onclick=()=>{voices=voices.filter(x=>x!==v);keep('voices',voices);if(voiceId===v.id){voiceId='v3';keep('voice','v3');if(it)go(i,false)}listVoices()};li.append(d)}
  return li;
 }));
}
function addVoice(name,desc,vid){const v={id:crypto.randomUUID(),name,desc,vid};voices.push(v);keep('voices',voices);voiceId=v.id;keep('voice',v.id);listVoices();if(it)go(i,false);$('#vName').value=$('#vDesc').value=$('#vFile').value='';$('#vOk').checked=false;draft=null;$('#vKeep').hidden=true;vstat(`${name} is added and selected.`)}
async function busy(btn,text,f){btn.disabled=true;vstat(text);try{await f()}catch(e){vstat(e.message)}finally{btn.disabled=false}}
$('#voiceBtn').onclick=()=>{listVoices();vstat('');$('#voices').showModal()};
$('#vClose').onclick=()=>$('#voices').close();
$('#voices').addEventListener('close',()=>{pv.pause();if(it)ui()});
$('#vDesc').oninput=()=>{draft=null;$('#vKeep').hidden=true};
$('#vTry').onclick=e=>{
 const desc=$('#vDesc').value.trim();if(desc.length<20){vstat('Describe the voice in a sentence or two first.');return}
 pv.src='voice3.wav';pv.muted=true;pv.play().then(()=>pv.pause()).catch(()=>{});
 busy(e.target,'Making a sample…',async()=>{
  draft=null;const b=await audioOf(await call('/inference/'+DESIGN,{headers:{'Content-Type':'application/json'},body:JSON.stringify({input:SAMPLE,voice:desc})}));
  draft={desc,b};$('#vKeep').hidden=false;pv.muted=false;pv.src=URL.createObjectURL(b);vstat('Like it? Keep it, or tap Hear a sample for another try.');pv.play().catch(()=>{});
 }).finally(()=>pv.muted=false);
};
$('#vKeep').onclick=e=>{const name=$('#vName').value.trim();if(!name){vstat('Give the voice a name first.');$('#vName').focus();return}
 const d=draft;busy(e.target,'Saving the voice…',async()=>addVoice(name,d.desc.slice(0,90),await clone(name,d.desc,d.b,/mpeg|mp3/.test(d.b.type)?'voice.mp3':'voice.wav')))};
$('#vRec').onclick=e=>{const name=$('#vName').value.trim(),f=$('#vFile').files[0];
 if(!name||!f){vstat('Add a name and choose a recording first.');return}
 if(!$('#vOk').checked){vstat('Confirm that you have permission to copy this voice.');return}
 busy(e.target,'Adding the voice…',async()=>addVoice(name,'From a recording',await clone(name,'From a recording',f,f.name)))};

/* ---------- home ---------- */
function showSetup(){$('#player').hidden=true;$('#home').hidden=false;$('#setup').hidden=false;$('#keyDel').hidden=!load('key','');scrollTo(0,0);shelf()}
$('#setBtn').onclick=()=>{if($('#setup').hidden)showSetup();else $('#setup').hidden=true};
$('#keySave').onclick=()=>{const k=$('#key').value.trim();if(!k){toast('Paste your key first.');return}
 if(load('key','')&&load('key','')!==k){for(const v of voices)if(v.file)delete v.vid;keep('voices',voices)}
 keep('key',k);$('#key').value='';$('#setup').hidden=true};
$('#keyDel').onclick=()=>{localStorage.removeItem('nar-key');$('#keyDel').hidden=true;toast('Key removed from this device.')};
$('#text').oninput=e=>{const n=e.target.value.trim().length;$('#cost').textContent=n?`${n.toLocaleString()} characters, ${money(n*PRICE)}`:''};
$('#readBtn').onclick=async()=>{
 const t=$('#text').value.trim();if(!t){toast('Paste or type something first.');return}
 if(!load('key','')){showSetup();toast('Add your DeepInfra key first.');return}
 unlock();
 try{const first=clean(t.split('\n')[0]),x=await add({title:first.length>60?first.slice(0,57)+'…':first,chapters:[{title:'',paras:t.split(/\n+/).map(clean).filter(Boolean)}]});
  $('#text').value='';$('#cost').textContent='';openItem(x);go(0,true)}catch(e){toast(e.message)}
};
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('#cost').textContent='Opening the file…';
 try{openItem(await add(await readFile(f,t=>$('#cost').textContent=t)))}catch(err){toast(err.message)}$('#cost').textContent=''};
$('#setup').hidden=!!load('key','');shelf();
