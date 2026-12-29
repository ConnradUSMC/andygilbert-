/* ---------- painted faces ----------
   Every character has a painting. The gallery in faces/ is for heroes and anyone newly made; paintings made for one
   campaign live in the DM's own data (faces/<id>), and reach a player's screen only when that person is seen.
   A face is named by a key: g:<name> is in the gallery, d:<id> is the DM's own, t:<code> is one that players were sent. */
// where the mouth and the eyes are, as parts of the picture: m [x, y, half its width], e [x, y, size]; w: water moves it instead
const GAL={human_f_y:{m:[[0.503,0.465,0.049]],e:[[0.431,0.327,0.03],[0.566,0.323,0.031]]},human_m_y:{m:[[0.5,0.468,0.048]],e:[[0.433,0.33,0.028],[0.558,0.322,0.029]]},human_f_m:{m:[[0.502,0.468,0.046]],e:[[0.437,0.34,0.026],[0.559,0.337,0.026]]},human_m_m:{m:[[0.503,0.442,0.048]],e:[[0.437,0.301,0.026],[0.552,0.294,0.026]]},human_f_o:{m:[[0.503,0.467,0.049]],e:[[0.439,0.32,0.028],[0.561,0.315,0.028]]},human_m_o:{m:[[0.503,0.421,0.042]],e:[[0.444,0.292,0.024],[0.552,0.288,0.025]]},elf_f_y:{m:[[0.505,0.467,0.045]],e:[[0.437,0.333,0.029],[0.568,0.332,0.03]]},elf_m_y:{m:[[0.506,0.529,0.061]],e:[[0.426,0.348,0.035],[0.578,0.342,0.036]]},elf_f_m:{m:[[0.49,0.468,0.049]],e:[[0.414,0.333,0.029],[0.547,0.324,0.031]]},elf_m_o:{m:[[0.509,0.606,0.059]],e:[[0.432,0.436,0.034],[0.58,0.433,0.034]]},dwarf_f_m:{m:[[0.509,0.536,0.069]],e:[[0.418,0.353,0.039],[0.587,0.347,0.039]]},dwarf_m_m:{m:[[0.515,0.516,0.053]],e:[[0.44,0.353,0.03],[0.575,0.351,0.03]]},dwarf_m_o:{m:[[0.501,0.447,0.046]],e:[[0.439,0.303,0.028],[0.561,0.3,0.029]]}};
const FACES={}, FaceCss={sheet:null,done:{},
  // each picture is one style rule, so it is in the page once however often it is shown
  add(key){const c=clsOf(key);if(!c||this.done[c])return c;const g=key.slice(2),u=key[0]==='g'?GAL[g]&&'faces/'+g+'.webp':FACES[g]?.u;if(!u){if(key[0]!=='g')Faces.want(key);return c}
    const z=zoomOf(lmOf(key));this.sheet??=document.head.appendChild(document.createElement('style'));this.sheet.sheet.insertRule(`.f-${c}{background-image:url("${u}");--z:${z[0]}%;--zx:${z[1]}%;--zy:${z[2]}%}`,0);this.done[c]=1;return c}};
const clsOf=k=>{const m=/^([gdt]):([\w-]{1,60})$/.exec(k||'');return m?m[1]+'-'+m[2]:''};
const lmOf=k=>(k[0]==='g'?GAL[k.slice(2)]:FACES[k.slice(2)]?.lm)||{};
// small pictures are cropped to the head
function zoomOf(l){const M=l.m||[],E=l.e||[];if(!M.length||!E.length||l.n)return[l.w?125:112,50,l.w?35:40];const ys=E.reduce((a,e)=>a+e[1],0)/E.length,xs=E.reduce((a,e)=>a+e[0],0)/E.length,h=Math.max(.06,M[0][1]-ys),s=clamp(.8/(3.1*h),1.05,1.9),at=(c,o)=>clamp((c*s-o)/(s-1)*100,0,100);return[s*100,at(xs,.5),at(ys+h*.35,.5)].map(v=>+v.toFixed(1))}
const img4=(key,x='')=>{const c=FaceCss.add(key);return `<svg class="face${c?' f-'+c:''} ${x}" viewBox="0 0 64 64" aria-hidden="true"></svg>`};

