/* ───────── 对方也在小屋里：用玩偶站在 TA 的位置上 ─────────
   位置都用小屋自己的坐标（和 SEATS 一样）。here：我在哪，变了就告诉 OH；mate.at：对方在哪，null 就是不在里面。
   哪一只：蓝耳机小熊是生成同步码的人，粉色垂耳兔是输入同步码的人（和自习室一样），所以对方是兔子还是熊看 dia.ink。 */
const PME=.094,meQ=V();let meIn=false;                                   // PME：玩偶离我的镜头至少多远，走近了它会让开
const palMe=(x,z)=>meIn?hypot(x-meQ.x,z-meQ.z):9;
const here={k:'',at:0},hereStep=now=>{const f=v=>round(v*1e3);if(!lib.on||now-here.at<150)return;const q=view==='in'?meQ:null,si=q&&(sit.st===1||sit.st===2),s=si&&sit.i<4?sit.i+1:0,F=si?SEATS[sit.i].f:q&&pl.k==='dance'&&pl.on?FLOORS[pl.f].c:0,e=!q?0:si&&sit.i===4?rk.push?2:1:F&&!si?DE[pl.m]:pl.k==='hug'&&pl.on?5:0,m=q?{x:f(F?F[0]:q.x),z:f(F?F[1]:q.z),y:((round((ck.on?ck.yw??yaw:yaw)*50)%314)+314)%314,p:round(pitch*50),s,b:dia.st?1:0,...(e?{e}:{}),...(pl.n?{n:pl.n}:{}),...(ck.pk||ck.T[0]||ck.g>1||ck.on?{c:ckPut()}:{})}:null,k=m?[round(m.x/3),round(m.z/3),m.y,m.p,m.s,m.b,e,pl.n,m.c].join():'-';
  if(k===here.k)return;here.k=k;here.at=now;say2({t:'here',at:m})};
const mate={v:0,age:9,at:null,p:null,k:0,off:0,hy:0,say:0},matePal=()=>pals[dia.ink==='b'?1:0];
const onMate=m=>{const a=m.at,new_=a&&!mate.at,o=mate.at;if(a&&o){const v=hypot(a.x/1e3-o.x,a.z/1e3-o.z)/clamp(mate.age,.15,.6);mate.v+=(min(v,.9)-mate.v)*(mate.v<.03?1:.4)}else mate.v=0;mate.age=0;mate.at=a?{x:a.x/1e3,z:a.z/1e3,yaw:a.y/50+PI,pitch:a.p/50,s:a.s,b:a.b,e:a.e||0,n:a.n||0,c:a.c||null}:null;if(a)ckGet(a.c);if(a&&o&&(a.n||0)!==o.n&&a.n)mate.toss=1;if(a&&o&&dOf(a.e)>=0&&dOf(o.e)<0&&pl.k!=='dance')mate.inv=1;if(a&&o&&a.e===5&&o.e!==5)mate.hug=1;if(new_)mate.say=5};
// 隐去再出现时的一小圈雪光
const mPuff=(()=>{const n=34,a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([rnd(PI*2),rnd(.2,1),rnd(.3,1),rnd()],i*4);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('a',new T.Float32BufferAttribute(a,4));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{u:{value:1},s:{value:900}},vertexShader:'attribute vec4 a;uniform float u,s;varying float v;void main(){float e=1.-pow(1.-u,2.2);vec3 p=vec3(cos(a.x+e*.9),0.,sin(a.x+e*.9))*(.030+.030*a.y*e);p.y=.006+a.z*.105*e-.02*u*u;v=sin(3.1416*min(1.,u*(1.05+.5*a.w)))*step(u*(1.05+.5*a.w),1.);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=s*(.0022+.0030*a.w)/-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying float v;void main(){float d=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vec3(1.,.90,.78)*v*(exp(-d*d*5.)+.8*exp(-d*d*40.))*(1.-smoothstep(.8,1.,d)),1.);}'}));o.frustumCulled=false;o.visible=false;room.add(o);return o})();
const snowUp=p=>{palPar(p.x,p.z).add(mPuff);viaIn=viaEx=viaK=null;mPuff.position.set(p.x,p.y,p.z);mPuff.material.uniforms.u.value=0;mPuff.visible=true};
const mateStep=(p,dt)=>{const A=mate.at;mate.age+=dt;if(mate.age>.5)mate.v*=exp(-dt*9);p.cruise=mate.v;
  // 不在了，或者那里走不过去、被卡住了：先隐去
  if(p.g.visible&&(!A||mate.warp)){if(mate.k===1)snowUp(p);mate.k=max(0,mate.k-dt/.32);if(!mate.k){p.g.visible=false;mate.warp=false}}
  else if(A&&!p.g.visible){mate.off-=dt;if(mate.off<=0){p.S=undefined;p.sit=0;p.v=0;p.w_=undefined;p.x=A.x;p.z=A.z;const[c]=palSpot(p,A.x,A.z);[p.x,p.z]=c;p.y=palFloor(...c);p.yaw=A.yaw;p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.yaw;p.g.visible=true;mate.k=.001;mate.off=.25;snowUp(p)}}
  else if(A){mate.k=min(1,mate.k+dt/.45);
    const i=A.e===1||A.e===2?4:A.s-1,free=i>=0&&!(sit.st&&sit.i===i&&view==='in');if(!palSeat(p,free?i:-1,dt)&&!mateDance(p,A,dt)){palWalk(p,A.x,A.z,dt,p.hg>0?atan2(meQ.x-p.x,meQ.z-p.z):A.yaw,palIn(p.x,p.z)?.52:.76)}
    if(p.S===undefined&&(p.w_?.far||p.w_?.hold>(p.gate>0?6:2.5)))mate.warp=true}
  if(p.S===undefined||!p.g.visible)pCon.visible=false;else pCon.material.uniforms.k.value*=mate.k;
  if(!p.g.visible)return;const e=mate.k*mate.k*(3-2*mate.k);p.g.scale.setScalar(max(.001,e));
  // 抬头：离得近、又大致朝着我时，看着我的眼睛；不然就看 TA 真正看的方向
  let hy=0,pt=A?clamp(A.pitch,-.5,.45):0,on=false;if(A&&meIn){const dx=meQ.x-p.x,dz=meQ.z-p.z,d=hypot(dx,dz),a=near2(atan2(dx,dz)-p.yaw);on=d<(mate.lk?.62:.52)&&abs(a)<(mate.lk?1.25:1.0)&&p.v<(mate.lk?.22:.09);if(on){hy=clamp(a,-.85,.85);pt=clamp(atan2(meQ.y-p.y-1.45*PLK,d),-.3,.62)}}
  if(p.S!==undefined){hy=clamp(hy,-.36,.36);pt=min(pt,.12)}                                 // 坐着时后脑勺离靠背近，少仰一点
  mate.lk=on;p.still=on;const k=1-exp(-dt*4.5);p.hy=(p.hy||0)+(hy-(p.hy||0))*k;p.pitch+=(pt-p.pitch)*k};
