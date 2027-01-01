/* ───────── 厨房：接在后墙外的一间，自己一个场景、自己一套灯，看不见时整间不画也不算 ───────── */
/* 坐标仍是小屋坐标。参考：鼠尾草绿的乡村厨房、Lacanche 炉灶、桥式黄铜龙头配陶瓷围裙水槽、锤纹铜烟罩、六角陶砖地 */
const kin=new T.Scene();kin.environment=scene.environment;kin.environmentIntensity=.30;const cx_K=()=>KT.cx;
const tomatoK=(b,x,y,z,r,rx=.15,ry=0)=>b.in(mat4(x,y,z,rx,ry,.1),()=>{b.add('kTom',surf(48,24,(u,v)=>{const a=-u*PI,t=(v+1)/2*PI,R=r*sin(t)*(1+.045*cos(a*5)*sin(t)**.6),Y=r*.84*cos(t)-r*.20*exp(-((t/.42)**2));return[cos(a)*R,Y,sin(a)*R]},null));for(let i=0;i<5;i++)b.add('kLeafK',leafG(r*.62,r*.13),mat4(0,r*.68,0,-.15,i*PI*.4,0));b.rod('kStem',V(0,r*.62,0),V(r*.06,r*.98,0),r*.07,r*.08,8)});kin.matrixAutoUpdate=false;
const kit=new T.Group(),kitRoot=new T.Group();kit.applyMatrix4(mat4(HOUSE.x,G0,HOUSE.z,0,0,0,HOUSE.s));kitRoot.matrixAutoUpdate=false;kitRoot.add(kit);kin.add(kitRoot);
const kitSd=seed;seed=70710;
// 表面深浅不匀：按世界坐标加一层细微的花（陶砖、釉面、灰泥、旧铜都不是一个颜色到底）
const mott=(m,{f=60,a=.12,f2=0,a2=0,rg=0,bump=0}={})=>{const pre=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{pre?.call(m,s,r);worldVary(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;${NOISE}`).replace('#include <color_fragment>',`#include <color_fragment>
{float q=nn(vW*${f.toFixed(2)})*.6+nn(vW*${(f*2.7).toFixed(2)})*.4-.5;diffuseColor.rgb*=1.+q*${(a*2).toFixed(3)};${a2?`diffuseColor.rgb*=1.+(nn(vW*${f2.toFixed(1)})-.5)*${(a2*2).toFixed(3)};`:''}}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rg?`roughnessFactor=clamp(roughnessFactor+(nn(vW*${(f*1.7).toFixed(2)}+7.)-.5)*${(rg*2).toFixed(3)},.03,1.);`:''}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${bump?`{float h=(nn(vW*${(f*1.3).toFixed(1)})*.7+nn(vW*${(f*4.1).toFixed(1)})*.3)*${bump.toFixed(6)};vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float de=dot(px,r1);if(abs(de)>1e-14)normal=normalize(normal-(dFdx(h)*r1+dFdy(h)*r2)/de);}`:''}`)};
  m.customProgramCacheKey=()=>'mott'+[f,a,f2,a2,rg,bump];return m};
const phys=(c,r,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,...o});
// 锤纹：一个个浅坑，密密挨着（高度图，给铜烟罩、铜锅用）
const hamT=tex(512,512,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);const P=[];for(let i=0;i<15;i++)for(let j=0;j<15;j++)P.push([(i+.5+rnd(-.36,.36))/15*w,(j+.5+rnd(-.36,.36))/15*w]);const I=g.getImageData(0,0,w,w),D=I.data;for(let y=0;y<w;y++)for(let x=0;x<w;x++){let a=1e9,ci=x/w*15|0,cj=y/w*15|0;for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){const k=((ci+p+15)%15)*15+(cj+q+15)%15,dx=x-P[k][0]+(ci+p<0?w:ci+p>14?-w:0),dy=y-P[k][1]+(cj+q<0?w:cj+q>14?-w:0);a=min(a,dx*dx+dy*dy)}const v=clamp(a/520)*200+28;D[(y*w+x)*4]=D[(y*w+x)*4+1]=D[(y*w+x)*4+2]=v}g.putImageData(I,0,0)},false);
// 大理石：白底，灰色脉络顺着一个方向走，粗脉旁边带细脉
const marbT=tex(1024,1024,(g,w)=>{g.fillStyle='#efebe4';g.fillRect(0,0,w,w);for(let i=0;i<260;i++){const x=rnd(w),y=rnd(w),r=rnd(40,190),q=g.createRadialGradient(x,y,0,x,y,r),d=rnd()<.5;q.addColorStop(0,d?'rgba(196,192,188,.10)':'rgba(255,253,248,.16)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;for(const ox of[-w,0,w])for(const oy of[-w,0,w]){g.save();g.translate(ox,oy);g.fillRect(x-r,y-r,2*r,2*r);g.restore()}}
  g.lineCap='round';const vein=(x,y,a,L,W,o)=>{let k=0;const P=[[x,y,W]];while(k<L){a+=rnd(-.34,.34);a+=(.72-a)*.10;const s=rnd(9,22);x+=cos(a)*s;y+=sin(a)*s;k+=s;P.push([x,y,W*(.35+.9*rnd())*(1-k/L*.6)]);if(rnd()<.07&&W>1.2)vein(x,y,a+rnd(-.9,.9),L*rnd(.15,.4),W*.45,o*.8)}for(const ox of[-w,0,w])for(const oy of[-w,0,w])for(const[m,c]of[[5.5,o*.16],[2.2,o*.32],[.8,o*.8]]){g.strokeStyle=`rgba(112,108,110,${c})`;for(let i=1;i<P.length;i++){g.lineWidth=P[i][2]*m;g.beginPath();g.moveTo(P[i-1][0]+ox,P[i-1][1]+oy);g.lineTo(P[i][0]+ox,P[i][1]+oy);g.stroke()}}};
  for(let i=0;i<13;i++)vein(rnd(w),rnd(w),.72+rnd(-.3,.3),rnd(380,1100),rnd(.8,3.2),rnd(.35,.8))});
// 柔和的木纹：没有生硬的黑线
const woodT=(c0,ink,n=520,al=.16)=>tex(1024,512,(g,w,h)=>{g.fillStyle=c0;g.fillRect(0,0,w,h);for(let i=0;i<9;i++){const y=rnd(h),a=rnd(18,46),q=g.createLinearGradient(0,y-a,0,y+a);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.5,`rgba(${ink},${al*.55})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,y-a,w,a*2)}for(let i=0;i<n;i++){const y=rnd(h),x=rnd(w),l=rnd(160,760),k=rnd(.004,.012),a=rnd(2,7),p=rnd(6);g.strokeStyle=`rgba(${i%4?ink:'255,246,228'},${rnd(.25,1)*al})`;g.lineWidth=rnd(.6,2.2);for(const o of[-w,0]){g.beginPath();for(let s=0;s<=l;s+=16)g.lineTo(x+s+o,y+sin(s*k+p)*a);g.stroke()}}});
const latR=(p,n,s)=>lathe([...p].reverse(),n,s);
const texBumpH=grain(false,'#888','#fff',1500,false);
Object.assign(M,{
  kCab:mott(phys(0x8fa08a,.42,{clearcoat:.30,clearcoatRoughness:.38,envMapIntensity:1.1}),{f:26,a:.05,f2:420,a2:.035,rg:.08,bump:.00003}),kCabIn:S(0x3d5144,.8),
  kWood:S(0xbf946a,.46,{map:woodT('#f3e6d2','96,58,28',560,.20),bumpMap:texBumpH,bumpScale:.4,envMapIntensity:.9}),kWoodD:S(0x7a5236,.48,{map:woodT('#e6d6c0','52,28,12',560,.30),bumpMap:texBumpH,bumpScale:.6,envMapIntensity:.9}),kWoodP:mott(S(0xf3e9d6,.5),{f:40,a:.03,f2:300,a2:.02,bump:.00004}),
  kPlas:mott(S(0xf6ead6,.92),{f:9,a:.045,f2:46,a2:.03,bump:.00034}),kMarb:phys(0xf3efe8,.42,{map:marbT,clearcoat:.28,clearcoatRoughness:.34,envMapIntensity:1.3}),
  kGrout:S(0xb9a68e,.98),kTerra:mott(phys(0xffffff,.55,{clearcoat:.22,clearcoatRoughness:.50,envMapIntensity:1.1}),{f:58,a:.13,f2:330,a2:.07,rg:.16,bump:.00016}),
  kTile:mott(phys(0xf8f4ec,.34,{clearcoat:.6,clearcoatRoughness:.30,envMapIntensity:2.0}),{f:74,a:.05,rg:.05,bump:.00020}),
  kBrass:mott(S(0xdcb878,.36,{metalness:1,envMapIntensity:4.2}),{f:140,a:.08,rg:.10}),kCop:mott(S(0xe8925f,.34,{metalness:1,envMapIntensity:4.0}),{f:60,a:.10,f2:14,a2:.08,rg:.08}),
  kCopH:mott(S(0xd97f4e,.40,{metalness:1,envMapIntensity:3.8,bumpMap:hamT,bumpScale:-1.5}),{f:22,a:.12,f2:7,a2:.10,rg:.08}),
  kSteel:S(0xd3d6d8,.34,{metalness:1,envMapIntensity:3}),kIron:S(0x1b1b1d,.52,{metalness:.55,envMapIntensity:1.4}),kBlk:phys(0x0b0b0c,.18,{clearcoat:1,envMapIntensity:1.6}),
  kEnam:phys(0x7e1620,.26,{clearcoat:1,clearcoatRoughness:.16,envMapIntensity:1.8}),kCream:phys(0xf0e4c8,.28,{clearcoat:1,clearcoatRoughness:.18,envMapIntensity:1.5}),kClay:phys(0xf5f1e9,.28,{clearcoat:1,clearcoatRoughness:.20,envMapIntensity:1.7}),
});
Object.assign(M,{kLiner:phys(0xf4f6f6,.42,{clearcoat:.4,clearcoatRoughness:.3,emissive:0xfff3e0,emissiveIntensity:0}),kLampP:new T.MeshBasicMaterial({color:new T.Color(1.45,1.16,.78)}),kShIn:new T.MeshBasicMaterial({color:new T.Color(.78,.61,.42)}),kLampM:new T.MeshBasicMaterial({color:new T.Color(1.4,1.08,.70)}),kTileG:phys(0x3f6a55,.30,{clearcoat:1,clearcoatRoughness:.28,envMapIntensity:2}),iCarrot:S(0xf07820,.6),kLampW:new T.MeshBasicMaterial({color:new T.Color(2.6,1.7,.75)}),kPanIn:S(0x111112,.30,{metalness:.4}),kGlzS:phys(0x35584a,.12,{side:T.DoubleSide,clearcoat:1,clearcoatRoughness:.05}),
  kList:S(0xffffff,.85,{map:tex(300,405,(g,w,h)=>{g.fillStyle='#fbf3dc';g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,150,190,.35)';g.lineWidth=2;for(let y=92;y<h;y+=48){g.beginPath();g.moveTo(18,y);g.lineTo(w-18,y);g.stroke()}g.strokeStyle='rgba(200,80,80,.5)';g.beginPath();g.moveTo(52,0);g.lineTo(52,h);g.stroke();g.fillStyle='#2f3e63';g.font='40px KaiTi,STKaiti,"Kaiti SC",serif';['今天做什么','番茄','鸡蛋','小葱','一点点糖'].forEach((t,i)=>g.fillText(t,64,82+i*62-(i?0:16)));g.strokeStyle='#b3343a';g.lineWidth=4;for(let i=1;i<4;i++){g.beginPath();g.moveTo(24,66+i*62);g.lineTo(33,76+i*62);g.lineTo(46,54+i*62);g.stroke()}})})});
const kI=new Batch(),kbulb=[],kfr=[];
{const b=kI,{x0,x1,z0,z1,cx}=KT,W_=x1-x0,D_=z1-z0,mx=(x0+x1)/2,mz=(z0+z1)/2,sl=.34/.30,yT=x=>.766-sl*abs(x-cx),yW=yT(x0),zs=-.470;
 /* 地：一块块六角陶砖，颜色、高低、角度都差一点点 */
 b.lab='厨房地面';b.box('kGrout',W_+.02,.004,D_+.03,mx,FY-.0046,mz+.012);
 {const f=.0212,r=f/sqrt(3)-.00055,sh=new T.Shape();for(let i=0;i<6;i++){const a=i*PI/3+PI/6;sh[i?'lineTo':'moveTo'](cos(a)*(r-.0009),sin(a)*(r-.0009))}sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:.003,bevelEnabled:true,bevelSize:.0009,bevelThickness:.0008,bevelSegments:2}).rotateX(-PI/2).translate(0,-.0038,0),L=[],C=['#b5623c','#a9552f','#c06d45','#9c4c2c','#b86a4a','#8f4a30','#c67a52'];
  for(let j=0;j*f*.866<D_+.034;j++)for(let i=-1;i*f<W_+.030;i++){const x=x0-.004+i*f+(j%2)*f/2,z=z0-.002+j*f*.866,c=new T.Color(C[floor(rnd(7))]);c.multiplyScalar(rnd(.86,1.12));if(z>z1+.004&&(x<KT.dx0-.012||x>KT.dx1+.012))continue;L.push({m:mat4(x,FY-rnd(.0007),z,rnd(-.006,.006),floor(rnd(6))*PI/3,rnd(-.006,.006)),c})}inst(g,M.kTerra,L,kit)}
 /* 墙：灰泥墙面，窗洞、门洞都是真的开口 */
 b.lab='厨房墙';const hole=(s,a,c,d,e)=>{const h=new T.Path();h.moveTo(a,d);h.lineTo(a,e);h.lineTo(c,e);h.lineTo(c,d);h.closePath();s.holes.push(h)},wall=(s,m)=>b.add('kPlas',new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false}),m);
 {const s=poly([x0-.01,FY-.01],[x1+.01,FY-.01],[x1+.01,yT(x1+.01)+.012],[cx,.778],[x0-.01,yT(x0-.01)+.012]);hole(s,...OK[0]);hole(s,cx+OKG[0][0],cx+OKG[0][1],OKG[0][2],OKG[0][3]);wall(s,mat4(0,0,z0-.006))}
 {const s=poly([x0-.01,FY-.01],[KT.dx0,FY-.01],[KT.dx0,.345],[KT.dx1,.345],[KT.dx1,FY-.01],[x1+.01,FY-.01],[x1+.01,.40],[x0-.01,.40]);wall(s,mat4(0,0,z1))}
 for(const[x,o]of[[x0,-1],[x1,1]])b.box('kPlas',.006,yW-FY+.03,D_+.02,x+o*.003,(yW+FY)/2,mz);
 // 坡顶：刷白的企口木板，深色椽子和脊檩；靠客厅那头有一道过梁，把正屋的屋檐包在里面
 const th=atan2(.34,.30),Ls=(cx-x0+.012)/cos(th);
 for(const d of[1,-1]){const n=12;for(let i=0;i<n;i++){const q=(i+.5)/n*Ls;b.in(mat4(cx+d*cos(th)*q,.766-sin(th)*q+.004,(zs+z0)/2,0,0,-d*th),()=>rb(b,'kWoodP',Ls/n-.0008,.007,zs-z0+.012,.0012,0,0,0))}
  for(const z of[-.745,-.660,-.575,-.492])b.in(mat4(cx+d*cos(th)*Ls/2,.766-sin(th)*Ls/2-.009,z,0,0,-d*th),()=>rb(b,'kWoodD',Ls-.004,.022,.017,.0026,0,0,0))}
 rb(b,'kWoodD',.024,.034,zs-z0+.01,.004,cx,.742,(zs+z0)/2);
 rb(b,'kWoodD',W_+.012,.048,.062,.005,mx,.374,-.4405);{const s=poly([x0-.01,.39],[x1+.01,.39],[x1+.01,yW],[cx,.772],[x0-.01,yW]);wall(s,mat4(0,0,zs))}
 for(const x of[x0+.0085,x1-.0085])rb(b,'kWoodD',.018,yW-FY,.018,.003,x,(yW+FY)/2,z0+.0085);
 // 门洞朝厨房这一面的木套和内衬，由厨房的灯照着
 b.lab='厨房门套';{const c=(KT.dx0+KT.dx1)/2,hw=(KT.dx1-KT.dx0)/2-.009,O=hw+.0190,I=hw-.0022,yt=.3498,arch=(o,i,y0)=>{const s=new T.Shape();s.moveTo(-o,yt-.310);s.lineTo(-o,y0);s.lineTo(-i,y0);s.lineTo(-i,-.010);s.absellipse(0,-.010,i,.0425,PI,0,true);s.lineTo(i,y0);s.lineTo(o,y0);s.lineTo(o,yt-.310);s.closePath();return s},ex=(s,d,bv)=>wuv(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:44}));
  b.add('kWoodD',ex(arch(O,I,-.310+FY+.0040),.0060,.0014),mat4(c,.310,-.4275));{const s=arch(hw+.0002,I,-.310+FY+.0040);b.add('kWoodD',ex(s,.0725,.0004),mat4(c,.310,-.4190))}
  for(const s of[-1,1]){rb(b,'kWoodD',.0050,.262,.0030,.0011,c+s*(O-.0050),FY+.150,-.4292);for(const y of[.0120,.2790])rb(b,'kWoodD',O-I+.0040,.0200,.0110,.0020,c+s*(O+I)/2,FY+y,-.4262)}{const g=new T.TorusGeometry(1,.022,8,60,PI);b.add('kWoodD',g,mat4(c,.300,-.4290,0,0,0,hw+.0065,.0510,.06))}}
 // 一道横梁，两端有托臂，灯和松枝挂在上面
 rb(b,'kWoodD',W_+.012,.026,.022,.004,mx,.462,-.607);for(const s of[-1,1]){const x=s<0?x0:x1;b.add('kWoodD',loft([[x-s*.001,.402,-.607],[x-s*.018,.424,-.607],[x-s*.040,.452,-.607]],[.0085,.0078,.0085],14,10));rb(b,'kIron',.030,.0286,.0244,.002,x-s*.016,.462,-.607);for(const e of[-1,1])b.sph('kIron',.0018,x-s*.016+e*.008,.462,-.6192,1,1,.7,10)}
 // 窗洞内侧
 const rev=(q,m)=>b.in(m,()=>{const{w,h}=q,d=.0605;for(const s of[-1,1]){rb(b,'kWoodP',.009,h+.022,d,.0014,s*(w/2+.0062),0,-d/2);rb(b,'kWoodP',w+.022,.009,d,.0014,0,s*(h/2+.0062),-d/2)}});
 for(const q of wins)if(/^kit/.test(q.kind)){b.lab='厨房窗';rev(q,q.m);b.in(q.m,()=>{const{w,h}=q,k=q.kind==='kit'?1:.7,Z=-.0615;for(const s of[-1,1])rb(b,'kWoodP',.017*k,h+.012,.008,.0022,s*(w/2+.017*k/2+.001),0,Z);rb(b,'kWoodP',w+.052*k,.020*k,.010,.0024,0,h/2+.0105*k,Z-.0005);rb(b,'kWoodP',w+.064*k,.006*k,.015,.002,0,h/2+.0225*k,Z-.002);
   rb(b,k===1?'kMarb':'kWoodP',w+.040*k,.008,.0600,.0018,0,-h/2-.004,-.0338);if(k===1)0})}
 kit.add(b.build());
}
/*KITFIT*/
/*KITWARE*/
/*COOKFIT*/
/*FRYFIT*/
/* 房间自己的反光：灯都亮着时在屋子正中拍一圈，铜器、釉砖照见的就是这间厨房 */
const kitEnv=()=>{const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),c=new T.CubeCamera(.004,4,rt),g=new T.PMREMGenerator(renderer),su=renderer.shadowMap.needsUpdate;c.position.set(.135,.262,-.560).applyMatrix4(HM);kitRoot.matrix.identity();kitRoot.matrixWorldNeedsUpdate=true;kin.add(c);kin.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;kin.background=new T.Color(0x4a2a14);c.update(renderer,kin);kin.background=null;kin.remove(c);kin.environment=g.fromCubemap(rt.texture).texture;kin.environmentIntensity=1.05;kHemi.intensity=.56;rt.dispose();g.dispose();renderer.shadowMap.needsUpdate=su};
/* 灯 */
const KL=(c,i,x,y,z,sh)=>{const l=new T.PointLight(c,i,0,1.7);l.position.set(x,y,z);if(sh){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.008;l.shadow.camera.far=1.4;l.shadow.bias=-.0010;l.shadow.normalBias=.0016;l.shadow.radius=9;l.shadow.autoUpdate=false;l.shadow.needsUpdate=true}kit.add(l);return l};
const kHemi=new T.HemisphereLight(0xfff0dc,0x8a6248,1.15);kin.add(kHemi);
const kPendL=KL(0xffe0b8,.105,.135,.385,-.607,true),kHoodL=KL(0xffd2a0,.016,.330,.330,-.560,false),kWinL=KL(0xa9c4f4,.030,.06,.315,-.735,false);
seed=kitSd;
