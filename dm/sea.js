// Living water. A small shader lays a real sea over any painted scene: what lies under the surface bends and sinks into
// green dark, what stands above it can be mirrored, and a lighthouse can sweep the whole picture.
const SEA_FS=`precision highp float;uniform sampler2D T;uniform vec2 R,O;uniform float t,L,M,S,B,b;varying vec2 u;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float caus(vec2 p){float a=1.-abs(2.*n(p+vec2(t*.32,t*.21))-1.),c=1.-abs(2.*n(p*1.6-vec2(t*.27,-t*.18)+7.)-1.);return pow(a*c,3.5);}
void main(){float as=R.x/R.y;vec2 p=vec2(u.x*as,u.y);float am=(.0045+.011*S)*(1.-.75*M);
 float s=L+am*(sin(p.x*5.+t*1.1)+.6*sin(p.x*11.-t*1.7)+.35*sin(p.x*27.+t*2.6)),d=s-u.y,a=0.;vec3 c=vec3(0);
 if(d>0.){float dep=smoothstep(0.,.8,d);
  vec2 w=vec2(n(p*8.+vec2(0.,t*.9))-.5,n(p*8.+vec2(5.,-t*.8))-.5)*(.012+.03*min(d,.5));
  vec3 re=texture2D(T,clamp(u+vec2(w.x/as,w.y),0.,1.)).rgb;
  vec3 tank=re*mix(vec3(.66,1.,.95),vec3(.13,.40,.44),dep)+vec3(0.,.055,.06)*(1.-.4*dep);
  tank+=vec3(.55,1.,.86)*caus(vec2(p.x*7.,d*10.+u.y*2.))*exp(-d*3.4)*.8;
  float ray=n(vec2(p.x*5.+d*2.4,t*.25))*n(vec2(p.x*13.+d*3.2,t*.4+3.));tank+=vec3(.35,.75,.68)*ray*exp(-d*2.2)*.55;
  for(int i=0;i<2;i++){float k=float(i);vec2 g=p*(16.+k*13.)+vec2(sin(t*.3+k)*.6,-t*(.22+.12*k)),id=floor(g),f=fract(g)-.5;float r=h(id+k*31.);if(r>.9)tank+=vec3(.6,.9,.85)*.5*smoothstep(.11*r,0.,length(f-(vec2(h(id+3.),h(id+9.))-.5)*.6));}
  float z=1./(.05+d),rip=n(vec2(p.x*(3.+z*.5)+t*.2,z*3.4+t*1.5))-.5,rp=n(vec2(p.x*(7.+z)-t*.3,z*7.+t*2.3))-.5;
  vec2 mu=vec2(u.x+(rip*.6+rp*.4)*(.006+.13*d),s+d*1.05+rip*.10*d);
  vec3 sea=texture2D(T,clamp(mu,0.,1.)).rgb*mix(.92,.34,smoothstep(0.,.42,d))+vec3(.004,.05,.058)*(1.-.5*dep);
  sea+=vec3(.5,.85,.8)*smoothstep(.27,.5,rip+rp*.55)*.18*exp(-d*3.);
  c=mix(tank,sea,M);a=1.;
  c+=vec3(.6,.95,.86)*smoothstep(.0055,0.,d)*mix(.62,.16,M);c*=1.-.35*smoothstep(.004,.012,d)*smoothstep(.03,.012,d)*(1.-M);
 }else{float f=exp(d*26.)*(.10+.10*n(vec2(p.x*4.-t*.25,u.y*9.+t*.1)));c+=vec3(.62,.86,.82)*f*step(.001,L);a+=f*.5*step(.001,L);}
 if(B>0.){vec2 q=vec2((u.x-O.x)*as,u.y-O.y);float r=length(q)+.001,fx=sin(b),fz=cos(b),an=abs(atan(q.y+.05*abs(q.x),q.x*(fx<0.?-1.:1.)));
  float wd=.05+.6*pow(abs(fz),5.),bm=smoothstep(wd,0.,an)*exp(-r*.62)*(.3+.7*abs(fx)),gl=pow(max(fz,0.),22.)*(exp(-r*1.7)*1.5+.16);
  bm*=.72+.56*n(p*4.+vec2(t*.3,0.));c*=1.-.5*B*(1.-min(1.,bm*1.4+gl));c+=vec3(1.,.84,.5)*(bm*1.15+gl*1.5)*B;}
 gl_FragColor=vec4(c,a);}`;
