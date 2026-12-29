// 3D dice. The numbers are rolled first; each die then tumbles in and lands showing its number.
const Dice3D={ok:null,active:[],
  solids(){const p=(1+Math.sqrt(5))/2,q=1/p,all=(...v)=>{const o=[];for(const [x,y,z] of v)for(const a of x?[1,-1]:[1])for(const b of y?[1,-1]:[1])for(const c of z?[1,-1]:[1])o.push([x*a,y*b,z*c]);return o};
    const ten=[];for(let i=0;i<10;i++){const a=i*Math.PI/5;ten.push([Math.cos(a),Math.sin(a),i%2?.1056:-.1056])}ten.push([0,0,1],[0,0,-1]);
    return{4:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],6:all([1,1,1]),8:all([1,0,0],[0,1,0],[0,0,1]),10:ten,12:all([1,1,1],[0,q,p],[q,p,0],[p,0,q]),20:all([0,1,p],[1,p,0],[p,0,1])}},
  init(){if(this.ok!==null)return this.ok;try{const T=THREE,cv=document.getElementById('dice3d');this.r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});this.r.setPixelRatio(Math.min(2,devicePixelRatio));
      this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(32,1,.1,100);this.cam.position.set(0,0,24);this.scene.add(new T.AmbientLight(0xffffff,.55));const l=new T.DirectionalLight(0xfff0da,1);l.position.set(-5,8,12);this.scene.add(l);const l2=new T.DirectionalLight(0x6fd8cc,.5);l2.position.set(8,-5,3);this.scene.add(l2);
      this.geo={};this.tex={};const S=this.solids();
      for(const n in S){const R={4:1.35,6:1.35,8:1.35,10:1.35,12:1.4,20:1.5}[n],V=S[n].map(v=>new T.Vector3(...v)),m=Math.max(...V.map(v=>v.length()));V.forEach(v=>v.multiplyScalar(R/m));
        const faces=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)for(let k=j+1;k<V.length;k++){const nn=V[j].clone().sub(V[i]).cross(V[k].clone().sub(V[i]));if(nn.length()<1e-6)continue;nn.normalize();let d=nn.dot(V[i]);if(d<0){nn.negate();d=-d}if(V.every(v=>nn.dot(v)<=d+.012)&&!faces.some(f=>f.n.dot(nn)>.995))faces.push({n:nn,v:V.filter(v=>Math.abs(nn.dot(v)-d)<.015)})}
        const pos=[];for(const f of faces){const c=f.v.reduce((a,v)=>a.add(v),new T.Vector3()).multiplyScalar(1/f.v.length);f.c=c;
          const tip=n==10?f.v.slice().sort((a,b)=>Math.abs(b.z)-Math.abs(a.z))[0]:f.v[0];f.y=tip.clone().sub(c).normalize();if(n==6)f.y=f.v[0].clone().add(f.v.slice(1).sort((a,b)=>a.distanceTo(f.v[0])-b.distanceTo(f.v[0]))[0]).multiplyScalar(.5).sub(c).normalize();f.x=f.y.clone().cross(f.n).normalize();
          f.v.sort((a,b)=>Math.atan2(a.clone().sub(c).dot(f.y),a.clone().sub(c).dot(f.x))-Math.atan2(b.clone().sub(c).dot(f.y),b.clone().sub(c).dot(f.x)));for(let i=1;i<f.v.length-1;i++)for(const v of [f.v[0],f.v[i],f.v[i+1]])pos.push(v.x,v.y,v.z)}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();this.geo[n]={g,faces,e:new T.EdgesGeometry(g,10)}}
      this.ok=true;this.fit();addEventListener('resize',()=>this.fit())}catch(e){this.ok=false}return this.ok},
  fit(){this.r.setSize(innerWidth,innerHeight,false);this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix();this.hh=Math.tan(16*Math.PI/180)*24;this.hw=this.hh*this.cam.aspect},
  num(t,dark){const k=t+dark;if(this.tex[k])return this.tex[k];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=dark?'#12303a':'#fff3e2';g.font='800 '+(String(t).length>1?66:82)+'px "Alegreya Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,64,68);if(t===6||t===9)g.fillRect(48,102,32,6);return this.tex[k]=new THREE.CanvasTexture(c)},
  // true when dice are rolling across the screen. A device that cannot draw them still gets its number, at once
  roll(list){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.THREE||!this.init()||this.r.getContext().isContextLost())return false;try{this.toss(list);return true}catch{this.stop();return false}},
  stop(){this.run=false;this.active=[];document.getElementById('dice3d').style.opacity=0},
  toss(list){ // [{s:20,v:17,drop}]
    const T=THREE;this.clear();list=list.slice(0,14);const n=list.length,sp=Math.min(3.3,this.hw*1.8/Math.max(1,Math.min(n,7)));
    list.forEach((d,i)=>{const s=this.geo[d.s]?d.s:d.s===100?10:20,G=this.geo[s],gr=new T.Group(),bone=d.s===20&&d.v===20,bad=d.s===20&&d.v===1,col=bone?0xf4d9a6:bad?0x1a1016:d.drop?0x4b3a40:d.s===100?0x2b8f86:0xc14a30;
      gr.add(new T.Mesh(G.g,new T.MeshPhongMaterial({color:col,shininess:70,specular:0x665555,flatShading:true})),new T.LineSegments(G.e,new T.LineBasicMaterial({color:bone?0x7a3a20:0xf0c8a0,transparent:true,opacity:.35})));
      let hit=0;const lab=j=>s===10?(d.s===100?j*10:j):j+1;const face=d.s===100?d.v/10%10:s===10?d.v%10:Math.min(G.faces.length,d.v)-1;hit=Math.max(0,face);const sz={4:.95,6:1.25,8:.85,10:.72,12:.85,20:.62}[s];
      G.faces.forEach((f,j)=>{const m=new T.Mesh(new T.PlaneGeometry(sz,sz),new T.MeshBasicMaterial({map:this.num(this.geo[d.s]||d.s===100?(d.s===100&&j===0?'00':lab(j)):(j===hit?d.v:j+1),bone),transparent:true,depthWrite:false}));m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.x,f.y,f.n));m.position.copy(f.c).addScaledVector(f.n,.015);gr.add(m)});
      const f=G.faces[hit],q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.x,f.y,f.n)).invert();q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),(Math.random()-.5)*.5));
      const row=Math.floor(i/7),inrow=Math.min(7,n-row*7),to=new T.Vector3((i%7-(inrow-1)/2)*sp,-this.hh*.28-row*3+(Math.random()-.5)*.6,0),from=new T.Vector3((Math.random()<.5?-1:1)*(this.hw+3),-this.hh*.7+Math.random()*4,0);
      if(sp<3)gr.scale.setScalar(sp/3.3);this.scene.add(gr);this.active.push({gr,q,to,from,ax:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),sp:9+Math.random()*7,d:i*.05,drop:d.drop})});
    this.t0=performance.now();document.getElementById('dice3d').style.opacity=1;if(!this.run){this.run=true;requestAnimationFrame(()=>this.frame())}},
  clear(){for(const a of this.active){this.scene.remove(a.gr);a.gr.children.forEach((c,i)=>{c.material.dispose();if(i>1)c.geometry.dispose()})}this.active=[]},
  frame(){const t=(performance.now()-this.t0)/1000,T=THREE;for(const a of this.active){const k=Math.max(0,Math.min(1,(t-a.d)/1.05)),e=1-Math.pow(1-k,3);a.gr.position.lerpVectors(a.from,a.to,e);a.gr.position.z=Math.abs(Math.cos(k*Math.PI*2.5))*(1-k)*(1-k)*7;a.gr.quaternion.copy(a.q).premultiply(new T.Quaternion().setFromAxisAngle(a.ax,a.sp*Math.pow(1-k,2)))}
    try{this.r.render(this.scene,this.cam)}catch{return this.stop()}if(t<2.9)requestAnimationFrame(()=>this.frame());else{this.run=false;document.getElementById('dice3d').style.opacity=0;const at=this.t0;setTimeout(()=>{if(!this.run&&this.t0===at){this.clear();this.r.render(this.scene,this.cam)}},500)}}
};
