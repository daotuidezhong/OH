/* ───────── 和 OH 主程序的连接：水晶球嵌在 OH 里时，歌单、播放都用 OH 自己的黑胶播放；单独打开时没有这一头，只放自带的几首 ───────── */
const LOCAL='globe',lib={on:false,lists:[],track:null,playing:false,loading:false,listId:'',account:false,signed:false,problem:''};
const say2=m=>{if(parent!==window&&/^(https?|berry):$/.test(location.protocol))try{parent.postMessage({ohGlobe:1,...m},location.origin)}catch(e){}};
const localList=()=>({id:LOCAL,name:'小屋老唱片',count:SONGS.length,cover:'',tracks:SONGS.map((s,i)=>({id:i,name:s.n,artist:s.by,duration:s.len*s.bt*1000,ok:true}))});
lib.lists=[localList()];
/* ───────── 唱片封套和片心：有网易云封面就用封面，没有就画一张 ───────── */
const CJK='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC",sans-serif',SONGF='"Songti SC","STSong","Noto Serif CJK SC","SimSun",Georgia,serif';
const fit_=(g,s,w)=>{if(g.measureText(s).width<=w)return s;const q=[...s];let a=0,b=q.length;while(a<b){const m=(a+b+1)>>1;g.measureText(q.slice(0,m).join('')+'…').width<=w?a=m:b=m-1}return q.slice(0,a).join('').trimEnd()+'…'};
const PALS=[['#16213f','#5c4a78','#e2a08f','#f4e9e6'],['#0f2f2a','#2f6b58','#d9b978','#f3efe2'],['#4a1220','#9c2f3c','#efb58a','#fff0e6'],['#1d2b4d','#3f6a94','#c7dcea','#f6f8fb'],['#3b2415','#8a5530','#ecc583','#fbf0dc'],['#2d1b3d','#7d4a7c','#f0a9b4','#fbeaf0']];
const seedOf=s=>{let h=7;for(const c of String(s))h=(h*31+c.codePointAt(0))%99991;return h};
const drawArt=(g,w,name,by,seed)=>{const P=PALS[seed%PALS.length],R=(i,j)=>h2(i*1.37+seed*.071,j*2.13+seed*.037);let q=g.createLinearGradient(0,0,0,w);q.addColorStop(0,P[0]);q.addColorStop(.6,P[1]);q.addColorStop(.86,P[2]);g.fillStyle=q;g.fillRect(0,0,w,w);
  for(let i=0;i<90;i++){g.globalAlpha=.25+.6*R(i,1);g.fillStyle='#fff6e2';g.beginPath();g.arc(R(i,2)*w,R(i,3)**1.4*w*.66,w*(.0009+.0022*R(i,4)**3),0,7);g.fill()}g.globalAlpha=1;for(let i=0;i<4;i++)starP(g,w*(.12+.76*R(i,9)),w*(.40+.18*R(i,8)),w*(.010+.012*R(i,7)),'#f9dc9a');
  for(const[y,c,a,s]of[[.70,P[1],.10,1],[.80,P[2],.07,4],[.88,P[3],.05,7]]){g.fillStyle=c;g.beginPath();g.moveTo(0,w);for(let x=0;x<=w;x+=6)g.lineTo(x,w*(y+(fbm(x/w*5.6+s*3+seed*.13,s)-.5)*a*2.4));g.lineTo(w,w);g.fill()}
  for(let i=0;i<13;i++){const x=R(i,6)*w,y=w*(.86+R(i,7)*.10),k=w*(.03+.045*R(i,5));g.fillStyle=i%2?P[0]:P[1];for(let j=0;j<4;j++){g.beginPath();g.moveTo(x,y-k*2+j*k*.38);g.lineTo(x-k*(.24+j*.13),y-k*1.1+j*k*.38);g.lineTo(x+k*(.24+j*.13),y-k*1.1+j*k*.38);g.fill()}}
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff3dc';let f=w*.125;const L=[];g.font=`700 ${f}px ${SONGF}`;let t='';for(const c of name){if(g.measureText(t+c).width>w*.80&&t){L.push(t);t=c.trim();if(L.length===2){t='';L[1]=fit_(g,L[1]+name.slice(L.join('').length),w*.80);break}}else t+=c}if(t)L.push(t);L.forEach((s,i)=>g.fillText(s,w/2,w*(.17+(L.length<2?.06:0)+i*.145)));
  if(by){g.font=`${w*.052}px ${SONGF}`;g.fillStyle='#f6dfba';g.fillText(fit_(g,by,w*.8),w/2,w*(.17+(L.length<2?.06:0)+L.length*.145-.02))}g.strokeStyle='rgba(30,14,20,.35)';g.lineWidth=w*.012;g.strokeRect(0,0,w,w)};
