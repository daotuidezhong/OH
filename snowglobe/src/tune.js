/* ───────── 声音：八音盒《平安夜》和唱片机里的《Les Anges dans nos campagnes》（都是公有领域的老曲子），全部实时合成 ───────── */
let AC=null,out,playing=false,tm=0,nextT=0,ni=0;
const SONG=(()=>{const m=[[7,1.5],[9,.5],[7,1],[4,3],[7,1.5],[9,.5],[7,1],[4,3],[14,2],[14,1],[11,3],[12,2],[12,1],[7,3],[9,2],[9,1],[12,1.5],[11,.5],[9,1],[7,1.5],[9,.5],[7,1],[4,3],[9,2],[9,1],[12,1.5],[11,.5],[9,1],[7,1.5],[9,.5],[7,1],[4,3],[14,2],[14,1],[17,1.5],[14,.5],[11,1],[12,3],[16,3],[12,1.5],[7,.5],[4,1],[7,1.5],[5,.5],[2,1],[0,6]];
  const ch=['C','C','C','C','G','G','C','C','F','F','C','C','F','F','C','C','G','G','C','C','C','G','C','C'],N={C:[0,7,4],G:[-5,2,-1],F:[-7,0,-3]},ev=[];let t=0;for(const[n,d]of m){ev.push([t,n+72,.30]);t+=d}ch.forEach((c,i)=>N[c].forEach((n,k)=>ev.push([i*3+k,n+60,.11])));return ev.sort((a,b)=>a[0]-b[0])})();
const BEAT=.46,LEN=74;
const note=(t,n,v)=>{const f=440*2**((n-69)/12);for(const[r,a,d]of[[1,1,2.2],[2,.22,1.2],[4.07,.3,.5],[8.3,.1,.16]]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f*r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}};
const pump=()=>{while(nextT+SONG[ni][0]*BEAT<AC.currentTime+.4){const[b,n,v]=SONG[ni];note(max(AC.currentTime,nextT+b*BEAT)+Math.random()*.006,n,v);if(++ni>=SONG.length){ni=0;nextT+=LEN*BEAT}}};
const actx=()=>AC??=new(window.AudioContext||window.webkitAudioContext)(),wire=()=>{actx();if(!out){out=AC.createGain();const c=AC.createConvolver(),L=AC.sampleRate*2.6|0,bf=AC.createBuffer(2,L,AC.sampleRate);for(let k=0;k<2;k++){const d=bf.getChannelData(k);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*(1-i/L)**3}c.buffer=bf;const w=AC.createGain();w.gain.value=.35;out.connect(AC.destination);out.connect(c).connect(w).connect(AC.destination)}out.gain.value=lib.on?.26:.55},wake=async()=>{wire();await AC.resume()};
const hush=()=>setTimeout(()=>{if(AC&&!playing&&!disc.on&&!fire.on)AC.suspend()},500);
const boxOff=()=>{if(!playing)return;playing=false;say2({t:'sound',on:false});clearInterval(tm);$('music').setAttribute('aria-pressed','false')};
$('music').onclick=async()=>{touch();if(playing){boxOff();return hush()}playing=true;say2({t:'sound',on:true});$('music').setAttribute('aria-pressed','true');if(disc.on)discStop();try{await wake();if(!playing)return;nextT=AC.currentTime+.15;ni=0;clearInterval(tm);tm=setInterval(pump,120)}catch(e){boxOff()}};

