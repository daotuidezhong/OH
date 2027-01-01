/* ───────── 壁炉的火声：一段真实录音（CC0）做成的无缝循环。走近才响，走远很轻；在屋外要门开着才隐约听得见 ───────── */
const fire={on:false,buf:null,src:null,g:0,f:0,p:0,quiet:false},FPOS=V(.42,FY+.05,-.16),FLOOP=[.15,36.15],fQ=V(),fR=V();
// 声音设备和录音在加载时就备好：现场打开声音设备要三五十毫秒，会让起飞那一下顿住
const fireLoad=async()=>{actx();meowLoad().catch(()=>{});ksLoad().catch(()=>{});if(!fire.buf){const s=atob(FIRESND),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);fire.buf=await AC.decodeAudioData(u.buffer)}};
const fireOn=async()=>{if(fire.on)return;fire.on=true;try{actx();await AC.resume();await fireLoad();if(!fire.on)return hush();if(fire.src)return;
  if(!fire.gn){const lp=fire.lp=AC.createBiquadFilter(),g=fire.gn=AC.createGain(),c=AC.createDynamicsCompressor(),p=fire.pn=AC.createStereoPanner?.();lp.type='lowpass';g.gain.value=0;c.threshold.value=-10;c.knee.value=6;c.ratio.value=14;c.attack.value=.001;c.release.value=.12;lp.connect(g).connect(c);p?c.connect(p).connect(AC.destination):c.connect(AC.destination)}
  const s=fire.src=AC.createBufferSource();s.buffer=fire.buf;s.loop=true;[s.loopStart,s.loopEnd]=FLOOP;s.connect(fire.lp);s.start(0,FLOOP[0]+Math.random()*36);fire.g=fire.f=fire.p=-1}catch(e){fire.on=false}};
const fireSet=g=>{if(!fire.gn)return;fire.g=g;fire.gn.gain.setTargetAtTime(g,AC.currentTime,.12)};
const fireOff=()=>{if(!fire.on)return;fire.on=false;fireSet(0);const s=fire.src;fire.src=null;if(s){s.stop(AC.currentTime+.45);s.onended=()=>s.disconnect()}hush()};
/* 每帧：按人离炉膛多远定音量，越远高音也越弱；转头时左右跟着变 */
const simFire=()=>{if(view==='out'){if(fire.on)fireOff();return}if(!fire.on||!fire.src)return;const q=fQ.copy(camera.position).applyMatrix4(HI),inn=inRoom(q),d=q.distanceTo(FPOS),x=clamp((d-.24)/.64),open=min(1,abs(doorA));
  let g=.888*((1-x)**2.4*.93+.07),f=16000*.16**x;if(!inn){g*=.55*open;f=min(f,mix(700,3200,open))}/* 在厨房里做饭时，火声让到后面去 */g*=1-.80*ks.dk;f=mix(f,min(f,1300),ks.dk);if(fire.quiet||view!=='in'||document.hidden)g=0;
  fR.setFromMatrixColumn(camera.matrixWorld,0);const p=fQ.copy(FPOS).applyMatrix4(HM).sub(camera.position).normalize().dot(fR)*.55*sstep(.10,.35,d),n=AC.currentTime;
  if(abs(g-fire.g)>.004||g===0&&fire.g)fireSet(g);if(abs(f-fire.f)>120){fire.f=f;fire.lp.frequency.setTargetAtTime(f,n,.12)}if(fire.pn&&abs(p-fire.p)>.015){fire.p=p;fire.pn.pan.setTargetAtTime(clamp(p,-1,1),n,.08)}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&fire.on)fireSet(0)});
