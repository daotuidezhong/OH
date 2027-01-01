/* ───────── 坐下（沙发和餐椅）：两张沙发上真正空着的只有搭毯子的那一格（量过：大沙发左边是抱枕和两只玩偶，小沙发左边是抱枕、书和毛线，右边是红抱枕），所以一张沙发一个座 ───────── */
// s 坐下后眼睛的位置，f 站在座位前的位置，l 坐下后看着哪里，hit 座位能点的范围 [x0,x1,z0,z1]，n 走多近才提示，
// t 正好转半圈时往哪边转（朝屋子中间），tb 绕着餐桌走到椅子前
const SEATS=[{s:[.3545,.241,.214],f:[.3545,.128],l:[.392,.185,-.150],hit:[.3285,.3805,.15,.27],n:.095,t:-1},{s:[.118,.241,-.003],f:[.212,-.003],l:[.420,.190,.022],hit:[.07,.185,-.030,.024],n:.095,t:-1},
  ...[-1,1].map(s=>({s:[TB[0]+s*.168,.250,TB[1]],f:[TB[0]+s*.118,TB[1]],l:[TB[0]-s*.010,.165,TB[1]+.006],hit:[TB[0]+min(s*.134,s*.210),TB[0]+max(s*.134,s*.210),TB[1]-.036,TB[1]+.036],n:.128,t:s,tb:1})),
  {s:[-.478,.228,.087],f:[-.406,.149],l:[-.300,.118,-.041],hit:[-.515,-.405,.02,.13],n:.095,t:1,hs:1}],STANDY=FY+EYE;
const sit={st:0,i:0,near:-1,u:0,kx:0,ky:0,y0:0,x0:0,free:false},sitKey=$('sitkey'),songKey=$('songkey');
const sitYaw=(p,l)=>[atan2(p[0]-l[0],p[2]-l[2]),Math.asin((l[1]-p[1])/hypot(l[0]-p[0],l[1]-p[1],l[2]-p[2]))];
const sitGo=i=>{if(view!=='in'||mail.st||dia.st||pk.on||pals.some(p=>p.g.visible&&p.S===i))return;const S_=SEATS[i],q=eye.clone().applyMatrix4(HI);touch();held.clear();vel.set(0,0,0);
  if(hypot(q.x-S_.f[0],q.z-S_.f[1])>S_.n+.035||q.y>.33){sit.st=0;glide(V(S_.f[0],STANDY,S_.f[1]),V(...S_.s));gl.then=()=>sitGo(i);gl.keep=1;return}
  if(dsH()){const t=S_.tb?dnFree():-1;if(t>=0)dsGo(dsH(),t);else if(S_.tb){sayNote('桌上摆满了，先收一只盘子');return}else{dnHands();return}}
  gl=null;sit.i=i;sit.st=1;sit.u=0;sit.a=q;sit.free=false;sit.y0=yawT;sit.x0=pitchT;[sit.y1,sit.x1]=sitYaw(S_.s,S_.l);
  // 人坐下前先原地转身：走近的那一侧。差不多正好转半圈时，统一朝屋子中间那边转，不会一会儿左一会儿右
  let d=near2(sit.y1-yawT);if(abs(d)>2.79&&d*S_.t<0)d+=S_.t*PI*2;sit.d=d;sit.q=0;sit.T1=max(abs(d)<.2?.30:.55+.46*abs(d),hypot(q.x-S_.f[0],q.z-S_.f[1])/.17)};
const sitUp=()=>{if(sit.st!==2)return;touch();held.clear();vel.set(0,0,0);sit.st=3;sit.u=0;sit.free=false;sit.x0=pitchT;sit.a=eye.clone().applyMatrix4(HI)};
const sitStep=dt=>{const D=sit;if(!D.st)return;if(gl){D.st=0;return}const S_=SEATS[D.i],s=S_.s,q=V();
  const fx=S_.f[0]-s[0],fz=S_.f[1]-s[2],fl=hypot(fx,fz),hump=x=>sin(PI*clamp(x))**2;D.r=0;
  if(D.st===1){D.q+=dt/(calm?.01:1);const T1=D.T1,T2=1.50,u=clamp(D.q/T1),v=clamp((D.q-T1+.12)/T2),a=sstep(0,.9,u),k=swIO(0,1,u),b=swIO(.16,.90,v),c=swIO(.10,.88,v),ln=S_.hs?0:.013*hump(v/.62)/fl;
    // 一、站到沙发前，视线先放平，头和身体一起平稳地转过去，微微往转的方向带一点
    q.set(mix(D.a.x,S_.f[0],a),mix(D.a.y,STANDY,a)-.0022*hump(u*2%1)*min(1,abs(D.d)),mix(D.a.z,S_.f[1],a));
    if(S_.tb){const ax=D.a.x-TB[0],az=D.a.z-TB[1],bx=S_.f[0]-TB[0],t0=atan2(az,ax),t1=atan2(0,bx),r=mix(hypot(ax,az),abs(bx),sstep(0,.55,u)),t=t0+near2(t1-t0)*sstep(.15,.95,u);q.x=TB[0]+cos(t)*r;q.z=TB[1]+sin(t)*r}
    // 二、背对沙发了才坐：上身先往前倾、眼睛往下带一点，重心往后落，坐稳了再抬头
    q.x=mix(q.x,s[0],b)+fx*ln;q.z=mix(q.z,s[2],b)+fz*ln;q.y=mix(q.y,s[1],c)-.0042*hump((v-.80)/.20)+(S_.hs?.020*hump(v/.8):0);
    if(!D.free){yawT=D.y0+D.d*k;pitchT=mix(mix(D.x0,-.03,sstep(0,.55,u)),D.x1,sstep(.50,1,v))-.19*hump(v/.86);D.r=.026*Math.sign(D.d)*min(1,abs(D.d)/1.6)*hump(k)}
    if(v>=1)D.st=2}
  else if(D.st===2){q.set(...s);if(S_.tb){const l=EATS.ln||0;q.x-=S_.t*.040*l;q.y-=.004*l}   // 桌上有菜：身子往前凑一点
    q.y+=calm?0:.0007*sin(uTime.value*1.55)}
  else{D.u=min(1,D.u+dt/(calm?.01:1.45));const u=D.u,e=swIO(.04,.86,u),ln=S_.hs?0:.012*hump(u/.6)/fl;q.set(mix(D.a.x,S_.f[0],e)+fx*ln,mix(D.a.y,STANDY,swIO(.16,.98,u)),mix(D.a.z,S_.f[1],e)+fz*ln);if(!D.free)pitchT=mix(D.x0,-.05,sstep(.35,1,u))-.17*hump(u/.9);if(u>=1)D.st=0}
  eye.copy(q.applyMatrix4(HM))};
