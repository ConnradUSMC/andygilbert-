// Going back and forth between sessions. Looking at one changes only what the dungeon master sees; playing one moves the table.
const sesList=()=>[...new Set([...S.acts.map(a=>a.n),num(S.session)])].sort((a,b)=>a-b), sesOn=()=>S.acts.length>0;
const away=()=>sesOn()&&act()!==num(S.session), sesTitle=n=>actOf(n)?.title||'';
const sesBeats=n=>S.beats.filter(b=>num(b.s)===n), sesStop=n=>n===num(S.session)?null:S.beats.find(b=>b.id===S.marks[n]?.b&&b.st!=='done');
function sesState(n){const B=sesBeats(n),i=B.indexOf(beatLive()),at=sesStop(n);
  if(n===num(S.session))return i>=0?`Playing now at ${Part.code(B[i])}, ${Part.of(B[i]).toLowerCase()}`:'Playing now';
  return at?`You stopped at ${Part.code(at)}, ${at.title}`:B.some(b=>b.st==='done')?'Played':'Not played yet'}
const beatState=b=>b.st==='live'?'Happening now':b===sesStop(num(b.s))?'You stopped here':b.st==='done'?'Played':'';

/* ---------- the switcher, in reach on every screen ---------- */
const sesWide=matchMedia('(min-width:1181px)');sesWide.addEventListener('change',()=>typeof render==='function'&&render());
function vSes(){if(!sesOn())return '';const L=sesList(),n=act(),i=L.indexOf(n),s=num(S.session),t=sesTitle(n),
  arrow=(d,k,l)=>{const m=L[i+d],x=m?`${l}: session ${m}${sesTitle(m)?', '+sesTitle(m):''}`:l;return btn('step:'+d,icon(k),'x',`aria-label="${esc(x)}" title="${esc(x)}" ${m?'':'aria-disabled="true"'}`)};
  return `<div class="ses ${away()?'off':''}" role="group" aria-label="Session">${arrow(-1,'prev','Previous')}<button type="button" class="sest" data-a="sessions" aria-haspopup="dialog" title="See every session"><small>Session ${n}, ${n===s?Part.code(beatLive())&&num(beatLive().s)===n?'now at '+Part.code(beatLive()):'playing now':n>s?'looking ahead':'looking back'}</small><b>${esc(t||'Session '+n)}</b></button>${arrow(1,'fwd','Next')}</div>`}
// says plainly that the players have not moved
function vAway(){if(!away())return '';const n=act(),s=num(S.session),at=sesStop(n);return `<div class="away" role="status"><div class="grow"><b>${n>s?'Looking ahead to':'Looking back at'} session ${n}</b><p>Your players are still in session ${s}. ${at?`Play this one to pick up at ${Part.code(at)}, ${esc(atName(at.title))}, as you left it.`:'They see nothing until you play this one.'}</p></div><div class="row">${btn('look:'+s,'Back to session '+s)}${btn('play:'+n,'Play session '+n,'hot')}</div></div>`}

