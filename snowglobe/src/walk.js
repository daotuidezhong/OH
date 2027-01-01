/* ───────── 在水晶球里走路：院子和屋里连成一片，碰到房门门就开 ───────── */
/* 坐标除注明外都是小屋坐标；院子的碰撞来自实际模型：把离地 3.5 厘米到头顶之间的东西拍成一张俯视占地图，再算出每一点到最近障碍的距离 */
const EYE=.235,WR=1.745,BR=.030,HS=HOUSE.s,wx_=x=>x*HS+HOUSE.x,wz_=z=>z*HS+HOUSE.z,lx_=x=>(x-HOUSE.x)/HS,lz_=z=>(z-HOUSE.z)/HS;
// 飘窗：墙和窗帘以内能站人的范围 [左, 右, 最靠窗]
const BAY=[-.452,-.088,.514],inBay=q=>q.z>=.34&&q.z<.585&&q.x>-.48&&q.x<-.06;
// 厨房：门洞那一截（z 到 -.412）也算
const inKit=q=>q.z<=-.37&&q.z>-.78&&q.x>-.145&&q.x<.415,inRoom=q=>q.z<.40&&q.z>-.37&&abs(q.x)<.60||inBay(q)||inKit(q);
// 厨房的墙和门洞：门洞里只能顺着走，走不进墙
const KDL=KT.dx0+.034,KDR=KT.dx1-.034;
const kitWall=(q,x0,z0)=>{if(q.z>-.442){const o=max(KDL-q.x,q.x-KDR);if(o>0){if(o<.022||z0<-.28&&z0>-.442)q.x=clamp(q.x,KDL,KDR);else q.z=z0>-.36?-.28:-.442}}else{q.x=clamp(q.x,KT.x0+.03,KT.x1-.03);q.z=max(q.z,KT.z0+.03)}};
// 脚下的高度：雪地、两级台阶、门廊、屋里地板
const floorY=(x,z)=>{if(inRoom({x,z}))return FY;const g=(gh(wx_(x),wz_(z))-G0)/HS;return max(g,x>.02&&x<.64&&z>=.38&&z<.685?.06:abs(x-.2)<.132&&z>=.68&&z<.766?.049:abs(x-.2)<.158&&z>=.75&&z<.832?.025:g)};
const SDN=512,SD=(()=>{
  const n=SDN,N=n*2,fl=new Uint16Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)fl[j*n+i]=T.DataUtils.toHalfFloat(G0+HS*floorY(lx_((i+.5)/n*4-2),lz_((j+.5)/n*4-2)));
  const fT=new T.DataTexture(fl,n,n,T.RedFormat,T.HalfFloatType);fT.needsUpdate=true;
  // 竖直的面从正下方看没有面积，所以斜着错开拍两次
  const sh={value:new T.Vector2()},m=new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{h:{value:fT},sh},vertexShader:`varying vec3 w;uniform vec2 sh;void main(){vec4 q=vec4(position,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
   q=modelMatrix*q;w=q.xyz;q.xz+=sh*(q.y-(${G0.toFixed(3)}+.16));gl_Position=vec4(q.x/2.,q.z/2.,0.,1.);}`,fragmentShader:'varying vec3 w;uniform sampler2D h;void main(){float y=w.y-texture2D(h,(w.xz+2.)/4.).r;if(y<.041||y>.325)discard;gl_FragColor=vec4(1.);}'});
  const rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false}),s2=new T.Scene(),cam=new T.Camera(),px=new Uint8Array(N*N*4),hid=[];s2.overrideMaterial=m;
  globe.traverse(o=>{if((o===groundM||o===pondM||o===door||o===sled||drops.includes(o)||pengs.includes(o)||o.isPoints||o.isLine||o.isSprite)&&o.visible){o.visible=false;hid.push(o)}});
  const fc=[];globe.traverse(o=>{if(o.frustumCulled){o.frustumCulled=false;fc.push(o)}});
  const py=globe.position.y,cc=new T.Color(),ca=renderer.getClearAlpha(),se=renderer.shadowMap.enabled,ac=renderer.autoClear;renderer.getClearColor(cc);globe.position.y=0;s2.add(globe);
  renderer.shadowMap.enabled=false;renderer.autoClear=false;renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();
  for(const s of[1,-1]){sh.value.set(.04,.04*s);renderer.render(s2,cam)}
  renderer.readRenderTargetPixels(rt,0,0,N,N,px);renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);renderer.autoClear=ac;renderer.shadowMap.enabled=se;globe.position.y=py;pivot.add(globe);
  for(const o of hid)o.visible=true;for(const o of fc)o.frustumCulled=true;rt.dispose();m.dispose();fT.dispose();
  // 距离变换
  const D=new Float32Array(n*n).fill(1e6);for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(px[(j*N+i)*4])D[(j>>1)*n+(i>>1)]=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)/n*4-2-POND[0],z=(j+.5)/n*4-2-POND[1];if(hypot(x,z)<POND[2]*(.98+.05*sin(atan2(z,x)*3)))D[j*n+i]=0}
  const f=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1);
  for(const[a,b]of[[1,n],[n,1]])for(let k=0;k<n;k++){let c=0;for(let i=0;i<n;i++)f[i]=D[k*b+i*a];v[0]=0;z[0]=-1e9;z[1]=1e9;
    for(let q=1;q<n;q++){let s;do{const r=v[c];s=(f[q]+q*q-f[r]-r*r)/(2*(q-r))}while(s<=z[c]&&--c>=0);c++;v[c]=q;z[c]=s;z[c+1]=1e9}
    c=0;for(let q=0;q<n;q++){while(z[c+1]<q)c++;D[k*b+q*a]=(q-v[c])**2+f[v[c]]}}
  for(let i=0;i<n*n;i++)D[i]=sqrt(D[i])*4/n;return D})();
