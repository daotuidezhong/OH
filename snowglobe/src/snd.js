/* ───────── 做饭的声音 ─────────
   全是真实录音（CC0，出处见 sound/CREDITS.md），剪成一下一下的，合在一段 cook.aac 里；COOKTB 记着每一下从第几秒开始、有多长。
   什么时候响只看画面走到哪儿：两边看到的一样，听到的也就一样。
   轻重：单下的（刀、磕蛋、放盘子）压过一直响的（水声、滋滋声），做饭的压过壁炉和唱片；人越远越轻，隔着墙就闷。 */
const ks={buf:null,V:[],L:{},hit:0,act:9,dk:0,last:{},t:[0,0,0],D:[],E:[],Q:[],f:0,op:0,dr:0,wa:0,dm:-1,st:-1,fl:0,tg:0},
 ksLoad=async()=>{if(ks.buf||ks.ld)return;ks.ld=true;try{const s=atob(COOKSND),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);ks.buf=await AC.decodeAudioData(u.buffer)}finally{ks.ld=false}},
 /* 每种声音：g 多响，n 同时最多几个（多了就把前一个收掉），p 轻重次序，lo 是压低别的多少 */
 KSD={peel:{g:.80,n:1,p:2,lo:.25},cut:{g:.95,n:2,p:3,lo:.45},smash:{g:.95,n:1,p:4,lo:.6},egg:{g:.80,n:1,p:3,lo:.4},shell:{g:.85,n:2,p:2,lo:.2},plop:{g:.80,n:1,p:2,lo:.2},ign:{g:.62,n:1,p:3,lo:.3},off:{g:.70,n:1,p:2,lo:.1},drop:{g:.95,n:2,p:3,lo:.30},scr:{g:1.25,n:2,p:2,lo:.62},salt:{g:2.1,n:3,p:2,lo:.60},plate:{g:.62,n:2,p:3,lo:.35},fro:{g:.72,n:1,p:3,lo:.2},frc:{g:.72,n:1,p:3,lo:.2},bino:{g:.66,n:1,p:3,lo:.25},binc:{g:.60,n:1,p:3,lo:.25},drain:{g:1.3,n:1,p:1,lo:0},water:{g:.5,n:1,p:1,lo:0}},
 KSF=V(-.060,.200,-.6145),KSH={carrot:1,pumpkin:1,potato:.95,cucumber:.88,pepper:.88,bokchoy:.78,garlic:.72,eggplant:.66,scallion:.62,tomato:.45,shiitake:.45,shrimp:.42,beef:.36,pork:.36,tofu:.18};
/* 站在这儿听那儿的声音：多响、多闷、偏左还是偏右 */
const ksA=V(),ksB=V(),ksR=V(),ksO={g:0,f:16000,p:0},ksHear=(P,o=ksO)=>{const l=ksA.copy(camera.position).applyMatrix4(HI),d=l.distanceTo(P);let g=1/(1+(d/.34)**2),f=16000*.45**clamp((d-.25)/.6);
  // 厨房和客厅之间隔着一堵墙，只有一个门洞；屋外要大门开着才隐约听得见
  if(inKit(l)!==inKit(P)){const q=sstep(.44,.14,hypot(l.x-kDoorC.x,l.z+.412));g*=mix(.42,.80,q);f=min(f,mix(2400,8000,q))}if(!inRoom(l)){const q=min(1,abs(doorA));g*=.5*q;f=min(f,mix(700,2600,q))}
  ksR.setFromMatrixColumn(camera.matrixWorld,0);o.p=clamp(ksB.copy(P).applyMatrix4(HM).sub(camera.position).normalize().dot(ksR)*.5*sstep(.05,.22,d),-1,1);o.g=g;o.f=f;return o};
