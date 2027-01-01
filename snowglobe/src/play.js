/* ───────── 玩：骑木马、跳舞、摸猫、抱一抱、扔雪球 ─────────
   pl：正在做的事（k），w 是镜头凑过去多少；n 是扔过几个雪球，跟着位置一起告诉对方。 */
const pl={k:'',on:false,w:0,t:0,near:'',f:0,n:0,P:V(),L:V(),a0:0,m:0},rkKey=$('rkkey'),plKey=$('playkey'),rkP={},plP={};
/* 声音都很轻：铃铛、咕噜声、雪球 */
const sfx=f=>{if(fire.quiet)return;try{wire();const go=()=>{f(AC,AC.currentTime+.01);clearTimeout(sfx.t);sfx.t=setTimeout(hush,5600)};AC.state==='running'?go():AC.resume().then(go).catch(()=>{})}catch(e){}};
const sNoise=(A,t,d,ty,f0,f1,v,at=.006)=>{const n=A.sampleRate*d|0,b=A.createBuffer(1,n,A.sampleRate),D=b.getChannelData(0);for(let i=0;i<n;i++)D[i]=Math.random()*2-1;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type=ty;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(out);s.start(t);return g};
const sBell=v=>sfx((A,t)=>{for(const[f,k]of[[2637,1],[3520,.6],[4210,.35]]){const o=A.createOscillator(),g=A.createGain();o.frequency.value=f*(1+rnd(-.004,.004));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*k,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.connect(g).connect(out);o.start(t);o.stop(t+.36)}});
// 真的小猫录音（CC0，和自习室“拍一拍”用的是同一段）
const meow={buf:null},meowLoad=async()=>{if(meow.buf)return;const s=atob(MEOWSND),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);meow.buf=await AC.decodeAudioData(u.buffer)};
const sMeow=(at=0)=>sfx((A,t)=>{if(!meow.buf){meowLoad().catch(()=>{});return}const s=A.createBufferSource(),g=A.createGain();s.buffer=meow.buf;s.playbackRate.value=rnd(.96,1.05);g.gain.value=.62;s.connect(g).connect(out);s.start(t+at)});
const sPurr=(at=0)=>sfx((A,t)=>{t+=at;const d=3.9,g=A.createGain(),lp=A.createBiquadFilter(),am=A.createGain(),o=A.createOscillator(),l=A.createOscillator(),lg=A.createGain(),sl=A.createOscillator(),sg=A.createGain();o.type='sawtooth';o.frequency.value=52;lp.type='lowpass';lp.frequency.value=230;am.gain.value=.5;l.frequency.value=25;lg.gain.value=.5;l.connect(lg).connect(am.gain);sl.frequency.value=.62;sg.gain.value=5;sl.connect(sg).connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.42,t+.5);g.gain.setValueAtTime(.42,t+d-.8);g.gain.linearRampToValueAtTime(0,t+d);o.connect(lp).connect(am).connect(g).connect(out);for(const x of[o,l,sl]){x.start(t);x.stop(t+d)}});
/* ── 木马：弧形摇板在地板上滚，不是绕一个点转。摇板下沿正好是抛物线，所以每一刻压在地上的是哪一点都算得出来，不打滑也不离地 ── */
const RKA=.016/.058**2/1.15,RKY=.0029*1.15,rkE=V(-.021,.157,0),rkS=V(-.001,.0862,0),rkQ=V();
const rkPose=th=>{const g=Math.tan(th),x=g/(2*RKA),y=RKY+RKA*x*x,q=2*RKA*x,arc=(q*sqrt(1+q*q)+Math.asinh(q))/(4*RKA),c=cos(th),s=sin(th);horseR.rotation.z=-th;horseR.position.set(arc-(c*x+s*y),s*x-c*y,0);horseR.updateMatrix();horse.updateMatrix()};
const rkAt=(o,p)=>o.copy(p).applyMatrix4(horseR.matrix).applyMatrix4(horse.matrix);
const simHorse=dt=>{const me=view==='in'&&sit.i===4&&(sit.st===2||sit.st===1&&sit.q>sit.T1+.9),p=mate.p,ta=p&&p.g.visible&&p.S===4&&p.u>.8,A=max(me?rk.push?.27:.085:0,ta?mate.at?.e===2?.27:.085:0)*(calm?.25:1),w=5.1;if(!me)rk.push=rk.tp=0;
  if(A||abs(rk.th)+abs(rk.v)>.0004){if(A&&abs(rk.th)+abs(rk.v)<.02)rk.v+=.10;const n=max(1,ceil(dt/.009)),h=dt/n;for(let i=0;i<n;i++){const e=rk.th*rk.th+(rk.v/w)**2;rk.v+=(-w*w*rk.th+(A?clamp((A*A-e)*26,-1.1,1.1):-.60)*rk.v)*h;const o=rk.v0||0;rk.th=clamp(rk.th+rk.v*h,-.30,.30);if(o*rk.v<0&&abs(rk.th)>.15&&view==='in'&&eye.distanceTo(rkAt(rkQ,rkS).applyMatrix4(HM))<.9)sBell(.030*abs(rk.th)/.27);rk.v0=rk.v}rkPose(rk.th)}else if(rk.th||!rk.ok){rk.th=rk.v=0;rk.ok=1;rkPose(0)}
  rkAt(rkQ,rkE);SEATS[4].s[0]=rkQ.x;SEATS[4].s[1]=rkQ.y;SEATS[4].s[2]=rkQ.z;rkAt(rkQ,rkS);PSEAT[4].s[0]=rkQ.x;PSEAT[4].s[1]=rkQ.y;PSEAT[4].s[2]=rkQ.z;
  // 骑在上面时，人和木马是一起摇的：眼睛的位置钉在马背上，视线跟着起伏，只比木马稍微稳一点
  const k=me&&sit.st===2?1:0,d=near2(yaw-(PI/2+.62+PI));rk.k=(rk.k||0)+(k-(rk.k||0))*(1-exp(-dt*4));rk.cp=-rk.th*.78*cos(d)*rk.k;rk.cr=-rk.th*.78*sin(d)*rk.k};
for(const[a,v]of[['pointerdown',1],['pointerup',0],['pointercancel',0],['pointerleave',0]])rkKey.addEventListener(a,()=>{rk.tp=v});rkKey.onclick=()=>canvas.focus({preventScroll:true});
/* ── 小爱心 ── */
const hearts=(()=>{const H=new T.Shape(),k=1;H.moveTo(0,-k);H.bezierCurveTo(-k*.35,-k*.55,-k*1.05,-k*.15,-k,k*.38);H.bezierCurveTo(-k*.95,k*.95,-k*.18,k,0,k*.42);H.bezierCurveTo(k*.18,k,k*.95,k*.95,k,k*.38);H.bezierCurveTo(k*1.05,-k*.15,k*.35,-k*.55,0,-k);
  const g=new T.ExtrudeGeometry(H,{depth:.34,bevelEnabled:true,bevelSize:.20,bevelThickness:.22,bevelSegments:6,curveSegments:20}).translate(0,0,-.17),m=M.iRedP.clone();m.color.set(0xe2384e);m.emissive.set(0x8a1424);m.emissiveIntensity=.55;
  return Array.from({length:12},()=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=false;o.visible=false;o.u=1;room.add(o);return o})})();
const heart=(x,y,z,s=1,up=.075,j=.012)=>{const o=hearts.find(h=>h.u>=1);if(!o)return;const h=palPar(x,z);if(o.parent!==h){h.add(o);viaIn=viaEx=viaK=null}o.u=0;o.o=[x+rnd(-j,j),y,z+rnd(-j,j),rnd(PI*2),rnd(.8,1.25)*s,rnd(1.5,2.1),up];o.visible=true};
const simHearts=(dt,t)=>{for(const o of hearts)if(o.visible){o.u+=dt/o.o[5];if(o.u>=1){o.visible=false;continue}const[x,y,z,a,s]=o.o,u=o.u;o.position.set(x+sin(a+u*5)*.007*u,y+o.o[6]*(1-(1-u)**1.7),z+cos(a+u*4)*.005*u);o.rotation.set(0,atan2(lx_(camera.position.x)-o.position.x,lz_(camera.position.z)-o.position.z)+.45*sin(t*2.4+a),.16*sin(t*3+a));o.scale.setScalar(.0042*s*sstep(0,.14,u)*(1-sstep(.72,1,u))+1e-6)}};
const mePal=()=>pals[dia.ink==='b'?0:1];
/* ── 雪球 ── */
const snSeed=seed;
// 雪砸开的样子：中间一片压实的、边上崩碎的雪，顺着几个方向溅出去的碎块，再往外是细雪粒。H 是厚薄，A 是有没有雪
const snPat=(N,k)=>{const H=new Float32Array(N*N),A=new Float32Array(N*N),rc=a=>.31+.32*fbm(cos(a)*1.9+k,sin(a)*1.9+k*2.3)+.16*(fbm(cos(a)*7+k*3,sin(a)*7+k)-.5),rays=Array.from({length:9},(_,i)=>(i+rnd(-.35,.35))/9*PI*2);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)/N*2-1,y=(j+.5)/N*2-1,r=hypot(x,y);if(r>.75)continue;const q=r/rc(atan2(y,x)),b=max(0,1-q**2.3)**.75;if(b)H[j*N+i]=b*(.26+.78*fbm(x*5+k*3,y*5)+.42*(fbm(x*15+k,y*15+9)-.5))*(1-.34*exp(-((r/.15)**2)))}
  const put=(x,y,s,el,a,h)=>{const R=ceil(s*el*N/2)+1,cx=(x+1)/2*N,cy=(y+1)/2*N,c=cos(a),t=sin(a),w=rnd(9);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=floor(cx)+i,Y=floor(cy)+j;if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const dx=(X+.5-cx)/N*2,dy=(Y+.5-cy)/N*2,u=(dx*c+dy*t)/(s*el),v=(-dx*t+dy*c)/s,an=atan2(v,u),d=hypot(u,v)/(1+.24*sin(an*3+w)+.14*sin(an*5+w*2));if(d<1){const z=h*sqrt(1-d*d);if(z>H[Y*N+X])H[Y*N+X]=z}}};
  for(let i=0;i<120;i++){const a=rays[i%9]+rnd(-.20,.20),d=.30+.60*rnd()**1.5,s=(.066*(1-d)+.012)*rnd(.55,1.35);put(cos(a)*d,sin(a)*d,s,rnd(1,1.7),a,min(.8,s*9))}
  for(let i=0;i<900;i++){const a=rnd()<.6?rays[floor(rnd(9))]+rnd(-.3,.3):rnd(PI*2),d=.22+.76*rnd()**1.25;put(cos(a)*d,sin(a)*d,rnd(.0045,.0125),1,0,rnd(.12,.30))}
  for(let i=0;i<N*N;i++){const h=H[i];if(h>0)A[i]=sstep(.01,.17,h+(h2(i%N,(i/N|0)+k)-.5)*.13)}return{H,A,N}};