/* 提示：TA 进来时说一声；TA 不在眼前时，在画面边上指个方向，写着在哪 */
const mTag=$('mtag'),mTxt=mTag.lastElementChild;
const mateWhere=(p,A)=>{if(A.b)return'在看日记';if(KDS.L.some(d=>d.slot===7-dsMe()&&!d.Z))return'端着菜';if(ckMate()>=0){const k=ckMate();return{F:'在拿菜',S:'在洗菜',B:'在切菜',W:'在打蛋',K:'在炒菜'}[ckSeg(k,ck.T[k]).st]}if(dOf(A.e)>=0)return'在跳'+DANCES[dOf(A.e)].n;if(p.S===4||A.e===1||A.e===2)return'在骑木马';if(p.S!==undefined||A.s)return A.s>2?uTime.value-EATS.at<7?'在吃饭':'坐在餐桌边':'坐在沙发上';const x=A.x,z=A.z;if(!palIn(x,z))return z>.4&&z<.62&&abs(x-.2)<.3?'在门口':'在院子里';if(z<-.40)return x>.2&&z<-.46?'在灶台前':'在厨房';if(hypot(x-.30,z+.10)<.17)return'在壁炉前';if(hypot(x+.405,z+.165)<.24)return'在圣诞树旁';if(x<-.1&&z>.25)return'在餐桌边';return'在屋里'};
const pU=V(),mateTag=(p,dt)=>{const A=mate.at,busy=mail.st||dia.st||pk.on||cine.w||view==='fly';mate.say=max(0,mate.say-dt);let show=false;
  if(A&&p?.g.visible&&!busy){const v=pV.set(p.x,p.y+.06,p.z).applyMatrix4(HM).applyMatrix4(camera.matrixWorldInverse),z=-v.z,h=Math.tan(camera.fov*PI/360),ax=v.x/(h*camera.aspect),ay=v.y/h,top=pU.set(p.x,p.y+.125,p.z).applyMatrix4(HM).project(camera).y,inside=z>0&&abs(ax)<z*.96&&abs(ay)<z*.96,wall=view==='in'&&(palIn(p.x,p.z)!==palIn(meQ.x,meQ.z)||(p.z<-.385)!==(meQ.z<-.385)&&(q=>q<KT.dx0+.01||q>KT.dx1-.01)(mix(meQ.x,p.x,(-.385-meQ.z)/(p.z-meQ.z))));
    if(view==='in'&&inside&&!wall)mate.un=0;else mate.un=min(9,(mate.un||0)+dt);show=mate.say>0||mate.un>1.2;
    if(show){const dir=view==='in'&&!inside?atan2(v.x,-v.z):0,side=abs(dir)<.02?0:dir>0?1:-1,x=view==='in'?side?(side>0?W-24:24):clamp((ax/z*.5+.5)*W,120,W-120):W/2,y=view==='in'?side?Hh*.44:clamp((.5-top*.5)*Hh-24,110,Hh*.6):max(96,Hh*.12);
      if(side!==mate.side){mate.side=side;mTag.dataset.side=side>0?'r':side<0?'l':''}if(mTag.hidden){mTag.hidden=false;mate.x=x;mate.y=y;mTag.offsetWidth;mTag.classList.add('on')}const k=1-exp(-dt*9);mate.x+=(x-mate.x)*k;mate.y+=(y-mate.y)*k;
      const s='TA '+(mate.say>0?'来了，':'')+mateWhere(p,A);if(mTxt.textContent!==s)mTxt.textContent=s;mTag.dataset.who=p.bear?'bear':'bunny';mTag.style.transform=`translate(${mate.x.toFixed(1)}px,${mate.y.toFixed(1)}px)`}}
  if(!show&&!mTag.hidden){if(mTag.classList.contains('on')){mTag.classList.remove('on');mate.hid=.3}else if((mate.hid-=dt)<0)mTag.hidden=true}else if(show)mTag.classList.add('on')};
