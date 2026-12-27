/* ───────── 睡衣是真的布：衣身、袖子、裤腿织成网格点，点和点之间像纱线一样拉着，靠重力自己垂下来，人碰到哪里哪里就凹进去 ─────────
   粗网格算物理，细网格负责画；扣子、口袋、翻领、滚边都贴在细网格上跟着走。停稳了就不再计算 */
{const cf=(c,o)=>{const m=fab(c,o),f=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('vP=position;vN0=normal;','vP=rp;vN0=vec3(0.,0.,1.);').replace('#include <common>','#include <common>\nattribute vec3 rp;')};m.customProgramCacheKey=()=>k+'rp';return m};
 Object.assign(M,{pjB:cf(0x5f8fc9,{pat:'print',f:1.5,c2:'#f6f8ff',c3:'star',sheen:.4}),pjP:cf(0xe88fa8,{pat:'print',f:1.5,c2:'#fff5f4',c3:'heart',sheen:.4}),pjT:cf(0xf4ecdf,{f:1.5,sheen:.3}),pjN:S(0xfaf2e6,.25,{envMapIntensity:2}),pjD:S(0x3a3038,.98)})}
const HEM=.100,HOOK=.0170,CLS=10,CLG=1.30;                                             // 衣长、挂钩高度、每帧分几小步、重力（按屋子的比例）
const pjY=t=>t<.12?-.0015-.0125*(t/.12):mix(-.014,-HEM,(t-.12)/.88),pjW=t=>t<.12?mix(.0088,.0300,sstep(-.01,.125,t)):mix(.0300,.0350,((t-.12)/.88)**1.2),pjD=t=>t<.12?mix(.0044,.0048,t/.12):mix(.0048,.0082,sstep(.12,.8,t));
const pjP=(t,a)=>{const c=cos(a),s=sin(a);return[pjW(t)*Math.sign(c)*abs(c)**.82,pjY(t),pjD(t)*Math.sign(s)*abs(s)**.62]};
const pjZ=(x,y,d=.0009)=>{const t=clamp(y>-.014?clamp((-.0015-y)/.0125)*.12:.12+(-.014-y)/(HEM-.014)*.88),c=min(1,abs(x)/pjW(t))**(1/.82);return pjD(t)*sqrt(max(0,1-c*c))**.62+d};
// 每一圈的角度：后背正中起，按布长匀着分
const pjA=n=>{const L=[0],P=i=>pjP(.6,-PI/2+i/720*PI*2);for(let i=1;i<=720;i++){const a=P(i-1),b=P(i);L.push(L[i-1]+hypot(a[0]-b[0],a[2]-b[2]))}const A=[];for(let i=0,k=0;i<n;i++){const w=L[720]*i/n;while(L[k+1]<w)k++;A.push(-PI/2+(k+(w-L[k])/(L[k+1]-L[k]||1))/720*PI*2)}return A};
const garment=(s,mat)=>{
  const mF=mat4(RACK[0],.327,RACK[1],0,2.360,0).multiply(mat4(s*PJ[0],-.0205,PJ[1],0,atan2(s*PJ[0],PJ[1]),0)),iF=mF.clone().invert(),AN=pjA(44),SR_=[.0050,.0070,.0076,.0074,.0076];
  const sl=[-1,1].map(q=>{const c=new T.CatmullRomCurve3([[q*.0215,-.0165,0],[q*.0292,-.0215,.0002],[q*.0345,-.0330,.0004],[q*.0368,-.0560,.0008],[q*.0374,-.0850,.0010]].map(p=>V(...p))),R=u=>{const x=u*4,i=min(3,floor(x));return mix(SR_[i],SR_[i+1],x-i)};return(i,j)=>{const u=j/13,p=c.getPoint(u),t=c.getTangent(u),d=V(t.y,-t.x,0).normalize(),a=i/16*PI*2,r=R(u);return[p.x+d.x*cos(a)*r,p.y+d.y*cos(a)*r,p.z+sin(a)*r*.72]}});
  // 五截布筒：衣身、两只袖子、两条裤腿。k 每点往下固定几行
  const TB_=[{nu:44,nv:22,k:3,f:(i,j)=>pjP(j<3?j*.06:.12+(j-2)/19*.88,AN[i])},...sl.map(f=>({nu:16,nv:14,k:2,f})),...[-1,1].map(q=>({nu:16,nv:10,k:1,f:(i,j)=>{const a=-PI/2+i/16*PI*2,t=j/9,c=cos(a),z=sin(a);return[q*.0108+c*mix(.0092,.0100,t),mix(-.066,-.1345,t),Math.sign(z)*abs(z)**.7*mix(.0022,.0036,t)]}}))];
  let N=0,FN=0;for(const b of TB_){b.o=N;N+=b.nu*b.nv;b.mu=b.nu*2;b.mv=b.nv*2-1;b.fo=FN;FN+=(b.mu+1)*b.mv}
  const X=new Float32Array(N*3),O=new Float32Array(N*3),D0=new Float32Array(N*3),VX=new Float32Array(N*3),W=new Float32Array(N).fill(1);
  for(const b of TB_)for(let j=0;j<b.nv;j++)for(let i=0;i<b.nu;i++){const p=b.f(i,j),q=b.o+j*b.nu+i;D0.set(p,q*3);if(j<b.k)W[q]=0}X.set(D0);
  /* 纱线：经纬向结实，斜向松一些，隔一格的管抗弯。衣身下半截的布比衣架宽，多出来的自己打褶 */
  const cA=[],cB=[],cL=[],cK=[],link=(a,b,k,w=1)=>{if(!W[a]&&!W[b])return;cA.push(a);cB.push(b);cL.push(w*hypot(D0[a*3]-D0[b*3],D0[a*3+1]-D0[b*3+1],D0[a*3+2]-D0[b*3+2]));cK.push(k)};
  for(const b of TB_)for(let j=0;j<b.nv;j++)for(let i=0;i<b.nu;i++){const q=(i,j)=>b.o+j*b.nu+(i+b.nu)%b.nu,w=b===TB_[0]?1+.10*sstep(7,17,j):1.02;if(j)link(q(i,j-1),q(i,j),1);link(q(i,j),q(i+1,j),.9,w);if(j){link(q(i,j-1),q(i+1,j),.30,(1+w)/2);link(q(i+1,j-1),q(i,j),.30,(1+w)/2)}if(j>1)link(q(i,j-2),q(i,j),.05);link(q(i,j),q(i+2,j),.035,w)}
  const NC=cA.length,CA=Uint16Array.from(cA),CB=Uint16Array.from(cB),CL=Float32Array.from(cL),CK=Float32Array.from(cK);
  // 前后两层之间的最小间隔（布和里面的衣架、裤子有厚度）
  const gp=[];TB_.forEach((b,n)=>{const h=b.nu/2;for(let j=b.k;j<b.nv;j++)for(let i=0;i<b.nu;i++){const a=n===0||n>2?i:i,m=n===0||n>2?(h-i+b.nu)%b.nu:(b.nu-i)%b.nu,fr=n===0||n>2?i>b.nu/4&&i<b.nu*.75:i>0&&i<h;if(!fr)continue;const A=b.o+j*b.nu+a,B=b.o+j*b.nu+m,g=D0[A*3+2]-D0[B*3+2];gp.push([A,B,min(g,n===0?.0044:n<3?g*.42:.0016)])}});
  const GA=Uint16Array.from(gp,q=>q[0]),GB=Uint16Array.from(gp,q=>q[1]),GM=Float32Array.from(gp,q=>q[2]);
  // 裤子夹在衣身里：每个点对着衣身哪一列、哪一行
  const LG=[];for(const b of TB_.slice(3))for(let j=0;j<b.nv;j++)for(let i=0;i<b.nu;i++){const q=b.o+j*b.nu+i,y=D0[q*3+1];if(y<-HEM)continue;const r=min(21,round(2+(((-.014-y)/(HEM-.014)))*19));let e=1e9,c=0;for(let u=12;u<33;u++){const d=abs(D0[(r*44+u)*3]-D0[q*3]);if(d<e){e=d;c=u}}LG.push([q,r*44+c,r*44+(22-c+44)%44,j===0])}
  const SR2=Array.from({length:14},(_,j)=>clamp(2+round((-(D0[(TB_[1].o+j*16)*3+1]+D0[(TB_[1].o+j*16+8)*3+1])/2-.014)/(HEM-.014)*19),2,21));
  const G={hk:[mF.elements[8],mF.elements[10],mF.elements[12]*mF.elements[8]+mF.elements[14]*mF.elements[10]+.0175],s,mF,iF,X,O,VX,W,N,t:0,qt:0,still:0,on:true,hy:0,hp:0,vy:0,vp:0,c:V(9,9,9),pc:V(9,9,9),poke:null,n:0};
  /* 细网格 */
  const FP=new Float32Array(FN*3),FNm=new Float32Array(FN*3),FT=new Float32Array(FN*3),rp=new Float32Array(FN*3);
  const fine=()=>{for(const b of TB_){const{nu,nv,mu,mv,o,fo}=b,st=mu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)for(let c=0;c<3;c++){const q=i=>X[(o+j*nu+(i+nu)%nu)*3+c],r=(fo+j*2*st+i*2)*3+c;FP[r]=q(i);FP[r+3]=(9*(q(i)+q(i+1))-q(i-1)-q(i+2))/16}
      for(let j=0;j<mv;j+=2)for(let c=0;c<3;c++)FP[(fo+j*st+mu)*3+c]=FP[(fo+j*st)*3+c];
      for(let j=1;j<mv;j+=2)for(let i=0;i<=mu;i++)for(let c=0;c<3;c++){const q=(fo+j*st+i)*3+c,a=FP[q-st*3],d=FP[q+st*3],e=j>1?FP[q-st*9]:2*a-d,f=j<mv-2?FP[q+st*9]:2*d-a;FP[q]=(9*(a+d)-e-f)/16}
      for(let j=0;j<mv;j++)for(let i=0;i<=mu;i++){const q=(fo+j*st+i)*3,l=(fo+j*st+(i?i-1:mu-1))*3,r=(fo+j*st+(i<mu?i+1:1))*3,u=j?q-st*3:q,d=j<mv-1?q+st*3:q,ax=FP[r]-FP[l],ay=FP[r+1]-FP[l+1],az=FP[r+2]-FP[l+2],bx=FP[u]-FP[d],by=FP[u+1]-FP[d+1],bz=FP[u+2]-FP[d+2];let x=(ay*bz-az*by)*b.sg,y=(az*bx-ax*bz)*b.sg,z=(ax*by-ay*bx)*b.sg,n=1/(hypot(x,y,z)||1);FNm[q]=x*n;FNm[q+1]=y*n;FNm[q+2]=z*n;n=1/(hypot(ax,ay,az)||1);FT[q]=ax*n;FT[q+1]=ay*n;FT[q+2]=az*n}}};
  for(const b of TB_)b.sg=1;fine();for(const b of TB_){const q=(b.fo+floor(b.mv/2)*(b.mu+1)+floor(b.mu*.5))*3,c=(b.fo+floor(b.mv/2)*(b.mu+1))*3;if((FP[q]-FP[c])*FNm[q]+(FP[q+1]-FP[c+1])*FNm[q+1]+(FP[q+2]-FP[c+2])*FNm[q+2]<0)b.sg=-1}fine();
  TB_.forEach((b,n)=>{const st=b.mu+1,ly=new Float32Array(st);for(let j=0;j<b.mv;j++){const L=[0];for(let i=0;i<=b.mu;i++){const q=(b.fo+j*st+i)*3;if(i)L.push(L[i-1]+hypot(FP[q]-FP[q-3],FP[q+1]-FP[q-2],FP[q+2]-FP[q-1]));if(j)ly[i]+=hypot(FP[q]-FP[q-st*3],FP[q+1]-FP[q-st*3+1],FP[q+2]-FP[q-st*3+2])}for(let i=0;i<=b.mu;i++)rp.set([L[i]-L[b.nu]+n*.0517+.0042,-ly[i],0],(b.fo+j*st+i)*3)}});
  const DF=FP.slice(),DN=FNm.slice(),DT=FT.slice();                                    // 裁剪时的样子，配件照着它贴
  const idx=[];for(const b of TB_){const st=b.mu+1;for(let j=0;j<b.mv-1;j++)for(let i=0;i<b.mu;i++){const a=b.fo+j*st+i,c=a+st;b.sg>0?idx.push(a,c,a+1,a+1,c,c+1):idx.push(a,a+1,c,a+1,c+1,c)}}
  /* 配件：找到最近的布面，记下贴在哪一格、离布面多高 */
  const kit={},put=(k,g,n=0)=>{(kit[k]??=[]).push([g,n])},band=(n,v0,v1,h)=>{const b=TB_[n],q=[0,1,1.15,1,0],st=b.mu+1,mu=b.mu;put('pjT',{band:1,f:(i,j)=>[i,mix(v0,v1,j/4)*(b.mv-1),q[j]*h],nu:mu,nv:4},n)};
  {const L=(p,r,a,b,k='pjT')=>put(k,loft(p,[r,r],a,b)),at=(x,y,d)=>[x,y,pjZ(x,y,d)];
    L(Array.from({length:91},(_,i)=>{const p=pjP(1,-PI/2+i/90*PI*2);return p}),.0006,176,6);
    put(mat,surf(4,60,(u,v)=>at(.0002+u*.0034,mix(-HEM+.0005,-.030,(v+1)/2),.0008),null));for(const e of[-1,1])L(Array.from({length:24},(_,i)=>at(.0002+e*.0034,mix(-HEM+.0005,-.031,i/23),.0010)),.00036,60,5);
    for(let i=0;i<4;i++){const y=-.040-i*.0165,z=pjZ(.0002,y,.0010);put('pjN',lathe([[0,0],[.0017,0],[.0019,.0004],[.0016,.0009],[.0010,.0006],[0,.0006]],20).applyMatrix4(mat4(.0002,y,z,PI/2)));for(const e of[-1,1])put('pjD',new T.SphereGeometry(.00022,8,6).applyMatrix4(mat4(.0002+e*.00045,y,z+.0008,0,0,0,1,1,.5)))}
    const pk=[.0085,.0215,-.053,-.037];put(mat,surf(14,14,(u,v)=>at(mix(pk[0],pk[1],(u+1)/2),mix(pk[2],pk[3],(v+1)/2),.0007),null));L([[pk[0],pk[3]],[pk[0],pk[2]],[pk[1],pk[2]],[pk[1],pk[3]]].flatMap(([x,y],i,A)=>i<3?Array.from({length:9},(_,k)=>at(mix(x,A[i+1][0],k/9),mix(y,A[i+1][1],k/9),.0008)):[at(x,y,.0008)]),.00030,90,5);L(Array.from({length:9},(_,k)=>at(mix(pk[0],pk[1],k/8),pk[3],.0009)),.00062,24,6);
    for(const q of[-1,1]){const quad=(A,B,C,D,d)=>{const at2=(x,y,e)=>[q*x,y,pjZ(x,y,e)];put(mat,surf(14,14,(u,v)=>{const p=(u+1)/2,w=(v+1)/2;return at2(mix(mix(A[0],B[0],p),mix(D[0],C[0],p),w),mix(mix(A[1],B[1],p),mix(D[1],C[1],p),w),d)},null));L([A,B,C,D].flatMap(([x,y],i,Z)=>i<3?Array.from({length:8},(_,k)=>at2(mix(x,Z[i+1][0],k/8),mix(y,Z[i+1][1],k/8),d+.0002)):[at2(x,y,d+.0002)]),.00042,72,6)};
      quad([.0006,-.0365],[.0140,-.0215],[.0118,-.0180],[.0042,-.0075],.0017);quad([.0086,-.0170],[.0172,-.0150],[.0128,-.0052],[.0052,-.0042],.0027)}
    put(mat,surf(40,8,(u,v)=>{const a=-PI/2+u*1.25,p=pjP(mix(0,.034,(1-v)/2),a),n=hypot(p[0],p[2])||1;return[p[0]+p[0]/n*.0014,p[1]+.0014,p[2]+p[2]/n*.0014]},null));
    for(const n of[1,2])band(n,.90,1,.0007);for(const n of[3,4])band(n,.91,1,.0005)}
  const near=(p,n,h)=>{const b=TB_[n],st=b.mu+1,q=(i,j)=>(b.fo+j*st+i)*3,d=(i,j)=>{const k=q(i,j);return(DF[k]-p[0])**2+(DF[k+1]-p[1])**2+(DF[k+2]-p[2])**2};let[bi,bj]=h.i<0?[0,0]:[h.i,h.j],e=h.i<0?1e9:d(bi,bj);if(h.i<0)for(let j=0;j<b.mv;j++)for(let i=0;i<b.mu;i++){const x=d(i,j);if(x<e){e=x;bi=i;bj=j}}for(let m=1;m;){m=0;const ci=bi,cj=bj;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const i=(ci+x+b.mu)%b.mu,j=clamp(cj+y,0,b.mv-1),z=d(i,j);if(z<e-1e-14){e=z;bi=i;bj=j;m=1}}}h.i=bi;h.j=bj;
    const k=q(bi,bj),dx=p[0]-DF[k],dy=p[1]-DF[k+1],dz=p[2]-DF[k+2],r=q(bi+1,bj),l=bi?q(bi-1,bj):q(b.mu-1,bj),u=bj?q(bi,bj-1):k,w=bj<b.mv-1?q(bi,bj+1):k,ex=DF[r]-DF[l],ey=DF[r+1]-DF[l+1],ez=DF[r+2]-DF[l+2],fx=DF[w]-DF[u],fy=DF[w+1]-DF[u+1],fz=DF[w+2]-DF[u+2],hv=bj&&bj<b.mv-1?2:1;
    let U=bi+clamp(2*(dx*ex+dy*ey+dz*ez)/(ex*ex+ey*ey+ez*ez||1),-1,1),Y=clamp(bj+clamp(hv*(dx*fx+dy*fy+dz*fz)/(fx*fx+fy*fy+fz*fz||1),-1,1),0,b.mv-1);U=(U+b.mu)%b.mu;return[U,Y]};
  const bl=(A,k,st,fu,fv,c)=>(A[k+c]*(1-fu)+A[k+3+c]*fu)*(1-fv)+(A[k+st*3+c]*(1-fu)+A[k+st*3+3+c]*fu)*fv;
  const grp=new T.Group(),parts=[],pos0=k=>new T.BufferAttribute(new Float32Array(k*3),3).setUsage(T.DynamicDrawUsage);
  const mesh=(k,n,ix,r)=>{const g=new T.BufferGeometry();g.setAttribute('position',pos0(n));g.setAttribute('normal',pos0(n));g.setAttribute('rp',new T.BufferAttribute(r,3));g.setIndex(ix);g.boundingSphere=new T.Sphere(V(0,-.07,0),.13);g.boundingBox=new T.Box3(V(-.09,-.17,-.09),V(.09,.03,.09));const m=new T.Mesh(g,M[k]);m.castShadow=m.receiveShadow=true;m.userData.cloth=1;m.name='睡衣';grp.add(m);return g};
  const main=mesh(mat,FN,idx,rp);main.attributes.position.array=FP;main.attributes.normal.array=FNm;
  for(const k in kit){const P=[],Q=[],I=[],R=[];for(const[g,n]of kit[k]){const b=TB_[n],st=b.mu+1,o=P.length;
      if(g.band){for(let j=0;j<=g.nv;j++)for(let i=0;i<=g.nu;i++){const[u,v,h]=g.f(i,j);P.push([n,u===b.mu?0:u,v,0,0,h,0,0,1])}for(let j=0;j<g.nv;j++)for(let i=0;i<g.nu;i++){const a=o+j*(g.nu+1)+i,c=a+g.nu+1;b.sg>0?I.push(a,c,a+1,a+1,c,c+1):I.push(a,a+1,c,a+1,c+1,c)}continue}
      const p=g.attributes.position,q=g.attributes.normal,h={i:-1,j:0};for(let i=0;i<p.count;i++){const x=[p.getX(i),p.getY(i),p.getZ(i)],[U,Y]=near(x,n,h),u0=min(b.mu-1,floor(U)),v0=min(b.mv-2,floor(Y)),fu=U-u0,fv=Y-v0,K=(b.fo+v0*st+u0)*3,B=(A,c)=>bl(A,K,st,fu,fv,c),nn=V(B(DN,0),B(DN,1),B(DN,2)).normalize(),tt=V(B(DT,0),B(DT,1),B(DT,2)).addScaledVector(nn,-(B(DT,0)*nn.x+B(DT,1)*nn.y+B(DT,2)*nn.z)).normalize(),bb=V().crossVectors(nn,tt),d=V(x[0]-B(DF,0),x[1]-B(DF,1),x[2]-B(DF,2)),m=V(q.getX(i),q.getY(i),q.getZ(i));P.push([n,U,Y,d.dot(tt),d.dot(bb),d.dot(nn),m.dot(tt),m.dot(bb),m.dot(nn)])}
      const ix=g.index;for(let i=0;i<(ix?ix.count:p.count);i++)I.push(o+(ix?ix.getX(i):i))}
    const n=P.length,K=new Uint32Array(n),S_=new Uint16Array(n),C=new Float32Array(n*8),r=new Float32Array(n*3);P.forEach(([t,U,Y,...e],i)=>{const b=TB_[t],st=b.mu+1,u0=min(b.mu-1,floor(U)),v0=min(b.mv-2,floor(Y));K[i]=(b.fo+v0*st+u0)*3;S_[i]=st*3;C.set([U-u0,Y-v0,...e],i*8);for(let c=0;c<3;c++)r[i*3+c]=bl(rp,K[i],st,U-u0,Y-v0,c)+(c<2?.0021:0)});
    parts.push({g:mesh(k,n,I,r),K,S:S_,C,n})}
  const dress_=()=>{fine();for(const{g,K,S,C,n}of parts){const p=g.attributes.position.array,q=g.attributes.normal.array;for(let i=0;i<n;i++){const k=K[i],s=S[i],e=i*8,u=C[e],v=C[e+1],a=(1-u)*(1-v),b=u*(1-v),c=(1-u)*v,d=u*v,k1=k+3,k2=k+s,k3=k2+3,f=(A,o)=>A[k+o]*a+A[k1+o]*b+A[k2+o]*c+A[k3+o]*d;
        let nx=f(FNm,0),ny=f(FNm,1),nz=f(FNm,2),l=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;let tx=f(FT,0),ty=f(FT,1),tz=f(FT,2);l=tx*nx+ty*ny+tz*nz;tx-=nx*l;ty-=ny*l;tz-=nz*l;l=1/(sqrt(tx*tx+ty*ty+tz*tz)||1);tx*=l;ty*=l;tz*=l;const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx,x=C[e+2],y=C[e+3],z=C[e+4],X=C[e+5],Y=C[e+6],Z=C[e+7],o=i*3;
        p[o]=f(FP,0)+tx*x+bx*y+nx*z;p[o+1]=f(FP,1)+ty*x+by*y+ny*z;p[o+2]=f(FP,2)+tz*x+bz*y+nz*z;q[o]=tx*X+bx*Y+nx*Z;q[o+1]=ty*X+by*Y+ny*Z;q[o+2]=tz*X+bz*Y+nz*Z}
      g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}main.attributes.position.needsUpdate=main.attributes.normal.needsUpdate=true};
  /* 木衣架 */
  const hb=new Batch(),hg=new T.Group();hb.lab='衣架';hb.in(mat4(0,-HOOK,0),()=>{hb.rod('iWoodL',V(-.0255,-.0260,0),V(.0255,-.0260,0),.0012);hb.add('iWoodL',loft([[-.0265,-.0172,0],[-.0170,-.0115,0],[-.0060,-.0062,0],[0,-.0050,0],[.0060,-.0062,0],[.0170,-.0115,0],[.0265,-.0172,0]],[.0014,.0019,.0020,.0022,.0020,.0019,.0014],50,12));for(const q of[-1,1])hb.rod('iWoodL',V(q*.0255,-.0172,0),V(q*.0250,-.0260,0),.0011);
    hb.add('iGold',loft([[0,-.0055,0],[0,.0060,0],[.0012,.0095,0],[.0050,.0130,0],[.0046,.0176,0],[0,.0198,0],[-.0044,.0178,0],[-.0050,.0142,0]],[.0008,.0008,.0008,.0008,.0008,.0008,.0008,.0009],60,8))});hg.add(hb.build());hg.position.y=HOOK;hg.rotation.order='YXZ';
  const root=new T.Group();root.applyMatrix4(mF);root.add(grp,hg);room.add(root);
  /* 人和戳它的手指，换到这件衣服自己的方向里 */
  const po=V(RACK[0],0,RACK[1]).applyMatrix4(iF),wl=[[V(1,0,0),-.577],[V(0,0,-1),-.340]].map(([n,d])=>{const m=n.clone().transformDirection(iF);return[m.x,m.z,d-(n.x*mF.elements[12]+n.z*mF.elements[14])]}),ra=atan2(s*PJ[0],PJ[1]),rx=[s*cos(ra),s*sin(ra),PJ[0]],rz=[-sin(ra),cos(ra),PJ[1]];
  const BR=.0245;                                                                        // 人有多粗
  /* qt：多久没人碰了。刚碰过时布自由地晃；安静下来以后阻力慢慢变大，最后每一步的动静一点点收到零，平平地停住，不会一直细细地抖 */
  const XS=new Float32Array(N*3),LD=new Float32Array(N*3),GN=new Float32Array(N).fill(1);
  G.step=(dt)=>{const q0=sstep(.15,1.3,G.qt),wq=1-sstep(.7,2.4,G.qt),h=dt/CLS,dm=exp(-(1.9+16*q0)*h),rb=.55*(1-sstep(0,.25,G.qt)),c=G.c,pc=G.pc,moved=c.x<8&&pc.x<8,ph=G.poke,hy0=G.hy,hp0=G.hp;XS.set(X);
    let fz=0,fx=0;for(let i=176;i<440;i++){fz+=X[i*3+2];fx+=X[i*3+2]*X[i*3]}fz/=264;fx/=264;
    // 衣架像个小摆：布被推，衣架也跟着转、跟着晃
    G.vy+=((-fx*3.4e4-G.hy*0)*1-(G.hy)*34-G.vy*3.2)*dt;G.vp+=(-(fz-sin(G.hp)*-.07)*520-G.hp*60-G.vp*3.6)*dt;G.hy+=G.vy*dt;G.hp+=G.vp*dt;
    // 身体顶到衣架横杆，衣架就绕着挂钩往后让
    if(c.x<8&&c.y>-.075){const cp=cos(G.hp),L=.043*cp,cx=cos(G.hy),sx=sin(G.hy),z0=-.043*sin(G.hp),bx=z0*sx,bz=z0*cx,u=clamp((c.x-bx)*cx-(c.z-bz)*sx,-.026,.026),px=bx+u*cx,pz=bz-u*sx,dx=px-c.x,dz=pz-c.z,l=hypot(dx,dz)||1e-6,e=.0305-l;if(e>0){const k=min(1,dt*22),nz=(dz*cx+dx*sx)/l,w=1/(L*L+u*u);G.hp-=e*nz*L*w*k;G.hy-=e*nz*u*w*k;G.vp*=1-k*.6;G.vy*=1-k*.6}}
    G.hy=clamp(mix(hy0,G.hy,wq),-.50,.50);G.hp=clamp(mix(hp0,G.hp,wq),-.50,.50);hg.rotation.set(G.hp,G.hy,0);
    const cy=cos(G.hy),sy=sin(G.hy),cp=cos(G.hp),sp=sin(G.hp);
    for(let q=0;q<N;q++)if(!W[q]){const k=q*3,x=D0[k],y=D0[k+1]-HOOK,z=D0[k+2],y1=y*cp-z*sp,z1=y*sp+z*cp;VX[k]=x*cy+z1*sy;VX[k+1]=y1+HOOK;VX[k+2]=-x*sy+z1*cy}
    for(let n=0;n<CLS;n++){const f=(n+1)/CLS,m=1/(CLS-n);
      for(let q=0,k=0;q<N;q++,k+=3){if(!W[q]){if(q<1320/3*3||1){X[k]+=(VX[k]-X[k])*m;X[k+1]+=(VX[k+1]-X[k+1])*m;X[k+2]+=(VX[k+2]-X[k+2])*m}continue}O[k]=X[k];O[k+1]=X[k+1];O[k+2]=X[k+2];VX[k+1]-=CLG*h;X[k]+=VX[k]*h;X[k+1]+=VX[k+1]*h;X[k+2]+=VX[k+2]*h}
      // 裤腰跟着衣身里的中线走
      for(let i=0;i<LG.length;i++){const L=LG[i],q=L[0]*3,a=L[1]*3,b=L[2]*3;if(L[3]){for(let c=0;c<3;c+=2)X[q+c]=(X[a+c]+X[b+c])/2;X[q]+=D0[q]-(D0[a]+D0[b])/2;X[q+2]+=D0[q+2]*.6}else{const A=max(X[a+2],X[b+2])-.0007,B=min(X[a+2],X[b+2])+.0007;X[q+2]=A>B?clamp(X[q+2],B,A):(A+B)/2}}
      for(let i=0;i<NC;i++){const p=CA[i],q=CB[i],a=p*3,b=q*3,w=W[p]+W[q];const x=X[b]-X[a],y=X[b+1]-X[a+1],z=X[b+2]-X[a+2],l=sqrt(x*x+y*y+z*z)||1e-9,e=(l-CL[i])/l/w*(l<CL[i]&&CK[i]>.2?CK[i]*.45:CK[i]);if(W[p]){X[a]+=x*e;X[a+1]+=y*e;X[a+2]+=z*e}if(W[q]){X[b]-=x*e;X[b+1]-=y*e;X[b+2]-=z*e}}
      for(let i=0;i<GA.length;i++){const a=GA[i]*3,b=GB[i]*3,g=(X[a]-X[b])*sy+(X[a+2]-X[b+2])*cy,e=(GM[i]-g)/2;if(e>0){X[a]+=sy*e;X[a+2]+=cy*e;X[b]-=sy*e;X[b+2]-=cy*e}}
      // 衣架横杆夹在前后两层中间，不会顶穿
      {const z0=-.043*sp;for(let r=3;r<7;r++)for(let i=0;i<44;i++){const k=(r*44+i)*3;if(abs(D0[k])>.0262)continue;const f=i>11&&i<33?1:i<11||i>33?-1:0,e=.0022-f*(X[k]*sy+X[k+2]*cy-z0);if(f&&e>0){X[k]+=f*sy*e;X[k+2]+=f*cy*e}}}
      // 袖子不陷进衣身
      for(const t of[1,2]){const b=TB_[t],g=t===1?-1:1,sd=t===1?33:11,gx=g*cy,gz=-g*sy;for(let j=2;j<14;j++){const r=SR2[j],e=(r*44+sd)*3,al=.0085*(1-sstep(1,7,j))-.0007;let sx=0;for(let i=0;i<16;i++){const k=(b.o+j*16+i)*3,u=(X[e]-X[k])*gx+(X[e+2]-X[k+2])*gz-al;if(u>0){X[k]+=gx*u*.8;X[k+2]+=gz*u*.8;sx+=u}}sx*=.02;X[e]-=gx*sx;X[e+2]-=gz*sx}}
      const bx=moved?mix(pc.x,c.x,f):c.x,by=c.y,bz=moved?mix(pc.z,c.z,f):c.z,hit=c.x<8;
      for(let q=0,k=0;q<N;q++,k+=3){if(!W[q])continue;let x=X[k],y=X[k+1],z=X[k+2];const x0=x,y0=y,z0=z;
        if(hit){const dx=x-bx,dz=z-bz,dy=max(0,y-by),d2=dx*dx+dz*dz+dy*dy;if(d2<BR*BR&&d2>1e-12){const l=sqrt(d2),e=(BR-l)/l;x+=dx*e;z+=dz*e;y+=dy*e*.3}}
        if(ph){const dx=x-ph.x,dy=y-ph.y,dz=z-ph.z,l=sqrt(dx*dx+dy*dy+dz*dz);if(l<ph.r&&l>1e-6){const e=(ph.r-l)/l;x+=dx*e;y+=dy*e;z+=dz*e}}
        {const dx=x-po.x,dz=z-po.z,l=sqrt(dx*dx+dz*dz);if(l<.0062&&l>1e-6){const e=.0062/l;x=po.x+dx*e;z=po.z+dz*e}}
        const u=rx[0]*x+rx[1]*z+rx[2],w=rz[0]*x+rz[1]*z+rz[2],lim=w>.008&&w<.0225&&y>-.075?.0074:.0011;if(u<lim){x+=rx[0]*(lim-u);z+=rx[1]*(lim-u)}
        for(const L of wl){const e=L[2]-(L[0]*x+L[1]*z);if(e>0){x+=L[0]*e;z+=L[1]*e}}
        // 被身体、墙、柱子顶开的那一段不算速度：布贴上去就贴着，不会弹回来又顶开。贴着的地方还有点摩擦
        const px=x-x0,py=y-y0,pz=z-z0,pl=px*px+py*py+pz*pz;if(pl>0){const g=1-rb;O[k]+=px*g+(x0-O[k])*.25;O[k+1]+=py*g+(y0-O[k+1])*.25;O[k+2]+=pz*g+(z0-O[k+2])*.25}
        X[k]=x;X[k+1]=y;X[k+2]=z}
      for(let q=0,k=0;q<N;q++,k+=3)if(W[q]){VX[k]=(X[k]-O[k])/h*dm;VX[k+1]=(X[k+1]-O[k+1])/h*dm;VX[k+2]=(X[k+2]-O[k+2])/h*dm}
      }
    // 某一点上一步往这边、这一步又往回，就是在来回抖：把它的步子压小；顺着一个方向走的慢慢放开
    for(let q=0,k=0;q<N;q++,k+=3){const x=X[k]-XS[k],y=X[k+1]-XS[k+1],z=X[k+2]-XS[k+2],d=x*LD[k]+y*LD[k+1]+z*LD[k+2];let g=GN[q];g=d<0?max(.08,g*.55):min(1,g*1.10+.004);GN[q]=g;g=W[q]?g*wq:wq;LD[k]=x;LD[k+1]=y;LD[k+2]=z;if(g<1){X[k]=XS[k]+x*g;X[k+1]=XS[k+1]+y*g;X[k+2]=XS[k+2]+z*g;VX[k]*=g;VX[k+1]*=g;VX[k+2]*=g}}
    let v=0;for(let k=0;k<N*3;k++)if(W[k/3|0])v+=VX[k]*VX[k];G.e=sqrt(v/N);pc.copy(c)};
  G.dress=dress_;G.D0=D0;G.TB=TB_;dress_();return G};