// 糊在屏幕上的那种，画成一张带明暗的图
const snArt=(N,k)=>{const sd=seed;seed=k*1e5|0;const{H,A}=snPat(N,k);seed=sd;const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),D=g.createImageData(N,N),d=D.data;for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const o=j*N+i,a=A[o];if(!a)continue;const s=((H[o+1]-H[o-1])*.62+(H[o+N]-H[o-N])*.85)*3.4,l=clamp(.80-s*.62+.10*(h2(i,j)-.5)+.10*(H[o]-.4)),q=o*4;d[q]=mix(128,255,l);d[q+1]=mix(154,255,l);d[q+2]=mix(200,255,l**.8);d[q+3]=255*a*(.62+.38*sstep(.05,.30,H[o]))}g.putImageData(D,0,0);return c.toDataURL()};
const snPats=[1.3,5.1,8.6].map(k=>{const p=snPat(256,k),D=new Uint8Array(p.N*p.N*4);for(let i=0;i<p.N*p.N;i++){D[i*4]=clamp(p.H[i])*255;D[i*4+3]=p.A[i]*255}const t=p.t=new T.DataTexture(D,p.N,p.N,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return p});
const snM=snowMat({sc:.9}),snG=(()=>{const g=new T.IcosahedronGeometry(1,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.97+.15*(fbm(x*2.2+3,z*2.2+y*1.7)-.5)+.11*(fbm(x*6+1,z*6+y*5)-.5)+.05*(fbm(x*15+4,z*15+y*13)-.5);p.setXYZ(i,x*k,y*k,z*k)}const q=T.mergeVertices?T.mergeVertices(g):g;q.computeVertexNormals();return q})();
const sBalls=Array.from({length:6},()=>{const o=new T.Mesh(snG,snM);o.castShadow=true;o.visible=false;o.scale.setScalar(.0098);yardP.add(o);o.v=V();return o});
/* 砸开那一下：几百颗细雪粒飞散、落地，夹着几十颗碎块，中间一小团很薄的雪雾 */
const PUFFT=1.7,snPuff=Array.from({length:4},()=>{const n=520,a=new Float32Array(n*4),b=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rnd(-1,1),t=rnd(PI*2),r=sqrt(1-u*u),c=i<12?2:i<52?1:0;b.set([cos(t)*r,u,sin(t)*r],i*3);a.set([c===2?rnd(.10,.30):c?rnd(.08,.34):.06+.52*rnd()**1.7,rnd(),rnd(),c],i*4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setAttribute('a',new T.Float32BufferAttribute(a,4));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{u:{value:9},s:{value:900},fy:{value:-1},n:{value:V(0,1,0)}},vertexShader:`attribute vec4 a;uniform float u,s,fy;uniform vec3 n;varying vec4 v;
   void main(){float c=a.w,k=c<.5?3.4:c<1.5?1.5:6.;vec3 d=position;float m=dot(d,n);vec3 w=(d-n*m+n*(abs(m)*.70+.16))*a.x;vec3 p=w*(1.-exp(-k*u))/k*(c>1.5?.42:1.);p.y-=c<.5?.60*u*u/(1.+.9*u):c<1.5?.70*u*u:.03*u*u;
    float r=0.;if(c<1.5&&p.y<fy){p.y=fy;r=1.;}
    float al=c<.5?1.-smoothstep(.55+.75*a.y,.80+.85*a.y,u):c<1.5?1.-smoothstep(1.,1.6,u):.10*smoothstep(0.,.04,u)*(1.-smoothstep(.04,.70,u));
    float z=c<.5?mix(.0006,.0017,a.z*a.z):c<1.5?mix(.0019,.0050,a.z*a.z)*(1.-.5*smoothstep(1.,1.6,u)):mix(.020,.036,a.z)*(.5+1.3*(1.-exp(-4.*u)));
    vec4 q=modelViewMatrix*vec4(p,1.);float px=s*z/-q.z;v=vec4(al*min(1.,px/1.4),a.y,c,px);gl_PointSize=max(px,1.4);gl_Position=projectionMatrix*q;}`,fragmentShader:`varying vec4 v;uniform float u;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p),sd=v.y*40.,a;vec3 c;
    if(v.z<.5){float g=atan(p.y,p.x)+sd,e=.80+.07*cos(g*3.)+.07*cos(g*5.+sd);a=1.-smoothstep(e-1.6/max(v.w,2.),e+.4/max(v.w,2.),r);c=mix(vec3(.50,.61,.80),vec3(.93,.97,1.),clamp(.62+.42*p.y+.25*(v.y-.5),0.,1.))*(1.+1.4*pow(max(0.,sin(sd*7.+u*9.)),24.));}
    else if(v.z<1.5){float g=atan(p.y,p.x)+sd+u*3.,e=.72+.13*cos(g*3.+sd)+.09*cos(g*5.)+.05*cos(g*9.+sd*2.);a=1.-smoothstep(e-1.8/max(v.w,3.),e,r);vec3 m=normalize(vec3(p/e,sqrt(max(.02,1.-r*r/(e*e)))));m.xy+=(vec2(n2(p*4.+sd),n2(p*4.+sd+9.))-.5)*.9;float l=dot(normalize(m),normalize(vec3(-.35,.8,.5)));c=mix(vec3(.36,.46,.66),vec3(.90,.95,1.),smoothstep(-.35,.85,l))*(.90+.2*n2(p*9.+sd));}
    else{a=exp(-3.4*r*r)*(1.-smoothstep(.55,1.,r+.5*(n2(p*2.6+sd+u*.6)-.5)))*(1.-smoothstep(.8,1.,r))*(.35+.9*n2(p*4.5+sd-u*.4));c=vec3(.80,.87,.98);}
    a*=v.x;if(a<.01)discard;gl_FragColor=vec4(c,a);}`}));o.frustumCulled=false;o.visible=false;yardP.add(o);return o});
const puffAt=(p,n)=>{const o=snPuff.reduce((a,b)=>b.material.uniforms.u.value>a.material.uniforms.u.value?b:a),u=o.material.uniforms;o.position.copy(p);u.u.value=0;u.n.value.copy(n);u.fy.value=min(-.0005,floorY(p.x+n.x*.02,p.z+n.z*.02)-p.y+.0008);o.visible=true};
/* 粘在墙上、树上、雪人身上、落在地上的雪：一张 44×44 的网，照着那里真正的表面贴上去，没有东西托着的地方就没有雪；过一会儿从边上一粒粒化掉 */
const SPN_=44,SPR=.030,splats=Array.from({length:8},(_,i)=>{const n=SPN_+1,g=new T.BufferGeometry(),I=[],sv=new Float32Array(n*n*3);for(let y=0;y<n;y++)for(let x=0;x<n;x++){sv[(y*n+x)*3]=x/SPN_*2-1;sv[(y*n+x)*3+1]=y/SPN_*2-1;if(x<SPN_&&y<SPN_){const a=y*n+x;I.push(a,a+1,a+n,a+1,a+n+1,a+n)}}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*n*3),3));g.setAttribute('sv',new T.BufferAttribute(sv,3));g.setIndex(I);g.boundingSphere=new T.Sphere(V(),SPR*1.6);
  const m=snowMat({sc:3.4}),b=m.onBeforeCompile;m.uni={pT:{value:snPats[i%3].t},thr:{value:.34}};m.onBeforeCompile=s=>{b(s);Object.assign(s.uniforms,m.uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 sv;varying vec3 vSv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSv=sv;');
   s.fragmentShader=s.fragmentShader.replace('vec3 wr=vec3(.08,.14,.24)','vec3 wr=vec3(.36,.39,.44)').replace('#include <common>','#include <common>\nvarying vec3 vSv;uniform sampler2D pT;uniform float thr;vec4 sP;').replace('#include <color_fragment>','#include <color_fragment>\nsP=texture2D(pT,vSv.xy*.5+.5);if(vSv.z<.6||sP.a<thr)discard;diffuseColor.rgb*=mix(vec3(.88,.92,.98),vec3(1.06),smoothstep(.04,.36,sP.r));').replace('#include <lights_physical_fragment>',`{vec2 q=vSv.xy*.5+.5;vec2 dh=vec2(texture2D(pT,q+dFdx(q)).r-sP.r,texture2D(pT,q+dFdy(q)).r-sP.r)*.0052;vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);float gLen=length(gr);normal=normalize(abs(dt)*normal-gr*min(1.,abs(dt)*.55/max(gLen,1e-12))+1e-12);}\n#include <lights_physical_fragment>`)};m.customProgramCacheKey=()=>'snowsplat';
  const o=new T.Mesh(g,m);o.pat=snPats[i%3];o.userData.cloth=1;o.visible=false;o.u=99;o.receiveShadow=true;yardP.add(o);return o});