const simMate=(dt,t)=>{if(mate.warm)return;meIn=view==='in';if(meIn)meQ.copy(eye).applyMatrix4(HI);if(pl.w)meIn=false;hereStep(performance.now());lookStep(performance.now());const p=matePal();if(mate.p&&mate.p!==p){mate.p.g.visible=false;mate.k=0}mate.p=p;if(mate.at||p.g.visible&&!p.drive)mateStep(p,dt);mateTag(p,dt);
  if(mPuff.visible){const u=mPuff.material.uniforms;u.s.value=smkU.px.value*HOUSE.s;if((u.u.value+=dt/.9)>=1)mPuff.visible=false}};
// 开场准备时两只玩偶和雪光先各画一遍，第一次出现、第一次出门时才不会顿
const mateWarm=on=>{mate.warm=!!on;playWarm(on);if(on)palSweep(0,0);pals.forEach((p,i)=>{p.g.visible=!!on;p.v=0;if(on){p.x=on[0]+i*.12;p.z=on[1];p.y=palFloor(p.x,p.z);p.g.position.set(p.x,p.y,p.z);p.g.scale.setScalar(1);mPuff.material.uniforms.u.value=.4;palPar(p.x,p.z).add(mPuff);mPuff.position.set(...p.g.position)}});mPuff.visible=!!on;pCon.set(0,on?.5:0);viaIn=viaEx=viaK=null};
/* 门：玩偶走到门前，把门朝自己这边拉开（朝那边推的话，门扇正好挡住它过去以后要走的路）；它还在门边就不关，门扇也不会扫到它 */
const palDoor=dt=>{let k=0;for(const p of pals){if(p.gate>0)p.gate-=dt;if(!p.g.visible||p.S!==undefined)continue;if(p.gate>0&&hypot(p.x-.222,p.z-.42)<.27||abs(doorA)>.02&&palSweep(p.x,p.z))k=palIn(p.x,p.z)?1:-1}return k};
const palHit=n=>{const a=doorA;for(const p of pals)if(p.g.visible){const d0=palLeaf(p.x,p.z);doorA=n;const d=palLeaf(p.x,p.z);doorA=a;if(d<PLEAF+.006&&d<d0)return true}return false};
// 我走路时不会走进玩偶里
const palBump=q=>{for(const p of pals)if(p.g.visible){const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz);if(d<.074&&d>1e-5&&abs(q.y-p.y-EYE)<.12){q.x=p.x+dx/d*.074;q.z=p.z+dz/d*.074}}return q};