const occD=(x,z)=>{const u=clamp((x+2)/4*SDN-.5,0,SDN-1.01),v=clamp((z+2)/4*SDN-.5,0,SDN-1.01),i=u|0,j=v|0,f=u-i,g=v-j,o=j*SDN+i;return mix(mix(SD[o],SD[o+1],f),mix(SD[o+SDN],SD[o+SDN+1],f),g)}; // 球坐标
/* 院子里：离障碍不到一个肩宽就顺着表面滑开 */
const yardBump=(q,x0,z0)=>{let x=wx_(q.x),z=wz_(q.z);const e=.008;
  for(let n=0;n<4;n++){const d=occD(x,z);if(d<BR){const a=occD(x+e,z)-occD(x-e,z),b=occD(x,z+e)-occD(x,z-e),l=hypot(a,b);if(l<1e-5)break;x+=a/l*(BR-d+.0003);z+=b/l*(BR-d+.0003)}const r=hypot(x,z);if(r>WR){x*=WR/r;z*=WR/r}}
  if(occD(x,z)<BR*.72&&occD(wx_(x0),wz_(z0))>=occD(x,z)){q.x=x0;q.z=z0}else{q.x=lx_(x);q.z=lz_(z)}return q};
/* 门扇：两边都能推。doorA 大于 0 是向屋里开，小于 0 是向门廊开；转轴总在朝开的那一面，所以不会切进门框 */
const HGX=.1155,HGZ=.3875,DT=.034,DL=.172;
const hinge=()=>doorA<0?[HGX-DT*sin(doorA),HGZ+DT*(1-cos(doorA))]:[HGX,HGZ];
// 人碰到门扇就被挡住，同时记下是从哪一面碰的（1 门外，-1 屋里）
let touchD=0;const leafAt=q=>{const[hx,hz]=hinge(),c=cos(doorA),s=sin(doorA),dx=q.x-hx,dz=q.z-hz;return{hx,hz,c,s,u:dx*c-dz*s,w:dx*s+dz*c}};
const leafBump=q=>{const{hx,hz,c,s,u,w}=leafAt(q),hw=.024,cu=clamp(u,0,DL),cw=clamp(w,-.004,.052),a=u-cu,b=w-cw,l=hypot(a,b);if(l>=hw)return q;if(u>0&&u<DL+.01)touchD=w>.024?1:-1;
  let nu=u,nw=w;if(l>1e-6){nu=cu+a/l*hw;nw=cw+b/l*hw}else nw=w>.024?.052+hw:-.004-hw;q.x=hx+nu*c+nw*s;q.z=hz-nu*s+nw*c;return q};