seed=(snSeed+Math.imul(0x6D2B79F5,2240))|0;                               // 后面的摆设还照原来的随机数来
const spZ=new Float32Array((SPN_+1)**2),spC=new Uint8Array((SPN_+1)**2);
// 在 p 点、朝 n 的方向，量出表面离这张网多高；没有表面的地方记 -9
const spScan=(p,n,A,B,R,gd,dr=false,lo=-R)=>{const N=SPN_+1,c=VX.cs,o=[VX.x,VX.y,VX.z],q=[p.x,p.y,p.z],K=VX.cn,a=[0,0,0],b=[0,0,0],S_=new Set(),W=R*1.05;spZ.fill(-9);
  if(gd)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=(i/SPN_*2-1)*R,v=(j/SPN_*2-1)*R;spZ[j*N+i]=floorY(p.x+A.x*u+B.x*v,p.z+A.z*u+B.z*v)-p.y}
  for(let k=0;k<3;k++){a[k]=max(0,floor((q[k]-W-o[k])/c));b[k]=min(K[k]-1,floor((q[k]+W-o[k])/c))}
  for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++)for(let e=VX.hd[(z*K[1]+y)*K[0]+x];e>=0;e=VX.nx[e])if(VX.nt[e]>=VX.td===dr)S_.add(VX.nt[e]);
  const t=VX.tr,U=[0,0,0],Y=[0,0,0],Z=[0,0,0];for(const f of S_){let g=f*9;for(let k=0;k<3;k++,g+=3){const x=t[g]-p.x,y=t[g+1]-p.y,z=t[g+2]-p.z;U[k]=((x*A.x+y*A.y+z*A.z)/R+1)*SPN_/2;Y[k]=((x*B.x+y*B.y+z*B.z)/R+1)*SPN_/2;Z[k]=x*n.x+y*n.y+z*n.z}
    if(min(...Z)>R*.8||max(...Z)<lo)continue;const i0=max(0,ceil(min(...U))),i1=min(SPN_,floor(max(...U))),j0=max(0,ceil(min(...Y))),j1=min(SPN_,floor(max(...Y)));if(i1<i0||j1<j0)continue;const D=(Y[1]-Y[2])*(U[0]-U[2])+(U[2]-U[1])*(Y[0]-Y[2]);if(abs(D)<1e-9)continue;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const l=((Y[1]-Y[2])*(i-U[2])+(U[2]-U[1])*(j-Y[2]))/D,m=((Y[2]-Y[0])*(i-U[2])+(U[0]-U[2])*(j-Y[2]))/D,k=1-l-m;if(l<-1e-4||m<-1e-4||k<-1e-4)continue;const z=l*Z[0]+m*Z[1]+k*Z[2];if(z<R*.7&&z>lo&&z>spZ[j*N+i])spZ[j*N+i]=z}}};
// dr：贴在门板上（按门关着时的位置贴，再跟着门转）；k 是另一半的大小、朝向，砸在门缝上时门和门框各贴各的那一半
const splatOn=(o,p,n,gd,dr=false,k=null,need=.5)=>{if(!VX.hd)return false;const t0_=performance.now();const N=SPN_+1,R=k?k.R:SPR*rnd(.86,1.16),lo=k?-.014:-R,A=V(),B=V();n=k?k.n.clone():n.clone().normalize();const ax=()=>{A.set(n.y,n.z,-n.x).cross(n).normalize();B.copy(n).cross(A)};ax();
  // 先粗量一遍，把朝向校准到真正的表面，再量一遍
  if(!gd&&!k){spScan(p,n,A,B,R,gd,dr);let a=0,b=0,c=0,d=0,e=0,k=0,sz=0,su=0,sv=0;for(let j=8;j<N-8;j++)for(let i=8;i<N-8;i++){const z=spZ[j*N+i];if(z>-8){const u=(i/SPN_*2-1)*R,v=(j/SPN_*2-1)*R;k++;sz+=z;su+=u;sv+=v;a+=u*u;b+=v*v;c+=u*v;d+=u*z;e+=v*z}}if(k<60)return false;const mu=su/k,mv=sv/k,mz=sz/k;a-=k*mu*mu;b-=k*mv*mv;c-=k*mu*mv;d-=k*mu*mz;e-=k*mv*mz;const D=a*b-c*c;if(D>1e-14){const gu=clamp((d*b-e*c)/D,-1.6,1.6),gv=clamp((e*a-d*c)/D,-1.6,1.6);n.addScaledVector(A,-gu).addScaledVector(B,-gv).normalize();ax()}}
  spScan(p,n,A,B,R,gd,dr,lo);
  // 雪会把窄缝、棱角填圆，不会顺着缝壁拉成一条条
  for(let e=0;e<5;e++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;if(spZ[k]<-8)continue;let s=0,c=0;for(const q of[k-1,k+1,k-N,k+N])if(spZ[q]>-8&&spZ[q]-spZ[k]<R*.35){s+=spZ[q];c++}if(c)spZ[k]=max(spZ[k],s/c)}
  if(k)o.pat=k.pat;o.material.uni.pT.value=o.pat.t;const ro=k?k.ro:rnd(PI*2),cr=cos(ro),sr=sin(ro),P=o.geometry.attributes.position.array,Q=o.geometry.attributes.sv.array,H=o.pat.H,M_=o.pat.N,jp=R*2/SPN_*1.7;let ok=0,al=0;
  // 没有东西托着、或者一下子掉下去一截的地方不放雪；网格在那里接着旁边的高度延出去，边上的明暗才不会乱
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,z=spZ[k];let c=z>-8?1:0;if(c)for(const q of[i?k-1:k,i<SPN_?k+1:k,j?k-N:k,j<SPN_?k+N:k])if(spZ[q]>-8&&spZ[q]-z>jp){c=0;break}spC[k]=c}
  for(let k=0;k<N*N;k++)if(!spC[k])spZ[k]=-9;for(let e=0;e<4;e++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(spZ[k]>-8)continue;let s=0,c=0;for(const q of[i?k-1:k,i<SPN_?k+1:k,j?k-N:k,j<SPN_?k+N:k])if(spZ[q]>-8){s+=spZ[q];c++}if(c)spZ[k]=s/c}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,u=i/SPN_*2-1,v=j/SPN_*2-1,r=hypot(u,v);const cv=spC[k],z=spZ[k]<-8?0:spZ[k];if(r<.45){al++;ok+=cv}
    const x=u*cr-v*sr,y=u*sr+v*cr,a=clamp((x+1)/2)*M_-.5,b=clamp((y+1)/2)*M_-.5,X=clamp(floor(a),0,M_-2),Y=clamp(floor(b),0,M_-2),fx=a-X,fy=b-Y,h=mix(mix(H[Y*M_+X],H[Y*M_+X+1],fx),mix(H[(Y+1)*M_+X],H[(Y+1)*M_+X+1],fx),fy),t=z+.0005+h*.0058*(gd?1.25:1);
    Q[k*3]=x;Q[k*3+1]=y;Q[k*3+2]=r<1?cv:0;P[k*3]=p.x+A.x*u*R+B.x*v*R+n.x*t;P[k*3+1]=p.y+A.y*u*R+B.y*v*R+n.y*t;P[k*3+2]=p.z+A.z*u*R+B.z*v*R+n.z*t}
  if(ok<al*need)return false;o.dr=dr;o.last={R,n,ro,pat:o.pat};if(dr)doorSnow(o);else{o.position.set(0,0,0);o.rotation.y=0}o.updateMatrixWorld();const g=o.geometry;g.attributes.position.needsUpdate=g.attributes.sv.needsUpdate=true;g.computeVertexNormals();g.boundingSphere.center.copy(p);o.material.uni.thr.value=.34;o.at=p.toArray();VX.sm=performance.now()-t0_;return true};
