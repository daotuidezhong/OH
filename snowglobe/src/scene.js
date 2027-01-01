(async()=>{
const T=THREE, $=i=>document.getElementById(i), PI=Math.PI, {sin,cos,sqrt,abs,min,max,exp,hypot,atan2,floor,ceil,round}=Math;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=min(innerWidth,innerHeight)<560;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=20261225; const rnd=(a=1,b)=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;const r=((t^t>>>14)>>>0)/4294967296;return b===undefined?r*a:a+r*(b-a)};
const h2=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-floor(s)};
const n2=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(h2(i,j),h2(i+1,j),u),mix(h2(i,j+1),h2(i+1,j+1),u),v)};
const fbm=(x,y)=>n2(x,y)*.55+n2(x*2.1+7,y*2.1)*.28+n2(x*4.3,y*4.3+3)*.17;
const step=(p,t)=>{$('bar').style.transform=`scaleX(${p/100})`;if(t)$('msg').textContent=t;return new Promise(r=>setTimeout(r,16))};

/* ───────── 渲染器 ───────── */
const canvas=$('c'); let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}
catch(e){$('msg').textContent='这个浏览器没有开启 WebGL，水晶球无法显示。请换用新版 Chrome 或 Edge 打开。';return}
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.info.autoReset=false;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,420);
const R=2, TABLE=-2.32, G0=-.74;                       // 球半径、桌面高度、雪地高度
const pivot=new T.Group(), globe=new T.Group();        // pivot 以桌面为支点，摇晃时倾斜
pivot.position.y=TABLE; globe.position.y=-TABLE; pivot.add(globe); scene.add(pivot);
const uTime={value:0}, uShake={value:0};
await step(8);

/* ───────── 环境贴图：一间有窗、有壁炉、有彩灯的暗房间 ───────── */
const envScene=new T.Scene();
{
  const c=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide});
  envScene.add(new T.Mesh(new T.SphereGeometry(20,32,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.05,.028,.014),vec3(.035,.055,.06),smoothstep(.3,.8,h));c+=vec3(.40,.24,.10)*exp(-pow((h-.48)*5.,2.));gl_FragColor=vec4(c,1.);}'})));
  const panel=(w,h,x,y,z,m)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.position.set(x,y,z);q.lookAt(0,0,0);envScene.add(q);return q};
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)panel(2.1,2,-9.5+i*2.4,3+j*2.3,9,c(3.4,3,2.4));          // 窗格
  panel(3,8,12,5,4,c(3.6,2.2,1.1)); panel(8,2.4,2,11,-6,c(2.6,3.4,4.4)); panel(5,3,8,-1,-11,c(6,2.2,.5));
  panel(6,3,-12,2,-6,c(1.6,2.2,3)); panel(16,1.4,0,10.500,8,c(2.400,2,1.500));
  const cs=[[9,4,.8],[9,.8,.4],[.8,6,1.5],[8,5,1.5],[1,2.500,8]];
  for(let i=0;i<70;i++){const a=rnd(PI*2),y=rnd(-3,9),m=new T.Mesh(new T.SphereGeometry(rnd(.08,.22),8,6),c(...cs[i%5]));m.position.set(cos(a)*13,y,sin(a)*13);envScene.add(m)}
}
const cubeRT=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
new T.CubeCamera(.1,50,cubeRT).update(renderer,envScene);
const pm=new T.PMREMGenerator(renderer); scene.environment=pm.fromScene(envScene,.015).texture; scene.environmentIntensity=.32;
await step(16,'正在砌木屋…');

/* ───────── 程序化贴图 ───────── */
const tex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
const grain=(vertical,dark,light,n=900,srgb=true)=>tex(512,512,(g,w,h)=>{
  g.fillStyle=dark;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){const y=rnd(h),a=rnd(2,9),l=rnd(90,420),x=rnd(w),k=rnd(.02,.05);g.strokeStyle=i%3?light:'#000';g.globalAlpha=rnd(.05,.3);g.lineWidth=rnd(.5,2.4);
    for(const o of[-w,0]){g.beginPath();for(let s=0;s<=l;s+=14){const px=x+s+o,py=y+sin(s*k)*a*.4;vertical?g[s?'lineTo':'moveTo'](py,px):g[s?'lineTo':'moveTo'](px,py)}g.stroke()}}
},srgb);
const texLog=grain(true,'#9a6a40','#d9a56c'), texWood=grain(false,'#6d3f22','#b06f3c',1300), texBump=grain(true,'#888','#fff',900,false);
const texStone=tex(256,256,(g,w,h)=>{g.fillStyle='#4a4541';g.fillRect(0,0,w,h);const rh=32;for(let r=0;r<8;r++)for(let x=-(r%2)*24;x<w;){const l=rnd(34,62),v=rnd(95,165);g.fillStyle=`rgb(${v},${v*.93|0},${v*.86|0})`;g.beginPath();g.roundRect(x+2,r*rh+2,l-4,rh-4,9);g.fill();x+=l}
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${i%2?0:255},${i%2?0:250},${i%2?0:240},.07)`;g.fillRect(rnd(w),rnd(h),2.500,2.500)}});
const texShingle=tex(256,256,(g,w,h)=>{g.fillStyle='#2a1512';g.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let i=-1;i<9;i++){const v=rnd(.75,1.200);g.fillStyle=`rgb(${120*v|0},${52*v|0},${40*v|0})`;g.beginPath();g.roundRect(i*32+(r%2)*16+1,r*32,30,30,[0,0,12,12]);g.fill()}});
const dot=tex(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});

/* ───────── 材质 ───────── */
/*FAST*/
const NOISE=`uniform highp sampler3D nzT;float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);ivec3 q=ivec3(i);vec4 a=mix(texelFetch(nzT,q&127,0),texelFetch(nzT,(q+ivec3(0,0,1))&127,0),f.z);return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);}`;
const worldVary=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvW=(modelMatrix*w_).xyz;}')};
/*SNOW*/
const S=(color,roughness=.7,o={})=>new T.MeshStandardMaterial({color,roughness,...o});
const gold=new T.MeshStandardMaterial({color:0xffc45e,metalness:1,roughness:.2,envMapIntensity:2.6});
const M={
  snow:snowMat(), log:S(0xc08a5c,.75,{map:texLog,bumpMap:texBump,bumpScale:1.5}), logEnd:S(0xd8a870,.8), dark:S(0x2a1a10,.9),
  plank:S(0xa87048,.7,{map:texWood}), stone:S(0xffffff,.9,{map:texStone,bumpMap:texStone,bumpScale:3}), rock:S(0x8a8a92,.9),
  shingle:S(0xffffff,.8,{map:texShingle}), cream:S(0xf3e3c8,.55), red:S(0xb01c24,.42), green:S(0x1c5a38,.5), door:S(0x9c1f22,.45,{bumpMap:texBump,bumpScale:1}),
  iron:S(0x17181a,.45,{metalness:.7}), copperO:S(0xb87350,.38,{metalness:.9,envMapIntensity:2}), brass:S(0xffc862,.25,{metalness:1,envMapIntensity:2}), coal:S(0x101012,.6), carrot:S(0xf07820,.6), bark:S(0x3c281b,.95),
  hay:S(0xc7a25a,.9), fur:S(0x8a5a34,.85), furL:S(0xd9c09a,.85), white:S(0xfff8ee,.7), skin:S(0xeab48e,.6), blue:S(0x23518a,.4), wire:S(0x12201a,.7),
  ice:Object.assign(new T.MeshPhysicalMaterial({color:0xcfe9fb,roughness:.06,transparent:true,opacity:.62,envMapIntensity:3,clearcoat:1}),{onBeforeCompile:s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float f=1.-abs(dot(normalize(normal),normalize(vViewPosition)));diffuseColor.a=mix(.42,.96,f*f);outgoingLight*=mix(.86,1.18,f);}\n#include <opaque_fragment>')}}),
  lamp:new T.MeshBasicMaterial({color:new T.Color(5,2.900,1.100)}), nose:new T.MeshBasicMaterial({color:new T.Color(7,.5,.3)}),
  candy:S(0xffffff,.3,{map:tex(64,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='#c8161f';for(const o of[-64,0,64]){g.beginPath();g.moveTo(o,64);g.lineTo(o+32,64);g.lineTo(o+96,0);g.lineTo(o+64,0);g.fill()}})}),
};
M.candy.map.repeat.set(9,1);
const roofPlane=new T.Plane(),roofPlaneK=new T.Plane();renderer.localClippingEnabled=true;
for(const k of['shingle','cream','dark','log'])M[k+'_c']=M[k].clone();M.snow_c=snowMat();for(const k of['shingle','cream','dark'])M[k+'_k']=M[k].clone();M.snow_k=snowMat();M.snowG=snowMat({ground:true});M.snowD=snowMat({sc:.42});for(const k in M)if(/_[ck]$/.test(k)){M[k].clippingPlanes=[k.endsWith('_c')?roofPlane:roofPlaneK];M[k].clipShadows=true}

/* ───────── 几何工具：按材质合并静态网格，减少绘制次数 ───────── */
const E3=new T.Euler(),Q=new T.Quaternion(),mat4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(V(x,y,z),Q.setFromEuler(E3.set(rx,ry,rz)).clone(),V(sx,sy,sz));
let stC=0;const ISST=/^(st[A-D]|rockM|slabM)$/, WOODY=/^(cream|cream_c|cream_k|oakO|oakD|k[BW]\w+)$/;
class Batch{
  constructor(){this.g={};this.st=[new T.Matrix4()]}
  get m(){return this.st[this.st.length-1]}
  in(m,f){this.st.push(this.m.clone().multiply(m));f();this.st.pop()}
  add(k,g,m){g=g.index?g.toNonIndexed():g.clone();for(const a in g.attributes)if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);
    if(ISST.test(k)){g.computeBoundingBox();const q=g.boundingBox,p=g.attributes.position,U=new Float32Array(p.count*2),o=h2(++stC,7.7);for(let i=0;i<p.count;i++){U[i*2]=o;U[i*2+1]=(p.getY(i)-q.min.y)/(q.max.y-q.min.y||1)}g.setAttribute('uv',new T.BufferAttribute(U,2))}   // 石头：每块一个编号，再记下离底边多高
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    g.clearGroups();if(m)g.applyMatrix4(m);g.applyMatrix4(this.m);(this.g[k]??=[]).push(g);/*AUD*/return this}
  box(k,w,h,d,x,y,z,rx,ry,rz){let g=new T.BoxGeometry(w,h,d);if(WOODY.test(k))g=wuv(g);return this.add(k,g,mat4(x,y,z,rx,ry,rz))}
  cyl(k,a,b,h,n,x,y,z,rx,ry,rz){return this.add(k,new T.CylinderGeometry(a,b,h,n),mat4(x,y,z,rx,ry,rz))}
  sph(k,r,x,y,z,sx=1,sy=1,sz=1,n=18){if(n<20&&(k==='berry'||k==='red'||k==='green'||k==='nose'))n=20;return this.add(k,new T.SphereGeometry(r,n,n*.7|0),mat4(x,y,z,0,0,0,sx,sy,sz))}
  rod(k,p,q,a,b=a,n=8){const d=q.clone().sub(p),l=d.length(),g=new T.CylinderGeometry(b,a,l,n);if(/ood|oak|cream/.test(k)){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)*l*7,u.getX(i)*.22)}return this.add(k,g,new T.Matrix4().compose(p.clone().add(q).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.divideScalar(l)),V(1,1,1)))}
  tube(k,pts,r,n=40,s=6){return this.add(k,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,s))}
  build(shadow=true){const G=new T.Group();for(const k in this.g){if(!M[k])throw Error('no material '+k);const mg=T.mergeGeometries(this.g[k]),na=mg.attributes.normal.array;for(let i=0;i<na.length;i+=3)if(!(na[i]*na[i]+na[i+1]*na[i+1]+na[i+2]*na[i+2]>1e-6)){na[i]=0;na[i+1]=1;na[i+2]=0}const q=new T.Mesh(mg,M[k]);const lit=!['lamp','nose','ice'].includes(k);q.castShadow=shadow&&lit;q.receiveShadow=lit;G.add(q)}return G}
}
// 由上下两张曲面围成的雪层；边缘厚度为 0，自然收口
const surf=(nu,nv,top,bot)=>{const P=[],I=[];for(const[f,fl]of[[top,0],[bot,1]]){if(!f)continue;const o=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(...f(i/nu*2-1,j/nv*2-1));
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;fl?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
const pil=(u,k=8)=>sqrt(max(0,1-abs(u)**k));
const cap=(w,d,t,s=0)=>surf(10,10,(u,v)=>[u*w/2,t*pil(u,4)*pil(v,4)*(.75+.5*n2(u*2+s,v*2+s)),v*d/2],(u,v)=>[u*w/2,0,v*d/2]);

/*KIT*/
/*SCULPT*/
/* ───────── 雪地 ───────── */
// 厨房：接在后墙外的一间。x0 x1 z0 z1 是屋里墙面，dx0 dx1 是通客厅的门洞；cx 是屋脊，w 是墙到屋脊
const KT={x0:-.133,x1:.403,z0:-.768,z1:-.412,dx0:.018,dx1:.200,cx:.135,w:.30,z:-.80};
const HOUSE={x:-.02,z:-.24,s:1.22}, PATH=[[.24,.62],[.3,.9],[.17,1.200],[.14,1.500],[.24,1.850]], POND=[.98,1.02,.36];
const pathD=(x,z)=>{let m=9;for(let i=0;i<PATH.length-1;i++){const[a,b]=PATH[i],[c,d]=PATH[i+1],l=(c-a)**2+(d-b)**2,t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/l);m=min(m,hypot(x-a-(c-a)*t,z-b-(d-b)*t))}return m};
const groundB=(x,z)=>{const r=hypot(x,z);let h=(fbm(x*1.500+9,z*1.500+4)-.45)*.22+sstep(.9,1.800,r)*(.1-.12*z/2)+(fbm(x*7,z*7)-.5)*.02;
  const hx=max(0,abs(x-HOUSE.x)-.86),hz=max(0,abs(z-HOUSE.z)-.66),hm=sstep(0,.35,hypot(hx,hz));h*=mix(.06,1,hm);
  const p=sstep(.08,.24,pathD(x,z));h=mix(h*.35-.028,h,p);
  const q=hypot(x-POND[0],z-POND[1])/POND[2];qq=q+.12*sin(atan2(z-POND[1],x-POND[0])*3);h=mix(-.05-.17*(1-sstep(.5,.96,qq)),h+.03*exp(-(((q-1.200)*5)**2)),sstep(.82,1.200,qq));return G0+h};
// 摆东西的地方把雪踩平一小块，物件四脚都能着地：[x,z,半径]
const PADS=[[-.60,1.180,.112],[.665,1.395,.145],[-.40,.86,.17],[1.42,-.16,.13],[.88,.52,.085],[.630,.675,.07],[.750,.642,.055],[1.385,.635,.165],[.495,.70,.045]].map(p=>[...p,groundB(p[0],p[1])]);
const groundF=(x,z)=>{let h=groundB(x,z);const k=sstep(1.020,1.150,hypot(x-POND[0],z-POND[1])/POND[2]+.12*sin(atan2(z-POND[1],x-POND[0])*3));for(const[a,c,r,y]of PADS)h=mix(h,y,k*(1-sstep(r,r+.1,hypot(x-a,z-c))));return h};
const HN=160,HF=new Float32Array((HN+1)**2);for(let j=0;j<=HN;j++)for(let i=0;i<=HN;i++)HF[j*(HN+1)+i]=groundF(i/HN*4-2,j/HN*4-2);
let groundM,pondM;const pondU={t:uTime,pk:{value:[new T.Vector4(),new T.Vector4()]},sp:{value:[new T.Vector3(0,0,9),new T.Vector3(0,0,9)]}};
const gh=(x,z)=>{const u=clamp((x+2)/4*HN,0,HN-.01),v=clamp((z+2)/4*HN,0,HN-.01),i=u|0,j=v|0,f=u-i,g=v-j,o=j*(HN+1)+i;return mix(mix(HF[o],HF[o+1],f),mix(HF[o+HN+1],HF[o+HN+2],f),g)};
{
  const P=[],I=[],na=300,nr=190,ns=10,rs=R*.985;
  for(let j=0;j<=nr+ns;j++)for(let i=0;i<=na;i++){const a=i/na*PI*2,c=cos(a),s=sin(a);let re=1.85;for(let k=0;k<5;k++)re=sqrt(rs*rs-groundF(c*re,s*re)**2);
    if(j<=nr){const r=re*(j/nr)**.85;P.push(c*r,groundF(c*r,s*r),s*r)}else{const y=mix(groundF(c*re,s*re),-1.3,(j-nr)/ns),r=sqrt(rs*rs-y*y);P.push(c*r,y,s*r)}}
  const w=na+1;for(let j=0;j<nr+ns;j++)for(let i=0;i<na;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;I.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const m=groundM=new T.Mesh(g,M.snowG);m.receiveShadow=true;m.castShadow=true;globe.add(m);
  const wm=new T.MeshPhysicalMaterial({color:0x17708f,roughness:.07,metalness:0,envMapIntensity:2.400,ior:1.33,transparent:true,depthWrite:false});
  wm.onBeforeCompile=s=>{Object.assign(s.uniforms,pondU);worldVary(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform float t;uniform vec4 pk[2];uniform vec3 sp[2];float foam;${NOISE}
float wH(vec2 p){float h=(nn(vec3(p*13.,t*.55))-.5)*.0105+(nn(vec3(p*31.+4.,t*1.05))-.5)*.0042;
  for(int i=0;i<2;i++){vec2 r=p-pk[i].xy;float d=length(r),a=pk[i].z;h+=a*.0028*sin(d*190.-t*8.)*exp(-d*15.)*smoothstep(.02,.05,d);
    vec2 f=vec2(sin(pk[i].w),cos(pk[i].w));float s=-dot(r,f),l=abs(dot(r,vec2(f.y,-f.x)));h+=a*.0075*exp(-pow((l-.018-s*.34)/.0085,2.))*exp(-max(s,0.)*8.)*smoothstep(-.03,.03,s);
    float ag=sp[i].z,e=length(p-sp[i].xy)-.13*ag;h+=.012*sin(e*150.)*exp(-e*e*900.)*exp(-ag*1.5);}return h;}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
vec2 pc=vW.xz-vec2(${POND[0].toFixed(3)},${POND[1].toFixed(3)});float pq=length(pc)/${POND[2].toFixed(3)}+.12*sin(atan(pc.y,pc.x)*3.);float dp=1.-smoothstep(.55,1.02,pq);foam=0.;
for(int i=0;i<2;i++){vec2 r=vW.xz-pk[i].xy,f=vec2(sin(pk[i].w),cos(pk[i].w));float s=-dot(r,f),l=abs(dot(r,vec2(f.y,-f.x)));float n=nn(vec3(vW.xz*62.,t*1.2))*.5+nn(vec3(vW.xz*135.+7.,t*1.7))*.3+nn(vec3(vW.zx*290.,t*2.))*.2;
  foam+=pk[i].z*(exp(-pow((l-.018-s*.34)/.0055,2.))*exp(-max(s,0.)*8.)*smoothstep(-.03,.02,s)*1.1+exp(-pow(l/.012,2.))*exp(-max(s,0.)*9.)*smoothstep(.04,.07,s)*1.)*smoothstep(.3,.8,n);
  float ag=sp[i].z,e=length(vW.xz-sp[i].xy);foam+=exp(-pow((e-.12*ag)/.016,2.))*exp(-ag*2.2)*smoothstep(.25,.85,n)*1.2;}
float ca=pow(1.-abs(nn(vec3(vW.xz*24.+nn(vec3(vW.xz*9.,t*.3))*1.6,t*.4))*2.-1.),9.);
diffuseColor.rgb=mix(vec3(.06,.36,.45),vec3(.002,.055,.12),dp)+ca*vec3(.02,.09,.11)*(1.-.5*dp);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),clamp(foam,0.,.85));
float fz=pow(1.-abs(normalize(vViewPosition).y*0.+dot(normalize(cameraPosition-vW),vec3(0.,1.,0.))),3.);diffuseColor.a=clamp(mix(.5,.86,smoothstep(0.,.7,dp))+fz*.12+foam*.5,0.,.97);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float e=.0022;vec2 p=vW.xz;float h0=wH(p);vec2 g=vec2(wH(p+vec2(e,0.))-h0,wH(p+vec2(0.,e))-h0)/e;normal=normalize((viewMatrix*vec4(-g.x,1.,-g.y,0.)).xyz);}`)};
  const pond=pondM=new T.Mesh(new T.CircleGeometry(POND[2]*1.180,64),wm);pond.renderOrder=-1;
  pond.rotation.x=-PI/2;pond.position.set(POND[0],G0-.036,POND[1]);pond.receiveShadow=true;globe.add(pond);
}
await step(28);

/* ───────── 彩灯系统 ───────── */
const bulbs=[]; // [x,y,z,组]
const str=(b,pts,n,sag=.03,r=.0032,hang=.012)=>{for(let k=0;k<pts.length-1;k++){const A=pts[k],B=pts[k+1],P=[];const f=t=>V(mix(A.x,B.x,t),mix(A.y,B.y,t)-sin(t*PI*max(1,n/5|0))**2*sag,mix(A.z,B.z,t));
    for(let i=0;i<=24;i++)P.push(f(i/24));b.tube('wire',P,r,48,4);for(let i=0;i<n;i++){const p=f((i+.5)/n);p.y-=hang;p.applyMatrix4(b.m);bulbs.push(p)}}};
const icicles=[]; const ici=(b,A,B,n,l=.07)=>{for(let i=0;i<n;i++){const t=rnd(),p=A.clone().lerp(B,t).applyMatrix4(b.m);icicles.push([p.x,p.y,p.z,rnd(.25,1)*l*(rnd()<.15?1.500:1),rnd(.5,1)])}};

