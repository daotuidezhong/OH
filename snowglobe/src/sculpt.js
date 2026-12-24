/* ───────── 连续曲面建模：多个体积平滑融合成一张网格；毛发用一层层绒壳长出来 ───────── */
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const Blob3=()=>{const L=[],o={L,
  el(c,r,k=.03,e,sub){const m=e?new T.Matrix4().makeRotationFromEuler(new T.Euler(...e)).invert().elements:null,[a,b,d]=c,[p,q,s]=r,f=(x,y,z)=>{x-=a;y-=b;z-=d;if(m){const X=m[0]*x+m[4]*y+m[8]*z,Y=m[1]*x+m[5]*y+m[9]*z;z=m[2]*x+m[6]*y+m[10]*z;x=X;y=Y}const u=sqrt((x/p)**2+(y/q)**2+(z/s)**2),v=sqrt((x/p/p)**2+(y/q/q)**2+(z/s/s)**2);return v<1e-6?-min(p,q,s):u*(u-1)/v};L.push({f,k,sub});return f},
  sup(c,r,n,k=.03){const f=(x,y,z)=>{const a=abs(x-c[0])/r[0],b=abs(y-c[1])/r[1],d=abs(z-c[2])/r[2];return((a**n+b**n+d**n)**(1/n)-1)*min(...r)};L.push({f,k});return f},
  tube(P,R,k=.03,sub,sq=1){const f=(x,y,z)=>{let d=1e3;for(let i=0;i<P.length-1;i++){const A=P[i],B=P[i+1],bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)),e=sqrt((px-bx*t)**2+(py-by*t)**2+((pz-bz*t)*sq)**2)-mix(R[i],R[i+1],t);d=min(d,e)}return d/max(1,sq)};L.push({f,k,sub});return f},
  ring(c,Rx,Rz,r,sy,tilt,k=.03){const f=(x,y,z)=>{x-=c[0];y-=c[1]+(z-c[2])*tilt;z-=c[2];const l=sqrt((x/Rx)**2+(z/Rz)**2)||1e-6,q=sqrt((x-x/l)**2+(z-z/l)**2);return sqrt(q*q+(y/sy)**2)-r};L.push({f,k});return f},
  f(x,y,z){let d=1e3;for(const q of L){const e=q.f(x,y,z);d=q.sub?-smin(-d,e,q.k):smin(d,e,q.k)}return d},
  n(x,y,z,h=.002){const f=o.f,a=f(x+h,y,z)-f(x-h,y,z),b=f(x,y+h,z)-f(x,y-h,z),c=f(x,y,z+h)-f(x,y,z-h),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]},
  front(x,y,z=.8){for(let i=0;i<60;i++){const d=o.f(x,y,z);if(d<.0004)break;z-=d*.7}return z},
  mesh(lo,hi,h,paint){const n=[0,1,2].map(i=>ceil((hi[i]-lo[i])/h)+1),[X,Y,Z]=n,D=new Float32Array(X*Y*Z).fill(9),B=5,id=(i,j,k)=>i+X*(j+Y*k);
    for(let k=0;k<Z;k+=B)for(let j=0;j<Y;j+=B)for(let i=0;i<X;i+=B){const d=o.f(lo[0]+(i+2)*h,lo[1]+(j+2)*h,lo[2]+(k+2)*h),far=abs(d)>h*B*1.6;for(let c=k;c<min(Z,k+B);c++)for(let b=j;b<min(Y,j+B);b++)for(let a=i;a<min(X,i+B);a++)D[id(a,b,c)]=far?d:o.f(lo[0]+a*h,lo[1]+b*h,lo[2]+c*h)}
    const vi=new Int32Array(X*Y*Z).fill(-1),P=[],I=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){const v=[];let s=0;for(let q=0;q<8;q++){const d=D[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(d);if(d<0)s++}if(!s||s===8)continue;let x=0,y=0,z=0,c=0;for(const[a,b]of E)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);x+=mix(a&1,b&1,t);y+=mix(a>>1&1,b>>1&1,t);z+=mix(a>>2,b>>2,t);c++}vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*h,lo[1]+(j+y/c)*h,lo[2]+(k+z/c)*h)}
    for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const a=D[id(i,j,k)]<0;for(const[p,q,r,u,v,w,s]of[[1,0,0,[0,1,0],[0,0,1],0,1],[0,1,0,[0,0,1],[1,0,0],0,1],[0,0,1,[1,0,0],[0,1,0],0,1]]){if(D[id(i+p,j+q,k+r)]<0===a)continue;const g=(e,f)=>vi[id(i-e*u[0]-f*v[0],j-e*u[1]-f*v[1],k-e*u[2]-f*v[2])],A=g(0,0),B1=g(1,0),C=g(1,1),F=g(0,1);if(min(A,B1,C,F)<0)continue;a?I.push(A,B1,C,A,C,F):I.push(A,C,B1,A,F,C)}}
    const N=[],C=[],Q=[];for(let i=0;i<P.length;i+=3){let x=P[i],y=P[i+1],z=P[i+2];for(let q=0;q<2;q++){const d=o.f(x,y,z),m=o.n(x,y,z);x-=m[0]*d*.8;y-=m[1]*d*.8;z-=m[2]*d*.8}const m=o.n(x,y,z);P[i]=x;P[i+1]=y;P[i+2]=z;N.push(...m);const c=paint(x,y,z,m);C.push(c[0],c[1],c[2]);Q.push(c[3]??1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('fl',new T.Float32BufferAttribute(Q,1));g.setIndex(I);return g}};return o};