// 门转到哪，门上的雪就转到哪；toDoor 把一个点换算成门关着时的位置
const doorSnow=o=>{const[hx,hz]=hinge(),c=cos(doorA),s=sin(doorA);o.rotation.y=doorA;o.position.set(hx-HGX*c-HGZ*s,0,hz+HGX*s-HGZ*c)},simDoorSnow=()=>{for(const o of splats)if(o.visible&&o.dr)doorSnow(o)},toDoor=(x,z)=>{const{u,w}=leafAt({x,z});return[HGX+u,HGZ+w]};
const splatEl=$('splat');
// 院子和小屋外墙的立体占位表：开场时把真正的模型一格一格填进去（一格 1.6 厘米按屋子算），雪球碰没碰到东西查表就行，不会粘在半空
const VX={h:.016,x:-1.5,y:-.03,z:-.62,w:188,t:48,d:146,g:null,ms:0},vxI=(x,y,z)=>{const i=floor((x-VX.x)/VX.h),j=floor((y-VX.y)/VX.h),k=floor((z-VX.z)/VX.h);return i<0||j<0||k<0||i>=VX.w||j>=VX.t||k>=VX.d?-1:(k*VX.t+j)*VX.w+i},vxAt=(x,y,z,m=5)=>{const i=vxI(x,y,z);return i<0?0:VX.g[i]&m};   // 1 不动的，2 门（按关着时的位置记），4 会晃的小东西：碰得到，但雪粘不住
const vxBuild=()=>{const t0=performance.now(),G=VX.g=new Uint8Array(VX.w*VX.t*VX.d),no=new Set([...sBalls,...splats,...hearts,...drops,groundM,pondM,yardP,room,sled,...pengs]),lo=new Set([mailLid,...floes]),L=[],kd=[],A=V(),B=V(),C=V(),m=new T.Matrix4(),im=new T.Matrix4();globe.updateMatrixWorld(true);roomRoot.matrix.copy(globe.matrixWorld);roomRoot.updateMatrixWorld(true);let bit=1;
  // 顺手把每个三角形记到所在的格子里：雪粘上去的时候照着真正的表面起伏贴
  const cs=VX.cs=.048,cn=VX.cn=[63,17,49],hd=VX.hd=new Int32Array(cn[0]*cn[1]*cn[2]).fill(-1);let nx_=new Int32Array(1<<19),nt=new Int32Array(1<<19),nn_=0,tr=new Float32Array(9<<18),tn=0;const grow=a=>{const b=new a.constructor(a.length*2);b.set(a);return b};
  const keep=()=>{const lo=[min(A.x,B.x,C.x),min(A.y,B.y,C.y),min(A.z,B.z,C.z)],hi=[max(A.x,B.x,C.x),max(A.y,B.y,C.y),max(A.z,B.z,C.z)],o=[VX.x,VX.y,VX.z],i0=[],i1=[];for(let k=0;k<3;k++){i0[k]=max(0,floor((lo[k]-o[k])/cs));i1[k]=min(cn[k]-1,floor((hi[k]-o[k])/cs));if(i1[k]<i0[k])return}if(tn*9+9>tr.length)tr=grow(tr);tr.set([A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z],tn*9);
    for(let z=i0[2];z<=i1[2];z++)for(let y=i0[1];y<=i1[1];y++)for(let x=i0[0];x<=i1[0];x++){if(nn_>=nt.length){nt=grow(nt);nx_=grow(nx_)}const c=(z*cn[1]+y)*cn[0]+x;nt[nn_]=tn;nx_[nn_]=hd[c];hd[c]=nn_++}tn++};
  const walk_=(o,k=1)=>{if(no.has(o)||!o.visible)return;if(lo.has(o))k=4;if(o===door&&k!==2)return;if(o.isMesh&&(!o.material.transparent||panes.includes(o))&&o.geometry.attributes.position&&!o.geometry.isInstancedBufferGeometry){L.push(o);kd.push(k)}for(const c of o.children)walk_(c,k)};walk_(globe);walk_(door,2);walk_(doorIn,2);VX.td=1e9;
  const bs=new T.Sphere(),put=(x,y,z)=>{const i=vxI(x,y,z);if(i>=0)G[i]|=bit};
  for(const[qi,o]of L.entries()){bit=kd[qi];if(bit===2)VX.td=min(VX.td,tn);const g=o.geometry,P=g.attributes.position,I=g.index,n=min(I?I.count:P.count,g.drawRange.count),N=o.isInstancedMesh?o.count:1,tk=!(o.isInstancedMesh&&N*n>2.4e5)&&!o.material.alphaTest&&bit!==4;g.boundingSphere||g.computeBoundingSphere();
    // 用误差不到一毫米的那一档简化模型就够准，省一大半内存
    const Rg=[],L_=g.lod;if(L_)for(let c=0;c<L_.C.length/4;c++){let l=0;while(l+1<L_.ML&&L_.T[(c*L_.ML+l+1)*2]>=0&&L_.E[c*L_.ML+l+1]<=.0012)l++;Rg.push([L_.T[(c*L_.ML+l)*2],L_.T[(c*L_.ML+l)*2+1]])}else Rg.push([0,n]);
    for(let q=0;q<N;q++){m.multiplyMatrices(HI,o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(q,im);m.multiply(im)}bs.copy(g.boundingSphere).applyMatrix4(m);const r=bs.radius,c=bs.center;if(!(r>0)||c.x+r<VX.x||c.x-r>-VX.x||c.z+r<VX.z||c.z-r>1.72||c.y-r>.74)continue;if(r<VX.h*.7){put(c.x,c.y,c.z);continue}
      for(const[i0,ic]of Rg)for(let i=i0;i<i0+ic;i+=3){const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,d=I?I.getX(i+2):i+2;A.fromBufferAttribute(P,a).applyMatrix4(m);if(A.y>1.1||A.y<-.4)continue;B.fromBufferAttribute(P,b).applyMatrix4(m);C.fromBufferAttribute(P,d).applyMatrix4(m);if(tk)keep();const l=max(A.distanceTo(B),B.distanceTo(C),C.distanceTo(A)),k=l<VX.h?1:min(80,ceil(l/(VX.h*.8)));if(k===1){put((A.x+B.x+C.x)/3,(A.y+B.y+C.y)/3,(A.z+B.z+C.z)/3);continue}
        for(let u=0;u<=k;u++)for(let v=0;v<=k-u;v++){const e=u/k,f=v/k,w=1-e-f;put(A.x*w+B.x*e+C.x*f,A.y*w+B.y*e+C.y*f,A.z*w+B.z*e+C.z*f)}}}}
  Object.assign(VX,{tn,tr:tr.slice(0,tn*9),nt:nt.slice(0,nn_),nx:nx_.slice(0,nn_)});VX.ms=round(performance.now()-t0)};
// 打在哪一面：数一数周围哪边是空的；够不够实（雪粘得住）也看这个
const vxN=(x,y,z)=>{const n=V();let c=0;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(let k=-2;k<3;k++)if(vxAt(x+i*VX.h,y+j*VX.h,z+k*VX.h)){n.x-=i;n.y-=j;n.z-=k;c++}n.lengthSq()>.01?n.normalize():n.set(0,1,0);const a=V(n.y,n.z,-n.x).cross(n).normalize(),b=n.clone().cross(a);let ok=true;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){let h=0;for(let k=-2;k<1;k++)h|=vxAt(x+(a.x*u+b.x*v)*.026+n.x*k*.012,y+(a.y*u+b.y*v)*.026+n.y*k*.012,z+(a.z*u+b.z*v)*.026+n.z*k*.012);if(!h)ok=false}return{n,ok:ok&&c>18}};
const TV=1.45,TU=.17;                                                      // 雪球出手的速度，和往上抛的一点
const throwBall=(from,dir,mine)=>{const b=sBalls.find(b=>!b.visible)||sBalls[0];b.position.copy(from);b.v.copy(dir).multiplyScalar(TV);b.v.y+=TU;b.mine=mine;b.age=0;b.visible=true;if(view==='in')sfx((A,t)=>sNoise(A,t,.20,'bandpass',500,1500,.11,.05))};
const ballEnd=(b,n,k)=>{b.visible=false;puffAt(b.position,n);if(view==='in'){const d=b.position.distanceTo(rkQ.copy(eye).applyMatrix4(HI));sfx((A,t)=>sNoise(A,t,.16,'lowpass',2400,420,.34/(1+d*2.2)))}if(k)splatAt(b.position,n,k===2)};
const splatFree=()=>splats.reduce((a,b)=>b.u>a.u?b:a),splatAt=(p,n,gd,dr=false)=>{const by=!gd&&abs(doorA)<.03&&abs(p.x-.2)<.17&&abs(p.z-.4)<.08&&p.y<.42,o=splatFree();if(!splatOn(o,p,n,gd,dr,null,by||dr?.12:.5))return;o.u=0;o.visible=true;if(by){const h=splatFree();if(h!==o&&splatOn(h,p,n,false,!dr,o.last,.03)){h.u=0;h.visible=true}}};
// 打中门板：换到门关着时的位置去贴，朝向再换回来
const ballDoor=b=>{const{x,y,z}=b.position;if(abs(x-.2)>.34||abs(z-.4)>.30)return false;const[X,Z]=toDoor(x,z);if(!vxAt(X,y,Z,2))return false;const c=cos(doorA),s=sin(doorA),f=b.v.x*s+b.v.z*c>0?-1:1,p=V(X,y,Z);ballEnd(b,V(s*f,0,c*f));splatAt(p,V(0,0,f),false,true);return true};
const simBalls=dt=>{const p=mate.p;for(const b of sBalls)if(b.visible){b.age+=dt;const n=max(1,ceil(dt*b.v.length()/.008)),h=dt/n;for(let i=0;i<n&&b.visible;i++){b.v.y-=1.45*h;b.position.addScaledVector(b.v,h);const{x,y,z}=b.position,f=floorY(x,z),X=wx_(x),Z=wz_(z);
      if(b.mine&&p?.g.visible&&hypot(x-p.x,(y-p.y-.05)*.8,z-p.z)<.040){p.hit=1;p.hd=[b.v.x,b.v.z];ballEnd(b,V(-b.v.x,.3,-b.v.z).normalize());break}
      if(!b.mine&&view==='in'&&!pl.w&&hypot(x-meQ.x,z-meQ.z)<.046&&y<meQ.y+.035){splatMe();ballEnd(b,V(-b.v.x,.3,-b.v.z).normalize());break}
      if(y<f+.004){b.position.y=f+.003;ballEnd(b,V(0,1,0),hypot(X-POND[0],Z-POND[1])>POND[2]*1.2?2:0);break}
      if(b.age>.05){if(ballDoor(b))break;const h=vxAt(x,y,z);if(h){const q=vxN(x,y,z);if(q.n.dot(b.v)>0)q.n.negate();ballEnd(b,q.n,h&1?q.n.y>.6&&y-f<.034?2:1:0);break}}
      if(abs(x)<.60&&z<.36&&z>-.5&&y<.62){ballEnd(b,V(0,.2,1),false);break}
      if(hypot(X,Z)>1.84||b.age>4){ballEnd(b,V(-x,.2,-z).normalize());break}}b.rotation.x+=dt*9;b.rotation.z+=dt*6}
  // 粘住的雪停 5 秒，再用 3 秒从边上一粒一粒化掉；化完就不画了
  for(const o of splats)if(o.visible){o.u+=dt;o.material.uni.thr.value=mix(.34,1.02,sstep(5,8,o.u));if(o.u>8)o.visible=false}
  for(const o of snPuff)if(o.visible){const u=o.material.uniforms;u.s.value=smkU.px.value*HOUSE.s;if((u.u.value+=dt)>=PUFFT)o.visible=false}};
