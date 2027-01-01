/* ───────── 端上桌，坐下来吃 ─────────
   菜端出厨房，放到餐桌的转盘上（SLT 的 5–8 号位），坐到椅子上一口一口夹着吃。每盘菜先按高低排好“第几口夹哪几块”，
   吃了几口（d.e）跟着摆放一起告诉对方，所以两边看到的盘子里剩得一样多。吃完的空盘端回水槽冲干净，放回柜子里。 */
const DNB=[3,1,2.5,4,2.5,4.5,2.5,3,.5,5,3,6,3,5,3,3],EATS={C:[],W:[],tip:0,at:-99},DNK=.0246,TTY=FY+.0968;
for(let i=0;i<4;i++)SLT[5+i]=V(TB[0]+(i&1?1:-1)*DNK,TTY,TB[1]+(i&2?1:-1)*DNK);
const dsOn=s=>s<3||s>4,dnFree=()=>[5,6,7,8].find(i=>!KDS.L.some(d=>d.slot===i&&!d.Z))??-1,dnHands=()=>{if(!dsH())return false;sayNote('先把手里的菜放下');return true};
const dnPar=d=>{const h=d.p.z<-.405?kit:room;if(d.G.parent!==h){h.add(d.G);viaIn=viaEx=viaK=null;ck.sh=true;chanL.shadow.needsUpdate=true}};
/* 每盘分成几口：从最上面的夹起，一口夹挨在一起的几块，大块的一两块就是一口，葱花能夹一小撮。口数只看用了哪些食材（DNB，按食材编号），两边算出来一定一样 */
const dnOrd=d=>{if(d.gr)return d;const R=d.it.filter(e=>!e.x).sort((a,b)=>b.L0.y-a.L0.y),W=R.reduce((s,e)=>s+e.m,0),B=d.B=max(1,min(R.length,clamp(round([...(String(d.s).split(';')[1]||'')].reduce((s,c)=>s+(DNB[parseInt(c,16)]||0),0)),8,22)));d.gr=[];let u=0;for(let b=0;b<B;b++){const to=W*(b+1)/B,g=[R.shift()];u+=g[0].m;while(R.length>B-b-1&&(b===B-1||u+R[0].m*.5<to)){let k=0,m=9;for(let i=min(R.length,14)-1;i>=0;i--){const l=R[i].L0.distanceTo(g[0].L0);if(l<m){m=l;k=i}}u+=R[k].m;g.push(R.splice(k,1)[0])}d.gr.push(g)}return d};
const dnLeft=d=>dnOrd(d).B-d.e,dnSay=d=>d.e?':'+(d.e>=dnOrd(d).B?99:d.e):'';
/* 盘底的汤汁跟着变少，最后只剩一点油光 */
const dnSau=d=>{if(!d.sc)return;const u=d.sc.material.uni,f=clamp(d.e/d.B);d.s0??=[u.rd.value,u.op.value];u.rd.value=d.s0[0]*(1-.30*f*f);u.op.value=d.s0[1]*(1-.62*f*f)};
/* 吃到第 e 口。k 是谁在吃（0 左边椅子、1 右边椅子），-1 就直接拿掉，不演 */
const dnEat=(d,e,k)=>{dnOrd(d);const to=e>=99?d.B:min(e,d.B-1);while(d.e<to){const n=d.e++,C=EATS.C[k];if(C&&n===to-1&&to-n<2)dnBite(C,d,n);else{for(const q of d.gr[n]){q.x=1;q.h()}d.up=true}}dnSau(d)};
const dnBite=(C,d,n)=>{if(C.b)dnDrop(C.b);const g=V();for(const q of d.gr[n])g.add(q.L0);g.multiplyScalar(1/d.gr[n].length);C.b={d,t:0,g,L:d.gr[n],A:C.P.clone(),E:C.D.clone(),o0:C.o};C.r=0;for(const q of d.gr[n])q.x=1;if(C.k!==EATS.me)EATS.at=uTime.value};
const dnDrop=b=>{if(b.dn)return;b.dn=true;for(const q of b.L)q.h();b.d.up=true};
/* 自己夹一口 */
const dnMine=()=>sit.st===2&&(sit.i===2||sit.i===3)?sit.i-2:-1,dnTake=d=>{const k=dnMine(),C=EATS.C[k];if(!d||k<0)return;if(C.b&&C.b.t<.84){C.nx=d;return}if(d.Z||dnLeft(d)<1||d.slot<5)return;const n=d.e;d.e++;dnBite(C,d,n);dnSau(d);dsTell()};
/* 筷子：两根各自的位置由筷尖 P、朝向 D、张开多大 o 定。歇着的时候搁在筷架上 */
for(const k of[0,1]){const s=k?1:-1,C={k,s,b:null,r:1,o:.0022,g:CK.CS.map(c=>{const o=c.clone(true);o.visible=true;room.add(o);return o}),R:V(TB[0]+s*.0572,FY+.09405,TB[1]-s*.0206),F:V(s,-.0560,0).normalize()};C.P=C.R.clone();C.D=C.F.clone();C.A=C.R.clone();C.E=C.F.clone();EATS.C.push(C)}
const dnW=V(),dnH=V(),dnS=V(),dnPose=C=>{dnW.set(-C.D.z,0,C.D.x).normalize();C.g.forEach((o,i)=>{const e=i?1:-1;dnH.copy(C.P).addScaledVector(C.D,.0300).addScaledVector(dnW,e*.0011);dnS.copy(C.P).addScaledVector(dnW,e*C.o/2);o.position.copy(dnS);o.quaternion.setFromUnitVectors(aY,dnH.sub(dnS).normalize())})};EATS.C.forEach(dnPose);
const dnM=V(),dnMouth=C=>{if(C.k===dnMine()){dnM.copy(camera.position).applyMatrix4(HI);dnM.x-=sin(yaw)*.020;dnM.z-=cos(yaw)*.020;dnM.y-=.036;return dnM}const p=mate.p;if(p?.g.visible){p.head.getWorldPosition(dnM).applyMatrix4(HI);dnM.x+=sin(p.yaw)*.0300;dnM.z+=cos(p.yaw)*.0300;dnM.y+=.0085;return dnM}return null};
const dnG=V(),dnT=V(),dnU=V(),dnQ=new T.Quaternion(),DNT=2.55;
const dnStick=(C,dt)=>{const b=C.b,s=C.s;let go=C.o,P=dnT,D=dnU;if(b){b.t+=dt/DNT;const t=b.t,d=b.d,k1=fyE(0,.27,t),k2=fyE(.20,.38,t),k3=fyE(.46,.64,t),k4=fyE(.55,.84,t);dnG.copy(b.g).applyQuaternion(d.G.quaternion).add(d.G.position);
   // 先抬起来到菜的上方，落下去夹住，提起来，再送到嘴边
   P.copy(b.A).lerp(dnW.copy(dnG).setY(dnG.y+.0230),k1);P.y+=.0140*4*k1*(1-k1);P.lerp(dnG,k2);P.y+=.0270*k3;const M=dnMouth(C);if(M){P.lerp(M,k4);P.y+=.0080*4*k4*(1-k4)}
   D.copy(b.E).lerp(dnW.set(s*.33,.92,-s*.20),fyE(.02,.30,t));if(k4)D.lerp(dnW.set(-s*.62,.42,-s*.62),fyE(.52,.84,t));D.normalize();go=mix(mix(b.o0,.0062,fyE(.06,.26,t)),.0026,fyE(.36,.45,t));if(t>.86)go=.0022}
  else{C.r=min(1,C.r+dt/1.15);const e=soft5(C.r);P.copy(C.A).lerp(C.R,e);P.y+=.0200*4*e*(1-e);D.copy(C.E).lerp(C.F,e).normalize();go=.0022}
  const f=1-exp(-dt*24);C.P.lerp(P,f);C.D.lerp(D,f).normalize();C.o+=(go-C.o)*f;dnPose(C);
  if(b){const d=b.d;if(b.t>.45&&!b.dn){dnQ.copy(d.G.quaternion).invert();if(!b.off){b.off=b.L.map(q=>q.L0.clone().applyQuaternion(d.G.quaternion).add(d.G.position).sub(C.P));}b.c??=min(.62,.0042/max(1e-4,...b.off.map(v=>v.length())));const c=mix(1,b.c,fyE(.46,.66,b.t));b.L.forEach((q,i)=>{tzA.copy(b.off[i]).multiplyScalar(c).add(C.P).sub(d.G.position).applyQuaternion(dnQ);q.w(tzA,q.Q0)});d.up=true}
   if(b.t>=.86&&!b.dn){dnDrop(b);if(d.e>=d.B){if(C.k===dnMine())sayNote(d.n+'吃光啦');if(sit.st===2&&dnMine()>=0&&mate.p?.S>=2&&mate.p.S<4)for(let i=0;i<4;i++)heart(TB[0]+rnd(-.02,.02),TTY+.03,TB[1]+rnd(-.02,.02),1.1,.07)}}
   if(b.t>=.90){C.b=null;C.r=0;C.A.copy(C.P);C.E.copy(C.D);const n=C.nx;C.nx=null;if(n&&C.k===dnMine())dnTake(n)}}
  else if(C.r>=1&&C.P.distanceToSquared(C.R)<1e-10){C.P.copy(C.R);C.D.copy(C.F);C.o=.0022;dnPose(C);C.idle=true}};