const artTex=(name,by,seed,n=256)=>{const t=tex(n,n,g=>drawArt(g,n,name,by,seed));t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=8;return t};
const coverOk=u=>{try{const q=new URL(u);return q.protocol==='https:'&&/(^|\.)music\.126\.net$/.test(q.hostname)}catch(e){return false}};
const coverImg=(u,n)=>new Promise((ok,no)=>{const m=new Image();m.crossOrigin='anonymous';m.onload=()=>m.decode().then(()=>ok(m),()=>ok(m));m.onerror=no;m.src=u+(u.includes('param=')?'':(u.includes('?')?'&':'?')+`param=${n}y${n}`)});
const covs=new Map(),coverTex=(key,url,name,by,n=256)=>{let e=covs.get(key);if(e){covs.delete(key);covs.set(key,e);return e.t}
  const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');drawArt(g,n,name,by,seedOf(name));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;covs.set(key,{t});
  if(coverOk(url))coverImg(url,n).then(m=>{g.drawImage(m,0,0,n,n);t.needsUpdate=true},()=>{});
  while(covs.size>70){const k=covs.keys().next().value;covs.get(k).t.dispose();covs.delete(k)}return t};
/* 给某一套（唱片 + 封套）换上某首歌的画面 */
const cov0=M.dCov.map,lab0=M.dLab.map;discs[0].key=discs[1].key='0';
const labelArt=(g,w,img)=>{const c=w/2;g.fillStyle='#e7a3ae';g.fillRect(0,0,w,w);g.save();g.beginPath();g.arc(c,c,w*.40,0,7);g.clip();g.drawImage(img,w*.1,w*.1,w*.8,w*.8);g.restore();g.lineWidth=w*.012;g.strokeStyle='#fff3e2';for(const r of[.405,.47]){g.beginPath();g.arc(c,c,w*r,0,7);g.stroke()}};
const drs=[],dress=(d,key,name,by,url)=>{if(d.key===key)return;d.key=key;const set=(a,b)=>{d.cov.map=d.cov.emissiveMap=a;d.lab.map=b;d.cov.needsUpdate=d.lab.needsUpdate=true};if(key==='0')return set(cov0,lab0);
  if(!d.cc){const mk=n=>{const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d',{willReadFrequently:true});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return[c,t]};d.cc=mk(512);d.lc=mk(256)}
  const[c,t]=d.cc,[lc,lt]=d.lc,same=f=>()=>{if(d.key===key)f()},go=(...L)=>{drs.push(...L.map(same));if(view!=='in')while(drs.length)drs.shift()()},
   done=()=>go(()=>labelArt(lc.getContext('2d'),256,c),()=>{t.needsUpdate=true},()=>{lt.needsUpdate=true});                    // 一帧只做一件，不让画面顿住
  go(()=>drawArt(c.getContext('2d'),512,name,by,seedOf(name)));done();go(()=>set(t,lt));
  if(coverOk(url))coverImg(url,512).then(m=>{go(()=>c.getContext('2d').drawImage(m,0,0,512,512));done()},()=>{})};

/* ───────── 选歌面板：浮在屋里的一块透明玻璃，点了“选择歌曲”才出现。上面一排封套换歌单（←→），下面选歌（↑↓） ───────── */
const PG=new T.Group(),PW=.094,PTP=.0725,PBT=-.0880,RP=.0160,RY=-.0312,NR=9,NSL=9;fgScene=new T.Scene(),fgRoot=new T.Group();PG.visible=false;fgRoot.matrixAutoUpdate=false;fgRoot.add(PG);fgScene.add(fgRoot);
const pk={on:false,o:0,v:0,L:0,li:0,lp:0,r:0,rp:0,rows:[],sl:[],hov:null,mx:0,my:0,kick:0,nope:0,ask:0,cas:0},pkA={value:0};
const glassy=(w,h,r,{tint=[.05,.032,.042,.52],rim=1,sheen=1,z=0,ro=5}={})=>{const m=new T.Mesh(new T.PlaneGeometry(w+.004,h+.004),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{A:pkA,o:{value:1},h:{value:new T.Vector2(w/2,h/2)},r:{value:r},tint:{value:new T.Vector4(...tint)},rim:{value:rim},sh:{value:sheen}},
  vertexShader:'varying vec2 q;varying vec3 e;void main(){q=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);e=normalize((vec4(v.xyz,0.)*modelViewMatrix).xyz);gl_Position=projectionMatrix*v;}',
  fragmentShader:`varying vec2 q;varying vec3 e;uniform float A,o,r,rim,sh;uniform vec2 h;uniform vec4 tint;
  void main(){vec2 p=abs(q)-h+r;float d=length(max(p,0.))+min(max(p.x,p.y),0.)-r,fw=fwidth(d),k=1.-smoothstep(-fw,fw*.2,d);if(k<=0.)discard;
   vec2 u=q/h;float up=.5+.5*dot(normalize(u+1e-4),normalize(vec2(-.5,.9))),w=max(.00034,fw*.9),line=exp(-pow((d+w*1.3)/w,2.))*rim*(.28+.72*up*up),in_=exp(d/.0045)*.13*rim;
   float s=(q.x*.72+q.y)/.1+e.x*2.2-e.y*1.2,band=(smoothstep(.12,.34,s)*smoothstep(.78,.40,s)+.55*smoothstep(-.46,-.38,s)*smoothstep(-.22,-.30,s))*.075*sh*(.5+.5*u.y+.25);
   float fr=pow(1.-abs(e.z),3.)*.5*sh,W=clamp(line+in_+band+fr,0.,1.);vec3 c=mix(tint.rgb,vec3(1.,.95,.90),W/(W+tint.a*(1.-W)+1e-4));gl_FragColor=vec4(c,(W+tint.a*(1.-W))*k*A*o);}`}));m.position.z=z;m.renderOrder=ro;return m};