/* ---------- Tonight, for a session that is not being played ---------- */
function vLook(){const n=act(),B=sesBeats(n),P=S.npcs.filter(x=>Array.isArray(x.ss)&&x.ss.includes(n)),I=S.items.filter(i=>num(i.s)===n&&!i.who),H=S.hands.filter(h=>num(h.s)===n);
  return `${vAct(0)}<section class="sec"><h2 style="margin-bottom:12px">Its parts</h2>${B.length?`<div class="scns">${B.map(b=>`<details id="lk-${b.id}" class="scn" ${U.open['lk-'+b.id]?'open':''}><summary>${picFor(b)}<span class="grow"><b>${tagS(b)}${esc(b.title)}</b><span class="dim">${esc(brief(b.text||b.note,110))}</span></span>${beatState(b)?`<em>${beatState(b)}</em>`:''}</summary><div class="wv">${aloud(b.text)}${b.note?`<p><b>Only you know.</b> ${linkNames(rich(b.note))}</p>`:''}<div class="row">${btn('golive:'+b.id,'Play from here')}${b.bk&&Weave.scene(b).length?btn('sheet:'+b.bk,'The full script'):''}${btn('beatin:'+b.id,'Change it','ghost')}</div></div></details>`).join('')}</div>`:`<p class="dim">No parts are written for this session yet.</p><div class="row" style="margin-top:10px">${btn('tab:story','Open the story board')}</div>`}</section>
${P.length?`<section class="sec"><h2 style="margin-bottom:12px">Who is in it</h2><div class="faces">${P.map(p=>`<button type="button" data-a="npc:${p.id}" title="${esc(p.role)}">${face(p)}<span>${esc(p.name)}</span></button>`).join('')}</div></section>`:''}
${I.length||H.length?`<section class="sec"><h2 style="margin-bottom:12px">What they could find</h2>${I.length?`<div class="things">${stack(I).map(l=>thumb(l[0],'',codes(Part.item(l[0]).filter(b=>num(b.s)===n))||'S'+n,l.length)).join('')}</div>`:''}${H.length?`<div class="row" style="margin-top:12px">${H.map(h=>btn('letter:'+h.id,(tagS(Part.hand(h)[0])||stag(h.s)+' ')+esc(h.title),'wrap')).join('')}</div>`:''}</section>`:''}
${Weave.plan(n).length?`<section class="sec"><h2 style="margin-bottom:6px">The plan, and what carries forward</h2>${vPlan(n)}</section>`:''}`}

/* ---------- every session at once ---------- */
function sessionsDlg(){const d=$('#dlg'),s=num(S.session),n=act();d.innerHTML=`<h2>Sessions</h2><p class="dim">Select one to look at it. Your players see nothing new until you play it, and each session is kept where you left it.</p>${sesBeats(s).some(b=>b.st==='done')||S.log.some(l=>num(l.s)===s&&/^Cue: /.test(l.x))?`<div class="row" style="margin:2px 0 -10px -14px">${btn('over','Start session '+s+' over','ghost')}</div>`:''}<div class="sesl">${sesList().map(m=>{const b=sesStop(m)||(m===s&&beatLive())||sesBeats(m)[0];return `<div class="${m===s?'now':''}"><button type="button" data-a="look:${m}" ${m===n?'aria-current="true"':''}>${b?picFor(b):''}<span class="grow"><b>${stag(m)} ${esc(sesTitle(m)||'Session '+m)}</b><span class="dim">${esc(sesState(m))}</span></span></button>${m===s?'<em>Now</em>':btn('play:'+m,'Play','',`aria-label="Play session ${m}"`)}</div>`}).join('')}</div>`;if(!d.open)d.showModal();const c=d.querySelector('[aria-current]');c?.scrollIntoView({block:'nearest'});c?.focus({preventScroll:true})}

// after a practice run: everything the playing of it changed goes back, and everything that was written stays
function overDlg(){const d=$('#dlg'),s=num(S.session);d.innerHTML=`<h2>Start session ${s} over?</h2><p>You go back to ${esc(Part.code(sesBeats(s)[0])||'the first part')}. Every part becomes unplayed, prepared fights are cleared, clocks go back to zero, tension goes calm, and this session's journal entries are removed.</p><p class="dim" style="margin-top:10px">Heroes, objects, letters, people and trackers stay exactly as they are. Undo brings all of it back.</p><div class="row" style="margin-top:14px">${btn('overgo','Start it over','hot')}${btn('sessions','Cancel','ghost')}</div>`;if(!d.open)d.showModal();$('.hot',d)?.focus()}
function startOver(){const s=num(S.session),B=sesBeats(s),first=B[0];if(!first)return;const l=S.log.filter(l=>num(l.s)===s);$('#dlg').close();U.out=U.sel=U.doc=U.ch=U.act=null;
  mut(()=>{B.forEach(b=>b.st='idle');S.time=l.length?Math.min(...l.map(x=>num(x.t,S.time))):S.time;S.log=S.log.filter(l=>num(l.s)!==s);S.fight=BLANK().fight;S.clocks.forEach(c=>{if(!num(c.s)||num(c.s)===s)c.n=0});S.seeds.forEach(x=>{if(num(x.s)===s)x.done=false});S.tension=1;lampBack();if(s===1)S.dark=S.cues.some(c=>c.lamp==='lit')&&!S.cues.some(c=>c.lamp&&c.lamp!=='lit');S.calls=[];S.trail=[];S.table.view='scene';
    log(`Session ${s} begins${sesTitle(s)?': '+sesTitle(s):''}`,'story');goLive(first)});A.tab('run');toast('Session '+s+' starts over','Undo brings back what was there.')}