const LC=s=>{const c=new T.Color(s);return[c.r,c.g,c.b]}, mixC=(a,b,t)=>[0,1,2].map(i=>mix(a[i],b[i],clamp(t)));
const furs=[], yfurs=[];                                                         // 绒壳只在进屋后渲染
// 动作写在顶点着色器里：pose.head 声明，pose.run 改 oP(位置) 和 oN(朝向)
const poseIn=(s,p,dist)=>{Object.assign(s.uniforms,p.uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+p.head);if(dist)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 oP=position,oN=normal;'+p.run+'vec3 transformed=oP;');else s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 oP=position,oN=normal;'+p.run+'objectNormal=oN;').replace('#include <begin_vertex>','vec3 transformed=oP;')};
const furry=(lab,g,m,{len=.0016,den=2600,n=18,comb=.6,dark=.5,par=room,list=furs,pose=null}={})=>{
  if(small)n=ceil(n*.6);
  if(!g.attributes.fl)g.setAttribute('fl',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));g.applyMatrix4(m);{const n=g.attributes.normal.array;for(let i=0;i<n.length;i+=3){const l=hypot(n[i],n[i+1],n[i+2]);if(!(l>1e-4)){n[i]=0;n[i+1]=1;n[i+2]=0}}}window.AUD?.push({l:lab,k:lab,g:g.toNonIndexed()});
  const base=new T.Mesh(g,S(0xffffff,1,{vertexColors:true,envMapIntensity:.4}));base.material.color.setScalar(dark+.12);base.castShadow=base.receiveShadow=true;par.add(base);if(pose){base.material.onBeforeCompile=s=>poseIn(s,pose);base.material.customProgramCacheKey=()=>'pose'+pose.key;if(pose.shadow){const d=base.customDistanceMaterial=new T.MeshDistanceMaterial();d.onBeforeCompile=s=>poseIn(s,pose,1);d.customProgramCacheKey=()=>'posed'+pose.key}}
  const G=new T.InstancedBufferGeometry();G.index=g.index;for(const k in g.attributes)G.setAttribute(k,g.attributes[k]);G.setAttribute('fh',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>(i+1)/n),1));G.instanceCount=n;
  const mt=S(0xffffff,.95,{vertexColors:true,envMapIntensity:.7});mt.alphaToCoverage=true;
  mt.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float fh,fl;varying float vH;varying vec3 vP,vN0;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvP=position;vN0=normal;vH=fh;{vec3 g=vec3(0.,-1.,0.),fn=objectNormal;g-=fn*dot(g,fn);transformed+=(fn*fh+g*fh*fh*${comb.toFixed(3)})*${len.toFixed(6)}*fl;}`);if(pose)poseIn(s,pose);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vH;varying vec3 vP,vN0;${NOISE}`).replace('#include <color_fragment>',`#include <color_fragment>
     {vec3 q=vP*${den.toFixed(1)};vec3 c=floor(q),N=normalize(vN0);float R0=hh(c);vec3 d=q-(c+.5+(vec3(hh(c+7.),hh(c+17.),hh(c+31.))-.5)*.55);d-=N*dot(d,N);float fw=max(length(dFdx(q)),length(dFdy(q)));bool fa=smoothstep(.55,1.3,fw)>R0;
      float l=mix(.5,1.,hh(c+3.)),r=.78*sqrt(max(0.,1.-vH/l));float a=fa?step(vH,.5):smoothstep(r+fw*.5,r-fw*.5,length(d))*step(vH,l);if(a<.04)discard;diffuseColor.a=a;
      float cl=nn(vP*${(den*.12).toFixed(1)});diffuseColor.rgb*=mix(${dark.toFixed(2)},1.12,fa?.72:vH)*mix(.84,1.1,R0)*mix(.88,1.08,cl);}`)};
  mt.customProgramCacheKey=()=>'fur'+[len,den,comb,dark,pose?.key];const q=new T.Mesh(G,mt);G.boundingSphere=(g.computeBoundingSphere(),g.boundingSphere.clone());G.boundingSphere.radius+=len;q.receiveShadow=true;q.visible=false;q.base=base;q.len=len;par.add(q);list.push(q);return g};