/* ───────── 小木屋 ───────── */
const B=new Batch(), panes=[];
const LR=.029;
const roof=(b,{len,half,rise,over,t=.055,trim='cream',s=0,k=1,c=''})=>{trim+=c; // 屋脊沿 x，原点在脊顶
  const th=atan2(rise,half),L=hypot(half,rise)+over;
  for(const d of[1,-1]){b.box('shingle'+c,len-.002,.026,L,0,-sin(th)*L/2,d*cos(th)*L/2,d*th,0,0);
    for(const e of[1,-1]){b.box(trim,.02,.05*k,L+.02,e*(len/2+.006),-sin(th)*L/2-.006,d*cos(th)*L/2,d*th,0,0);
      const n=round(L/(.055*k));for(let i=0;i<n;i++){const q=(i+.5)/n*L;b.cyl(trim,.022*k,.022*k,.014,12,e*(len/2+.006),-sin(th)*q-.03*k*cos(th)-.006,d*(cos(th)*q-.03*k*sin(th)),0,0,PI/2)}}
    b.box(trim,len-.008,.03,.016,0,-sin(th)*L-.004,d*cos(th)*L,d*th,0,0)}
  const e0=.05,pos=(u,v,h)=>{const wav=(.030*(n2(u*len*9+s,v>0?3:8)-.42)+.012*(n2(u*len*27+s,v>0?5:9)-.5))*k*sstep(.75,1,abs(v)),q=abs(v)*(L+.022*k)+wav,lip=.012*k*sstep(L,L+.022*k,q),y=-(sqrt(q*q+e0*e0)-e0*.6*(1-.95*sstep(.2*L,.95*L,q)))*sin(th)+.0205-lip,z=(v<0?-1:1)*q*cos(th),kk=sstep(0,.12,q);
    return[u*(len/2+.012)+.006*(n2(v*L*22+s,u>0?2:6)-.5)*sstep(.8,1,abs(u)),y+h*mix(1,cos(th),kk),z+(v<0?-1:1)*h*sin(th)*kk]};
  b.add('snow'+c,surf(96,84,(u,v)=>pos(u,v,t*pil(u,14)*pil(v,18)*(.66+.55*fbm(u*len*5+s,v*4+s)+.22*fbm(u*len*17+s,v*L*17)+.16*sstep(.55,.95,abs(v)))+.002),(u,v)=>pos(u,v,0)));
};
const span=(x0,x1,y,r,op)=>{let a=[[x0,x1]];for(const[p,q,l,h]of op)if(y+r*.55>l&&y-r*.55<h)a=a.flatMap(([m,n])=>q<=m||p>=n?[[m,n]]:[[m,p],[q,n]].filter(([i,j])=>j-i>.004));return a};
const logs=(b,x0,x1,z,y0,n,r=LR,op=[],k='log',e='logEnd')=>{for(let i=0;i<n;i++){const y=y0+r+i*r*1.940;for(const[m,q]of span(x0,x1,y,r,op)){b.cyl(k,r,r,q-m,30,(m+q)/2,y,z,0,0,PI/2);for(const x of[m,q])b.cyl(e,r*.93,r*.93,.004,30,x,y,z,0,0,PI/2)}}};
const gableLogs=(b,half,y0,rise,z,r=LR,op=[],k='log')=>{for(let y=y0+r;y<y0+rise-.02;y+=r*1.94){const w=half*(1-(y-y0)/rise)-.026;for(const[m,q]of span(-w,w,y,r,op))b.cyl(k,r,r,q-m,30,(m+q)/2,y,z,0,0,PI/2)}};
const gablePanel=(half,rise,[a,c,d,e])=>{const s=new T.Shape();s.moveTo(-half,0);s.lineTo(half,0);s.lineTo(0,rise);s.closePath();const h=new T.Path();h.moveTo(a,d);h.lineTo(a,e);h.lineTo(c,e);h.lineTo(c,d);h.closePath();s.holes.push(h);return new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false})};
const wins=[],ballsGlass=[],HM=mat4(HOUSE.x,G0,HOUSE.z,0,0,0,HOUSE.s),HI=HM.clone().invert();
const OF=[[.107,.293,0,.375],[.377,.543,.147,.333],[-.49,-.05,0,.372]],OB=[[-.398,-.202,.152,.348],[KT.dx0,KT.dx1,0,.345]],OK=[[-.045,.165,.212,.408]],OKG=[[-.056,.056,.532,.652]],OW=[[-.378,-.162,.137,.353]],OG=[[-.058,.058,.484,.62]],OS=s=>{const c=s<0?.05:0;return[[c-.093,c+.093,.124,.32]]};
/*FROST*/
const windowAt=(b,w,h,x,y,z,ry=0,{sh=true,seed:sd=0,box=true,kind='room'}={})=>b.in(mat4(x,y,z,0,ry,0),()=>{
  const f=.017;wins.push({m:HI.clone().multiply(b.m),w,h,sd,kind});
  for(const s of[-1,1]){b.box('cream',f,h+f*2,.034,s*(w/2+f/2),0,.006);b.box('cream',w+f*2,f,.034,0,s*(h/2+f/2),.006)}
  b.box('cream',.008,h,.014,0,0,.006);b.box('cream',w,.008,.014,0,h*.14,.006);
  b.box('cream',w+.075,.014,.05,0,-h/2-.022,.016);b.add('snow',cap(w+.07,.05,.024,sd),mat4(0,-h/2-.016,.018));b.add('snow',cap(w+.05,.036,.016,sd+3),mat4(0,h/2+f,.01));
  if(sh)for(const s of sh===true?[-1,1]:[sh]){const X=s*(w/2+f+.034);b.box('green',.058,h+.02,.012,X,0,.012);for(let i=0;i<7;i++)b.box('green',.044,.007,.012,X,(i-3)*h/7.500,.018,.5);b.sph('red',.007,X,h*.0,.027,1,1,.5,8)}
  if(box){b.box('plank',w+.02,.034,.04,0,-h/2-.05,.03);for(let i=0;i<9;i++){const r=rnd(.011,.016)*min(.9,w*3.9),j=rnd(-.008,.008);b.sph(i%3?'green':'red',r,(i/8-.5)*w,-h/2-.0335+r+j*.08,.0412+r)}}   // 一颗挨一颗搁在花箱沿上，靠着窗台板前缘
  const m=paneMat.clone();m.uniforms.half_={value:new T.Vector2(w/2,h/2)};m.uniforms.env.value=cubeRT.texture;m.uniforms.fr={value:frostT};m.uniforms.fx={value:sd%2?1:-1};const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.applyMatrix4(b.m);panes.push(q);
});
/*AUDB*/B.in(mat4(HOUSE.x,G0,HOUSE.z,0,0,0,HOUSE.s),()=>{
  const b=B,W=.62,D=.38,H=.46,n=8;
  // 石基与主体
  b.box('mort',W*2+.045,.085,D*2+.045,0,.0,0);
  logs(b,-W-.05,W+.05,-D,.03,n-1,LR,OB);logs(b,-W-.05,W+.05,D,.03,n-1,LR,OF);
  for(const s of[-1,1])b.in(mat4(s*W,LR*.97,0,0,PI/2,0),()=>{logs(b,-D-.05,D+.05,0,.03,n-3,LR,OS(s));logs(b,-.404,.404,0,.03+(n-3)*LR*1.940,1,LR,OS(s));logs(b,-.352,.352,0,.03+(n-2)*LR*1.940,1);gableLogs(b,D,H-.044,.42,0,LR,OG)});
  for(const s of[-1,1]){b.add('dark',gablePanel(D,.4,[-.054,.054,.056,.184]),mat4(s*W-.006,H,0,0,PI/2,0));b.box('dark',.012,.04,D*2,s*W,H-.018,0)}
  b.in(mat4(0,H+.42,0),()=>roof(b,{len:W*2+.16,half:D,rise:.42,over:.09,s:2}));
  // 前翼
  const wx=-.27,ww=.24,wz=.62;
  b.box('mort',ww*2+.045,.085,.29,wx,0,wz-.120);
  logs(b,wx-ww-.05,wx+ww+.05,wz,.03,n-3,LR,OW);logs(b,wx-.267,wx+.267,wz,.03+(n-3)*LR*1.940,1,LR,OW);logs(b,wx-.228,wx+.228,wz,.03+(n-2)*LR*1.940,1,LR,OW);logs(b,wx-.205,wx+.205,wz,.03+(n-1)*LR*1.940,1,LR,OW);for(const s of[-1,1])b.in(mat4(wx+s*ww,LR*.97,wz-.1,0,PI/2,0),()=>logs(b,-.15,.14,0,.03,n-2));
  b.in(mat4(wx,0,wz),()=>{gableLogs(b,ww,H-.01,.36,0,LR,[[-.056,.056,.505,.637]]);b.add('dark',gablePanel(ww,.34,[-.054,.054,.046,.174]),mat4(0,H,-.012))});
  {const sh=new T.Shape();sh.moveTo(-ww,0);sh.lineTo(ww,0);sh.lineTo(0,.34);b.add('dark_c',new T.ExtrudeGeometry(sh,{depth:.41,bevelEnabled:false}),mat4(wx,H,wz-.52))}
  b.in(mat4(wx,H+.36,(wz+.1+.06)/2,0,PI/2,0),()=>roof(b,{len:wz+.1-.06,half:ww,rise:.36,over:.075,s:11,c:'_c'}));
  windowAt(b,.2,.2,wx,.245,wz+LR,0,{seed:1});windowAt(b,.1,.12,wx,.57,wz+LR,0,{sh:false,seed:2,box:false,kind:'nook'});
  // 天窗
  const dx=.33;for(const s of[-1,1]){b.box('log_c',.047,.3,.2,dx+s*.0865,.62,.17);}b.box('log_c',.128,.135,.2,dx,.5375,.17);b.box('log_c',.128,.045,.2,dx,.7475,.17);b.box('dark_c',.128,.12,.08,dx,.665,.13);windowAt(b,.12,.11,dx,.665,.272,0,{sh:false,seed:3,box:false,kind:'nook'});
  b.in(mat4(dx,.87,.17,0,PI/2,0),()=>roof(b,{len:.27,half:.11,rise:.11,over:.05,t:.04,s:21,k:.5,c:'_c'}));
  {const sh=new T.Shape();sh.moveTo(-.11,0);sh.lineTo(.11,0);sh.lineTo(0,.11);b.add('cream_c',new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false}),mat4(dx,.76,.075))}
  // 门廊
  b.box('plank',.62,.05,.3,.33,.035,.53);for(let i=0;i<9;i++)b.box('plank',.004,.004,.3,.05+i*.07,.0585,.53);
  b.box('mort',.24,.03,.09,.2,.012,.71);
  for(const x of[.05,.355,.61]){b.box('cream',.03,.33,.03,x,.21,.655);b.box('cream',.046,.018,.046,x,.07,.655);b.box('cream',.046,.018,.046,x,.35,.655);
    for(const s of[-1,1])if((x>.06||s>0)&&(x<.6||s<0))b.rod('cream',V(x,.29,.655),V(x+s*.055,.36,.655),.007,.007,6)}
  b.box('cream',.6,.026,.034,.33,.365,.655);
  b.box('cream',.24,.014,.02,.485,.2,.655);b.box('cream',.24,.012,.02,.485,.09,.655);for(let i=0;i<8;i++)b.box('cream',.01,.11,.01,.385+i*.029,.145,.655);
  b.add('snow',cap(.25,.034,.018,5),mat4(.485,.206,.655));
  const pa=.29;b.box('shingle',.694,.022,.36,.33,.415,.53,pa);b.box('cream',.712,.03,.016,.33,.36,.705,pa);
  b.add('snow',surf(40,24,(u,v)=>[.33+u*.345,.428-v*.052+(.05*pil(u,12)*pil(v,10))*(.75+.5*fbm(u*3,v*3)),.53+v*.176+.014*n2(u*9,1)*max(0,v)],(u,v)=>[.33+u*.345,.426-v*.052,.53+v*.176+.014*n2(u*9,1)*max(0,v)]));
  // 门、花环、灯笼
  b.box('cream',.018,.33,.0335,.106,.215,.41325);b.box('cream',.018,.33,.0335,.2957,.215,.41325);b.box('cream',.206,.029,.0335,.2,.3825,.41325);b.box('stone',.17,.012,.07,.2,.05,.4);
  windowAt(b,.15,.17,.46,.24,D+LR,0,{seed:4,sh:false});
  for(const x of[.066,.344]){b.box('iron',.034,.006,.034,x,.315,.437);b.box('lamp',.018,.034,.018,x,.293,.437);b.box('iron',.03,.006,.03,x,.271,.437)}
  // 侧窗与后窗
  windowAt(b,.17,.18,W+LR,.25,0,PI/2,{seed:5});windowAt(b,.17,.18,-W-LR,.25,-.05,-PI/2,{seed:6});windowAt(b,.1,.12,W+LR,.58,0,PI/2,{sh:false,seed:7,box:false,kind:'gable'});windowAt(b,.1,.12,-W-LR,.58,0,-PI/2,{sh:false,seed:8,box:false,kind:'gable'});
  windowAt(b,.18,.18,-.3,.25,-D-LR,PI,{seed:9,sh:1});for(let i=0;i<18;i++)rnd();                    // 这里原来是右边那扇后窗，现在打通进厨房；随机数照旧走完，别处的东西不变样
  // 烟囱
  b.box('mort',.15,.62,.15,.42,.8,-.28);b.box('rock',.18,.03,.18,.42,1.110,-.28);b.box('dark',.09,.02,.09,.42,1.130,-.28);
  for(const[x,z,w,d]of[[0,.068,.18,.045],[0,-.068,.18,.045],[.068,0,.045,.1],[-.068,0,.045,.1]])b.add('snow',cap(w,d,.03,x*9+z),mat4(.42+x,1.124,-.28+z));
  // 木柴堆
  for(let r=0;r<4;r++)for(let i=0;i<6-r;i++){const z=-.28+i*.05+r*.025,y=.035+r*.043;b.cyl('bark',.024,.024,.13,9,-W-.12,y,z-.0,0,0,PI/2);b.cyl('logEnd',.021,.021,.134,9,-W-.12,y,z,0,0,PI/2)}
  b.add('snow',cap(.15,.18,.035,4),mat4(-W-.12,.18,-.155));
  // 冰凌与彩灯
  ici(b,V(-.03,.385,.445),V(.7,.385,.445),14);{const n=icicles.length;ici(b,V(-.7,.38,-.445),V(.7,.38,-.445),46);for(let i=icicles.length-1;i>=n;i--){const x=(icicles[i][0]-HOUSE.x)/HOUSE.s;if(x>-.225&&x<.495)icicles.splice(i,1)}}ici(b,V(0,.35,.712),V(.66,.35,.712),24,.06);
  ici(b,V(wx-ww-.05,.4,.7),V(wx,.79,.7),12,.05);ici(b,V(wx+ww+.05,.4,.7),V(wx,.79,.7),12,.05);
  str(b,[V(.0,.352,.72),V(.665,.352,.72)],13,.016);
  str(b,[V(wx-ww-.045,.392,.735),V(wx,.80,.735),V(wx+ww+.045,.392,.735)],9,.012);
  str(b,[V(.02,.395,.452),V(.7,.395,.452)],11,.0);
  for(const s of[-1,1])str(b,[V(s*.715,.39,.44),V(s*.715,.86,0),V(s*.715,.39,-.44)],11,.012);
  str(b,[V(-.7,.385,-.452),V(-.235,.385,-.452)],9,.014);str(b,[V(.505,.385,-.452),V(.7,.385,-.452)],4,.008);
  str(b,[V(dx-.145,.72,.315),V(dx,.865,.315),V(dx+.145,.72,.315)],4,.0);
/*KITOUT*/});
await step(44,'正在种圣诞树…');

