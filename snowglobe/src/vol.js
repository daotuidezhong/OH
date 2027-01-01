/* ───────── 功放上的音量旋钮：按住就能拧，靠近按 F 会凑过去看。音量和 OH 自习室的唱片机是同一个 ───────── */
const vk={on:false,w:0,e:0,pre:null,v:.7,sh:.7,push:0,g:1,d:null,hov:false,held:0,hk:0,r:20,x:0,y:0,sent:.7,done:.7,at:0},volKey=$('volkey'),volTag=$('voltag'),volP=V(),volQ=V(),volL=V();
try{const s=localStorage.getItem('ac-globe-volume');if(s!==null&&s!==''&&isFinite(s))vk.v=vk.sh=vk.sent=vk.done=clamp(+s)}catch(e){}
const volSet=(v,by=0)=>{const n=clamp(v);if(by&&n===vk.v&&(n===0||n===1))vk.push=clamp(vk.push+by*.25,-.022,.022);vk.v=n;vk.at=uTime.value};
/* 够得着旋钮：人在屋里、站在唱片柜正面、眼前没有别的界面 */
const volNear=()=>view==='in'&&!mail.st&&!dia.st&&!pk.on&&!gl&&!sit.st&&!cine.w&&!cine.on&&!SW.on&&dEye.z>.05&&abs(dEye.x)<.20&&dEye.length()<.36&&inRoom(lqS.copy(eye).applyMatrix4(HI));
const volOpen=()=>{if(vk.on||view!=='in'||mail.st||dia.st||pk.on||sit.st||cine.w||dnHands())return;touch();unlock();held.clear();vel.set(0,0,0);if(!volNear()){visit(IN.length-1);const end=()=>{gl=null;volOpen()},last=g=>{g.then=end;if(!g.c)vk.pre=g};if(gl){const f=gl.then;if(f)gl.then=()=>{f();if(gl)last(gl)};else last(gl)}return}volLean()};
const volLean=()=>{vk.on=true;vk.pre=null;document.body.classList.add('vol')};
const volClose=()=>{if(!vk.on)return;vk.on=false;vk.d=null;vk.held=0;canvas.style.cursor='';document.body.classList.remove('vol');canvas.focus({preventScroll:true})};
const volHit=(x,y,k,m)=>vk.x>-1e3&&hypot(x-vk.x,y-vk.y)<max(vk.r*k,m);
const volOwn=e=>e.target===canvas&&(vk.on||!!vk.d||volNear());
/* 绕着旋钮中心画圈，转多少角度旋钮就转多少；按在正中间时，往右往上是调大 */
addEventListener('pointerdown',e=>{if(!volOwn(e)||!e.isPrimary||e.button)return;const tch=e.pointerType!=='mouse';
  if(locked()){if(volHit(W/2,Hh/2,1.6,26)){e.stopPropagation();volOpen()}return}
  const hit=vk.on?volHit(e.clientX,e.clientY,2.3,60):volHit(e.clientX,e.clientY,1.6,tch?30:20);if(!hit&&!vk.on)return;e.stopPropagation();touch();
  vk.d={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,t:performance.now(),hit};if(hit)canvas.style.cursor='grabbing';try{canvas.setPointerCapture(e.pointerId)}catch(_){}},true);
addEventListener('pointermove',e=>{const d=vk.d;if(!d){if(e.pointerType!=='mouse'||e.target!==canvas||locked())return;const h=volOwn(e)&&volHit(e.clientX,e.clientY,vk.on?2.3:1.4,18);if(h!==vk.hov){vk.hov=h;canvas.style.cursor=h?'grab':soft?'move':''}if(vk.on)e.stopPropagation();return}
  if(e.pointerId!==d.id)return;e.stopPropagation();const dx=e.clientX-d.x,dy=e.clientY-d.y,ax=d.x-vk.x,ay=d.y-vk.y,bx=e.clientX-vk.x,by=e.clientY-vk.y,rm=max(9,vk.r*.32);d.x=e.clientX;d.y=e.clientY;d.m+=hypot(dx,dy);if(!d.hit)return;
  const a=hypot(ax,ay)>rm&&hypot(bx,by)>rm?near2(atan2(by,bx)-atan2(ay,ax)):(dx-dy)/70;volSet(vk.v+clamp(a,-1,1)/(PI*1.5),a)},true);
const volUp=e=>{const d=vk.d;if(!d||e.pointerId!==d.id)return;vk.d=null;e.stopPropagation();canvas.style.cursor=vk.hov&&d.hit?'grab':'';if(e.type==='pointercancel'||d.m>7||performance.now()-d.t>450)return;if(!vk.on)volOpen();else if(!d.hit)volClose()};
addEventListener('pointerup',volUp,true);addEventListener('pointercancel',volUp,true);
addEventListener('wheel',e=>{if(e.ctrlKey||!volOwn(e)||!vk.on&&!(vk.hov&&!locked()))return;e.preventDefault();e.stopPropagation();const s=-clamp(e.deltaY,-100,100)*.0004;volSet(vk.v+s,s)},{capture:true,passive:false});
const VKEY={KeyD:1,ArrowRight:1,KeyW:1,ArrowUp:1,KeyA:-1,ArrowLeft:-1,KeyS:-1,ArrowDown:-1};
addEventListener('keydown',e=>{if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||mail.st||dia.st||pk.on||view!=='in')return;
  if(!vk.on){if(e.code==='KeyF'&&!e.repeat&&!sit.st&&disc.near&&!mail.near&&!cine.w){e.preventDefault();e.stopPropagation();volOpen()}return}
  const s=VKEY[e.code];if(s){if(!e.repeat){vk.held=s;vk.hk=0;volSet(vk.v+s*.02,s)}}else if(e.code==='Home')volSet(0);else if(e.code==='End')volSet(1);else if(/^(Escape|Enter|Space|KeyE|KeyF)$/.test(e.code)){if(e.target.tagName==='BUTTON'&&/^(Enter|Space)$/.test(e.code))return;if(!e.repeat)volClose()}else return;e.preventDefault();e.stopPropagation()},true);
