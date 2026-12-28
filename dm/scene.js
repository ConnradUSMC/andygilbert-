// Paints the living scene: a layered backdrop for each place, lit by the hour, with moving weather on top.
class SceneView {
  constructor(cv){
    this.cv=cv; this.g=cv.getContext('2d'); this.parts=[]; this.flash=0; this.fade=1; this.px=0; this.tpx=0; this.shake=0;
    this.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ro=new ResizeObserver(()=>{this.size();this.build();this.draw(performance.now())}); this.ro.observe(cv);
    cv.parentElement.addEventListener('pointermove',e=>{this.tpx=(e.clientX/innerWidth-.5)*2});
    this.sea=Sea.make(cv);
    this.last=0; this.loop=this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  size(){const r=this.cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);this.W=Math.max(2,Math.round(r.width*d));this.H=Math.max(2,Math.round(r.height*d));this.cv.width=this.W;this.cv.height=this.H}
  // the sea answers to the story: how high it stands, how rough it is, and where the lighthouse is
  water(){const e=this.sea,s=this.s;if(!e)return;e.goal=this.goal();e.S=s?.weather==='storm'?1:s?.weather==='rain'?.5:(+s?.tension||0)/20;e.mGoal=this.card?1:0;const l=!this.card&&this.house;e.O=l?[l.x/this.W-.04,1-l.y/this.H]:[.5,1.04]}
  goal(){return this.card?this.card.horizon:Math.max(0,Math.min(.5,+this.s?.sea||0))}
  // put the night card away; the scene fades in behind the water
  uncard(){if(!this.card)return;if(!this.still&&this.W){const o=document.createElement('canvas');o.width=this.W;o.height=this.H;o.getContext('2d').drawImage(this.cv,0,0);this.old=o;this.fade=0}this.card=null;this.water();if(this.still)this.draw(0)}
  flood(){if(!this.sea||this.still||this.card)return false;this.sea.go([[1.12,2.6],[1.12,2.4],[this.sea.goal,3.6]]);return true}
  surge(k=.3){if(this.sea&&!this.still&&!this.card)this.sea.go([[Math.min(1.1,this.sea.goal+k),1.1],[Math.min(1.1,this.sea.goal+k*.8),.7],[this.sea.goal,2.2]])}
  lamp(n=1){if(this.sea&&!this.still){this.water();this.sea.sweep(n)}}
  stop(){this.dead=true;this.ro.disconnect();this.sea?.free()}
  set(s){ // {place,weather,hour,tension,dark,sea}
    const h=Math.round(s.hour*3)/3,k=s.place+'|'+h+(s.dark?'|dark':''),ch=k!==this.key; const w=s.weather!==this.s?.weather;
    this.s={...s,hour:h};
    if(ch&&this.W){ if(this.layers&&!this.still){const o=document.createElement('canvas');o.width=this.W;o.height=this.H;o.getContext('2d').drawImage(this.cv,0,0);this.old=o;this.fade=0} this.key=k; this.build() }
    if(w)this.seedWeather();this.water();
    if(this.still)this.draw(0);
  }
  thunder(){this.flash=1;this.shake=1}
  loop(t){if(this.dead)return;requestAnimationFrame(this.loop);if(document.hidden||this.still||t-this.last<30||!this.s||!this.cv.offsetParent)return;const dt=Math.min(.1,(t-this.last)/1000);this.last=t;this.step(dt,t);this.draw(t)}
  rnd(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647}
  layer(depth,fn){const c=document.createElement('canvas');c.width=Math.round(this.W*1.08);c.height=this.H;const g=c.getContext('2d');fn(g,c.width,c.height);this.layers.push({c,depth})}
  build(){
    if(!this.s||!this.W||!this.s.place)return; this.layers=[];this.lights=[];this.seed=4242;
    const h=this.s.hour,p=this.s.place,indoor=INDOOR.includes(p);
    // daylight 0..1 and warmth at dawn and dusk
    const day=Math.max(0,Math.min(1,h<12?(h-5)/3:(20-h)/3)), warm=Math.max(0,1-Math.abs(h-6.5)/2)+Math.max(0,1-Math.abs(h-18.8)/2);
    this.day=day;this.warm=warm;
    const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), css=(c,a=1)=>`rgba(${c.map(Math.round)},${a})`; this.css=css;
    const T={forest:[[96,150,140],[26,58,48]],mountains:[[128,160,186],[52,64,88]],town:[[150,160,170],[70,52,56]],coast:[[130,170,180],[34,66,78]],swamp:[[140,150,110],[40,52,34]],desert:[[232,180,120],[150,84,44]],castle:[[150,150,170],[48,42,58]],inferno:[[150,36,20],[44,10,14]],feywild:[[120,90,170],[50,34,96]]}[p]||[[60,50,50],[30,20,20]];
    let top=mix([12,14,38],mix([74,128,176],T[0],.35),day), low=mix([40,34,70],mix([206,220,218],T[0],.4),day);
    top=mix(top,[92,52,96],Math.min(1,warm)*.6); low=mix(low,[246,142,84],Math.min(1,warm)*.8);
    if(p==='inferno'){top=[34,6,12];low=[208,62,22]} if(p==='feywild'){top=mix(top,[44,20,92],.6);low=mix(low,[214,110,190],.55)}
    this.low=low;
    // tone(0 far .. 1 near): far things melt into the sky
    const lit=.28+.72*day, tone=(d,b=T[1])=>css(mix(mix(low,b,.25+.75*d).map(v=>v),b.map(v=>v*lit),d));
    const R=()=>this.rnd(), W0=this.W, H0=this.H;
    const ridge=(g,W,H,y,amp,col,steps=60,rough=1)=>{const a=R()*9,b=R()*9;g.fillStyle=col;g.beginPath();g.moveTo(0,H);const pts=[];for(let i=0;i<=steps;i++){const x=i/steps,yy=y-amp*(.5*Math.sin(x*5+a)+.3*Math.sin(x*13+b)+rough*.2*Math.sin(x*41+a*b));pts.push([x*W,yy*H]);g.lineTo(x*W,yy*H)}g.lineTo(W,H);g.fill();return pts};
    const lamp=(x,y,r,c='255,170,80')=>this.lights.push({x,y,r,c,s:R()*9});
    if(!indoor){
      this.layer(0,(g,W,H)=>{
        let q=g.createLinearGradient(0,0,0,H*.8);q.addColorStop(0,css(top));q.addColorStop(1,css(low));g.fillStyle=q;g.fillRect(0,0,W,H);
        if(day<.6&&p!=='inferno'){for(let i=0;i<220;i++){g.fillStyle=`rgba(255,246,230,${(1-day)*R()*.9})`;const z=R()<.06?2.4:1.1;g.fillRect(R()*W,R()*H*.6,z,z)}}
        const a=((h-6)/12), sun=a>=-.02&&a<=1.02, t=sun?a:(((h+6)%24)/12), x=W*(.12+.76*t), y=H*(.52-.4*Math.sin(Math.PI*Math.max(0,Math.min(1,t)))), r=H*(p==='feywild'?.17:sun?.06:.07);
        if(p!=='inferno'){q=g.createRadialGradient(x,y,r*.3,x,y,r*7);q.addColorStop(0,sun?'rgba(255,226,160,.6)':'rgba(214,220,255,.32)');q.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=q;g.fillRect(0,0,W,H);
          g.fillStyle=sun?'#fff0c8':'#e9e6f4';g.beginPath();g.arc(x,y,r,0,7);g.fill();
          if(!sun){g.fillStyle='rgba(150,150,190,.35)';for(const [a,b,c] of [[-.3,-.2,.22],[.3,.25,.3],[.1,-.45,.14]]){g.beginPath();g.arc(x+a*r,y+b*r,c*r,0,7);g.fill()}}}
        for(let i=0;i<9;i++){const cx=R()*W,cy=H*(.08+R()*.36),w=W*(.1+R()*.16);g.fillStyle=css(mix(low,[255,255,255],.12*day),.22);g.beginPath();g.ellipse(cx,cy,w,H*.018*(1+R()),0,0,7);g.fill();g.beginPath();g.ellipse(cx+w*.2,cy-H*.014,w*.55,H*.018,0,0,7);g.fill()}
      });
    }
    const pine=(g,x,y,s,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x,y-s);for(let i=1;i<=5;i++){const w=s*.07*i+s*.03;g.lineTo(x+w,y-s+s*.19*i);g.lineTo(x+w*.45,y-s+s*.18*i)}g.lineTo(x,y);for(let i=5;i>=1;i--){const w=s*.07*i+s*.03;g.lineTo(x-w*.45,y-s+s*.18*i);g.lineTo(x-w,y-s+s*.19*i)}g.fill();g.fillRect(x-s*.02,y-s*.1,s*.04,s*.14)};
    const flame=(g,x,y,s)=>{for(const [c,k] of [['#d8481c',1],['#f79a34',.65],['#ffe9a8',.33]]){g.fillStyle=c;g.beginPath();g.moveTo(x-s*.3*k,y);g.quadraticCurveTo(x-s*.36*k,y-s*.5*k,x,y-s*k);g.quadraticCurveTo(x+s*.4*k,y-s*.45*k,x+s*.3*k,y);g.quadraticCurveTo(x,y+s*.18*k,x-s*.3*k,y);g.fill()}};
    const house=(g,x,y,w,hh,col,roof,win)=>{g.fillStyle=col;g.fillRect(x,y-hh,w,hh);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+w*.62,y-hh,w*.38,hh);g.fillStyle=roof;g.beginPath();g.moveTo(x-w*.1,y-hh);g.lineTo(x+w*.5,y-hh-w*(.5+R()*.35));g.lineTo(x+w*1.1,y-hh);g.fill();if(R()<.5)g.fillRect(x+w*.72,y-hh-w*.5,w*.11,w*.4);
      for(let r=0;r<Math.floor(hh/(w*.36));r++)for(let c=0;c<2;c++){const on=R()<.6&&day<.75;g.fillStyle=on?'#ffc76b':win;const wx=x+w*(.18+c*.4),wy=y-hh+w*(.12+r*.36);g.fillRect(wx,wy,w*.17,w*.2);if(on&&R()<.35)lamp(wx+w*.08,wy+w*.1,w*1.1)}};
    const tower=(g,x,y,w,hh,col)=>{g.fillStyle=col;g.fillRect(x,y-hh,w,hh);g.fillRect(x-w*.12,y-hh,w*1.24,w*.22);for(let i=0;i<4;i++)g.fillRect(x-w*.12+i*w*.36,y-hh-w*.18,w*.18,w*.2);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x+w*.6,y-hh,w*.4,hh);if(day<.8){g.fillStyle='#ffc76b';g.fillRect(x+w*.4,y-hh*.72,w*.14,w*.3);lamp(x+w*.46,y-hh*.7,w*1.4)}};
    const P={
      forest:()=>{this.layer(.2,(g,W,H)=>{ridge(g,W,H,.55,.1,tone(.12));for(let i=0;i<70;i++)pine(g,R()*W,H*(.6+R()*.04),H*(.13+R()*.1),tone(.25))});
        this.layer(.5,(g,W,H)=>{ridge(g,W,H,.7,.04,tone(.5));for(let i=0;i<34;i++)pine(g,R()*W,H*(.74+R()*.03),H*(.28+R()*.2),tone(.52))});
        this.layer(.8,(g,W,H)=>{ridge(g,W,H,.86,.03,tone(.8));g.fillStyle=css(mix(low,[220,190,140],.4),.3);g.beginPath();g.moveTo(W*.5,H*.8);g.quadraticCurveTo(W*.6,H*.88,W*.36,H);g.lineTo(W*.62,H);g.quadraticCurveTo(W*.68,H*.88,W*.52,H*.8);g.fill();for(let i=0;i<12;i++){const x=R();if(Math.abs(x-.5)<.2)continue;pine(g,x*W,H*.92,H*(.55+R()*.3),tone(.82))}});
        this.layer(1,(g,W,H)=>{for(const x of [.02,.97,.13]){g.fillStyle=tone(1,[14,26,24]);g.beginPath();g.moveTo(x*W-H*.05,H);g.quadraticCurveTo(x*W-H*.03,H*.5,x*W-H*.035,0);g.lineTo(x*W+H*.035,0);g.quadraticCurveTo(x*W+H*.03,H*.5,x*W+H*.07,H);g.fill()}})},
      mountains:()=>{for(const [d,y,n,hh] of [[.15,.62,7,.42],[.4,.76,6,.46]])this.layer(d,(g,W,H)=>{for(let i=0;i<n;i++){const x=(i+.5+R()*.6-.3)/n*W,s=H*hh*(.7+R()*.5),w=s*.95;g.fillStyle=tone(d);g.beginPath();g.moveTo(x-w,H*y);g.lineTo(x-w*.35,H*y-s*.6);g.lineTo(x,H*y-s);g.lineTo(x+w*.4,H*y-s*.52);g.lineTo(x+w,H*y);g.fill();g.fillStyle='rgba(10,14,36,.2)';g.beginPath();g.moveTo(x,H*y-s);g.lineTo(x+w*.4,H*y-s*.52);g.lineTo(x+w,H*y);g.lineTo(x+w*.1,H*y);g.fill();g.fillStyle=css(mix(low,[255,255,255],.35+.4*day),.85);g.beginPath();g.moveTo(x,H*y-s);g.lineTo(x+w*.19,H*y-s*.78);g.lineTo(x+w*.07,H*y-s*.8);g.lineTo(x-w*.03,H*y-s*.7);g.lineTo(x-w*.12,H*y-s*.79);g.lineTo(x-w*.21,H*y-s*.75);g.fill()}g.fillStyle=tone(d);g.fillRect(0,H*y-1,W,H)});
        this.layer(.75,(g,W,H)=>{ridge(g,W,H,.84,.08,tone(.72),40);const x=W*.76,y=H*.8;tower(g,x,y,H*.07,H*.22,tone(.9));tower(g,x+H*.12,y,H*.05,H*.32,tone(.9));g.fillStyle=tone(.9);g.fillRect(x,y-H*.12,H*.16,H*.2)});
        this.layer(1,(g,W,H)=>{ridge(g,W,H,.95,.05,tone(1));for(let i=0;i<14;i++)pine(g,R()*W,H*1.01,H*(.12+R()*.16),tone(1,[20,28,44]))})},
      town:()=>{this.layer(.2,(g,W,H)=>{ridge(g,W,H,.62,.07,tone(.15));tower(g,W*.6,H*.68,H*.08,H*.4,tone(.3));g.fillStyle=tone(.3);g.beginPath();g.moveTo(W*.6-H*.02,H*.28);g.lineTo(W*.6+H*.04,H*.1);g.lineTo(W*.6+H*.1,H*.28);g.fill()});
        for(const [d,y,s] of [[.4,.74,.11],[.65,.86,.16],[.95,1.02,.24]])this.layer(d,(g,W,H)=>{let x=-H*.05;while(x<W){const w=H*s*(.8+R()*.5);if(!(d>.9&&x>W*.3&&x<W*.68))house(g,x,H*y,w,H*s*(.8+R()*.9),tone(d,[104,78,70]),tone(d,[70,34,36]),'rgba(20,16,30,.5)');x+=w*(1.02+R()*.25)}g.fillStyle=tone(d,[62,50,52]);g.fillRect(0,H*y-2,W,H)})},
      coast:()=>{this.layer(.1,(g,W,H)=>{const q=g.createLinearGradient(0,H*.55,0,H);q.addColorStop(0,css(mix(low,[60,110,124],.45)));q.addColorStop(1,css([18,44,58].map(v=>v*(lit+.2))));g.fillStyle=q;g.fillRect(0,H*.56,W,H);for(let i=0;i<130;i++){const y=.57+R()*R()*.4;g.fillStyle=css(mix(low,[255,255,255],.4),.09+.16*R());g.fillRect(R()*W,H*y,W*(.02+.09*R())*(y+.1),Math.max(1,H*.004*y))}});
        this.layer(.35,(g,W,H)=>{const x=W*.3,y=H*.62,s=H*.12;g.fillStyle=tone(.6,[40,30,34]);g.beginPath();g.moveTo(x-s,y-s*.25);g.quadraticCurveTo(x,y,x+s,y-s*.35);g.lineTo(x+s*.7,y+s*.12);g.lineTo(x-s*.7,y+s*.12);g.fill();g.fillRect(x-s*.05,y-s*1.5,s*.06,s*1.5);g.fillRect(x+s*.42,y-s*1.1,s*.05,s);g.fillStyle=css(mix(low,[240,226,200],.6));g.beginPath();g.moveTo(x-s*.02,y-s*1.4);g.quadraticCurveTo(x+s*.55,y-s*.9,x-s*.02,y-s*.35);g.fill();g.beginPath();g.moveTo(x-s*.08,y-s*1.4);g.lineTo(x-s*.8,y-s*.35);g.lineTo(x-s*.08,y-s*.35);g.fill()});
        this.layer(.65,(g,W,H)=>{g.fillStyle=tone(.62);g.beginPath();g.moveTo(W*.6,H*.75);g.quadraticCurveTo(W*.68,H*.6,W*.72,H*.47);g.lineTo(W*.84,H*.44);g.quadraticCurveTo(W*.94,H*.4,W,H*.42);g.lineTo(W,H);g.lineTo(W*.56,H);g.fill();g.fillStyle='rgba(0,0,0,.16)';for(let i=0;i<9;i++){const x=W*(.68+i*.035);g.beginPath();g.moveTo(x,H*.52);g.lineTo(x+W*.014,H);g.lineTo(x-W*.01,H);g.fill()}
          const x=W*.77,y=H*.46,w=H*.055;g.fillStyle=css(mix(low,[236,224,206],.7).map(v=>v*(.5+.5*day)));g.beginPath();g.moveTo(x-w*.6,y);g.lineTo(x-w*.4,y-H*.25);g.lineTo(x+w*.4,y-H*.25);g.lineTo(x+w*.6,y);g.fill();g.fillStyle='rgba(150,40,40,.75)';g.fillRect(x-w*.5,y-H*.11,w,H*.045);g.fillRect(x-w*.44,y-H*.2,w*.88,H*.04);g.fillStyle='#2a1a22';g.fillRect(x-w*.55,y-H*.26,w*1.1,H*.014);g.fillStyle=this.s.dark?'#1c161f':'#ffe3a0';g.fillRect(x-w*.28,y-H*.3,w*.56,H*.04);g.fillStyle='#4a1c24';g.beginPath();g.moveTo(x-w*.42,y-H*.3);g.lineTo(x,y-H*.35);g.lineTo(x+w*.42,y-H*.3);g.fill();this.house={x,y:y-H*.28};this.beam=this.s.dark?null:this.house});
        this.layer(1,(g,W,H)=>{ridge(g,W,H,.95,.05,tone(1,[56,48,46]),30);for(let i=0;i<9;i++){g.fillStyle=tone(1,[34,34,40]);g.beginPath();g.ellipse(R()*W*.6,H*(.95+R()*.05),H*(.03+R()*.07),H*(.02+R()*.05),0,0,7);g.fill()}
          for(let i=0;i<7;i++){const k=i/6,w=H*(.17-.012*i*2);g.fillStyle=css([24+i*3,26+i*2,34+i*2]);g.fillRect(W*.42-w/2+i*H*.008,H*(.985-.024*(6-i)*-1)-H*.15,w,H*.022)}
          const x=W*.42+H*.12,y=H*.84;g.strokeStyle='#20151a';g.lineWidth=H*.006;g.beginPath();g.moveTo(x,y+H*.07);g.lineTo(x,y-H*.03);g.stroke();g.fillStyle='#ffce74';g.fillRect(x-H*.012,y-H*.035,H*.024,H*.035);lamp(x,y-H*.02,H*.24)})},
      swamp:()=>{this.layer(.2,(g,W,H)=>{ridge(g,W,H,.58,.05,tone(.18));for(let i=0;i<40;i++)pine(g,R()*W,H*.62,H*(.08+R()*.12),tone(.24))});
        this.layer(.4,(g,W,H)=>{const q=g.createLinearGradient(0,H*.62,0,H);q.addColorStop(0,css(mix(low,[70,86,60],.5)));q.addColorStop(1,css([20,30,24]));g.fillStyle=q;g.fillRect(0,H*.63,W,H);for(let i=0;i<50;i++){g.fillStyle=css(low,.12);g.fillRect(R()*W,H*(.65+R()*.33),W*.08*R(),2)}});
        const dead=(g,x,y,s,a,n,col)=>{g.strokeStyle=col;g.lineCap='round';g.lineWidth=s*.13;const x2=x+Math.cos(a)*s,y2=y+Math.sin(a)*s;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.3)*s*.5,y+Math.sin(a+.3)*s*.5,x2,y2);g.stroke();if(n>0){dead(g,x2,y2,s*.68,a-.45-R()*.3,n-1,col);dead(g,x2,y2,s*.62,a+.4+R()*.35,n-1,col)}};
        for(const [d,n,s] of [[.6,6,.13],[.95,3,.25]])this.layer(d,(g,W,H)=>{for(let i=0;i<n;i++){const x=(i+.2+R()*.5)/n*W,y=H*(.66+d*.25);dead(g,x,y,H*s*(.8+R()*.4),-1.57+(R()-.5)*.3,5,tone(d));g.fillStyle=tone(d);g.beginPath();g.ellipse(x,y+H*.02,H*s*.9,H*.035,0,0,7);g.fill()}});for(let i=0;i<5;i++)lamp(R()*W0,H0*(.6+R()*.25),H0*.09,'150,240,190')},
      desert:()=>{this.layer(.15,(g,W,H)=>{ridge(g,W,H,.62,.05,tone(.15));for(const [x,s] of [[.24,.2],[.36,.13]]){g.fillStyle=tone(.3);g.beginPath();g.moveTo(W*x-H*s,H*.66);g.lineTo(W*x,H*(.66-s*1.1));g.lineTo(W*x+H*s,H*.66);g.fill();g.fillStyle='rgba(60,20,20,.22)';g.beginPath();g.moveTo(W*x,H*(.66-s*1.1));g.lineTo(W*x+H*s,H*.66);g.lineTo(W*x+H*s*.2,H*.66);g.fill()}});
        this.layer(.5,(g,W,H)=>{const a=ridge(g,W,H,.75,.09,tone(.5),50,0);g.fillStyle='rgba(70,20,30,.16)';g.beginPath();g.moveTo(0,H);a.forEach(q=>g.lineTo(q[0]+W*.03,q[1]+H*.035));g.lineTo(W,H);g.fill()});
        this.layer(.85,(g,W,H)=>{ridge(g,W,H,.9,.07,tone(.85),50,0);for(const [x,hh] of [[.62,.4],[.69,.27],[.76,.46],[.84,.18]]){const w=H*.05;g.fillStyle=tone(.9,[176,128,88]);g.fillRect(W*x,H*(.93-hh),w,H*hh);g.fillRect(W*x-w*.2,H*(.93-hh),w*1.4,w*.35);g.fillStyle='rgba(60,20,30,.3)';g.fillRect(W*x+w*.6,H*(.93-hh),w*.4,H*hh)}g.fillStyle=tone(.9,[176,128,88]);g.fillRect(W*.6,H*.5,W*.12,H*.04)})},
      castle:()=>{this.layer(.2,(g,W,H)=>{ridge(g,W,H,.62,.12,tone(.15))});
        this.layer(.5,(g,W,H)=>{const c=tone(.55),y=H*.86,x=W*.5;ridge(g,W,H,.8,.08,tone(.5));for(const [o,w,hh] of [[-.62,.1,.42],[-.4,.08,.56],[-.16,.12,.66],[.1,.09,.76],[.3,.11,.5],[.52,.1,.4]])tower(g,x+o*H,y,H*w,H*hh,c);g.fillStyle=c;g.fillRect(x-H*.6,y-H*.28,H*1.2,H*.3);for(let i=0;i<18;i++)g.fillRect(x-H*.6+i*H*.068,y-H*.31,H*.036,H*.04);g.fillStyle='#120a12';g.beginPath();g.arc(x,y-H*.1,H*.055,Math.PI,0);g.lineTo(x+H*.055,y);g.lineTo(x-H*.055,y);g.fill();
          for(const o of [-.36,.145,.355]){g.fillStyle='#b02a30';const hx=x+o*H,hy=y-H*(o<0?.62:o<.2?.82:.56);g.fillRect(hx,hy,2,H*.09);g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo(hx+H*.04,hy+H*.03,hx+H*.09,hy+H*.01);g.lineTo(hx,hy+H*.05);g.fill()}});
        this.layer(1,(g,W,H)=>{ridge(g,W,H,.93,.04,tone(1));for(let i=0;i<10;i++){const x=R();if(Math.abs(x-.5)>.18)pine(g,x*W,H*1.02,H*(.2+R()*.24),tone(1,[22,20,34]))}})},
      tavern:()=>{this.layer(.2,(g,W,H)=>{let q=g.createRadialGradient(W*.5,H*.6,10,W*.5,H*.6,W*.7);q.addColorStop(0,'#8a4a2a');q.addColorStop(1,'#2c1414');g.fillStyle=q;g.fillRect(0,0,W,H);g.strokeStyle='rgba(20,6,6,.35)';g.lineWidth=2;for(let i=0;i<26;i++){g.beginPath();g.moveTo(i*W/25,0);g.lineTo(i*W/25,H*.78);g.stroke()}
          for(const x of [.16,.84]){g.fillStyle=css(mix(top,low,.5));g.fillRect(W*x-H*.11,H*.22,H*.22,H*.26);g.strokeStyle='#2a1210';g.lineWidth=H*.016;g.strokeRect(W*x-H*.11,H*.22,H*.22,H*.26);g.lineWidth=H*.008;g.beginPath();g.moveTo(W*x,H*.22);g.lineTo(W*x,H*.48);g.moveTo(W*x-H*.11,H*.35);g.lineTo(W*x+H*.11,H*.35);g.stroke()}
          const x=W*.5,y=H*.78;g.fillStyle='#5e4a48';g.beginPath();g.moveTo(x-H*.27,y);g.lineTo(x-H*.24,H*.36);g.lineTo(x-H*.12,0);g.lineTo(x+H*.12,0);g.lineTo(x+H*.24,H*.36);g.lineTo(x+H*.27,y);g.fill();g.fillStyle='rgba(20,8,12,.28)';for(let r=0;r<13;r++)for(let c=0;c<6;c++)if(R()<.5)g.fillRect(x-H*.22+c*H*.075+(r%2)*H*.03,H*.36+r*H*.032,H*.068,H*.027);g.fillStyle='#1a0a0a';g.beginPath();g.arc(x,H*.6,H*.14,Math.PI,0);g.lineTo(x+H*.14,y);g.lineTo(x-H*.14,y);g.fill();g.fillStyle='#3a1c12';g.fillRect(x-H*.29,H*.4,H*.58,H*.03);
          g.fillStyle='#3a1a10';g.fillRect(x-H*.1,y-H*.035,H*.2,H*.03);flame(g,x-H*.04,y-H*.03,H*.13);flame(g,x+H*.05,y-H*.03,H*.1);flame(g,x,y-H*.03,H*.17);lamp(x,y-H*.1,H*.85);
          g.fillStyle='#4a2418';g.fillRect(0,y,W,H);g.fillStyle='#220d0c';g.fillRect(0,0,W,H*.05);for(let i=0;i<6;i++)g.fillRect(i*W/5-H*.02,0,H*.045,H*.17)});
        this.layer(.8,(g,W,H)=>{for(const [x,s] of [[.24,1],[.77,1.1],[.03,1.2]]){const y=H*.84,w=H*.3*s;g.fillStyle='#2a100d';g.fillRect(W*x-w/2,y,w,H*.03);g.fillRect(W*x-w*.4,y,H*.025,H*.2);g.fillRect(W*x+w*.36,y,H*.025,H*.2);g.fillStyle='#c98a3c';g.fillRect(W*x-w*.2,y-H*.05,H*.035,H*.05);g.fillStyle='#fff0d0';g.fillRect(W*x-w*.21,y-H*.058,H*.04,H*.013);g.fillStyle='#27473e';g.fillRect(W*x+w*.12,y-H*.085,H*.024,H*.085);g.fillRect(W*x+w*.12+H*.007,y-H*.115,H*.01,H*.04);g.fillStyle='#f0dcc0';g.fillRect(W*x-H*.006,y-H*.045,H*.014,H*.045);flame(g,W*x+H*.001,y-H*.045,H*.026);lamp(W*x,y-H*.06,H*.2)}})},
      dungeon:()=>{this.layer(.15,(g,W,H)=>{g.fillStyle='#17131c';g.fillRect(0,0,W,H);const cx=W*.5,cy=H*.52;for(let i=0;i<8;i++){const k=Math.pow(.72,i),w=W*.56*k,hh=H*.56*k,s=1-i/8,v=v=>Math.round(v*(.28+.72*Math.pow(s,.7)));g.fillStyle=`rgb(${v(86)},${v(74)},${v(84)})`;g.fillRect(cx-w,cy-hh*1.1,w*2,hh*2);g.fillStyle=`rgb(${v(54)},${v(45)},${v(56)})`;const w2=w*.82;g.beginPath();g.moveTo(cx-w2,cy+hh*.9);g.lineTo(cx-w2,cy-hh*.2);g.quadraticCurveTo(cx-w2,cy-hh*.95,cx,cy-hh);g.quadraticCurveTo(cx+w2,cy-hh*.95,cx+w2,cy-hh*.2);g.lineTo(cx+w2,cy+hh*.9);g.fill();
            g.strokeStyle='rgba(8,4,12,.35)';g.lineWidth=Math.max(1,3*k);for(let r=1;r<8;r++){const y=cy-hh*1.05+r*hh*.25;for(const sd of [-1,1]){g.beginPath();g.moveTo(cx+sd*w,y);g.lineTo(cx+sd*w2,y);g.stroke()}}
            if(i%2===1&&i<6)for(const sd of [-1,1]){const x=cx+sd*w*.93,y=cy-hh*.12;g.fillStyle='#2a1612';g.fillRect(x-4*k,y,8*k,hh*.2);flame(g,x,y,H*.12*k);lamp(x,y-H*.04*k,H*.5*k)}}
          g.fillStyle='#050308';const k=.06;g.beginPath();g.ellipse(cx,cy,W*k*.7,H*k*1.1,0,0,7);g.fill();
          const q=g.createLinearGradient(0,H*.6,0,H);q.addColorStop(0,'rgba(20,14,24,0)');q.addColorStop(1,'rgba(70,56,66,.8)');g.fillStyle=q;g.beginPath();g.moveTo(cx-W*.04,cy+H*.05);g.lineTo(cx+W*.04,cy+H*.05);g.lineTo(W*.95,H);g.lineTo(W*.05,H);g.fill();g.strokeStyle='rgba(8,4,12,.5)';g.lineWidth=2;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(cx+i*W*.009,cy+H*.05);g.lineTo(cx+i*W*.115,H);g.stroke()}for(let i=0;i<7;i++){const y=cy+H*.05+H*.44*Math.pow(i/6,2),hw=W*.04+W*.42*Math.pow(i/6,2);g.beginPath();g.moveTo(cx-hw,y);g.lineTo(cx+hw,y);g.stroke()}});
        this.layer(1,(g,W,H)=>{g.fillStyle='#0c080f';for(const x of [0,1]){g.fillRect(x?W*.955:0,0,W*.045,H);g.fillRect(x?W*.94:0,H*.9,W*.06,H*.1)}g.strokeStyle='#1c141e';g.lineWidth=H*.012;for(const x of [.12,.86])for(let i=0;i<5;i++){g.beginPath();g.ellipse(W*x,H*(.02+i*.045),H*.01,H*.024,0,0,7);g.stroke()}})},
      cave:()=>{this.layer(.1,(g,W,H)=>{const q=g.createRadialGradient(W*.52,H*.55,10,W*.52,H*.55,W*.55);q.addColorStop(0,'#3f7d86');q.addColorStop(.4,'#24405a');q.addColorStop(1,'#100f20');g.fillStyle=q;g.fillRect(0,0,W,H);lamp(W*.52,H*.55,H*.6,'120,230,220')});
        const spikes=(d,col,n,s)=>this.layer(d,(g,W,H)=>{g.fillStyle=col;for(const up of [0,1]){g.beginPath();g.moveTo(0,up?H:0);for(let i=0;i<=n;i++){const x=i/n,edge=Math.abs(x-.52)*2,b=(.06+.24*edge*edge*s),l=R()*.22*s;const y=up?1-b*.7:b,p=up?y-l*.6:y+l;g.lineTo((x-.4/n)*W,y*H);g.lineTo(x*W,p*H);g.lineTo((x+.4/n)*W,y*H)}g.lineTo(W,up?H:0);g.fill()}});
        spikes(.3,'#1f3148',30,.8);this.layer(.45,(g,W,H)=>{const q=g.createLinearGradient(0,H*.7,0,H);q.addColorStop(0,'#4a9a9c');q.addColorStop(1,'#12253a');g.fillStyle=q;g.beginPath();g.ellipse(W*.52,H*.86,W*.34,H*.13,0,0,7);g.fill();for(let i=0;i<22;i++){g.fillStyle=`rgba(190,255,245,${.1+R()*.25})`;g.fillRect(W*(.28+R()*.44),H*(.78+R()*.15),W*.05*R(),2)}
          for(const [x,y,s,c] of [[.2,.82,.17,'#57d3c6'],[.25,.86,.11,'#9af0e2'],[.8,.8,.2,'#c472c8'],[.85,.85,.13,'#eaa8e6'],[.75,.86,.09,'#a85cb4']]){for(const [a,k] of [[-.5,.6],[-.18,1],[.2,.85],[.55,.5]]){g.save();g.translate(W*x,H*y);g.rotate(a);g.fillStyle=c;const w=H*s*.13,hh=H*s*k;g.beginPath();g.moveTo(-w,0);g.lineTo(-w,-hh*.8);g.lineTo(0,-hh);g.lineTo(w,-hh*.8);g.lineTo(w,0);g.fill();g.fillStyle='rgba(10,10,40,.28)';g.beginPath();g.moveTo(w*.2,0);g.lineTo(w*.2,-hh*.86);g.lineTo(w,-hh*.8);g.lineTo(w,0);g.fill();g.restore()}lamp(W*x,H*(y-s*.5),H*s*1.6,x<.5?'110,240,225':'230,130,235')}});
        spikes(1,'#0c0b18',17,1.2)},
      temple:()=>{this.layer(.15,(g,W,H)=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1d1630');q.addColorStop(1,'#5b4358');g.fillStyle=q;g.fillRect(0,0,W,H);const x=W*.5,y=H*.33,r=H*.2,cs=['#d64541','#f2b34a','#4aa3a0','#7e59a8','#e58a4f','#3f6fb0'];for(let k=3;k>0;k--)for(let i=0;i<12;i++){g.fillStyle=cs[(i*5+k*2)%6];g.beginPath();g.moveTo(x,y);g.arc(x,y,r*k/3,i*Math.PI/6+.025,(i+1)*Math.PI/6-.025);g.fill()}g.strokeStyle='#150c1c';g.lineWidth=H*.012;for(const k of [1/3,2/3,1]){g.beginPath();g.arc(x,y,r*k,0,7);g.stroke()}g.fillStyle='#fff1c9';g.beginPath();g.arc(x,y,r*.12,0,7);g.fill();lamp(x,y,H*.7,'255,200,150');
          g.globalAlpha=.14;g.fillStyle='#ffdf9e';g.beginPath();g.moveTo(x-r*.7,y+r*.6);g.lineTo(x+r*.7,y+r*.6);g.lineTo(x+H*.5,H);g.lineTo(x-H*.5,H);g.fill();g.globalAlpha=1;
          g.fillStyle='#3a2a3e';g.fillRect(0,H*.8,W,H);for(let i=0;i<4;i++){g.fillStyle=['#4b3850','#574259','#644d63','#73596e'][i];g.fillRect(x-H*(.42-i*.07),H*(.84-i*.035),H*(.84-i*.14),H*.036)}
          g.fillStyle='#2a1c30';g.beginPath();g.moveTo(x-H*.075,H*.735);g.lineTo(x-H*.075,H*.53);g.lineTo(x-H*.05,H*.57);g.lineTo(x,H*.49);g.lineTo(x+H*.05,H*.57);g.lineTo(x+H*.075,H*.53);g.lineTo(x+H*.075,H*.735);g.fill();g.fillStyle='#a5333a';g.fillRect(x-H*.05,H*.6,H*.1,H*.08);g.fillStyle='#8f2a33';g.beginPath();g.moveTo(x-H*.05,H*.735);g.lineTo(x+H*.05,H*.735);g.lineTo(x+H*.2,H);g.lineTo(x-H*.2,H);g.fill()});
        for(const [d,ks,c] of [[.4,[.3,.7],'#6a5268'],[.65,[.18,.82],'#4d394f'],[1,[.03,.97],'#2a1c30']])this.layer(d,(g,W,H)=>{for(const k of ks){const w=H*(.07+d*.09),x=W*k;g.fillStyle=c;g.fillRect(x-w/2,0,w,H*(.8+d*.2));g.fillRect(x-w*.7,H*(.76+d*.2),w*1.4,H*.06);g.fillRect(x-w*.7,H*.05,w*1.4,H*.05);g.fillStyle='rgba(255,220,170,.13)';g.fillRect(k<.5?x+w*.26:x-w/2,0,w*.24,H);g.fillStyle='rgba(0,0,0,.18)';for(let i=1;i<4;i++)g.fillRect(x-w/2+i*w/4,H*.1,w*.04,H*(.66+d*.2));if(d<1){flame(g,x,H*.52,H*.06);lamp(x,H*.49,H*.25)}}})},
      inferno:()=>{this.layer(.2,(g,W,H)=>{for(let i=0;i<9;i++){const x=(i+R()*.7)/9*W,s=H*(.25+R()*.3);g.fillStyle=css([86,20,20]);g.beginPath();g.moveTo(x-s*.3,H*.75);g.quadraticCurveTo(x-s*.05,H*.6,x,H*.72-s);g.quadraticCurveTo(x+s*.08,H*.6,x+s*.3,H*.75);g.fill()}g.fillStyle='#561414';g.fillRect(0,H*.72,W,H)});
        this.layer(.5,(g,W,H)=>{const q=g.createLinearGradient(0,H*.74,0,H);q.addColorStop(0,'#ffb648');q.addColorStop(1,'#d63d16');g.fillStyle=q;g.fillRect(0,H*.75,W,H);g.fillStyle='#4a1012';for(let i=0;i<26;i++){g.beginPath();g.ellipse(R()*W,H*(.77+R()*.22),W*(.03+R()*.05),H*(.008+R()*.016),0,0,7);g.fill()}lamp(W*.5,H*.85,W*.55,'255,110,30')});
        this.layer(.9,(g,W,H)=>{g.fillStyle='#1c070c';for(const [x,s] of [[.08,.75],[.24,.42],[.74,.5],[.93,.85]]){g.beginPath();g.moveTo(W*x-H*.13,H);g.lineTo(W*x-H*.06,H*(1-s*.6));g.lineTo(W*x-H*.02,H*(1-s));g.lineTo(W*x+H*.03,H*(1-s*.75));g.lineTo(W*x+H*.05,H*(1-s*.8));g.lineTo(W*x+H*.15,H);g.fill()}g.strokeStyle='#1c070c';g.lineWidth=H*.02;g.beginPath();g.moveTo(W*.24,H*.62);g.quadraticCurveTo(W*.5,H*.76,W*.74,H*.54);g.stroke();for(let i=1;i<12;i++){const t=i/12,x=W*(.24+.5*t),y=H*((1-t)*(1-t)*.62+2*t*(1-t)*.76+t*t*.54);g.fillRect(x,y-H*.05,H*.007,H*.05)}})},
      feywild:()=>{const shroom=(g,x,y,s,c,d)=>{g.fillStyle=tone(d,[226,206,224]);g.beginPath();g.moveTo(x-s*.09,y);g.quadraticCurveTo(x-s*.02,y-s*.5,x-s*.07,y-s*.85);g.lineTo(x+s*.07,y-s*.85);g.quadraticCurveTo(x+s*.05,y-s*.5,x+s*.12,y);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(x-s*.5,y-s*.72);g.quadraticCurveTo(x-s*.42,y-s*1.25,x,y-s*1.28);g.quadraticCurveTo(x+s*.44,y-s*1.25,x+s*.5,y-s*.72);g.quadraticCurveTo(x,y-s*.88,x-s*.5,y-s*.72);g.fill();g.fillStyle='rgba(255,240,220,.65)';for(const [a,b,r] of [[-.25,-.95,.05],[.02,-1.1,.07],[.25,-.92,.045],[-.05,-.92,.035]]){g.beginPath();g.ellipse(x+a*s,y+b*s,r*s*1.2,r*s,0,0,7);g.fill()}lamp(x,y-s*.75,s*.8,'255,150,220')};
        this.layer(.2,(g,W,H)=>{ridge(g,W,H,.62,.1,tone(.15));for(let i=0;i<9;i++)shroom(g,R()*W,H*.68,H*(.1+R()*.13),tone(.3,[180,80,160]),.3)});
        this.layer(.55,(g,W,H)=>{ridge(g,W,H,.77,.06,tone(.5));shroom(g,W*.2,H*.84,H*.42,'#c8508c',.6);shroom(g,W*.32,H*.86,H*.2,'#5bb8b4',.6);shroom(g,W*.74,H*.84,H*.34,'#e07a5a',.6)});
        this.layer(1,(g,W,H)=>{ridge(g,W,H,.92,.05,tone(1));shroom(g,W*.9,H*1.04,H*.66,'#8c3a8e',.9);shroom(g,W*.04,H*1.02,H*.3,'#d9566e',.9);g.strokeStyle=tone(1,[30,60,70]);g.lineWidth=3;for(let i=0;i<90;i++){const x=R()*W;g.beginPath();g.moveTo(x,H);g.quadraticCurveTo(x,H*.95,x+(R()-.5)*30,H*(.88+R()*.06));g.stroke()}})}
    };
    if(p!=='coast')this.beam=this.house=null;
    (P[p]||P.forest)(); this.seedWeather();this.water();
  }
  seedWeather(){const w=this.s?.weather,n={rain:170,storm:280,snow:150,embers:80,spores:60,fog:9}[w]||0;this.parts=[];for(let i=0;i<n;i++)this.parts.push({x:Math.random(),y:Math.random(),z:.35+Math.random()*.65,s:Math.random()*9});if(this.s?.place==='inferno'&&!n)for(let i=0;i<40;i++)this.parts.push({x:Math.random(),y:Math.random(),z:Math.random(),s:Math.random()*9})}
  step(dt,t){
    this.px+=(this.tpx-this.px)*.05; if(this.fade<1)this.fade=Math.min(1,this.fade+dt/1.4); this.flash*=.88; this.shake*=.9;
    const w=this.s.weather; if(w==='storm'&&Math.random()<dt*.09){this.flash=1;this.onflash?.()}
    for(const p of this.parts){
      if(w==='rain'||w==='storm'){p.y+=dt*(1.5+p.z);p.x-=dt*(w==='storm'?.42:.12)}
      else if(w==='snow'){p.y+=dt*.1*(.5+p.z);p.x+=Math.sin(t/1300+p.s)*dt*.03}
      else if(w==='fog'){p.x+=dt*.014*p.z}
      else if(w==='spores'){p.y-=dt*.02*p.z;p.x+=Math.sin(t/1700+p.s)*dt*.02}
      else{p.y-=dt*.13*(.4+p.z);p.x+=Math.sin(t/600+p.s)*dt*.05}
      if(p.y>1.05){p.y=-.05;p.x=Math.random()*1.3} if(p.y<-.05){p.y=1.05;p.x=Math.random()} if(p.x<-.2)p.x+=1.4; if(p.x>1.3)p.x-=1.6;
    }
  }
  draw(t){
    const g=this.g,{W,H}=this; if(!this.s||!this.layers&&!this.card)return; g.setTransform(1,0,0,1,0,0);const dt=Math.min(.1,Math.max(0,(t-(this.dt0||t))/1000));this.dt0=t;
    if(this.sea){if(this.still)this.sea.L=this.sea.goal;else this.sea.step(dt)}
    if(this.card){this.card.draw(g,W,H,dt,!!this.sea&&!this.sea.dead);this.sea?.draw(t,W,H);return}
    const sh=this.shake>.02?(Math.random()-.5)*this.shake*H*.03:0, sway=this.still?0:Math.sin(t/9000)*.35;
    for(const l of this.layers)g.drawImage(l.c,-W*.04-(this.px+sway)*W*.03*l.depth+sh*l.depth,sh*l.depth);
    g.globalCompositeOperation='lighter';
    if(this.beam&&this.day<.85){const a=t/2600,x=this.beam.x-W*.04-(this.px+sway)*W*.03*.65,y=this.beam.y,sx=Math.cos(a),L=W*.9*sx,wd=H*.1*Math.abs(sx)+4;const q=g.createLinearGradient(x,y,x+L,y);q.addColorStop(0,`rgba(255,226,150,${.5*(1-this.day)})`);q.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=q;g.beginPath();g.moveTo(x,y);g.lineTo(x+L,y-wd);g.lineTo(x+L,y+wd);g.fill()}
    for(const l of this.lights){const f=.75+.25*Math.sin(t/130+l.s)*Math.sin(t/310+l.s*2),r=l.r*(.92+.08*f),x=l.x-W*.04;const q=g.createRadialGradient(x,l.y,0,x,l.y,r);q.addColorStop(0,`rgba(${l.c},${.34*f})`);q.addColorStop(1,`rgba(${l.c},0)`);g.fillStyle=q;g.fillRect(x-r,l.y-r,r*2,r*2)}
    g.globalCompositeOperation='source-over';
    const w=this.s.weather, inside=INDOOR.includes(this.s.place);
    if((w==='rain'||w==='storm')&&!inside){g.fillStyle=`rgba(16,20,44,${w==='storm'?.34:.18})`;g.fillRect(0,0,W,H);g.strokeStyle='rgba(206,222,240,.42)';g.lineWidth=Math.max(1,H/420);g.beginPath();const sl=w==='storm'?.24:.09;for(const p of this.parts){const x=p.x*W,y=p.y*H,l=H*.05*p.z;g.moveTo(x,y);g.lineTo(x-l*sl*2,y+l)}g.stroke()}
    else if(w==='snow'&&!inside){g.fillStyle='rgba(250,250,255,.88)';for(const p of this.parts){g.beginPath();g.arc(p.x*W,p.y*H,H*.0055*p.z+.6,0,7);g.fill()}}
    else if(w==='fog'){for(const p of this.parts){const x=p.x*W,y=H*(.45+p.y*.5),r=W*.3*p.z;g.save();g.translate(x,y);g.scale(1,.26);const q=g.createRadialGradient(0,0,0,0,0,r);const c=inside?'150,140,160':this.low.map(v=>Math.round(v*.5+110)).join();q.addColorStop(0,`rgba(${c},.36)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore()}}
    else if(w==='spores'){g.globalCompositeOperation='lighter';for(const p of this.parts){const a=.5+.5*Math.sin(t/700+p.s);g.fillStyle=`rgba(150,250,225,${.16*a})`;g.beginPath();g.arc(p.x*W,p.y*H,H*.018*p.z,0,7);g.fill();g.fillStyle=`rgba(230,255,245,${.85*a})`;g.beginPath();g.arc(p.x*W,p.y*H,H*.004*p.z+.6,0,7);g.fill()}g.globalCompositeOperation='source-over'}
    else if(w==='embers'||this.s.place==='inferno'){g.fillStyle='#ffb35a';for(const p of this.parts){g.globalAlpha=.4+.6*Math.abs(Math.sin(t/400+p.s));g.fillRect(p.x*W,p.y*H,H*.007*p.z+1,H*.007*p.z+1)}g.globalAlpha=1}
    if(this.flash>.03){g.fillStyle=`rgba(226,232,255,${this.flash*.7})`;g.fillRect(0,0,W,H)}
    if(this.s.tension>5){const a=(this.s.tension-5)/5,b=.75+.25*Math.sin(t/(900-a*450));const q=g.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,W*.65);q.addColorStop(0,'rgba(110,0,10,0)');q.addColorStop(1,`rgba(110,0,10,${.55*a*b})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
    if(this.old&&this.fade<1){g.globalAlpha=1-this.fade;g.drawImage(this.old,0,0,W,H);g.globalAlpha=1}else this.old=null;
    this.sea?.draw(t,W,H);
  }
}