/* ───────── 松枝（实例化）───────── */
const frond=(snow)=>{const P=[],N=[],C=[],n=9;const tri=(a,b,c,no,ca,cb)=>{for(const[p,k]of[[a,ca],[b,ca],[c,cb]]){P.push(p.x,p.y,p.z);N.push(no.x,no.y,no.z);C.push(...k)}};
  for(let i=0;i<n;i++){const t=i/(n-1),y=t=>.05*t-.22*t*t,s=V(0,y(t),t*.9);const l=.4*(1-t*.62);
    for(const a of[-1.5,1.5,-.55,.55]){const up=abs(a)<1,d=V(sin(a)*.8,up?.5:-.1,.75).normalize(),e=s.clone().addScaledVector(d,l*(up?.62:1)),w=.055*(1-t*.4);const no=V(sin(a)*.6,.8,.35).normalize();
      const k=.45+.55*t,white=up?snow:snow*.25,base=[mix(.05,.62,white)*k,mix(.16,.72,white)*k,mix(.09,.86,white)*k],tip=[mix(.13,.86,white),mix(.34,.93,white),mix(.17,1,white)];
      tri(V(s.x,s.y,s.z-w),V(s.x,s.y+(up?.012:0),s.z+w),e,no,base,tip)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g};
const mkFrondMat=()=>{const m=S(0xffffff,.7,{vertexColors:true,side:T.DoubleSide,envMapIntensity:.8});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};return m};
const frondMat=mkFrondMat();
const inst=(g,m,list,par,shadow=true)=>{const q=new T.InstancedMesh(g,m,list.length);list.forEach((e,i)=>{q.setMatrixAt(i,e.m||e);if(e.c)q.setColorAt(i,e.c)});q.castShadow=shadow;q.receiveShadow=shadow;q.frustumCulled=false;q.still=par===scene.userData.deck?1.5:.6;par.add(q);return q};
const orient=(p,dir,s,up=V(0,1,0),w=s)=>{const z=dir.clone().normalize(),x=up.clone().cross(z).normalize(),y=z.clone().cross(x);return new T.Matrix4().makeBasis(x,y,z).scale(V(w,w,s)).setPosition(p)};
const clumps=[],F={plain:[],frost:[],heavy:[]}; const cores=new Batch();
// 枝上的积雪：顺着枝条的弧度铺一层，边缘按松针缺口收成锯齿
const pillow=(()=>{const g=surf(6,10,(u,v)=>{const t=.10+.93*(v+1)/2,e=.70+.30*abs(cos(t*15.5)),w=.190*(1-t*.60)*e*(.86+.32*n2(t*7+3,u>0?1:6))*pil(v,5),k=(1-abs(u)**2.2)*pil(v,3);return[u*w,.05*t-.22*t*t+.012+.070*k*(1-t*.35)*(.75+.5*n2(t*6,u*2+3))-.035*abs(u)**3,t*.93]},null);return g})();
const load=(m,i,s,p)=>{const r=h2(i*1.37+s,i*.73);if(r>p)return;const q=.72+.5*h2(i+s,3.1);clumps.push(m.clone().multiply(mat4(0,0,0,0,0,0,q,.7+.7*h2(i,s),.80+.22*q)))};
const TREES=[];const tree=(x,z,h,rad,n,key,tint=1)=>{const y0=gh(x,z);cores.cyl('bark',.012*h/.6,.03*h/.6,h*.3,8,x,y0+h*.1,z);cores.add('needle',new T.ConeGeometry(rad*.6,h*.82,14),mat4(x,y0+h*.53,z));
  const tiers=h*8;for(let i=0;i<n;i++){const u=(i+.5)/n,k=1-(1-u)**.62,t=.1+.86*k;const saw=(t*tiers)%1;let r=rad*(1-t)**.88*(.8+.28*(1-saw))+.012;const a=i*2.39996+rnd(-.2,.2),L=mix(.23,.12,t)*(h/1.1)*rnd(.85,1.200);
    const s=max(.0,r-L*.8),d=V(cos(a),mix(-.42,.9,t**2.500)+rnd(-.12,.12),sin(a));const fm=orient(V(x+cos(a)*s,y0+h*t+.02,z+sin(a)*s),d,L);if(key==='heavy')load(fm,i,x+z*3,.30+.32*n2(a*1.3+x*5,t*9+z*3));F[key].push({m:fm,c:new T.Color().setHSL(.36,.1,rnd(.62,1)*tint*.9)})}
  for(let i=0;i<5;i++)F[key].push({m:orient(V(x,y0+h*.95,z),V(cos(i*1.300)*.25,1,sin(i*1.300)*.25),h*.07)});const o={x,z,h,rad,y0};TREES.push(o);return o};
M.needle=S(0x0c2a1c,.95);
const XM=tree(1.2,.22,1.22,.4,560,'plain');
for(const[x,z,h,r]of[[-1.270,-.80,1.25,.34],[-1.420,-.2,.86,.27],[-.66,-1.410,1.150,.32],[.16,-1.640,.86,.24],[.80,-1.480,1.300,.29],[.98,-1.050,1.080,.33],[1.480,-.52,.86,.27],[-1.520,.38,.6,.2],[1.150,-.68,.5,.13],[-1.000,-1.260,.65,.18]])tree(x,z,h,r,(190+h*150)|0,'heavy');

/* 圣诞树装饰 */
const jewel=(c,r=.12)=>new T.MeshPhysicalMaterial({color:c,metalness:.85,roughness:r,envMapIntensity:2.800,clearcoat:1,clearcoatRoughness:.05});
const balls=[]; const treeR=t=>XM.rad*(1-t)**.88*1.020+.01;
{const cs=[0xd4161f,0xffb52e,0x1e66c8,0xe9e9f2,0xc22a6a];for(let i=0;i<54;i++){const t=.14+.76*(1-(1-(i+.5)/54)**.7),a=i*2.4+.6,r=treeR(t)+.004;balls.push({m:mat4(XM.x+cos(a)*r,XM.y0+XM.h*t-.02,XM.z+sin(a)*r,0,0,0,mix(.029,.017,t)),c:new T.Color(cs[i%5])})}
inst(new T.SphereGeometry(1,20,14),jewel(0xffffff),balls,globe);
const P=[];for(let i=0;i<=260;i++){const u=i/260,t=.12+.8*(1-(1-u)**.75),a=u*PI*2*8;P.push(V(XM.x+cos(a)*(treeR(t)+.012),XM.y0+XM.h*t,XM.z+sin(a)*(treeR(t)+.012)))}
const c=new T.CatmullRomCurve3(P);cores.add('brass',new T.TubeGeometry(c,520,.0026,4));for(let i=0;i<120;i++)bulbs.push(c.getPointAt((i+.5)/120));}
const starShape=(n,a,b)=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const r=i%2?b:a,t=i/n*PI+PI/2;s[i?'lineTo':'moveTo'](cos(t)*r,sin(t)*r)}s.closePath();return s};
const glyphGeo=i=>{const sp=new T.ShapePath();let x0=9;for(const[k,...a]of GLYPHS[i]){for(let j=0;j<a.length;j+=2)x0=min(x0,a[j]);k==='M'?sp.moveTo(...a):k==='L'?sp.lineTo(...a):k==='Q'?sp.quadraticCurveTo(...a):k==='C'?sp.bezierCurveTo(...a):0}return new T.ExtrudeGeometry(sp.toShapes(),{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:2,curveSegments:8}).translate(-x0,0,0)};
const star=new T.Mesh(new T.ExtrudeGeometry(starShape(5,.075,.032),{depth:.008,bevelEnabled:true,bevelThickness:.018,bevelSize:.006,bevelSegments:1}),new T.MeshStandardMaterial({color:0xffc84a,metalness:1,roughness:.2,emissive:0xffa020,emissiveIntensity:1.300,envMapIntensity:2}));
star.position.set(XM.x,XM.y0+XM.h+.06,XM.z);globe.add(star);{const q=star.clone();q.position.set(0,0,0);q.rotation.y=PI/2;star.add(q)}
const glowS=(c,s,o=.6)=>{const q=new T.Sprite(new T.SpriteMaterial({map:dot,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));q.scale.setScalar(s);return q};
const starGlow=glowS(0xffb648,.5,.5);starGlow.position.copy(star.position);globe.add(starGlow);
cores.g.brass&&0;globe.add(cores.build());
await step(56,'正在堆雪人…');

/*YARD*/
/*AUDY*/
globe.add(B.build(),Y.build());panes.forEach(p=>globe.add(p));
inst(frond(.06),frondMat,F.plain,globe);inst(frond(.62),frondMat,F.heavy,globe);inst(pillow,M.snow,clumps,globe);
/*TRACKS*/
// 冰凌：一节一节冻出来的，表面有起伏，尖上收圆
inst(new T.LatheGeometry(Array.from({length:17},(_,i)=>{const t=i/16;return new T.Vector2(i?.0062*(t**.82)*(1+.05*sin(t*31+.6)+.035*sin(t*57))+.0004*sin(PI*min(1,t*6)):0,t-1)}),12),M.ice,icicles.map(([x,y,z,l,w])=>mat4(x,y,z,0,rnd(3),0,w,l,w)),globe,false);
await step(62,'正在布置客厅…');

/* 彩灯：颜色与闪烁在着色器里完成 */
const bulbU={t:uTime,mode:{value:0}};
const bulbMat=new T.ShaderMaterial({uniforms:bulbU,vertexShader:`attribute vec2 k;varying vec3 c;varying vec3 n;varying vec3 v;uniform float t,mode;
  vec3 pal(float i){return i<.5?vec3(1.,.1,.06):i<1.5?vec3(1.,.55,.1):i<2.5?vec3(.1,.9,.25):i<3.5?vec3(.12,.35,1.):vec3(1.,.15,.6);}
  void main(){float i=floor(k.x+.5);vec3 w=vec3(1.,.58,.22);float tw=.55+.45*sin(t*1.7+k.y*6.28);
    if(mode<.5)c=pal(mod(i,5.))*(.6+2.6*tw*tw);
    else if(mode<1.5)c=w*(1.+1.8*pow(.5+.5*sin(t*2.3+k.y*40.),6.));
    else{float f=fract(i*.045-t*.55);c=(.5+.5*cos(6.283*(i*.02+t*.08+vec3(0.,.33,.67))))*(.15+4.5*pow(f,3.));}
    vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:'varying vec3 c;varying vec3 n;varying vec3 v;void main(){float f=max(dot(normalize(n),v),0.);gl_FragColor=vec4(c*(.6+1.1*f*f)+vec3(.8)*pow(f,14.)*dot(c,vec3(.33)),1.);}'});
const bulbSet=(pts,s,par)=>{const g=new T.SphereGeometry(1,8,6);g.setAttribute('k',new T.InstancedBufferAttribute(new Float32Array(pts.flatMap((_,i)=>[i,rnd()])),2));return inst(g,bulbMat,pts.map(p=>mat4(p.x,p.y,p.z,0,0,0,s,s*1.350,s)),par,false)};
bulbSet(bulbs,.0094,globe);

/*ROOM*/
/*KITCHEN*/
/*PLUSH*/
/*PALMAP*/
/*PAL*/
/*CLOTH*/
/*DISC*/
/* 门：独立的活动部件，铰链在左侧 */
const door=new T.Group();{const b=new Batch(),L=[];for(let i=0;i<5;i++)rb(b,'door',.0332,.314,.016,.0022,.0172+i*.0338,.158,.001);b.box('dark',.165,.31,.004,.0855,.158,-.004);
  for(const y of[.028,.288])rb(b,'door',.16,.03,.004,.0016,.085,y,.0105);
  for(const y of[.06,.262]){b.add('iron',extr(poly([0,-.006],[.095,-.004],[.108,-.0085],[.116,-.004],[.13,0],[.116,.004],[.108,.0085],[.095,.004],[0,.006]),.0018,.0006),mat4(.003,y,.0125));for(const x of[.012,.05,.088])b.sph('iron',.0028,x,y,.015,1,1,.6,10);b.cyl('iron',.0042,.0042,.026,14,0,y,.0105);for(const e of[-1,1])b.sph('iron',.0045,0,y+e*.0145,.0105,1,1,1,10)}
  b.in(mat4(.152,.142,.0095),()=>{rb(b,'brass',.0135,.044,.0024,.001,0,-.004,0);b.add('brass',lathe([[.006,0],[.0042,.003],[.0032,.0068],[.0078,.0105],[.0088,.0148],[.006,.0184],[0,.0194]],28,true),mat4(0,0,.001,PI/2));b.cyl('dark',.0014,.0014,.001,10,0,-.016,.0015,PI/2);b.box('dark',.0012,.0045,.001,0,-.0185,.0015)});
  const c=[.085,.196,.018];for(let i=0;i<84;i++){const a=i/84*PI*2,k=i%4-1.500;L.push({m:orient(V(c[0]+cos(a)*(.04+k*.002),c[1]+sin(a)*(.04+k*.002),c[2]),V(-sin(a)+cos(a)*.62*k,cos(a)+sin(a)*.62*k,rnd(.15,.6)),rnd(.021,.029),V(0,0,1)),c:new T.Color().setHSL(.36,.1,rnd(.95,1.250))})}
  for(let i=0;i<7;i++){const a=i/7*PI*2+.55;holly(b,.0125,mat4(c[0]+cos(a)*.041,c[1]+sin(a)*.041,c[2]+.009,PI/2,a,0))}for(let i=0;i<5;i++){const a=i/5*PI*2+.95;b.sph(i%2?'brass':'red',.0056,c[0]+cos(a)*.041,c[1]+sin(a)*.041,c[2]+.0095,1,1,1,18)}
  for(let i=0;i<4;i++){const a=i/4*PI*2+.2;b.add('furD',loft([[c[0]+cos(a)*.038,c[1]+sin(a)*.038,c[2]+.005],[c[0]+cos(a)*.042,c[1]+sin(a)*.042,c[2]+.011],[c[0]+cos(a)*.045,c[1]+sin(a)*.045,c[2]+.017]],[.0035,.0052,.0012],10,9))}bow(b,'ribR',.0205,mat4(c[0],c[1]-.04,c[2]+.011));
  door.add(b.build());inst(frond(.06),frondMat,L,door);const h=new T.Group();h.applyMatrix4(HM);door.position.set(.1155,.059,.412);h.add(door);globe.add(h)}
/* 门向屋里开：转轴放在门的内侧面，开门时门扇不会切进门框 */
const DZ=.0245;for(const g of[door,doorIn]){for(const k of g.children)k.position.z+=DZ;g.position.z-=DZ;g.position.y=.0642;g.scale.y=.961}

/* ───────── 夜空、极光、月亮 ───────── */
const skyIn={value:0};          // 人在球里时，靠近地平线的夜空变透，看得见外面的小镇
{
  const sky=new T.Mesh(new T.SphereGeometry(R*.978,64,40),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{t:uTime,ins:skyIn},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;uniform float t,ins;${NOISE}
   float fb(vec3 q){return nn(q)*.55+nn(q*2.1)*.3+nn(q*4.3)*.15;}
   void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(.05,.12,.24),vec3(.008,.022,.075),smoothstep(-.3,.75,h));
    float a=atan(d.z,d.x);vec2 q=vec2(cos(a),sin(a));
    float fold=fb(vec3(q*2.6,t*.05))*.42+.1;float band=0.;vec3 au=vec3(0.);
    for(int i=0;i<3;i++){float f=float(i);float base=fold-.04+f*.17+.1*sin(a*2.+f*2.+t*.1);float x=h-base;float ray=.45+.75*nn(vec3(q*(15.+f*6.),t*.22+f*5.));float s=smoothstep(-.015,.03,x)*exp(-max(x,0.)*(5.5-f))*ray;
      au+=s*mix(vec3(.06,.85,.42),vec3(.42,.16,.85),clamp(x*3.2+f*.15,0.,1.))*(.62-f*.13);}
    c+=au*.62*(.55+.6*nn(vec3(q*1.5,t*.07+9.)));
    vec3 s=d*46.;vec3 id=floor(s);float r=hh(id);vec3 o=fract(s)-.5;float st=step(.93,r)*smoothstep(.22,.0,length(o))*(.5+.5*sin(t*(1.+3.*hh(id+2.))+r*60.));c+=st*vec3(.9,1.,1.25)*1.3*smoothstep(-.1,.3,h);
    gl_FragColor=vec4(c*.82,.92*mix(1.,.16+.84*smoothstep(-.10,.42,h),ins));}`}));
  sky.renderOrder=-5;globe.add(sky);
  const moon=new T.Mesh(new T.SphereGeometry(.15,40,28),new T.ShaderMaterial({vertexShader:'varying vec3 p;varying vec3 n;void main(){p=position*7.;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;varying vec3 n;${NOISE}void main(){float m=nn(p*2.)*.6+nn(p*5.)*.3+nn(p*12.)*.1;vec3 c=mix(vec3(.62,.66,.75),vec3(1.,.96,.84),smoothstep(.3,.62,m));gl_FragColor=vec4(c*.98*(.55+.45*normalize(n).z),1.);}`}));
  moon.position.set(-.92,1.18,-.86);globe.add(moon);const g=glowS(0x9dbcff,1.05,.4);g.position.copy(moon.position);globe.add(g);
}

/* ───────── 雪橇 ───────── */
const sled=new T.Group(); globe.add(sled); const team=[];
{
  const s=new Batch();s.in(mat4(0,0,0,0,0,0,1.050),()=>{
    const sh=new T.Shape();sh.moveTo(-.12,.03);sh.lineTo(.08,.03);sh.quadraticCurveTo(.14,.035,.15,.1);sh.quadraticCurveTo(.12,.07,.09,.075);sh.lineTo(-.02,.075);sh.quadraticCurveTo(-.06,.08,-.075,.15);sh.quadraticCurveTo(-.1,.18,-.135,.16);sh.quadraticCurveTo(-.15,.09,-.12,.03);
    s.add('red',new T.ExtrudeGeometry(sh,{depth:.11,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:8}),mat4(-.055,0,0,0,-PI/2,0));
    for(const e of[-1,1]){s.tube('brass',[V(e*.05,.0,-.15),V(e*.05,-.002,0),V(e*.05,0,.12),V(e*.05,.025,.175),V(e*.05,.06,.17),V(e*.05,.055,.15)],.0045,30,6);for(const z of[-.08,.07])s.rod('brass',V(e*.05,0,z),V(e*.05,.035,z),.004);s.tube('brass',[V(e*.063,.16,-.135),V(e*.063,.15,-.075),V(e*.063,.08,-.02),V(e*.063,.08,.09),V(e*.063,.1,.15)],.004,24,6)}
    s.sph('hay',.055,0,.13,-.085,.95,1.050,.75,14);s.box('green',.035,.035,.035,.02,.19,-.09,.3,.4);s.box('blue',.03,.03,.03,-.025,.185,-.08,.1,.9);
    s.sph('red',.04,0,.115,.0,1,1.150,.9,14);s.add('white',new T.TorusGeometry(.036,.007,6,16),mat4(0,.095,0,PI/2));s.sph('skin',.021,0,.175,.006,1,1,1,12);s.sph('white',.02,0,.162,.014,1,1.100,.8,10);s.cyl('red',.003,.022,.045,12,0,.205,-.004,-.35);s.add('white',new T.TorusGeometry(.02,.006,6,14),mat4(0,.187,.003,PI/2-.3));s.sph('white',.008,0,.226,-.014,1,1,1,8);for(const e of[-1,1])s.rod('red',V(e*.034,.135,.0),V(e*.026,.115,.055),.011,.009)});
  const g=s.build();sled.add(g);team.push([g,0,0,0]);
  const D7=[];for(let i=0;i<4;i++)for(const e of(i===3?[0]:[-1,1])){const o=new T.Object3D();sled.add(o);D7.push(o);team.push([o,.24+i*.15,e*.042,i*1.300+e])}
  const body=deerG(1,.0046),tb=new Batch();tb.in(mat4(0,HDY,HDZ),()=>antler(tb,'horn'));tackle(tb,'brass');for(const s of[-1,1])tb.sph('eyeB',.0042,s*.0148,.2545+HDY,.1290+HDZ,.72,1,1,8);const col={horn:LC('#8d7355'),ribR:LC('#c0141d'),brass:LC('#ffc046'),eyeB:LC('#0a0908')},parts=[body.toNonIndexed()];parts[0].deleteAttribute('fl');
  for(const k in tb.g)for(const g of tb.g[k]){g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(col[k],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)}
  const mg=T.mergeGeometries(parts).applyMatrix4(mat4(0,0,0,0,0,0,.62)),im=new T.InstancedMesh(mg,S(0xffffff,.72,{vertexColors:true}),7);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;sled.add(im);const no=new T.Mesh(new T.SphereGeometry(.0072*.62*1.15,12,10),M.nose);no.position.set(0,(.2415+HDY)*.62,(.178+HDZ)*.62);D7[6].add(no);
  mg.computeBoundingSphere();const bs=im.boundingSphere=new T.Sphere(V(),1);team.sync=()=>{const c=bs.center.set(0,0,0);D7.forEach((o,i)=>{o.updateMatrix();im.setMatrixAt(i,o.matrix);c.addScaledVector(o.position,1/7)});let r=0;for(const o of D7)r=max(r,o.position.distanceTo(c));bs.radius=r+mg.boundingSphere.center.length()+mg.boundingSphere.radius;im.instanceMatrix.needsUpdate=true}
}
const reinG=new T.BufferGeometry();reinG.setAttribute('position',new T.BufferAttribute(new Float32Array(2*3*2*10),3));const reins=new T.LineSegments(reinG,new T.LineBasicMaterial({color:0xe0a848}));reins.frustumCulled=false;globe.add(reins);
const orbit=(a)=>V(cos(a)*1.240,.98+.1*sin(a*2+.6)-.1*sin(a+.4),sin(a)*1.240);

/* 粒子：雪花、金粉、炊烟 */
const partMat=(px)=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:1},warm:{value:V(HOUSE.x+.1,G0+.35,.7)}},
  vertexShader:`attribute vec4 a;attribute vec3 c;varying float o;varying vec3 l;varying float kind;varying float rot;uniform float px;uniform vec3 warm;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float s=a.x*px/-m.z;gl_PointSize=clamp(s,1.6,90.);o=a.y*clamp(s/1.6,.25,1.)*mix(1.,mix(.16,.75,step(.5,a.z)),smoothstep(9.,46.,s));kind=a.z*step(9.,s);rot=a.w;float d=distance(position,warm);l=c*(1.+vec3(1.5,.7,.15)*exp(-d*d*4.));}`,
  fragmentShader:`varying float o;varying vec3 l;varying float kind;varying float rot;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),k;
   if(kind>.5){float c=cos(rot),s=sin(rot);p=mat2(c,-s,s,c)*p;float a=atan(p.y,p.x);a=abs(mod(a+.5236,1.0472)-.5236);vec2 q=r*vec2(cos(a),sin(a));k=smoothstep(.09,.03,q.y)*step(q.x,.92);k=max(k,smoothstep(.08,.03,abs(q.y-(q.x-.42)*.9))*step(.42,q.x)*step(q.x,.68));k=max(k,smoothstep(.08,.03,abs(q.y-(q.x-.66)*.9))*step(.66,q.x)*step(q.x,.84));k=max(k,smoothstep(.25,.1,r));}
   else{float g=r*(1.+.10*sin(atan(p.y,p.x)*3.+rot*5.));k=smoothstep(1.,.05,g);k=k*k*(.55+.45*smoothstep(.75,.2,g));}gl_FragColor=vec4(l,k*o);}`});
const mkPts=(n,mat,blend)=>{const g=new T.BufferGeometry();for(const[k,s]of[['position',3],['a',4],['c',3]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*s),s).setUsage(T.DynamicDrawUsage));if(blend)mat.blending=blend;const p=new T.Points(g,mat);p.frustumCulled=false;globe.add(p);return{p:g.attributes.position,a:g.attributes.a,c:g.attributes.c,g,mat}};
const NS=small?1700:3400, flakes=mkPts(NS,partMat()), fv=new Float32Array(NS*3), fd=new Float32Array(NS*3); // fd: 年龄、落地计时、大小
flakes.mat.uniforms.warm.value.set(HOUSE.x+.1,G0+.35,.75);
const spawn=(i,any)=>{const P=flakes.p.array,a=rnd(PI*2),r=sqrt(rnd())*1.85;P[i*3]=cos(a)*r;P[i*3+2]=sin(a)*r;const top=sqrt(max(0,1.9*1.9-r*r));P[i*3+1]=any?rnd(G0,top):top*rnd(.75,1);fd[i*3]=any?1:0;fd[i*3+1]=0};
for(let i=0;i<NS;i++){spawn(i,true);const g=i%23===0,big=i%9===0;fd[i*3+2]=big?rnd(.024,.040):.009+.016*rnd()**2.2;flakes.a.array[i*4]=fd[i*3+2];flakes.a.array[i*4+2]=big?1:0;flakes.a.array[i*4+3]=rnd(6);const k=rnd(.75,1.200);flakes.c.array.set(g?[1.700,1.150,.4]:[k*.92,k*.98,k*1.120],i*3)}
const ND=420,dust=mkPts(ND,partMat(),T.AdditiveBlending),dv=new Float32Array(ND*4);let di=0;for(let i=0;i<ND;i++)dv[i*4+3]=9;
const NK=26,smoke=mkPts(NK,partMat());const SM=V(HOUSE.x+.42*HOUSE.s,G0+1.150*HOUSE.s,HOUSE.z-.28*HOUSE.s);for(let i=0;i<NK;i++)smoke.c.array.set([.5,.56,.68],i*3);
await step(78,'正在雕刻底座…');

/* ───────── 底座与 AC forever ───────── */
const ped0=globe.children.length;
const baseR=y=>mix(1.98,1.83,(y+1.96)/.62);             // 字带是略收的圆台
{
  const wood=new T.MeshPhysicalMaterial({color:0xd0683a,map:texWood.clone(),roughness:.4,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.250,bumpMap:texBump,bumpScale:.4});wood.map.repeat.set(5,1);wood.map.needsUpdate=true;
  const L=(p,m)=>{const q=new T.Mesh(new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),160),m);q.receiveShadow=true;globe.add(q);return q};
  const bead=(r,y,n,s,m=gold)=>inst(new T.SphereGeometry(s,12,8),m,Array.from({length:n},(_,i)=>mat4(cos(i/n*PI*2)*r,y,sin(i/n*PI*2)*r)),globe,false);
  const ring=(r,y,h,b=.02)=>L([[r-b*2,y-h/2],[r-b*.4,y-h/2],[r,y-h/2+b],[r+.004,y],[r,y+h/2-b],[r-b*.4,y+h/2],[r-b*2,y+h/2]],gold);
  L([[1.500,TABLE],[2.2,TABLE],[2.235,TABLE+.03],[2.235,TABLE+.12],[2.205,TABLE+.16],[2.13,TABLE+.185],[2.07,TABLE+.22],[2.045,TABLE+.27],[2.02,TABLE+.3]],wood);
  L([[2.0,-1.985],[1.985,-1.965],[baseR(-1.96),-1.955],[baseR(-1.34),-1.345],[1.815,-1.325],[1.8,-1.315]],wood);
  L([[1.8,-1.25],[1.79,-1.215],[1.755,-1.18],[1.73,-1.165],[1.70,-1.15]],wood);
  L([[1.797,-1.34],[1.797,-1.22]],wood);L([[1.99,-2.04],[1.965,-1.94]],wood);
  ring(2.045,-2.0,.05);ring(1.850,-1.285,.05);ring(1.715,-1.120,.075);bead(1.770,-1.158,150,.0145);bead(2.105,TABLE+.19,120,.019);
  L([[1.640,-1.080],[1.700,-1.085]],gold);
  // 立体金字：把真实字形轮廓挤出后贴着圆台弯曲
  const textMat=gold.clone();textMat.color.set(0xffd684);textMat.roughness=.2;textMat.emissive.set(0xffae3c);textMat.emissiveIntensity=.2;textMat.envMapIntensity=1.9;textMat.roughness=.27;
  textMat.onBeforeCompile=s=>{s.uniforms.t=uTime;worldVary(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float t;').replace('#include <opaque_fragment>',`{float a=atan(vW.x,vW.z);if(vW.z<0.)a=atan(-vW.x,-vW.z);float x=a+vW.y*.35-mod(t*.42,4.2)+2.2;outgoingLight+=vec3(.62,.42,.17)*exp(-x*x*110.);}\n#include <opaque_fragment>`)};
  const gs=[];let bb=new T.Box2();for(const cm of GLYPHS){const sp=new T.ShapePath();for(const c of cm){const[k,...a]=c;k==='M'?sp.moveTo(...a):k==='L'?sp.lineTo(...a):k==='Q'?sp.quadraticCurveTo(...a):k==='C'?sp.bezierCurveTo(...a):0}
    for(let i=0;i<cm.length;i++)for(let j=cm[i].length-2;j>0;j-=2)bb.expandByPoint(new T.Vector2(cm[i][j],cm[i][j+1]));
    const g=new T.ExtrudeGeometry(sp.toShapes(),{depth:.022,bevelEnabled:true,bevelThickness:.022,bevelSize:.013,bevelSegments:4,curveSegments:14});gs.push(g)}
  const tg=T.mergeGeometries(gs),sz=bb.getSize(new T.Vector2()),ct=bb.getCenter(new T.Vector2()),sc=min(.56/sz.y,2.42/sz.x),yc=-1.650;
  for(const off of[0,PI]){const g=tg.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=(p.getX(i)-ct.x)*sc,y=(p.getY(i)-ct.y)*sc+yc,r=baseR(y)+(p.getZ(i)+.004)*sc*1.150,a=x/1.900+off;p.setXYZ(i,sin(a)*r,y,cos(a)*r)}g.computeVertexNormals();g.userData.fine=3;const m=new T.Mesh(g,textMat);globe.add(m)}
  // 浮雕雪花
  const fl=new Batch(),flake=(a,s,y=-1.650)=>fl.in(new T.Matrix4().makeRotationY(a).multiply(mat4(0,y,baseR(y)+.004,-.235,0,0,s)),()=>{for(let i=0;i<6;i++)fl.in(mat4(0,0,0,0,0,i*PI/3),()=>{fl.box('gold',.05,1,.09,0,.5,0);for(const[q,l]of[[.45,.34],[.7,.24]])for(const e of[-1,1])fl.box('gold',.042,l,.08,e*l*.36,q+l*.35,0,0,0,-e*.8);fl.add('gold',new T.OctahedronGeometry(.07),mat4(0,1.030,0))});fl.sph('gold',.13,0,0,0,1,1,.6,14)});
  M.gold=gold;for(const o of[0,PI]){flake(PI/2+o-.0+(o?0:.0),o?.25:.0001);for(const e of[-1,1]){flake(o+PI/2+e*.36,.15,-1.650+e*.03);flake(o+PI/2+e*.62,.085,-1.560);flake(o+PI/2+e*.58,.06,-1.800)}}globe.add(fl.build(false));
}
// 发条
const key=new T.Group();{const k=new Batch();k.cyl('gold',.1,.1,.02,28,0,0,.0,PI/2);k.cyl('gold',.035,.035,.24,16,0,0,.12,PI/2);k.cyl('gold',.05,.05,.03,20,0,0,.2,PI/2);for(const e of[-1,1])k.add('gold',new T.TorusGeometry(.088,.026,12,30),mat4(e*.105,0,.27,0,0,0,1.150,1,1));k.sph('gold',.045,0,0,.27,1,1,1,14);key.add(k.build(false));key.position.set(baseR(-1.650)-.005,-1.650,0);const h=new T.Group();h.add(key);key.rotation.y=PI/2;globe.add(h)}

