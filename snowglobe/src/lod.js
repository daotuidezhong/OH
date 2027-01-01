/* ───────── 远近换精度 ─────────
   每个大模型切成小块，后台线程给每块算出几档简化版；画的时候逐块挑：误差落在屏幕上不到半个像素才用简化的，镜头外的块不画。近看永远是原模型。 */
const lodJob=(S,{P,A,I,h,E})=>{                                   // P 位置，A 其余属性 [数组,分量数,权重]，I 索引，h 块大小，E 各档允许的误差
  const nv=P.length/3,U=[[new Uint32Array(P.buffer,P.byteOffset,P.length),3],...A.map(([a,k])=>[new Uint32Array(a.buffer,a.byteOffset,a.length),k])];
  // 完全相同的顶点并成一个
  const weld=U=>{let sz=1;while(sz<nv*2)sz*=2;const H=new Int32Array(sz).fill(-1),R=new Uint32Array(nv);let c=0;for(let i=0;i<nv;i++){let q=2166136261;for(const[a,k]of U)for(let j=0;j<k;j++){q=Math.imul(q^a[i*k+j],16777619);q^=q>>>13}q=(q^q>>>16)&sz-1;
      for(;;){const e=H[q];if(e<0){H[q]=i;R[i]=i;c++;break}let ok=true;for(const[a,k]of U){for(let j=0;j<k;j++)if(a[i*k+j]!==a[e*k+j]){ok=false;break}if(!ok)break}if(ok){R[i]=e;break}q=q+1&sz-1}}return R};
  const R=weld(U),W=weld(U.slice(0,1)),n=I?I.length:nv,J=new Uint32Array(n);let m=0;for(let i=0;i<n;i+=3){const a=R[I?I[i]:i],b=R[I?I[i+1]:i+1],c=R[I?I[i+2]:i+2];if(W[a]===W[b]||W[b]===W[c]||W[a]===W[c])continue;J[m++]=a;J[m++]=b;J[m++]=c}
  // 连在一起的面归为一个零件；小零件整个归块，大面按位置切开（切口锁住，不会裂缝）
  const par=W,find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};for(let i=0;i<m;i+=3){const a=find(J[i]);for(const k of[1,2]){const b=find(J[i+k]);if(a!==b)par[b]=find(a)}}
  const bb=new Map();for(let i=0;i<m;i++){const r=find(J[i]);let b=bb.get(r);if(!b)bb.set(r,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);for(let k=0;k<3;k++){const v=P[J[i]*3+k];if(v<b[k])b[k]=v;if(v>b[k+3])b[k+3]=v}}
  const cells=new Map(),key=(x,y,z,s)=>h>1e5?'0,0,0,0':Math.floor(x/h)+','+Math.floor(y/h)+','+Math.floor(z/h)+','+s;
  for(const b of bb.values()){const big=h<1e5&&Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2])>h*1.6;b.c=big?null:key((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,0)}
  for(let i=0;i<m;i+=3){const b=bb.get(find(J[i]));let c=b.c;if(!c){const a=J[i]*3,d=J[i+1]*3,e=J[i+2]*3;c=key((P[a]+P[d]+P[e])/3,(P[a+1]+P[d+1]+P[e+1])/3,(P[a+2]+P[d+2]+P[e+2])/3,1)}let q=cells.get(c);if(!q)cells.set(c,q=[]);q.push(J[i],J[i+1],J[i+2])}
  const ks=[...cells.keys()].sort((a,b)=>{const p=a.split(','),q=b.split(',');return p[3]-q[3]||p[0]-q[0]||p[2]-q[2]||p[1]-q[1]}),N=ks.length,ML=E.length+1,T_=new Int32Array(N*ML*2).fill(-1),Er=new Float32Array(N*ML),C=new Float32Array(N*4),lv=Array.from({length:ML},()=>[]);
  const mp=new Int32Array(nv).fill(-1),na=A.reduce((s,a)=>s+a[1],0);
  ks.forEach((kk,ci)=>{const L0=Uint32Array.from(cells.get(kk)),lock=kk.endsWith(',1'),vs=[];const loc=new Uint32Array(L0.length);for(let i=0;i<L0.length;i++){const v=L0[i];if(mp[v]<0){mp[v]=vs.length;vs.push(v)}loc[i]=mp[v]}
    const lp=new Float32Array(vs.length*3),la=new Float32Array(vs.length*na),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];vs.forEach((v,i)=>{for(let k=0;k<3;k++){const q=lp[i*3+k]=P[v*3+k];if(q<lo[k])lo[k]=q;if(q>hi[k])hi[k]=q}let o=i*na;for(const[a,k]of A)for(let j=0;j<k;j++)la[o++]=a[v*k+j];mp[v]=-1});
    const c=[0,1,2].map(k=>(lo[k]+hi[k])/2);let r=0;for(let i=0;i<vs.length;i++)r=Math.max(r,Math.hypot(lp[i*3]-c[0],lp[i*3+1]-c[1],lp[i*3+2]-c[2]));C.set([...c,r],ci*4);
    const ext=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])||1;lv[0].push([ci,0,L0,0]);let cur=loc,l=1,acc=0;
    if(L0.length>=36)for(const e of E){if(cur.length<18)break;const w=[];for(const[,k,g]of A)for(let j=0;j<k;j++)w.push(g*Math.min(1,e/ext));const fl=['ErrorAbsolute','Prune','Permissive'];if(lock)fl.push('LockBorder');
      const[q]=S.simplifyWithAttributes(cur,lp,3,la,na,w,null,0,e,fl);acc=acc*.4+e;if(q.length<cur.length*.74){const g=new Uint32Array(q.length);for(let i=0;i<q.length;i++)g[i]=vs[q[i]];lv[l].push([ci,l,g,acc]);l++;cur=q}}});
  // 去掉没人用的顶点，按出现顺序重排
  const all=lv.flat(),used=new Int32Array(nv).fill(-1);let nu=0,ni=0;for(const[,,g]of all){ni+=g.length;for(let i=0;i<g.length;i++)if(used[g[i]]<0)used[g[i]]=nu++}
  const O=nu<65536?new Uint16Array(ni):new Uint32Array(ni);let o=0;for(const[ci,l,g,e]of all){const k=(ci*ML+l);T_[k*2]=o;T_[k*2+1]=g.length;Er[k]=e;for(let i=0;i<g.length;i++)O[o++]=used[g[i]]}
  const pack=(a,k)=>{const q=new Float32Array(nu*k);for(let i=0;i<nv;i++){const u=used[i];if(u>=0)for(let j=0;j<k;j++)q[u*k+j]=a[i*k+j]}return q};
  return{P:pack(P,3),A:A.map(([a,k])=>pack(a,k)),I:O,T:T_,E:Er,C,ML,n0:m}};