/* 走一小段：屋里按家具占地，院子按占地图，门洞两边通用 */
const step1=(q,dx,dz,dt)=>{const n=max(1,ceil(hypot(dx,dz)/.007));for(let i=0;i<n;i++){const x0=q.x,z0=q.z;q.x+=dx/n;q.z+=dz/n;palBump(q);inRoom({x:x0,z:z0})?bump(q,dt/n):yardBump(q,x0,z0);leafBump(q)}return q};
const atDoor=q=>abs(q.x-.2)<.13&&q.z>.2&&q.z<.62;
/* 开门：从哪一面碰到门，门就朝另一面慢慢荡开；人走远了再关上 */
let doorOpen=false,doorV=0,doorDir=1;
const doorStep=dt=>{if(view!=='in'){doorOpen=false;touchD=0}else{const q=eye.clone().applyMatrix4(HI),dz=q.z-.4,d=hypot(q.x-.2,dz);
    // 自动走路时，快到门前就算碰到
    if(gl?.door&&!touchD&&!gl.thru){const{u,w}=leafAt(q);if(u>0&&u<DL&&(w>.024?w-.052:-.004-w)<.075){touchD=w>.024?1:-1;gl.thru=true}}
    if(touchD&&abs(doorA)<1){doorDir=touchD;doorOpen=true}else if(doorOpen)doorOpen=!!gl?.door&&d<.6||(dz>0?d<.46:d<.24)||hypot(q.x-HGX,q.z-HGZ)<.222;touchD=0}
  {const k=palDoor(dt);if(k){if(abs(doorA)<.02)doorDir=k;doorOpen=true}}
  // 先松一条缝，再慢慢荡开，快到头时自己减速
  const to=doorOpen?doorDir*(doorDir>0?1.480:1.440):0,a=to-doorA,g=Math.sign(a),vm=min(doorOpen?mix(.22,1.02,sstep(.015,.22,abs(doorA))):.80,sqrt(2*.62*abs(a))+.02)*g,k=(doorOpen?1.5:1.1)*dt;
  doorV+=clamp(vm-doorV,-k*(doorV>0?2:1),k*(doorV<0?2:1));const n=doorA+doorV*dt;if(palHit(n))doorV=0;else if((to-n)*g<=0){doorA=to;doorV=0}else doorA=n};
/* 寻路：在占地图上找一条绕开东西的路，再拉直 */
const GN=200,gw=i=>(i+.5)/GN*4-2,gi=x=>clamp(floor((x+2)/4*GN),0,GN-1);
const openAt=(x,z)=>hypot(x,z)<WR-.01&&occD(x,z)>BR*1.08;
const clearLine=(a,b)=>{const n=ceil(hypot(b[0]-a[0],b[1]-a[1])/.01);for(let i=1;i<n;i++)if(!openAt(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)))return false;return true};
const trail=(a,b)=>{const N=GN*GN,G=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[],s=gi(a[1])*GN+gi(a[0]),gx=gi(b[0]),gz=gi(b[1]),h=k=>hypot(k%GN-gx,(k/GN|0)-gz);
  const push=(k,p)=>{let i=H.length;H.push([p,k]);while(i&&H[(i-1)>>1][0]>H[i][0]){const j=(i-1)>>1;[H[i],H[j]]=[H[j],H[i]];i=j}},pop=()=>{const r=H[0],e=H.pop();if(H.length){H[0]=e;let i=0;for(;;){let j=i*2+1;if(j>=H.length)break;if(j+1<H.length&&H[j+1][0]<H[j][0])j++;if(H[j][0]>=H[i][0])break;[H[i],H[j]]=[H[j],H[i]];i=j}}return r[1]};
  G[s]=0;push(s,h(s));let best=s;while(H.length){const k=pop();if(done[k])continue;done[k]=1;if(h(k)<h(best))best=k;if(h(k)<1)break;const x=k%GN,z=k/GN|0;
    for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){const X=x+dx,Z=z+dz,o=Z*GN+X;if((!dx&&!dz)||X<0||Z<0||X>=GN||Z>=GN||done[o]||!openAt(gw(X),gw(Z)))continue;const g=G[k]+hypot(dx,dz)*(1+.5*clamp((.09-occD(gw(X),gw(Z)))/.06));if(g<G[o]){G[o]=g;from[o]=k;push(o,g+h(o))}}}
  const P=[];for(let k=best;k>=0;k=from[k])P.push([gw(k%GN),gw(k/GN|0)]);P.reverse();P[0]=a;if(openAt(...b)&&h(best)<2)P[P.length-1]=b;
  const Q=[P[0]];for(let i=0;i<P.length-1;){let j=P.length-1;while(j>i+1&&!clearLine(P[i],P[j]))j--;Q.push(P[j]);i=j}return Q};