/* which painting someone has */
const FAMILY=[[/tabaxi|catfolk/,'tabaxi'],[/half-orc|\borc\b/,'orc'],[/kenku|aarakocra|\braven|\bcrow/,'raven'],[/tortle|turtle/,'tortle'],[/lizardfolk|kobold/,'lizard'],[/dragonborn/,'dragonborn'],[/triton|genasi|locathah|merrow|sahuagin|sea elf/,'triton'],[/tiefling/,'tiefling'],[/firbolg/,'firbolg'],[/goblin/,'goblin'],[/halfling/,'halfling'],[/gnome/,'gnome'],[/dwarf/,'dwarf'],[/elf|drow/,'elf'],[/\bghost|translucent/,'ghost'],[/drowned|skeleton|undead/,'undead'],[/\bhag\b/,'fey'],[/\bdog\b|hound|wolf/,'beast'],[/warforged|golem/,'construct'],[/no face|faceless|hooded figure|the shadow just|never seen/,'shadow']];
const hashOf=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
// woman or man, old or young, from everything written about them; what kind of people they are, only from what can be seen
function traits(n){const t=[n.name,n.role,n.look,n.want,n.secret,n.cls].filter(Boolean).join(' ').toLowerCase(),kind=(String(n.role||'')+' '+String(n.look||'')).toLowerCase(),cnt=w=>(t.match(new RegExp('\\b('+w+')\\b','g'))||[]).length,of=w=>new RegExp('\\b('+w+')').test(kind);
  return{fem:cnt('she|her|hers|herself|woman|women|wife|daughter|sister|mother|widow|widows|girl|lady|queen|seamstress')>cnt('he|his|him|himself|man|husband|brother|father|priest|king|lord|boy|brothers'),old:!/looks (fifty|forty|young)/.test(kind)&&(/^old |^elder /i.test(n.name)||of('old|elder|very old|ancient|white beard|a hundred|widow')||/ninety|graying|white hair/.test(kind)),young:/\b1\d\b|young|boy|girl|child/.test(kind)}}
function matchFace(n){const kind=(String(n.role||'')+' '+String(n.look||'')+' '+String(n.cls||'')).toLowerCase(),fam=(FAMILY.find(f=>f[0].test(kind))||['','human'])[1],t=traits(n),want=(t.fem?'f':'m'),age=t.old?'o':t.young?'y':'m',all=Object.keys(GAL),near=(k,a)=>{const p=k.split('_');return p[0]===fam&&(!p[1]||(p[1]===want&&(!a||p[2]===a)))};
  let l=all.filter(k=>near(k,age));if(!l.length)l=all.filter(k=>near(k));if(!l.length)l=all.filter(k=>k.split('_')[0]===fam);if(!l.length)l=all;return l.length?'g:'+l[hashOf(n.name)%l.length]:''}
// a hero's own words may say nothing about looks, so without a hint any adventurer will do
const HEROIC=()=>Object.keys(GAL).filter(k=>/^(human|elf|dwarf)_/.test(k));// for a hero nobody has described yet
const okPic=k=>/^g:[\w-]+$/.test(k||'')&&!!GAL[k.slice(2)];
const mine=id=>(S.cid==='own'?'':S.cid+'-')+id;// a painting belongs to one person in one campaign
const GUESS=new WeakMap;// kept beside the person, never inside, so it is not saved with the campaign
function picOf(n){if(!n)return '';if(okPic(n.pic))return n.pic;if(n.id&&FACES[mine(n.id)])return 'd:'+mine(n.id);const s=[n.name,n.role,n.look,n.cls].join('|');let g=GUESS.get(n);if(g?.s!==s)GUESS.set(n,g={s,k:matchFace(n)});return g.k}
function heroKey(p){if(okPic(p.pic))return p.pic;if(FACES[mine(p.id)])return 'd:'+mine(p.id);const k=String(p.cls||'')+' '+String(p.note||'').slice(0,300);if(FAMILY.slice(0,14).some(f=>f[0].test(k.toLowerCase())))return matchFace({name:p.name+p.id,cls:k});const l=HEROIC();return l.length?'g:'+l[hashOf(p.name+p.id)%l.length]:''}
const beastKey=name=>{const k=mine('b-'+String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));return FACES[k]?'d:'+k:''};
const face=n=>img4(n.key||picOf(n));