/* 盘子底下的影子：贴着转盘的一小圈，落稳了才看着是放在上面的 */
EATS.sh=[0,1,2,3].map(i=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,uniforms:{k:{value:0}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying vec2 p;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(.02,.008,.004,k*(1.-smoothstep(.42,1.,r)));}'}),o=new T.Mesh(new T.CircleGeometry(.0290,48).rotateX(-PI/2),m);o.position.copy(SLT[5+i]).setY(TTY+.0002);o.renderOrder=3;o.visible=false;room.add(o);return o});
/* 空盘子冲干净：侧着伸到水龙头下面转一转，再飞回柜子里 */
const dnWash=d=>{if(d.Z)return;d.Z={ws:1};EATS.W.push({d,t:0,p:d.p.clone(),q:d.q.clone()});ck.sh=true},DNWT=4.2,dnWq=new T.Quaternion(),dnWp=V();
const dnWashing=dt=>{let wa=0;for(const w of[...EATS.W]){const d=w.d;w.t+=dt;const u=w.t/DNWT,h=fyHome[d.ves?'fbowl':'fdish'],a=fyE(0,.26,u),b=fyE(.66,1,u);
   const sw=sstep(.24,.34,u)*sstep(.68,.58,u),th=1.00+.09*sin(w.t*5.2)*sw,m=d.ves?SBL.h:0;dnWq.setFromAxisAngle(aX,th);dnWp.set(CX.HIT.x+.0034*sin(w.t*3.6)*sw,KY+.0052-m*cos(th),CX.HIT.z+.0042-m*sin(th));   // 盘面朝着人，水正好打在盘心偏上，下沿不碰沥水篮
   
   d.p.copy(w.p).lerp(dnWp,a);d.p.y+=.030*4*a*(1-a);d.q.copy(w.q).slerp(dnWq,a);if(b>0){d.p.lerp(h[0],b);d.p.y+=.034*4*b*(1-b);d.p.z+=.022*4*b*(1-b);d.q.slerp(h[1],b)}
   wa=max(wa,sstep(.20,.28,u)*sstep(.70,.62,u));if(d.sc){const c=d.sc.material.uni,k=sstep(.60,.34,u);w.op??=c.op.value;c.op.value=w.op*k;d.sc.visible=k>.02}
   d.G.position.copy(d.p);d.G.quaternion.copy(d.q);dnPar(d);ck.sh=true;if(u>=1){EATS.W.splice(EATS.W.indexOf(w),1);dsDrop(d)}}
  if(wa!==(ck.wa||0)){ck.wa=wa;ckDirty=true}else if(wa)ckDirty=true};
/* 看着哪一盘 */
const dnAim=()=>{const c=pA.copy(camera.position).applyMatrix4(HI),v=camera.getWorldDirection(pB).transformDirection(HI);let n=null,b=.62;for(const d of KDS.L){if(d.slot<5||d.Z||dnLeft(d)<1)continue;const k=dnS.set(d.p.x-c.x,d.p.y+.006-c.y,d.p.z-c.z).normalize().dot(v)+(EATS.d===d?.004:0);if(k>b){b=k;n=d}}return EATS.d=n};
const eatKey=$('eatkey'),eatP={};eatKey.onclick=()=>{dnTake(EATS.d);canvas.focus({preventScroll:true})};
/* 点盘子也行：锁着鼠标时看画面正中 */
const dnTap=e=>{if(dnMine()<0)return false;const x=locked()?W/2:e.clientX,y=locked()?Hh/2:e.clientY;let n=null,b=max(46,Hh*.085);for(const d of KDS.L){if(d.slot<5||d.Z||dnLeft(d)<1)continue;const p=fyAtS(d.p.x,d.p.y+.005,d.p.z),l=hypot(p[0]-x,(p[1]-y)*1.25);if(l<b){b=l;n=d}}if(n)dnTake(n);return!!n};
addEventListener('keydown',e=>{if(e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey||mail.st||dia.st||pk.on||view!=='in'||dnMine()<0||!EATS.d)return;e.preventDefault();e.stopPropagation();if(!e.repeat||!EATS.C[dnMine()].b)dnTake(EATS.d)},true);
/* 对方：端着菜走路时两手往前捧，吃的时候右手抬起来 */
const dnDoll=(p,dt)=>{const c=p.S===undefined&&KDS.L.some(d=>d.slot===7-dsMe()&&!d.Z),C=p.S===2||p.S===3?EATS.C[p.S-2]:null,e=C?.b&&C.k!==dnMine()?C.b.t:-1;p.cy=clamp((p.cy||0)+(c?dt/.30:-dt/.35));if(p.cy>0){setP(p.dp,{hop:0,roll:0,pitch:-.03,a:[-1.34,-.13,-1.34,.13],l:[0,0]});return sstep(0,1,p.cy)}
  if(e<0){p.ew=max(0,(p.ew||0)-dt/.5)}else p.ew=min(1,(p.ew||0)+dt/.4);if(!p.ew)return 0;const k=e<0?p.ek||0:fyE(.50,.82,e);p.ek=k;setP(p.dp,{hop:0,roll:.012*sin(uTime.value*9)*(e<0?p.ew:0),pitch:.05+.05*k,a:[-.66,-.54,mix(-1.05,-1.72,k),mix(.42,.10,k)],l:[0,0]});return sstep(0,1,p.ew)};
/* 每帧 */
const simDine=dt=>{EATS.me=dnMine();if(dsH()&&view==='in'&&!sit.st){const c=pA.copy(camera.position).applyMatrix4(HI),n=hypot(c.x-TB[0],c.z-TB[1])<.23;if(n&&!EATS.nr&&dnFree()<0)sayNote('桌上摆满了，先收一只盘子');EATS.nr=n}else EATS.nr=false;for(const C of EATS.C)if(C.b||C.r<1||!C.idle){C.idle=false;dnStick(C,dt)}if(EATS.W.length||ck.wa)dnWashing(dt);
 EATS.sh.forEach((o,i)=>{const d=KDS.L.find(d=>d.slot===5+i&&!d.Z),k=d?.80*sstep(.016,.0004,d.p.y-TTY)*(hypot(d.p.x-SLT[5+i].x,d.p.z-SLT[5+i].z)<.004?1:0):0;o.material.uniforms.k.value=k;o.visible=k>.01;const r=d?.ves?.80:1;if(o.scale.x!==r)o.scale.setScalar(r)});
 EATS.ln=(EATS.ln||0)+((sit.st===2&&EATS.me>=0&&KDS.L.some(d=>d.slot>4&&!d.Z)?1:0)-(EATS.ln||0))*(1-exp(-dt*2.2));const ok=EATS.me>=0&&view==='in'&&!mail.st&&!dia.st&&!pk.on&&!cine.w&&!pl.w,d=ok?dnAim():EATS.d=null;let x=0,y=0;if(d){const t=(d.e?'再夹一口 ':'夹一口 ')+d.n;if(eatKey.lastElementChild.textContent!==t)eatKey.lastElementChild.textContent=t;const p=fyAtS(d.p.x,d.p.y+.024,d.p.z);x=clamp(p[0],110,W-110);y=clamp(p[1],80,Hh-200)}pill(eatKey,eatP,!!d,x,y,{dt})};
// 开场准备时先在屋里画一遍盘子、汤碗、菜和汤汁，第一次端出厨房时不会顿
{const g=EATS.wg=new T.Group();for(const n of['fdish','fbowl']){const o=KO[n].clone(true);o.position.set(n==='fdish'?-.03:.03,0,0);o.quaternion.identity();o.visible=true;g.add(o)}const G=new T.BufferGeometry(),A=(n,a,k)=>G.setAttribute(n,new T.Float32BufferAttribute(a,k));A('position',[0,0,0,.004,0,0,0,.004,0],3);A('normal',[0,0,1,0,0,1,0,0,1],3);G.setAttribute('org',G.attributes.position);A('aux',[0,0,0,0,0,0,0,0,0],3);A('pid',[0,0,0],1);const e=new T.Mesh(G,foodMat(0));e.material.uni.gp.value=1;e.frustumCulled=false;e.receiveShadow=true;g.add(e);const l=fyLiq(g);l.visible=true;g.position.set(-.05,.17,.02);g.visible=false;room.add(g)}