/* ───────── 石头：凿出来的外形，粗糙纹理、缝里的暗、顶面的霜雪都在材质里 ───────── */
const stoneT=(()=>{const N=512,H=new Float32Array(N*N),pn=(x,y,p)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),m=(a,b)=>h2((a%p+p)%p+p*2.3,(b%p+p)%p+p*4.1);return mix(mix(m(i,j),m(i+1,j),u),mix(m(i,j+1),m(i+1,j+1),u),v)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x/N,Y=y/N,wx=pn(X*5,Y*5,5)*.10,a=pn(X*6,Y*6,6),b=pn(X*13,Y*13,13),c=pn(X*29,Y*29,29),d=pn(X*64,Y*64,64),e=pn(X*128,Y*128,128),cr=1-abs(2*pn((X+wx)*4,(Y+wx)*4,4)-1);
    H[y*N+x]=a*.9+b*.62+c*.40+d*.30+e*.16-2.1*max(0,cr-.93)*9*(.3+.7*b)-1.1*max(0,d-.74)*2}
  const D=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=(a,b)=>H[((y+b+N)%N)*N+(x+a+N)%N],o=(y*N+x)*4;D[o]=clamp(.5+(q(1,0)-q(-1,0))*1.5)*255;D[o+1]=clamp(.5+(q(0,1)-q(0,-1))*1.5)*255;D[o+2]=clamp(q(0,0)/2.4)*255;D[o+3]=255}
  const t=new T.DataTexture(D,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
const stoneMat=(color,{dust=1,warm=.5}={})=>{const m=new T.MeshStandardMaterial({color,roughness:.9,envMapIntensity:.55});
  m.onBeforeCompile=s=>{s.uniforms.sT={value:stoneT};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vG;varying vec2 vS;').replace('#include <project_vertex>','#include <project_vertex>\nvL=transformed;vG=objectNormal;vS=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vL,vG;varying vec2 vS;uniform sampler2D sT;float fz;${NOISE}
vec4 tri(vec3 p,vec3 w){vec3 a=texture2D(sT,p.zy).rgb,b=texture2D(sT,p.xz).rgb,c=texture2D(sT,p.xy).rgb;return vec4((vec3(0.,a.y,a.x)-vec3(0.,.5,.5))*w.x+(vec3(b.x,0.,b.y)-vec3(.5,0.,.5))*w.y+(vec3(c.xy,0.)-vec3(.5,.5,0.))*w.z,a.z*w.x+b.z*w.y+c.z*w.z);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
vec3 sn=normalize(vG),sw=sn*sn;sw*=sw;sw/=sw.x+sw.y+sw.z;float id=fract(vS.x*7.31);vec3 sp=vL*5.2+id*vec3(3.7,1.9,2.6);vec4 s1=tri(sp,sw),s2=tri(sp.zxy*3.3+.37,sw.zxy);s2.xyz=s2.yzx;
{float g=s1.w*.62+s2.w*.38;diffuseColor.rgb*=mix(.40,1.55,smoothstep(.22,.80,g))*mix(.74,1.22,fract(id*5.7));
 diffuseColor.rgb*=mix(vec3(.90,.97,1.08),vec3(1.12,1.,.85),fract(id*11.3)*${warm.toFixed(2)}+smoothstep(.45,.7,nn(vL*21.+id*9.))*.35);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.42,1.36),step(.80,hh(floor(vL*900.)))*.45);
 diffuseColor.rgb*=mix(.42,1.,smoothstep(-.05,.55,vS.y+(g-.5)*.4));
 fz=smoothstep(.50,.86,sn.y+(s1.w-.5)*1.1+(nn(vL*34.)-.5)*1.05-.12)*${dust.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.78,.88)*(.86+.2*s2.w),fz*.88);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.95,.55,smoothstep(.55,.8,s1.w)*step(.3,sn.y)),.8,fz);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 g=(s1.xyz*1.9+s2.xyz*1.25)*mix(1.,.45,fz);g-=sn*dot(g,sn);normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz);}')};
  m.customProgramCacheKey=()=>'stone'+dust+warm;return m};