const ksBus=()=>{if(ks.in)return;const i=ks.in=AC.createGain(),c=ks.c=AC.createDynamicsCompressor();c.threshold.value=-11;c.knee.value=8;c.ratio.value=10;c.attack.value=.002;c.release.value=.16;i.gain.value=0;i.connect(c).connect(AC.destination)},
 ksCh=()=>{const g=AC.createGain(),f=AC.createBiquadFilter(),p=AC.createStereoPanner?.()||AC.createGain();f.type='lowpass';g.connect(f).connect(p).connect(ks.in);return{g,f,p}},ksOk=()=>ks.buf&&ks.in&&AC.state==='running'&&!fire.quiet&&!document.hidden&&view==='in',
 ksEnd=(v,q=.018)=>{if(v.x)return;v.x=true;const n=AC.currentTime,g=v.g.gain;g.cancelScheduledValues(n);g.setTargetAtTime(0,n,q);try{v.s.stop(n+q*7)}catch{}};
/* 响一下。i 是第几个版本（不写就换着来，不连着用同一个）；r 快慢，f 最高到多亮，at 晚多久响，sk 从中间响起，d 只响多长 */
const ksHit=(k,P,{g=1,i=-1,r=1,f=20000,at=0,sk=0,d=0}={})=>{if(!ksOk())return null;const D=KSD[k],T_=COOKTB[k],h=ksHear(P),G=g*D.g*h.g;if(G<.006)return null;if(i<0){const n=T_.length;i=n<2?0:floor(rnd(n-1));if(n>1&&i>=(ks.last[k]??n))i++;ks.last[k]=i}
  // 同一种的前一下还没完，就把它收掉；总数太多时先收最不要紧的
  const S=ks.V.filter(v=>!v.x&&v.k===k);while(S.length>=D.n)ksEnd(S.shift(),k==='cut'?.012:.025);const A=ks.V.filter(v=>!v.x);if(A.length>=9)ksEnd(A.sort((a,b)=>a.p-b.p||a.t-b.t)[0]);
  const c=ksCh(),n=AC.currentTime+max(0,at),s=AC.createBufferSource(),[a,l]=T_[i],L=min(d||9,l-sk);if(L<.03)return null;s.buffer=ks.buf;s.playbackRate.value=r*rnd(.972,1.03);c.g.gain.setValueAtTime(sk||d?0:G,n);if(sk||d)c.g.gain.linearRampToValueAtTime(G,n+.015);if(d){c.g.gain.setValueAtTime(G,n+L*.6);c.g.gain.linearRampToValueAtTime(0,n+L/r)}c.f.frequency.value=min(h.f,f);if(c.p.pan)c.p.pan.value=h.p;s.connect(c.g);s.start(n,a+sk,L);
  const v={k,s,g:c.g,p:D.p,t:n,x:false};s.onended=()=>{v.x=true;s.disconnect();c.g.disconnect();c.f.disconnect();c.p.disconnect()};ks.V.push(v);ks.hit=max(ks.hit,D.lo*min(1,h.g*1.4)*min(1,g*1.3));if(G>.05)ks.act=0;return v};
/* 一直响的：要响才开，静了一秒就收掉 */
const ksLoop=(k,P,g,r=1,q=.09)=>{let c=ks.L[k];if(g<.004||!ksOk())g=0;if(!g&&!c)return;if(!c){const[a,l]=COOKTB[k][0],s=AC.createBufferSource();c=ks.L[k]=ksCh();c.s=s;c.g.gain.value=0;c.v=-1;c.z=0;s.buffer=ks.buf;s.loop=true;s.loopStart=a;s.loopEnd=a+l;s.connect(c.g);s.start(0,a+rnd(l*.9))}
  const h=ksHear(P),n=AC.currentTime,G=g*h.g*(1-ks.hit);if(abs(G-c.v)>.003||!G&&c.v){c.v=G;c.g.gain.setTargetAtTime(G,n,G<c.o?.03:q);c.o=G}c.f.frequency.setTargetAtTime(h.f,n,.1);if(c.p.pan)c.p.pan.setTargetAtTime(h.p,n,.08);c.s.playbackRate.setTargetAtTime(r,n,.1);if(G>.05)ks.act=0;c.z=g?0:c.z+ks.dt;if(c.z>1)ksKill(k)},
 ksKill=k=>{const c=ks.L[k];if(!c)return;delete ks.L[k];c.g.gain.setTargetAtTime(0,AC.currentTime,.03);c.s.stop(AC.currentTime+.25);c.s.onended=()=>{c.g.disconnect();c.f.disconnect();c.p.disconnect()}},
 ksOff=()=>{for(const v of ks.V)ksEnd(v);for(const k in ks.L)ksKill(k)};