/* 唱片里的歌，全是公有领域的老圣诞歌。每首编成 [拍, 音, 时值, 力度, 声部]；声部 0 主旋律 1 和弦 2 低音 3 分解和弦 */
const SONGS=(()=>{const K={F:[41,57,60,65],C:[36,55,60,64],B:[46,58,62,65],D:[38,57,60,66],g:[43,58,62,67],G:[43,55,59,62],a:[45,57,60,64]},c=60,d=62,e=64,f=65,g=67,a=69,b=70,h=71,C=72,D=74,E=76,F_=77;
  // m 旋律，ch 和弦（每个占 cb 拍），up 弱起占几拍，hi 从第几个和弦起分解和弦升高八度
  const mk=(n,by,bt,m,ch,cb,hi=99,up=0)=>{const ev=[];let t=0;for(const[k,l]of m){if(k)ev.push([t,k,l,.20,0]);t+=l}
    ch.forEach((q,i)=>{const[x,...u]=K[q],s=up+i*cb;ev.push([s,x,cb*.9,.15,2]);if(!i||ch[i-1]!==q||i%2===0)for(const v of u)ev.push([s,v,ch[i+1]===q&&i%2===0?cb*2:cb,.022,1]);for(let k=0;k<cb*2;k++)ev.push([s+k*.5,u[[0,1,2,1][k%4]]+(i>=hi?12:0),.5,.040,3])});return{n,by,bt,ev:ev.sort((x,y)=>x[0]-y[0]),len:max(t,up+ch.length*cb)}};
  const v=[[a,1],[a,1],[a,1],[C,1],[C,1.5],[b,.5],[a,2],[a,1],[g,1],[a,1],[C,1],[a,1.5],[g,.5],[f,2]],gl_=[[C,2],[D,.5],[C,.5],[b,.5],[a,.5],[b,2],[C,.5],[b,.5],[a,.5],[g,.5],[a,2],[b,.5],[a,.5],[g,.5],[f,.5],[g,1.5],[c,.5],[c,2],[f,1],[g,1],[a,1],[b,1],[a,2],[g,2]],cv='FFCFFFCF',cg='FDgCFBCCFBFC';
  const n1=[[g,1.5],[a,.5],[g,1],[e,3],[g,1.5],[a,.5],[g,1],[e,3],[D,2],[D,1],[h,3],[C,2],[C,1],[g,3]],n2=[[a,2],[a,1],[C,1.5],[h,.5],[a,1],[g,1.5],[a,.5],[g,1],[e,3]],n3=[[D,2],[D,1],[F_,1.5],[D,.5],[h,1],[C,3],[E,3],[C,1.5],[g,.5],[e,1],[g,1.5],[f,.5],[d,1],[c,6]];
  const j0=[[c,1],[a,1],[g,1],[f,1]],jv=[...j0,[c,3],[c,1],...j0,[d,4],[d,1],[b,1],[a,1],[g,1],[e,4],[C,1],[C,1],[b,1],[g,1],[a,4],...j0,[c,4],...j0,[d,3],[d,1],[d,1],[b,1],[a,1],[g,1],[C,1],[C,1],[C,1],[C,1],[D,1],[C,1],[b,1],[g,1],[f,2],[C,2]],
   jc=[[a,1],[a,1],[a,2],[a,1],[a,1],[a,2],[a,1],[C,1],[f,1.5],[g,.5],[a,4],[b,1],[b,1],[b,1.5],[b,.5],[b,1],[a,1],[a,1],[a,.5],[a,.5]],js=[...jv,...jc,[a,1],[g,1],[g,1],[a,1],[g,2],[C,2],...jc,[C,1],[C,1],[b,1],[g,1],[f,4]];
  const ta=[[f,.75],[f,.25],[f,1],[g,1],[a,.75],[a,.25],[a,1.5],[a,.5],[g,.5],[a,.5],[b,1],[e,1],[g,1],[f,1]],tb=[[C,.5],[a,.5],[D,1.5],[C,.5],[C,.5],[b,.5],[b,1.5],[b,.5],[b,.5],[g,.5],[C,1.5],[b,.5],[b,.5],[a,.5],[a,1]];
  const da=[[C,1.5],[b,.5],[a,1],[g,1],[f,1],[g,1],[a,1],[f,1]],db=[[g,.5],[a,.5],[b,.5],[g,.5],[a,1.5],[g,.5],[f,1],[e,1],[f,2]],dc=[[g,1.5],[a,.5],[b,1],[g,1],[a,1.5],[b,.5],[C,1],[g,1],[a,.5],[h,.5],[C,1],[D,.5],[E,.5],[F_,1],[E,1],[D,1],[C,2]],dd=[[D,.5],[D,.5],[D,.5],[D,.5],[C,1.5],[b,.5],[a,1],[g,1],[f,2]];
  return[mk('Les Anges dans nos campagnes','法国传统圣诞颂歌',.58,[...v,...v,...gl_,...gl_,[f,4]],[...cv,...cv,...cg,...cg,'F','F'],2,16),
   mk('平安夜','Gruber · 1818',.52,[...n1,...n2,...n2,...n3],[...'CCCCGGCCFFCCFFCCGGCCCGCC'],3,8),
   mk('铃儿响叮当','Pierpont · 1857',.36,js,[...'FFFBBCCFFFFBBCCFFFFFBFGCFFFFBFCF'],4,16),
   mk('圣诞树','德国民歌',.62,[[c,1],...ta,[c,1],...ta,[0,.5],[C,.5],...tb,[c,1],...ta],[...'FFCFFFCFFCCFFFCF'],3,8,1),
   mk('装饰大厅','威尔士古调',.40,[...da,...db,...da,...db,...dc,...da,...dd,[f,2]].slice(0,-1),[...'FFFFCFCFFFFFCFCFCCFCFCGCFFFFBFCF'],2,16)]})();