const pjs=[garment(-1,'pjB'),garment(1,'pjP')],pjV=V(),pjT0=V();
const pjPoke=(p,d)=>{for(const g of pjs){const q=p.clone().applyMatrix4(g.iF),n=d.clone().transformDirection(g.iF);if(hypot(q.x,q.z)<.06&&q.y<.005&&q.y>-.145){g.pk={q,n,t:0};g.on=true;g.still=g.qt=0;return true}}return false};
/* 每帧：人靠近、手指戳过来才算；没人碰、也不晃了就停 */
const simCloth=(dt,room_)=>{pjV.copy(camera.position).applyMatrix4(HI);for(const g of pjs){const c=g.c,nr=room_&&hypot(pjV.x-g.mF.elements[12],pjV.z-g.mF.elements[14])<.12;if(nr){pjT0.copy(pjV).applyMatrix4(g.iF);if(pjT0.distanceToSquared(g.last||V())>2.5e-7){g.on=true;g.still=g.qt=0;(g.last??=V()).copy(pjT0)}if(c.x>8)g.pc.set(9,9,9);c.copy(pjT0);c.y+=.004}else if(c.x<8){c.set(9,9,9);g.pc.set(9,9,9);g.on=true;g.still=g.qt=0}
    if(g.pk){const k=g.pk,u=k.t+=dt;g.qt=0;if(u>.55){g.pk=g.poke=null}else{const r=.011,a=sin(PI*min(1,u/.55))**.7;g.poke={x:k.q.x+k.n.x*(-r+.016*a),y:k.q.y+k.n.y*(-r+.016*a),z:k.q.z+k.n.z*(-r+.016*a),r}}}
    if(!g.on)continue;g.ac=min(.034,(g.ac||0)+dt);if(g.ac<1/75)continue;g.sd=mix(g.sd??g.ac,g.ac,.06);g.qt+=g.ac;g.step(g.sd);g.ac=0;g.still=g.e<.0016?g.still+1:0;if((g.still>25||g.qt>2.5)&&!g.pk)g.on=false;if(room_||!g.on)g.dress()}};
// 两件衣服背后到墙角是一整块进不去的地方：人只能从正面把布顶进去
const pjWall=q=>{const[a,b]=pjs.map(g=>g.hk),u=a[2]-q.x*a[0]-q.z*a[1],w=b[2]-q.x*b[0]-q.z*b[1];if(u>0&&w>0){const[n,o]=u<w?[a,u]:[b,w];q.x+=n[0]*o;q.z+=n[1]*o}};