Object.assign(M,{stA:stoneMat(0x8d8a87),stB:stoneMat(0x74767b),stC:stoneMat(0x9a8c7b,{warm:.8}),stD:stoneMat(0x5d6067),rockM:stoneMat(0x767a80,{dust:.85}),slabM:stoneMat(0x86858a,{dust:.72}),eyeB:S(0x070607,.06,{envMapIntensity:3.2}),horn:S(0x8d7355,.78,{bumpMap:texBump,bumpScale:.6}),kLid:S(0x0d0a08,.6),foot:S(0x34302f,.55),fin:S(0x1d2632,.5),finW:S(0xdcd8ce,.6),hatR:fab(0xb3121b,{pat:'velvet',f:1.3,sheen:.9}),hatW:fab(0xf6f1e8,{pat:'velvet',f:.9,sheen:1}),reed:S(0xa98a4e,.9,{side:T.DoubleSide}),reed2:S(0x7c7a45,.9,{side:T.DoubleSide}),cattail:fab(0x4a2c18,{pat:'velvet',f:1.4,sheen:.4})});
// 凿过的石块：边角磨圆、缺口、面上有起伏
let stN=0;
const chisel=(w,h,d,r,s=++stN)=>{const seg=v=>clamp(ceil(v/.011),2,6),g=bare(new T.BoxGeometry(2,2,2,seg(w),seg(h),seg(d))),p=g.attributes.position,H=[w/2,h/2,d/2],m=min(w,h,d);r=min(max(r,m*.16),m*.42);
  for(let i=0;i<p.count;i++){const q=[0,1,2].map(k=>p.getComponent(i,k)*H[k]),c=q.map((v,k)=>clamp(v,-(H[k]-r),H[k]-r)),e=q.map((v,k)=>v-c[k]),l=hypot(...e)||1,n=e.map(v=>v/l),ed=e.filter(v=>abs(v)>r*.3).length,f=fbm(q[0]*60+s*3.7+q[2]*31,q[1]*60+q[2]*47+s*1.3)-.5,ch=max(0,h2(round(q[0]*70)+s,round(q[1]*70)*3+round(q[2]*70)+s*5)-.62)*(ed>1?1:0),k=r+f*m*.20-ch*m*.42;for(let a=0;a<3;a++)p.setComponent(i,a,c[a]+n[a]*k)}
  g.computeVertexNormals();return g};
