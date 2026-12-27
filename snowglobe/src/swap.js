/* ───────── 换唱片：唱臂抬起归位 → 转盘停住 → 旧唱片从转盘上拿起来，竖着插回封套，封套放回柜子 → 抽出新的一张，摆上架，唱片抽出来放平套上转轴 → 转起来，落针出声 ───────── */
const SW={on:false,t:0,cur:0,job:null,next:null},SWL=5.6,CTR=V(DPC.x,DPT+DRT-.00025,DPC.z);
const swRest=mat4(.0395,CT,.0010,0,-.05,0).multiply(mat4(0,.0038,.0052,-.20)),swP=V(),swQ=new T.Quaternion(),swS=V(1,1,1);swRest.decompose(swP,swQ,swS);
const swUp=V(0,1,0).applyQuaternion(swQ),QX=new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2),QY=new T.Quaternion().setFromAxisAngle(V(0,1,0),-PI/2);
const bez=(o,a,b,c,d,u)=>{const v=1-u;return o.set(0,0,0).addScaledVector(a,v*v*v).addScaledVector(b,3*v*v*u).addScaledVector(c,3*v*u*u).addScaledVector(d,u*u*u)},swIO=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*x*(x*(6*x-15)+10)};
// 插在格子里时和旁边的唱片一样大，抽出来的路上长回封套本来的大小（差不到三毫米）
const grow=(d,k)=>{d.slv.scale.set(1,1,1).lerp(d.sc,1-k);d.rec.scale.setScalar(mix(.92,1,k));d.rec.visible=k>0};
// 唱片插在封套里的位置
const inSlv=(d,up=0)=>{d.rec.quaternion.copy(d.slv.quaternion).multiply(QX);d.rec.position.set(0,.0227*d.rec.scale.x+up,0).applyQuaternion(d.slv.quaternion).add(d.slv.position)};
const atRest=d=>{d.slv.position.copy(swP);d.slv.quaternion.copy(swQ)},atHome=d=>{d.slv.position.copy(d.home);grow(d,0);d.slv.quaternion.copy(QY);inSlv(d)};
const HI_=.0490,swTop=swP.clone().addScaledVector(swUp,.0227+HI_),QV=swQ.clone().multiply(QX),QE=new T.Quaternion(),QT=new T.Quaternion(),ezz=(a,b,t)=>{const x=clamp((t-a)/(b-a));return .5*(x*x*(3-2*x))+.5*swIO(0,1,x)};
// 一条曲线接一段直线，按走过的路程取点：速度从头到尾连着，中间不会停一下再走
const path=(a,b,c,d,L)=>{const N=80,l=[0],p=V(),q=a.clone();for(let i=1;i<=N;i++){bez(p,a,b,c,d,i/N);l.push(l[i-1]+p.distanceTo(q));q.copy(p)}const A=l[N];return{A,L:A+L,at(o,s){let i=1;while(i<N&&l[i]<s)i++;bez(o,a,b,c,d,(i-1+clamp((s-l[i-1])/(l[i]-l[i-1]||1)))/N);return clamp(s/A)}}};
const recP=path(CTR,CTR.clone().add(V(.001,.046,.036)),swTop.clone().addScaledVector(swUp,.019),swTop,HI_);
// 唱片：u=0 平躺在转轴上 → 提起、翻竖、从封套口上方直直落进去 → u=1 整张在封套里
const recFly=(d,u,y)=>{const s=u*recP.L;if(s>=recP.A)return inSlv(d,recP.L-s);const f=recP.at(d.rec.position,s);QE.setFromAxisAngle(V(0,1,0),y);d.rec.quaternion.copy(QE).slerp(QV,swIO(.12,.80,f))};
// 封套：先往上提过木架前沿，再往前拿、转成侧面，最后直直插进柜子里自己那格
const slvFly=(d,u)=>{const h=d.home,f=V(h.x,h.y,.0560),r=clamp((.0560-h.x)/.09),P=d.path||(d.path=path(swP,swP.clone().add(V(.001,.046+.022*r,.008+.052*r)),f.clone().add(V(0,.010,.046)),f,.0560-h.z)),s=u*P.L,k=P.at(d.slv.position,s);grow(d,1-sstep(.35,.85,k));if(s>P.A)d.slv.position.z=.0560-(s-P.A);QT.copy(swQ).slerp(QY,swIO(.36,.88,k));d.slv.quaternion.copy(QT)};
/* 每次随机从柜子里抽一张：不和上几次重样，也不紧挨着刚空出来的那格 */
const drawn=[];const draw=d=>{const o=discs[1-discs.indexOf(d)],far=(q,g)=>drawn.every(i=>abs(SPN[i].x-q.x)>g)&&(o.s<0||abs(SPN[o.s].x-q.x)>.009),side=Math.random()<.5?-1:1;let L=[];for(const g of[.008,.003,0]){L=SPN.map((q,i)=>i).filter(i=>i!==d.s&&i!==o.s&&far(SPN[i],g));if(L.length>5)break}const S=L.filter(i=>SPN[i].x*side>0);if(S.length)L=S;const i=L[floor(Math.random()*L.length)];slotIn(d,i);atHome(d);drawn.push(i);if(drawn.length>4)drawn.shift()};
for(const d of discs)draw(d);grow(discs[0],1);atRest(discs[0]);
/* 一起听：对方换唱片时，这边的唱片机也自己换（remote），镜头不跟过去，也不再告诉 OH 一遍 */
const extNow=()=>{const X=lib.track;disc.ext=X?{...X,playing:lib.playing,loading:lib.loading,pos:disc.ext?.id===X.id?disc.ext.pos:0,dur:disc.ext?.id===X.id&&disc.ext.dur||X.duration/1000}:null};
const discPick=j=>{touch();disc.halt=false;if(j.local!==undefined){disc.mine=!j.remote;disc.from=null;if(!j.remote)say2({t:'tune',a:'swap',i:j.local,p:0})}if(disc.on){disc.on=false;clearInterval(dtm);disc.bus?.off();disc.bus=null}boxOff();disc.pend=j.id?{...j,sent:false}:{local:1};disc.ext=null;if(j.local!==undefined)say2({t:'sound',on:true});if(!j.remote||j.local!==undefined)say2({t:'cue',id:j.id||0});wake().catch(()=>{});
  if(!j.remote)cineOn();const o=discs[1-SW.cur];if(SW.on&&SW.t<2.2){SW.job=j;dress(o,j.key,j.name,j.by,j.cover);return}if(SW.on){SW.next=j;return}draw(o);SW.on=true;SW.t=-1;SW.w=0;SW.job=j;dress(o,j.key,j.name,j.by,j.cover)};