// TA 是从自己眼睛的高度瞄准、扔出来的，这边却是玩偶的小手扔：先照 TA 那边算出会落在哪、会不会打中我，再从手里扔到同一个地方
const tossBack=(p,A)=>{const a=p.yaw,c=cos(A.pitch),h=V(p.x+sin(a)*.035+cos(a)*.012,p.y+.092,p.z+cos(a)*.035-sin(a)*.012),v=V(sin(A.yaw)*c*TV,sin(A.pitch)*TV+TU,cos(A.yaw)*c*TV),q=V(A.x,floorY(A.x,A.z)+EYE,A.z);let t=0,me=false;
  for(;t<1.6;t+=.008){v.y-=1.45*.008;q.addScaledVector(v,.008);if(view==='in'&&!pl.w&&hypot(q.x-meQ.x,(q.y-floorY(meQ.x,meQ.z)-.05)*.8,q.z-meQ.z)<.046){me=true;break}if(q.y<floorY(q.x,q.z))break}
  if(me)q.set(meQ.x,meQ.y-.012,meQ.z);t=max(t,.20);const d=q.sub(h).divideScalar(t);d.y+=.725*t;d.y-=TU;throwBall(h,d.divideScalar(TV),false)};
// 糊在自己眼前的雪：一大团加几小团，先啪地贴上，再慢慢往下滑、化开
const splatArt=()=>{if(splatArt.ok)return;splatArt.ok=1;const L=[4.2,9.7].map(k=>snArt(420,k));[...splatEl.children].forEach((e,i)=>e.style.backgroundImage=`url(${L[i%2]})`)};
const splatMe=()=>{splatArt();splatEl.hidden=false;for(const a of splatEl.getAnimations({subtree:true}))a.cancel();const bx=rnd(30,62),by=rnd(26,52);[...splatEl.children].forEach((e,i)=>{const s=i?rnd(.16,.42):rnd(1.0,1.2),a=rnd(PI*2),d=i?rnd(20,44):0,r=rnd(360),y=rnd(30,80)*(i?1:.8);e.style.left=bx+cos(a)*d*.9+'%';e.style.top=by+sin(a)*d+'%';const q=(y,s,sy=1)=>`translate(-50%,-50%) translateY(${y}px) scale(${s},${s*sy}) rotate(${r}deg)`;e.animate([{transform:q(0,s*.72),opacity:0},{transform:q(0,s*1.03),opacity:1,offset:.03},{transform:q(0,s),opacity:1,offset:.08},{transform:q(y*.35,s,1.03),opacity:.92,offset:.45},{transform:q(y*1.8,s*.96,1.10),opacity:0}],{duration:rnd(2100,3000)*(i?.85:1),easing:'linear',fill:'both'})});clearTimeout(splatMe.t);splatMe.t=setTimeout(()=>{splatEl.hidden=true},3000);if(!calm){pitchT=clamp(pitchT+.05,-1.1,1.2);yawT+=rnd(-.05,.05)}dSayNote('TA 扔中你了')};
const outYard=()=>view==='in'&&!inRoom(rkQ.copy(eye).applyMatrix4(HI));
const tossOk=()=>outYard()&&!pl.w&&!mail.st&&!dia.st&&!pk.on;
const toss=()=>{if(!tossOk()||pl.tt>0)return;touch();pl.tt=.55;pl.tq=false};
$('toss').onclick=()=>{toss();canvas.focus({preventScroll:true})};
// 自己扔：雪球从右下方往前飞出去
const simToss=dt=>{if(!(pl.tt>0))return;pl.tt-=dt;if(!pl.tq){pl.tq=true;pl.n=pl.n%999+1;const c=cos(pitch),F=V(-sin(yaw)*c,sin(pitch),-cos(yaw)*c),q=camera.position.clone().applyMatrix4(HI);throwBall(q.addScaledVector(F,.045).add(V(cos(yaw)*.016,-.014,-sin(yaw)*.016)),F,true)}};
/* ── 跳舞 ──
   两块舞池：屋里吊灯下的空地板、院门前的石板路。镜头退到一旁，看得到自己。对方也在同一块跳，就变成两个人一起跳。
   四支舞，按数字键 1 2 3 4 选，动作照真的舞步编：
   1 兔子舞：左脚踢两下、右脚踢两下，往前跳、往后跳，再连跳三下；两个人时后面那只搭着前面那只的肩，绕着圈跳
   2 科目三：半蹲着扭胯、脚尖一会儿朝里一会儿朝外，两手在胸前摇花手，再举手左右晃
   3 小鸡舞：小嘴、翅膀、扭屁股、拍手各两拍，跳四遍，然后挽着手转圈
   4 华尔兹：三拍一步，一拍落、两拍起，走方步慢慢转；两个人时抱着转，中间领着对方转一圈
   不放音乐；要是唱片机正放着老歌，就踩着它的拍子跳 */
const FLOORS=[{c:[-.21,.14],az:1.02,r:.205,h:.122,l:.040},{c:[.20,.87],az:.10,r:.27,h:.118,l:.044}],dn={B:0,ready:0,P:.44};
// a：两只胳膊（前后、左右）；l：腿往前抬；k：腿往外踢；f：脚尖转；tz、ty：胯左右扭、腰转；sq：蹲；n：头（低、转、歪）
const dP=()=>({x:0,z:0,yaw:0,hop:0,roll:0,pitch:0,tz:0,ty:0,sq:0,a:[0,0,0,0],l:[0,0],k:[0,0],f:[0,0],n:[0,0,0]}),DNUM=['x','z','hop','roll','pitch','tz','ty','sq'],DARR=['a','l','k','f','n'],TAU=PI*2;
const setP=(o,q)=>{for(const k of DNUM)o[k]=q[k]||0;o.yaw=q.yaw||0;for(const k of DARR)for(let i=0;i<o[k].length;i++)o[k][i]=q[k]?.[i]||0;return o};
const mixP=(a,b,w)=>{for(const k of DNUM)a[k]=mix(a[k],b[k],w);a.yaw+=near2(b.yaw-a.yaw)*w;for(const k of DARR)for(let i=0;i<a[k].length;i++)a[k][i]=mix(a[k][i],b[k][i],w);return a};
const dBump=(u,a,b,c,d)=>sstep(a,b,u)*(1-sstep(c,d,u)),SX=.053;                          // SX：并排站时离中间多远
// 每支舞分几段：[几拍, 动作]。r：0 站左边（领舞）、1 站右边、-1 一个人；b：这一段跳到第几拍；n：第几遍。坐标 x 是画面里往右、z 是朝镜头，朝向 0 就是脸朝镜头
const dBunny=(o,r,b,n)=>{const kick=b<8?dBump(b%2,.05,.35,.75,1.15):0,i=b<4?0:1,sd=i?1:-1,J=[[8,1.1],[10,1.1],[12,.85],[13,.85],[14,.85]];let h=0;
  // 跳：八拍以后，前、后、一二三，每一下都是蹬地、腾空、落地
  let sq=0;const hp=J.map(([t,d],k)=>{const u=clamp((b-t+.12)/d),e=swIO(.12,.88,u);if(u>0&&u<1){h=.24*sin(PI*clamp((u-.12)/.76));sq=.09*max(dBump(u,-.1,.02,.06,.2),dBump(u,.8,.92,.96,1.1))}return e});
  for(let q=0;q<2;q++){o.k[q]=q===i?.95*kick:0;o.l[q]=q===i?.50*kick:h>.1?.22*h/.24:0}o.hop=b<7.9?.045*abs(sin(PI*b)):h;o.sq=sq;o.roll=-.13*sd*kick;o.n=[0,0,.16*sd*kick];
  const paw=.10*sin(PI*b);if(r<0){o.z=.034*(hp[0]-hp[1]);o.yaw=TAU*(hp[2]+hp[3]+hp[4])/3;o.a=[-1.55+paw,.16,-1.55-paw,-.16]}
  else{const ph=n*1.35+.55*(hp[0]-hp[1])+.45*(hp[2]+hp[3]+hp[4])+(r?0:.87),Rr=.070;o.yaw=ph;o.x=-Rr*cos(ph);o.z=Rr*sin(ph)-.040;o.a=r?[-1.62,.10,-1.62,-.10]:[-1.55+paw,.16,-1.55-paw,-.16];if(r)o.pitch=.05}};
