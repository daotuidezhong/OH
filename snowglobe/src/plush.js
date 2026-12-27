/* 猫的动作：坐着眨眼 → 抬爪低头舔几下 → 停下来看你一眼 → 再舔几下 → 放下。
   被摸：抬头喵一声（只有声音，嘴不动）→ 眼睛亮亮地眯着笑，脑袋往手心里来回蹭，尾巴尖一卷一卷，小爪子一下一下踩奶。眼睛一直睁着，是下眼皮往上弯的那种笑，中间自然地眨一下 */
const catA={uni:{},hu:{},c:2.2,head:new T.Group(),lid:{value:0},low:{value:0},dil:{value:0}},CMEOW=.38;catA.head.matrixAutoUpdate=false;room.add(catA.head);
const simCat=(dt,t)=>{const near=eye.distanceTo(HW(.292,.114,-.130))<.26*HOUSE.s;if(near&&!catA.near&&catA.c<3.4)catA.c=3.4;catA.near=near;const pw=catA.pt=(catA.pt||0)+((catA.pet?1:0)-(catA.pt||0))*(1-exp(-dt*4));catA.c=(catA.c+dt*(pw>.05&&catA.c<3.6?0:1))%17;const c=catA.c,on=(a,b,p,q)=>sstep(a,b,c)-sstep(p,q,c),up=on(4,5.15,14.3,15.6)*(1-pw),L=(on(5.0,5.5,9.7,10.0)+on(11.5,11.9,13.9,14.2))*(1-pw),look=on(9.8,10.3,11.2,11.6)*(1-pw),ph=(c/.66)%1,st=L*sin(PI*clamp((ph-.10)/.62))**.8,nod=L*cos((ph-.10)*PI*2);
  // T_：摸了多久；mw：喵；en：蹭着享受
  const T_=catA.T=catA.pet?(catA.T||0)+dt:pw>.02?(catA.T||0)+dt:0,en=pw*sstep(1.0,1.6,T_),e1=T_-1.0,nz=sin(e1*2.35),n2=sin(e1*4.7+.6),wink=en*max(0,1-abs(e1-1.75)/.15);
  const kn=en*max(0,sin(e1*4.4))*.17,hi=max(0,1-abs(((t+1.3)%5.3)-.16)/.16);
  catA.uni.cA.value.set(-1.02*up-.035*nod*up-kn*.55,-1.47*up+.06*nod*up-kn*1.6,-.27*up,0);
  catA.uni.cT.value.set(.0016*sin(t*.9)+.0050*en*sin(e1*2.1),.0012*hi+.0110*en*(.55+.45*sin(e1*2.1+1.2)),.0040*en*sin(e1*2.1+.8));
  const hd=catA.hu.hd.value;hd.y=.10*en+.20*en*sstep(.3,.9,nz)+.16*max(0,1-abs(((t+.4)%3.7)-.09)/.09)*(1-en);
  const face=catA.pet?clamp(near2(atan2(pl.D.x,pl.D.z)+.42+.16),-.5,.5):catA.fc||0;catA.fc=face;
  const bow=up*(1-look),rx_=.36*bow+.085*nod+.012*sin(t*1.1)*(1-pw)-pw*(.10+en*(.05+.075*n2)),ry=-.13*bow+.22*look+(1-up)*(1-pw)*.16*sin(t*.37)*sstep(.2,.9,abs(sin(t*.21)))+pw*(face*.85+.13*en*sin(e1*2.35+.9)),rz=.10*bow-.12*look-.235*en*nz;
  // 蹭：脑袋跟着往上顶、往手心里送一点
  const hx=-.0016*en*nz,hy=.0012*en*(1+n2),hz=.0018*en*(.6+.4*n2);
  catA.head.matrix.copy(catA.piv).multiply(mat4(hx/.0705,hy/.0705,hz/.0705,rx_,ry,rz)).multiply(catA.pivI);catA.head.matrixWorldNeedsUpdate=true;
  const bl=(p,o)=>max(0,1-abs(((t+o)%p)-.13)/.13);catA.lid.value=max(.95*wink,.93*L+.55*bow*(1-L),bl(4.3,0)*(1-pw),look*on(10.5,10.7,10.9,11.1));catA.low.value=en*(.72+.24*max(0,n2));catA.dil.value=pw;M.kLidU.color.copy(lidA).lerp(lidB,sstep(.45,.9,catA.lid.value));
  const e=max(st,.42*look*on(9.9,10.1,10.7,10.85));catA.tongue.visible=e>.03;if(e>.03){catA.tongue.matrix.copy(catA.tM).multiply(mat4(0,0,0,.42-.62*st,0,0,1.08,1,.30+1.05*e));catA.tongue.matrixWorldNeedsUpdate=true}};