/* loading them, and passing one on to the players' screens */
const toBlob=v=>{try{const [h,b]=v.split(','),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type:/data:([\w/]+)/.exec(h)[1]}))}catch{return ''}};
const cleanLm=l=>{const p=a=>Array.isArray(a)?a.slice(0,6).filter(Array.isArray).map(q=>q.slice(0,3).map(v=>clamp(num(v),0,1))):[];return{m:p(l?.m).slice(0,3),e:p(l?.e),...(Array.isArray(l?.w)?{w:l.w.slice(0,3).map(v=>clamp(num(v),0,1))}:{}),...(num(l?.n)?{n:1}:{}),...(num(l?.s)?{s:1}:{})}};
// without the online copy, paintings are kept in this browser's own database
const Shelf={db:null,open(){return this.db??=new Promise((ok,no)=>{const r=indexedDB.open('dmhud',1);r.onupgradeneeded=()=>r.result.createObjectStore('faces');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async put(id,d){const b=await this.open();return new Promise((ok,no)=>{const t=b.transaction('faces','readwrite');t.objectStore('faces').put(d,id);t.oncomplete=ok;t.onerror=()=>no(t.error)})},
  async all(){const b=await this.open();return new Promise((ok,no)=>{const o={},r=b.transaction('faces').objectStore('faces').openCursor();r.onsuccess=()=>{const c=r.result;if(c){o[c.key]=c.value;c.continue()}else ok(o)};r.onerror=()=>no(r.error)})}};
const Faces={asked:{},sent:{},
  put(id,d){if(!okImg(d?.v))return;const was=FACES[id];if(was?.v===d.v&&JSON.stringify(was.lm)===JSON.stringify(cleanLm(d.lm)))return;FACES[id]={v:d.v,lm:cleanLm(d.lm),u:toBlob(d.v),t:'t:'+hashOf(d.v.slice(-4000)+d.v.length).toString(36)};for(const p of 'dt')if(FaceCss.done[p+'-'+id]){const s=FaceCss.sheet.sheet;for(let i=s.cssRules.length;i--;)if(s.cssRules[i].selectorText==='.f-'+p+'-'+id)s.deleteRule(i);delete FaceCss.done[p+'-'+id];FaceCss.add(p+':'+id)}Alive.fresh()},
  async load(){try{if(DB)(await DB.collection('faces').get()).docs.forEach(d=>this.put(d.id,d.data()));else{const o=await Shelf.all();for(const k in o)this.put(k,o[k])}render()}catch{}},
  async keep(id,d){this.put(id,d);if(DB&&dbReady)try{await DB.doc('faces/'+id).set(d)}catch{toast('The picture was not saved online','It is still here until you close this page.')}else try{await Shelf.put(id,d)}catch{toast('The picture is not saved','It is here until you close this page.')}},
  all:()=>Object.fromEntries(Object.entries(FACES).filter(([k,f])=>f.t!=='t:'+k&&(S.cid==='own'?/^(\w+|b-[\w-]+)$/.test(k):k.startsWith(S.cid+'-'))).map(([k,f])=>[k,{v:f.v,lm:f.lm}])),
  // the players' name for a face says nothing about whose it is
  pub(key){if(key[0]!=='d')return key;const f=FACES[key.slice(2)];if(!f)return '';const c=f.t.slice(2);FACES[c]??=f;if(!this.sent[c]){this.sent[c]=1;const d={v:f.v,lm:f.lm};if(DB)DB.doc('table/f-'+c).set(d).catch(()=>{delete this.sent[c]});if(!DB){const l=[c,...store.get('sentfaces',[]).filter(x=>x!==c)];store.set('net/table/f-'+c,d);l.splice(8).forEach(x=>{try{localStorage.removeItem('dmhud.net/table/f-'+x)}catch{}});store.set('sentfaces',l)}}return f.t},
  // a player's screen asks for a face it was told about, and waits a moment if it is still on its way
  want(key,n=0){const id=key.slice(2);if(FACES[id]||key[0]!=='t'||n===0&&this.asked[id])return;this.asked[id]=1;const ok=d=>{if(d&&okImg(d.v)){this.put(id,d);FaceCss.add(key);return true}};if(ok(store.get('net/table/f-'+id,null)))return;if(DB)DB.doc('table/f-'+id).get().then(s=>{if(!(s.exists&&ok(s.data()))&&n<8)setTimeout(()=>this.want(key,n+1),350+n*250)},()=>{});else if(n<8)setTimeout(()=>this.want(key,n+1),300)}};

/* ---------- paintings that breathe ----------
   One hidden canvas paints every living portrait: the head sways, hair and mist drift like weed, eyes blink, and the
   mouth opens with the voice. Without WebGL, or when less movement is asked for, the painting simply stays still. */
const AV='attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const AF=`precision highp float;varying vec2 p;uniform sampler2D T;uniform float t,m,b,up,seed,nod;uniform vec3 M[3],E[6],W;uniform float nm,ne;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 v){return n(v)*.55+n(v*2.1+3.7)*.3+n(v*4.3+9.1)*.15;}
void main(){vec2 c=vec2(.5,.42);float unit=.13;
 if(nm>0.&&ne>0.){vec2 e=(E[0].xy+(ne>1.?E[1].xy:E[0].xy))*.5;if(nm<1.5){c=e;}unit=nm<1.5?max(.07,M[0].y-e.y):.1;}
 float far=smoothstep(2.,4.6,length((p-c-vec2(0.,unit*.5))/unit)),near=1.-far;vec2 u=p;
 // the sea it came up through still moves over it
 float wet=1.-up;u+=wet*wet*.16*(vec2(fb(p*4.+t*.6),fb(p*4.+7.-t*.6))-.5);
 float s=sin(t*.62+seed);u=c+(u-c)*(1.-.010*(sin(t*1.05+seed))*near);u.x-=(.0065*s+.003*sin(t*1.7+seed*2.))*near*(1.-smoothstep(.55,1.,p.y));u.y+=.0035*sin(t*1.05+seed)*near+m*.004;
 // no mouth to move: a beak or a muzzle bobs with the words, and a pair takes turns
 if(nod>0.){float g=m*(nod>1.5?.5+.5*sin(t*4.6+step(.5,p.x)*3.14):1.),w=(1.-smoothstep(.5,.95,p.y))*(nod>1.5?smoothstep(.02,.17,abs(p.x-.5)):1.);u.y-=g*w*(.012+.006*sin(t*9.));u.x+=g*w*.007*sin(t*5.3);}
 u+=far*.013*(vec2(fb(p*3.4+vec2(t*.13,seed)),fb(p*3.4+vec2(seed,-t*.15)))-.5)*2.;
 vec3 add=vec3(0.);float dark=0.,lid=0.,ld=1.;vec2 lu=u;
 if(W.z>0.){float d=length((p-W.xy)/W.z),k=1.-smoothstep(.2,1.35,d);u+=k*(.006+.032*m)*normalize(p-W.xy+1e-4)*sin(d*13.-t*(3.+5.*m));}
 for(int i=0;i<3;i++){if(float(i)>=nm)break;vec3 q=M[i];float mm=clamp(m*(nm>1.5?.75+.5*sin(t*7.+float(i)*2.4):1.),0.,1.);vec2 d=(u-q.xy)/q.z;if(abs(d.x)>2.6||d.y<-.8||d.y>3.4)continue;
  float side=exp(-d.x*d.x*.42),pull=.30*mm*side*smoothstep(.05,.7,d.y)*(1.-smoothstep(1.6,3.3,d.y));d.y-=pull;
  float open=.62*mm*pow(max(0.,1.-d.x*d.x),.62);
  if(d.y>0.&&open>.004){if(d.y<open){float k=d.y/open;float edge=smoothstep(0.,.10,d.y)*smoothstep(0.,.12,open-d.y);dark=max(dark,edge);add=mix(vec3(.13,.035,.04),vec3(.26,.08,.075),smoothstep(.45,1.,k));add=mix(add,vec3(.62,.57,.5),(1.-smoothstep(.10,.30,d.y))*smoothstep(.16,.42,open)*(1.-smoothstep(.45,.8,abs(d.x)))*.62);d.y=0.;}
   else{float R=2.4;d.y=d.y<R?(d.y-open)/(1.-open/R):d.y;}}
  u=q.xy+d*q.z;}
 for(int i=0;i<6;i++){if(float(i)>=ne)break;vec3 q=E[i];vec2 d=(u-q.xy)/vec2(q.z,q.z*.62);float r=dot(d,d);if(r>2.2)continue;float bl=b;if(ne>2.5)bl=clamp(b*3.-mod(floor(float(i)*.5),3.),0.,1.);float line=-1.15+2.*bl;float in1=1.-smoothstep(.85,1.25,r);
  if(bl>.02&&d.y<line){lid=max(lid,in1);lu=vec2(u.x,q.y-q.z*(.86+.22*(line-d.y)*.5));ld=1.-.55*smoothstep(line-.34,line,d.y)-.12;}}
 vec3 col=texture2D(T,clamp(u,.002,.998)).rgb;col=mix(col,texture2D(T,clamp(lu,.002,.998)).rgb*ld,lid);col=mix(col,add,dark);
 for(int i=0;i<6;i++){if(float(i)>=ne)break;vec3 q=E[i];vec3 ir=texture2D(T,q.xy+vec2(0.,q.z*.08)).rgb;float g=max(ir.r,max(ir.g,ir.b));vec2 d=(u-q.xy)/q.z;col+=(1.-lid)*ir/max(g,.18)*exp(-dot(d,d)*4.2)*(.10+.07*sin(t*.9+seed)+.10*m);}
 // light through water, embers of plankton, and fog that closes round the edge
 float ca=pow(1.-abs(sin((p.x*7.+fb(p*3.+t*.16)*5.)+t*.22)*sin((p.y*6.+fb(p*3.-t*.13)*5.)-t*.17)),5.);col+=vec3(.16,.42,.42)*ca*.16*(.35+col);
 for(int i=0;i<16;i++){float f=float(i),q=h(vec2(f,3.1+seed)),v=.018+.03*q;vec2 o=vec2(h(vec2(f,1.7))+.03*sin(t*(.4+q)+f),1.08-fract(h(vec2(f,8.3))+t*v)*1.16);float d=length(p-o),k=.0022+.0032*h(vec2(f,5.));col+=mix(vec3(.45,1.,.9),vec3(1.,.72,.36),step(.72,q))*(k*k/(d*d+k*k*.35))*.36*(.55+.45*sin(t*(1.3+q*2.)+f*2.));}
 float rim=length((p-vec2(.5,.47))*vec2(1.,.94)),fg=fb(p*3.1+vec2(t*.05,-t*.07)),a=(1.-smoothstep(.335,.50,rim+(fg-.5)*.17))*smoothstep(.0,.10,p.y+(fg-.5)*.05)*smoothstep(0.,.08,p.x)*smoothstep(0.,.08,1.-p.x)*smoothstep(0.,.10,1.-p.y);col=mix(col,vec3(.05,.17,.19),smoothstep(.62,1.02,p.y+(fg-.5)*.3)*.55);
 float w=smoothstep(0.,.32,up*1.32-fb(p*2.6+seed)*.85-.12*p.y);a*=mix(w,1.,step(.999,up));gl_FragColor=vec4(col*a,a);}`;
const Alive={gl:undefined,tex:{},on:[],raf:0,t0:performance.now(),
  init(){if(this.gl!==undefined)return this.gl;const c=this.c=document.createElement('canvas'),g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});this.gl=null;if(!g||calm)return null;
    const sh=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o};try{const P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,AV));g.attachShader(P,sh(g.FRAGMENT_SHADER,AF));g.linkProgram(P);g.useProgram(P);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(P,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);this.u={};for(const n of ['T','t','m','b','up','seed','nod','M','E','W','nm','ne'])this.u[n]=g.getUniformLocation(P,n);c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=undefined;this.tex={}});this.gl=g}catch(e){console.warn(e);this.gl=null}return this.gl},
  url:k=>k[0]==='g'?GAL[k.slice(2)]&&'faces/'+k.slice(2)+'.webp':FACES[k.slice(2)]?.u,
  load(key){let x=this.tex[key];if(x)return x.ok&&x;const u=this.url(key);if(!u)return null;x=this.tex[key]={at:0};const i=new Image;i.onload=()=>{const g=this.gl;if(!g)return;x.t=g.createTexture();g.bindTexture(g.TEXTURE_2D,x.t);try{g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,i)}catch{return}for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);x.ok=1;const l=Object.entries(this.tex).filter(e=>e[1].ok).sort((a,b)=>a[1].at-b[1].at);while(l.length>8){const [k,v]=l.shift();g.deleteTexture(v.t);delete this.tex[k]}};i.onerror=()=>delete this.tex[key];i.src=u;return null},
  fresh(){for(const k in this.tex)if(k[0]!=='g'&&this.tex[k].ok){this.gl?.deleteTexture(this.tex[k].t);delete this.tex[k]}},
  // any <canvas data-live="key"> on the page comes alive; voice says which voice moves its mouth
  scan(){if(calm||!this.init())return;this.on=[...document.querySelectorAll('canvas[data-live]')].filter(c=>c.dataset.live);for(const c of this.on)c._t??=performance.now()-(c.dataset.rise!==undefined?0:9e3);const now=performance.now();for(const c of this.on)if(!c._live)this.draw(c,now);if(this.on.length&&!this.raf)this.raf=requestAnimationFrame(()=>this.frame())},
  frame(){this.raf=0;const now=performance.now();if(this.last&&now-this.last<30){this.raf=requestAnimationFrame(()=>this.frame());return}this.last=now;this.on=this.on.filter(c=>c.isConnected);if(!document.hidden)for(const c of this.on)this.draw(c,now);if(this.on.length)this.raf=requestAnimationFrame(()=>this.frame())},
  draw(c,now){const g=this.gl,key=c.dataset.live,x=g&&this.load(key),w=c.clientWidth;if(!x||!w){if(!x)c._t=Math.max(c._t,c.dataset.rise!==undefined?now:0);return}x.at=now;const N=Math.min(720,Math.round(w*Math.min(1.75,devicePixelRatio||1)));if(c.height!==N)c.width=c.height=N;if(this.c.height!==N)this.c.width=this.c.height=N;g.viewport(0,0,N,N);
    const l=lmOf(key),t=(now-this.t0)/1000,sd=hashOf(key)%100/16,u=this.u,flat=(a,n)=>{const o=new Float32Array(n*3);(a||[]).slice(0,n).forEach((q,i)=>o.set(q,i*3));return o},T=t+sd*7,cyc=T%5.3,bl=cyc<.26?Math.sin(cyc/.26*Math.PI):cyc>2.9&&cyc<3.1&&Math.floor(T/5.3)%3===0?Math.sin((cyc-2.9)/.2*Math.PI):0,v=Lips.on[c.dataset.voice]?.m||0,out=c.closest('.bye');if(out&&!c._o)c._o=now;const up=c._o?clamp(1-(now-c._o)/1000,0,1):clamp((now-c._t)/1700,0,1);
    g.bindTexture(g.TEXTURE_2D,x.t);g.uniform1i(u.T,0);g.uniform1f(u.t,T);g.uniform1f(u.m,v);g.uniform1f(u.b,l.e?.length&&!l.s?bl:0);g.uniform1f(u.up,up);g.uniform1f(u.seed,sd);g.uniform1f(u.nod,l.m?.length||l.w?0:l.e?.length>2?2:1);g.uniform3fv(u.M,flat(l.m,3));g.uniform3fv(u.E,flat(l.e,6));g.uniform3fv(u.W,new Float32Array(l.w||[0,0,0]));g.uniform1f(u.nm,Math.min(3,l.m?.length||0));g.uniform1f(u.ne,Math.min(6,l.e?.length||0));
    g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3);const d=c._d??=c.getContext('2d');d.clearRect(0,0,N,N);d.drawImage(this.c,0,0,N,N,0,0,N,N);if(!c._live){c._live=1;c.parentElement.classList.add('lit')}}};
// a large portrait: the still painting, and over it the living one
const portrait=(key,voice='',rise=0)=>`<div class="living" aria-hidden="true">${img4(key,'big')}<canvas data-live="${esc(key)}" data-voice="${esc(voice)}"${rise?' data-rise':''}></canvas></div>`;