addEventListener('keyup',e=>{if(VKEY[e.code]===vk.held)vk.held=0},true);addEventListener('blur',()=>{vk.held=0;vk.d=null});
volKey.onclick=()=>{volOpen();canvas.focus({preventScroll:true})};
/* 镜头凑到功放跟前，看得见电平表、旋钮和上面转着的唱片 */
const vP=V(),vL=V(),vM=new T.Matrix4(),vQ=new T.Quaternion();
const volCam=dt=>{const C=vk;if(C.pre&&gl!==C.pre)C.pre=null;if(C.pre&&gl.u>.5){const g=gl;g.then=null;volLean();C.with=g}      // 走到跟前的最后几步就开始俯身，中间不停顿
  if(C.on&&(view!=='in'||mail.st||dia.st||pk.on||gl&&gl!==C.with))volClose();if(!C.on&&!C.w&&!C.e)return;C.w=clamp(C.w+(C.on?dt:-dt/.9)*(calm?50:1));C.e+=(soft5(C.w)-C.e)*(1-exp(-dt*(calm?200:18)));if(!C.w&&C.e<3e-4){C.e=0;return}const e=C.e,tall=W<Hh*.72;
  vP.set(tall?.006:.0085,tall?.0985:.0915,tall?.116:.080).applyMatrix4(dHM);vL.set(tall?.0075:.0085,.0745,.020).applyMatrix4(dHM);vM.lookAt(vP,vL,cUp);vQ.setFromRotationMatrix(vM);camera.position.lerp(vP,e);camera.quaternion.slerp(vQ,e)};
/* 每帧：旋钮跟手转过去，刻度灯一颗颗亮起来，拧到头会轻轻顶一下 */
const vCol=new T.Color();let volDots=-1;
const simVol=(dt,t)=>{if(view!=='in'){if(vk.on)volClose();vk.w=vk.e=0;vk.pre=null;if(cine.w){cine.on=false;cine.w=cine.k=0;document.body.classList.remove('pick')}}
  if(vk.held){vk.hk+=dt;if(vk.hk>.24)volSet(vk.v+vk.held*dt*.42,vk.held*dt*6)}
  vk.push*=exp(-dt*(vk.d||vk.held?5:13));vk.sh+=(vk.v-vk.sh)*(1-exp(-dt*(calm?60:24)));if(abs(vk.sh-vk.v)<2e-4)vk.sh=vk.v;vk.g=vk.v/.7;volG.rotation.z=PI*.75-PI*1.5*(vk.sh+vk.push);
  const lit=vk.sh*(VDN-1),hot=vk.hov||vk.d||vk.on?1:0;vk.h=mix(vk.h||0,hot,1-exp(-dt*9));const key=round(lit*24)+round(vk.h*24)/100;if(key!==volDots){volDots=key;for(let i=0;i<VDN;i++){const a=vk.sh<=0?0:clamp(lit-i+1),k=(1+.5*vk.h)*a;volD.setColorAt(i,vCol.setRGB(.09+2.7*k,.055+1.02*k,.03+.20*k))}volD.instanceColor.needsUpdate=true}
  if(vk.v!==vk.sent){vk.sent=vk.v;if(lib.on)say2({t:'volume',v:vk.v,done:false})}
  if(vk.v!==vk.done&&!vk.d&&!vk.held&&t-vk.at>.25){vk.done=vk.v;if(lib.on)say2({t:'volume',v:vk.v,done:true});else try{localStorage.setItem('ac-globe-volume',vk.v.toFixed(3))}catch(e){}}
  // 旋钮在画面上的位置和大小，给鼠标和手指用
  volP.copy(KN).setZ(KN.z+.005).applyMatrix4(dHM);volL.copy(volP).applyMatrix4(camera.matrixWorldInverse);if(volL.z<-.002&&view==='in'){vk.r=.0052*HS*Hh/(2*Math.tan(camera.fov*PI/360)*-volL.z);volP.project(camera);vk.x=(volP.x*.5+.5)*W;vk.y=(.5-volP.y*.5)*Hh}else vk.x=-1e4;
  const show=!!vk.d?.hit||vk.on&&vk.w>.35;if(show){const p=round(vk.v*100),s=p?p+'%':'静音';if(volTag.firstChild.textContent!==s)volTag.firstChild.textContent=s;const x=clamp(vk.x,96,W-96),y=clamp(vk.y+vk.r*(vk.on?1.75:1.5)+34,80,Hh-104);volTag.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;if(volTag.hidden){volTag.hidden=false;volTag.offsetWidth;volTag.classList.add('on')}volTag.classList.toggle('wide',vk.on)}else if(!volTag.hidden){volTag.hidden=true;volTag.classList.remove('on')}};
volTag.lastChild.textContent=coarse?'按住旋钮转动，点旁边放手':'按住旋钮转动，滚轮或 A D 也行，按 F 放手';
/* OH 里改了音量（自习室的滑杆），旋钮跟着转到那里 */
const volHost=v=>{if(typeof v!=='number'||!isFinite(v)||vk.d||vk.held||vk.v!==vk.done)return;vk.v=vk.sent=vk.done=clamp(v)};