// 石板：不规则多边形，上沿倒圆，板面微微不平
const chaikin=P=>P.flatMap(([a,b],i)=>{const[c,d]=P[(i+1)%P.length];return[[a*.8+c*.2,b*.8+d*.2],[a*.2+c*.8,b*.2+d*.8]]});
const slab=(P,h,{bev=.0035,rel=.0016,s=++stN,under=.014,round:rn=2,dense=.010}={})=>{let ar=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];ar+=a[0]*b[1]-b[0]*a[1]}if(ar>0)P=[...P].reverse();
  for(let i=0;i<rn;i++)P=chaikin(P);const Q=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/dense));for(let k=0;k<n;k++)Q.push([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)])}
  const n=Q.length,cx=Q.reduce((v,q)=>v+q[0],0)/n,cz=Q.reduce((v,q)=>v+q[1],0)/n,mr=min(...Q.map(q=>hypot(q[0]-cx,q[1]-cz))),pos=[],I=[],nz=(x,z)=>fbm(x*70+s*3.1,z*70+s*1.7)-.5;
  const R=[[0,-under],[0,h-bev],[bev*.35,h-bev*.32],[bev*1.1,h],[mr*.38,h],[mr*.72,h]];
  for(const[ins,y]of R)for(const[x,z]of Q){const dx=x-cx,dz=z-cz,l=hypot(dx,dz)||1,j=1+(nz(x*1.7,z*1.7)*.10)*(ins<bev*2?1:0),k=max(0,l*j-ins)/l,X=cx+dx*k,Z=cz+dz*k;pos.push(X,y+(y>0?nz(X,Z)*rel*2:0),Z)}
  pos.push(cx,h+nz(cx,cz)*rel*2,cz);for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;I.push(a,b,a+n,b,b+n,a+n)}const o=(R.length-1)*n;for(let i=0;i<n;i++)I.push(o+i,o+(i+1)%n,R.length*n);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(R.length*n)<0){for(let i=0;i<I.length;i+=3){const k=I[i];I[i]=I[i+1];I[i+1]=k}g.setIndex(I);g.computeVertexNormals()}return g};
// 山石：先切出几个断面，再叠上起伏
const rock=(r,s,[sx,sy,sz]=[1,1,1],det=9)=>{const g=bare(new T.IcosahedronGeometry(1,det)),p=g.attributes.position,L=[];for(let i=0;i<11;i++){const y=1-2*(i+.5)/11,a=i*2.4+h2(s,i)*1.5,q=sqrt(1-y*y);L.push([cos(a)*q,y,sin(a)*q,mix(.60,.90,h2(i*3.1,s*1.7))])}
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(const[a,b,c,d]of L){const t=x*a+y*b+z*c-d;if(t>0){x-=a*t*.93;y-=b*t*.93;z-=c*t*.93}}const k=1+.20*(fbm(x*2.3+z*1.1+s,y*2.3+z*1.7+s*2)-.5)+.09*(fbm(x*7+z*3+s*3,y*7-z*4+s)-.5);p.setXYZ(i,x*k*r*sx,y*k*r*sy,z*k*r*sz)}g.computeVertexNormals();return g};
// 落在物体顶上的雪：顺着原来的形状长出一层，边缘自然收薄
const snowOn=(g,t,{thr=.42,s=0,fq=40,mask}={})=>{const p=g.attributes.position,n=g.attributes.normal,h=new Float32Array(p.count),P=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let v=sstep(thr,thr+.42,n.getY(i)+(fbm(x*fq+s*2.3,z*fq+s)-.5)*.42)*(mask?mask(x,y,z):1);h[i]=v;const k=v*t*(.65+.7*fbm(x*fq*.8+s,z*fq*.8+3))-.0012*(1-v);P[i*3]=x+n.getX(i)*k*.35;P[i*3+1]=y+k;P[i*3+2]=z+n.getZ(i)*k*.35}
  const I=[];for(let i=0;i<g.index.count;i+=3){const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);if(h[a]+h[b]+h[c]>.02)I.push(a,b,c)}const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();return q};