let song=0;const DS=()=>SONGS[song];
const disc={run:true,on:false,near:false,w:3.49,a:0,l:0,b:0,k:0,lv:0,q:[],ni:0,t0:0,bus:null,mine:true,from:null};disc.a=armAt(.0203);
const discVoice=(t,[,n,d,v,k])=>{const f=440*2**((n-69)/12),L=d*DS().bt,B=disc.bus,mk=(ty,r,a,at,hold,rel,det=0,dst=B.in)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=f*r;o.detune.value=det;B.wow.connect(o.detune);const G=g.gain;G.setValueAtTime(0,t);G.linearRampToValueAtTime(a,t+at);if(hold)G.linearRampToValueAtTime(a*.62,t+max(at+.02,hold));G.exponentialRampToValueAtTime(.0001,t+max(at+.02,hold)+rel);o.connect(g).connect(dst);o.start(t);o.stop(t+max(at+.02,hold)+rel+.05)};
  if(k===0){mk('triangle',1,v,.018,L*.86,.28);mk('sine',2,v*.30,.012,L*.4,.35);mk('sine',3,v*.10,.008,0,.45);mk('sawtooth',1,v*.10,.09,L*.9,.3,5,B.str);mk('sawtooth',1,v*.10,.09,L*.9,.3,-6,B.str)}
  else if(k===1){mk('sawtooth',1,v,.30,L*.92,.5,7,B.str);mk('sawtooth',1,v,.30,L*.92,.5,-7,B.str)}
  else if(k===2){mk('sine',1,v,.02,L*.6,.5);mk('triangle',2,v*.16,.01,0,.5)}
  else{mk('sine',1,v,.004,0,.95);mk('sine',2,v*.32,.003,0,.5);mk('sine',4,v*.08,.002,0,.2)}};