class Sea{
  static make(cv){try{const c=document.createElement('canvas');c.className='gl';c.setAttribute('aria-hidden','true');const g=c.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});if(!g)return null;return new Sea(cv,c,g)}catch{return null}}
  constructor(src,c,g){this.src=src;this.c=c;this.g=g;this.L=0;this.goal=0;this.M=0;this.mGoal=0;this.S=0;this.lamp=0;this.lampT=0;this.O=[.5,1.02];this.run=null;this.small=document.createElement('canvas');this.sg=this.small.getContext('2d');this.q=1;this.slow=0;
    const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x},p=g.createProgram();
    g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));g.attachShader(p,sh(g.FRAGMENT_SHADER,SEA_FS));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
    g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);
    this.u={};for(const k of ['R','O','t','L','M','S','B','b'])this.u[k]=g.getUniformLocation(p,k);src.after(c);c.addEventListener('webglcontextlost',()=>{this.dead=true;c.style.display='none'})}
  // go([[level, seconds], ...]) plays a tide by hand, then the sea returns to where the story has it
  go(steps){this.run={steps:steps.slice(),from:this.L,t:0}}
  sweep(turns=1){this.lamp=turns*Math.PI*2;this.lampT=0;this.lampA=turns*Math.PI*2}
  step(dt){if(this.run){const r=this.run,[to,s]=r.steps[0];r.t+=dt;const k=Math.min(1,r.t/s),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;this.L=r.from+(to-r.from)*e;if(k>=1){const f=r.steps.shift()[2];r.from=to;r.t=0;if(!r.steps.length)this.run=null;f?.()}}
    else this.L+=(this.goal-this.L)*Math.min(1,dt*.7);this.M+=(this.mGoal-this.M)*Math.min(1,dt*1.6);if(this.lamp>0)this.lamp=Math.max(0,this.lamp-dt*1.35)}
  draw(t,W,H){if(this.dead)return;const g=this.g,on=this.L>.002||this.lamp>0;if(!on){if(!this.off){this.off=1;this.c.style.visibility='hidden'}return}if(this.off!==0){this.off=0;this.c.style.visibility=''}
    const k=Math.min(1,1280/W)*this.q,w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k));if(this.c.width!==w||this.c.height!==h){this.c.width=this.small.width=w;this.c.height=this.small.height=h;g.viewport(0,0,w,h)}
    const a=performance.now();this.sg.drawImage(this.src,0,0,w,h);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.small);const u=this.u;g.uniform2f(u.R,w,h);g.uniform2f(u.O,...this.O);g.uniform1f(u.t,(t/1000)%3600);g.uniform1f(u.L,this.L<=.002?-1:this.L);g.uniform1f(u.M,this.M);g.uniform1f(u.S,this.S);
    const x=this.lampA-this.lamp;g.uniform1f(u.B,this.lamp>0?Math.min(1,x/.8,this.lamp/.8):0);g.uniform1f(u.b,x+.4);g.drawArrays(g.TRIANGLES,0,3);
    // on a slow device the water gets coarser before anything stutters
    if(performance.now()-a>22){if(++this.slow>12&&this.q>.4){this.q*=.72;this.slow=0}}else if(this.slow>0)this.slow-=.5}
  free(){this.g.getExtension('WEBGL_lose_context')?.loseContext()}
}