const LOD={eps:.5,n:0,gs:new Set(),on:true,rt:()=>rtA};
const lodS=new Int32Array(8192),lodC=new Int32Array(8192),lodN=new Int32Array(8192);let lodCur=-1,lodI=0;
{ // 一次调用画出挑中的所有小块
  const g=renderer.getContext(),X=g.getExtension('WEBGL_multi_draw'),D=g.drawElements.bind(g),DI=g.drawElementsInstanced.bind(g),off=new Int32Array(8192);
  const fix=t=>{const b=t===g.UNSIGNED_INT?4:2;for(let i=0;i<lodCur;i++)off[i]=lodS[i]*b;return off};
  g.drawElements=(m,c,t,o)=>{/*TRI1*/if(lodCur<0)return D(m,c,t,o);if(!lodCur)return;fix(t);if(lodCur===1)D(m,lodC[0],t,off[0]);else if(X)X.multiDrawElementsWEBGL(m,lodC,0,t,off,0,lodCur);else for(let i=0;i<lodCur;i++)D(m,lodC[i],t,off[i])};
  g.drawElementsInstanced=(m,c,t,o,n)=>{/*TRI2*/if(lodCur<0)return DI(m,c,t,o,n);if(!lodCur)return;fix(t);if(X){lodN.fill(n,0,lodCur);X.multiDrawElementsInstancedWEBGL(m,lodC,0,t,off,0,lodN,0,lodCur)}else for(let i=0;i<lodCur;i++)DI(m,lodC[i],t,off[i],n)};
}
const lodM=new T.Matrix4(),lodV=new T.Vector3(),lodF=new T.Frustum(),lodB=new T.Vector2();
const lodSetup=(o,cam)=>{lodM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(o.matrixWorld);lodF.setFromProjectionMatrix(lodM);lodV.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(lodM.copy(o.matrixWorld).invert())};
// K：一单位长度在一单位远处占多少像素；返回允许误差的系数（误差 ≤ f·距离）
const lodK=(cam,h,eps)=>eps/(cam.projectionMatrix.elements[5]*h/2);
const lodDraw=(o,cam,h,eps,fixed=0)=>{const L=o.geometry.lod;if(!L||!LOD.on){lodCur=-1;return}lodSetup(o,cam);const f=fixed?0:lodK(cam,h,eps),{C,T:B,E,ML}=L,n=C.length/4,pl=lodF.planes,x=lodV.x,y=lodV.y,z=lodV.z;let k=0,end=-1;
  for(let i=0;i<n;i++){const a=C[i*4],b=C[i*4+1],c=C[i*4+2],r=C[i*4+3];let out=false;for(let p=0;p<6;p++){if(p===4)continue;const q=pl[p],N=q.normal;if(N.x*a+N.y*b+N.z*c+q.constant<-r){out=true;break}}if(out)continue;
    const lim=fixed||f*max(1e-4,hypot(a-x,b-y,c-z)-r);let l=0;while(l+1<ML&&B[(i*ML+l+1)*2]>=0&&E[i*ML+l+1]<=lim)l++;const s=B[(i*ML+l)*2],m=B[(i*ML+l)*2+1];if(!m)continue;
    if(s===end)lodC[k-1]+=m;else{if(k>=8192)break;lodS[k]=s;lodC[k++]=m}end=s+m}
  lodCur=k};