const J=new Batch(), SEAT=.0735, TX=-.0035;                                       // 坐垫高度、玩偶居中位置
Object.assign(M,{scarfR:S(0xffffff,1),kLine:S(0x2a1710,.7),kNose:S(0xd98878,.42,{envMapIntensity:1.4}),kWhis:S(0xfffaf0,.45),kThread:S(0x151213,.62,{envMapIntensity:1.5}),kCord:fab(0x7b4029,{pat:'velvet',f:1.6,sheen:.7}),kSeam:S(0x4a2415,.9),
  kEye:new T.MeshPhysicalMaterial({roughness:.08,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:2.2,map:tex(256,256,(g,w)=>{g.fillStyle='#2a1a10';g.fillRect(0,0,w,w);const r=g.createRadialGradient(128,128,18,128,128,112);r.addColorStop(0,'#b9bd7a');r.addColorStop(.45,'#93a06a');r.addColorStop(.86,'#6d7c50');r.addColorStop(1,'#26301f');g.fillStyle=r;g.beginPath();g.arc(128,128,112,0,7);g.fill();for(let i=0;i<190;i++){const a=rnd(PI*2),q=rnd(24,50),e=rnd(70,108);g.strokeStyle=i%2?'rgba(226,226,160,.24)':'rgba(48,62,34,.24)';g.lineWidth=rnd(.8,2.2);g.beginPath();g.moveTo(128+cos(a)*q,128+sin(a)*q);g.lineTo(128+cos(a+.05)*e,128+sin(a+.05)*e);g.stroke()}g.fillStyle='#060505';g.beginPath();g.ellipse(128,128,20,76,0,0,7);g.fill()})})});