/* ---------- moving ---------- */
function look(n){n=num(n);if(!sesList().includes(n))return;const live=n===num(S.session);U.act=live?null:n;U.sel=U.link=U.pic=null;U.jf.s=live?'':String(n);
  if(S.book.some(b=>b.id==='s'+n)){U.doc='s'+n;U.ch=null;U.q=''}else if(/^s\d+$/.test(U.doc||'')){U.doc=null;U.ch=null}saveUI();$('#dlg').close();render();
  const to=U.tab==='saga'&&$('#sg-'+n)||$('#mid'),y=to.getBoundingClientRect().top-Math.max(0,$('#tabs').getBoundingClientRect().bottom);if(to.id!=='mid'||y<0)scrollTo({top:scrollY+y-(to.id==='mid'?0:14)})}
// the session being left keeps its scene, place, hour, mood and any fight, and gets them back when it is played again
function playSession(n,b){n=num(n);const m=num(S.session),back=n!==m&&S.marks[n],live=beatLive();if(n===m&&!b&&live){look(n);return A.tab('run')}if(U.talk)hush();U.d.edit=false;U.out=null;U.act=U.sel=U.link=U.pic=U.doc=U.ch=null;U.jf.s='';$('#dlg').close();
  mut(()=>{if(m!==n){const mine=live&&num(live.s)===m,k=S.marks[m]={b:mine?live.id:'',scene:{...S.scene},where:S.where,trail:[...S.trail],time:S.time,tension:S.tension,dark:!!S.dark};
      if(S.fight.units.length&&(S.fight.on||back?.fight)){k.fight=S.fight;S.fight=BLANK().fight}
      if(live)live.st=live.to.some(id=>S.beats.find(x=>x.id===id)?.st==='idle')?'idle':'done'}
    S.session=n;if(['item','handout','map'].includes(S.table.view))S.table.view='scene';
    if(back){Object.assign(S,{scene:{...back.scene},where:back.where,trail:back.trail,time:back.time,tension:back.tension,dark:back.dark});if(back.fight)S.fight=back.fight;delete S.marks[n]}
    else if(m!==n)S.where='',log(`Session ${n} begins${sesTitle(n)?': '+sesTitle(n):''}`,'story');
    const B=sesBeats(n),at=back&&B.find(x=>x.id===back.b);
    if(at&&(!b||b===at)){at.st='live';warm(S.scene.text)}else{const x=b||(back?null:B.find(x=>x.st!=='done')||B[B.length-1]);if(x)goLive(x)}});
  A.tab('run');scrollTo({top:0});toast(back?`Back in session ${n}${Part.code(beatLive())?', at '+Part.code(beatLive()):''}`:`Session ${n}${sesTitle(n)?': '+sesTitle(n):''}`,m===n?'':back&&!b?`Just as you left it. Session ${m} is kept too.`:`Session ${m} is kept where you left it.`)}
const A4={part(id){partDlg(id)},sessions(){sessionsDlg()},over(){overDlg()},overgo(){startOver()},look(n){look(n)},step(d){const L=sesList(),m=L[L.indexOf(act())+num(d)];if(m)look(m)},play(n){playSession(n)},
 beatin(id){$('#dlg').close();const n=num(byId('beats',id)?.s);if(n&&n!==act())look(n);U.sel=id;U.tab='story';saveUI();render();$('#board')?.scrollIntoView({block:'center'})}};
