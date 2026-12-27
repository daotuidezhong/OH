/* ───────── 日记本最后那张空白页：字从纸里慢慢透出来，看过了再化成烟散掉 ─────────
   照着电影里里德尔回信的样子：不是一笔一笔写，是整句从纸里渗上来。先是几处极细、极淡的褐色笔画，断断续续；
   然后笔画一点点变粗、变深，有的字先到、有的字后到，一秒多以后才是实打实的墨。
   写下的字留在纸上，等 TA 翻开书、看过了，两边的字才一起化成烟；没配对、只写给自己的时候，停笔 2.8 秒就散。
   两层墨：live 是纸面上的，drk 是正在散掉的；红绿两个通道各装一个人的墨，颜色在着色器里上。每一小格另记着墨是什么时候落下的 */
const MZ=68,ML=1.5,MX=s=>s*BPX+(s?126:122),SPX=2*BPX,ALL=[0,0,SPX,BPY],MW=BPX-250,MT=150,MBAND=76,MBN=ceil(BPY/MBAND),IDLE=2800,SINK=3.0,MCH={a:'#f00',b:'#0f0'},MNO={a:'#0f0',b:'#f00'},EMT=1.9,BC=10,BCW=SPX/BC,BCH=BPY/BC,OLD=-1e3;
const mg={it:[],q:[],on:false,sink:{a:null,b:null},hov:null,pen:null,sent:'',sentAt:0,full:0,n:0,T:0};
const mgLay=()=>{const c=document.createElement('canvas');c.width=SPX;c.height=BPY;const g=c.getContext('2d',{alpha:false,willReadFrequently:true}),t=new T.CanvasTexture(c);g.fillStyle='#000';g.fillRect(0,0,SPX,BPY);t.generateMipmaps=false;t.minFilter=T.LinearFilter;return{c,g,tex:t,d:new Map()}},live=mgLay(),drk=mgLay();
/* 直接把画布上的一小块搬进显存，不经过 three 的整套检查（那一套每次都要停下来问显卡） */
const upTex=(t,g,sx,sy,w,h,dx,dy)=>{const p=renderer.properties.get(t);if(!p.__webglTexture)renderer.initTexture(t);const gl=renderer.getContext(),d=g.getImageData(sx,sy,w,h).data;renderer.state.bindTexture(gl.TEXTURE_2D,p.__webglTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,dx,t.image.height-dy-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)};
/* 两页拼成一张大纸，一页一页、一条一条地补 */
const mDirty=(l,b)=>{const a=max(0,floor(b[0]-6)),c=min(SPX,ceil(b[2]+6));if(c<=a)return;for(let i=max(0,floor((b[1]-4)/MBAND));i<=min(MBN-1,floor((b[3]+4)/MBAND));i++){const o=l.d.get(i);if(o){o[0]=min(o[0],a);o[1]=max(o[1],c)}else l.d.set(i,[a,c])}};
/* 一帧最多补这么多点，写满一整页时也不会顿 */
const mFlush=l=>{let n=26e4;for(const[k,q]of l.d){if(n<=0)break;const y=min(k*MBAND,BPY-MBAND),w=min(q[1]-q[0],BPX);upTex(l.tex,l.g,q[0],y,w,MBAND,q[0],y);n-=w*MBAND;if(q[0]+w<q[1])q[0]+=w;else l.d.delete(k)}};
/* 每 10×10 的一小格记着两个人的墨各是几时落下的；很早以前的就是老墨，直接实实在在地显示 */
const mBt=(()=>{const D=new Float32Array(BCW*BCH*2).fill(OLD),t=new T.DataTexture(D,BCW,BCH,T.RGFormat,T.FloatType);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return{D,t}})();
const mBorn=(who,x0,y0,x1,y1,t,keep)=>{const o=who==='a'?0:1;for(let j=max(0,floor(y0/BC));j<=min(BCH-1,floor(y1/BC));j++)for(let i=max(0,floor(x0/BC));i<=min(BCW-1,floor(x1/BC));i++){const k=(j*BCW+i)*2+o,v=mBt.D[k];if(keep&&v>OLD&&v<=t)continue;mBt.D[k]=t}mBt.t.needsUpdate=true};
/* ── 墨化成烟：每一点墨有自己脱开的时刻，纸上少掉多少，烟里就多出多少；烟在打旋的气流里往上飘、拉成丝、散掉 ── */
const mCol=k=>{const c=new T.Color(DINK[k]);return c.setRGB(...[c.r,c.g,c.b].map(v=>min(4.4,-Math.log(max(.004,v)))))};   // 每种颜色吸掉多少光：墨淡了还是那个颜色
const mCurl=(()=>{const N=128,D=new Uint8Array(N*N*4),sd=seed,oct=(a,b,n)=>Array.from({length:n},()=>{let x,y;do{x=floor(rnd(-b,b+1));y=floor(rnd(-b,b+1))}while(hypot(x,y)<a||hypot(x,y)>b);return[x,y,rnd(6.28),1/hypot(x,y)**.9]}),A=oct(1,3.6,9),B=oct(3,8,14);seed=sd;const F=L=>{const V_=new Float32Array(N*N*2);let m=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=0,v=0;for(const[x,y,p,a]of L){const c=cos(2*PI*(x*i+y*j)/N+p)*a;u+=c*y;v-=c*x}V_[(j*N+i)*2]=u;V_[(j*N+i)*2+1]=v;m=max(m,abs(u),abs(v))}return V_.map(v=>v/m)},a=F(A),b=F(B);for(let i=0;i<N*N;i++){D[i*4]=127.5+a[i*2]*127;D[i*4+1]=127.5+a[i*2+1]*127;D[i*4+2]=127.5+b[i*2]*127;D[i*4+3]=127.5+b[i*2+1]*127}const t=new T.DataTexture(D,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
const mgU={mLive:{value:live.tex},mDrk:{value:drk.tex},mNo:{value:mCurl},mOn:{value:0},mPa:{value:0},mPb:{value:0},mBa:{value:new T.Vector4(0,0,1,1)},mBb:{value:new T.Vector4(0,0,1,1)},mKa:{value:mCol('a')},mKb:{value:mCol('b')},mTm:{value:0},mBrn:{value:mBt.t},mNow:{value:0}};
const MREL=`uniform sampler2D mLive,mDrk,mNo;uniform float mOn,mPa,mPb,mTm;uniform vec4 mBa,mBb;uniform vec3 mKa,mKb;
float mH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mH(i),mH(i+vec2(1,0)),f.x),mix(mH(i+vec2(0,1)),mH(i+vec2(1,1)),f.x),f.y);}
float mRel(vec2 p,vec4 b){vec2 q=(p-b.xy)/max(vec2(.05,.04),b.zw-b.xy);return .17*clamp(q.x,0.,1.)+.13*clamp(q.y,0.,1.)+.34*mN(p*vec2(30.,21.))+.14*mN(p*vec2(170.,120.));}
float mStay(float r,float p){return p<=0.?1.:1.-smoothstep(r,r+.20,p);}`;
/* 书页上的烛光：近处暖亮，四角沉下去，火苗轻轻晃 */
const mCand=`outgoingLight*=mix(vec3(.58,.45,.35),vec3(1.06,1.02,.96)*(1.+.018*sin(mTm2*7.3)*sin(mTm2*2.9+1.)+.010*sin(mTm2*13.1)),exp(-1.9*dot((vec2((vMapUv.x+mSd)*.5,1.-vMapUv.y)-vec2(.44,.36))*vec2(1.15,.95),(vec2((vMapUv.x+mSd)*.5,1.-vMapUv.y)-vec2(.44,.36))*vec2(1.15,.95))));\n#include <opaque_fragment>`;
flip.forEach((m,i)=>{m.material.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{mSd:{value:i?0:1},mTm2:uTime});sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float mSd,mTm2;').replace('#include <opaque_fragment>',mCand)}});
for(const{m,s}of pages)m.material.onBeforeCompile=sh=>{Object.assign(sh.uniforms,mgU,{mSd:{value:s>0?1:0},mTm2:uTime});sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
${MREL}
uniform float mSd,mTm2,mNow;uniform highp sampler2D mBrn;
// 墨从纸里透上来：最细的骨架先露，再向两边长粗；淡褐转成墨色；顺着纸的纤维有快有慢
vec2 mAge;
vec2 mRise(vec2 su,vec2 L){mAge=vec2(1.);vec2 q=vec2(su.x,1.-su.y),b=texelFetch(mBrn,ivec2(clamp(q,0.,.9999)*vec2(${BCW}.,${BCH}.)),0).rg,a=(mNow-b)/${EMT};
 if(min(a.x,a.y)>=1.)return L;
 float n1=mN(su*vec2(46.,31.)),n2=mN(su*vec2(520.,347.)),n3=mN(su*vec2(150.,100.));a=clamp(a*1.42-.24*n1-.10*n2-.08*n3,0.,1.);
 vec2 e=vec2(1./${SPX}.,1./${BPY}.),s=L*2.,w=vec2(0.);for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 d=vec2(cos(t),sin(t));s+=textureLod(mLive,su+d*e*3.1,0.).rg;w+=textureLod(mLive,su+d*e*8.5,0.).rg;}s*=.1;w*=.125;
 vec2 g=smoothstep(0.,.78,a),th=mix(vec2(.80),vec2(.16),g),body=smoothstep(th-.15,th+.09,s);
 body*=smoothstep(vec2(.62),vec2(.30),vec2(n2*.75+n3*.35)-a*1.5);                       // 刚露头时断断续续
 vec2 o=L*body*smoothstep(0.,.20,a)*mix(vec2(.40),vec2(1.),smoothstep(.30,1.,a))+w*.17*smoothstep(0.,.14,a)*(1.-smoothstep(.22,.75,a));
 mAge=a;return mix(o,L,smoothstep(.86,1.,a));}
float mInkAt(vec2 uv,float p,vec4 b,vec2 ch){if(p<=0.||p>=1.)return 0.;vec2 q=vec2(uv.x,1.-uv.y);if(q.x<b.x-.01||q.x>b.z+.01||q.y<b.y-.015||q.y>b.w+.015)return 0.;
 vec2 c=(textureLod(mNo,q*vec2(5.,3.4)+vec2(0.,mTm*.05),0.).ba*2.-1.)*vec2(.0032,.0048);
 if(dot(textureLod(mDrk,uv,0.).rg+textureLod(mDrk,uv+c*.5,0.).rg+textureLod(mDrk,uv+c,0.).rg,ch)<.004)return 0.;   // 附近没有墨，不用细算
 float r=mRel(q,b),w=smoothstep(r-.16,r+.12,p);
 return dot(textureLod(mDrk,uv+c*w,0.).rg,ch)*mStay(r,p);}
vec2 mInk;float mWet;
vec3 mMix(vec3 c){vec2 k=pow(mInk,vec2(1.35)),y=.75*(1.-smoothstep(vec2(.25),vec2(.95),mAge));const vec3 sp=vec3(1.05,2.0,3.1);return c*exp(-mix(mKa,sp,y.x)*k.x-mix(mKb,sp,y.y)*k.y);}`).replace('#include <map_fragment>',`#include <map_fragment>
mInk=vec2(0.);mWet=0.;mAge=vec2(1.);if(mOn>.5){vec2 su=vec2((vMapUv.x+mSd)*.5,vMapUv.y),L=mRise(su,textureLod(mLive,su,0.).rg);mWet=max(L.x,L.y);mInk=max(L,vec2(mInkAt(su,mPa,mBa,vec2(1.,0.)),mInkAt(su,mPb,mBb,vec2(0.,1.))));}diffuseColor.rgb=mMix(diffuseColor.rgb);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,mWet);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mMix(totalEmissiveRadiance);').replace('#include <opaque_fragment>',mCand)};
/* 烟：书面上方一块看不见的平面，每秒算 60 步。范围比书大一圈，能飘出书边 */
const mSmk={x:.0520,y0:-.0300,y1:.0460,w:1040,h:760,on:0,acc:0,pa:0,pb:0},mSmU={...mgU,sT:{value:null},sPa:{value:0},sPb:{value:0},sDt:{value:1/60},sBox:{value:new T.Vector3(mSmk.x,mSmk.y0,mSmk.y1)}};
const SB=(BK-(BK-.0002)*sin(.055)).toFixed(6),SMV='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
mSmk.rt=[0,1].map(()=>new T.WebGLRenderTarget(mSmk.w,mSmk.h,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false}));
mSmk.q=new T.FullScreenQuad(new T.ShaderMaterial({uniforms:mSmU,depthTest:false,depthWrite:false,vertexShader:SMV,fragmentShader:`precision highp float;varying vec2 vU;uniform sampler2D sT;uniform float sPa,sPb,sDt;uniform vec3 sBox;
${MREL}
void main(){vec2 S=vec2(2.*sBox.x,sBox.z-sBox.y),L=vec2(-sBox.x,sBox.y)+vU*S;
 vec4 c1=texture2D(mNo,L*15.+vec2(.013*mTm,-.055*mTm)),c2=texture2D(mNo,L*31.+vec2(-.03*mTm,-.11*mTm));vec4 old=texture2D(sT,vU);float age=old.b;
 float k=smoothstep(0.,.9,age);
 vec2 v=(c1.rg*2.-1.)*.0120*(.35+.65*k)+(c2.ba*2.-1.)*.0092+vec2(.0010,.0036+.0070*k);
 vec4 p=texture2D(sT,vU-v*sDt/S);float th=p.r+p.g;
 vec3 d=vec3(p.rg*exp(-sDt*(.34+.62*smoothstep(.30,.0,th))),0.);float a=p.b+sDt;
 vec2 e=smoothstep(vec2(0.),vec2(.05,.06),min(vU,1.-vU));d.rg*=mix(.93,1.,e.x*e.y);
 float ax=abs(L.x),x=ax;for(int i=0;i<4;i++)x=ax-${SB}+${SB}*exp(-pow(max(x,1e-6)/.0042,1.25));
 float u=x/${(BW-.0008).toFixed(5)},y=.5-L.y/${(BH-.0016).toFixed(5)};
 if(u>0.&&u<1.&&y>0.&&y<1.){vec2 q=vec2(L.x>0.?.5+u*.5:.5-u*.5,y),I=texture2D(mDrk,vec2(q.x,1.-q.y)).rg;vec2 g=vec2(0.);
  if(mPa>sPa&&I.x>.01){float r=mRel(q,mBa);g.x=I.x*(mStay(r,sPa)-mStay(r,mPa));}if(mPb>sPb&&I.y>.01){float r=mRel(q,mBb);g.y=I.y*(mStay(r,sPb)-mStay(r,mPb));}
  g=max(g,0.)*2.3;float n=g.x+g.y;d.rg+=g;a=mix(a,0.,clamp(n/max(.001,d.r+d.g),0.,1.));}
 gl_FragColor=vec4(d.rg,min(a,8.),1.);}`}));
mSmk.m=new T.Mesh((()=>{const n=60,g=new T.PlaneGeometry(2*mSmk.x,mSmk.y1-mSmk.y0,n,1),q=g.attributes.position;for(let i=0;i<q.count;i++){const X=q.getX(i),a=abs(X);let x=a;for(let k=0;k<6;k++)x=a-SB+SB*exp(-((max(0,x)/.0042)**1.25));pgTop(1,clamp(x/(BW-.0008)),.965,P2);q.setZ(i,P2[1]+.0006+max(0,a-BW-BK)*.3)}g.computeBoundingSphere();return g})(),new T.ShaderMaterial({uniforms:{sT:{value:null},ka:mgU.mKa,kb:mgU.mKb},transparent:true,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vU;uniform sampler2D sT;uniform vec3 ka,kb;
void main(){vec3 s=texture2D(sT,vU).rgb;vec2 d=s.rg;float n=d.r+d.g;if(n<.002)discard;
 vec3 abso=(ka*d.r+kb*d.g)/n,ink=exp(-abso*.62);float a=1.-exp(-n*2.6);
 // 浓的地方是墨色，散开以后偏成灰紫的烟
 vec3 c=mix(mix(vec3(.30,.27,.30),ink,.45),ink*.55,smoothstep(.12,.9,n));gl_FragColor=vec4(c,a*smoothstep(8.,2.6,s.b));}`}));
mSmk.m.position.set(0,(mSmk.y0+mSmk.y1)/2,0);mSmk.m.renderOrder=5;mSmk.m.visible=false;mSmk.m.userData.fine=3;bookG.add(mSmk.m);
const smkStep=()=>{const[a,b]=mSmk.rt;mSmU.sT.value=a.texture;mSmU.sPa.value=mSmk.pa;mSmU.sPb.value=mSmk.pb;mSmk.pa=mgU.mPa.value;mSmk.pb=mgU.mPb.value;const o=renderer.getRenderTarget();renderer.setRenderTarget(b);mSmk.q.render(renderer);renderer.setRenderTarget(o);mSmk.rt=[b,a];mSmk.m.material.uniforms.sT.value=b.texture};
const smkClear=()=>{const o=renderer.getRenderTarget();for(const r of mSmk.rt){renderer.setRenderTarget(r);renderer.clear()}renderer.setRenderTarget(o);mSmk.on=0;mSmk.pa=mSmk.pb=0};
const simInkSmoke=dt=>{const u=max(mgU.mPa.value,mgU.mPb.value);if(u>0)mSmk.on=6;if(mSmk.on<=0){mSmk.m.visible=mSmk.warm>0;if(mSmk.warm>0)mSmk.warm--;return}mSmk.on-=dt;mSmk.acc=min(mSmk.acc+dt,.05);let n=0;while(mSmk.acc>=1/60&&n<2){mSmk.acc-=1/60;mgU.mTm.value+=1/60;smkStep();n++}mSmk.m.visible=!dia.fl;if(mSmk.on<=0)smkClear()};
/* ── 字 ── */
const mFont=(c,z)=>/[\u0020-\u024f]/.test(c)?`${floor(z*.92)}px "Segoe Script","Ink Free","Bradley Hand","Snell Roundhand",${DF}`:`${round(z*1.14)}px ${DX}`,mWs=new Map(),mWid=(c,z)=>{const k=c+z;let w=mWs.get(k);if(w===undefined){dMc.font=mFont(c,z);mWs.set(k,w=dMc.measureText(c).width)}return w};
const mText=(g,q,who)=>{g.font=mFont(q.c,q.z);g.fillStyle=g.strokeStyle=MCH[who];g.lineWidth=/[\u0020-\u024f]/.test(q.c)?1.5:.8;g.lineJoin='round';g.fillText(q.c,q.x,q.y);g.strokeText(q.c,q.x,q.y)},mCell=(q,who)=>mBorn(who,q.x-4,q.y-q.z*1.02,q.x+mWid(q.c,q.z)-4,q.y+q.z*.34,q.b);
/* ── 手写的笔画：坐标 ↔ 短短一串字，中间用曲线补圆 ── */
const M64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',M46=new Map([...M64].map((c,i)=>[c,i]));
const mSimp=(P,e)=>{if(P.length<3)return P;const K=new Uint8Array(P.length);K[0]=K[P.length-1]=1;const st=[[0,P.length-1]];while(st.length){const[a,b]=st.pop(),A=P[a],B=P[b],dx=B[0]-A[0],dy=B[1]-A[1],l=hypot(dx,dy)||1;let m=e,k=0;for(let i=a+1;i<b;i++){const t=clamp(((P[i][0]-A[0])*dx+(P[i][1]-A[1])*dy)/(l*l)),d=max(hypot(P[i][0]-A[0]-dx*t,P[i][1]-A[1]-dy*t),abs(P[i][2]-mix(A[2],B[2],t))*.9);if(d>m){m=d;k=i}}if(k){K[k]=1;st.push([a,k],[k,b])}}return P.filter((_,i)=>K[i])};
const mEnc=P=>{const Q=mSimp(P,1.3),R=v=>clamp(v,0,63)|0,x0=clamp(round(Q[0][0]),0,SPX),y0=clamp(round(Q[0][1]),0,BPY);let s=M64[x0>>6]+M64[x0&63]+M64[y0>>6]+M64[y0&63]+M64[R(Q[0][2]*4)],x=x0,y=y0;for(let i=1;i<Q.length;i++){const tx=clamp(round(Q[i][0]),0,SPX),ty=clamp(round(Q[i][1]),0,BPY),n=max(1,ceil(max(abs(tx-x),abs(ty-y))/31)),sx=x,sy=y;for(let k=1;k<=n;k++){const nx=round(mix(sx,tx,k/n)),ny=round(mix(sy,ty,k/n));s+=M64[nx-x+31]+M64[ny-y+31]+M64[R(mix(Q[i-1][2],Q[i][2],k/n)*4)];x=nx;y=ny}}return s};
const mDec=s=>{const v=i=>M46.get(s[i])??0,P=[];let x=v(0)*64+v(1),y=v(2)*64+v(3);P.push([x,y,v(4)/4]);for(let i=5;i+2<s.length;i+=3){x+=v(i)-31;y+=v(i+1)-31;P.push([clamp(x,0,SPX),clamp(y,0,BPY),v(i+2)/4])}return P};
const mCat=(a,b,c,d,t)=>{const u=t*t,w=u*t;return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*u+(3*b-a-3*c+d)*w)};
const mDense=P=>{if(P.length<2)return[P[0],[P[0][0]+.6,P[0][1]+.4,P[0][2]]];const R=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[max(0,i-1)],b=P[i],c=P[i+1],d=P[min(P.length-1,i+2)],n=max(1,ceil(hypot(c[0]-b[0],c[1]-b[1])/6));for(let k=1;k<=n;k++){const t=k/n;R.push([mCat(a[0],b[0],c[0],d[0],t),mCat(a[1],b[1],c[1],d[1],t),mix(b[2],c[2],t)])}}return R};
const mLine=(g,D,i0,i1,col)=>{g.strokeStyle=col;g.lineCap='round';for(let i=max(1,i0);i<=i1&&i<D.length;i++){g.lineWidth=(D[i-1][2]+D[i][2])/2;g.beginPath();g.moveTo(D[i-1][0],D[i-1][1]);g.lineTo(D[i][0],D[i][1]);g.stroke()}};
const mBox=D=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const P of D)if(P)for(const[x,y]of P){a=min(a,x);c=max(c,x);b=min(b,y);d=max(d,y)}return[a-9,b-9,c+9,d+9]};
const mHands=new Map(),handOf=l=>{let h=mHands.get(l.id);if(!h||h.s!==l.hand){const D=l.hand.split('.').map(s=>mDense(mDec(s)));mHands.set(l.id,h={s:l.hand,D,b:mBox(D)})}return h};
/* ── 纸面上的一句话 ── */
const mWrap=(s,z)=>{const R=[];let r=[],x=0;const nl=()=>{R.push(r);r=[];x=0};for(const w of s.match(/[A-Za-z0-9'’@#&_.,:;!?/-]+|[^]/gu)||[]){const cs=[...w],tw=cs.reduce((a,c)=>a+mWid(c,z),0);if(x+tw>MW&&x>0&&!/^[，。、！？；：）》」』”’…~～]$/.test(w)&&!(cs.length>1&&tw>MW))nl();for(const c of cs){const k=mWid(c,z);if(x+k>MW+z)nl();if(x===0&&c===' ')continue;r.push([c,x]);x+=k}}R.push(r);return R};
/* 下一句写在哪：左页写满了写右页；都到底了再看上面有没有空。below：只往后，保证先后顺序；at：想写在这一页 */
const mLive=i=>!i.done&&(i.live||i.who===dia.ink&&!i.id),mPage=i=>{if(i.k==='t')return i.sd;const b=mBounds(i);return b[0]+b[2]>SPX?1:0},mFree=(h,below,at)=>mFind(h,below,at,1)||mFind(h,below,at,0);
const mFind=(h,below,at,room)=>{const S=[0,1].map(s=>{let lo=1e9,b=0;for(const i of mg.it)if(!i.out){const q=mBounds(i),gr=room&&mLive(i)?(i.k==='h'?170:MZ*ML*2):0;if(!(q[3]>q[1]&&q[0]<(s+1)*BPX-14&&q[2]>s*BPX+14))continue;
   // 跨两页画的，每一页只算自己那半
   if(i.k==='h'&&q[0]<BPX-14&&q[2]>BPX+14){for(const D of i.D)if(D)for(const p of D)if((p[0]>=BPX?1:0)===s){lo=min(lo,p[1]-9);b=max(b,p[1]+9+gr)}}else{lo=min(lo,q[1]);b=max(b,q[3]+gr)}}return{lo,b}}),n=!S[0].b&&!S[1].b;
  const dn=s=>!S[s].b?MT+MZ+(n&&h<500?120:0):S[s].b+34+h<BPY-90?S[s].b+34+MZ:null,up=s=>S[s].b&&S[s].lo-MT-30>h?MT+MZ:null,go=(f,...L)=>{for(const s of L){const y=f(s);if(y!==null)return{s,y}}return null};
  if(at!==undefined)return go(dn,at)||go(up,at)||go(dn,1-at)||go(up,1-at);if(S[1].b)return go(dn,1)||(below?null:go(dn,0)||go(up,0,1));return go(dn,0,1)};
const mPair=()=>dia.link!=='alone'&&dia.link!=='solo';
const mGb=L=>{let b=[1e9,1e9,-1e9,-1e9];for(const q of L){b[0]=min(b[0],q.x-14);b[1]=min(b[1],q.y-q.z);b[2]=max(b[2],q.x+q.z*1.2);b[3]=max(b[3],q.y+q.z*.42)}return b},mBounds=i=>i.k==='h'?i.b??=mBox(i.D):mGb(i.gl);
const mSet=(i,s)=>{const z=mWrap(s,MZ).length*MZ*ML>BPY-MT-240?46:MZ,L=mWrap(s,z),old=i.gl||[],N=[];L.forEach((r,j)=>r.forEach(([c,x])=>N.push({c,z,x:round(MX(i.sd)+x),y:round(i.y+j*z*ML),b:OLD})));let k=0;while(k<old.length&&k<N.length&&old[k].c===N[k].c&&old[k].x===N[k].x&&old[k].y===N[k].y&&old[k].z===N[k].z){N[k].b=old[k].b;k++}
  // 整句来的像里德尔的回信：两三个字一簇，大致从头到尾，又有先有后；正在打的字刚写下就开始透
  const n=N.length-k,sp=i.mv?min(.7,.2+.012*n):i.slow?min(2.6,.45+.036*n):0;let w=0,e=0;for(let j=k;j<N.length;j++){const q=N[j],o=old[j];if(o&&o.c===q.c){q.b=o.b;continue}if(i.old&&!i.mv||calm)continue;const m=j-k;if(i.slow||i.mv){if(m>=e||q.c===' '){e=m+2+floor(Math.random()*3);w=Math.random()}q.b=mg.T+.10+sp*(.62*m/n+.38*w)}else q.b=mg.T+min(1.2,m*.055)}
  const re=old.slice(k);i.s=s;i.gl=N;i.lines=L.length;i.bt=N.reduce((a,q)=>max(a,q.b),OLD);const l=L[L.length-1]||[],t=l[l.length-1];i.end=[MX(i.sd)+(t?t[1]+mWid(t[0],z):0),i.y+(L.length-1)*z*ML];
  if(re.length)mRedraw(mGb([...re,...N.slice(k)]));else if(k<N.length){const F=N.slice(k);mPut(g=>{for(const q of F)mText(g,q,i.who)});for(const q of F)mCell(q,i.who);mDirty(live,mGb(F))}
  dxNeed(s,()=>{if(mg.it.includes(i)&&!i.out&&i.s===s){const b=mGb(i.gl);mSet(i,s);const q=mGb(i.gl);mRedraw([min(b[0],q[0]),min(b[1],q[1]),max(b[2],q[2]),max(b[3],q[3])])}});
  mg.ck=true;if(i.who===dia.ink&&k<N.length)mTip[i.who]=[i.end[0]+8,i.end[1],performance.now()]};
const mTip={a:null,b:null},mNew=(who,k,o)=>{const i={who,k,n:++mg.n,at:performance.now(),bt:OLD,...o};if(k==='h'){i.D=i.D||[];i.cs=0;i.cd=0;i.B=[]}mg.it.push(i);return i};
const mAll=(g,i,full)=>{if(i.k==='h'){for(let s=0;s<i.D.length;s++)if(i.D[s]&&(full||s<=i.cs))mLine(g,i.D[s],1,full||s<i.cs?1e9:floor(i.cd),MCH[i.who])}else for(const q of i.gl)mText(g,q,i.who)};
/* 重画过的地方，把每个字、每一笔落下的时刻也重新记上 */
const mStampAll=i=>{if(i.k==='t'){for(const q of i.gl||[])if(q.b>OLD)mCell(q,i.who)}else i.B.forEach((B,s)=>{const D=i.D[s];if(B&&D)for(let p=0;p<B.length&&p<D.length;p++)mBorn(i.who,D[p][0]-7,D[p][1]-7,D[p][0]+7,D[p][1]+7,B[p],1)})};
const mClear=(l,who,b)=>{l.g.globalCompositeOperation='darken';l.g.fillStyle=MNO[who];l.g.fillRect(b[0]-4,b[1]-4,b[2]-b[0]+8,b[3]-b[1]+8);l.g.globalCompositeOperation='source-over';mDirty(l,b)};
const mPut=f=>{const g=live.g;g.globalCompositeOperation='lighten';f(g);g.globalCompositeOperation='source-over'};
const mRedraw=b=>{const g=live.g;for(const w of['a','b'])mBorn(w,b[0]-8,b[1]-8,b[2]+8,b[3]+8,OLD);g.save();g.beginPath();g.rect(b[0]-4,b[1]-4,b[2]-b[0]+8,b[3]-b[1]+8);g.clip();g.fillStyle='#000';g.fillRect(0,0,SPX,BPY);for(const i of mg.it){if(i.out)continue;const q=mBounds(i);if(q[1]<b[3]+8&&q[3]>b[1]-8){mPut(g=>mAll(g,i));mStampAll(i)}}g.restore();mDirty(live,b)};
const mMine=k=>mg.it.find(i=>i.who===dia.ink&&!i.done&&(!k||i.k===k)),mTheir=k=>mg.it.find(i=>i.who!==dia.ink&&!i.id&&(!k||i.k===k)),mWritten=i=>(i.k!=='h'||i.cs>=i.D.length)&&mg.T>=i.bt+EMT;
const mWait=()=>mg.it.some(i=>i.who===dia.ink&&i.done&&!i.out);
const mReset=()=>{mg.it=[];mg.pen=null;mg.sink.a=mg.sink.b=null;mgU.mPa.value=mgU.mPb.value=0;mg.sentAt=0;for(const l of[live,drk]){l.g.fillStyle='#000';l.g.fillRect(0,0,SPX,BPY);mDirty(l,ALL)}mBt.D.fill(OLD);mBt.t.needsUpdate=true};
/* 写到页底放不下了：整句挪到有空的地方，不从中间断开 */
const mFit=i=>{const h=()=>i.lines*(i.gl[0]?.z||MZ)*ML;if(i.y-MZ+h()<BPY-60)return true;i.out=true;const f=mFree(h()+MZ*ML*.6,false,1-i.sd);i.out=false;if(!f)return false;const b=mBounds(i);i.y=f.y;i.sd=f.s;mSet(i,i.s);mRedraw(b);mRedraw(mBounds(i));return true};
/* ── 谁也不压着谁 ──
   一句话占的地方按行、按一小段一小段的笔画算，不是一个大方框。碰上了：我正在写的不动，挪 TA 的；都是 TA 的，挪后来的。挪过去的字重新从纸里浮出来 */
const mRects=i=>{if(i.k==='t'){const L=new Map();for(const q of i.gl||[]){let r=L.get(q.y);if(!r)L.set(q.y,r=[1e9,q.y-q.z*.92,-1e9,q.y+q.z*.26]);r[0]=min(r[0],q.x-4);r[2]=max(r[2],q.x+mWid(q.c,q.z)+4)}return[...L.values()]}const R=[];for(const D of i.D)if(D)for(let p=0;p<D.length;p+=12){const b=[1e9,1e9,-1e9,-1e9];for(let k=p;k<=p+12&&k<D.length;k++){const[x,y]=D[k];b[0]=min(b[0],x-7);b[1]=min(b[1],y-7);b[2]=max(b[2],x+7);b[3]=max(b[3],y+7)}R.push(b)}return R};
const mTouch=(A,B)=>{for(const p of A)for(const q of B)if(p[0]<q[2]&&p[2]>q[0]&&p[1]<q[3]&&p[3]>q[1])return true;return false};
const mSunk=i=>mg.sink[i.who]?.L.includes(i);
// 找地方：对方（或者我）正在写的那一页让出来，去另一页
const mOther=mine=>{const o=mg.it.find(i=>!i.out&&i.who===dia.ink!==mine&&mLive(i));return o?1-mPage(o):undefined},mSpot=(h,below)=>mFree(h,below,mOther(false));
const mOver=(b,f)=>{const w=b[2]-b[0];if(w>BPX*.92)return[0,f.y-MZ-b[1]];const x=clamp(b[0]+(f.s-(b[0]+b[2]>SPX?1:0))*BPX,f.s*BPX+40,(f.s+1)*BPX-40-w);return[x-b[0],f.y-MZ-b[1]]};
// 实在没地方：我最早写好的那句先化成烟收进前面的旧页，对方那边照样看得到
const mMake=(h=MZ*ML*2)=>{if(mg.sink[dia.ink])return;const L=[],O=mg.it.filter(i=>i.who===dia.ink&&i.done&&!i.out&&mWritten(i));for(const i of O){i.out=true;L.push(i);if(mFree(h))break}for(const i of L)i.out=false;if(L.length)mSink(dia.ink,L)};
const mGo=(i,f)=>{const o=mBounds(i).slice();i.out=true;mRedraw(o);i.out=false;if(i.k==='t'){i.y=f.y;i.sd=f.s;i.gl=[];i.mv=1;mSet(i,i.s);i.mv=0;return}
  const d=mOver(o,f);i.D=i.D.map(P=>P&&mSh(P,d));i.sh=[(i.sh?.[0]||0)+d[0],(i.sh?.[1]||0)+d[1]];i.b=null;if(!calm)i.B.forEach((B,s)=>{const t=mg.T+.05+min(.8,s*.05);for(let p=0;p<B.length;p++)B[p]=max(B[p],t);i.bt=max(i.bt,t)});mRedraw(mBounds(i))};
const mApart=now=>{if(!mg.ck||now-(mg.ckAt||0)<90)return;mg.ckAt=now;mg.ck=false;const L=mg.it.filter(i=>!i.out&&!mSunk(i)).map(i=>[i,mRects(i),mBounds(i)]);
  for(let x=0;x<L.length;x++)for(let y=x+1;y<L.length;y++){const[a,A,p]=L[x],[b,B,q]=L[y];if(!(p[0]<q[2]&&p[2]>q[0]&&p[1]<q[3]&&p[3]>q[1])||!mTouch(A,B))continue;const ma=a.who===dia.ink,mb=b.who===dia.ink,m=ma===mb?a.n>b.n?a:b:ma?b:a;
    if(ma&&mb&&m.k==='h')continue;                                       // 自己在自己的字上画，是故意的
    const h=mBounds(m),z=h[3]-h[1];m.out=true;const f=ma&&mb?mFree(z,false,1-mPage(m)):mSpot(z);m.out=false;mg.ck=true;
    if(f)mGo(m,f);else{mMake(z);if(!(ma&&mb)&&m.k==='t'){mg.it=mg.it.filter(i=>i!==m);mRedraw(h);if(m.id&&m.id!=='x'){const l=dia.lines.find(l=>l.id===m.id);if(l)mg.q.unshift(l)}else mg.hold=true}}
    return}};
/* ── 我写的 ── */
const mType=s=>{let i=mMine('t');if(!s){if(i){mg.it=mg.it.filter(q=>q!==i);mRedraw(mBounds(i))}return}mg.hov=null;if(!i){if(mMine('h'))mHandEnd();const at=mg.side??mOther(true);let f=mFree(MZ*ML*2,false,at)||mFree(MZ*ML,false,at);if(!f){mMake(MZ*ML*4);const o=mg.sink[dia.ink]?.L[0],b=o&&mBounds(o);f=b?{s:mPage(o),y:max(MT,b[1])+MZ}:{s:at??0,y:MT+MZ}}i=mNew(dia.ink,'t',{y:f.y,sd:f.s})}i.last=performance.now();mSet(i,s);i.full=!mFit(i)};
const mHandEnd=()=>{const h=mMine('h');if(!h)return;mg.pen=null;h.done=true;h.cs=h.D.length;const s=h.en.join('.');if(!s){mg.it=mg.it.filter(i=>i!==h);return}mg.sentAt=0;tell({t:'ink',s,done:true})};
const mSend=(h,now)=>{if(now-mg.sentAt<130||!h.dirty)return;mg.sentAt=now;h.dirty=false;const f=max(0,(h.ok||0)-1);let s='',n=0;for(let i=f;i<h.D.length;i++){const e=h.en[i]??mEnc(h.raw);if(s.length+e.length>1150)break;s+=(n?'.':'')+e;n++}if(f+n<h.D.length)h.dirty=true;h.ok=min(f+n,h.en.length);tell({t:'ink',s,from:f,count:f+n<h.D.length?f+n:h.D.length,done:false})};
const mUndo=()=>{const h=mMine('h');if(!h||mg.pen)return false;const b=mBounds(h);h.D.pop();h.en.pop();h.cs=h.D.length;h.b=null;h.ok=min(h.ok||0,max(0,h.en.length-1));h.last=performance.now();h.dirty=true;mRedraw(b);if(!h.D.length){mg.it=mg.it.filter(i=>i!==h);tell({t:'ink',s:'',from:0,count:0,done:false})}return true};
const mWd=(e,v,w)=>e.pointerType==='pen'&&e.pressure>0?3.4+10*e.pressure:mix(w??7,mix(11,5.4,clamp(v/3.6)),.22);
const mDown=(x,y,e)=>{if(dia.mine||dia.comp)dDone();let h=mMine('h');if(h&&h.en.reduce((a,s)=>a+s.length+1,0)>8600){mHandEnd();h=null}h??=mNew(dia.ink,'h',{en:[]});const w=e.pointerType==='pen'&&e.pressure>0?mWd(e,0):4.6;h.raw=[[x,y,w]];h.D.push([h.raw[0]]);h.cs=h.D.length;h.b=null;h.last=performance.now();h.dirty=true;mg.pen={id:e.pointerId,x,y,w,t:e.timeStamp,h,l:0,has:0};mg.hov=[x,y,1]};
const mTail=(P,end)=>{const h=P.h,R=h.raw,n=R.length,D=h.D[h.D.length-1],from=D.length;const seg=k=>{const a=R[max(0,k-1)],b=R[k],c=R[k+1],d=R[min(n-1,k+2)],m=max(1,ceil(hypot(c[0]-b[0],c[1]-b[1])/6));for(let i=1;i<=m;i++){const t=i/m;D.push([mCat(a[0],b[0],c[0],d[0],t),mCat(a[1],b[1],c[1],d[1],t),mix(b[2],c[2],t)])}};while(P.has<n-(end?1:2)){seg(P.has);P.has++}if(D.length>from){mPut(g=>mLine(g,D,from,D.length-1,MCH[h.who]));const b=mBox([D.slice(from-1)]);mDirty(live,b);h.b=null;mg.ck=true}};
const mMove=(x,y,e)=>{const P=mg.pen;if(!P)return;const k=e.pointerType==='pen'?.8:.55,nx=mix(P.x,x,k),ny=mix(P.y,y,k),d=hypot(nx-P.x,ny-P.y);if(d<2.2)return;const v=d/max(1,e.timeStamp-P.t);P.w=mWd(e,v,P.w);P.x=nx;P.y=ny;P.t=e.timeStamp;P.l+=d;P.v=v;P.h.raw.push([nx,ny,P.w]);P.h.last=performance.now();P.h.dirty=true;mg.hov=[nx,ny,1];mTail(P);if(P.l>2300){mUp(e);mDown(nx,ny,e)}};
const mUp=e=>{const P=mg.pen;if(!P)return;mg.pen=null;const h=P.h,R=h.raw;if(R.length>1&&P.v>.5)R[R.length-1][2]*=.5;if(R.length<2){R[0][2]=7;R.push([R[0][0]+1.2,R[0][1]+.8,7])}mTail(P,true);h.en.push(mEnc(R));h.last=performance.now();h.dirty=true};
/* ── TA 写的：实时跟着写，或者一句一句从纸里浮出来 ── */
/* 纸上那一块已经有字了，就整个挪到空的地方；放不下返回 null */
const mSh=(D,d)=>d&&(d[0]||d[1])?D.map(([x,y,w])=>[x+d[0],y+d[1],w]):D,mShift=(D,below)=>{const b=mBox(D),R=mRects({k:'h',D});if(!mg.it.some(i=>!i.out&&mTouch(R,mRects(i))))return[0,0];const f=mSpot(b[3]-b[1],below);return f&&mOver(b,f)};
/* 已经写好、还没沉的字：重新翻开书时原样在纸上 */
const mShow=l=>{if(l.hand){const D=handOf(l).D,d=mShift(D);if(!d)return false;const i=mNew(l.ink,'h',{D:D.map(P=>mSh(P,d)),id:l.id,done:true});i.cs=i.D.length}else{const f=mFree(mWrap(l.text,MZ).length*MZ*ML);if(!f)return false;const i=mNew(l.ink,'t',{y:f.y,sd:f.s,id:l.id,done:true,old:1});mSet(i,l.text)}return true};
const mTheirText=s=>{let i=mTheir('t');if(!s){mg.hold=false;if(i)i.gone=performance.now();return}if(!mg.on)return;if(!i){const f=mSpot(mWrap(s,MZ).length*MZ*ML);if(!f){mg.hold=true;mMake(mWrap(s,MZ).length*MZ*ML);return}mg.hold=false;i=mNew(dia.ink==='a'?'b':'a','t',{y:f.y,sd:f.s,live:true})}i.gone=0;mSet(i,s);if(!mFit(i))mMake(i.lines*MZ*ML)};
const mTheirHand=(f,c,s)=>{let i=mTheir('h');if(!c){if(i)i.gone=performance.now();return}if(!mg.on)return;if(!i){i=mNew(dia.ink==='a'?'b':'a','h',{live:true})}i.gone=0;if(s){const N=s.split('.').map(e=>mDense(mDec(e)));i.sh??=mShift(N)||[0,0];N.forEach((D,j)=>{i.D[f+j]=mSh(D,i.sh)})}i.b=null;if(i.D.length>c){const b=mBox(i.D);i.D.length=c;i.b=null;i.B.length=min(i.B.length,c);if(i.cs>=c){i.cs=c;i.cd=0;mRedraw(b)}}i.open=c-1;mg.ck=true};
const mBind=l=>{mg.hold=false;const i=mTheir(l.hand?'h':'t');if(!i)return false;i.id=l.id;i.live=false;i.open=-1;if(l.hand){const D=handOf(l).D.map(P=>mSh(P,i.sh));for(let s=0;s<D.length;s++)if(!i.D[s]||s>=i.cs)i.D[s]=D[s];i.D.length=D.length;i.b=null}else mSet(i,l.text);return true};
const mNext=()=>{const l=mg.q[0];if(mg.it.some(i=>i.who!==dia.ink&&!mWritten(i)))return;if(l.hand){const D=handOf(l).D,d=mShift(D,true);if(!d)return;mg.q.shift();mNew(l.ink,'h',{D:D.map(P=>mSh(P,d)),id:l.id,slow:1})}else{const z=mWrap(l.text,MZ).length*MZ*ML,f=mSpot(z,true)||mSpot(z);if(!f){if(!mg.it.some(i=>i.who!==dia.ink&&!i.out))mMake(z);return}mg.q.shift();mSet(mNew(l.ink,'t',{y:f.y,sd:f.s,id:l.id,slow:1}),l.text)}dSeen(l.id)};
/* TA 手写的：收到多少就落多少墨，每一点记着自己什么时候开始透。实时的顺着笔迹往前走；整幅的有先有后地一起浮上来 */
const mWrite=i=>{if(i.k!=='h'||i.who===dia.ink)return;let n=700;while(n>0&&i.cs<i.D.length){const D=i.D[i.cs];if(!D)break;const s=i.cs,a=floor(i.cd),b=min(D.length-1,a+n);const B=i.B[s]??=[];if(i.slow&&i.t0===undefined)i.t0=mg.T+.1;
    if(b>a||a===0){const st=i.slow?(B.t??=i.t0+min(2.8,.4+.10*i.D.length)*(.62*s/i.D.length+.38*Math.random())):max(i.bt,mg.T);for(let p=B.length;p<=b;p++)B[p]=calm?OLD:i.slow?st+p*.0022:p?max(mg.T,B[p-1])+hypot(D[p][0]-D[p-1][0],D[p][1]-D[p-1][1])/1500:st;
      if(!calm){i.bt=max(i.bt,B[b]);for(let p=a;p<=b;p++)mBorn(i.who,D[p][0]-7,D[p][1]-7,D[p][0]+7,D[p][1]+7,B[p],1)}mPut(g=>mLine(g,D,a+1,b,MCH[i.who]));mDirty(live,mBox([D.slice(a,b+1)]))}
    n-=b-a+1;i.cd=b;mTip[i.who]=[D[b][0],D[b][1],performance.now()];if(b>=D.length-1){if(i.cs===i.open)break;i.cs++;i.cd=0}}};
const mSink=(k,L)=>{if(mg.sink[k])return;const b=[1e9,1e9,-1e9,-1e9];for(const i of L){const q=mBounds(i);b[0]=min(b[0],q[0]);b[1]=min(b[1],q[1]);b[2]=max(b[2],q[2]);b[3]=max(b[3],q[3])}mg.sink[k]={L,b,t:0};drk.g.globalCompositeOperation='lighten';for(const i of L)mAll(drk.g,i,true);drk.g.globalCompositeOperation='source-over';mDirty(drk,b);(k==='a'?mgU.mBa:mgU.mBb).value.set(b[0]/SPX,b[1]/BPY,b[2]/SPX,b[3]/BPY)};
const simMagic=(dt,t,now)=>{mg.T+=dt;mgU.mNow.value=mg.T;const on=dia.st===3&&!dia.fl&&dia.sp===magSp();if(mg.on&&!on&&dia.st===3){dDone();mg.q=[];mReset()}if(on&&!mg.on){const L=dia.lines.filter(l=>!l.read&&(l.mine?mPair():seenSet().has(l.id))).slice(-8);mg.q=[...L.filter(l=>!mShow(l)&&!l.mine),...dNews()];mRedraw(ALL)}const op=on&&!mg.on;mg.on=on;mgU.mOn.value=dia.fl?0:1;if(op&&dia.ta)mTheirText(dia.ta);if(!on){mFlush(live);mFlush(drk);simInkSmoke(dt);return}
  const h=mMine('h');if(h){mSend(h,now);if(!mg.pen&&now-h.last>IDLE)mHandEnd()}
  const y=mMine('t');if(y&&dia.cs==null&&(now-y.last>IDLE||y.full))dDone();
  if(mg.hold&&dia.ta&&!mTheir('t'))mTheirText(dia.ta);
  if(mg.q.length)mNext();const full=mg.q.length>0;
  let all=true;const their=[],go={a:[],b:[]},here=document.hasFocus();
  for(const i of mg.it){if(i.out)continue;mWrite(i);const mine=i.who===dia.ink;if(i.gone&&!i.id&&now-i.gone>1600){i.id='x';i.rd=1}if(!mWritten(i)){i.wt=0;if(!mine&&(i.id||i.live))all=false;continue}i.wt=(i.wt||0)+(here?min(dt,.1):0);
    // 我的：TA 看过了才沉。TA 的：写完以后，我在看的时间够读一遍，就算看过，两边一起沉
    if(mine){if(i.done&&(mPair()?i.rd:i.wt>.26))go[i.who].push(i)}
    else if(i.rd)go[i.who].push(i);else if(i.id){their.push(i);if(i.wt<min(16,4+(i.k==='h'?i.D.length*.35:i.gl.length*.2)))all=false}else all=false}
  // 还有没写出来的就再等等，看完的几句一起沉；纸上放不下时先沉掉这些腾地方
  if(all&&their.length&&(!full||their.every(i=>i.wt>4))){for(const i of their)i.rd=1;tell({t:'read',ids:their.map(i=>i.id)})}
  // 写得太满，没地方再写：最早的一句先收进前面的旧页，TA 那边照样看得到
  const my=mg.it.filter(i=>i.who===dia.ink&&i.done&&!i.out);if(my.length>1&&!go[dia.ink].length&&!mg.sink[dia.ink]&&mWritten(my[0])&&mFree(MZ*ML)===null)go[dia.ink].push(my[0]);
  for(const k in go)if(go[k].length)mSink(k,go[k]);
  for(const k of['a','b']){const s=mg.sink[k],u=k==='a'?mgU.mPa:mgU.mPb;if(!s)continue;u.value=max(.0001,s.t);if(!s.on){if(!drk.d.size){s.on=1;for(const i of s.L)i.out=true;mRedraw(s.b)}continue}s.t+=dt/(calm?.6:SINK);u.value=max(.0001,s.t);if(s.t>=1.02){mg.it=mg.it.filter(i=>!s.L.includes(i));mg.sink[k]=null;u.value=0;if(k==='a')mSmk.pa=0;else mSmk.pb=0;mClear(drk,k,s.b)}}
  // 手机一次只看一页：谁在写，就看哪一页
  if(oneP()&&!mg.pen){const c=mMine('t')||!mMine()&&mg.it.find(i=>i.who!==dia.ink&&!i.out&&!mWritten(i)),p=c&&mTip[c.who];if(p&&now-p[2]<400)dia.sd=p[0]>=BPX?1:0}
  mApart(now);mFlush(live);mFlush(drk);simInkSmoke(dt)};
const mWarm=()=>{if(mg.warm)return;mg.warm=1;renderer.initTexture(live.tex);renderer.initTexture(drk.tex);renderer.initTexture(mBt.t);smkClear();smkStep();smkClear();mSmk.warm=6};
/* 我的笔该停在哪：鼠标在纸上就跟着鼠标，打字就跟着字 */
const mNib=()=>{const i=mMine('t');if(i&&i.end)return[i.end[0]+10,i.end[1]];if((mg.sink.a||mg.sink.b)&&mg.nib!==undefined)return mg.nib;const f=mFree(MZ*ML,true,mg.side);return mg.nib=f&&[MX(f.s),f.y]};   // 字正在散，笔先别动
const mAt=(x,y,out)=>onPage(MG+(x>=BPX?1:0),x>=BPX?x-BPX:x,y,out);