const mirP=o=>{o.x*=-1;o.yaw*=-1;o.roll*=-1;o.tz*=-1;o.ty*=-1;o.a=[o.a[2],-o.a[3],o.a[0],-o.a[1]];o.l.reverse();o.k.reverse();o.f.reverse();o.n[1]*=-1;o.n[2]*=-1};
const dK3=two=>(o,r,b)=>{const s=sin(PI*b),c=cos(PI*b);o.sq=.055+.030*(.5-.5*cos(TAU*b));o.tz=.17*s;o.roll=-.10*s;o.ty=.26*sin(PI*b+.7);o.f=[.62*s,-.62*s];o.l=[.42*max(0,s),.42*max(0,-s)];o.k=[.10+.20*max(0,s),.10+.20*max(0,-s)];o.hop=.018*abs(c);o.n=[.05,-.12*s,.13*s];
  if(!two){const p=TAU*b,w=sin(PI*b/4);o.x=r<0?.010*w:0;o.yaw=.18*w;o.a=[-1.32+.34*cos(p),-(.18+.40*sin(p)),-1.32-.34*cos(p),.18-.40*sin(p)]}
  else{const e=sstep(3.6,4.4,b)*2-1,wv=.26*sin(TAU*b),m=(P,Q,t)=>[mix(P[0],Q[0],t),mix(P[1],Q[1],t)],t=(e+1)/2,L=m([-.22,-2.25+wv],[-1.05+.22*c,-.02],t),Rt=m([-1.05-.22*c,.02],[-.22,2.25+wv],t);o.a=[...L,...Rt];o.x=r<0?.020*sin(PI*b/4):-.010+.012*sin(PI*b/4);o.yaw=-.30*e;o.roll+=.05*e}
  if(r===1)mirP(o);if(r>=0)o.x+=r?SX:-SX};
const dChick=(o,r,b)=>{const q=.5-.5*cos(TAU*2*b),u=b%8,W=(a,c)=>dBump(u,a-.18,a+.18,c-.18,c+.18),be=W(0,2)+(u>7.82?sstep(7.82,8.18,u):0),wi=W(2,4),ta=W(4,6),cl=sstep(5.82,6.18,u)*(1-sstep(7.82,8.18,u))+(b>4&&u<.18?1-sstep(-.18,.18,u):0),tw=sin(TAU*b);
  const A=[[-1.72,.02+.30*q],[-.12,.62+.95*q],[.55,.62],[-1.38,.02+.52*(1-q)]],w=[be,wi,ta,cl],t=w.reduce((a,c)=>a+c,0)||1;let x=0,z=0;A.forEach((p,i)=>{x+=p[0]*w[i]/t;z+=p[1]*w[i]/t});o.a=[x,-z,x,z];
  o.sq=.09*ta*(.55+.45*q)+.02*q;o.pitch=.17*ta;o.tz=.17*tw*ta;o.ty=.30*tw*ta;o.yaw=.10*tw*ta;o.hop=.035*abs(sin(PI*b))*(1-ta);o.l=[max(0,sin(PI*b))*.35*(wi+cl),max(0,-sin(PI*b))*.35*(wi+cl)];o.n=[.12*be*q-.10*ta,.10*sin(PI*b)*be,.12*sin(PI*b)*(be+cl)];if(r>=0)o.x=r?SX:-SX};
const dSwing=back=>(o,r,b)=>{const s=sin(PI*b),e=TAU*2*swIO(.2,7.8,b);o.hop=.07*abs(s);o.l=[max(0,s)*.8,max(0,-s)*.8];o.n=[0,0,.08*s];
  if(r<0){o.yaw=back?-e:e;o.a=[-.18,-1.45-.14*s,-.18,1.45-.14*s];o.roll=back?.05:-.05;return}
  const R_=.0445,y=(r?PI:0)+(back?PI-e:e);o.yaw=y-((back||r)?PI*(1-swIO(0,1.2,b)):0)+(back&&!r?PI*swIO(6.8,8,b):0);if(back){o.x=R_*cos(y);o.z=-R_*sin(y)}else{o.x=-R_*cos(y);o.z=R_*sin(y)}const hk=[-.55,1.18],up=[-.15,2.15+.16*s];o.a=back?[hk[0],-hk[1],up[0],up[1]]:[up[0],-up[1],hk[0],hk[1]];o.roll=back?.05:-.05};
const wUp=b=>{const u=((b%3)+3)%3;return .5-.5*cos(TAU*clamp((u-.25)/2.75))},wStep=b=>{const k=floor(b);return k+swIO(.05,.80,b-k)};
const dWaltz=(o,r,b,n)=>{const st=wStep(b),i=((floor(b)%2)+2)%2,u=b-floor(b),lf=sin(PI*clamp(u/.8));o.hop=.055*wUp(b);o.sq=.035*(1-wUp(b));o.roll=.055*sin(TAU*b/6);
  if(r<0){// 方步：前、旁、并，后、旁、并
    const v=((st%6)+6)%6,z=v<1?v:v<3?1:v<4?4-v:0,x=v<1?0:v<2?v-1:v<4?1:v<5?5-v:0,yw=TAU*b/24,X=(x-.5)*.036,Z=(z-.5)*.036;o.x=X;o.z=Z;o.yaw=yw+.10*sin(TAU*b/6);o.a=[-.62,-1.30,-1.30,-.12];o.l=[i?0:.40*lf,i?.40*lf:0];o.n=[-.04,-.16,.05*sin(TAU*b/6)];return}
  const f=PI/2+TAU*(st*.6+b*.4)/12+(r?PI:0),d=.0490,l=.0178;o.yaw=f;o.x=-sin(f)*d/2-cos(f)*l/2+.010*sin(TAU*b/12);o.z=-cos(f)*d/2+sin(f)*l/2;o.a=[-1.50,.35,-1.50,.35];const m=r?1-i:i;o.l=[m?0:.40*lf,m?.40*lf:0];o.roll*=r?-1:1};
// 领着对方在手底下转一圈
const dTwirl=(o,r,b)=>{if(r<0)return dWaltz(o,r,b+12,0);const e=r?-1:1,s=sin(PI*b);o.hop=.055*wUp(b);o.x=-e*.043;o.yaw=e*PI/2;if(r){o.yaw+=TAU*swIO(.4,5.2,b);o.a=[-.1,-1.95,-.1,1.95]}else{o.a=[-1.40,-.35,-1.35,1.55];o.roll=.06*sin(TAU*b/6)}o.l=[max(0,s)*.3,max(0,-s)*.3]};
const DANCES=[{n:'兔子舞',P:.40,L:[[16,dBunny]]},{n:'科目三',P:.47,L:[[8,dK3(0)],[8,dK3(1)]]},{n:'小鸡舞',P:.46,L:[[32,dChick],[8,dSwing(0)],[8,dSwing(1)]]},{n:'华尔兹',P:.60,w:1,L:[[12,dWaltz],[6,dTwirl],[12,dWaltz]]}],DE=[3,6,7,8],dOf=e=>DE.indexOf(e||0);   // DE：发给对方的编号
for(const d of DANCES)d.T=d.L.reduce((a,l)=>a+l[0],0);
const cA=dP(),cB=dP(),D0=dP(),danceNow=(r,B,m=0)=>{const d=DANCES[m],n=floor(max(0,B)/d.T);let b=max(0,B)-n*d.T,k=0;while(b>=d.L[k][0]){b-=d.L[k][0];k++}const[len,f]=d.L[k];setP(cA,D0);f(cA,r,b,n);const w=sstep(len-.55,len,b)*.5,v=B>.55?(1-sstep(0,.55,b))*.5:0;
  // 两段之间前后各半拍慢慢过渡
  if(w){const q=(k+1)%d.L.length,g=d.L[q][1];setP(cB,D0);g(cB,r,0,n+(q?0:1));return mixP(cA,cB,w)}
  if(v&&(k||n)){const q=(k+d.L.length-1)%d.L.length,g=d.L[q];setP(cB,D0);g[1](cB,r,g[0]-.001,n-(k?0:1));return mixP(cA,cB,v)}return cA};