const ped=globe.children.slice(ped0);                    // 底座的全部部件
/* ───────── 桌面：松枝花环、彩球、倒影 ───────── */
const deck=new T.Group();scene.add(deck);scene.userData.deck=deck;
{
  const g=[],bl=[],bz=[],cone=new Batch(),cs=[0xc4141e,0xffb030,0xb01020,0xe8d8c0,0x1c6b48];
  for(let i=0;i<760;i++){const a=i/760*PI*2+rnd(-.02,.02),q=rnd(PI*2),rr=.13*sqrt(rnd()),r=2.720+cos(q)*rr*1.500,y=TABLE+.09+sin(q)*rr*.6,d=V(-sin(a)+cos(a)*rnd(-1.200,1.200),rnd(-.15,.55),cos(a)+sin(a)*rnd(-1.200,1.200));g.push({m:orient(V(cos(a)*r,y,sin(a)*r),d,rnd(.24,.36)),c:new T.Color().setHSL(.36,.12,rnd(.55,1))})}
  inst(frond(.1),frondMat,g,deck,false);
  for(let i=0;i<30;i++){const a=i/30*PI*2+rnd(-.05,.05),s=rnd(.075,.125),r=2.720+rnd(-.12,.2);bl.push({m:mat4(cos(a)*r,TABLE+.13+s*.35,sin(a)*r,0,0,0,s),c:new T.Color(cs[i%5])});cone.cyl('brass',.018,.022,.03,10,cos(a)*r,TABLE+.13+s*1.380,sin(a)*r)}
  inst(new T.SphereGeometry(1,36,24),jewel(0xffffff,.09),bl,deck,false);
  for(let i=0;i<96;i++){const a=i/96*PI*2,r=2.720+.17*sin(i*2.1);bz.push(V(cos(a)*r,TABLE+.2+.03*sin(i*3.700),sin(a)*r))}bulbSet(bz,.02,deck);
  cone.add('wire',new T.TubeGeometry(new T.CatmullRomCurve3(bz,true),500,.005,4,true));
  for(let i=0;i<18;i++){const a=i/18*PI*2+.17,r=2.720+(i%2?.2:-.05);for(let k=0;k<3;k++)cone.sph('red',.03,cos(a)*r+rnd(-.04,.04),TABLE+.19+rnd(.03),sin(a)*r+rnd(-.04,.04),1,1,1,12)}
  for(let i=0;i<8;i++){const a=i/8*PI*2+.42,x=cos(a)*2.900,z=sin(a)*2.900;cone.in(mat4(x,TABLE+.12,z,1.200,a*2,0,1),()=>{for(let l=0;l<9;l++){const rr=.085*sin((l+1.200)/10.500*PI)**.8;for(let k=0;k<8;k++){const b=k/8*PI*2+l*.4;cone.add('bark',new T.SphereGeometry(.03,6,4),mat4(cos(b)*rr*.75,l*.024-.09,sin(b)*rr*.75,0,-b,.5,1.200,.35,.8))}}})}
  deck.add(cone.build(false));
}
const table=new T.Reflector(new T.CircleGeometry(4.6,96),{textureWidth:small?512:1024,textureHeight:small?512:1024,clipBias:.002,multisample:0,shader:{name:'Table',
  uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},wood:{value:null}},
  vertexShader:'uniform mat4 textureMatrix;varying vec4 u;varying vec2 p;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);p=position.xy;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse,wood;varying vec4 u;varying vec2 p;varying vec3 w;${NOISE}
   void main(){float r=length(p);float pl=floor(p.y*.9);vec2 q=vec2(p.x*.16+hh(vec3(pl,1.,2.)),p.y*.3);vec3 c=pow(texture2D(wood,q).rgb,vec3(1.35))*(.55+.5*hh(vec3(pl,3.,4.)));float gap=smoothstep(.0,.018,abs(fract(p.y*.9)-.5)-.482);c*=1.-.75*gap;
    float ao=smoothstep(2.15,3.7,r);vec3 lit=c*(vec3(.075,.05,.035)+vec3(1.,.58,.3)*.85*exp(-pow((r-3.1)*.75,2.)))*mix(.15,1.,ao);
    vec2 s=u.xy/u.w;vec3 rf=vec3(0.);float W=0.,sp=.0035+.004*clamp(r-2.2,0.,3.);for(int i=0;i<12;i++){float a=float(i)*2.4+hh(vec3(gl_FragCoord.xy,1.))*6.28,k=sqrt((float(i)+.5)/12.);rf+=min(texture2D(tDiffuse,s+vec2(cos(a),sin(a)*1.7)*k*sp).rgb,vec3(4.));W+=1.;}rf/=W;
    vec3 v=normalize(cameraPosition-w);float f=.05+.6*pow(1.-max(v.y,0.),3.);vec3 o=lit+rf*f*(1.-.6*gap);
    gl_FragColor=vec4(o,1.);}`}});
table.material.uniforms.wood.value=texWood;/* 倒影图里只有桌面露出来的那一圈会被看到：顺着倒影的视线，落点不在这一圈里的东西不画；画布也只画桌面所在的那一块 */
let mirOn=false,mirH=1;const mirE=new T.Vector3(),mirS=new T.Sphere(),mirV=new T.Vector4(),MIR=[2.0,4.6];
const mirSee=o=>{const b=o.boundingSphere||(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));mirS.copy(b).applyMatrix4(o.matrixWorld);const c=mirS.center,r=mirS.radius,y=c.y-TABLE;if(y+r<-.01)return false;const k=mirH/(mirH+max(y,0)),lo=mirH/(mirH+max(0,y-r)),dx=c.x-mirE.x,dz=c.z-mirE.z,e=r*lo+hypot(dx,dz)*(lo-k)+.12,d=hypot(mirE.x+dx*k,mirE.z+dz*k);return d+e>MIR[0]&&d-e<MIR[1]};
scene.onBeforeRender=(R_,s_,cam,rt)=>{if(!mirOn)return;mirE.setFromMatrixPosition(cam.matrixWorld);mirH=max(.02,TABLE-mirE.y);const m=table.material.uniforms.textureMatrix.value;let x0=1,y0=1,x1=0,y1=0;for(let i=0;i<24;i++){const a=i/24*PI*2;mirV.set(cos(a)*MIR[1]*1.01,sin(a)*MIR[1]*1.01,0,1).applyMatrix4(m);if(mirV.w<.05){x0=y0=0;x1=y1=1;break}const x=mirV.x/mirV.w,y=mirV.y/mirV.w;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  const w=rt.width,h=rt.height;x0=max(0,floor((x0-.035)*w));y0=max(0,floor((y0-.035)*h));x1=min(w,ceil((x1+.035)*w));y1=min(h,ceil((y1+.035)*h));rt.scissor.set(x0,y0,max(1,x1-x0),max(1,y1-y0));rt.scissorTest=true;renderer.setRenderTarget(rt);rt.scissorTest=false};
// 倒影赶在主画面之前单独画：嵌在里面画会让每种材质每帧都重新校验两遍。慢的电脑上隔帧更新
const mirror=(()=>{const f=table.onBeforeRender,fr=new T.Frustum(),m=new T.Matrix4(),s=new T.Sphere(new T.Vector3(),4.6);let n=0,tiny=null;table.onBeforeRender=()=>{};return()=>{if(!table.visible||++n%(qual.lite?3:qual.i>=2?2:1))return;camera.updateMatrixWorld();s.center.setFromMatrixPosition(table.matrixWorld);if(!fr.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(s))return;const u=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;if(qual.lite){if(!tiny){tiny=[];const b=new T.Sphere();scene.traverse(o=>{const g=o.geometry;if(!o.isMesh||!g||o===table)return;let q=o.isInstancedMesh?o.boundingSphere:(g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere));if(q&&b.copy(q).applyMatrix4(o.matrixWorld).radius<.10)tiny.push(o)})}for(const o of tiny){o.wasV=o.visible;o.visible=false}}
  mirOn=true;f.call(table,renderer,scene,camera);mirOn=false;if(qual.lite)for(const o of tiny)o.visible=o.wasV;renderer.shadowMap.needsUpdate=u}})();
table.rotation.x=-PI/2;table.position.y=TABLE;scene.add(table);
/*WORLD*/
/* ───────── 灯光 ───────── */
const hemi=new T.HemisphereLight(0x5878b8,0x2a2030,.42);scene.add(hemi);
const moonL=new T.DirectionalLight(0x9fbcff,1.35);moonL.position.set(-3.400,4.600,1.300);moonL.castShadow=true;moonL.shadow.mapSize.set(2048,2048);Object.assign(moonL.shadow.camera,{left:-2.100,right:2.100,top:2.100,bottom:-2.100,near:1,far:10});moonL.shadow.bias=-.0006;moonL.shadow.normalBias=.012;moonL.shadow.radius=3;scene.add(moonL);
const key1=new T.DirectionalLight(0xffd9a8,.5);scene.add(key1,key1.target);
const PL=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,1.800);l.position.set(x,y,z);globe.add(l);return l};
const hx=HOUSE.x,hz=HOUSE.z,hs=HOUSE.s;
const porch=PL(0xffa04a,.42,2.200,hx+.26*hs,G0+.31*hs,hz+.56*hs),win=PL(0xffa858,.36,1.900,hx-.27*hs,G0+.27*hs,hz+.84*hs),lampL=PL(0xffb060,.4,2,LAMP.x,LAMP.y+.56,LAMP.z+.02),treeL=PL(0xffc070,.32,1.700,XM.x-.12,XM.y0+.36,XM.z+.56);
PL(0xffa050,.20,1.600,hx+.10*hs,G0+.32,hz-1.02*hs);
await step(88,'正在注水、撒雪…');

/* ───────── 管线：场景 → 玻璃（解析光线与球求交）→ 泛光 → 调色 ───────── */
const HF16={type:T.HalfFloatType};
const rtA=new T.WebGLRenderTarget(4,4,{...HF16,samples:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)}),rtB=new T.WebGLRenderTarget(4,4,{...HF16,depthBuffer:false});
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const glass=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tS:{value:rtA.texture},tD:{value:rtA.depthTexture},rim:{value:rimT},env:{value:cubeRT.texture},envW:{value:worldRT.texture},iVP:{value:new T.Matrix4()},VP:{value:new T.Matrix4()},view:{value:new T.Matrix3()},cam:{value:V()},C:{value:V()},R:{value:R},px:{value:.001},kG:{value:1},t:uTime,glow:{value:V()}},
  vertexShader:VS,fragmentShader:`precision highp float;varying vec2 vUv;uniform sampler2D tS,rim;uniform highp sampler2D tD;uniform samplerCube env,envW;uniform mat4 iVP,VP;uniform mat3 view;uniform vec3 cam,C,glow;uniform float R,px,t,kG;
  vec3 wp(vec2 u,float d){vec4 p=iVP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
  vec2 pj(vec3 p){vec4 q=VP*vec4(p,1.);return clamp(q.xy/q.w*.5+.5,.001,.999);}
  const vec3 fx=vec3(-1.,1.,1.);vec3 E(mat3 d){return textureGrad(env,d[0]*fx,d[1]*fx,d[2]*fx).rgb*.45+textureGrad(envW,d[0]*fx,d[1]*fx,d[2]*fx).rgb*1.5;}
  // 每条反射方向带着它在屏幕上的变化量：先在分支外面算好，分支里就能真的跳过去，不必每个像素都把玻璃、霜、散景全算一遍
  mat3 G(vec3 d){return mat3(d,dFdx(d),dFdy(d));}
  float pane(vec3 r,vec3 c,vec2 s,float g){vec3 x=normalize(cross(vec3(0,1,0),c)),y=cross(c,x);float k=dot(r,c);if(k<=0.)return 0.;vec2 q=vec2(dot(r,x),dot(r,y))/k/s;vec2 a=smoothstep(1.,.72,abs(q));vec2 f=smoothstep(.0,.05,abs(fract(q*vec2(1.,1.5)+vec2(.0,.0))-.0)-g)*smoothstep(.0,.05,abs(fract(q*vec2(1.,1.5))-1.)-g);return a.x*a.y*f.x*f.y;}
  // 玻璃靠近底座的地方结着一圈薄霜，越往上越稀；经度接缝处自己算导数，不会露出一条线
  vec4 frost(mat3 m,vec3 rd){vec3 n=m[0];float v=(n.y+.585)/.25;if(v>1.||v<-.6)return vec4(0.);float a=atan(n.z,n.x)*.95493,k=.95493/max(1e-6,n.x*n.x+n.z*n.z),e=v>0.?4.:0.;vec2 u=vec2(a,clamp(v,0.,1.)),dx=vec2((n.x*m[1].z-n.z*m[1].x)*k,m[1].y*e),dy=vec2((n.x*m[2].z-n.z*m[2].x)*k,m[2].y*e);
    float f=textureGrad(rim,u,dx,dy).r,h=(textureGrad(rim,u+vec2(.0009,.0025),dx,dy).r-f)*smoothstep(-.02,.07,v),b=smoothstep(.22,-.2,v);f=clamp(f*smoothstep(1.,.35,v)*smoothstep(-.02,.07,v)+b*b*.30,0.,1.)*.50;return vec4(vec3(.50,.62,.84)*(.62+.9*clamp(h*1.6+.25,0.,1.)),f);}
  void main(){vec3 far=wp(vUv,.97),rd=normalize(far-cam),oc=cam-C;vec3 base=textureLod(tS,vUv,0.).rgb;float b=dot(oc,rd),c=dot(oc,oc)-R*R,h=b*b-c;
    float dc=sqrt(max(dot(oc,oc)-b*b,0.)),cov=clamp((R-dc)/(px*max(-b,.1))+.5,0.,1.);
    vec3 col=base;float dd=textureLod(tD,vUv,0.).r,D=distance(wp(vUv,dd),cam);
    if(D>20.){float co=dd>.999999?0.:.0026*smoothstep(20.,50.,D)*(1.-.45*smoothstep(80.,160.,D));if(co>0.){vec4 nq=VP*vec4(cam+rd*16.,1.);float dn=nq.z/nq.w*.5+.5;vec2 as=vec2(length(vec3(iVP[0].xyz))/length(vec3(iVP[1].xyz)),1.);as=vec2(1./as.x,1.);float wS=1.;for(int i=0;i<14;i++){float a=float(i)*2.39996,k=sqrt((float(i)+.7)/14.);vec2 u=vUv+vec2(cos(a),sin(a))*as*k*co;float q=step(dn,textureLod(tD,u,0.).r);base+=min(textureLod(tS,u,0.).rgb,vec3(9.))*q;wS+=q;}base/=wS;col=base;}}
    float s=sqrt(max(h,0.)),t1=-b+s;vec3 Q=cam+rd*t1,Ni=normalize(C-Q);mat3 gNi=G(Ni),gI=G(reflect(rd,Ni));
    #ifndef IN
    float t0=-b-s;vec3 P=cam+rd*t0,N=normalize(P-C);mat3 gN=G(N),gO=G(reflect(rd,N)),gE=G(reflect(rd,normalize(N+rd*.35)));
    if(cov>0.&&t1>0.&&b<0.&&t0>0.&&D>t0){
      float ct=clamp(-dot(N,rd),0.,1.);
      vec3 re;vec3 ior=1.+vec3(.0585,.06,.0618)*kG;               // kG：穿过玻璃前折射渐渐收平，贴到玻璃面时和球里看到的一模一样
      for(int i=0;i<3;i++){vec3 r=refract(rd,N,1./(i==0?ior.x:i==1?ior.y:ior.z));vec3 q=P+r*(-2.*dot(P-C,r));vec2 u=pj(q);if(distance(wp(u,textureLod(tD,u,0.).r),cam)<t0-.05)u=vUv;vec3 k=textureLod(tS,u,0.).rgb;if(i==0)re.r=k.r;else if(i==1)re.g=k.g;else re.b=k.b;}
      if(D>20.)re=mix(base,re,smoothstep(0.,.35,kG));
      float e=dc/R;
      col=re*mix(vec3(1.),vec3(.93,.98,1.02),.6);
      float gd=length(cross(glow-cam,rd));col+=vec3(1.,.48,.16)*.05*exp(-gd*gd*2.6)*step(distance(glow,cam)-1.2,D);        // 屋前暖雾
      float F=.035+.965*pow(1.-ct,5.);
      vec3 rf=E(gO);col=col*(1.-F*.85)+rf*F*1.15;
      if(D>t1-.12){float Fi=.02+.5*pow(1.-max(dot(Ni,-rd),0.),4.);col+=E(gI)*Fi*.2;}
      vec3 vr=reflect(view*rd,normalize(view*N));                       // 跟随视角的窗形高光
      float p1=pane(vr,normalize(vec3(-.95,.86,.42)),vec2(.36,.52),.045),p2=pane(vr,normalize(vec3(1.,-.25,.12)),vec2(.12,.6),.0);
      col+=(vec3(1.,.94,.84)*p1*.11*(.45+.55*smoothstep(-.4,.5,(view*N).y))+vec3(.75,.85,1.)*p2*.06)*smoothstep(2.4,4.6,t0);
      float rim=smoothstep(.90,.998,e);vec3 ir=.5+.5*cos(6.283*(ct*2.2+vec3(0.,.33,.67))+t*.15);
      col+=ir*rim*rim*.10;col+=vec3(.55,.75,1.)*pow(e,26.)*.22;col*=1.-.35*smoothstep(.955,.985,e)*smoothstep(1.,.985,e);
      float th=smoothstep(.942,.968,e)*smoothstep(.984,.968,e);col=col*(1.-.16*th)+E(gE)*th*.30;                          // 内外两层壁之间的亮边
      vec4 fo=frost(gN,rd),fi=frost(-gNi,rd);if(D>t1-.12)col=mix(col,fi.rgb*.8,fi.a*.55*(1.-F));col=mix(col,fo.rgb,fo.a*.9);
      if(kG<1.){vec3 pure=re;if(D>t1-.05){pure+=E(gI)*(.012+.45*pow(1.-max(dot(Ni,-rd),0.),4.));pure=mix(pure,fi.rgb*.8,fi.a*.8);}col=mix(pure,col,kG);}
      col=mix(base,col,cov);}
    #else
    if(D>t1-.05){col+=E(gI)*(.012+.45*pow(1.-max(dot(Ni,-rd),0.),4.));vec4 fi=frost(-gNi,rd);col=mix(col,fi.rgb*.8,fi.a*.8);}   // 站在球里看玻璃：越贴边反光越明显
    #endif
    gl_FragColor=vec4(max(vec3(0.),min(vec3(80.),col)),1.);}`});
// 站在球里看出去的那一份：同一段着色器去掉从球外看才有的部分。连窗外都看不见时，玻璃这一步什么也不改，直接照抄
const glassI=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,defines:{IN:1},vertexShader:VS,fragmentShader:glass.fragmentShader}),glassN=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tS:{value:rtA.texture}},vertexShader:VS,fragmentShader:'varying vec2 vUv;uniform sampler2D tS;void main(){gl_FragColor=vec4(max(vec3(0.),min(vec3(80.),texture2D(tS,vUv).rgb)),1.);}'});glassI.uniforms=glass.uniforms;
const bloom=new T.UnrealBloomPass(new T.Vector2(4,4),.42,.62,1.05);
/* 泛光：步骤、模糊核都和 UnrealBloomPass 一样。整屏都会盖住就不必先清；竖着模糊时相邻两格合成一次线性取样（权重不变，次数减半）；最后不再整屏叠回去，由调色那一步顺手加上 */
const blmY=bloom.separableBlurMaterials.map(m=>{const g=m.uniforms.gaussianCoefficients.value,o=[],w=[];let s=g[0];for(let i=1;i<g.length;i+=2){const a=g[i]+g[i+1];w.push(a);o.push((i*g[i]+(i+1)*g[i+1])/a);s+=2*a}return new T.ShaderMaterial({depthTest:false,depthWrite:false,defines:{N:o.length},uniforms:{tS:{value:null},px:{value:0},o:{value:o},w:{value:w.map(x=>x/s)},g:{value:g[0]/s}},vertexShader:VS,fragmentShader:'varying vec2 vUv;uniform sampler2D tS;uniform float px,g,o[N],w[N];void main(){vec3 c=textureLod(tS,vUv,0.).rgb*g;for(int i=0;i<N;i++){vec2 d=vec2(0.,o[i]*px);c+=(textureLod(tS,vUv+d,0.).rgb+textureLod(tS,vUv-d,0.).rgb)*w[i];}gl_FragColor=vec4(c,1.);}'})});
const blmX=new T.Vector2(1,0),blm=()=>{const b=bloom,q=b.fsQuad,go=(m,t)=>{q.material=m;renderer.setRenderTarget(t);q.render(renderer)};b.highPassUniforms.tDiffuse.value=rtB.texture;b.highPassUniforms.luminosityThreshold.value=b.threshold;go(b.materialHighPassFilter,b.renderTargetBright);let s=b.renderTargetBright;
  for(let i=0;i<b.nMips;i++){const m=b.separableBlurMaterials[i],h=b.renderTargetsHorizontal[i],v=b.renderTargetsVertical[i],y=blmY[i].uniforms;m.uniforms.colorTexture.value=s.texture;m.uniforms.direction.value=blmX;go(m,h);y.tS.value=h.texture;y.px.value=1/h.height;go(blmY[i],v);s=v}
  const c=b.compositeMaterial;c.uniforms.bloomStrength.value=b.strength;c.uniforms.bloomRadius.value=b.radius;c.uniforms.bloomTintColors.value=b.bloomTintColors;go(c,b.renderTargetsHorizontal[0])};
const fin=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tS:{value:rtB.texture},tB:{value:bloom.renderTargetsHorizontal[0].texture},t:uTime,asp:{value:1},fade:{value:0},rz:{value:new T.Vector3()}},vertexShader:VS,fragmentShader:`varying vec2 vUv;uniform sampler2D tS,tB;uniform float t,asp,fade;uniform vec3 rz;
  vec3 up(vec2 u){vec2 p=u*rz.xy,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(c+w2/w)/rz.xy,a=(c-1.)/rz.xy,b=(c+2.)/rz.xy;
   vec3 C=texture2D(tS,m).rgb,L=texture2D(tS,vec2(a.x,m.y)).rgb,R=texture2D(tS,vec2(b.x,m.y)).rgb,U=texture2D(tS,vec2(m.x,a.y)).rgb,D=texture2D(tS,vec2(m.x,b.y)).rgb;float k=w.x*w.y,l=w0.x*w.y,r=w3.x*w.y,e=w.x*w0.y,d=w.x*w3.y;
   vec3 o=(C*k+L*l+R*r+U*e+D*d)/(k+l+r+e+d);o+=(C-(L+R+U+D)*.25)*rz.z;vec3 lo=min(C,min(min(L,R),min(U,D))),hi=max(C,max(max(L,R),max(U,D)));return clamp(o,lo,hi);}
  void main(){vec2 q=vUv-.5;vec3 c;vec2 e=q*dot(q,q)*.004;vec4 b=texture2D(tB,vUv);c.r=texture2D(tS,vUv+e).r+texture2D(tB,vUv+e).r*b.a;c.g=texture2D(tS,vUv).g+b.g*b.a;c.b=texture2D(tS,vUv-e).b+texture2D(tB,vUv-e).b*b.a;if(rz.z>0.)c=max(vec3(0.),c+up(vUv)-texture2D(tS,vUv).rgb);
   c*=1.-.62*smoothstep(.35,.95,length(q*vec2(min(asp,1.4),1.)));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.1);c*=mix(vec3(.96,1.,1.05),vec3(1.05,1.,.95),smoothstep(0.,.5,l));
   gl_FragColor=vec4(c*fade,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;}`});
const fsq=new T.FullScreenQuad(glass);
let W=0,Hh=0,dpr=1,rs=1;                              // dpr 画布清晰度，rs 内部渲染比例
const maxDpr=()=>min(devicePixelRatio||1,small?1.750:2);
const size=()=>{W=innerWidth||1;Hh=innerHeight||1;const q=tierQ();dpr=forceD||min(maxDpr()*(q.up||1),sqrt(q.cap/(W*Hh)));rs=forceD?1:q.s;const cw=floor(W*dpr),ch=floor(Hh*dpr);if(canvas.width!==cw||canvas.height!==ch){renderer.setPixelRatio(dpr);renderer.setSize(W,Hh,false)}
  const w=max(2,round(W*dpr*rs)),h=max(2,round(Hh*dpr*rs));if(rtA.samples!==q.ms){rtA.samples=q.ms;rtA.dispose()}if(rtA.width!==w||rtA.height!==h){rtA.setSize(w,h);rtB.setSize(w,h);bloom.setSize(w,h)}fin.uniforms.rz.value.set(w,h,rs<.99?.16+.5*(1-rs):0);
  camera.aspect=W/Hh;camera.setViewOffset(W,Hh,0,Hh*.045,W,Hh);fin.uniforms.asp.value=camera.aspect;camera.updateProjectionMatrix();for(const s of[flakes,dust,smoke])s.mat.uniforms.px.value=h/(2*Math.tan(camera.fov*PI/360));roomU.px.value=worldU.px.value=flakes.mat.uniforms.px.value};
/* 画质档位：s 内部渲染比例，cap 画布像素上限，ms 抗锯齿，eps 简化模型允许的误差（像素），fi 炉火阴影隔几帧更新 */
const TIERS=[{s:1,cap:9e6,ms:4,eps:.5,fi:3},{s:.87,cap:9e6,ms:4,eps:.55,fi:3},{s:.76,cap:7e6,ms:4,eps:.65,fi:4},{s:.67,cap:5e6,ms:4,eps:.8,fi:6},{s:.6,cap:3.7e6,ms:2,eps:1,fi:8},{s:.55,cap:2.4e6,ms:2,eps:1.2,fi:12},{s:.5,cap:1.6e6,ms:2,eps:1.5,fi:16}];
const qual={i:0,zone:'out',by:{out:0,yard:0,room:0},pick:'auto'};let forceD=0;
/* 自己选的清晰度：up 比屏幕本身多画多少（缩回来更细），i 相当于哪一档；没选就是 auto，按帧数自己调 */
const PICKS={auto:null,ultra:{i:0,t:{s:1,cap:16e6,ms:4,eps:.4,fi:2,up:1.5}},high:{i:0},mid:{i:2},low:{i:4}},tierQ=()=>PICKS[qual.pick]?.t||TIERS[qual.i];

/* ───────── 相机与交互 ───────── */
const ctl=new T.OrbitControls(camera,canvas);
Object.assign(ctl,{enableDamping:true,dampingFactor:.06,rotateSpeed:.75,zoomSpeed:.9,minDistance:2.250,maxDistance:17,minPolarAngle:.25,maxPolarAngle:1.600,autoRotate:!calm,autoRotateSpeed:.55,screenSpacePanning:true,panSpeed:.6});
const MID=V(0,-.3,0),NEAR=V(.02,-.28,.05);ctl.target.copy(MID);
const FAR=()=>mix(52,32,sstep(.5,1,(W||innerWidth)/(Hh||innerHeight)));                       // 竖屏用更广的镜头，两侧能看到小镇
const fit=()=>{/* 让整个水晶球连同花环落在工具栏上方 */const a=(W||innerWidth)/(Hh||innerHeight),t=Math.tan(FAR()*PI/360);return clamp(max(3.150/t,(a<1?3.02:3.05)/(t*a)),6,17)};
let zoomTo=null;const dirv=V(sin(.2),.115,cos(.2)).normalize();
size();const home=fit();camera.position.copy(ctl.target).addScaledVector(dirv,calm?home:min(home*1.550,17));zoomTo=calm?null:home;
$('spin').setAttribute('aria-pressed',String(ctl.autoRotate));
addEventListener('resize',size);
let used=false;const touch=()=>{if(!used){used=true;setTimeout(()=>$('tip').classList.add('off'),1200)}};
let shakeAmp=0,turb=0;
const shake=(k=1)=>{shakeAmp=calm?0:max(shakeAmp,k);turb=max(turb,k*1.150);const P=flakes.p.array;for(let i=0;i<NS;i++){fv[i*3]+=rnd(-1,1)*k*1.100;fv[i*3+1]+=rnd(.1,2.300)*k;fv[i*3+2]+=rnd(-1,1)*k*1.100;fd[i*3+1]=0;fd[i*3]=max(fd[i*3],.4)}touch()};
canvas.addEventListener('pointerdown',()=>{zoomTo=null;touch()});canvas.addEventListener('wheel',()=>{zoomTo=null;touch()},{passive:true});canvas.addEventListener('dblclick',()=>{if(view==='out')shake()});
let lt=0;canvas.addEventListener('touchend',e=>{const n=performance.now();if(view==='out'&&e.touches.length===0&&n-lt<280)shake();lt=n},{passive:true});
/* ───────── 进屋：镜头飞过玻璃、推门而入；屋内可环顾和走动 ───────── */
const coarse=matchMedia('(pointer: coarse)').matches,TIP=coarse?{out:'拖动旋转，双指放大，双击摇一摇',in:'点哪里走到哪里，点沙发空位或餐椅坐下，点唱片机选歌，点木马骑上去'}:{out:'拖动旋转，滚轮放大，双击摇一摇',in:'WASD 走动，R 跳舞，碰到房门就会打开，走近信箱、沙发、餐椅、唱片机按 E。点一下画面，用鼠标转视角',lock:'WASD 走动，Shift 快走，移动鼠标转视角，再点一下松开鼠标'};
let view='out',fly=null,yaw=0,pitch=0,yawT=0,pitchT=0,doorA=0;const eye=V(),des=V(),look=V(),lookS=V();
const tmpM=new T.Matrix4();
const HW=(x,y,z)=>V(x,y,z).applyMatrix4(HM);
const setFov=v=>{camera.fov=v;camera.updateProjectionMatrix();const q=rtA.height/(2*Math.tan(v*PI/360));for(const s of[flakes,dust,smoke])s.mat.uniforms.px.value=q;roomU.px.value=q};
/*WALK*/
const START=[lx_(.200),lz_(1.700)],startV=()=>V(START[0],floorY(...START)+EYE,START[1]),LOOK0=[W<Hh?.190:.150,.345,.42];       // 站在院门口的小路上，望着小屋
const way=new T.CatmullRomCurve3([V(.62,.05,4.300),V(.46,-.10,3.050),V(.30,-.30,2.250),startV().applyMatrix4(HM)]);
const SEE=[.40,.262,-.075];                      // 进屋后先看到照片墙、壁炉和猫
const SA=.34,HOMEV=()=>new T.Spherical(fit(),PI/2-.115,.2), IFOV=()=>(W<Hh?74:64);
const relabel=(o=view==='out')=>{$('ename').textContent=o?'走进去':'出来';$('enter').setAttribute('aria-pressed',String(!o));const t=$('tip');t.textContent=o?TIP.out:TIP.in;document.body.classList.toggle('in',!o);t.classList.remove('off');clearTimeout(relabel.t);relabel.t=setTimeout(()=>t.classList.add('off'),7000)};
const goIn=()=>{if(view!=='out')return;zoomTo=null;ctl.enabled=false;fly={u:0,d:1,s:new T.Spherical().setFromVector3(camera.position.clone().sub(ctl.target)),c:ctl.target.clone(),v:camera.fov,w:clamp(azV,-1.2,1.2)};lookS.copy(ctl.target);view='fly';relabel();fireOn()};
const goOut=()=>{if(view!=='in')return;msLk.want=msLk.off=false;unlock();const q=eye.clone().applyMatrix4(HI);if(hypot(q.x-START[0],q.z-START[1])>.06)roam(START,LOOK0,1.900,leave);else leave()};
const leave=()=>{gl=null;fly={u:1,d:-1,s:HOMEV(),c:MID.clone()};lookS.copy(camera.position).add(camera.getWorldDirection(V()).multiplyScalar(.4));view='fly';relabel(true)};
/* 飞行路线：绕到院门正前方，再穿过玻璃落到小路上。整条线先磨圆，再按“离落点越近走得越慢”排时间，
   画面放大的快慢始终连贯，穿过玻璃时不会先冲后刹 */
const flyPath=(s,c)=>{const q=new T.Spherical().setFromVector3(way.points[0].clone().sub(c)),A=near2(q.theta-s.theta),raw=[];
  for(let i=0;i<=120;i++){const k=i/120,h=1-(1-k)*(1-k);raw.push([V().setFromSphericalCoords(mix(s.radius,q.radius,k),mix(s.phi,q.phi,h),s.theta+A*h).add(c),SA*k])}
  for(let i=1;i<=120;i++)raw.push([way.getPoint(i/120),SA+(1-SA)*i/120]);
  const len=L=>{const o=[0];for(let i=1;i<L.length;i++)o.push(o[i-1]+L[i][0].distanceTo(L[i-1][0]));return o},pick=(L,o,x)=>{let a=0,b=o.length-1;while(b-a>1){const m=a+b>>1;o[m]<=x?a=m:b=m}const k=clamp((x-o[a])/max(1e-9,o[b]-o[a]));return[L[a][0].clone().lerp(L[b][0],k),mix(L[a][1],L[b][1],k)]};
  const N=240;let o=len(raw),P=[];for(let i=0;i<=N;i++)P.push(pick(raw,o,o[240]*i/N));
  const w=P.map(([,g],i)=>.5*sstep(0,12,i)*(1-sstep(SA+.05,SA+.45,g)));for(let n=0;n<260;n++){const B=P.map(x=>[x[0].clone(),x[1]]);for(let i=1;i<N;i++){P[i][0].lerp(tmp.copy(B[i-1][0]).add(B[i+1][0]).multiplyScalar(.5),w[i]);P[i][1]=mix(B[i][1],(B[i-1][1]+B[i+1][1])/2,w[i])}}
  o=len(P);const L=o[N],e=[0];for(let i=1;i<=N;i++)e.push(e[i-1]+(o[i]-o[i-1])/(L-(o[i]+o[i-1])/2+.62)*(1+.7*(1-sstep(0,.45,(o[i]+o[i-1])/2/L))));const R=[];for(let i=0;i<=N;i++)R.push(pick(P,e,e[N]*i/N));R.T=FLYT*clamp(.55+L/17,1,1.45);return R};
const FLYT=3.8,flyStep=dt=>{const f=fly,P=f.P??=flyPath(f.s,f.c);f.u=clamp(f.u+f.d*dt/(calm?.6:P.T));const u=f.u,p=u*u*(3-2*u),x=p*240,i=min(239,floor(x));
  des.copy(P[i][0]).lerp(P[i+1][0],x-i);const g=mix(P[i][1],P[i+1][1],x-i);
  if(f.w){const t=u*P.T,a=f.w*.8*(1-exp(-t/.8))*(1-sstep(0,.85,p));des.sub(f.c).applyAxisAngle(camera.up.set(0,1,0),a).add(f.c)}       // 起飞前球在转，余势慢慢收住
  look.copy(f.c).lerp(HW(.2,.26,.4),sstep(0,.8,p)).lerp(HW(...LOOK0),sstep(.4,1,p));
  skyIn.value=sstep(SA,.92,g);const m=calm?1:1-exp(-dt*9);camera.position.lerp(des,m);lookS.lerp(look,m);camera.up.set(0,1,0);camera.lookAt(lookS);
  setFov(mix(f.v??FAR(),IFOV(),sstep(.08,1,p)));camera.near=g>SA*.8?.012:.1;camera.updateProjectionMatrix();
  glass.uniforms.kG.value=mix(1,sstep(.03,1.7,camera.position.length()-R),sstep(SA*.6,SA+.05,g));
  if(f.d>0&&u>=1&&camera.position.distanceTo(des)<.004){view='in';const d=camera.getWorldDirection(V());yaw=yawT=atan2(-d.x,-d.z);pitch=pitchT=Math.asin(d.y);eye.copy(camera.position)}
  if(f.d<0&&u<=0&&camera.position.distanceTo(des)<.05){view='out';rotK=0;glass.uniforms.kG.value=1;ctl.target.copy(f.c);ctl.enabled=true;camera.near=.1;camera.updateProjectionMatrix()}};
const solid=q=>{if(q.z<-.30||q.z<-.25&&abs(q.x-.109)<.09){q.y=clamp(q.y,.13,.34);if(q.z>-.44)q.x=clamp(q.x,KDL,KDR);else q.x=clamp(q.x,-.085,.285);q.z=max(q.z,-.650);return q}const bay=q.z>.265&&q.x>BAY[0]-.004&&q.x<BAY[1]+.004;q.set(bay?clamp(q.x,BAY[0],BAY[1]):clamp(q.x,-.5,.53),clamp(q.y,.13,bay?.33:.4),clamp(q.z,-.25,bay?BAY[2]:.265));
  for(const[x,z,a]of[[-.405,-.165,.160],[.42,-.33,.240],[.31,-.30,.215],[.53,-.30,.215],[-.09,-.34,.12],[-.500,.252,.090],...(q.y<.2?[[-.462,.075,.08]]:[]),...(q.y<.3?[[.035,.325,.06]]:[]),...(q.y<.24?[[.011,-.03,.07],[.011,.06,.07],[.122,-.03,.1],[.122,.08,.1],[.36,.216,.1],[.5,.216,.1],[.405,.046,.08],[TB[0],TB[1],.113]]:[])]){const l=hypot(q.x-x,q.z-z);if(l<a){q.x=x+(q.x-x)/l*a;q.z=z+(q.z-z)/l*a}}return q};
const walk=k=>{if(sit.st)return;gl=null;const c=cos(pitchT),d=V(-sin(yawT)*c,sin(pitchT),-cos(yawT)*c),q=eye.applyMatrix4(HI);
  if(inRoom(q)&&!(q.z+d.z*k>.25&&abs(q.x+d.x*k-.2)<.09))solid(q.addScaledVector(d,k));else{const l=hypot(d.x,d.z)||1;step1(q,d.x/l*k*1.250,d.z/l*k*1.250,.12)}q.applyMatrix4(HM)};
/* 一键到位：屋里有几个看点，点名字镜头自己走过去（触屏上也可以直接点东西） */
// [名字, 站位, 看向, 点中判定]（小屋坐标）
const IN=[['小路',null,null],['全屋',[-.015,.335,.195],SEE],
  ['小猫',[.262,.170,.000],[.292,.114,-.130],q=>hypot(q.x-.292,q.y-.114,q.z+.130)<.07],
  ['玩偶',[.425,.245,.050],[.430,.122,.200],q=>q.x>.29&&q.z>.12&&q.y>.065&&q.y<.24],
  ['照片',[.420,.370,.170],[.420,.385,-.185],q=>q.x>.25&&q.z<-.12&&q.y>.215],
  ['圣诞树',[-.120,.270,.080],[-.405,.225,-.165],q=>hypot(q.x+.405,q.z+.165)<.17],
  ['睡衣',[-.355,.280,.105],[-.490,.250,.240],q=>hypot(q.x+.5,q.z-.252)<.1],
  ['窗边',[-.270,.235,.180],[-.270,.125,.440],q=>q.z>.35&&q.x<-.08],
  ['唱片',[-.128,.256,.000],[.020,.158,.004],q=>q.x>-.03&&q.x<.055&&abs(q.z-.02)<.105&&q.y>FY+.004&&q.y<.225]];
let gl=null;
const visit=i=>{touch();if(view!=='in')return;const[,p,l]=IN[i];if(!p)return roam(START,LOOK0);const go=()=>glide(V(...p),V(...l));inRoom(eye.clone().applyMatrix4(HI))?go():roam(INSIDE,l,1,go)};
const near2=a=>a-PI*2*round(a/(PI*2));
// 屋里滑行：p 站到哪，l 看向哪（省略则保持朝向）；途中抬高越过家具，并绕开高的物件
const glide=(p,l,raw)=>{const a=eye.clone().applyMatrix4(HI);if(!raw&&a.z<-.36!==p.z<-.36){const s=a.z<-.36?-.46:-.27,c=(KDL+KDR)/2,h=clamp(a.y,.27,.30);glide(V(c,h,s),V(c,h-.02,-.73-s-(s<-.4?-.30:.10)),1);gl.via=()=>{glide(V(c,h,-.73-s),l||V(c,h-.03,s<-.4?.1:-.75),1);gl.via=()=>glide(p,l,1)};return}solid(p);let y=yawT,x=-.12;if(l){const d=l.clone().sub(p).normalize();y=yawT+near2(atan2(-d.x,-d.z)-yawT);x=Math.asin(d.y)}
  const D=a.distanceTo(p);gl={u:0,T:calm?.01:clamp(.65+D*1.500+abs(y-yawT)*.22,.7,1.900),a,b:p,m:a.z>.30!==p.z>.30&&min(a.x,p.x)<.03?V(clamp(a.z>p.z?a.x:p.x,-.40,-.14),0,.27):null,h:D>.15?max(0,.315-max(a.y,p.y)):0,y0:yawT,y1:y,x0:pitchT,x1:clamp(x,-1.100,1.200)}};
/* 院子里走到某处，或者进出房门：沿着找到的路走，眼睛看着前方，快到时转向目标 */
const INSIDE=[.225,.160];
const roam=(to,l,fast=1,then=null)=>{const a=eye.clone().applyMatrix4(HI),A=inRoom(a),Bz=inRoom({x:to[0],z:to[1]}),W=p=>[wx_(p[0]),wz_(p[1])],L=p=>[lx_(p[0]),lz_(p[1])],OUT=[.222,.530];
  if(A&&!Bz&&hypot(a.x-INSIDE[0],a.z-INSIDE[1])>.05&&(a.z<.30||a.x<.05)){glide(V(INSIDE[0],.290,INSIDE[1]),V(.2,.29,.60));gl.T/=fast;gl.then=()=>roam(to,l,fast,then);return}
  let P=[[a.x,a.z]];if(A&&!Bz)P.push([.235,.33],...trail(W(OUT),W(to)).map(L));else if(!A&&Bz)P.push(...trail(W(P[0]),W(OUT)).map(L).slice(1),[.235,.42],[.235,.30],to);else P=trail(W(P[0]),W(to)).map(L);
  if(P.length<2)P.push([P[0][0]+.0001,P[0][1]]);const c=new T.CurvePath();for(let i=1;i<P.length;i++)if(hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])>1e-5)c.add(new T.LineCurve(new T.Vector2(...P[i-1]),new T.Vector2(...P[i])));if(!c.curves.length)return then?.();const len=c.getLength();
  gl={c,len,s:0,v:clamp(len/2.300,.42,1.050)*(calm?20:fast),door:A!==Bz,l:l&&V(...l),then}};
const roamStep=(g,dt)=>{const q=eye.applyMatrix4(HI),dd=hypot(q.x-.2,q.z-.4),hold=g.door&&dd<.125&&abs(doorA)<1.12&&(q.z>.4)===(g.out??=q.z>.4),wait=g.w=(g.w??1)+((hold?0:1)-(g.w??1))*min(1,dt*(hold?9:3)),ease=min(1,.25+g.s/.10,.18+(g.len-g.s)/.16);g.s=min(g.len,g.s+g.v*ease*wait*dt);
  const p=g.c.getPointAt(g.s/g.len),k=1-exp(-dt*11),x0=q.x,z0=q.z;q.x+=(p.x-q.x)*k;q.z+=(p.y-q.z)*k;if(!inRoom(q)&&!atDoor(q))yardBump(q,x0,z0);leafBump(q);settle(q,dt,9);
  if(!g.free){const h=g.c.getPointAt(min(1,(g.s+.20)/g.len)),e=g.l?sstep(.42,.12,g.len-g.s):0;let dx=h.x-q.x,dz=h.y-q.z,yw=hypot(dx,dz)>.03?atan2(-dx,-dz):yawT,pt=-.10;if(g.l&&(e>0||g.len-g.s<.03)){const w=g.l.clone().sub(q),ly=atan2(-w.x,-w.z);yw+=near2(ly-yw)*e;pt=mix(pt,Math.asin(clamp(w.y/w.length(),-1,1)),e)}const m=1-exp(-dt*4.5);yawT+=near2(yw-yawT)*m;pitchT+=(pt-pitchT)*m}
  const end=g.s>=g.len&&hypot(p.x-q.x,p.y-q.z)<.012;eye.applyMatrix4(HM);if(end){gl=null;if(g.l&&!g.free&&!g.then){const w=g.l.clone().sub(p2.set(g.c.getPointAt(1).x,floorY(...g.c.getPointAt(1).toArray())+EYE,g.c.getPointAt(1).y));yawT+=near2(atan2(-w.x,-w.z)-yawT);pitchT=Math.asin(clamp(w.y/w.length(),-1,1))}g.then?.()}},p2=V();
const settle=(q,dt,r)=>{q.y+=(floorY(q.x,q.z)+EYE-q.y)*(1-exp(-dt*r))};
const glideStep=dt=>{const g=gl;if(g.c)return roamStep(g,dt);g.u=min(1,g.u+dt/g.T);const e=g.u*g.u*(3-2*g.u),q=g.a.clone().lerp(g.b,e);if(g.m){const i=1-e;q.x=i*i*g.a.x+2*i*e*g.m.x+e*e*g.b.x;q.z=i*i*g.a.z+2*i*e*g.m.z+e*e*g.b.z}q.y+=g.h*sin(PI*e);eye.copy(solid(q)).applyMatrix4(HM);if(!g.free){yawT=mix(g.y0,g.y1,e);pitchT=mix(g.x0,g.x1,e)}if(g.u>=1){gl=null;if(g.via){g.via();if(gl)gl.then=g.then}else g.then?.()}};
// 触屏轻点：点东西走过去看，点地板走到那里
const ray=new T.Raycaster(),aim=e=>{ray.setFromCamera(new T.Vector2(e.clientX/W*2-1,1-e.clientY/Hh*2),camera);return ray.ray};
const ping=e=>{if(calm)return;const d=document.createElement('i');d.className='ping';d.style.left=e.clientX+'px';d.style.top=e.clientY+'px';document.body.append(d);d.animate([{transform:'scale(.3)',opacity:.9},{transform:'scale(1)',opacity:0}],{duration:520,easing:'ease-out'}).onfinish=()=>d.remove()};
// 院子里：沿视线找第一个碰到的地面或东西
const tapYard=(o,e)=>{const a=o.origin,d=o.direction,p=V();{const w=V(MB.x,MB.y+.2,MB.z),t=w.clone().sub(a).dot(d);if(t>0&&p.copy(a).addScaledVector(d,t).distanceTo(w)<.075){ping(e);return mail.near?mStart():roam([lx_(MSTAND[0]),lz_(MSTAND[1])],[lx_(MB.x),(MB.y+.195-G0)/HS,lz_(MB.z)])}}for(let t=.03;t<4;t+=.006){p.copy(a).addScaledVector(d,t);if(hypot(p.x,p.z)>1.86)break;const X=lx_(p.x),Z=lz_(p.z),fy=G0+HS*floorY(X,Z);if(Z<.445&&Z>-.4&&X>.10&&X<.30&&(p.y-G0)/HS<.39){ping(e);return roam(INSIDE,SEE,1,()=>visit(1))}if(p.y<=fy||occD(p.x,p.z)<.004&&p.y<fy+.32){ping(e);return roam([lx_(p.x-d.x*.03),lz_(p.z-d.z*.03)],null)}}};
const tapIn=e=>{const o=aim(e);touch();if(ck.on)return;if(pl.w)return plEnd();if(!inRoom(eye.clone().applyMatrix4(HI)))return tapYard(o,e);ray.near=.01;ray.far=3;const h=ray.intersectObjects([inner,kin],true).find(h=>h.object.visible&&h.object.isMesh);if(!h)return;ping(e);
  const q=h.point.clone().applyMatrix4(HI);if(q.z<-.40&&!cine.w&&!sit.st){const c=eye.clone().applyMatrix4(HI),d=V(c.x-q.x,0,c.z-q.z),L=d.length()||1;return q.y<.075?glide(V(q.x,.27,q.z)):glide(V(q.x,clamp(q.y+.05,.24,.32),q.z).addScaledVector(d,min(.17,L)/L),q)}const i=IN.findIndex(s=>s[3]?.(q));if(q.distanceTo(BREST)<.036)return dia.near?dStart():(cine.w||sit.st)?undefined:glide(V(BSTAND[0],STANDY,BSTAND[1]),BREST.clone());const st_=seatAt(q);if(st_>=0&&!(sit.st===2&&sit.i===st_))return sitGo(st_);if(pl.near&&plHit(q))return plGo(pl.near);if(h.object.userData.cloth&&h.distance<.42&&pjPoke(q,o.direction))return;if(cine.w)return cineOff();if(i>0){if(IN[i][0]==='唱片'&&disc.near)return discGo();return visit(i)}if(q.z>.33&&q.x>.09&&q.x<.31)return roam([.2,.95],null);
  if(q.y<.075)return glide(V(q.x,.27,q.z));
  const c=eye.clone().applyMatrix4(HI),d=V(c.x-q.x,0,c.z-q.z),L=d.length()||1;glide(V(q.x,clamp(q.y+.03,.2,.37),q.z).addScaledVector(d,min(.2,L)/L),q)};
// 鼠标点到近处的睡衣：戳一下
const pjHit=e=>{if(mail.st||dia.st||pk.on||sit.st)return false;const o=locked()?(ray.setFromCamera(new T.Vector2(0,0),camera),ray.ray):aim(e);ray.near=.005;ray.far=.30;const h=ray.intersectObject(inner,true).find(h=>h.object.visible&&h.object.isMesh);return!!h&&!!h.object.userData.cloth&&pjPoke(h.point.clone().applyMatrix4(HI),o.direction)};
let tap=null;
canvas.addEventListener('pointerdown',e=>{tap=e.isPrimary&&e.button===0?[e.clientX,e.clientY,performance.now()]:null;if(gl)gl.free=true;sit.free=true});
canvas.addEventListener('pointerup',e=>{const k=tap;tap=null;if(view!=='in'||!k||!e.isPrimary||hypot(e.clientX-k[0],e.clientY-k[1])>9||performance.now()-k[2]>450)return;if(ck.on||dnTap(e))return;e.pointerType==='mouse'?pjHit(e)||toggleLock():tapIn(e)});
/* 鼠标转视角：点一下画面锁住鼠标，移动就是转头；再点一下或按 Esc 松开。有的环境不许锁鼠标（比如嵌在别的网页里），就改成跟随：移动即转头，靠近左右边缘会一直转 */
let unlockAt=-1e9,soft=false,edge=0;const locked=()=>document.pointerLockElement===canvas;
/* want：想用鼠标转视角（点过画面，或者用键盘走过、按过 E）。做饭、看信、选歌、翻日记时先放开鼠标，手一空下来自己接上，不用再点；off：自己点开或按 Esc 放开的，就不去抢鼠标 */
const msLk={want:false,off:false,ok:false,mine:false,pend:0,ms:false,re:false},lookFree=()=>view==='in'&&!ck.on&&!mail.st&&!dia.st&&!pk.on&&!vk.on,
 unlock=()=>{soft=false;edge=0;msLk.re=false;canvas.style.cursor='';if(locked()){msLk.mine=true;document.exitPointerLock()}},lookOff=()=>{msLk.want=false;msLk.off=true;unlock()},
 lookAsk=()=>{msLk.pend=performance.now();try{canvas.requestPointerLock?.()?.catch?.(noLock)}catch(e){noLock()}},
 lookStep=now=>{if(msLk.want&&!locked()&&!soft&&now-msLk.pend>900&&lookFree()&&document.hasFocus())lookAsk()};
const turn=(x,y)=>{if(gl)gl.free=true;sit.free=true;const k=.0021;yawT-=clamp(x,-160,160)*k;pitchT=clamp(pitchT-clamp(y,-160,160)*k,-1.100,1.200)};
const say=(m,ms)=>{const t=$('tip');t.textContent=m;t.classList.remove('off');clearTimeout(relabel.t);relabel.t=setTimeout(()=>t.classList.add('off'),ms)};
const noLock=()=>{if(!lookFree()||soft||locked())return;soft=true;sp=null;msLk.re=msLk.ok;canvas.style.cursor='move';if(!msLk.ok)say(TIP.lock||TIP.in,5000)};
const toggleLock=()=>{if(locked()||soft&&!msLk.re)return lookOff();soft=false;msLk.want=true;msLk.off=false;lookAsk()};
/* 一时没锁上（比如刚好没在按键），先用跟随顶着，下一次按键再锁 */
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')msLk.ms=true},{capture:true,passive:true});
addEventListener('keydown',e=>{if(view!=='in'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!/^Key[WASDE]$/.test(e.code))return;if(msLk.ms&&!msLk.off)msLk.want=true;if(msLk.want&&soft&&msLk.re&&lookFree()){soft=false;edge=0;canvas.style.cursor='';lookAsk()}},true);
document.addEventListener('pointerlockerror',noLock);
document.addEventListener('pointerlockchange',()=>{if(locked()){if(!lookFree()){unlock();return}if(!msLk.ok)say(TIP.lock||TIP.in,5000);msLk.ok=true;soft=false;msLk.pend=0;canvas.style.cursor='';canvas.focus({preventScroll:true})}else{unlockAt=performance.now();if(msLk.mine)msLk.mine=false;else msLk.pend=unlockAt,setTimeout(()=>{if(document.hasFocus()&&!locked()){msLk.want=false;msLk.off=true}},80)}});
document.addEventListener('mousemove',e=>{if(locked()&&view==='in')turn(e.movementX,e.movementY)});
let sp=null;canvas.addEventListener('pointermove',e=>{if(!soft||view!=='in'||e.pointerType!=='mouse')return;if(sp)turn((e.clientX-sp[0])*1.500,(e.clientY-sp[1])*1.300);sp=[e.clientX,e.clientY];const u=e.clientX/W*2-1;edge=sstep(.78,1,abs(u))*Math.sign(u)});
canvas.addEventListener('pointerleave',()=>{sp=null;edge=0});canvas.addEventListener('pointerdown',()=>{sp=null});
const ptr=new Map();let pin=0;
canvas.addEventListener('pointerdown',e=>{if(view!=='in')return;ptr.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);pin=0});
canvas.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o||view!=='in'||soft||locked())return;const n=[e.clientX,e.clientY];ptr.set(e.pointerId,n);
  if(ptr.size===2){const[a,b]=[...ptr.values()],l=hypot(a[0]-b[0],a[1]-b[1]);if(pin)walk((l-pin)*.0016);pin=l}else{const k=camera.fov*PI/180/Hh*1.150;yawT+=(n[0]-o[0])*k;pitchT=clamp(pitchT+(n[1]-o[1])*k,-1.100,1.200)}});
for(const k of['pointerup','pointercancel'])canvas.addEventListener(k,e=>{ptr.delete(e.pointerId);pin=0});
canvas.addEventListener('wheel',e=>{if(view==='out')return;e.preventDefault();if(view==='in')walk(clamp(-e.deltaY,-120,120)*.0005)},{passive:false});
$('enter').onclick=()=>view==='out'?goIn():goOut();
const zoom=f=>{if(view!=='out'){if(view==='in')walk(f<1?.09:-.09);return}zoomTo=clamp((zoomTo||camera.position.distanceTo(ctl.target))*f,ctl.minDistance,ctl.maxDistance);touch()};
$('zin').onclick=()=>zoom(.72);$('zout').onclick=()=>zoom(1.380);$('shake').onclick=()=>shake();
$('spin').onclick=()=>{ctl.autoRotate=!ctl.autoRotate;$('spin').setAttribute('aria-pressed',String(ctl.autoRotate))};
$('lights').onclick=()=>{bulbU.mode.value=(bulbU.mode.value+1)%3;$('lname').textContent=['彩色灯','暖金灯','流光灯'][bulbU.mode.value]};
const rotBy=(da,dp)=>{if(view!=='out'){yawT-=da;pitchT=clamp(pitchT-dp,-1.100,1.200);return}const s=new T.Spherical().setFromVector3(camera.position.clone().sub(ctl.target));s.theta+=da;s.phi=clamp(s.phi+dp,ctl.minPolarAngle,ctl.maxPolarAngle);camera.position.setFromSpherical(s).add(ctl.target)};
/* 键盘走路：W/S 前后，A/D 左右横移，左右方向键转身；人有身体宽度，绕着家具走 */
const held=new Set(),vel=V(),KEY={KeyW:'u',KeyS:'d',KeyA:'l',KeyD:'r',ArrowUp:'u',ArrowDown:'d',ArrowLeft:'tl',ArrowRight:'tr',ShiftLeft:'run',ShiftRight:'run'};
// 家具占地：方的 [x,z,半宽,半深]，圆的 [x,z,半径]
const BOXES=[[.122,.025,.060,.112],[.432,.216,.130,.060],[.420,-.240,.172,.130],[-.090,-.310,.080,.030],[.030,.320,.030,.024],...[-1,1].map(s=>[TB[0]+s*.170,TB[1],.028,.029]),discBox,
  [.135,-.7225,.270,.0475],[.3545,-.590,.0485,.180],[-.0855,-.6145,.0480,.0490],[-.1080,-.4900,.0260,.0720],[.2360,-.4520,.0230,.0390]]   // 厨房：后排台面、灶台那排、冰箱、餐具柜、菜筐；下一行最后两个是垃圾桶和小餐车
,DISCS=[[.405,.046,.054],[.122,-.125,.032],[-.222,-.252,.040],[.240,-.214,.020],[-.405,-.165,.160],[-.252,-.086,.045],[-.462,.075,.068],[TB[0],TB[1],TB[2]-.004],[.2822,-.4420,.0235],[-.0360,-.4460,.0290]],BODY=.022;   // 餐桌椅扣掉 4 毫米：飘窗里侧着身子走
const bump=(q,dt)=>{const x0=q.x,z0=q.z;for(let n=0;n<3;n++){for(const[x,z,a,b]of BOXES){const dx=q.x-x,dz=q.z-z,ox=a+BODY-abs(dx),oz=b+BODY-abs(dz);if(ox>0&&oz>0){if(ox<oz)q.x+=dx<0?-ox:ox;else q.z+=dz<0?-oz:oz}}for(const[x,z,a]of DISCS){const l=hypot(q.x-x,q.z-z)||1e-6,o=a+BODY-l;if(o>0){q.x+=(q.x-x)/l*o;q.z+=(q.z-z)/l*o}}pjWall(q);q.x=clamp(q.x,-.51,.51);if(q.z<-.28){kitWall(q,x0,z0);ckBump(q);continue}if(q.z>.262){const[l,r]=q.x<.03?BAY:[.142,.258],o=max(l-q.x,q.x-r);if(o>0){if(o<.022||q.z-.262>o)q.x=clamp(q.x,l,r);else q.z=.262}if(q.x<.03)q.z=min(q.z,BAY[2])}}
  const dx=q.x-x0,dz=q.z-z0,l=hypot(dx,dz),m=.7*dt+.0005;if(l>m){q.x=x0+dx/l*m;q.z=z0+dz/l*m}return q};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=KEY[e.code];if(k){if(view==='out'&&/^(Key|Shift)/.test(e.code))return;held.add(k);zoomTo=null;touch();e.preventDefault()}else if(e.key==='+'||e.key==='=')zoom(.85);else if(e.key==='-')zoom(1.180);else if(e.key==='Escape'){if(soft)lookOff();else if(!locked()&&performance.now()-unlockAt>400){if(view==='out')say2({t:'close'});else goOut()}}else if(e.key===' '&&e.target.tagName!=='BUTTON'){if(view==='out')shake();e.preventDefault()}});
addEventListener('keyup',e=>held.delete(KEY[e.code]));addEventListener('blur',()=>held.clear());
let stride=0;                       // 走过的路程，用来做脚步起伏
// 正对着家具边角被挡住时，往近的一侧让一步，不会卡死
const skirt=(q,dt)=>{const L=hypot(vel.x,vel.z);if(L<.01)return;const x=vel.x/L,z=vel.z/L;for(const w of[.02,-.02,.04,-.04,.06,-.06]){const p=V(q.x-z*w,q.y,q.z+x*w),a=p.clone();step1(p,0,0,1);if(p.distanceTo(a)>.004)continue;step1(p,x*.02,z*.02,1);if((p.x-a.x)*x+(p.z-a.z)*z>.014){const k=Math.sign(w)*.16*dt;step1(q,-z*k,x*k,dt);return}}};
const keyStep=dt=>{const h=k=>held.has(k)?1:0;if(view==='out'){if(held.size)rotBy((h('tr')-h('tl'))*dt*1.300,(h('d')-h('u'))*dt*.8);return}if(view!=='in'){vel.set(0,0,0);return}
  const t=h('tr')-h('tl')+edge*.8;if(t){if(gl)gl.free=true;sit.free=true;yawT-=t*dt*1.600}
  if(pl.on){vel.set(0,0,0);return}
  if(sit.st===2&&!gl&&sit.i===4){rk.push=h('u')||h('d')||rk.tp?1:0;vel.set(0,0,0);return}
  if(sit.st&&!gl){if((h('u')||h('d')||h('l')||h('r'))&&sit.st===2)sitUp();vel.set(0,0,0);return}
  let x=h('r')-h('l'),y=h('u')-h('d');const l=hypot(x,y);if(l){if(gl)gl=null;x/=l;y/=l}
  const f=1-exp(-dt*9),lq=eye.clone().applyMatrix4(HI),yd=!inRoom(lq),S=(yd?.40:.27)*(held.has('run')?1.700:1);vel.x+=((-sin(yaw)*y+cos(yaw)*x)*S-vel.x)*f;vel.z+=((-cos(yaw)*y-sin(yaw)*x)*S-vel.z)*f;if(gl){vel.set(0,0,0);return}if(!l&&vel.length()<.002){vel.set(0,0,0);if(yd||lq.z>.262){settle(lq,dt,9);eye.copy(lq.applyMatrix4(HM))}return}
  const q=eye.applyMatrix4(HI),x0=q.x,z0=q.z;step1(q,vel.x*dt,vel.z*dt,dt);if(q.z>.2&&q.z<.52&&abs(q.x-.2)<.1&&abs(vel.z)>abs(vel.x)&&(q.z>.3||vel.z>0)){step1(q,(.235-q.x)*(1-exp(-dt*5)),0,dt)}settle(q,dt,yd||q.z>.262?9:3.500);stride+=hypot(q.x-x0,q.z-z0);if(dt>0&&l&&hypot(q.x-x0,q.z-z0)<hypot(vel.x,vel.z)*dt*.3){skirt(q,dt);vel.multiplyScalar(.9)}eye.applyMatrix4(HM)};

/*MAIL*/
/*TUNE*/
/*PICK*/
/*SWAP*/
/*SIT*/
/*VOL*/
/*PLAY*/
/*COOK*/
/*FIRE*/
/*DIARY*/
/*MATE*/
/*MAGIC*/
/* ───────── 逐帧模拟 ───────── */
let lastA=null,swirl=0;
const inHouse=(x,y,z)=>{const a=(x-HOUSE.x)/HOUSE.s,h=(y-G0)/HOUSE.s,c=(z-HOUSE.z)/HOUSE.s;if(h>.95||a<-.72||a>.72||c<-.92||c>.73)return false;if(abs(c)<.45&&h<.925-1.105*abs(c))return true;const kx=abs(a-KT.cx);if(c<0&&c>-.92&&kx<.37&&h<.845-1.133*kx)return true;const q=abs(a+.27);if(q<.3&&c>0&&h<.87-1.5*q)return true;return a>-.02&&c>0&&h<.45};
const simSnow=(dt,t)=>{const P=flakes.p.array,A=flakes.a.array,lim=1.920,k=1-exp(-dt*2.200);turb*=exp(-dt*.34);swirl*=exp(-dt*.9);const sw=turb*1.300+swirl;
  for(let i=0;i<NS;i++){const j=i*3;let x=P[j],y=P[j+1],z=P[j+2];const sz=fd[j+2];fd[j]=min(1,fd[j]+dt*.9);
    if(fd[j+1]>0){fd[j+1]-=dt;const o=min(1,fd[j+1]);A[i*4+1]=o*.95;if(fd[j+1]<=0)spawn(i,false);continue}
    const p=i*1.700,w=.05+turb*.42;const gx=sin(y*3.1+t*.7+p*.1)*w+sin(z*2.3-t*.9)*w,gz=cos(y*2.7-t*.6+p*.13)*w+cos(x*2.500+t*.8)*w,gy=-(.085+sz*4)*(1-min(.8,turb*.75))+sin(x*2.2+z*1.900+t*1.300)*turb*.5;
    fv[j]+=(gx-z*sw*.7-fv[j])*k;fv[j+1]+=(gy-fv[j+1])*k;fv[j+2]+=(gz+x*sw*.7-fv[j+2])*k;x+=fv[j]*dt;y+=fv[j+1]*dt;z+=fv[j+2]*dt;
    const r=sqrt(x*x+y*y+z*z);if(r>lim){const q=lim/r;x*=q;y*=q;z*=q;const n=(fv[j]*x+fv[j+1]*y+fv[j+2]*z)/(lim*lim);if(n>0){fv[j]-=x*n*1.300;fv[j+1]-=y*n*1.300;fv[j+2]-=z*n*1.300}}
    if(inHouse(x,y,z)){if(inHouse(P[j],P[j+1],P[j+2])){spawn(i,false);continue}x=P[j];y=P[j+1];z=P[j+2];if(turb>.35){fv[j]*=-.4;fv[j+1]=rnd(.2,.9);fv[j+2]*=-.4}else fd[j+1]=rnd(.4,1.800)}
    const g=gh(x,z);if(y<g+.004){y=g+.004;if(turb>.35)fv[j+1]=rnd(.3,1.300);else fd[j+1]=rnd(.6,2.600)}
    P[j]=x;P[j+1]=y;P[j+2]=z;A[i*4+1]=fd[j]*.95;A[i*4+3]+=dt*(.4+(i%5)*.2)}
  flakes.p.needsUpdate=flakes.a.needsUpdate=true};
// 一张网格里可能有几只动物：每隔一段取一个点，算镜头离最近那只有多远
const nearOf=q=>{const p=q.geometry.attributes.position,n=max(1,floor(p.count/24)),o=[];for(let i=0;i<p.count;i+=n)o.push(V(p.getX(i),p.getY(i),p.getZ(i)));return o};
let sa=2.300;const tmp=V(),tmp2=V();
const simSled=(dt,t)=>{sa-=dt*.24;const at=[];for(const[o,off,side,ph]of team){const a=sa-off/1.240,p=orbit(a),q=orbit(a-.03),d=q.clone().sub(p).normalize(),nx=V(0,1,0).cross(d).normalize();p.addScaledVector(nx,side);p.y+=off?sin(t*5+ph)*.008:0;o.position.copy(p);o.lookAt(tmp.copy(p).add(d).applyMatrix4(globe.matrixWorld));if(off)o.rotateX(sin(t*5+ph)*.09);at.push([p,side,nx])}
  team.sync();const R0=reinG.attributes.position;let i=0;const seg=(a,b)=>{R0.setXYZ(i++,a.x,a.y,a.z);R0.setXYZ(i++,b.x,b.y,b.z)};
  for(const e of[1,2]){let a=at[0][0].clone().addScaledVector(at[0][2],at[e][1]*.5);a.y+=.1;for(let k=e;k<7;k+=2){const b=at[k][0].clone();b.y+=.1;seg(a,b);a=b}const c=at[7][0].clone();c.y+=.1;seg(a,c)}reinG.setDrawRange(0,i);R0.needsUpdate=true;
  const n=dt>0?2+(rnd()<.5):0,P=dust.p.array,A=dust.a.array,C=dust.c.array;for(let q=0;q<n;q++){di=(di+1)%ND;const p=at[0][0];P.set([p.x+rnd(-.04,.04),p.y+rnd(0,.06),p.z+rnd(-.04,.04)],di*3);dv.set([rnd(-.05,.05),rnd(-.03,.05),rnd(-.05,.05),0],di*4);A[di*4]=rnd(.012,.034);A[di*4+2]=0;C.set(rnd()<.75?[2.600,1.500,.45]:[2,2.200,2.800],di*3)}
  for(let j=0;j<ND;j++){const L=dv[j*4+3]+=dt/2.600;if(L>=1){A[j*4+1]=0;continue}dv[j*4+1]-=dt*.045;for(let c=0;c<3;c++)P[j*3+c]+=dv[j*4+c]*dt;A[j*4+1]=(1-L)**1.500*(.55+.45*sin(t*14+j*2.100))}
  dust.p.needsUpdate=dust.a.needsUpdate=dust.c.needsUpdate=true};
const simSmoke=t=>{for(let i=0;i<NK;i++){const u=(t*.085+i/NK)%1,j=i*3;smoke.p.array.set([SM.x+u*u*.34+sin(u*9+i)*.022*u*2,SM.y+u*.62,SM.z+cos(u*7+i*2)*.03*u*2],j);smoke.a.array.set([.05+u*.26,sin(PI*min(1,u*1.080))**1.200*.13,0,0],i*4)}smoke.p.needsUpdate=smoke.a.needsUpdate=true};

/*LOD*/
/* ───────── 主循环 ───────── */
renderer.shadowMap.autoUpdate=false;
/* 月光阴影：院子里不动的东西只拍一次，存成底片；以后每帧只画雪橇、企鹅、浮冰和房门，再叠上底片。
   上一帧的影子图留着不清，只把会动的东西刚离开、正要去的那几小块换回底片，别处一个像素都不用动 */
const shK={st:0,L:[],D:[],base:null,R:[],keep:false,full:true,did:false};
const plate=(()=>{const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(64*12),3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);g.setIndex(Array.from({length:64},(_,i)=>[0,1,2,2,1,3].map(k=>i*4+k)).flat());const m=new T.Mesh(g,new T.ShaderMaterial({colorWrite:false,depthWrite:false,shadowSide:T.DoubleSide,vertexShader:'void main(){gl_Position=vec4(2.,2.,2.,1.);}',fragmentShader:'void main(){discard;}'}));
  m.customDepthMaterial=new T.ShaderMaterial({depthFunc:T.AlwaysDepth,uniforms:{m:{value:null}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`#include <packing>
uniform highp sampler2D m;void main(){vec4 v=texelFetch(m,ivec2(gl_FragCoord.xy),0);gl_FragColor=v;gl_FragDepth=min(1.,unpackRGBAToDepth(v));}`});m.frustumCulled=false;m.castShadow=true;m.visible=false;scene.children.unshift(m);m.parent=scene;return m})();   // 排在最前面：先铺底片，再画会动的
{const f=renderer.clear.bind(renderer);renderer.clear=(...a)=>{const m=moonL.shadow.map;if(m&&renderer.getRenderTarget()===m){shK.did=true;if(shK.keep)return}f(...a)}}   // did：这张影子图真的画过了（外面看不见时整间院子不画，方块要攒着）
// 会动的东西在影子图上占的方块：每一样取这一帧和上次画的时候的并集，四周多留几个格子
const shRect=()=>{const P=plate.geometry.attributes.position,a=P.array;let n=0;const put=(x0,y0,x1,y1)=>{x0=max(-1,x0);y0=max(-1,y0);x1=min(1,x1);y1=min(1,y1);if(x1<=x0||y1<=y0)return;a.set([x0,y0,0,x1,y0,0,x0,y1,0,x1,y1,0],n++*12)},c=moonL.shadow.camera;tmpM.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);if(shK.did)shK.full=false;
  for(const q of shK.R){q.g.updateWorldMatrix(true,true);let x0=9,y0=9,x1=-9,y1=-9;for(const o of q.L){const s=o.isInstancedMesh?(o.computeBoundingSphere(),o.boundingSphere):(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));sphS.copy(s).applyMatrix4(o.matrixWorld);const r=sphS.radius*1.15/2.1+.006;tmp.copy(sphS.center).applyMatrix4(tmpM);x0=min(x0,tmp.x-r);y0=min(y0,tmp.y-r);x1=max(x1,tmp.x+r);y1=max(y1,tmp.y+r)}
    if(shK.did)q.p=q.n;q.n=[x0,y0,x1,y1];const p=q.p;if(!shK.full)p?put(min(x0,p[0]),min(y0,p[1]),max(x1,p[2]),max(y1,p[3])):put(x0,y0,x1,y1)}
  if(shK.full){n=0;put(-1,-1,1,1)}shK.did=false;P.needsUpdate=true;plate.geometry.setDrawRange(0,n*6)};
// 两张影子图都带上深度贴图：着色时用显卡自带的比较取样，四次抵原来的十六次
{const mk=()=>{const d=new T.DepthTexture(2048,2048,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;return new T.WebGLRenderTarget(2048,2048,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:d})};moonL.shadow.map=mk();shK.base=mk();moonL.shadow.camera.updateProjectionMatrix();MND.value=moonL.shadow.map.depthTexture}
const moonStep=()=>{moonStep_();MND.value=moonL.shadow.map.depthTexture};
const moonStep_=()=>{const S=moonL.shadow,on=(a,v)=>{for(const o of a)o.castShadow=v};renderer.shadowMap.needsUpdate=true;shK.keep=false;
  if(!shK.L.length){const mv=[sled,...pengs,...floes,door,key,mailLid,ltr3,...pals.map(p=>p.g)],G=new Map();scene.traverse(o=>{if(!o.castShadow||!o.isMesh||o===plate)return;let p=o,d=null;while(p){if(mv.includes(p))d=p;p=p.parent}if(d){shK.D.push(o);(G.get(d)??G.set(d,[]).get(d)).push(o)}else shK.L.push(o)});for(const p of pals)p.g.traverse(o=>{if(o.isMesh&&o.castShadow&&!shK.D.includes(o)){shK.D.push(o);(G.get(p.g)??G.set(p.g,[]).get(p.g)).push(o)}});shK.R=[...G].map(([g,L])=>({g,L,p:null,n:null}))}
  if(shakeAmp>0||tick<5){if(shK.st!==0){shK.st=0;on(shK.L,true);plate.visible=false}return}      // 摇晃时整座院子都在动，照常全画
  if(shK.st===0){shK.st=1;shK.did=false;on(shK.L,true);on(shK.D,false);plate.visible=false;if(shK.base){const b=S.map;S.map=shK.base;shK.base=b}return}   // 这一帧只拍不动的
  if(shK.st===1){if(!shK.did)return;shK.st=2;shK.full=true;shK.did=false;const b=S.map;S.map=shK.base;shK.base=b;plate.customDepthMaterial.uniforms.m.value=b.texture;on(shK.L,false);on(shK.D,true);plate.visible=true;}shRect();shK.keep=!!S.map};
// 先近后远地画：近处的先占住像素，后面被挡住的就不用再算颜色。只排不透明的东西，画面不变
let zSort=false;renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(zSort?a.z-b.z:a.material.id-b.material.id||a.z-b.z)||a.id-b.id);   // 人在屋外时院子严格按远近排
const shell=[];inner.traverse(o=>{if(o.isMesh&&(o.material===M.iLog||o.material===M.iEnd||o.material===M.iCeil||/^iFl/.test(Object.keys(M).find(k=>M[k]===o.material)||'')))shell.push(o)});
groundM.renderOrder=40;world.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.renderOrder===0)o.renderOrder=50});let shIn=null;
// 人在屋外时，先把外墙和屋顶的深度垫进去：除了门窗洞，屋里别处都不再上色
const veil=[];globe.updateMatrixWorld(true);{const mt=new T.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:4}),iv=globe.matrixWorld.clone().invert();globe.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&(o.material===M.log||o.material===M.shingle)){const q=new T.Mesh(o.geometry,mt);q.matrixAutoUpdate=false;q.matrix.multiplyMatrices(iv,o.matrixWorld);q.renderOrder=-50;q.visible=false;veil.push(q)}});for(const q of veil)roomRoot.add(q)}
/* 人在屋里时先铺一遍深度：把不透明的家具、墙、布料只画深浅、不上色，再正式画。每个像素就只给最前面那一层上色，被沙发和帘子挡住的木纹、绒布不用白算。
   替身和原物共用模型和位置，精度档位也一起变；会变形、镂空、半透明的不参加 */
const preL=[],preMk=()=>{const mk=()=>[T.FrontSide,T.BackSide,T.DoubleSide].map(side=>new T.MeshBasicMaterial({colorWrite:false,side,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})),mt=mk(),mi=mk(),bad=new Set(veil),none=T.Object3D.prototype.onBeforeRender;
  for(const[root,at]of[[inner,roomRoot],[kin,kitRoot]]){const L=[];root.traverse(o=>{const m=o.material,G=o.geometry;if(!o.isMesh||o.isSkinnedMesh||bad.has(o)||Array.isArray(m)||m.isShaderMaterial||m.transparent||m.alphaTest>0||m.alphaMap||m.alphaHash||m.colorWrite===false||m.depthWrite===false||m.depthTest===false||m.clippingPlanes||m.displacementMap||m.polygonOffset||o.onBeforeRender!==none&&!o.lodH||G.isInstancedBufferGeometry||Object.keys(G.morphAttributes).length||o.renderOrder<0&&!shell.includes(o)||!m.keepPos&&/begin_vertex|transformed|gl_Position|discard|gl_FragDepth/.test(String(m.onBeforeCompile)))return;if(!G.boundingSphere)G.computeBoundingSphere();if(o.isInstancedMesh){if(o.count<4||o.morphTexture)return}else if(G.boundingSphere.radius<.012)return;L.push(o)});
   const g=new T.Group();g.visible=false;g.matrixAutoUpdate=false;at.add(g);for(const o of L){const I=o.isInstancedMesh,q=I?new T.InstancedMesh(o.geometry,mi[o.material.side],0):new T.Mesh(o.geometry,mt[o.material.side]);if(I)q.instanceMatrix=o.instanceMatrix;q.matrixAutoUpdate=q.matrixWorldAutoUpdate=false;q.matrixWorld=o.matrixWorld;q.frustumCulled=o.frustumCulled;q.renderOrder=-60;q.userData.pre=o;if(o.lodH){q.onBeforeRender=o.onBeforeRender;q.onAfterRender=o.onAfterRender}g.add(q)}preL.push([g,L])}},
 preSet=(k,on)=>{const e=preL[k];if(!e)return;e[0].visible=on;if(!on)return;const c=e[0].children;for(let i=0;i<c.length;i++){const q=c[i],o=q.userData.pre;let v=!o.hid&&o.material.visible&&!o.material.transparent,p=o;while(v&&p){v=p.visible;p=p.parent}q.visible=v;if(q.geometry!==o.geometry)q.geometry=o.geometry;if(o.isInstancedMesh){q.count=o.count;q.boundingSphere=o.boundingSphere}}};
const lqS=V(),fruS=new T.Frustum(),sphS=new T.Sphere(),opn=[];
const openSeen=()=>{if(!opn.length){for(const q of wins)opn.push([V(0,0,0).applyMatrix4(q.m),q.m.clone().invert(),hypot(q.w,q.h)/2+.05]);opn.push([V(.2,.21,.4),null,.235])}
  tmpM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fruS.setFromProjectionMatrix(tmpM);const l=lqS.copy(camera.position).applyMatrix4(HI),inn=inRoom(l);
  for(const[c,iv,r]of opn){if(!inn&&(iv?tmp.copy(l).applyMatrix4(iv).z<-.06:l.z<.36||doorA===0&&l.z>.75))continue;sphS.center.copy(c).applyMatrix4(HM).applyMatrix4(globe.matrixWorld);sphS.radius=r*HOUSE.s;if(fruS.intersectsSphere(sphS))return true}return false};
/* 厨房和正屋互相只能从门洞里看见；在屋外时要对着厨房的窗，或者隔着正屋望得见门洞 */
const kDoorC=V((KT.dx0+KT.dx1)/2,.20,-.38),kSph=(c,r)=>{sphS.center.copy(c).applyMatrix4(HM).applyMatrix4(globe.matrixWorld);sphS.radius=r*HOUSE.s;return fruS.intersectsSphere(sphS)};
const kitSeen=(l,inH,see)=>{if(inKit(l))return true;if(kSph(kDoorC,.185)&&(inH||see))return true;if(!inH)for(let i=0;i<wins.length;i++)if(/^kit/.test(wins[i].kind)&&tmp.copy(l).applyMatrix4(opn[i][1]).z>-.06&&kSph(opn[i][0],opn[i][2]))return true;return false};
/* 隔着墙看：屋里和屋外互相只能从门窗洞里看见。物件的视线圆和每个洞口都不重叠，就肯定被墙挡着，不用画；影子照常投 */
const via=[],vN=new T.Vector3();let viaOn=true;
const viaSet=()=>{via.length=0;openSeen();const inn=inRoom(lqS.copy(camera.position).applyMatrix4(HI)),l=lqS.clone(),cp=camera.position;
  for(const[c,iv,r]of opn){if(!inn&&(iv?tmp.copy(l).applyMatrix4(iv).z<-.06:l.z<.36||doorA===0&&l.z>.75))continue;const w=c.clone().applyMatrix4(HM).applyMatrix4(globe.matrixWorld).sub(cp),d=w.length(),R=r*HOUSE.s*1.08;via.push({w:w.divideScalar(max(d,1e-6)),b:d>R?Math.asin(R/d):9})}};
const viaSee=(c,r)=>{vN.copy(c).sub(camera.position);const d=vN.length();if(d<=r)return true;const a=Math.asin(r/d);vN.divideScalar(d);for(const v of via){const m=a+v.b;if(m>=PI||vN.dot(v.w)>cos(m))return true}return false};
{const f=T.Frustum.prototype.intersectsObject;T.Frustum.prototype.intersectsObject=function(o){return o.hid&&!this.sh||mirOn&&!mirSee(o)?false:f.call(this,o)}}
const viaOf=root=>{const L=[];root.traverse(o=>{if(o.isMesh&&o.frustumCulled)L.push(o);if(o.isLight&&o.shadow)o.shadow.getFrustum().sh=true});return L};let viaIn,viaEx,viaK;
// 只透过通厨房的门洞看过去：另一间里门洞挡住的东西不画
const kVia=L=>{const s=via.splice(0),w=kDoorC.clone().applyMatrix4(HM).applyMatrix4(globe.matrixWorld).sub(camera.position),d=w.length(),R=.185*HOUSE.s*1.08;via.push({w:w.divideScalar(max(d,1e-6)),b:d>R?Math.asin(R/d):9});viaHide(L,viaOn);via.length=0;via.push(...s)};
const viaHide=(L,on)=>{for(const o of L){let h=false;if(on){const g=o.geometry,q=o.isInstancedMesh?o.boundingSphere:g.boundingSphere;if(q&&q.radius>0){sphS.copy(q).applyMatrix4(o.matrixWorld);h=!viaSee(sphS.center,sphS.radius*1.06+.012)}}o.hid=h}};
/* 自动画质：约半秒看一次帧数。慢了就按差距一次降到位；降了没用（说明瓶颈不在显卡，或屏幕本来就只刷 30 帧）就退回原档；一直很顺再试着升一档，升了又卡，下次就等更久 */
// qual.lite：处理器跟不上时打开，少做看不出来的活，清晰度不动
const gvn={js:0,t0:0,n:0,s:0,ok:0,wait:3,last:0,hold:0,from:-1,f0:0,cap:0};
const setTier=i=>{qual.by[qual.zone]=qual.i=clamp(i,0,TIERS.length-1);LOD.eps=tierQ().eps;resz=true;gvn.n=gvn.s=gvn.js=0;gvn.hold=performance.now()+350};
const zoneNow=()=>view==='fly'?qual.zone:view==='out'?'out':   // 飞行途中不换档（要重建整套画布，会顿一下），停稳了再换到那一区自己的档位
  inRoom(lqS.copy(camera.position).applyMatrix4(HI))?'room':'yard';
const govern=(now,raw)=>{const z=zoneNow();if(z!==qual.zone){qual.zone=z;gvn.from=-1;gvn.ok=0;if(qual.by[z]!==qual.i)setTier(qual.by[z]);else gvn.n=gvn.s=gvn.js=0;return}
  if(now<gvn.hold||raw>2.5){return}gvn.n++;gvn.s+=min(raw,1);gvn.js+=gvn.j||0;if(gvn.s<.45||gvn.n<(gvn.s>1?2:8))return;const f=gvn.s/gvn.n,cpu=gvn.js/gvn.n>f*.6;gvn.n=gvn.s=gvn.js=0;if((SW.on||cine.w||pl.w||sit.st&1)&&f<.031||view==='fly'&&f<.05)return;                    // 换唱片、坐下的过程中不切清晰度，免得动作中间顿一下

  if(PICKS[qual.pick]){gvn.from=-1;if(f>.0215&&cpu)qual.lite=1;return}
  if(gvn.from>=0){const a=gvn.from,w=gvn.f0;gvn.from=-1;if(qual.i>a&&f>w*.93&&(f<.045||cpu)){gvn.cap=now+25e3;gvn.wait=max(gvn.wait,8);setTier(a);return}}        // 降了没用
  if(f>.0215&&cpu){gvn.ok=0;qual.lite=1}
  else if(f>.0215&&now>gvn.cap){gvn.ok=0;if(gvn.up&&now-gvn.up<6e3)gvn.wait=min(60,gvn.wait*2.5);gvn.up=0;if(qual.i<TIERS.length-1){gvn.from=qual.i;gvn.f0=f;setTier(qual.i+(f>.055?3:f>.032?2:1))}}
  else if(f<.0178&&qual.i>0){if((gvn.ok+=f<.0115?1.8:.45)>=gvn.wait){gvn.ok=0;gvn.up=now;setTier(qual.i-1)}}else gvn.ok=0};
// 站在球里时，桌面只有在离玻璃很近、又朝外看时才露得出来；露不出来就不画它，也不画它的倒影
const rimSeen=()=>{const p=camera.position,h2=atan2(Math.tan(camera.fov*PI/360)*camera.aspect,1),pt=abs(camera.rotation.x),w=min(PI,h2/max(.18,cos(min(1.45,pt+camera.fov*PI/360)))+.08),y=camera.rotation.y;for(let i=-6;i<=6;i++){const a=y+i/6*w,dx=-sin(a),dz=-cos(a),b=p.x*dx+p.z*dz,c=p.x*p.x+p.z*p.z-1.87*1.87;if(-b+sqrt(max(0,b*b-c))<.72)return true}return false};
/*CLEAR*/
/* 日记本翻开以后，镜头不动、屋子又压暗在书后面：把屋子画一次存成底图，之后每帧只画书。书合到快要插回书架时再接着画屋子 */
const frz={rt:null,key:'',m:0,fk:1,off:false},cpy=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tS:{value:null}},vertexShader:VS,fragmentShader:'varying vec2 vUv;uniform sampler2D tS;void main(){gl_FragColor=vec4(texture2D(tS,vUv).rgb,1.);}'});
const frzWarm=()=>{frz.rt??=(bookG.traverse(o=>o.layers.enable(3)),inner.traverse(o=>{if(o.isLight)o.layers.enable(3)}),new T.WebGLRenderTarget(4,4,{...HF16,depthBuffer:false}));if(frz.rt.width!==rtA.width||frz.rt.height!==rtA.height)frz.rt.setSize(rtA.width,rtA.height);renderer.initRenderTarget(frz.rt)};
const frzCopy=(from,to)=>{cpy.uniforms.tS.value=from.texture;fsq.material=cpy;renderer.setRenderTarget(to);fsq.render(renderer)};
const frzBook=()=>{renderer.setRenderTarget(rtA);renderer.clear();frzCopy(frz.rt,rtA);bookG.updateMatrixWorld(true);const a=inner.matrixWorldAutoUpdate;inner.matrixWorldAutoUpdate=false;camera.layers.set(3);renderer.shadowMap.needsUpdate=false;rsv=1;renderer.render(inner,camera);rsv=3;camera.layers.set(0);inner.matrixWorldAutoUpdate=a;frzCopy(rtA,rtB)};
const camB=V();                                      // 人站着时镜头该在的位置。凑近看唱片、旋钮的镜头都从这里算起，不能从上一帧已经凑过去的位置接着凑，否则会先猛冲、收回时又粘住再弹开
let azV=0,rotK=1,prev=performance.now(),fade=0,tick=0,resz=false;const cW=V();
const frame=(now,force)=>{const J0=performance.now();if(resz&&!(dia.st>1&&dia.u>.27)){resz=false;size()}                    // 换分辨率放在画之前，避免闪一帧黑
  const raw=max(0,(now-prev)/1000);prev=now;const dt=clamp(raw,0,.05);uTime.value+=dt;const t=uTime.value;
  fade=min(1,fade+clamp(raw,0,.3)*.8);fin.uniforms.fade.value=fade*fade;
  // 摇晃
  shakeAmp*=exp(-dt*2.100);if(shakeAmp<.004)shakeAmp=0;pivot.rotation.set(sin(t*23)*.03*shakeAmp,sin(t*17)*.05*shakeAmp,sin(t*29)*.055*shakeAmp);pivot.position.set(sin(t*27+1)*.07*shakeAmp,TABLE+abs(sin(t*19))*.09*shakeAmp,sin(t*21)*.04*shakeAmp);
  // 相机：靠近时视线中心移向小屋
  keyStep(dt);simHorse(dt);
  if(view==='out'){
  if(zoomTo){const o=camera.position.clone().sub(ctl.target),d=o.length(),n=mix(d,zoomTo,1-exp(-dt*2.600));camera.position.copy(ctl.target).addScaledVector(o,n/d);if(abs(n-zoomTo)<.01)zoomTo=null}
  rotK=min(1,rotK+dt/2.2);ctl.autoRotateSpeed=.55*rotK*rotK*(3-2*rotK);ctl.update(dt);
  if(ctl.target.length()>1.300){const o=ctl.target.clone().setLength(1.300).sub(ctl.target);ctl.target.add(o);camera.position.add(o)}
  const d0=camera.position.distanceTo(cW.set(0,0,0));if(d0<R*1.060)camera.position.setLength(R*1.060);          // 镜头不穿过玻璃
  const d=camera.position.distanceTo(ctl.target),fv0=mix(25,FAR(),sstep(2.300,W<Hh?11:5.500,d));if(abs(fv0-camera.fov)>.02)setFov(fv0);if(mate.p?.g.visible)doorStep(dt);else{doorA=doorV=0;doorOpen=false}
  }else if(view==='fly'){flyStep(dt);doorStep(dt)}
  else{if(gl)glideStep(dt);sitStep(dt);const m=1-exp(-dt*(locked()?26:12));yaw+=(yawT-yaw)*m;pitch+=(pitchT-pitch)*m;doorStep(dt);if(!cine.w&&!vk.e&&!pl.w)camB.copy(camera.position);camera.position.copy(camB.lerp(tmp.copy(eye).setY(eye.y+(calm?0:.0032*sin(stride*46)*min(1,vel.length()*3))),1-exp(-dt*14)*(1-(rk.k||0)**.25)));camera.rotation.set(pitch+rk.cp,yaw,(sit.r=sit.st===1?sit.r||0:0)+rk.cr,'YXZ');cineStep(dt);volCam(dt);plCam(dt);const nr=lz_(eye.z)>.62||!inRoom({x:lx_(eye.x),z:lz_(eye.z)})&&lz_(eye.z)<.3?.011:.004;if(camera.near!==nr){camera.near=nr;camera.updateProjectionMatrix()}if(abs(IFOV()-camera.fov)>.02)setFov(IFOV())}
  simMail(dt);door.rotation.y=doorA;{const[x,z]=hinge();door.position.x=doorIn.position.x=x;door.position.z=doorIn.position.z=z}simDoorSnow();
  const az=atan2(camera.position.x,camera.position.z);if(view==='out'&&lastA!==null&&dt>0){let da=az-lastA;if(da>PI)da-=2*PI;if(da<-PI)da+=2*PI;const w=da/dt;azV+=(w-azV)*(1-exp(-dt*12));if(abs(w)>1.200)swirl=clamp(swirl+w*dt*.8,-1.200,1.200)}lastA=az;
  key1.position.set(sin(az-.65)*6,4,cos(az-.65)*6);
  const fzW=!frz.off&&view==='in'&&dia.st>1&&dia.u>.27,fzK=rtA.width+'/'+rtA.height+'/'+camera.fov+'/'+camera.aspect,fz=fzW&&frz.key===fzK;if(!fzW)frz.key='';
  /*PIN*/if(!fz)scene.updateMatrixWorld();camera.updateMatrixWorld();
  if(!fz){simSnow(dt,t);simSled(dt,t);simSmoke(t)}
  star.rotation.y=t*.7;starGlow.material.opacity=.42+.12*sin(t*2.300);if(playing)key.rotation.z-=dt*1.300;
  const fl=1+.07*sin(t*9)+.05*sin(t*15.300);porch.intensity=.42*fl;let fk=.82+.16*sin(t*8.3)*sin(t*3.1)+.12*sin(t*17.7+1)+.06*sin(t*29);frz.m=fz?dia.st===4?1-sstep(.29,.80,dia.u):0:max(0,frz.m-dt/.8);if(!fz&&fzW)frz.fk=fk;fk=mix(fk,frz.fk,frz.m);   // 接回去的时候火光从底图那一刻的亮度慢慢接上，不会闪一下
 fireL.intensity=.13*fk;boxL.intensity=.012*fk;if(view!=='out')fireL.position.set(.42+.004*sin(t*11),FY+.075+.004*sin(t*7.300),-.137);
  doorIn.rotation.copy(door.rotation);pend.rotation.z=.088*sin(t*4.43);simClock();simPals(dt,t);if(!fz)simCloth(dt,view==='in');if(view!=='out'){simSwap(dt,t);simDisc(dt,t);simVol(dt,t);simDiary(dt,t);simPlay(dt,t);simCook(dt);simSit(dt);simPick(dt,t)}else{simBalls(dt);if(disc.bus)simDisc(dt,t)}simSnd(dt);simFire();
  for(const q of yfurs){let d=9;for(const c of q.near??=[...nearOf(q)])d=min(d,camera.position.distanceTo(c));q.visible=view!=='out'&&d<1.05}
  if(!fz){simPeng(t);bakeAur();simWorld(t);if(view==='in'&&lz_(eye.z)<1)simCat(dt,t)}for(const q of furs)q.visible=view==='in'&&lz_(eye.z)<1&&lz_(eye.z)>-.8;
  for(let i=0;i<train.length;i++){const a=t*.42-i*.176,g=train[i];g.position.set(train.X[0]+cos(a)*train.r,FY+.002,train.X[1]+sin(a)*train.r);g.rotation.y=-a}
  win.intensity=.36*(2-fl);const md=bulbU.mode.value;treeL.color.setHSL(md===1?.09:md===2?(t*.08)%1:.08+.05*sin(t*.9),md===1?.9:.75,.65);
  {const v=view!=='in'||rimSeen();table.visible=deck.visible=v;for(const o of ped)o.visible=v}
  // 渲染
  tick++;if(!fz){moonStep();
  renderer.info.reset();roofPlane.set(V(0,1,1.1053).normalize(),0);roofPlane.constant=-(.868/hypot(1,1.1053));roofPlane.applyMatrix4(tmpM.multiplyMatrices(globe.matrixWorld,HM));roofPlaneK.set(V(0,1,-1.1053).normalize(),0);roofPlaneK.constant=-(.868/hypot(1,1.1053));roofPlaneK.applyMatrix4(tmpM);
  renderer.setRenderTarget(rtA);renderer.autoClear=false;renderer.clear();
  roomRoot.matrix.copy(globe.matrixWorld);roomRoot.matrixWorldNeedsUpdate=true;kitRoot.matrix.copy(globe.matrixWorld);kin.environmentRotation.setFromRotationMatrix(globe.matrixWorld);kitRoot.matrixWorldNeedsUpdate=true;
  // 看不见的那一半不画：人在屋里又没看向门窗，就不画外面；在外面又没对着门窗，就不画屋里
  const see=/*FULL*/openSeen(),inH=inRoom(lqS.copy(camera.position).applyMatrix4(HI)),dI=tick<6||(inH?!inKit(lqS)||kSph(kDoorC,.185):see),dK=tick<6||kitSeen(lqS,inH,see),dO=!inH||see||tick<6,near=view==='fly'||lqS.z<.9&&lqS.z>-1&&abs(lqS.x)<1;
  if(shIn!==inH){shIn=inH;for(const o of veil)o.visible=!inH;for(const o of shell)o.renderOrder=inH?30:-30}
  const mU=renderer.shadowMap.needsUpdate,fU=dI&&(tick<4||view!=='out'&&tick%(near?tierQ().fi:max(12,tierQ().fi))===1);
  if(tick>6){viaIn??=viaOf(inner);viaEx??=viaOf(scene);viaK??=viaOf(kin);const on=viaOn,ik=inKit(lqS.copy(camera.position).applyMatrix4(HI));if(on)viaSet();if(dI)ik?kVia(viaIn):viaHide(viaIn,on&&!inH);if(dK)inH&&!ik?kVia(viaK):viaHide(viaK,on&&!inH);if(dO)viaHide(viaEx,on&&inH)}
  if(fzW){frzWarm();bookG.visible=false}
  {const ik=inKit(lqS.copy(camera.position).applyMatrix4(HI));preSet(0,dI&&inH&&!ik);preSet(1,dK&&ik)}
  if(dO){mirror();renderer.setRenderTarget(rtA)}
  const pg=PG.visible;if(dI){if(fU)fireL.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=fU;rsv=dO||dK||pg?0:1;renderer.render(inner,camera)}     // 后面还要接着画时，先不做抗锯齿合并，省一次整屏拷贝
  if(dK){renderer.shadowMap.needsUpdate=kPendL.shadow.needsUpdate;rsv=dO||pg?0:1;renderer.render(kin,camera)}
  if(dO){renderer.shadowMap.needsUpdate=mU;rsv=pg?0:3;zSort=!inH&&view!=='out';renderer.render(scene,camera);zSort=false}
  if(pg){rsv=dO?3:1;renderer.setRenderTarget(rtA);renderer.shadowMap.needsUpdate=false;fgRoot.matrix.copy(room.matrixWorld);fgRoot.matrixWorldNeedsUpdate=true;renderer.render(fgScene,camera)}rsv=3;                    // 透明面板最后画，不会被窗外的景盖住
  const g=glass.uniforms;g.VP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);g.iVP.value.copy(g.VP.value).invert();g.view.value.setFromMatrix4(camera.matrixWorldInverse);g.cam.value.copy(camera.position);globe.getWorldPosition(g.C.value);g.glow.value.set(.1,G0+.3,.5);g.px.value=2*Math.tan(camera.fov*PI/360)/rtA.height;
  fsq.material=!dO?glassN:camera.position.distanceTo(g.C.value)<R?glassI:glass;renderer.setRenderTarget(rtB);fsq.render(renderer);
  if(fzW){bookG.visible=true;frzCopy(rtB,frz.rt);frz.key=fzK}}
  if(fzW)frzBook();
  blm();
  fsq.material=fin;renderer.setRenderTarget(null);fsq.render(renderer);
  gvn.j=(performance.now()-J0)/1000;if(fzW){gvn.n=gvn.s=gvn.js=0;gvn.hold=now+600}else if(!document.hidden&&t>1&&!force&&!forceD)govern(now,raw);
};
/* 开场准备：后台生成简化模型，同时让显卡驱动并行编译所有着色器；都好了再把院子和屋里各画一遍，之后走到哪里都不会顿一下 */
{const msg='正在打磨细节…';await step(90,msg);renderer.debug.checkShaderErrors=false;const bar=$('bar');let pa=0,pb=0;const show=()=>{bar.style.transform=`scaleX(${(.9+.07*(pa*.5+pb*.5)).toFixed(3)})`};
 const seeAll=[...furs,...yfurs,...pfurs],prep=async()=>{const all=[];// 对方的玩偶屋里屋外都会出现，两边的着色器都先编好
 for(const h of[yardP,room]){for(const p of pals)h.add(p.g);if(h===yardP){all.push(renderer.compileAsync(scene,camera))}}renderer.setRenderTarget(rtA);renderer.shadowMap.needsUpdate=true;for(const p of pals)kit.add(p.g);all.push(renderer.compileAsync(kin,camera));for(const p of pals)room.add(p.g);all.push(renderer.compileAsync(inner,camera),renderer.compileAsync(scene,camera),renderer.compileAsync(fgScene,camera));renderer.setRenderTarget(rtB);const q=m=>{const o=new T.Mesh(new T.PlaneGeometry(2,2),m),s=new T.Scene();s.add(o);return renderer.compileAsync(s,camera)};all.push(q(glass),q(glassI),q(glassN),q(cpy));renderer.setRenderTarget(null);all.push(q(fin));let k=0;await Promise.all(all.map(p=>p.then(()=>{pb=++k/all.length;show()})))};
 try{wire();fireLoad().catch(()=>{});if(AC.state==='running')AC.suspend()}catch(e){}
 await Promise.all([Promise.race([document.fonts?.load('20px DiaryXing','/*DXP*/').catch(()=>{}),new Promise(r=>setTimeout(r,4e3))]),lodRun(x=>{pa=x;show()}),prep()]);preMk();kitEnv();
 await step(97,'马上就好…');const keep=[camera.position.clone(),camera.quaternion.clone(),camera.fov,camera.near,skyIn.value,ctl.autoRotate],pose=(p,l)=>{eye.copy(HW(...p));camera.position.copy(eye);const d=HW(...l).sub(eye).normalize();yaw=yawT=atan2(-d.x,-d.z);pitch=pitchT=Math.asin(d.y);setFov(IFOV())};
 // 画一遍并等显卡真正画完；顺便按这台电脑的速度挑好起步档位
 const px=new Uint16Array(4),sync=()=>renderer.readRenderTargetPixels(rtB,0,0,1,1,px),shot=()=>{frame(prev,true);sync()};
 const gauge=async z=>{qual.zone=z;qual.i=0;LOD.eps=TIERS[0].eps;size();shot();shot();let f=0,j=0;for(let i=0;i<3;i++){const a=performance.now();frame(prev,true);j+=(performance.now()-a)/3;sync();f+=(performance.now()-a)/3}if(j>14)qual.lite=1;qual.js={...qual.js,[z]:+j.toFixed(1)};if(j>f*.6)f=(f-j)*1.5;else{const a=performance.now();for(let i=0;i<5;i++)frame(prev,true);sync();f=min(f,(performance.now()-a)/5);for(const T0=performance.now();f>=21.5&&performance.now()-T0<900;){const a=performance.now();for(let i=0;i<4;i++)frame(prev,true);sync();f=min(f,(performance.now()-a)/4)}}   /* 平时处理器和显卡是同时干活的，连着画几帧再除才是真实帧时；刚换到一个新地方，显卡头几百毫秒会偏慢，测得慢就多测一会儿，取稳下来的数 */qual.ms={...qual.ms,[z]:+f.toFixed(1)};qual.by[z]=qual.i=f<21.5?0:f<25?1:f<30?2:f<38?3:f<55?4:f<90?5:6;LOD.eps=TIERS[qual.i].eps};
 // 背对着镜头的也要画到（日记本的封面就漏过，第一次转过去会顿一下），所以这几遍不按视野裁剪
 const all_=[];for(const r of[globe,inner,kin])r.traverse(o=>{if(o.frustumCulled&&!seeAll.includes(o)&&!all_.includes(o))all_.push(o)});const wide=on=>{for(const q of[...seeAll,...all_])q.frustumCulled=!on;viaIn=viaEx=viaK=null};
 wide(true);view='in';skyIn.value=1;ctl.enabled=false;pose([SEE[0]*0-.015,.335,.195],SEE);mateWarm([.10,.02]);shot();shot();mateWarm(null);pose([.109,.29,-.47],[.15,.20,-.76]);mateWarm([.02,-.55]);shot();shot();mateWarm(null);await step(97.5);pose([SEE[0]*0-.015,.335,.195],SEE);wide(false);await gauge('room');pose([lx_(.2),(floorY(lx_(.2),lz_(1.45))+EYE),lz_(1.45)],[.15,.3,.42]);mateWarm([.14,.95]);wide(true);for(let i=0;i<4;i++)shot();wide(false);mateWarm(null);await gauge('yard');
 // 飞进来的一路上也各画一遍，沿途第一次出现的东西先送进显卡
 for(const u of[.2,.35,.48,.6,.7,.8,.9,.97]){view='fly';fly={u,d:0,s:HOMEV(),c:MID.clone()};flyStep(9);shot()}fly=null;glass.uniforms.kG.value=1;
 view='out';ctl.enabled=true;camera.position.copy(keep[0]);camera.quaternion.copy(keep[1]);camera.near=keep[3];skyIn.value=keep[4];setFov(keep[2]);await gauge('out');qual.auto={...qual.by};clrLoad();fade=0;tick=0;size();shot()}
say2({t:'ready'});frame(performance.now());$('bar').style.transform='none';$('load').classList.add('off');prev=performance.now();
renderer.setAnimationLoop(frame);
window.__globe={FY0:FY,ks,simSnd,outG:()=>out?.gain.value,fire,fireOn,actx,fSt_:()=>fSt,fin,blm,bloom,rtA,rtB,preL,table,mirSee,shK,moonL,plate,glass,glassI,glassN,KX0:KT.x0,FOOD,foodOf,foodMat,splitD,FS,ckM,pieceLow,kFrDoor,ck,CK,CKD,fy,fyAct,fyIn,fyPl,fyHint,fyLeft,fyDish,fyC,fyTg,fyF,fyT,fyMt,fyJudge,fyShelf,spS,seaLv,ckSea,BN,DS:KDS,TZ,SLT,bnList,bnMode,bnPick,bnKey,EATS,dnTake,dnLeft,dnEat,dnOrd,dnTap,dsNear,dsTell,dsMe,dnFree,chanL_:chanL,dsDo,dsH,dsGet,dsFree,ckGetS,ckStr,simCook,FYU,fX,fSt,fSl,fSf,fAg,fUk,fPr,fIm,fSc,fHx,fyDur,fyCode,fyGetL,FW,SEAS,simFry,fV,fW,fTc,fRq,fMx,fBr,ckDraw,ckStart,ckPress,ckGet,ckPut,CKC,KO,CX,ckGetS,ckRound,ckTake,ckChop,ckTurn,ckFinish,ckPanel,ckSeg,ckBd,ckCam,SCR,get EKF(){return EKF},setCook(a,b,c=0){ck.T=[a,b,c];ck.d=[a,b,c];ck.goal=[a,b,c];ck.dv=1;ck.kn=1;ck.tapv=1;ckDirty=true;ckDraw();kPendL.shadow.needsUpdate=true},kin,kit,KT,kitSeen,M,kPendL,kHoodL,kWinL,pl,plGo,plEnd,rk,rkE,rkPose,sMeow,splatMe,throwAt:(f,d)=>throwBall(V(...f),V(...d).normalize(),true),horse,horseR,FLOORS,sBalls,throwBall,hearts,VX,vxAt,splats,danceNow,DANCES,dPick,dn,clrSet,get playing(){return playing},setDoor:a=>{doorA=a},palAt,eye_:eye,palBump,doorStep,simPals,leafAt,pvars:()=>({doorA,doorOpen,doorDir,view}),mate,onMate,here,palSpot,palWait,palIn,palPath,yardP,mTag,palMe,palFoot,doors:[door,doorIn],occD,pals,palStep,palWalk,palSeat,palHop,PSEAT,palRoom,palNear,palC,palG,PIN_,PEX,PDOOR,palPlan,palLeaf,palGet,palFloor,dia,dStart,dClose,flipTo,bookG,setLines,onDiary,dT,mg,frz,mEnc,mDec,mDense,mBounds,pjs,pjPoke,SPN,slotIn,slvFly,atHome,DG,draw,fire,vk,volOpen,volClose,volG,SW,cine,discs,discPick,HM,HI,camera,DG,mail,pk,sit,lib,SEATS,SONGS,sitGo,sitUp,pkOpen,pkClose,onHost,goList,goRow,pkPlay,PG,get view(){return view},get gl(){return gl},disc,discGo,notes,tarm,platter,get AC(){return AC},get out_(){return out},mStart,mClose,mSkip,MSTAND,MB,get cat(){return catA},set via(v){viaOn=v},scene,skyIn,SD,occD,floorY,held,roam,trail,step1,tapYard,START,get st(){const q=camera.position.clone().applyMatrix4(HI);return{x:+q.x.toFixed(3),y:+q.y.toFixed(3),z:+q.z.toFixed(3),yaw,door:+doorA.toFixed(2),gl:!!gl,view}},turnTo(y,p=0){yaw=yawT=y;pitch=pitchT=p},visit,IN,HI,get gl(){return gl},train,goIn,goOut,get view(){return view},put(x,y,z,a,b){view='in';skyIn.value=1;ctl.enabled=false;fly=null;camera.near=.004;eye.copy(HW(x,y,z));camera.position.copy(eye);const d=HW(...a).sub(eye).normalize();yaw=yawT=atan2(-d.x,-d.z);pitch=pitchT=Math.asin(d.y);setFov(b||IFOV())},inner,chanL,frame,camera,ctl,shake,renderer,size,set dpr(v){forceD=v;size()},qual,gvn,TIERS,setTier,LOD,get scale(){return rtA.width+'/'+canvas.width},get dpr(){return dpr},skip(s){for(let i=0;i<s*30;i++){uTime.value+=1/30;simSnow(1/30,uTime.value);simSled(1/30,uTime.value)}}};
})().catch(e=>{console.error(e);document.getElementById('msg').textContent='加载时出错：'+e.message});