/* 三条线上，走到哪一秒该响什么 */
const ksPlan=k=>{const S=CKD[k].S,E=[],W=V(BWC.x,KY+.012,BWC.z),B=V(CB.x,TT+.004,CB.z);if(k===1)EKF.forEach((e,i)=>{E.push([e.c1,()=>ksHit('egg',W,{i:0,g:.7})],[e.c2,()=>ksHit('egg',W,{i:1})],[e.o.a+.14,()=>ksHit('shell',W,{i:0})],[e.o.a+.46,()=>ksHit('shell',W,{i:2})],[e.o.a+.84,()=>ksHit('plop',W)],[e.x.b-.12,()=>ksHit('shell',CX.EH,{i:1,g:.7})])});
  if(k===2)for(const U of ck.U){const j=S['j'+U.i],q=S['q'+U.i],no=()=>ck.tr[U.i];for(let n=0;n<3;n++){if(j)E.push([j.a+PRW[0]+PRW[1]*(n+.32),()=>no()||ksHit('smash',B,{i:n%2,g:.34,f:900,d:.3})]);if(q)E.push([q.a+PRQ[0]+PRQ[1]*(n+.44),()=>no()||ksHit('smash',B,{i:n})])}}return E};
/* 炒菜那张单子上，每个动作响什么：[晚几秒, 响什么]。heat 是锅够不够热 */
const ksHeat=()=>clamp((fy.temp-.28)/.55),ksSiz=(g,i=-1)=>{const h=ksHeat();if(h>.05)ksHit('drop',FYW,{g:g*(.25+.75*h)*min(1,h*2.5),i})},ksFry=e=>{const c=e.c,K=FYW;if(c==='g')return[[2.86,()=>ck.tr.p||ksHit('plate',FYD,{g:.7})]];if(c>='1'&&c<='3')return[[0,()=>ks.f||ksHit('ign',K)]];if(c>='a'&&c<='d')return[[1.13,()=>ksSiz(1)]];if(c==='e')return[[1.10,()=>ksSiz(.85)]];if(c==='w')return[[1.55,()=>ksSiz(.8)]];if(c==='x')return[[.10,()=>ksHit('scr',K,{g:.5})],[.80,()=>{ksHit('scr',K,{g:.5,f:3000});ksSiz(.6)}]];
  if(c==='y'){const p=e.pre||0;return[...(p?[[2.30,()=>ksHit('plate',FYD,{g:.7})]]:[]),[p+1.75,()=>ksHit('scr',K,{g:.7})],[p+2.35,()=>ksHit('scr',K,{g:.7})]]}
  const s=SEAS.find(s=>s.c===c);if(!s||c<'k')return[];const D=fyDur(e);if(s.kind==='b')return[[D*.31+.12,()=>ksSiz(c==='k'?.30:.55)]];if(s.kind==='w')return[[D*.36,()=>{ksHit('water',K,{d:D*.36,g:.7});ksSiz(.9)}]];if(s.kind==='s')return c==='p'?[[D*.60+.12,()=>ksSiz(.35)]]:[[D*.565,()=>ksHit('salt',K,{g:c==='u'?.7:.9})]];
  const L=[];if(c==='s')for(let v=.33;v<.68;v+=.092)L.push([D*v,()=>ksHit('salt',K,{g:.8,r:.74})]);else for(let n=ceil((24*(e.t+D*.31)+PI/2)/(2*PI));;n++){const t=(2*PI*n-PI/2)/24-e.t;if(t>D*.69)break;L.push([t,()=>ksHit('salt',K)])}return L};