M.kLidU=S(0x2a1710,.8);const lidA=M.kLidU.color.clone(),lidB=new T.Color(0xb98352);
// 眼皮：盖在眼珠上半部，跟着 lid 合上
M.kEye.onBeforeCompile=s=>{Object.assign(s.uniforms,{lid:catA.lid,low:catA.low,dil:catA.dil});s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float lid,low,dil;float lk;').replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 e=vMapUv-.5;diffuseColor.rgb=mix(vec3(.010,.008,.008),diffuseColor.rgb,smoothstep(.90,1.05,length(e/vec2(mix(.078,.325,dil),mix(.297,.345,dil)))));float y=mix(.44,-.27,lid)-e.x*e.x*mix(.2,-.55,lid);lk=smoothstep(y-.012,y+.012,e.y);vec3 c=mix(vec3(.68,.38,.17),vec3(.60,.33,.14),clamp((e.y-y)*2.,0.,1.));c*=.80+.40*fract(sin(floor(e.x*210.+e.y*60.)*12.9)*437.5);c*=.10+.90*smoothstep(.0,.05,e.y-y);float yl=mix(-.42,-.13,low)-e.x*e.x*1.15*low,l2=smoothstep(yl+.012,yl-.012,e.y);c=mix(c,vec3(.74,.47,.27)*(.80+.40*fract(sin(floor(e.x*210.+e.y*60.)*12.9)*437.5))*(.12+.88*smoothstep(0.,.045,yl-e.y)),l2);lk=max(lk,l2);diffuseColor.rgb=mix(diffuseColor.rgb,c,lk);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,lk);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-lk;')};
/* ───────── 端坐的橘猫：绿眼睛、浅色口鼻、淡虎斑，系红色绒围巾 ───────── */
{
  const S0=.0705,CM=mat4(.292,FY+.0184,-.130,0,-.42,0,S0),HMx=CM.clone().multiply(mat4(0,.552,.066,.05,-.16,.045)).multiply(mat4(0,-.60,-.05));
  // 舔毛用的骨架：抬起的是左前爪（x<0 那条），肩和肘各一个转轴；脑袋整个绕脖子转
  const rP=(x,y,z)=>V(x,y,z).applyMatrix4(CM),rD=(x,y,z)=>V(x,y,z).transformDirection(CM);
  Object.assign(catA.uni,{cA:{value:new T.Vector4()},cS:{value:rP(-.058,.352,.020)},cE:{value:rP(-.060,.236,.066)},cX:{value:rD(1,0,0)},cZ:{value:rD(0,0,1)},cT:{value:new T.Vector4()}});catA.piv=CM.clone().multiply(mat4(0,.575,.030));catA.pivI=catA.piv.clone().invert();
  const org=LC('#d08d50'),lite=LC('#e6b27a'),str=LC('#96521f'),crm=LC('#f8e4cc'),pnk=LC('#e6a690');
  const fg=Blob3(),b=Blob3();b.el([0,.165,-.175],[.165,.165,.190],.06);b.tube([[0,.21,-.15],[0,.36,-.055],[0,.47,.006]],[.166,.142,.116],.07);b.el([0,.375,.045],[.108,.140,.090],.05);b.tube([[0,.47,.012],[0,.585,.045]],[.102,.086],.05);
  for(const s of[-1,1]){b.el([s*.112,.140,-.085],[.068,.125,.135],.035,[.25,0,s*-.06]);b.tube([[s*.128,.034,-.09],[s*.130,.030,.045]],[.034,.029],.025);for(let i=0;i<3;i++)b.el([s*.130+(i-1)*.0185,.022,.072],[.0118,.0165,.020],.008);
    const q=s<0?fg:b;q.tube([[s*.058,.375,.030],[s*.060,.245,.072],[s*.056,.130,.092],[s*.054,.055,.104]],[.062,.046,.034,.032],.035);q.el([s*.054,.030,.128],[.036,.029,.046],.02);for(let i=0;i<4;i++)q.el([s*.054+(i-1.5)*.0172,.0215,.160-abs(i-1.5)*.0045],[.0112,.0185,.0215],.007)}
  const tail=b.tube([[0,.06,-.33],[.085,.040,-.372],[.175,.035,-.330],[.228,.034,-.235],[.238,.033,-.120],[.224,.032,-.010],[.196,.031,.075]],[.044,.040,.037,.035,.033,.030,.021],.03);
  const bodyC=(x,y,z,n)=>{const w=(fbm(x*7+3,y*7+z*5+2)-.5)*2.6;let c=mixC(org,lite,.55*sstep(.2,-.8,n[1])+.35*(fbm(x*9+1,z*9+y*4+7)-.3)),m=0,l=1;const ax=abs(x),leg=z>.045&&y<.27,tl=tail(x,y,z)<.012&&(ax>.15||z<-.30);
    if(tl){const p=atan2(x-.03,-(z+.12))*3.1;m=.62*sstep(.25,.85,sin(p*5.2+w*.5));l=1.15}
    else if(leg){m=.55*sstep(.30,.9,sin(y*58+ax*10+w))*sstep(.055,.11,y);c=mixC(c,crm,.40*sstep(.09,.02,y)+.30*sstep(.045,.02,ax));l=mix(.42,.8,sstep(.05,.22,y))}
    else{m=.58*sstep(.28,.92,sin((z*.95-y*.62)*46+w*1.5+ax*7))*sstep(-.2,.35,1-abs(n[2])*.6);const ch=sstep(.10,.02,ax)*sstep(.0,.6,n[2]);m*=1-ch;c=mixC(c,mixC(lite,crm,.45),.62*ch);if(y<.05)l=.45;else l=1+.35*ch;if(n[1]>.2&&ax<.03)m=max(m,.45)}
    return[...mixC(c,str,m),l]};
  // 要抬的那条前腿单独一张网格，上端埋在胸口里，抬起来时不会扯到后脚
  const wt=(g,f)=>{const p=g.attributes.position,w=new Float32Array(p.count*2);if(f)for(let i=0;i<p.count;i++){const y=p.getY(i);w[i*2]=sstep(.410,.290,y);w[i*2+1]=sstep(.290,.185,y)*(1-.20*sstep(.105,.045,y))}else for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(tail(x,y,z)<.007){const t=clamp((atan2(z+.13,x-.03)+1.75)/2.55);w[i*2]=-t}}g.setAttribute('aw',new T.BufferAttribute(w,2));return g},bg=T.mergeGeometries([wt(b.mesh([-.24,-.012,-.44],[.29,.72,.20],.0100,bodyC)),wt(fg.mesh([-.135,-.012,-.050],[.018,.455,.200],.0076,bodyC),1)]);
  furry('猫',bg,CM,{len:.0019,den:3300,n:18,comb:1.05,dark:.52,pose:{key:'cat',shadow:1,uni:catA.uni,head:`attribute vec2 aw;uniform vec4 cA,cT;uniform vec3 cS,cE,cX,cZ;vec3 rx(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}`,run:'if(aw.x>0.){float a=cA.y*aw.y;oP=cE+rx(oP-cE,cX,a);oN=rx(oN,cX,a);a=cA.x*aw.x;oP=cS+rx(oP-cS,cX,a);oN=rx(oN,cX,a);a=cA.z*aw.x;oP=cS+rx(oP-cS,cZ,a);oN=rx(oN,cZ,a);}else if(aw.x<0.){float t=-aw.x;t=t*t*t;oP+=cX*cT.x*t+cZ*cT.z*t;oP.y+=cT.y*t*t;}'}});
  // 头：单独一张更细的网格，藏在围巾里的脖子处相接
  const h=Blob3();h.el([0,.716,.066],[.126,.100,.112],.03);h.el([0,.744,.095],[.096,.066,.078],.04);h.tube([[0,.62,.045],[0,.685,.06]],[.078,.092],.04);
  for(const s of[-1,1]){h.el([s*.064,.682,.090],[.062,.050,.062],.035);h.el([s*.0215,.6660,.176],[.0305,.0245,.0290],.018);h.el([s*.045,.758,.128],[.034,.022,.034],.03)}
  h.tube([[0,.752,.142],[0,.716,.176],[0,.694,.196]],[.030,.0225,.0165],.022);h.el([0,.6440,.168],[.0225,.0165,.0240],.014);
  const inn=[];for(const s of[-1,1]){h.tube([[s*.066,.770,.050],[s*.086,.832,.045],[s*.104,.876,.040],[s*.115,.908,.035]],[.050,.0380,.0215,.0050],.024);inn.push(h.tube([[s*.075,.792,.102],[s*.092,.838,.086],[s*.106,.876,.064],[s*.113,.896,.052]],[.0360,.0280,.0150,.0045],.010,true))}
  for(const s of[-1,1])h.el([s*.0465,.7235,.187],[.0268,.0182,.0230],.010,[0,s*.30,s*.16],true);
  const headC=(x,y,z,n)=>{const ax=abs(x),w=(fbm(x*14+3,y*14+2)-.5);let c=mixC(org,lite,.4*fbm(x*12+2,y*12+z*6)),m=0,l=.62;
    if(inn.some(f=>f(x,y,z)<.0035)&&y>.772&&n[2]>-.1)return[...mixC(pnk,crm,.35*sstep(.80,.84,y)*0+.25*sstep(.05,.0,abs(ax-.066))),.55];
    if(y>.755&&y<.835&&z>.0){const q=ax-.010*sin((y-.75)*30);m=.72*max(sstep(.0060,.0015,abs(q-.0135)),sstep(.0062,.0015,abs(q-.0340)),.7*sstep(.0060,.0015,abs(q-.0550)))*sstep(.752,.775,y)}
    if(y<=.79&&z<.03||y>.79&&z<.02)m=max(m,.45*sstep(.3,.9,sin(z*85+w*6)));
    if(ax>.058&&y<.735&&z>.02)m=max(m,.62*sstep(.45,.95,sin((y+(.12-z)*.34)*150+w*4))*sstep(.056,.072,ax));
    const mz=sstep(.045,.012,hypot(ax*.72,(y-.660)*.9))*sstep(.12,.155,z),ey=sstep(.044,.028,hypot(ax-.0465,(y-.7235)*1.25))*sstep(.10,.14,z);c=mixC(c,crm,.92*mz);c=mixC(c,crm,.62*ey);if(y<.655){c=mixC(c,crm,.75);l=.3};m*=1-max(mz,ey*.8);
    if(z>.12)l=mix(.26,.6,sstep(.03,.09,ax));if(y>.80)l=.42;if(ax>.075&&y<.70)l=1.15;l*=mix(.22,1,sstep(.024,.040,hypot(ax-.0465,(y-.7235)*1.3)))*(z>.08?1:0)+(z>.08?0:1);const br=sstep(.016,.006,ax)*sstep(.690,.705,y)*sstep(.752,.735,y)*sstep(.15,.17,z);c=mixC(c,mixC(org,str,.35),br*.55);return[...mixC(c,str,m),l]};
  // 耳朵能往两边撇一点
  const HP=(x,y,z)=>V(x,y,z).applyMatrix4(HMx),HD=(x,y,z)=>V(x,y,z).transformDirection(HMx),sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};Object.assign(catA.hu,{hd:{value:new T.Vector2()},hR:{value:HP(.082,.788,.05)},hL:{value:HP(-.082,.788,.05)},hZ:{value:HD(0,0,1)}});
  const hPose={key:'cathead',shadow:1,uni:catA.hu,head:'attribute vec2 hw;uniform vec2 hd;uniform vec3 hR,hL,hZ;vec3 rx(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}',run:'if(hw.y!=0.){float a=-hd.y*hw.y;vec3 e=hw.y>0.?hR:hL;oP=e+rx(oP-e,hZ,a);oN=rx(oN,hZ,a);}'};
  const hwt=g=>{const p=g.attributes.position,w=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);w[i*2+1]=sst(.788,.850,y)*Math.sign(x)*sst(.03,.055,abs(x))}g.setAttribute('hw',new T.BufferAttribute(w,2));return g};
  furry('猫头',hwt(h.mesh([-.145,.555,-.075],[.145,.965,.225],.0058,headC)),HMx,{len:.0014,den:3900,n:16,comb:.45,dark:.66,par:catA.head,pose:hPose});
  const JH=new Batch();JH.lab='猫五官';JH.in(HMx,()=>{const b=JH;for(const s of[-1,1]){const r=.0268,E=[s*.0465,.7235,.1545],e=new T.SphereGeometry(r,40,30),p=e.attributes.position,u=e.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/r*.60,.5+p.getY(i)/r*.60);const yaw=s*.17;b.add('kEye',e,mat4(E[0],E[1],E[2],0,yaw,0));
      const P=[];for(let i=0;i<=40;i++){const a=i/40*PI*2,x=cos(a)*.0226,y=sin(a)*(sin(a)>0?.0150:.0128)+s*cos(a)*.0042,z=sqrt(max(0,r*r*1.03-x*x-y*y));P.push([E[0]+x*cos(yaw)+z*sin(yaw),E[1]+y,E[2]-x*sin(yaw)+z*cos(yaw)])}b.add('kLidU',loft(P.slice(0,21),[.0009,.0015,.0009],50,8));b.add('kLine',loft(P.slice(20),[.0009,.0017,.0009],50,8));b.add('kLine',loft([[s*.0268,.7180,h.front(s*.0268,.7180)],[s*.0215,.7125,h.front(s*.0215,.7125)],[s*.0180,.7060,h.front(s*.0180,.7060)]],[.0018,.0014,.0004],12,7))}
    const nz=h.front(0,.6900);b.add('kNose',surf(20,14,null,(u,v)=>{const w=mix(.0052,.0142,((v+1)/2)**.75)*(1-.10*v*v);return[u*w,.6905+v*.0088-.0016*(1-u*u)*(v<0?0:v),nz-.0020+.0085*pil(u,3)*pil(v,4)-.0025*(1-v)*.5]}));for(const s of[-1,1])b.add('kLine',loft([[s*.0042,.6888,nz+.0050],[s*.0078,.6905,nz+.0040],[s*.0100,.6935,nz+.0012]],[.0006,.0015,.0004],10,7));
    const at=(x,y,d=.0012)=>[x,y,h.front(x,y)+d];b.add('kLine',loft([at(0,.6815),at(0,.6740),at(0,.6665)],[.0009,.0010,.0008],10,6));for(const s of[-1,1])b.add('kLine',loft([at(0,.6665),at(s*.0085,.6595),at(s*.0190,.6572),at(s*.0290,.6610)],[.0008,.0011,.0010,.0003],18,6));
    for(const s of[-1,1])for(let i=0;i<9;i++){const r=i%3,c=i/3|0,x0=s*(.0200+r*.0075),y0=.6740-c*.0065,A=at(x0,y0,-.0005),L=.120+.028*sin(i*2.3),up=.022-c*.022;b.add('kWhis',loft([A,[A[0]+s*L*.42,A[1]+up*.7+.006,A[2]+.020],[A[0]+s*L,A[1]+up-.016,A[2]-.010]],[.00080,.00062,.00012],16,5));b.sph('kLine',.0007,...at(x0,y0,.0018),1,1,.5,6)}
    for(const s of[-1,1])for(let i=0;i<3;i++){const A=at(s*(.040+i*.007),.7560,0);b.add('kWhis',loft([A,[A[0]+s*.016,A[1]+.030,A[2]+.010],[A[0]+s*(.034+i*.006),A[1]+.050,A[2]-.004]],[.0006,.0005,.0001],10,5))}
    for(const s of[-1,1])for(let i=0;i<9;i++){const x=s*(.060+i*.0040),y=.796+i*.0052;b.add('kWhis',loft([[x,y,.066],[x+s*.007,y+.016,.084],[x+s*.017,y+.026,.088]],[.0009,.0008,.0002],8,5))}});catA.head.add(JH.build());
  // 舌头：从嘴里伸出来，中间一道浅沟，舌尖微微上翘
  {const z0=h.front(0,.6625),tg=surf(16,20,(u,v)=>{const t=(v+1)/2,w=.0128*sqrt(max(0,1-max(0,(t-.55)/.45)**2.4))*(.80+.20*t);return[u*w,.0052*pil(u,2.4)*sqrt(max(0,1-t**5))-.0022*exp(-((u/.16)**2))*(1-t*.5)+.010*t*t-.004*t,t*.058]},(u,v)=>{const t=(v+1)/2,w=.0128*sqrt(max(0,1-max(0,(t-.55)/.45)**2.4))*(.80+.20*t);return[u*w,-.0042*pil(u,2.4)*sqrt(max(0,1-t**5))+.010*t*t-.004*t,t*.058]}),
    q=new T.Mesh(tg,new T.MeshPhysicalMaterial({color:0xe07b80,roughness:.34,clearcoat:.5,clearcoatRoughness:.3,side:T.DoubleSide,bumpMap:texBump,bumpScale:.4}));q.matrixAutoUpdate=false;q.visible=false;q.frustumCulled=false;catA.tongue=q;catA.tM=HMx.clone().multiply(mat4(0,.6622,z0-.0155));catA.head.add(q)}
  // 围巾：绕颈一圈、前面打结，两片宽尾带褶皱垂下
  const red=LC('#c5161d'),k=Blob3();k.ring([0,.546,.036],.112,.110,.0270,1.20,-.24,.02);k.ring([0,.566,.030],.104,.102,.0190,1.05,-.16,.010);const kz=b.front(0,.49)+.030;
  k.el([-.004,.503,kz],[.043,.040,.032],.014,[0,0,.35]);k.tube([[-.036,.532,kz-.008],[-.008,.512,kz+.022],[.030,.480,kz+.006]],[.017,.022,.016],.010);k.tube([[.034,.530,kz-.010],[.022,.505,kz+.018],[-.022,.474,kz+.008]],[.013,.014,.011],.007);
  furry('猫围巾',k.mesh([-.16,.42,-.12],[.16,.66,.25],.0062,(x,y,z)=>[...mixC(red,LC('#7d0a10'),.5*(fbm(x*30+4,y*30+z*18)-.35)),1]),CM,{len:.00062,den:4200,n:9,comb:.2,dark:.62});
  const flap=(P,W,fold)=>{const c=new T.CatmullRomCurve3(P.map(p=>V(...p))),R=(u,v,sd)=>{const t=(v+1)/2,p=c.getPoint(t),q=c.getTangent(t),wd=V(0,0,1).cross(q).normalize(),nn_=q.clone().cross(wd).normalize();if(nn_.z<0)nn_.negate();const w=mix(W[0],W[1],sstep(0,.75,t)),f=fold*sin(u*4.2+t*2.5)*(1-.45*t)+.006*sin(u*9+t*5)*(1-t);return p.addScaledVector(wd,u*w*(1+.03*sin(t*9))).addScaledVector(nn_,f+sd*.0092*pil(u,6)*pil(v,14)).toArray()};
    const top=(u,v)=>R(u,v,1),bot=(u,v)=>R(u,v,-1),t=surf(44,54,top,bot);t.computeVertexNormals();{const p=t.attributes.position,n=t.attributes.normal,m=p.count/2;const v=V(),w=V();let s=0;for(let i=0;i<m;i++){v.fromBufferAttribute(p,i).sub(w.fromBufferAttribute(p,i+m));s+=v.dot(w.fromBufferAttribute(n,i))}if(s<0){for(let i=0;i<n.array.length;i++)n.array[i]*=-1;const x=t.index.array;for(let i=0;i<x.length;i+=3){const a=x[i];x[i]=x[i+1];x[i+1]=a}}}
    t.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:t.attributes.position.count},(_,i)=>red).flat(),3));return t};
  const cz=(x,y)=>max(b.front(x,y),.02)+.026;
  furry('猫围巾',flap([[-.020,.492,kz+.004],[-.070,.480,cz(-.07,.47)+.006],[-.112,.440,cz(-.105,.44)+.012],[-.128,.372,cz(-.105,.37)+.008]],[.022,.046],.010),CM,{len:.00062,den:4200,n:9,comb:.2,dark:.62});
  furry('猫围巾',flap([[.020,.486,kz+.004],[.062,.456,cz(.06,.45)+.004],[.104,.402,cz(.10,.40)+.010],[.140,.336,cz(.105,.34)+.010]],[.024,.050],-.010),CM,{len:.00062,den:4200,n:9,comb:.2,dark:.62});
}
/* ───────── 沙发上的两只毛绒玩偶：粉色配奶白耳罩、白色配浅蓝耳罩，灯芯绒小短腿 ───────── */
{
  const SM=mat4(.432,FY,.216,0,PI,0);
  const toy=(x,ry,{body,band,cheek,top},id)=>{const PM=SM.clone().multiply(mat4(x,SEAT,-.0068,-.15,ry,0,.0460));
    const b=Blob3();b.sup([0,.33,0],[.395,.325,.265],3,.05);b.sup([0,.56,-.005],[top+.050,.42,.245],2.9,.14);b.el([0,.72,-.01],[top+.012,.340,.225],.10);b.tube([[-.20,.13,.02],[.20,.13,.02]],[.135,.135],.10);
    const bc=LC(body),dk=mixC(bc,LC('#ffffff'),-.12),ck=LC(cheek);
    const g=b.mesh([-.50,-.06,-.36],[.50,1.12,.36],.021,(X,Y,Z,n)=>{const q=Z>0?max(...[-1,1].map(s=>exp(-(((X-s*.245)/.078)**2+((Y-.405)/.062)**2)*1.1))):0;return[...mixC(mixC(bc,dk,.5*fbm(X*8+id*3,Y*8+Z*5)),ck,q*.85),Z>0&&abs(X)<.24&&Y>.32&&Y<.56?.62:1]});
    furry('玩偶'+id,g,PM,{len:.0021,den:2500,n:20,comb:.75,dark:.66});
    // 耳罩：头带贴着头顶绕过去，两侧是蓬松的绒球
    const e=Blob3(),A=[];for(let i=0;i<=16;i++){const a=PI*(.03+i/16*.94),dx=cos(a),dy=sin(a);let r=.2;while(b.f(dx*r,.62+dy*r*1.0,-.035)<0)r+=.004;A.push([dx*(r+.012),.62+dy*(r+.012),-.035])}e.tube(A,A.map(()=>.036),.03);for(const s of[-1,1]){const X=s*(.395);e.el([X+s*.030,.585,-.005],[.088,.150,.140],.03,[0,0,s*.10]);for(let i=0;i<7;i++){const a=i*.9;e.el([X+s*.062,.585+cos(a)*.085,-.005+sin(a)*.080],[.045,.052,.052],.045)}}
    const ec=LC(band),ed=mixC(ec,LC('#9a8f88'),.16);furry('玩偶耳罩'+id,e.mesh([-.62,.36,-.22],[.62,1.16,.20],.021,(X,Y,Z)=>[...mixC(ec,ed,sstep(.35,.7,fbm(X*11+5,Y*11+Z*9))),abs(X)>.34&&Y<.80?1.15:.55]),PM,{len:.0024,den:2300,n:20,comb:.5,dark:.68});
    J.lab='玩偶五官'+id;J.in(PM,()=>{const q=J,at=(X,Y,d)=>[X,Y,b.front(X,Y)+d];
      for(const s of[-1,1]){const X=s*.150,Y=.485;for(let i=0;i<11;i++){const u=(i-5)/5,H=.043*sqrt(max(.04,1-u*u*.92));q.add('kThread',loft([at(X+u*.0275,Y-H,.034),at(X+u*.0275,Y,.050-.007*u*u),at(X+u*.0275,Y+H,.034)],[.0034,.0046,.0034],10,7))}for(let i=0;i<3;i++)q.add('kThread',loft([at(X+s*(.018+i*.007),Y+.032-i*.004,.036),at(X+s*(.032+i*.009),Y+.052-i*.007,.036)],[.0026,.0010],5,6))}
      for(let i=0;i<15;i++){const u=(i-7)/7,a=u*.98,X=sin(a)*.090,Y=.405-cos(a)*.072+.012,c=at(X,Y,.042);q.add('kThread',new T.SphereGeometry(1,12,8),mat4(c[0],c[1],c[2],0,0,a*.80,.0098,.0060,.0060))}
      for(const s of[-1,1]){q.add('kCord',loft([[s*.175,.110,.15],[s*.205,.100,.33],[s*.235,.098,.52],[s*.252,.108,.64]],[.076,.074,.072,.070],60,120,(u,v)=>1+.040*cos(v*PI*2*20)));
        const o=[s*.300,.150,.735],D=V(s*.80,.18,.36).normalize(),U=V(0,1,0).addScaledVector(D,-D.y).normalize();const pt=(t,l=0)=>[o[0]+D.x*t+U.x*l,o[1]+D.y*t+U.y*l,o[2]+D.z*t+U.z*l];q.add('kCord',loft([pt(-.165),pt(-.13),pt(-.06),pt(.02),pt(.10),pt(.165),pt(.205)],[.030,.090,.138,.146,.120,.070,.012],210,44,u=>1+.030*cos(u*PI*2*19)));
        const F=V().crossVectors(U,D).normalize();if(F.z<0)F.negate();const N=F.clone().multiplyScalar(.80).addScaledVector(U,.60),rr=[.030,.090,.138,.146,.120,.070,.012],tt=[-.165,-.13,-.06,.02,.10,.165,.205],S1=tt.map((t,i)=>{const p=pt(t);return[p[0]+N.x*rr[i]*1.005,p[1]+N.y*rr[i]*1.005,p[2]+N.z*rr[i]*1.005]});q.add('kSeam',loft(S1,[.0052,.0060,.0052],60,8));const c=new T.CatmullRomCurve3(S1.map(p=>V(...p)));for(let i=1;i<17;i++){const p=c.getPoint(i/17);q.add('kCord',new T.SphereGeometry(1,8,6),mat4(p.x+N.x*.003,p.y+N.y*.003,p.z+N.z*.003,0,0,s*.4,.0095,.0052,.0062))}}})};
  toy(-.0285+TX,.05,{body:'#f0a3b8',band:'#f3ebdd',cheek:'#e2526f',top:.300},1);toy(.0285+TX,-.06,{body:'#f5ece6',band:'#a9c8e6',cheek:'#ee8b90',top:.325},2);
}
room.add(J.build());