let crk=null;const discBus=()=>{const g=AC.createGain(),hp=AC.createBiquadFilter(),lp=AC.createBiquadFilter(),str=AC.createBiquadFilter(),wow=AC.createGain(),lf=AC.createOscillator(),lg=AC.createGain(),vb=AC.createOscillator(),vg=AC.createGain(),far=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=60;lp.type='lowpass';lp.frequency.value=5400;str.type='lowpass';str.frequency.value=1500;far.type='lowpass';far.frequency.value=16000;lf.frequency.value=.556;lg.gain.value=3.2;vb.frequency.value=5.1;vg.gain.value=2.6;lf.connect(lg).connect(wow);vb.connect(vg).connect(wow);lf.start();vb.start();
  str.connect(hp);hp.connect(lp).connect(far).connect(g).connect(out);g.gain.value=.0001;
  // 炒豆声：每转一圈重复的几粒灰尘，加一层极轻的底噪
  const S_=AC.sampleRate,n=S_*5.4|0,bf=crk||(crk=AC.createBuffer(1,n,S_)),fr=!crk.ok,d=bf.getChannelData(0);crk.ok=1;if(fr){let y=0;for(let i=0;i<n;i++){y+=(Math.random()*2-1-y)*.35;d[i]=y*.007}const tick=(s,a)=>{const i0=s*S_|0,l=S_*(.0006+.0014*Math.random())|0;for(let i=0;i<l;i++)d[(i0+i)%n]+=(Math.random()*2-1)*a*(1-i/l)**2};for(let i=0;i<4;i++){const s=Math.random()*1.8,a=.05+.08*Math.random();for(let k=0;k<3;k++)tick(s+k*1.8,a)}for(let i=0;i<46;i++)tick(Math.random()*5.3,.015+.10*Math.random()**3)}
  const cr=AC.createBufferSource();cr.buffer=bf;cr.loop=true;const cg=AC.createGain();cg.gain.value=0;cr.connect(cg).connect(lp);cr.start();return{in:hp,str,wow,g,far,cg,src:[cr,lf,vb],off(){const t=AC.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.05);for(const s of this.src)s.stop(t+.5);setTimeout(()=>{g.disconnect();str.disconnect()},600)}}};
const discPump=()=>{if(!disc.on||!disc.t0)return;while(disc.ni<DS().ev.length&&disc.t0+DS().ev[disc.ni][0]*DS().bt<AC.currentTime+1.3){const e=DS().ev[disc.ni++],t=max(AC.currentTime,disc.t0+e[0]*DS().bt);discVoice(t+(e[4]===3?Math.random()*.012:0),e)}};
let dtm=0;
const discPlay=async(i=song)=>{touch();boxOff();song=i;if(!SW.on)dress(discs[SW.cur],String(i),DS().n,DS().by,'');say2({t:'sound',on:true});disc.on=disc.run=true;disc.b=disc.k=disc.ni=0;disc.t0=0;disc.cue=true;try{await wake();if(!disc.on)return;disc.bus?.off();disc.bus=discBus();clearInterval(dtm);dtm=setInterval(discPump,200)}catch(e){disc.on=false}};
const discStop=()=>{touch();if(!playing)say2({t:'sound',on:false});disc.on=disc.run=false;disc.t0=0;clearInterval(dtm);disc.bus?.off();disc.bus=null;hush()};
const discMs=()=>round((AC.currentTime-disc.t0)*1e3);
/* 一起听自带的老唱片：对方换片、落针、停下，这边照着做；差得不多就不动，免得跳一下 */
let tq=null;const onTune=m=>{if(m.a==='ask'){if(disc.on&&disc.t0)say2({t:'tune',a:'state',i:song,p:discMs()});return}
  const s=SONGS[m.i];if(!s)return;if(view==='out'){tq=m.a==='stop'?null:{...m,at:performance.now()};return}tuneGo({...m,at:performance.now()})};
const tuneGo=m=>{const s=SONGS[m.i],from={p:m.p/1e3,at:m.at};
  if(m.a==='stop'){SW.next=null;if(SW.on&&SW.job?.local!==undefined)disc.halt=true;else if(disc.on)discStop();return}disc.halt=false;
  if(m.a==='swap'){pkClose();discPick({local:m.i,key:String(m.i),name:s.n,by:s.by,cover:'',remote:1});sayNote(`TA 换上了《${s.n}》`);return}
  disc.mine=false;if(SW.on&&(SW.next||SW.job)?.local===m.i){disc.from=from;return}
  if(disc.on&&song===m.i){if(!disc.t0){disc.from=from;return}if(abs(AC.currentTime-disc.t0-from.p-(performance.now()-m.at)/1e3)<.6)return}
  else sayNote(m.a==='state'?`和 TA 一起听《${s.n}》`:`TA 放了《${s.n}》`);
  if(SW.on){SW.next={local:m.i,key:String(m.i),name:s.n,by:s.by,cover:'',remote:1};return}
  disc.pend=null;disc.ext=null;if(disc.on)clearInterval(dtm);disc.bus?.off();disc.bus=null;discPlay(m.i);disc.from=from};