// A night sea with words that rise out of it: the opening titles, and the sky behind the credits.
class Card{
  constructor(o){Object.assign(this,{title:'',sub:'',hold:5,horizon:.37,rise:true},o);this.t=0}
  bake(W,H,serif){if(document.fonts&&!document.fonts.check('40px "IM Fell DW Pica"')&&!this.asked){this.asked=1;document.fonts.load('40px "IM Fell DW Pica"').then(()=>this.W=0,()=>{})}this.W=W;this.H=H;const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return[c,c.getContext('2d')]};let g;[this.bg,g]=mk();const hz=H*(1-this.horizon);let q=g.createLinearGradient(0,0,0,hz);q.addColorStop(0,'#020f13');q.addColorStop(.62,'#0a333b');q.addColorStop(1,'#2a7378');g.fillStyle=q;g.fillRect(0,0,W,H);
    let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<190;i++){g.fillStyle=`rgba(238,246,232,${(.15+.75*R()).toFixed(2)})`;const z=(R()<.07?2.6:1.1)*H/900+.4;g.fillRect(R()*W,R()*hz*.8,z,z)}
    const mx=W*.5,my=hz*.44,mr=Math.min(W,H)*.15;q=g.createRadialGradient(mx,my,mr*.6,mx,my,mr*5);q.addColorStop(0,'rgba(214,236,220,.34)');q.addColorStop(1,'rgba(214,236,220,0)');g.fillStyle=q;g.fillRect(0,0,W,H);g.fillStyle='#dfe8d6';g.globalAlpha=.24;g.beginPath();g.arc(mx,my,mr,0,7);g.fill();g.globalAlpha=1;
    for(let i=0;i<16;i++){const x=R()*W,y=hz*(.82+R()*.2),r=W*(.14+R()*.22);g.save();g.translate(x,y);g.scale(1,.11);q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,'rgba(168,208,200,.2)');q.addColorStop(1,'rgba(168,208,200,0)');g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore()}
    [this.tx,g]=mk();if(!this.title)return;let z=Math.min(H*.17,W*.115),lines;const wrap=()=>{g.font=`${z}px ${serif}`;lines=[];let l='';for(const w of this.title.split(/\s+/)){if(l&&g.measureText(l+' '+w).width>W*.84){lines.push(l);l=w}else l+=(l?' ':'')+w}lines.push(l)};wrap();while((lines.length*z*1.02>hz*.6||lines.some(l=>g.measureText(l).width>W*.9))&&z>14){z*=.93;wrap()}
    g.textAlign='center';g.textBaseline='alphabetic';const sz=Math.max(13,z*.3),base=hz-H*.045-(this.sub?sz*1.7:0);this.top=base-lines.length*z*1.02;g.shadowColor='rgba(255,214,130,.55)';g.shadowBlur=z*.35;g.fillStyle='#f6efda';lines.forEach((l,i)=>g.fillText(l,W/2,base-(lines.length-1-i)*z*1.02));g.shadowBlur=z*.12;if(this.sub){let y=sz;g.font=`${y}px ${serif}`;while(g.measureText(this.sub).width>W*.9&&y>10)g.font=`${--y}px ${serif}`;g.fillStyle='#ffd98a';g.fillText(this.sub,W/2,hz-H*.045)}}
  draw(g,W,H,dt,gl){if(this.W!==W||this.H!==H)this.bake(W,H,'"IM Fell DW Pica",Georgia,serif');this.t+=dt;const e=x=>x<=0?0:x>=1?1:1-Math.pow(1-x,3),hz=H*(1-this.horizon),span=hz-(this.top||hz)+H*.08,up=this.rise?e((this.t-1.1)/3.6):1,dn=this.hold<1e8?e((this.t-1.1-3.6-this.hold)/2.4):0;
    g.globalAlpha=1;g.drawImage(this.bg,0,0);const y=(1-up)*span+dn*span+Math.sin(this.t*.9)*H*.003;if(this.title&&up>0&&dn<1)g.drawImage(this.tx,0,y);if(!gl){const q=g.createLinearGradient(0,hz,0,H);q.addColorStop(0,'#1d5a60');q.addColorStop(1,'#041318');g.fillStyle=q;g.fillRect(0,hz,W,H-hz)}
    const f=1-Math.min(1,this.t/1.6);if(f>0){g.fillStyle=`rgba(2,10,12,${f})`;g.fillRect(0,0,W,H)}}
}