const swDone=()=>{const j=SW.job;SW.cur=1-SW.cur;SW.on=false;SW.job=null;if(SW.next){const n=SW.next;SW.next=null;return discPick(n)}
  if(j.local!==undefined){disc.pend=null;if(disc.halt){disc.halt=false;say2({t:'sound',on:false});return}discPlay(j.local)}else{disc.ext={id:j.id,name:j.name,artist:j.by,cover:j.cover,playing:false,loading:true,pos:0,dur:j.dur};disc.b=0}};
const simSwap=(dt,t)=>{if(drs.length)drs.shift()();const a=discs[SW.cur],b=discs[1-SW.cur],y=platter.rotation.y;
  if(!SW.on){a.rec.position.copy(CTR);a.rec.quaternion.setFromAxisAngle(V(0,1,0),y);if(disc.pend?.sent&&t-disc.pend.at>14){const r=disc.pend.remote;disc.pend=disc.ext=null;if(r)extNow()}return}
  if(SW.t<0){SW.w+=dt;a.rec.position.copy(CTR);a.rec.quaternion.setFromAxisAngle(V(0,1,0),y);if(abs(disc.a-ARM0)<.05&&disc.w<.30||SW.w>5)SW.t=0;return}
  SW.t+=dt*(calm?40:1);const q=SW.t;
  // 前一个动作快收住时后一个已经起手，一气呵成
  slvFly(a,ezz(1.72,3.12,q));recFly(a,ezz(0,1.86,q),y);
  if(q>=2.45)slvFly(b,1-ezz(2.45,3.92,q));recFly(b,1-ezz(3.74,SWL-.05,q),y);
  if(q>=SWL){atHome(a);atRest(b);swDone()}};
/* 换片时镜头自己凑过去看，落针后回到原来的位置；中途按键或点一下就提前回来 */
const soft5=x=>x*x*x*(x*(6*x-15)+10);
const cine={on:false,w:0,k:0,h:0},cQ=new T.Quaternion(),cP=V(),cL=V(),cM=new T.Matrix4(),cUp=V(0,1,0);
const cineOn=()=>{cine.on=true;cine.h=0;document.body.classList.add('pick')},cineOff=()=>{cine.on=false};
const cineStep=dt=>{const C=cine;if(!C.on&&!C.w)return;const busy=SW.on||disc.pend&&!disc.pend.sent||disc.cue||disc.mv||disc.l>.02;if(!busy)C.h+=dt;else C.h=0;if(C.h>1.5||mail.st||dia.st||view!=='in')C.on=false;
  C.w=clamp(C.w+(C.on?dt/1.25:-dt/1.1)*(calm?50:1));if(!C.w){C.k=0;if(!pk.on)document.body.classList.remove('pick');return}
  C.k=clamp(C.k+((SW.on&&SW.t<SWL-1.4)?-dt/1.4:dt/2.0));const e=soft5(C.w),k=soft5(C.k),tall=W<Hh*.72,wd=(a,b)=>a.map((x,i)=>mix(x,b[i],k));
  cP.set(...wd(tall?[-.215,.330,.028]:[-.142,.268,.022],tall?[-.108,.262,-.006]:[-.072,.226,-.002]));cL.set(...wd([.014,tall?.150:.157,.020],[.012,.156,-.010]));
  cP.applyMatrix4(HM);cL.applyMatrix4(HM);cM.lookAt(cP,cL,cUp);cQ.setFromRotationMatrix(cM);const D=camera.position.distanceTo(cP);camera.position.lerp(cP,e);camera.position.y+=min(.09,D*.22)*sin(PI*e);camera.quaternion.slerp(cQ,e)};
addEventListener('keydown',e=>{if(cine.on&&cine.w>.3&&!pk.on&&(KEY[e.code]||/^(Escape|Enter|Space|KeyE|KeyF)$/.test(e.code))){cineOff();e.preventDefault();e.stopPropagation()}},true);