const picM=ro=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{A:pkA,o:{value:1},b:{value:1},r:{value:.08},rim:{value:0},m:{value:cov0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;uniform float A,o,b,r,rim;uniform sampler2D m;void main(){vec2 p=abs(u-.5)-.5+r;float d=length(max(p,0.))+min(max(p.x,p.y),0.)-r,f=fwidth(d),k=1.-smoothstep(-f*1.2,0.,d);vec3 c=texture2D(m,u).rgb*b;c=mix(c,vec3(1.,.96,.9),rim*exp(-pow((d+f*1.6)/(f*1.3),2.)));gl_FragColor=vec4(c,k*A*o);}'});
{const H=PTP-PBT,cy=(PTP+PBT)/2;const f=glassy(PW*2,H,.011,{z:0,ro:5}),k=glassy(PW*2,H,.011,{tint:[.05,.03,.04,.02],rim:.45,sheen:0,z:-.0026,ro:4});f.position.y=k.position.y=cy;PG.add(k,f);
 // 玻璃的厚度：四周一圈侧边
 {const q=new T.Shape(),w=PW-.0001,b=PBT+.0001,t=PTP-.0001,r=.0109;q.moveTo(-w+r,b);q.lineTo(w-r,b);q.absarc(w-r,b+r,r,-PI/2,0);q.lineTo(w,t-r);q.absarc(w-r,t-r,r,0,PI/2);q.lineTo(-w+r,t);q.absarc(-w+r,t-r,r,PI/2,PI);q.lineTo(-w,b+r);q.absarc(-w+r,b+r,r,PI,PI*1.5);const P=q.getPoints(12),v=[],ix=[];P.forEach((p,i)=>{v.push(p.x,p.y,0,p.x,p.y,-.0026);if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);pk.wall=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(.95,.86,.78),transparent:true,depthWrite:false,side:T.DoubleSide}));pk.wall.renderOrder=4;PG.add(pk.wall)}
 pk.sel=glassy(.1720,.0152,.0046,{tint:[1,.93,.88,.13],rim:1.1,sheen:.8,z:.0036,ro:7});pk.sel.position.y=RY;pk.hv=glassy(.1660,.0142,.0042,{tint:[1,.95,.9,.09],rim:.4,sheen:0,z:.0010,ro:6});PG.add(pk.sel,pk.hv);
 pk.line=new T.Mesh(new T.PlaneGeometry(.164,.00022),new T.MeshBasicMaterial({color:0xfff0e2,transparent:true,depthWrite:false}));pk.line.position.set(0,.0122,.0004);pk.line.renderOrder=6;PG.add(pk.line);
 const plate=(w,h,cw,ch,y,z)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.position.set(0,y,z);m.renderOrder=8;PG.add(m);return{c,t,g:c.getContext('2d'),m}};
 pk.ttl=plate(.160,.0118,1400,103,.0190,.0010);pk.tip=plate(.164,.0082,1400,70,-.0802,.0006);
 const tp=new T.PlaneGeometry(.1640,.0145),ip=new T.PlaneGeometry(.0112,.0112);
 for(let i=0;i<NR;i++){const c=document.createElement('canvas');c.width=1300;c.height=115;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;const mt=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),G_=new T.Group(),p=new T.Mesh(tp,mt),im=picM(9),q=new T.Mesh(ip,im);p.renderOrder=8;q.renderOrder=9;im.uniforms.r.value=.14;q.position.set(-.0742,0,.0002);G_.add(p,q);PG.add(G_);pk.rows.push({G_,p,q,im,mt,g:c.getContext('2d'),t,at:-1,key:''})}
 const cp=new T.PlaneGeometry(.0360,.0360);for(let i=0;i<NSL;i++){const mt=picM(7),p=new T.Mesh(cp,mt),G_=new T.Group();G_.add(p);PG.add(G_);pk.sl.push({G_,p,mt,at:-1,key:''})}
 const chv=s=>{const q=new T.Shape(),w=.0011,a=.0046,b=.0025;q.moveTo(s*b,0);q.lineTo(-s*b+s*w*.2,a);q.lineTo(-s*b-s*w*.9,a-w*.8);q.lineTo(s*b-s*w*2,0);q.lineTo(-s*b-s*w*.9,-a+w*.8);q.lineTo(-s*b+s*w*.2,-a);q.closePath();return q};
 pk.arr=[-1,1].map(s=>{const g=new T.Group(),m=new T.Mesh(new T.ShapeGeometry(chv(s)),new T.MeshBasicMaterial({color:0xfff2e6,transparent:true,depthWrite:false,side:T.DoubleSide})),hit=new T.Mesh(new T.PlaneGeometry(.014,.036),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));m.renderOrder=8;g.add(m,hit);g.m=m;g.position.set(s*.0860,.0452,.0040);g.userData.go=s;PG.add(g);return g});
 const bm=new T.MeshBasicMaterial({color:new T.Color(1.7,1.05,.62),transparent:true,depthWrite:false});pk.bm=bm;pk.bars=[0,1,2,3].map(i=>{const m=new T.Mesh(new T.BoxGeometry(.0011,.0064,.0004).translate(0,.0032,0),bm);m.renderOrder=11;PG.add(m);return m});
 PG.traverse(o=>{if(o.isMesh){o.userData.fine=3;o.castShadow=o.receiveShadow=false;o.geometry.computeBoundingSphere()}})}