/* 每帧 */
const simSnd=dt=>{ks.dt=dt;if(!AC||CK.wm)return;if(view!=='in'){if(ks.V.length||ks.on)ksOff();ks.on=false;ksDuck(0,dt);return}if(!ks.buf){ksLoad().catch(()=>{});return}ksBus();ks.on=true;const n=AC.currentTime,ok=ksOk();if(ok!==ks.ok){ks.ok=ok;ks.in.gain.setTargetAtTime(ok?.92:0,n,.03)}ks.V=ks.V.filter(v=>!v.x||n-v.t<1);ks.hit=max(0,ks.hit-dt*2.6);ks.act+=dt;
 // 洗、磕蛋、备菜：看上一帧到这一帧跨过了哪几件事；一下子跳过去的（刚进来、补进度）不响
 for(const k of[1,2]){if(ks.D[k]!==CKD[k]){ks.D[k]=CKD[k];ks.E[k]=ck.pk?ksPlan(k):[];ks.t[k]=ck.d[k]}const a=ks.t[k],b=ck.d[k];ks.t[k]=b;if(b>a&&b-a<.4)for(const[t,f]of ks.E[k])if(t>a&&t<=b)f()}
 // 冰箱门
 {const S=CKD[0].S,d=swIO(.08,1,ckU(0,'open',ck.d[0]))*soft5(ck.dv)*(1-(S.go?swIO(.30,.80,ckU(0,'go',ck.d[0])):0)),o=ks.dr;ks.dr=d;if(d>o&&o<=.012&&d>.012&&d<.5)ksHit('fro',KSF);else if(d<o&&o>=.07&&d<.07&&o<.4)ksHit('frc',KSF)}
 // 水：开大开小跟着龙头走，关上时带一点下水声
 {const t=ck.d[0],S=CKD[0].S,w=max(ck.wa||0,ck.pk?sstep(.35,.75,ckU(0,'tap',t))*(1-(S.off?sstep(.15,.5,ckU(0,'off',t)):0))*sstep(.3,.7,ck.tapv):0),o=ks.wa;ks.wa=w;if(o>=.5&&w<.5)ksHit('drain',CX.HIT,{g:.9});ksLoop('water',CX.HIT,w*.80*(ck.wa?.9:1),.97+.06*w)}
 // 削皮：刀贴着皮走的时候才响，手一停就停
 {const s=ck.pk&&ckSeg(2,ck.d[2]),U=s&&s.n[0]==='s'?ck.U[+s.n.slice(1)]:null;let u=-1,r=null;if(U&&PRN[U.id]&&!ck.tr[U.i]){r=prStep(U,ck.d[2]);if(r.k<r.n&&r.u>=0&&r.u<PRS)u=r.u*PRT}const mv=ks.mv=ck.sp[2]>(ks.mv?.08:.25),id=u<0?'':U.i+'.'+r.k;if(ks.pv&&!ks.pv.x&&(!mv||id!==ks.pi&&u>=0))ksEnd(ks.pv,.03);if(u>=0&&mv&&id!==ks.pi&&PRS*PRT-u>.10){ks.pi=id;ks.pv=ksHit('peel',V(CB.x,TT+.010,CB.z),{sk:u>.03?u*.92:0,g:.85+.15*prVr(r.k,6),r:U.id==='pumpkin'?.90:1})}if(!mv)ks.pi=''}
 // 切：刀落到案板上的那一刻正好“嗒”一声；硬的脆，软的闷
 {const c=ck.ch;if(c&&!c.ks&&c.t>=.14){c.ks=1;{const h=KSH[c.U.id]??.7,w=max(0,.46-c.t)*(ck.cq.length>2?.18:.28);ksHit('cut',V(CB.x+c.x,TT+.003,CB.z),{g:mix(.50,1,h),f:mix(1500,17000,h**1.5),r:mix(.90,1.03,h),at:max(0,w-.08),sk:max(0,.075-w)})}}}
 // 打蛋
 {const s=ck.ne&&ck.pk?ckSeg(1,ck.d[1]):null;ksLoop('whisk',BWC,s&&s.n==='wh'&&ck.tr.e!==2?.95*sstep(.15,.7,ck.sp[1]):0,.86+.16*clamp(ck.sp[1]),.05)}
 // 灶台
 {const d=fy.d;if(d<ks.fd-1e-3||fy.log[0]!==ks.f0){ks.Q=[];ks.f0=fy.log[0]}ks.fd=d;for(const e of fy.log)if(!e.ks&&e.done!==undefined){e.ks=1;if(d-e.t<1)for(const[a,f]of ksFry(e))ks.Q.push([e.t+a,f])}ks.Q=ks.Q.filter(([t,f])=>{if(d<t)return true;if(d-t<.35)f();return false});
  if(ks.f&&!fy.fire&&fy.on)ksHit('off',FYW);ks.f=fy.fire;const at=ck.on&&ck.me===3||ckMate()===3,K=fyIn().length,h=ksHeat(),wt=fy.water+fy.juice,s=fyStk(),fr=fy.wetIn&&d-fy.wetIn<3?1-(d-fy.wetIn)/3:0;ks.fl+=((fy.fire?[0,.30,.62,1][fy.fire]:0)-ks.fl)*(1-exp(-dt*(fy.fire?2.2:9)));ksLoop('burn',FYW,ks.fl*.17,.94+.10*ks.fl);
  const g=h*(K?.50+.30*min(1,wt*3)+.35*fr:wt>.05?.42:fy.oil?.14:0)*(s&&K?1.15:1)*(at?1:.55);ksLoop('fry',FYW,min(.80,g*.78),.94+.10*h,.22);
  // 铲子：碰到锅的那一下刮一声，菜翻下来再滋一声
  if(s){if(s.id!==ks.st){ks.st=s.id;ks.sa=ks.sb=0}if(!ks.sa&&s.u>.15&&s.u<.8){ks.sa=1;ksHit('scr',FYW,{g:.85})}if(!ks.sb&&s.u>.56){ks.sb=1;if(K)ksSiz(.38)}}else ks.st=-1}
 // 盘子：放稳的那一下；端起来轻轻一声；洗好放回柜子
 for(const e of KDS.L){const on=dsOn(e.slot),o=e.kt;if(o!==undefined){if(on&&o<.93&&e.t>=.93)ksHit('plate',e.p,{g:1,r:e.ves?.88:1});else if(!on&&dsOn(e.ko)&&e.ko>=0)ksHit('plate',e.p,{g:.30,r:1.12,d:.2})}e.kt=e.t;e.ko=e.slot}
 for(const w of EATS.W){const u=w.t/DNWT;if(u>=.955&&!w.ks){w.ks=1;ksHit('plate',w.d.p,{g:.55,r:1.04})}}
 // 垃圾桶
 {const o=ks.op,p=BN.op;ks.op=p;if(p>o&&o<.02&&p>=.02)ksHit('bino',BN.p,{g:.9});else if(p<o&&o>=.12&&p<.12)ksHit('binc',BN.p)}
 // 壁炉、唱片、八音盒让一让：在厨房里、手上正忙，就压低一些；停下来两秒再慢慢回来
 ksDuck(ok&&inKit(ksA.copy(camera.position).applyMatrix4(HI))?ks.act<2?1:.45:0,dt)};
/* 0 不让，1 让到最低；让得快，回来得慢 */
const ksDuck=(v,dt)=>{const o=ks.dk;ks.dk+=(v-o)*(1-exp(-dt*(v>o?4.5:.9)));if(abs(ks.dk-v)<.003)ks.dk=v;if(out&&abs(ks.dk-(ks.do??0))>.01||ks.dk!==ks.do&&ks.dk===v&&out){ks.do=ks.dk;out.gain.setTargetAtTime((lib.on?.26:.55)*(1-.38*ks.dk),AC.currentTime,.06)}};