// 绒毛：一层层壳叠出来的，层与层在屏幕上不到半个像素时就不必叠那么多层
const lodFur=(o,cam,h,eps,fixed)=>{const G=o.geometry,a=G.attributes.fh,N=o.nf??=a.count;lodDraw(o,cam,h,eps*2,fixed);const s=G.boundingSphere,d=max(.02,lodV.distanceTo(s.center)-s.radius*.8),px=o.len/(lodK(cam,h,1)*d),n=LOD.on?clamp(ceil(px*1.7/max(.5,eps)*.5)+3,4,N):N;if(G.instanceCount!==n){G.instanceCount=n;for(let i=0;i<n;i++)a.array[i]=(n-i)/n;a.needsUpdate=true}};   // 从毛尖往毛根画：外层盖住的地方，里层不用再算
// 一整批实例共用一档：按最近的那一个算
const lodInst=(o,cam,h,eps,fixed=0)=>{const L=o.geometry.lod;if(!L)return;let l=0;if(LOD.on){lodSetup(o,cam);const s=o.boundingSphere,q=o.lodS??1,lim=fixed||lodK(cam,h,eps)*max(1e-4,lodV.distanceTo(s.center)-s.radius);while(l+1<L.ML&&L.T[(l+1)*2]>=0&&L.E[l+1]*q<=lim)l++}o.geometry.setDrawRange(L.T[l*2],L.T[l*2+1])};
const lodHook=(o,fn)=>{o.lodH=true;o.onBeforeRender=(r,s,cam)=>{const t=r.getRenderTarget(),mir=t&&t!==rtA;fn(o,cam,t?t.height:Hh*dpr,mir?LOD.eps*2.4:LOD.eps)};o.onAfterRender=()=>{lodCur=-1};
  o.onBeforeShadow=(r,q,c,sc)=>{fn(o,sc,512,.8,sc.isOrthographicCamera?.0011:0)};o.onAfterShadow=()=>{lodCur=-1}};