const discKey=$('disckey'),discGo=()=>{if(view!=='in'||mail.st||dia.st)return;pkOpen();canvas.focus({preventScroll:true})};discKey.onclick=discGo;
addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!mail.st&&!dia.st&&!mail.near&&!sit.st&&disc.near){e.preventDefault();discGo()}});

/* 每帧：转盘、唱臂、电平表、音符、提示 */
const dHM=HM.clone().multiply(DG.matrix),dInv=dHM.clone().invert(),dEye=V(),DTOP=dHM.clone();
const popNote=()=>{if(vk.v<.005)return;let m=null;for(const n of notes)if(!n.visible){m=n;if(Math.random()<.45)break}if(!m)return;const a=Math.random()*PI*2,r=.006+.011*Math.random();m.visible=true;m.u=0;m.L=2.9+.9*Math.random();m.x0=cos(a)*r;m.z0=sin(a)*r;m.dx=(Math.random()-.5)*.052;m.dz=.004+.016*Math.random();m.ph=Math.random()*6.28;m.h=.058+.030*Math.random();m.s=(.98+.34*Math.random())*mix(.62,1.163,vk.v)};
const simDisc=(dt,t)=>{if(tq){const q=tq;tq=null;tuneGo(q.a==='swap'?{...q,a:'play'}:q)}const D=disc,X=D.on?null:D.ext;if(SW.on)D.run=false;else if(lib.on||D.pend)D.run=D.on||!!X&&(X.playing||X.loading);if(X&&X.playing)X.pos+=dt;D.w+=((D.run?3.4907:0)-D.w)*(1-exp(-dt*(D.run?2.4:SW.on?2.6:1.0)));platter.rotation.y-=D.w*dt;
  // 唱臂：要挪动时先抬臂，挪到位再轻轻放下；唱片转起来才落针
  const want=D.run?armAt(mix(.0203,.0088,X?clamp(X.pos/(X.dur||240)):min(1,D.b/DS().len))):ARM0,off=abs(D.a-want),mv_=off>(D.mv?.002:.03)||D.cue&&D.l<.95;D.mv=mv_;if(D.cue&&D.l>=.95)D.cue=false;
  D.l+=clamp((mv_?1:0)-D.l,-dt*1.5,dt*2.6);if(!mv_)D.a=mix(D.a,want,1-exp(-dt*6));else if(D.l>.9){const s=dt*min(.62,.05+off*2.6);D.a+=clamp(want-D.a,-s,s)}
  const e=D.l*D.l*(3-2*D.l);tarm.rotation.set(-.085*e+(D.run&&!mv_?.0011*sin(platter.rotation.y+1):0),D.a,0);
  const down=D.run&&!mv_&&D.l<.02&&D.w>3;
  if(down){if(D.on&&D.bus){if(!D.t0){const F=D.from,p=F?F.p+(performance.now()-F.at)/1e3:-.55,q=p<DS().len*DS().bt?p:-.55;D.from=null;D.t0=AC.currentTime-q;D.ni=D.k=q>0?max(0,DS().ev.findIndex(e=>e[0]*DS().bt>=q)):0;if(D.mine)say2({t:'tune',a:'play',i:song,p:discMs()});D.bus.cg.gain.setTargetAtTime(1,AC.currentTime,.03)}D.b=max(0,(AC.currentTime-D.t0)/DS().bt)}else if(X){D.b+=dt/.52;if(D.pend&&!D.pend.sent){D.pend.sent=true;D.pend.at=t;if(D.pend.remote){if(lib.playing&&lib.track?.id===D.pend.id){D.pend=null;extNow()}}else say2({t:'play',list:D.pend.list,id:D.pend.id})}}else if(!D.on)D.b+=dt/DS().bt;
    if(X){const n=floor(D.b);if(n!==D.xb){D.xb=n;D.lv=min(1,D.lv*.4+.48+.34*Math.random());if(X.playing&&Math.random()<.72)popNote()}}else{
    while(D.k<DS().ev.length&&DS().ev[D.k][0]<=D.b){const n=DS().ev[D.k++];if(n[4]===0){D.lv=min(1,D.lv*.4+.52+.22*Math.random());if(n[2]>=1||Math.random()<.4)popNote()}else if(n[4]===2)D.lv=max(D.lv,.5)}
    if(D.b>=DS().len+2){if(D.on)discPlay((song+1)%SONGS.length);else{D.b=0;D.k=0;D.t0=0}}}}
  D.lv*=exp(-dt*2.1);vuN.forEach((n,i)=>{const v=clamp((D.lv*(i?.94:1)+.03*sin(t*(7+i*3))*D.lv)*Math.sqrt(vk.g),0,1);n.v=mix(n.v||0,v,1-exp(-dt*11));n.rotation.z=.86-1.45*n.v});
  // 音符踩着拍子往上跳：落脚时压扁，起跳时拉长，一路微微摇摆，始终朝着看它的人
  dEye.copy(camera.position).applyMatrix4(dInv);const B=(D.b%1+1)%1;for(const m of notes){if(!m.visible)continue;m.u+=dt/m.L*(down?1:2.4);const u=m.u;if(u>=1){m.visible=false;continue}
    const st=(B+m.ph*.08)%1,hop=calm?0:4*st*(1-st),sq=calm?0:exp(-st*9)+exp(-(1-st)*14)*.6,rise=m.h*(u*.92+.08*sstep(0,.12,u)),k=sstep(0,.09,u)*(1+.28*sin(min(1,u/.16)*PI))*(1-sstep(.80,1,u)),s=m.s*max(k,.001);
    m.position.set(DPC.x+m.x0*(1-u*.4)+m.dx*u+.0045*sin(u*7+m.ph),DPC.y+DRT+.0085*s+rise+.0085*hop*(1-u*.35),DPC.z+m.z0*(1-u*.5)+m.dz*u);m.scale.set(s*(1+.17*sq),s*(1-.20*sq+.07*hop),s*(1+.17*sq));
    m.rotation.set(0,atan2(dEye.x-m.position.x,dEye.z-m.position.z)*.9+.35*sin(u*6+m.ph),.20*sin((D.b+m.ph)*PI*.5)*(calm?.3:1),'YXZ')}
  // 声音随远近变化，出了屋就闷下来
  const ds=dEye.length(),inn=view==='in'&&inRoom({x:lx_(camera.position.x),z:lz_(camera.position.z)});if(D.bus&&AC){const n=AC.currentTime,g=inn?clamp(1.18-ds*.95,.45,1.05):view==='in'?mix(.16,.34,min(1,abs(doorA))):.13;D.bus.g.gain.setTargetAtTime(g*1.6*vk.g,n,vk.d||vk.on?.04:.12);D.bus.far.frequency.setTargetAtTime(inn?16000:view==='in'?mix(900,2600,min(1,abs(doorA))):1000,n,.15)}
  const fc=camera.getWorldDirection(tmp).x*(HOUSE.x+HS*DKP[0]-camera.position.x)+tmp.z*(HOUSE.z+HS*DKP[1]-camera.position.z);D.near=inn&&!sit.st&&ds<(D.near?.33:.30)&&fc>.02;
  if(lib.on){const g=view==='in'?inn?clamp(1.22-ds*.62,.72,1):mix(.32,.55,min(1,abs(doorA))):.6;if(abs(g-(D.gs??9))>.03){D.gs=g;say2({t:'gain',v:g})}}
  // 两个提示并排：选歌、拧音量
  const show=D.near&&!mail.st&&!dia.st&&!gl&&!pk.on&&!SW.on&&!cine.w&&!vk.w&&!vk.d;let x=0,y=0;if(show){tmp.set(0,.012,.030).applyMatrix4(dHM).project(camera);x=clamp((tmp.x*.5+.5)*W,146,W-146);y=clamp((.5-tmp.y*.5)*Hh,90,Hh-120)}pill(discKey,D,show,x-68,y,{dt});pill(volKey,vk,show,x+68,y,{dt})};
