// All sound is made live in the browser: weather, places, music and effects. Nothing is downloaded.
const Snd={on:false,vol:{amb:.7,mus:.5,fx:.8},beds:{},mood:'silence',
  start(){ if(this.ac){this.ac.resume();return} const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=this.ac=new A();try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}/* an iPhone on silent still plays it */
    this.master=a.createGain();const c=a.createDynamicsCompressor();this.master.connect(c);c.connect(a.destination);
    const n=a.createBuffer(1,a.sampleRate*4,a.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=n;
    const ir=a.createBuffer(2,a.sampleRate*3,a.sampleRate);for(let ch=0;ch<2;ch++){const x=ir.getChannelData(ch);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,2.6)}
    this.rev=a.createConvolver();this.rev.buffer=ir;const rg=a.createGain();rg.gain.value=.5;this.rev.connect(rg);rg.connect(this.master);
    for(const k of ['amb','mus','fx']){const g=this[k]=a.createGain();g.gain.value=this.vol[k];g.connect(this.master);if(k!=='amb')g.connect(this.rev)}
    this.next=a.currentTime+.1;this.stepN=0;setInterval(()=>this.tick(),90)},
  setVol(k,v){this.vol[k]=v;if(this.ac)this[k].gain.setTargetAtTime(v,this.ac.currentTime,.08)},
  toggle(v){this.on=v;if(v)this.start();if(this.ac)this.master.gain.setTargetAtTime(v?1:0,this.ac.currentTime,.12);if(v)this.apply(this.scene)},
  bed(key,type,f,q,vol,lfo,depth){const a=this.ac,s=a.createBufferSource();s.buffer=this.noise;s.loop=true;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=a.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.amb);s.start(0,Math.random()*3);const nodes=[s];
    if(lfo){const o=a.createOscillator(),og=a.createGain();o.frequency.value=lfo;og.gain.value=vol*depth;o.connect(og);og.connect(g.gain);o.start();nodes.push(o)} g.gain.setTargetAtTime(vol,a.currentTime,1);this.beds[key]={g,nodes}},
  apply(s){this.scene=s;if(!s)return;this.mood=s.mood;if(!this.ac||!this.on)return;const want={},w=s.weather,p=s.place,inside=INDOOR.includes(p);
    if(w==='rain'||w==='storm')want[inside?'rainin':'rain']=1; if(w==='storm'||['mountains','desert'].includes(p)||w==='snow')want.wind=1; if(p==='coast')want.sea=1; if(['tavern','inferno','dungeon'].includes(p)||w==='embers')want.fire=1; if(p==='tavern')want.crowd=1;if(['cave','dungeon','swamp'].includes(p))want.deep=1;if(w==='fog')want.hush=1;
    const D={rain:['highpass',1400,.4,.16],rainin:['lowpass',700,.4,.2],wind:['bandpass',420,1.4,.3,.13,.7],sea:['lowpass',620,.3,.32,.1,.75],fire:['lowpass',240,.8,.3,3,.3],crowd:['bandpass',430,1.1,.22,.4,.3],deep:['lowpass',130,1,.55,.07,.4],hush:['bandpass',900,.8,.06,.09,.6]};
    for(const k in this.beds)if(!want[k]){const b=this.beds[k];b.g.gain.cancelScheduledValues(0);b.g.gain.setTargetAtTime(0,this.ac.currentTime,.6);b.nodes.forEach(n=>n.stop(this.ac.currentTime+4));delete this.beds[k]}
    for(const k in want)if(!this.beds[k])this.bed(k,...D[k])},
  note(f,t,len,vol,type='sine',out=this.mus,att=.02,cut=0){const a=this.ac,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.setTargetAtTime(0,t+Math.max(att,len*.55),len*.25);let n=o;if(cut){const l=a.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;o.connect(l);n=l}n.connect(g);g.connect(out);o.start(t);o.stop(t+len*2+.5);return o},
  hit(t,f,len,vol,type='lowpass',out=this.mus,q=.7){const a=this.ac,s=a.createBufferSource();s.buffer=this.noise;const l=a.createBiquadFilter(),g=a.createGain();l.type=type;l.frequency.value=f;l.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(l);l.connect(g);g.connect(out);s.start(t,Math.random()*2);s.stop(t+len+.05);return l},
  drum(t,v=1,f=70){const o=this.note(f*2,t,.28,.75*v,'sine',this.mus,.002);o.frequency.exponentialRampToValueAtTime(f*.6,t+.12);this.hit(t,300,.12,.35*v)},
  M:{ // root midi, scale, beat seconds, chord roots (scale steps), pluck chance, wave, drum pattern
    calm:[50,[0,2,4,7,9],.62,[0,3,4,1],.45,'triangle'],wonder:[57,[0,2,4,6,7,9,11],.42,[0,1,4,1],.62,'sine'],mystery:[49,[0,2,3,5,7,8,11],.7,[0,5,0,4],.32,'sine'],dread:[41,[0,1,3,6,7,8],.85,[0,1,0,3],.14,'sawtooth','x.......x.x.....'],battle:[43,[0,2,3,5,7,8,10],.21,[0,5,3,4],.42,'sawtooth','X..xX.x.X..xX.xx'],sorrow:[50,[0,2,3,5,7,8,10],.8,[0,5,2,4],.4,'triangle'],triumph:[48,[0,2,4,5,7,9,11],.3,[0,3,4,0],.55,'triangle','X...x.x.X...x.xx']},
  tick(){if(!this.on||!this.ac)return;const a=this.ac;if(this.next<a.currentTime-.5)this.next=a.currentTime+.05;const m=this.M[this.mood];
    while(this.next<a.currentTime+.35){const t=this.next;if(!m){this.next+=.3;continue}const [root,sc,b,ch,pl,wave,dr]=m,n=this.stepN++,hz=s=>440*Math.pow(2,(root+12*Math.floor(s/sc.length)+sc[((s%sc.length)+sc.length)%sc.length]-69)/12),bar=Math.floor(n/16)%ch.length,r=ch[bar];
      if(n%16===0){const L=b*16;for(const [k,v] of [[0,.13],[2,.08],[4,.08]])this.note(hz(r+k),t,L,v,wave==='sine'?'triangle':wave,this.mus,L*.25,this.mood==='battle'?620:480);this.note(hz(r)/2,t,L,.2,'sine',this.mus,.4)}
      if(Math.random()<pl&&(n%2===0||this.mood==='battle'||this.mood==='wonder')){const st=r+[0,2,4,5,7,1][Math.floor(Math.random()*6)]+sc.length*(this.mood==='battle'?1:1+(Math.random()<.35));this.note(hz(st),t,b*2.5,.09,this.mood==='battle'?'square':'triangle',this.mus,.008,this.mood==='battle'?1500:2600)}
      if(dr){const c=dr[n%16];if(c==='X')this.drum(t,1);else if(c==='x')this.drum(t,.5,95)}
      this.next+=b}
    const p=this.scene?.place;if(['cave','dungeon'].includes(p)&&Math.random()<.02){const f=900+Math.random()*900;this.note(f,a.currentTime+.05,.08,.09,'sine',this.fx,.002)}
    if(['tavern','inferno'].includes(p)||this.scene?.weather==='embers')if(Math.random()<.22)this.hit(a.currentTime+.02,2500+Math.random()*2500,.03,.12,'bandpass',this.amb,2)},
  sting(k){if(!this.on)return;this.start();const a=this.ac,t=a.currentTime+.02,f=this.fx;
    ({thunder:()=>{this.hit(t,3200,.25,.7,'highpass',f);const l=this.hit(t+.05,420,3.4,1.5,'lowpass',f);l.frequency.exponentialRampToValueAtTime(60,t+3);this.hit(t+.6,160,2.6,1.1,'lowpass',f)},
      roar:()=>{for(const d of [1,1.07,.51]){const o=this.note(95*d,t,1.7,.36,'sawtooth',f,.15,650);o.frequency.linearRampToValueAtTime(150*d,t+.45);o.frequency.exponentialRampToValueAtTime(42*d,t+2)}const l=this.hit(t+.1,700,2,.8,'bandpass',f,1.2);l.frequency.exponentialRampToValueAtTime(180,t+1.9)},
      sword:()=>{this.hit(t,5200,.3,.55,'bandpass',f,3);for(const [q,v] of [[2210,.16],[3370,.12],[4720,.08],[6130,.05]])this.note(q,t+.03,.7,v,'sine',f,.002)},
      magic:()=>{[0,4,7,11,14,16,19,23].forEach((s,i)=>this.note(523*Math.pow(2,s/12),t+i*.065,.9,.12,'triangle',f,.01))},
      door:()=>{const o=this.note(150,t,.9,.14,'sawtooth',f,.1,900);for(let i=0;i<9;i++)o.frequency.linearRampToValueAtTime(120+Math.random()*150,t+i*.1);this.hit(t+1.05,180,.5,1.6,'lowpass',f)},
      bell:()=>{for(const [m,v,l] of [[.5,.18,4],[1,.24,3.4],[1.19,.14,2.6],[1.5,.1,2],[2,.13,1.8],[2.74,.07,1]])this.note(262*m,t,l,v,'sine',f,.004)},
      horn:()=>{for(const [d,l,q] of [[0,.45,1],[.45,1.7,1.5]])for(const h of [1,2.003,3])this.note(147*q*h,t+d,l,.2/h,'sawtooth',f,.09,1300)},
      heart:()=>{for(let i=0;i<4;i++)for(const d of [0,.24]){const o=this.note(64,t+i*.95+d,.2,d?.6:.85,'sine',f,.008);o.frequency.exponentialRampToValueAtTime(36,t+i*.95+d+.18)}},
      whisper:()=>{for(let i=0;i<15;i++)this.hit(t+i*.13+Math.random()*.09,1900+Math.random()*3200,.1+Math.random()*.14,.24,'bandpass',f,5)},
      coins:()=>{for(let i=0;i<10;i++){const d=i*.055+Math.random()*.05;this.note(3300+Math.random()*2200,t+d,.16,.1,'sine',f,.002);this.note(5400+Math.random()*2200,t+d,.1,.05,'sine',f,.002)}},
      dice:()=>{for(let i=0;i<6;i++)this.hit(t+.12+i*.11*(1-i*.05)+Math.random()*.03,1500+Math.random()*1500,.04,.3*(1-i*.12),'bandpass',f,2)}
    })[k]?.()},
  play(pcm,sr){this.start();const b=this.ac.createBuffer(1,pcm.length,sr);b.copyToChannel(pcm,0);return this.playBuf(b)},
  playBuf(b){this.start();const a=this.ac,s=a.createBufferSource();s.buffer=b;const g=a.createGain();g.gain.value=1.1;s.connect(g);g.connect(a.destination);this.voice=s;if(this.ac)this.mus.gain.setTargetAtTime(this.vol.mus*.35,a.currentTime,.2);return new Promise(r=>{s.onended=()=>{this.mus.gain.setTargetAtTime(this.vol.mus,a.currentTime,.4);r()};s.start()})}
};