const beatStep=(dt,m)=>{const d=DANCES[m];let P=d.P,src=null;if(!d.w&&disc.on&&disc.run&&disc.t0){let q=DS().bt,k=1;if(q<.36){q*=2;k=2}if(q>.35&&q<.64){P=q;src=(AC.currentTime-disc.t0)/P}}dn.B+=dt/P;if(src!==null&&isFinite(src)){const e=src-dn.B;dn.B+=(e-round(e))*(1-exp(-dt*2.5))}};
// 一只玩偶跳：先走到自己的位置，站好了再开始；有伴时从一个人的舞慢慢换成两个人的
// 谁站左边谁站右边，看凑到一起那一刻谁更靠哪边，免得两只抢着换边、互相挡住
const dRole=(p,F)=>{const[a,b]=pals,X=cos(F.az),Z=-sin(F.az);if(!dn.pr){dn.pr=1;dn.sw=(a.x-b.x)*X+(a.z-b.z)*Z>0?a:b}return p===dn.sw?1:0};
const danceDoll=(p,F,pair,dt,m)=>{const r=pair?dRole(p,F):0,o=pals[1-pals.indexOf(p)];const az=F.az,[cx,cz]=F.c,X=cos(az),Z=-sin(az),W=(x,z)=>[cx+x*X+z*sin(az),cz+x*Z+z*cos(az)];p.dp??=dP();
  if(!p.dg&&!p.da){p.dt=(p.dt||0)+dt;const w=pair?W(r?.054:-.054,0):[cx,cz],l=hypot(p.x-w[0],p.z-w[1]);if(l>.007&&!(l<.13&&p.dt>3.5)){palWalk(p,...w,dt,az+(pair?r?-PI/2:PI/2:0),.52);return}p.da=1;p.dt=p.dw=0;p.df=[p.x,p.z,p.yaw];p.pk=pair?1:0}
  p.dg=1;p.dw=min(1,(p.dw||0)+dt/.7);const go=pair&&dn.ready;p.pk=clamp(p.pk+(pair?dt:-dt)/.9);if(p.dm!==m){if(p.dm!==undefined&&p.dw>.3){p.dq=setP(p.dq||dP(),p.dp);p.ds=1}p.dm=m}const k=swIO(0,1,p.pk);setP(p.dp,danceNow(-1,dn.B,m));
  if(k>0)mixP(p.dp,go?danceNow(r,dn.B,m):setP(cA,{x:r?.054:-.054,yaw:r?-PI/2:PI/2,hop:.03*abs(sin(PI*dn.B)),a:[-.4,-.5,-.4,.5]}),k);
  if(p.ds>0){p.ds=max(0,p.ds-dt/.8);mixP(p.dp,p.dq,swIO(0,1,p.ds))}   // 换舞：从刚才的姿势慢慢接过去
  const e=swIO(0,1,p.dw),t=W(p.dp.x,p.dp.z);p.x=mix(p.df[0],t[0],e);p.z=mix(p.df[1],t[1],e);p.yaw=mix(p.df[2],p.df[2]+near2(az+p.dp.yaw-p.df[2]),e);p.y+=(palFloor(p.x,p.z)-p.y)*(1-exp(-dt*12));p.sit=0;p.S=undefined};
const danceOff=(p,dt)=>{if(!p.dg)return false;p.da=0;p.dw=max(0,p.dw-dt/.45);p.w_=undefined;if(!p.dw){p.dg=0;p.dm=undefined;p.ds=0}return p.dg>0};
// 对方在不在跳、是不是和我同一块
const mateFloor=()=>dOf(mate.at?.e)>=0&&mate.p?.g.visible?+!palIn(mate.at.x,mate.at.z):-1,paired=()=>pl.k==='dance'&&pl.on&&mateFloor()===pl.f;
const mateDance=(p,A,dt)=>{const m=dOf(A.e);if(m>=0){danceDoll(p,FLOORS[+!palIn(A.x,A.z)],paired(),dt,paired()?pl.m:m);return true}return danceOff(p,dt)};
/* 选哪支：自己按数字键、点按钮；两个人在一起跳时，谁换了另一个就跟着换。两边同时换就都跳编号大的那支 */
const dbar=$('dbar'),dBar=()=>{const on=pl.on&&pl.k==='dance';dbar.hidden=!on;if(on)[...dbar.children].forEach((e,i)=>e.setAttribute('aria-pressed',i===pl.m))};
const dPick=m=>{if(pl.on&&pl.k==='dance'){pl.key=1;if(pl.m!==m){pl.m=m;dn.B=dn.pr=0;dBar()}}else if(!pl.w){pl.m=m;pl.mk=1;plGo('dance')}};
const dSync=dt=>{pl.key=max(0,(pl.key||0)-dt);const h=dOf(mate.at?.e);if(!paired()){pl.mm=h;pl.mx=0;return}const ch=h!==pl.mm;pl.mm=h;if(h===pl.m){pl.mx=0;return}pl.mx=(pl.mx||0)+dt;
  if(ch&&(!pl.key||h>pl.m)||pl.mx>2.5&&h>pl.m){pl.m=h;pl.mx=0;dn.B=dn.pr=0;dBar()}};
DANCES.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=`<kbd>${i+1}</kbd><span>${d.n}</span>`;b.onclick=()=>{dPick(i);canvas.focus({preventScroll:true})};dbar.append(b)});
/* 开始、停下 */
const plGo=k=>{if(view!=='in'||pl.w||mail.st||dia.st||pk.on||cine.w||vk.e||sit.st&&sit.st!==2)return;touch();if(sit.st===2){pl.want=k;sitUp();return}
  if(/^dsh/.test(k)){dsDo(k);return}if(dnHands())return;
  gl=null;held.clear();vel.set(0,0,0);pl.k=k;pl.on=true;pl.t=0;const q=eye.clone().applyMatrix4(HI);
  if(/^cook/.test(k)){pl.k='cook';ckStart(+k[4]);if(!pl.on)return}
  else if(k==='dance'){const f=pl.f=+!inRoom(q),F=FLOORS[f],p=pl.p=mePal();pl.a0=yawT;let x=q.x,z=q.z;if(hypot(x-F.c[0],z-F.c[1])>(f?.55:.60)){const d=hypot(x-F.c[0],z-F.c[1]);x=F.c[0]+(x-F.c[0])/d*.12;z=F.c[1]+(z-F.c[1])/d*.12}[p.x,p.z]=palSpot(p,x,z)[0];p.y=palFloor(p.x,p.z);p.yaw=yaw+PI;p.S=undefined;p.sit=p.dw=p.da=p.dg=p.v=p.pk=0;p.w_=undefined;p.pitch=0;p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.yaw;p.g.scale.setScalar(.001);p.g.visible=true;p.drive=plDrive;pl.s=0;snowUp(p);dn.B=0;
    p.dm=undefined;p.ds=0;const f2=mateFloor();if(!pl.mk&&f2===f)pl.m=dOf(mate.at.e);pl.mk=0;pl.mm=dOf(mate.at?.e);dBar();$('dance').setAttribute('aria-pressed','true');$('dname').textContent='停下'}
  else if(k==='pet'){catA.pet=1;const b=new T.Box3(),c=new T.Box3();catA.head.updateWorldMatrix(true,true);catA.head.traverse(o=>{if(o.isMesh&&o!==catA.tongue&&!o.geometry.isInstancedBufferGeometry){o.geometry.boundingBox||o.geometry.computeBoundingBox();b.union(c.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))}});b.applyMatrix4(HI);pl.H=V((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2);const d=V(q.x-pl.H.x,0,q.z-pl.H.z).normalize();pl.D=d;pl.ht=1.15;sMeow(CMEOW);sPurr(1.0)}
  else{const p=mate.p;pl.D=V(q.x-p.x,0,q.z-p.z).normalize();mate.hug=1}
  document.body.classList.add('play')};
const plEnd=()=>{if(!pl.on)return;pl.on=false;catA.pet=0;if(pl.k==='cook')ckEnd();if(pl.k==='dance'){const p=pl.p;eye.set(p.x,floorY(p.x,p.z)+EYE,p.z).applyMatrix4(HM);camB.copy(eye);const d=camera.getWorldDirection(V());yaw=yawT=atan2(-d.x,-d.z);pitch=pitchT=-.08;dBar();$('dance').setAttribute('aria-pressed','false');$('dname').textContent='跳舞'}};
const plDrive=(p,dt)=>{const F=FLOORS[pl.f];if(pl.on){pl.s=min(1,pl.s+dt/.4);danceDoll(p,F,paired(),dt,pl.m)}else{pl.s=max(0,pl.s-dt/.30);if(!pl.s){p.g.visible=false;p.drive=null;p.dw=p.da=p.dg=0}else if(!pl.pf){pl.pf=1;snowUp(p)}}if(pl.on)pl.pf=0;p.g.scale.setScalar(max(.001,pl.s*pl.s*(3-2*pl.s)))};
const plQ=new T.Quaternion(),plM=new T.Matrix4();
const plCam=dt=>{if(!pl.w&&!pl.on)return;const D=pl.k==='dance';pl.w=clamp(pl.w+(pl.on?dt/(D?1.5:.8):-dt/(D?1.15:.8))*(calm?50:1));if(!pl.w){document.body.classList.remove('play');pl.k='';return}
  if(view!=='in'){plEnd();pl.w=0;document.body.classList.remove('play');return}
  if(D){const F=FLOORS[pl.f],tall=W<Hh?1.45:1,a=F.az+(pl.on?pl.az=clamp(near2(yawT-pl.a0),-.75,.75):pl.az||0)*(pl.f?1:.55)+(calm?0:.13*sin(uTime.value*.23)),y=pl.f?palFloor(...F.c):FY;pl.L.set(F.c[0],y+F.l,F.c[1]);pl.P.set(F.c[0]+sin(a)*F.r*tall,y+F.h*(1+.35*(tall-1)),F.c[1]+cos(a)*F.r*tall)}
  else if(pl.k==='cook'){pl.P.copy(ck.P);pl.L.copy(ck.L);if(pl.on){if(ck.me===2&&ckCutU()||ck.me===3){ck.oy=(ck.oy||0)*.86;ck.ox=(ck.ox||0)*.86;pl.a0=yawT-ck.oy;pl.b0=pitchT-ck.ox}else{ck.oy=clamp(near2(yawT-pl.a0),-.55,.55);ck.ox=clamp(pitchT-pl.b0,-.35,.45)}}pl.L.sub(pl.P).applyAxisAngle(aX,(ck.ox||0)*cos(ck.yw||0)).applyAxisAngle(aY,ck.oy||0).add(pl.P)}
  else if(pl.k==='pet'){pl.L.copy(pl.H).setY(pl.H.y-.017);pl.P.copy(pl.H).addScaledVector(pl.D,.051).setY(pl.H.y+.008)}
  else{const p=mate.p;pl.L.set(p.x,p.y+1.35*PLK,p.z);pl.P.copy(pl.L).addScaledVector(pl.D,.092).setY(p.y+1.62*PLK)}
  const e=soft5(pl.w);plM.lookAt(pl.P.applyMatrix4(HM),pl.L.applyMatrix4(HM),cUp);plQ.setFromRotationMatrix(plM);camera.position.lerp(pl.P,e);camera.quaternion.slerp(plQ,e)};
