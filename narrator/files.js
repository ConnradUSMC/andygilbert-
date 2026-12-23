// Turns text, EPUB, PDF and web page files into {title, author, chapters:[{title, paras}]}. Taken from the Read Aloud app (../index.html).
let msg=()=>{};
/* ---------- text helpers ---------- */
const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'sentence'}):null;
function sentences(t){
 const raw=seg?[...seg.segment(t)].map(s=>s.segment):(t.match(/[^.!?…]+[.!?…]+["'”’)\]]*\s*|[^.!?…]+$/g)||[t]);
 const out=[];
 for(let s of raw){
  while(s.length>260){let k=s.lastIndexOf(', ',220);if(k<60)k=s.lastIndexOf('; ',220);if(k<60)k=s.lastIndexOf(' ',220);if(k<1)k=220;out.push(s.slice(0,k+1));s=s.slice(k+1)}
  if(s.trim())out.push(s);
 }
 return out;
}
const clean=s=>s.replace(/\u00ad/g,'').replace(/\s+/g,' ').trim();
const isHead=p=>p.length<80&&/^(chapter|book|part|prologue|epilogue|act|section|letter|introduction|preface|afterword)\b|^[IVXLC]+\.?$/i.test(p);

function chunk(paras,label){const c=[];for(let i=0;i<paras.length;i+=50)c.push({title:`${label} ${c.length+1}`,paras:paras.slice(i,i+50)});return c}

function fromText(t,name){
 t=t.replace(/\r/g,'');
 const st=t.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*/i);
 if(st>=0)t=t.slice(t.indexOf('\n',st)+1);
 const en=t.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
 if(en>=0)t=t.slice(0,en);
 let paras=t.split(/\n\s*\n/).map(clean).filter(Boolean);
 if(paras.length<4&&t.split('\n').length>8)paras=t.split('\n').map(clean).filter(Boolean);
 const chs=[];let c=null;
 for(const p of paras){
  if(isHead(p)){c={title:p,paras:[]};chs.push(c);continue}
  if(!c){c={title:'Opening',paras:[]};chs.push(c)}
  c.paras.push(p);
 }
 let list=chs.filter(c=>c.paras.length);
 if(list.length<=1&&paras.length>60)list=chunk(paras,'Part');
 if(!list.length)throw new Error('No readable text found in this file.');
 let title=name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' '),author='';
 const o=list[0];
 if(list.length>1&&o.title==='Opening'&&o.paras.length<=3&&o.paras.every(p=>p.length<90)){
  title=o.paras[0];const by=o.paras.slice(1).find(p=>/^by\s+/i.test(p));if(by)author=by.replace(/^by\s+/i,'');list.shift();
 }
 return {title,author,chapters:list};
}

const BL='h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,dt,dd,figcaption,td,th';
function blocks(root){
 if(!root)return[];
 root.querySelectorAll('script,style,nav[epub\\:type],rt').forEach(e=>e.remove());
 root.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));
 let els=[...root.querySelectorAll(BL)].filter(e=>!e.querySelector(BL));
 let out=els.map(e=>({t:clean(e.textContent),h:/^h[1-6]$/i.test(e.localName)})).filter(x=>x.t);
 if(!out.length)out=(root.textContent||'').split(/\n\s*\n/).map(clean).filter(Boolean).map(t=>({t,h:false}));
 return out;
}
function parseX(s){
 let d=new DOMParser().parseFromString(s,'application/xhtml+xml');
 if(d.getElementsByTagName('parsererror').length)d=new DOMParser().parseFromString(s,'text/html');
 return d;
}
function fromDoc(d,name){
 const b=blocks(d.body||d.documentElement);
 const chs=[];let c=null;
 for(const x of b){
  if(x.h&&x.t.length<120){c={title:x.t,paras:[]};chs.push(c);continue}
  if(!c){c={title:'Opening',paras:[]};chs.push(c)}
  c.paras.push(x.t);
 }
 const list=chs.filter(c=>c.paras.length);
 if(!list.length)throw new Error('No readable text found in this file.');
 return {title:clean(d.title||'')||name.replace(/\.[^.]+$/,''),author:'',chapters:list};
}

const loadJS=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>rej(new Error('Could not load the reader library. Check your connection.'));document.head.append(s)});
const join=(b,h)=>{const o=[];for(const p of (b+decodeURIComponent(h.split('#')[0])).split('/')){if(p==='..')o.pop();else if(p&&p!=='.')o.push(p)}return o.join('/')};