const mmss=ms=>{const s=round(ms/1000);return`${floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const curList=()=>lib.lists[pk.li]||lib.lists[0],curRows=()=>{const l=curList();if(l.login)return l.rows||(l.rows=[{msg:l.msg,go:1}]);if(!l.tracks)return[{msg:l.error||'正在翻唱片…',go:l.error?1:0}];return l.tracks.length?l.tracks:[{msg:'这张歌单还是空的'}]};
const isNow=(l,t)=>!t||t.msg?false:l.id===LOCAL?disc.on&&song===t.id:!disc.on&&!disc.pend&&lib.track?.id===t.id;
const tShade=(g,b=9)=>{g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=b;g.shadowOffsetY=2};
const drawRow=(R,l,t,i)=>{const g=R.g,W_=1300,H_=115,now=isNow(l,t),key=[l.id,i,t.msg||t.id,t.name,now].join('|');if(R.key===key)return;R.key=key;g.clearRect(0,0,W_,H_);tShade(g);g.textBaseline='middle';const y=H_/2+3;R.due=0;R.q.visible=!t.msg;
  if(t.msg){g.textAlign='center';g.fillStyle='#fff3e6';g.font=`600 48px ${CJK}`;g.fillText(t.msg,W_/2,y)}
  else{const dim=t.ok===false;g.textAlign='right';g.fillStyle=dim?'rgba(255,240,230,.5)':'rgba(255,240,230,.78)';g.font=`36px ${CJK}`;const d=dim?'暂不可播':t.duration?mmss(t.duration):'';g.fillText(d,W_-30,y);const dw=d?max(96,g.measureText(d).width)+30:0;g.font=`700 52px ${CJK}`;const nl=g.measureText(t.name).width,x=134;g.font=`40px ${CJK}`;const ar=fit_(g,t.artist||'',clamp(W_-30-dw-34-x-nl,250,480));g.fillText(ar,W_-30-dw,y);const aw=g.measureText(ar).width;
   g.textAlign='left';g.fillStyle=dim?'rgba(255,244,236,.5)':now?'#ffd58c':'#ffffff';g.font=`700 52px ${CJK}`;g.fillText(fit_(g,t.name,W_-30-dw-aw-34-x),x,y);
   R.im.uniforms.m.value=l.id===LOCAL&&!t.id?cov0:thumb(l,t,false);R.due=pk.cas+.22;R.job=[l,t]}
  R.t.needsUpdate=true};
// 歌曲小封面：先画一张，停下来再去取真的（一路翻过去的不取）
const thumb=(l,t,real)=>coverTex((real?'T':'t')+l.id+':'+t.id,real?t.cover:'',t.name,'',96);
const drawTitle=()=>{const l=curList(),{g,c,t}=pk.ttl,key=[l.id,l.name,l.count,l.q].join('|');if(pk.ttl.key===key)return;pk.ttl.key=key;g.clearRect(0,0,c.width,c.height);tShade(g,12);g.textBaseline='middle';g.textAlign='left';g.font=`700 60px ${CJK}`;const n=fit_(g,l.name,1000),nw=g.measureText(n).width;g.font=`38px ${CJK}`;const m=l.login?'':l.find?(l.q?`“${l.q.length>14?l.q.slice(0,14)+'…':l.q}” · ${l.count} 首`:'歌名、歌手都可以'):`${l.count} 首`,mw=m?g.measureText(m).width+26:0,x=(c.width-nw-mw)/2;g.fillStyle='#fff';g.font=`700 60px ${CJK}`;g.fillText(n,x,52);g.fillStyle='rgba(255,240,230,.75)';g.font=`38px ${CJK}`;g.fillText(m,x+nw+26,56);t.needsUpdate=true};
const drawTip=()=>{const{g,c,t}=pk.tip,K=coarse?[['左右滑','换歌单'],['上下滑','选歌'],['点一下','播放'],['点外面','收起']]:[['← →','换歌单'],['↑ ↓','选歌'],['回车','播放'],['E','收起']];g.clearRect(0,0,c.width,c.height);tShade(g,7);g.textBaseline='middle';g.textAlign='left';let w=0;const M_=K.map(([a,b])=>{g.font=`700 32px ${CJK}`;const x=g.measureText(a).width+28;g.font=`34px ${CJK}`;const y=g.measureText(b).width;w+=x+12+y;return[x,y]}),gap=66;let x=(c.width-w-gap*(K.length-1))/2;K.forEach(([a,b],i)=>{const[p,q]=M_[i];g.strokeStyle='rgba(255,244,234,.75)';g.lineWidth=2.5;g.beginPath();g.roundRect(x,9,p,50,11);g.stroke();g.fillStyle='#fff';g.font=`700 32px ${CJK}`;g.fillText(a,x+14,36);g.fillStyle='rgba(255,240,230,.82)';g.font=`34px ${CJK}`;g.fillText(b,x+p+12,36);x+=p+12+q+gap});t.needsUpdate=true};
/* 搜歌：选中“搜歌”那张，按回车在面板上出现输入框（中文输入法照常用） */
const findF=$('find'),findI=findF.querySelector('input');
const findRows=(l,s)=>{l.tracks=[{id:'q',msg:s||(l.q?'换个词再搜':coarse?'点这里，输入歌名或歌手':'按回车，输入歌名或歌手'),find:1},...l.got||[],...(l.more?[{id:'m',msg:'再翻一页',more:1}]:[])];for(const R of pk.rows)R.key=''};
const findList=()=>lib.lists.find(l=>l.find);
const findAsk=(l,q,page)=>{l.want=q+'|'+page;if(!page){l.q=q;l.got=[];l.more=false;l.count=0;pk.r=pk.rp=0;findRows(l,'正在翻唱片…')}else{l.tracks[l.tracks.length-1]={id:'m',msg:'正在翻唱片…',wait:1}}say2({t:'search',q,page})};
const findOpen=()=>{if(pk.find)return;pk.find=true;findF.hidden=false;findI.value='';findI.focus({preventScroll:true})};
const findClose=()=>{if(!pk.find)return;pk.find=false;findF.hidden=true;canvas.focus({preventScroll:true})};
findF.addEventListener('submit',e=>{e.preventDefault();const q=findI.value.trim(),l=findList();if(!q)return findI.focus();findClose();if(l)findAsk(l,q,0)});
/* 换歌单、选歌、播放 */
const wantTracks=()=>{clearTimeout(pk.ask);const l=curList();if(l.tracks||l.login||l.find)return;if(l.error)l.error='';pk.ask=setTimeout(()=>say2({t:'tracks',id:l.id}),160)};
const atNow=()=>{const l=curList(),i=l.tracks?l.tracks.findIndex(t=>isNow(l,t)):-1;pk.r=pk.rp=max(0,i)};
const goList=d=>{const n=lib.lists.length,i=clamp(pk.li+d,0,n-1);if(i===pk.li){pk.nope=d*.6;return}pk.li=i;pk.kick=d;pk.cas=0;atNow();for(const R of pk.rows)R.key='';wantTracks()};
const goRow=d=>{const n=curRows().length,i=clamp(pk.r+d,0,n-1);if(i===pk.r)pk.rp+=Math.sign(d)*.18;pk.r=i};
const pkPlay=()=>{const l=curList(),t=curRows()[pk.r];if(!t)return;if(l.login){say2({t:'login'});return}if(t.find){findOpen();return}if(t.more){findAsk(l,l.q,l.page+1);return}if(t.msg){if(t.go)wantTracks();return}if(t.ok===false){pk.nope=1;return}
  pk.press=1;if(isNow(l,t)){if(l.id===LOCAL){discStop();say2({t:'tune',a:'stop',i:t.id,p:0})}else say2({t:'toggle'});return}
  pkClose();discPick(l.id===LOCAL?{local:t.id,key:String(t.id),name:t.name,by:t.artist,cover:''}:{list:l.id,id:t.id,key:'x'+t.id,name:t.name,by:t.artist,cover:t.cover,dur:t.duration/1000})};
const pkOpen=()=>{if(view!=='in'||mail.st||dia.st||pk.on||sit.st===1||sit.st===3||dnHands())return;volClose();touch();unlock();held.clear();vel.set(0,0,0);pk.on=true;pk.cas=0;pk.kick=0;pk.li=clamp(pk.li,0,lib.lists.length-1);
  const cur=disc.on?LOCAL:lib.track?lib.listId:null,i=cur===null?-1:lib.lists.findIndex(l=>l.id===cur);if(i>=0)pk.li=i;pk.lp=pk.li;atNow();for(const R of pk.rows)R.key='';drawTip();wantTracks();say2({t:'refresh'});setTimeout(()=>wake().catch(()=>{}),700);
  const tall=W<Hh*.72,k=tall?.80:1,q=eye.clone().applyMatrix4(HI);pk.k=k;let p,c;
  if(sit.st===2){const S_=SEATS[sit.i],[y]=sitYaw(S_.s,S_.l),d=tall?.215:.190;c=V(...S_.s);p=c.clone().add(V(-sin(y)*d,S_.tb?.036:.004,-cos(y)*d));sit.free=true;yawT+=near2(y-yawT);pitchT=S_.tb?.14:-.02;pk.gl=null}
  else{const d=tall?.215:.190;p=V(-.012,.282,DKP[1]);c=V(p.x-d,.280,DKP[1]-.002);gl=null;glide(c,p.clone().setY(.272));gl.keep=1;pk.gl=gl}
  pk.p=p;pk.ry=atan2(c.x-p.x,c.z-p.z);pk.from=V(-.012,.115,DKP[1]);document.body.classList.add('pick')};
const pkClose=()=>{if(!pk.on)return;findClose();pk.on=false;pk.hov=null;canvas.style.cursor='';document.body.classList.remove('pick');if(!sit.st)held.clear();canvas.focus({preventScroll:true})};
/* 键盘、鼠标、触屏：面板开着时由它接管 */
addEventListener('keydown',e=>{if(pk.find){e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();findClose()}return}if(!pk.on||e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code,go={ArrowLeft:()=>goList(-1),KeyA:()=>goList(-1),ArrowRight:()=>goList(1),KeyD:()=>goList(1),ArrowUp:()=>goRow(-1),KeyW:()=>goRow(-1),ArrowDown:()=>goRow(1),KeyS:()=>goRow(1),PageUp:()=>goRow(-5),PageDown:()=>goRow(5),Home:()=>goRow(-1e6),End:()=>goRow(1e6)}[c];
  if(e.key==='Tab')return;if(go){go()}else if(e.repeat){}else if(c==='Enter'||c==='NumpadEnter'||c==='Space'){if(e.target.tagName==='BUTTON')return;pkPlay()}else if(c==='KeyE'||c==='KeyF'||e.key==='Escape')pkClose();else return;e.preventDefault();e.stopPropagation()},true);
const pkRay=e=>{aim(e);ray.near=.01;ray.far=1;const h=ray.intersectObjects([...pk.rows.map(r=>r.p),...pk.sl.map(s=>s.p),...pk.arr],true)[0];if(h)for(let o=h.object;o;o=o.parent){const i=pk.rows.findIndex(r=>r.G_===o);if(i>=0&&pk.rows[i].at>=0)return{row:pk.rows[i].at};const j=pk.sl.findIndex(s=>s.G_===o);if(j>=0&&pk.sl[j].at>=0)return{list:pk.sl[j].at};if(o.userData.go)return{go:o.userData.go}}
  const n=V(sin(pk.ry),0,cos(pk.ry)),a=ray.ray.origin.clone().applyMatrix4(HI),d=ray.ray.direction.clone().transformDirection(HI),t=pk.p.clone().sub(a).dot(n)/d.dot(n),q=a.addScaledVector(d,t).sub(pk.p),x=(q.x*cos(pk.ry)-q.z*sin(pk.ry))/pk.k,y=q.y/pk.k;return abs(x)<PW&&y>PBT&&y<PTP?{in:1,y}:null};
let pd=null;const own=e=>pk.on&&e.target===canvas;
addEventListener('pointerdown',e=>{if(!own(e))return;e.stopPropagation();if(!e.isPrimary)return;if(pk.find){e.preventDefault();findClose();return}pd={x:e.clientX,y:e.clientY,r:pk.r,ry:e.clientY,l:pk.li,ax:'',t:e.pointerId};try{canvas.setPointerCapture(e.pointerId)}catch(_){}},true);
addEventListener('pointermove',e=>{if(!own(e))return;e.stopPropagation();pk.mx=e.clientX/W*2-1;pk.my=e.clientY/Hh*2-1;if(!pd){const h=pkRay(e);pk.hov=h&&!h.in?h:null;canvas.style.cursor=pk.hov?'pointer':'default';return}
  const dx=e.clientX-pd.x,dy=e.clientY-pd.y;if(!pd.ax&&hypot(dx,dy)>9)pd.ax=abs(dx)>abs(dy)?'x':'y';if(pd.ax==='y')pk.r=clamp(round(pd.r-dy/pk.px),0,curRows().length-1);else if(pd.ax==='x'){const n=clamp(pd.l-Math.trunc(dx/(W<760?70:110)),0,lib.lists.length-1);if(n!==pk.li)goList(n-pk.li)}},true);
addEventListener('pointerup',e=>{if(!pd)return;const a=pd;pd=null;if(!own(e))return;e.stopPropagation();if(a.ax)return;const h=pkRay(e);if(!h)return pkClose();if(h.go)goList(h.go);else if(h.list!==undefined){if(h.list!==pk.li)goList(h.list-pk.li)}else if(h.row!==undefined){pk.r=h.row;pkPlay()}},true);
addEventListener('pointercancel',()=>{pd=null},true);
let wh=0;addEventListener('wheel',e=>{if(!own(e))return;e.preventDefault();e.stopPropagation();wh+=clamp(e.deltaY,-120,120);while(abs(wh)>=60){goRow(Math.sign(wh));wh-=Math.sign(wh)*60}},{capture:true,passive:false});
/* 每帧：面板弹出、转轮和封套滑动、灯串、跳动的小柱子 */
const pkP=V(),pkQ=V();
const simPick=(dt,t)=>{if(pk.on&&(view!=='in'||mail.st||dia.st||gl&&gl!==pk.gl))pkClose();if(!pk.on&&pk.o<.002){if(PG.visible)PG.visible=false;pk.o=pk.v=0;return}PG.visible=true;
  if(calm){pk.o=pk.on?1:0;pk.v=0}else{const k=pk.on?78:120,c=pk.on?14:22;pk.v+=((pk.on?1:0)-pk.o)*k*dt-pk.v*c*dt;pk.o=max(0,pk.o+pk.v*dt)}
  const o=pk.o,e=clamp(o),bob=calm?0:sin(t*1.25)*.0010;pk.L+=(pk.mx-pk.L)*(1-exp(-dt*6));pk.kick*=exp(-dt*6);pk.nope*=exp(-dt*7);pkA.value=sstep(0,.8,e);
  PG.position.copy(pk.p);PG.position.y+=bob-(1-o)*.045;PG.scale.setScalar(max(.02,mix(.62,pk.k,o)));PG.rotation.set((1-e)*-.75-.03+pk.my*-.04,pk.ry+(1-e)*.35+pk.L*.10-pk.kick*.06,0,'YXZ');
  const A=pkA.value;pk.wall.material.opacity=.20*A;pk.line.material.opacity=.30*A;pk.ttl.m.material.opacity=A;pk.tip.m.material.opacity=.9*A;pk.bm.opacity=A;
  pk.rp+=(pk.r-pk.rp)*(1-exp(-dt*(calm?60:abs(pk.r-pk.rp)>12?20:14)));pk.lp+=(pk.li-pk.lp)*(1-exp(-dt*(calm?60:10)));pk.cas+=dt;pk.press=max(0,(pk.press||0)-dt*5);
  drawTitle();const l=curList(),D=curRows(),m0=round(pk.rp)-4;let bar=null,hv=null;pk.sel.position.z=.0036-.0024*pk.press;pk.sel.position.x=sin(t*46)*.0014*pk.nope;
  for(let k=0;k<NR;k++){const i=m0+k,R=pk.rows[((i%NR)+NR)%NR],G_=R.G_,d=i-pk.rp,a=abs(d),f=1-sstep(2.05,2.75,a);if(i<0||i>=D.length||f<=0){R.at=-1;G_.visible=false;continue}R.at=i;G_.visible=true;drawRow(R,l,D[i],i);if(R.due&&pk.cas>R.due){R.due=0;const[L_,q]=R.job;if(coverOk(q.cover))R.im.uniforms.m.value=thumb(L_,q,true)}
    const s=exp(-d*d*3.2),c0=calm?1:sstep(0,.32,pk.cas-.06-a*.05);G_.position.set((i===pk.r?pk.sel.position.x:0),RY-d*RP-(1-c0)*.006,.0012+.0032*s-(i===pk.r?.0024*pk.press:0));G_.rotation.x=0;G_.scale.setScalar(1+.045*s);const al=f*c0*mix(.72,1,s);R.mt.opacity=al*A;R.im.uniforms.o.value=al*(D[i].ok===false?.45:1);
    if(pk.hov&&pk.hov.row===i&&s<.5)hv=G_;const nw=isNow(l,D[i]);R.im.uniforms.b.value=nw?.42:1;if(nw)bar=R}
  pk.hv.visible=!!hv;if(hv)pk.hv.position.y=hv.position.y;
  const act=l.id===LOCAL?disc.on:lib.playing,ld=l.id!==LOCAL&&lib.loading;pk.bars.forEach((b,i)=>{b.visible=!!bar;if(!bar)return;const v=ld?.35+.3*sin(t*7-i*.8):act?.30+.70*abs(sin(t*(4.1+i*1.37)+i*1.9))*(.55+.45*disc.lv):.16,s=bar.G_.scale.x;b.position.copy(bar.G_.position).add(tmp2.set((-.0742+(i-1.5)*.0019)*s,-.0033*s,.0008));b.scale.set(s,max(.08,v)*s,s)});
  // 歌单封套：选中的大一点、朝前浮起来，两边的稍稍侧过去
  const n0=round(pk.lp)-4;for(let k=0;k<NSL;k++){const i=n0+k,s=pk.sl[((i%NSL)+NSL)%NSL],G_=s.G_,L_=lib.lists[i],d=i-pk.lp,a=abs(d),u=clamp(d,-1,1),f=1-sstep(2.0,2.6,a);if(!L_||f<=0){G_.visible=false;s.at=-1;continue}s.at=i;G_.visible=true;const key=L_.id+'|'+L_.name+'|'+(L_.cover||'');if(s.key!==key){s.key=key;s.mt.uniforms.m.value=coverTex('L'+key,L_.cover,L_.name,'',256)}
    const hq=pk.hov&&pk.hov.list===i?1:0;s.h=mix(s.h||0,hq,1-exp(-dt*14));const m=min(a,1),q=calm?1:sstep(0,.4,pk.o*1.2-a*.12);G_.position.set(u*.0340+(d-u)*.0290,.0452,.0075-.0050*m+.0018*s.h);G_.rotation.y=-u*.42;G_.scale.setScalar((1.06-.32*m+.05*s.h)*max(.01,q));p2.set(0,0,0);G_.renderOrder=0;s.p.renderOrder=9-min(3,round(a));s.mt.uniforms.b.value=mix(1,.62+.25*s.h,m);s.mt.uniforms.o.value=f;s.mt.uniforms.rim.value=mix(.95,.25,m)}
  for(const q of pk.arr){const s=q.userData.go,ok=s<0?pk.li>0:pk.li<lib.lists.length-1,h=pk.hov&&pk.hov.go===s?1:0;q.m.material.opacity=(ok?.85:.18)*A;q.scale.setScalar(1+.22*h);q.position.x=s*(.0860+(ok?.0006*sin(t*3):0))}
  // 手指划多远算一首
  tmp.copy(PG.position).applyMatrix4(HM);pk.px=max(14,RP*pk.k*HS*Hh/(2*Math.tan(camera.fov*PI/360)*tmp.distanceTo(camera.position)));
  if(pk.find){PG.updateMatrix();tmp.set(0,RY,.004).applyMatrix4(PG.matrix).applyMatrix4(HM).project(camera);const w=min(W-24,pk.px/RP*.176);findF.style.width=w+'px';findF.style.transform=`translate(${clamp((tmp.x*.5+.5)*W-w/2,12,W-w-12)}px,${(.5-tmp.y*.5)*Hh-26}px)`}};

/* ───────── 收 OH 发来的消息 ───────── */
const setLists=(L,fresh)=>{const id=curList()?.id,old=new Map(lib.lists.map(l=>[l.id,l]));const fd=old.get('search')&&!lib.anew?old.get('search'):{id:'search',name:'搜歌',count:0,find:true,cover:'',q:''};if(!fd.tracks)findRows(fd);lib.anew=false;lib.lists=[...(lib.signed?[fd]:[]),...L.map(l=>{const o=old.get(l.id);return{...l,tracks:!fresh&&o&&o.count===l.count?o.tracks:null,error:o?.error||''}}),...(lib.account&&(!lib.signed||lib.problem)?[{id:'login',name:lib.signed?'网易云音乐':'登录网易云',msg:lib.problem?lib.problem+(coarse?' · 点这里打开唱片柜':' · 按回车打开唱片柜'):'用网易云音乐扫码登录，听自己的歌单',count:0,login:true,cover:''}]:[]),localList()];const i=lib.lists.findIndex(l=>l.id===id);if(i>=0){if(i!==pk.li){pk.li=pk.lp=i}}else{pk.li=pk.lp=clamp(pk.li,0,lib.lists.length-1);atNow()}if(!lib.seen&&L.length){lib.seen=1;pk.li=pk.lp=max(0,lib.lists.findIndex(l=>l.id===L[0].id));atNow()}if(pk.on)wantTracks()};
const sleep=on=>{here.k='';if(on){mate.at=null;if(dia.st){dDone();tell({t:'book',on:false});for(const k in quills)quills[k].k=0;dEl.classList.remove('on');dEnd()}fireOff();pkClose();volClose();if(vk.v!==vk.done){vk.done=vk.sent=vk.v;say2({t:'volume',v:vk.v,done:true})}held.clear();msLk.want=msLk.off=false;unlock();if(playing)boxOff();if(disc.on)discStop();renderer.setAnimationLoop(null)}else{if(view!=='out')fireOn();prev=performance.now();renderer.setAnimationLoop(frame);canvas.focus({preventScroll:true})}};
const onHost=m=>{if(m.t==='state'){if(!lib.on){lib.on=true;document.body.classList.add('oh');pk.li=pk.lp=0}volHost(m.volume);fire.quiet=m.quiet===true;lib.account=!!m.account;if(lib.signed&&!m.signed)lib.anew=true;lib.signed=!!m.signed;lib.problem=String(m.problem||'');Object.assign(lib,{track:m.track||null,playing:!!m.playing,loading:!!m.loading,listId:String(m.listId||'')});
    const k=JSON.stringify([m.lists,lib.account,lib.signed,lib.problem,m.rev]);if(k!==lib.k){lib.k=k;const fresh=m.rev!==lib.rev;lib.rev=m.rev;setLists(m.lists.map(l=>({...l,id:String(l.id)})),fresh)}
    if(lib.playing&&(disc.on||playing)&&!lib.was){if(disc.on)discStop();boxOff()}lib.was=lib.playing;const X=lib.track,P=disc.pend;
    if(P){if(P.sent&&X?.id===P.id&&lib.playing){disc.pend=null}else return}
    extNow();if(X&&!disc.on&&!SW.on)dress(discs[SW.cur],'x'+X.id,X.name,X.artist,X.cover)}
  else if(m.t==='diary'||m.t==='pen'||m.t==='hand'||m.t==='link')onDiary(m)
  else if(m.t==='pantry'){ckStock(m.stock);ckSea(m.seasonings)}
  else if(m.t==='cook')m.back?ckMend(m):ckGetS(m.s)
  else if(m.t==='dish')dsGet(m)
  else if(m.t==='mate')onMate(m)
  else if(m.t==='tune')onTune(m)
  else if(m.t==='note')sayNote(String(m.text||''))
  else if(m.t==='swap'){const k=m.track;if(view!=='out'&&k){pkClose();discPick({id:k.id,key:'x'+k.id,name:k.name,by:k.artist,cover:k.cover,dur:k.duration/1000,remote:1})}}
  else if(m.t==='fail'){if(disc.pend?.id===m.id){disc.pend=disc.ext=null;if(lib.on)extNow()}}
  else if(m.t==='clock'&&disc.ext&&!disc.pend){disc.ext.pos=m.pos;if(m.dur>0)disc.ext.dur=m.dur}
  else if(m.t==='tracks'){const l=lib.lists.find(l=>l.id===String(m.id));if(l){if(m.tracks){l.tracks=m.tracks;l.count=m.tracks.length;l.error=''}else l.error=(m.error||'这张歌单没有取到')+' · '+(coarse?'点一下':'按回车')+'再试';if(l===curList()){atNow();pk.cas=0;for(const R of pk.rows)R.key=''}}}
  else if(m.t==='found'){const l=findList();if(!l||l.want&&l.want!==m.q+'|'+m.page&&!(m.page===0&&!l.got?.length&&m.q!==l.q))return;l.want='';if(m.error){if(m.page)l.more=true;else l.got=[];findRows(l,m.error);if(!m.page)pk.r=0;return}
    l.q=m.q;l.page=m.page;l.got=m.tracks;l.more=!!m.more;l.count=m.tracks.length;findRows(l,m.tracks.length?'':'没有找到匹配的歌曲，换个词试试');if(l===curList()){pk.cas=0;if(!m.page&&m.tracks.length)pk.r=1}}
  else if(m.t==='sleep')sleep(!!m.on)};
addEventListener('message',e=>{if(parent!==window&&e.source===parent&&e.origin===location.origin&&e.data?.ohHost)onHost(e.data)});
$('home').onclick=()=>say2({t:'close'});