/* 每帧 */
const simPlay=(dt,t)=>{const c=camera.position.clone().applyMatrix4(HI),d=camera.getWorldDirection(V()),yd=view==='in'&&!inRoom(c);$('toss').hidden=!yd;if(pl.want&&!sit.st){const k=pl.want;pl.want='';plGo(k)}
  // 附近有什么能摸、能抱
  let n='',P=null;const free=view==='in'&&!mail.st&&!dia.st&&!pk.on&&!gl&&!cine.w&&!vk.w&&!sit.st&&!pl.w&&!disc.near&&!mail.near&&!dia.near,see=(x,y,z,r,k)=>{const v=V(x-c.x,y-c.y,z-c.z),l=v.length();return hypot(v.x,v.z)<r&&v.dot(d)/l>k};
  if(free&&!yd&&dsH()){const q=dsNear(see);n=q[0];P=q[1]}else if(free){const p=mate.p;if(p?.g.visible&&p.S===undefined&&mate.k===1&&!p.dw&&p.v<.12&&see(p.x,p.y+.065,p.z,pl.near==='hug'?.21:.19,.90)){n='hug';P=[p.x,p.y+.125,p.z]}else if(!yd&&see(.292,.125,-.13,pl.near==='pet'?.27:.25,.90)){n='pet';P=[.292,.178,-.13]}if(!n&&!yd){const q=inKit(c)?ckNear(see):dsNear(see);n=q[0];P=q[1]}}
  pl.near=n;let x=0,y=0;if(P){tmp.set(...P).applyMatrix4(HM).project(camera);x=clamp((tmp.x*.5+.5)*W,90,W-90);y=clamp((.5-tmp.y*.5)*Hh,80,Hh-140);const s=n==='hug'?'抱一抱':n==='pet'?'摸摸小猫':ckLab(n);if(plKey.lastElementChild.textContent!==s)plKey.lastElementChild.textContent=s}pill(plKey,plP,!!n,x,y,{dt});
  if(pl.on){pl.t+=dt;if(pl.k==='pet'){if((pl.ht=(pl.ht||0)-dt)<0&&pl.t>.6){pl.ht=.42;const w=(pl.hs=-(pl.hs||1))*.0185;heart(pl.H.x+pl.D.z*w,pl.H.y-.013,pl.H.z-pl.D.x*w,.68,.024,.003)}if(pl.t>5)plEnd()}
    else if(pl.k==='hug'&&(pl.t>2.8||!mate.p?.g.visible))plEnd()}
  // 对方：抱过来、扔雪球、被打中、一起跳
  const p=mate.p;if(p?.g.visible){p.dp??=dP();
    if(mate.hug){mate.hug=0;p.hg=2.6;if(!pl.w)dSayNote('TA 抱了抱你')}if(mate.toss){mate.toss=0;p.th=.62;p.tq=false}
    if(!p.dg&&dOf(mate.at?.e)<0){let w=ckDoll(p,dt)||dnDoll(p,dt);if(w>0){}else if(p.hg>0){p.hg-=dt;w=sstep(0,.35,p.hg)*sstep(2.6,2.2,p.hg);setP(p.dp,{hop:.05*abs(sin(t*5)),roll:.06*sin(t*2.5),pitch:.10,a:[-1.42,-.32,-1.42,.32],l:[0,0]});if((p.ht=(p.ht||0)-dt)<0){p.ht=.30;heart(p.x,p.y+.095,p.z)}}
      else if(p.th>0){p.th-=dt;const u=1-p.th/.62,k=mix(1.1,-2.0,swIO(.25,.65,u));w=sstep(0,.2,u)*(1-sstep(.75,1,u));setP(p.dp,{hop:0,roll:0,pitch:.14*swIO(.3,.7,u)-.06,a:[-.3,-.5,k,.30],l:[0,0]});if(!p.tq&&u>.5){p.tq=true;tossBack(p,mate.at)}}
      else if(p.hit){if(p.hit===1){p.hit=.7}else p.hit=max(0,p.hit-dt);const u=p.hit/.7;w=u;setP(p.dp,{hop:.10*abs(sin(u*PI*2))*u,roll:.22*sin(u*22)*u,pitch:-.10*u,a:[-.4,-1.5,-.4,1.5],l:[0,0]})}
      p.dw=w}
    if(mate.inv){mate.inv=0;if(!paired()){const d=DANCES[max(0,dOf(mate.at?.e))].n;sayNote(coarse?`TA 在跳${d}，点“跳舞”一起跳`:`TA 在跳${d}，按 R 一起跳`)}}}
  if(!paired())dn.pr=0;dSync(dt);const f=mateFloor(),any=pl.k==='dance'&&pl.on||f>=0;if(any){beatStep(dt,pl.k==='dance'&&pl.on?pl.m:max(0,dOf(mate.at.e)));const r=paired()&&pals.every(p=>p.da);if(r&&!dn.ready)dn.B=-1.2,dn.ready=1;else if(!r)dn.ready=0;if(r&&(dn.ht=(dn.ht||0)-dt)<0&&dn.B>6){dn.ht=rnd(.8,1.5);const F=FLOORS[pl.f];heart(F.c[0],pals[0].y+.115,F.c[1],1.2)}}else dn.ready=0;
  if(!mate.warm){simToss(dt);simBalls(dt);simHearts(dt,t)}};
const plHit=q=>/^(cook|dsh)/.test(pl.near)?(p=>hypot(q.x-p[0],q.z-p[2])<.09)(ckSpot(pl.near)):pl.near==='pet'?hypot(q.x-.292,q.y-.114,q.z+.130)<.08:hypot(q.x-mate.p.x,q.z-mate.p.z)<.05;
plKey.onclick=()=>{pl.near&&plGo(pl.near);canvas.focus({preventScroll:true})};$('dance').onclick=()=>{pl.k==='dance'&&pl.on?plEnd():plGo('dance');canvas.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||view!=='in'||mail.st||dia.st||pk.on||!clrM.hidden)return;const c=e.code;
  const nk=/^(?:Digit|Numpad)([1-4])$/.exec(c);if(nk&&(!pl.w||pl.k==='dance'&&pl.on)){e.preventDefault();if(!e.repeat)dPick(nk[1]-1);return}
  if(pl.w){if(ck.on&&ckKey(e))return;if(KEY[c]||/^(Escape|Enter|Space|KeyE|KeyF|KeyR)$/.test(c)){if(e.target.tagName==='BUTTON'&&/^(Enter|Space)$/.test(c))return;if(!e.repeat)plEnd();e.preventDefault();e.stopPropagation()}return}
  if(e.repeat)return;if(c==='KeyR'){e.preventDefault();plGo('dance')}else if(c==='KeyE'&&pl.near){e.preventDefault();e.stopPropagation();plGo(pl.near)}else if(c==='KeyF'&&tossOk()&&!sit.st){e.preventDefault();toss()}},true);
// 开场准备时各画一遍，第一次用到时不会顿
const playWarm=on=>{EATS.wg.visible=!!on&&abs(on[1])<.4;CK.wm=!!on&&on[1]<-.4;if(CK.wm){ckDraw();for(const g of CK.ST)g.visible=true}else if(on===null||!on){for(const g of CK.ST)g.visible=false;ck.rk=null;ckDraw();ckDirty=true}const h=on&&on[1]>.4?yardP:room;if(on&&!VX.g)vxBuild();hearts.forEach((o,i)=>{o.visible=!!on&&i<1;if(on){h.add(o);o.position.set(on[0]+.05,FY+.12,on[1]);o.scale.setScalar(.004)}});if(on&&h===yardP){for(const o of[sBalls[0],splats[0],snPuff[0]]){o.visible=true;if(o!==splats[0])o.position.set(on[0],FY+.10,on[1])}splatOn(splats[0],V(on[0],FY+.01,on[1]),V(0,1,0),true);snPuff[0].material.uniforms.u.value=.2}else for(const o of[...sBalls,...splats,...snPuff])o.visible=false;viaIn=viaEx=viaK=null};