const LW={normal:16,color:70,vc:9,ve:7,mu:6,uv:5,fl:4,k:8};             // 朝向、颜色、贴图坐标的误差也要管，权重越大越不许变
const lodRun=async tick=>{
  // 挑出值得处理的模型
  const jobs=new Map(),skip=new Set(),roots=[scene,inner,kin];for(const p of[...pengs,...furs,...yfurs,...pfurs])p.traverse(o=>skip.add(o));
  const all=[];for(const r of roots)r.traverse(o=>{if(o.isMesh&&!o.userData.cloth&&!o.userData.keep&&!skip.has(o)&&o!==plate&&o!==table&&!all.includes(o))all.push(o)});
  // 成片的实例（松枝、积雪）按位置分成小丛，镜头外的不画
  for(const o of all.slice()){if(!o.isInstancedMesh||!o.still||o.count<160||Object.values(o.geometry.attributes).some(a=>a.isInstancedBufferAttribute))continue;const G=new Map(),e=o.instanceMatrix.array,s=o.still;for(let i=0;i<o.count;i++){const k=floor(e[i*16+12]/s)+','+floor(e[i*16+14]/s);(G.get(k)??G.set(k,[]).get(k)).push(i)}
    const par=o.parent;par.remove(o);all.splice(all.indexOf(o),1);for(const L of G.values()){const q=new T.InstancedMesh(o.geometry,o.material,L.length);let mx=0;L.forEach((i,j)=>{const a=e.subarray(i*16,i*16+16);q.instanceMatrix.array.set(a,j*16);mx=max(mx,hypot(a[0],a[1],a[2]),hypot(a[4],a[5],a[6]),hypot(a[8],a[9],a[10]))});
      if(o.instanceColor){q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(L.length*3),3);L.forEach((i,j)=>q.instanceColor.array.set(o.instanceColor.array.subarray(i*3,i*3+3),j*3))}
      q.castShadow=o.castShadow;q.receiveShadow=o.receiveShadow;q.renderOrder=o.renderOrder;q.matrix.copy(o.matrix);q.position.copy(o.position);q.quaternion.copy(o.quaternion);q.scale.copy(o.scale);q.computeBoundingSphere();q.lodS=mx;par.add(q);all.push(q)}o.dispose()}
  const town=new Set(culled.map(q=>q.m)),shells=new Map([...furs,...yfurs,...pfurs].map(q=>[q.base,q]));
  for(const o of all){const g=o.geometry,n=(g.index?g.index.count:g.attributes.position?.count||0)/3,A=Object.entries(g.attributes);if(g.isInstancedBufferGeometry||g.morphAttributes.position||A.some(([,a])=>!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute))continue;if(o.isInstancedMesh&&!town.has(o)&&!o.boundingSphere)continue;if(n*(o.isInstancedMesh?town.has(o)?culled.find(q=>q.m===o).n:o.count:1)<700||n<60)continue;(jobs.get(g)??jobs.set(g,{g,us:[]}).get(g)).us.push(o)}
  const Q=[...jobs.values()].map(j=>{const g=j.g;g.computeBoundingSphere();const r=g.boundingSphere.radius,ins=j.us.some(o=>o.isInstancedMesh),uvU=j.us.some(o=>{const m=o.material;return m.isShaderMaterial||m.map||m.bumpMap||m.normalMap||m.roughnessMap||m.emissiveMap||m.alphaMap||/\buv\b|vS|onBeforeCompile\w*\(/.test(String(m.onBeforeCompile).slice(0,4e3))}),nm=Object.keys(g.attributes).filter(k=>k!=='position'&&(k!=='uv'||uvU));   // 没人用的贴图坐标不留，顶点才并得起来

   // 误差档位：从模型大小的几千分之一起，每档放宽 2.6 倍
    const yard=!j.us.some(o=>{let p=o;while(p){if(p===world)return true;p=p.parent}}),e0=ins&&!town.has(j.us[0])?r*.012:yard?.00032:.004;j.nm=nm;j.msg={P:g.attributes.position.array,A:nm.map(k=>[g.attributes[k].array,g.attributes[k].itemSize,LW[k]??1]),I:g.index?g.index.array:null,h:ins?1e6:yard?(r>1?.42:max(.12,r*.55)):13,E:[1,2.6,6.8,17.6,46].map(k=>e0*k)};return j}).sort((a,b)=>b.msg.P.length-a.msg.P.length);
  let dn=0;const put=(j,R)=>{const g=new T.BufferGeometry(),o=j.g;g.setAttribute('position',new T.BufferAttribute(R.P,3));j.nm.forEach((k,i)=>g.setAttribute(k,new T.BufferAttribute(R.A[i],o.attributes[k].itemSize)));g.setIndex(new T.BufferAttribute(R.I,1));g.boundingSphere=o.boundingSphere.clone();g.setDrawRange(0,R.n0);if(o.userData.fine)for(let i=0;i<R.E.length;i++)R.E[i]*=o.userData.fine;g.lod={C:R.C,T:R.T,E:R.E,ML:R.ML};
    for(const u of j.us){u.geometry=g;if(town.has(u))culled.find(q=>q.m===u).lod=g.lod;else lodHook(u,u.isInstancedMesh?lodInst:lodDraw);const s=shells.get(u);if(s){for(const k of['position',...j.nm])s.geometry.setAttribute(k,g.attributes[k]);s.geometry.setIndex(g.index);s.geometry.setDrawRange(0,R.n0);s.geometry.lod=g.lod;lodHook(s,lodFur)}}
    o.dispose();LOD.gs.add(g);tick(++dn/LOD.n)};
  const src=`${MESHOPT};const lodJob=${lodJob};`;
  const viaWorker=()=>new Promise((ok,no)=>{const nw=clamp(floor((navigator.hardwareConcurrency||4)/2),1,4),url=URL.createObjectURL(new Blob([src+`MO.MeshoptSimplifier.ready.then(()=>{postMessage(0);onmessage=e=>{const R=lodJob(MO.MeshoptSimplifier,e.data);postMessage(R,[R.P.buffer,R.I.buffer,...R.A.map(a=>a.buffer)])}})`],{type:'text/javascript'}));let live=nw,left=Q.length;const ws=[],bye=()=>{for(const w of ws)w.terminate();URL.revokeObjectURL(url)};if(!left)return ok();
    const to=setTimeout(()=>{if(left===Q.length){bye();no(Error('后台线程没有响应'))}},15000);for(let i=0;i<nw;i++){const w=new Worker(url);ws.push(w);let j=null;const next=()=>{j=Q.shift();if(j)w.postMessage(j.msg)};w.onmessage=e=>{if(j&&e.data){put(j,e.data);j.msg=null;if(!--left){clearTimeout(to);bye();return ok()}}next()};w.onerror=e=>{if(j)Q.push(j);j=null;if(!--live){clearTimeout(to);bye();no(Error(e.message))}}}});
  LOD.n=Q.length;const total=Q.length;try{await viaWorker()}catch(e){try{const MO=new Function(src+'return MO')();await MO.MeshoptSimplifier.ready;while(Q.length){const j=Q.shift();if(j.msg)put(j,lodJob(MO.MeshoptSimplifier,j.msg));await new Promise(r=>setTimeout(r))}}catch(e2){}}   // 不让开后台线程就在这里慢慢算；再不行就全用原模型
  return total};