const pill=(el,o,show,x,y,t)=>{if(show){if(el.hidden){el.hidden=false;o.kx=x;o.ky=y;el.offsetWidth;el.classList.add('on')}const k=1-exp(-t.dt*16);o.kx+=(x-o.kx)*k;o.ky+=(y-o.ky)*k;el.style.transform=`translate(${o.kx.toFixed(1)}px,${(o.ky+sin(uTime.value*2.4)*3).toFixed(1)}px) translate(-50%,-50%)`}else if(!el.hidden){el.hidden=true;el.classList.remove('on')}},songP={};
/* 站在座位前、又看着沙发时才提示；坐下后提示起身和选歌 */
const simSit=dt=>{const c=lqS.copy(camera.position).applyMatrix4(HI),free=view==='in'&&!mail.st&&!dia.st&&!pk.on&&!gl&&!cine.w&&!pl.w,d=camera.getWorldDirection(tmp2);let n=-1,best=9;
  if(free&&!sit.st&&!pl.near&&inRoom(c))SEATS.forEach((S_,i)=>{if(pals.some(p=>p.g.visible&&p.S===i))return;const r=hypot(c.x-S_.f[0],c.z-S_.f[1]),vx=S_.s[0]-c.x,vz=S_.s[2]-c.z,L=hypot(vx,vz)||1,f=(d.x*vx+d.z*vz)/L/(hypot(d.x,d.z)||1);if(r<S_.n+(sit.near===i?.02:0)&&f>.35&&r<best){best=r;n=i}});
  sit.near=n;const seated=free&&sit.st===2,y=Hh-(W<760?132:128);let x=W/2,yy=y;if(n>=0){const s=SEATS[n].s;tmp.set(s[0],n===4?.195:.165,s[2]).applyMatrix4(HM).project(camera);x=clamp((tmp.x*.5+.5)*W,80,W-80);yy=clamp((.5-tmp.y*.5)*Hh,90,y)}
  const tw=seated&&(EATS.ln||0)>.05?min(330,max(84,W*.27)):0;   // 桌上有菜时两个按键往两边让，不挡盘子
  const hs=seated?sit.i===4:n===4,t=seated?hs?'下来':'起身':hs?'骑木马':'坐下';if(sitKey.lastChild.textContent!==t){sitKey.lastChild.textContent=t;sitKey.hidden=true;sitKey.classList.remove('on')}
  pill(sitKey,sit,n>=0||seated,seated?W/2-(hs?min(170,W*.24):tw?tw-20:62):x,yy,{dt});pill(songKey,songP,seated&&!hs,W/2+(tw||78),y,{dt});pill(rkKey,rkP,seated&&hs,W/2+min(170,W*.24),y,{dt})};
sitKey.onclick=()=>{sit.st===2?sitUp():sit.near>=0&&sitGo(sit.near);canvas.focus({preventScroll:true})};songKey.onclick=()=>{pkOpen();canvas.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||mail.st||dia.st||view!=='in')return;if(e.code==='KeyE'){if(sit.st===2){e.preventDefault();sitUp()}else if(!disc.near&&!mail.near&&sit.near>=0){e.preventDefault();sitGo(sit.near)}}else if(e.code==='KeyF'&&sit.st===2){e.preventDefault();pkOpen()}});
// 轻点到座位上（不算玩偶、抱枕那几格）
const seatAt=q=>SEATS.findIndex(({hit:[a,b,c,d]})=>q.y>.1&&q.y<.225&&q.x>a&&q.x<b&&q.z>c&&q.z<d);