async function fromEpub(f){
 if(!window.JSZip)await loadJS('../k/jszip.js');
 const z=await JSZip.loadAsync(f);
 const rd=p=>{const e=z.file(p)||z.file(encodeURI(p));return e?e.async('string'):Promise.resolve('')};
 const xml=s=>new DOMParser().parseFromString(s,'application/xml');
 const byLocal=(d,n)=>[...d.getElementsByTagName('*')].filter(e=>e.localName===n);
 const rf=byLocal(xml(await rd('META-INF/container.xml')),'rootfile')[0];
 if(!rf)throw new Error('This EPUB looks damaged (no package file).');
 const opfPath=rf.getAttribute('full-path'),base=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')+1):'';
 const opf=xml(await rd(opfPath));
 const man={};let navId='';
 for(const it of byLocal(opf,'item')){man[it.getAttribute('id')]={href:it.getAttribute('href'),type:it.getAttribute('media-type')||''};if(/\bnav\b/.test(it.getAttribute('properties')||''))navId=it.getAttribute('id')}
 const spineEl=byLocal(opf,'spine')[0];
 const toc={};
 const tocId=spineEl&&spineEl.getAttribute('toc');
 try{
  if(navId){const p=join(base,man[navId].href),pb=p.slice(0,p.lastIndexOf('/')+1),d=parseX(await rd(p));
   for(const a of byLocal(d,'a')){const h=a.getAttribute('href');if(h){const k=join(pb,h);if(!toc[k])toc[k]=clean(a.textContent)}}}
  else if(tocId&&man[tocId]){const p=join(base,man[tocId].href),pb=p.slice(0,p.lastIndexOf('/')+1),d=xml(await rd(p));
   for(const np of byLocal(d,'navPoint')){const t=byLocal(np,'text')[0],c=byLocal(np,'content')[0];if(t&&c){const k=join(pb,c.getAttribute('src'));if(!toc[k])toc[k]=clean(t.textContent)}}}
 }catch{}
 const refs=spineEl?byLocal(spineEl,'itemref'):[];
 const chs=[];let n=0;
 for(const r of refs){
  const m=man[r.getAttribute('idref')];if(!m||!/html|xml/.test(m.type))continue;
  n++;msg(`Reading section ${n} of ${refs.length}…`,true);
  const path=join(base,m.href),d=parseX(await rd(path));
  const b=blocks(d.body||d.documentElement);if(!b.length)continue;
  let title=toc[path]||(b.find(x=>x.h)||{}).t||'';
  if(b[0].h&&(!title||clean(b[0].t).toLowerCase()===title.toLowerCase())){title=title||b[0].t;b.shift()}
  if(!b.length)continue;
  chs.push({title:(title||`Section ${chs.length+1}`).slice(0,120),paras:b.map(x=>x.t)});
 }
 if(!chs.length)throw new Error('No readable text found in this EPUB. It may be protected by DRM.');
 const t=byLocal(opf,'title')[0],a=byLocal(opf,'creator')[0];
 return {title:t?clean(t.textContent):f.name.replace(/\.epub$/i,''),author:a?clean(a.textContent):'',chapters:chs};
}

async function fromPdf(f){
 if(!window.pdfjsLib){await loadJS('../k/pdf.js');await loadJS('../k/pdf.worker.js');pdfjsLib.GlobalWorkerOptions.workerSrc='../k/pdf.worker.js'}
 const doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
 const pages=[];
 for(let i=1;i<=doc.numPages;i++){
  msg(`Reading page ${i} of ${doc.numPages}…`,true);
  const tc=await (await doc.getPage(i)).getTextContent();
  let s='';for(const it of tc.items){s+=it.str;if(it.hasEOL)s+='\n'}
  const lines=s.split('\n').map(l=>l.trim()).filter(l=>l&&!/^\d{1,4}$/.test(l));
  const L=[...lines].map(l=>l.length).sort((a,b)=>a-b)[lines.length>>1]||60;
  const ps=[];let c='';
  for(const l of lines){c=c?(/[a-z]-$/.test(c)?c.slice(0,-1)+l:c+' '+l):l;if(l.length<L*.75&&/[.!?:"”’)]$/.test(l)){ps.push(clean(c));c=''}}
  if(c)ps.push(clean(c));
  pages.push(ps);
 }
 const chs=[];
 for(let i=0;i<pages.length;i+=10){const p=pages.slice(i,i+10).flat();if(p.length)chs.push({title:`Pages ${i+1}–${Math.min(i+10,pages.length)}`,paras:p})}
 if(!chs.length)throw new Error('This PDF has no text layer (it may be scanned images), so there is nothing to read.');
 let title=f.name.replace(/\.pdf$/i,''),author='';
 try{const m=await doc.getMetadata();if(m.info.Title&&m.info.Title.trim())title=m.info.Title.trim();author=(m.info.Author||'').trim()}catch{}
 return {title,author,chapters:chs};
}


async function readFile(f,onProgress){
 msg=onProgress||(()=>{});
 const n=f.name.toLowerCase();
 if(n.endsWith('.epub')||f.type==='application/epub+zip')return fromEpub(f);
 if(n.endsWith('.pdf')||f.type==='application/pdf')return fromPdf(f);
 if(/\.(x?html?)$/.test(n)||/html/.test(f.type))return fromDoc(parseX(await f.text()),f.name);
 if(/\.(txt|md|text)$/.test(n)||/^text\//.test(f.type))return fromText(await f.text(),f.name);
 throw new Error('This page reads text, EPUB, PDF and HTML files. Convert that file to one of those first.');
}
