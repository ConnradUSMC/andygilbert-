// Where we are in the story. Every part of a session has a short name: S1P2 is session 1, part 2.
// A part made up at the table sits after the one it came from and takes its number with a letter, S1P2b, so nothing written is renumbered.
// Only the dungeon master sees these names.
const Part={k:null,m:new Map(),n:{},
  map(){const k=S.beats.map(b=>b.id+'.'+num(b.s)+'.'+(b.from||'')).join();if(k===this.k)return this.m;this.k=k;const m=this.m=new Map(),c={};this.n={};
    for(const b of S.beats){const s=num(b.s),f=b.from&&m.get(b.from);if(!s)continue;if(f&&f.s===s){const q=s+'.'+f.p;c[q]=(c[q]||0)+1;m.set(b.id,{s,p:f.p,x:'bcdefghijklmnopqrstuvwxyz'[c[q]-1]||'z'})}else m.set(b.id,{s,p:this.n[s]=(this.n[s]||0)+1,x:''})}return m},
  code(b){const o=b&&this.map().get(b.id);return o?`S${o.s}P${o.p}${o.x}`:''},
  short(b){return this.code(b).replace(/^S\d+/,'')},
  of(b){this.map();const o=this.m.get(b?.id);return o?`Part ${o.p}${o.x} of ${this.n[o.s]}`:''},
  // the part of the story a heading of the script belongs to
  sec(d,i){if(!/^s\d+$/.test(d))return null;i=num(i);const c=chapters(d).find(c=>c.secs.some(s=>s.i===i));return c?S.beats.map(b=>[b,String(b.bk||'').split(':')]).filter(([,k])=>k[0]===d&&+k[1]>=c.i&&+k[1]<=i).sort((a,b)=>a[1][1]-b[1][1]).pop()?.[0]||null:null},
  chap(d,c){const z=c.secs[c.secs.length-1].i;return /^s\d+$/.test(d)?S.beats.filter(b=>{const k=String(b.bk||'').split(':');return k[0]===d&&+k[1]>=c.i&&+k[1]<=z}):[]},
  // where in a session these words are written
  flat:t=>String(t||'').toLowerCase().replace(/\*\*/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim(),
  find(t,n){Weave.all();const want=this.flat(t).slice(0,42).trim(),M=Weave.memo,key='at'+n+want;if(want.length<9)return null;if(key in M)return M[key];
    const B=S.beats.filter(b=>num(b.s)===n),L=M['fl'+n]=M['fl'+n]||Weave.secs.filter(s=>s.d==='s'+n).map(s=>[s,this.flat(s.b.map(b=>Array.isArray(b[1])?b[1].join(' '):b[1]).join(' '))]);
    let r=B.find(b=>this.flat(b.text+' '+(b.note||'')).includes(want))||null;if(!r)for(const [s,x] of L)if(x.includes(want)&&(r=this.sec(s.d,s.i)))break;return M[key]=r},
  // which parts each thing belongs to
  item:i=>S.beats.filter(b=>b.items?.includes(i.id)),hand:h=>S.beats.filter(b=>b.hands?.includes(h.id)),
  seed(s){const n=num(s.s);Weave.all();const M=Weave.memo,key='sd'+[s.id,n,s.title,s.text,s.how,S.beats.length].join('|');if(M[key])return M[key];const one=Part.find(s.text,n);if(one)return M[key]=[one];
    const m=/\b(?:scene (\d+)|(opening))\b/i.exec(s.how||''),c=m&&chapters('s'+n).find(c=>m[1]?new RegExp('\\bscene '+m[1]+'\\b','i').test(c.h):/^opening/i.test(c.h));if(c)return M[key]=Part.chap('s'+n,c);
    const said=[...(s.text+' '+(s.how||'')).matchAll(/["\u201c]([^"\u201d]{14,})["\u201d]/g)].flatMap(q=>q[1].replace(/([.?!])\s+/g,'$1\n').split('\n')).filter(x=>x.length>13).sort((x,y)=>y.length-x.length);for(const q of said){const b=Part.find(q,n);if(b)return M[key]=[b]}
    const b=Part.near([s.title,s.title,s.text,s.how].join(' '),n);return M[key]=b?[b]:[]},
  // the part that shares the most telling words, when one clearly does
  near(t,n){Weave.all();const M=Weave.memo,W=x=>new Set(this.flat(x).split(' ').filter(w=>w.length>3)),D=M['nr'+n]=M['nr'+n]||sesBeats(n).map(b=>[b,W([b.title,b.text,b.note,...Weave.secs.filter(s=>s.d==='s'+n&&this.sec(s.d,s.i)===b).map(s=>s.h+' '+s.b.map(l=>Array.isArray(l[1])?l[1].join(' '):l[1]).join(' '))].join(' '))]);
    const q=[...W(t)].map(w=>[w,D.filter(d=>d[1].has(w)).length]).filter(x=>x[1]),R=D.map(([b,d])=>[b,q.reduce((a,[w,k])=>a+(d.has(w)?Math.log(1+D.length/k)-.6:0),0)/Math.pow(d.size+60,.25)]).sort((a,b)=>b[1]-a[1]);return R[0]&&R[0][1]>.9&&R[0][1]>1.18*(R[1]?.[1]||0)?R[0][0]:null},
  cue(c){const b=num(c.s)&&Part.find(c.text,num(c.s));if(b||!num(c.s))return b?[b]:[];const x=Part.near(c.name+' '+c.text,num(c.s));return x?[x]:[]},
  clock(c){const n=num(c.s),k=n&&S.beats.find(b=>num(b.s)===n&&Part.flat(b.note).includes(Part.flat(c.name)));if(k||!n)return k?[k]:[];const w=Part.flat(c.name).split(' ').filter(x=>x.length>4),l=sesBeats(n).filter(b=>Part.flat(b.title).split(' ').some(x=>w.includes(x)));return l.length===1?l:[]},
  who(n){Weave.all();this.map();const sig=this.k+S.beats.reduce((a,b)=>a+(b.text||'').length+(b.note||'').length,0),W=Weave.memo;if(W.whoSig!==sig){W.whoSig=sig;W.who={}}return W.who[n.id+n.name+(n.aka||'')+n.ss]??=this.names(n)},
  names(n){const re=Weave.re(n,'npcs'),on=new Set(Weave.about(n,'npcs').map(x=>Part.sec(x.s.d,x.s.i)).filter(Boolean));if(re)S.beats.forEach(b=>re.test((b.text||'')+' '+(b.note||''))&&on.add(b));return S.beats.filter(b=>on.has(b)&&num(b.s)&&(!Array.isArray(n.ss)||n.ss.includes(num(b.s))))}};
// the label itself. Selecting it opens that part, except where it already sits inside a button
const tag=b=>{const c=Part.code(b);return c?`<button type="button" class="pt" data-a="part:${b.id}" title="${esc(b.title)}">${c}</button>`:''};
const tagS=b=>{const c=Part.code(b);return c?`<span class="pt">${c}</span> `:''};
const stag=n=>sesOn()&&num(n)?`<span class="pt">S${num(n)}</span>`:'';
const tags=(l,n,max=6)=>!sesOn()?'':l.length>max&&max<4&&/ to /.test(codes(l))?`<button type="button" class="pt" data-a="part:${l[0].id}" title="${esc(l[0].title)}">${codes(l)}</button>`:l.length?`<span class="pts">${l.slice(0,max).map(tag).join('')}${l.length>max?`<span class="dim sm">and ${l.length-max} more</span>`:''}</span>`:stag(n);
const codes=l=>l.length<2?Part.code(l[0]):S.beats.indexOf(l[l.length-1])-S.beats.indexOf(l[0])===l.length-1?Part.code(l[0])+' to '+Part.short(l[l.length-1]):l.map(b=>Part.code(b)).join(', ');
const logPart=l=>{const b=l.b&&S.beats.find(b=>b.id===l.b);return b?tag(b):stag(l.s)}, logCode=l=>Part.code(S.beats.find(b=>b.id===l.b))||(num(l.s)?'S'+num(l.s):'');
const partSel=v=>`<label class="f">Where in the story<select name="b">${sesList().map(n=>`<optgroup label="Session ${n}${sesTitle(n)?': '+esc(sesTitle(n)):''}">${sesBeats(n).map(b=>`<option value="${b.id}" ${b.id===v?'selected':''}>${Part.code(b)} ${esc(b.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;

// the session as a row of parts: played, happening now, still to come
function vParts(n){const B=sesOn()?sesBeats(n):[];return B.length>1?`<nav class="prts" aria-label="Where you are in session ${n}">${B.map(b=>`<button type="button" class="${b.st==='live'?'cur':b.st==='done'?'did':''}" data-a="part:${b.id}" ${b.st==='live'?'aria-current="step"':''} title="${esc(b.title)}" aria-label="${Part.code(b)}, ${esc(b.title)}${beatState(b)?', '+beatState(b).toLowerCase():''}">${Part.code(b)}</button>`).join('')}</nav>`:''}
const aloud=t=>t?`<div class="aloud">${esc(t).split(/\n+/).filter(x=>x.trim()).map(x=>`<p>${x}</p>`).join('')}</div>`:'';
function partDlg(id){const b=S.beats.find(b=>b.id===id),d=$('#dlg');if(!b)return;const B=sesBeats(num(b.s)),i=B.indexOf(b),I=S.items.filter(x=>b.items?.includes(x.id)),H=S.hands.filter(x=>b.hands?.includes(x.id)),at=S.places.find(p=>p.id===b.at);
  d.innerHTML=`<h2>${tagS(b)}${esc(b.title)}</h2><p class="dim">${[`Session ${num(b.s)}${sesTitle(num(b.s))?', '+esc(sesTitle(num(b.s))):''}`,Part.of(b),beatState(b)||'Not played yet',at?'At '+esc(atName(at.name)):''].filter(Boolean).join('. ')}.</p><div class="pdl">${aloud(b.text)}${b.note?`<p><b>Only you know.</b> ${linkNames(rich(b.note))}</p>`:''}${I.length?`<div class="things">${I.map(x=>thumb(x)).join('')}</div>`:''}${H.length?`<div class="row">${H.map(h=>btn('letter:'+h.id,esc(h.title),'wrap')).join('')}</div>`:''}</div>
<div class="row">${btn('golive:'+b.id,b.st==='live'?'Start it again':'Play from here',b.st==='live'?'':'hot')}${b.bk&&Weave.scene(b).length?btn('sheet:'+b.bk,'The full script'):''}${btn('beatin:'+b.id,'Change it','ghost')}</div>
<div class="row pnav">${B[i-1]?btn('part:'+B[i-1].id,icon('prev')+tagS(B[i-1])+esc(B[i-1].title),'wrap'):''}${B[i+1]?btn('part:'+B[i+1].id,tagS(B[i+1])+esc(B[i+1].title)+icon('fwd'),'wrap nx'):''}</div>`;if(!d.open)d.showModal();d.scrollTop=0;$('[data-a^=golive]',d)?.focus({preventScroll:true})}
// a part made up on the spot goes right after the one it came from
function addBeat(b,src){const o=src&&Part.map().get(src.id),i=S.beats.indexOf(src);if(!o||o.s!==num(b.s)||!S.beats.slice(i+1).some(x=>{const y=Part.m.get(x.id);return y&&y.s===o.s&&!y.x}))return S.beats.push(b);
  b.from=src.id;let j=i+1;for(let y;(y=Part.m.get(S.beats[j]?.id))&&y.s===o.s&&y.p===o.p;)j++;S.beats.splice(j,0,b)}
// a heading of the script, with the parts that begin there
const secHead=(d,s,c)=>{const l=S.beats.filter(b=>b.bk===d+':'+s.i),t=l.length?`<span class="pts">${l.map(tag).join('')}</span>`:'';return s.h===c.h?t&&`<p class="hp0">${t}</p>`:`<h3>${t}${esc(s.h)}</h3>`};
const inPart=fd=>{const b=S.beats.find(b=>b.id===fd.get('b'));return b?{b:b.id,s:num(b.s)}:{}};