// 平面上的薄雪：mask 决定哪里积、哪里被踩掉
const frostPad=(w,d,t,s,mask,nx=36,nz=14)=>surf(nx,nz,(u,v)=>{const k=clamp(mask(u,v)+(fbm(u*w*46+s*3,v*d*46+s)-.5)*1.1);return[u*w/2,t*k*(.7+.6*fbm(u*w*60+s,v*d*60))-.0022*(1-sstep(0,.25,k)),v*d/2]},null);
/* 木头：纹理顺着长的方向走，每根都不一样 */
const wuv=g=>{g=g.index?g.toNonIndexed():g;g.computeBoundingBox();const b=g.boundingBox,z=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],L=z.indexOf(max(...z)),[A,C]=[0,1,2].filter(i=>i!==L),p=g.attributes.position,n=g.attributes.normal,U=new Float32Array(p.count*2),o=h2(++stN,3.3)*7;for(let i=0;i<p.count;i++){const a=abs(n.getComponent(i,A))>abs(n.getComponent(i,C))?C:A;U[i*2]=p.getComponent(i,L)*6.5+o;U[i*2+1]=p.getComponent(i,a)*8+o*1.7+(a===C?.31:0)}g.setAttribute('uv',new T.BufferAttribute(U,2));return g};
{const sd=seed,W=512,paint=(b)=>tex(W,W,(g,w,h)=>{g.fillStyle=b?'#b0b0b0':'#fffdf8';g.fillRect(0,0,w,h);for(let i=0;i<760;i++){const y=rnd(h),x=rnd(w),l=rnd(120,460),a=rnd(1,5),k=rnd(.01,.03);g.strokeStyle=b?(i%3?'#6a6a6a':'#e8e8e8'):(i%3?'#cdb999':'#fff');g.globalAlpha=b?rnd(.10,.42):rnd(.04,.17);g.lineWidth=rnd(.6,2.6);for(const o of[-w,0]){g.beginPath();for(let s=0;s<=l;s+=16)g[s?'lineTo':'moveTo'](x+s+o,y+sin(s*k)*a);g.stroke()}}
   g.globalAlpha=1;for(let i=0;i<46;i++){const x=rnd(w),y=rnd(h),l=rnd(6,38);g.fillStyle=b?'#4c4c4c':'#b89c78';g.globalAlpha=b?.75:.55;g.beginPath();g.ellipse(x,y,l,rnd(.8,2.8),rnd(-.05,.05),0,7);g.fill()}for(let i=0;i<5;i++){const x=rnd(w),y=rnd(h);for(let k=6;k>0;k--){g.globalAlpha=b?.18:.09;g.strokeStyle=b?'#444':'#8a6a44';g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,k*3.4,k*1.7,0,0,7);g.stroke()}}},!b);
 const m=paint(0);seed=sd;const b=paint(1);for(const k of['cream','cream_c'])if(M[k]){M[k].map=m;M[k].bumpMap=b;M[k].bumpScale=1.1;M[k].color.set(0xf5ead6);M[k].roughness=.62;M[k].needsUpdate=true}seed=sd;M.oakD.map=grain(false,'#c0ad94','#fff6e6',900);M.oakD.bumpMap=M.oakD.map;M.oakD.bumpScale=1.2;seed=sd}
