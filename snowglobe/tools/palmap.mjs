// 重算 src/palmap.js：玩偶在屋里哪些地方能站。挪动家具、改玩偶大小或动作以后跑一次：node tools/palmap.mjs（需要本机装有 Chrome，可用 CHROME 指定路径）
import {spawn,spawnSync} from 'child_process';import fs from 'fs';import os from 'os';import path from 'path';import {fileURLToPath,pathToFileURL} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'palmap-')),page=path.join(tmp,'audit.html');
if(spawnSync(process.execPath,['build.mjs'],{cwd:root,env:{...process.env,AUDIT:'1',OUT:page},stdio:'inherit'}).status)process.exit(1);
const launch=async({exe,port,flags=[],dir,w=1920,h=1080,dsf=1})=>{
  const p=spawn(exe,[`--remote-debugging-port=${port}`,`--user-data-dir=${dir}`,'--no-first-run','--no-default-browser-check','--headless=new',`--window-size=${w},${h}`,`--force-device-scale-factor=${dsf}`,'--autoplay-policy=no-user-gesture-required',...flags,'about:blank'],{stdio:'ignore'});
  let ws;for(let i=0;i<60;i++){try{const l=await(await fetch(`http://127.0.0.1:${port}/json`)).json();const t=l.find(x=>x.type==='page');if(t){ws=t.webSocketDebuggerUrl;break}}catch{}await new Promise(r=>setTimeout(r,250))}
  const s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let id=0;const m=new Map(),logs=[];s.onmessage=e=>{const d=JSON.parse(e.data);if(d.id){m.get(d.id)?.(d);m.delete(d.id)}else if(d.method==='Runtime.exceptionThrown')logs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);else if(d.method==='Runtime.consoleAPICalled'&&/error|warn/.test(d.params.type))logs.push(d.params.args.map(a=>a.value??a.description).join(' ').slice(0,400))};
  const send=(method,params={})=>new Promise(r=>{m.set(++id,r);s.send(JSON.stringify({id,method,params}))});
  await send('Runtime.enable');await send('Page.enable');
  const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result?.exceptionDetails)throw Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);return r.result?.result?.value};
  const shot=async f=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(f,Buffer.from(r.result.data,'base64'))};
  return{send,ev,shot,logs,close:async()=>{try{await send('Browser.close')}catch{}setTimeout(()=>p.kill(),1500)}}};
const sleep=t=>new Promise(r=>setTimeout(r,t));

// 以下两段在页面里运行
const VOX=`/* 把屋里所有东西的表面拆成 3 毫米小格，再拿玩偶身上每个点去查 */
window.VX=(()=>{const G=__globe,T=YARD.THREE,H=.003,L=[-.63,.045,-.86],N=[420,70,540],id=(i,j,k)=>i+N[0]*(j+N[1]*k),A=new Uint8Array(N[0]*N[1]*N[2]),names=['-'];
 const skip=new Set();for(const p of G.pals)p.g.traverse(o=>skip.add(o));G.cat?.traverse?.(o=>skip.add(o));for(const d of G.doors)d.traverse(o=>skip.add(o));for(const g of[...YARD.pengs,...YARD.team.map(q=>q[0]),YARD.sled])g?.traverse?.(o=>skip.add(o));G.cat?.g?.traverse?.(o=>skip.add(o));
 const m=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),im=new T.Matrix4(),bx=new T.Box3(),R=new T.Box3(new T.Vector3(...L),new T.Vector3(L[0]+N[0]*H,L[1]+N[1]*H,L[2]+N[2]*H));let tri=0;
 const put=(g,mm,n)=>{const p=g.attributes.position,ix=g.index,c0=ix?ix.count:p.count,dr=g.drawRange,E=Math.min(c0,dr.start+dr.count);for(let t=dr.start;t+2<E;t+=3){const q=i=>ix?ix.getX(t+i):t+i;a.fromBufferAttribute(p,q(0)).applyMatrix4(mm);b.fromBufferAttribute(p,q(1)).applyMatrix4(mm);c.fromBufferAttribute(p,q(2)).applyMatrix4(mm);
   if(Math.max(a.y,b.y,c.y)<L[1]||Math.min(a.y,b.y,c.y)>R.max.y||Math.max(a.x,b.x,c.x)<L[0]||Math.min(a.x,b.x,c.x)>R.max.x||Math.max(a.z,b.z,c.z)<L[2]||Math.min(a.z,b.z,c.z)>R.max.z)continue;tri++;
   const n1=Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/(H*.7))||1;for(let u=0;u<=n1;u++)for(let v=0;v<=n1-u;v++){const w=n1-u-v,x=(a.x*u+b.x*v+c.x*w)/n1,y=(a.y*u+b.y*v+c.y*w)/n1,z=(a.z*u+b.z*v+c.z*w)/n1,i=(x-L[0])/H|0,j=(y-L[1])/H|0,k=(z-L[2])/H|0;if(x>=L[0]&&y>=L[1]&&z>=L[2]&&i<N[0]&&j<N[1]&&k<N[2])A[id(i,j,k)]=n}}};
 let RT=G.doors[1];while(RT.parent)RT=RT.parent;for(const SC of new Set([RT,G.kin,G.scene])){SC.updateMatrixWorld(true);SC.traverse(o=>{if(!o.isMesh||skip.has(o)||!o.geometry?.attributes?.position)return;let v=o;while(v){if(!v.visible&&v!==o)return;v=v.parent}const mt=Array.isArray(o.material)?o.material[0]:o.material;if(mt.depthWrite===false||mt.blending===T.AdditiveBlending||o.geometry.attributes.fh)return;if(!o.visible)return;
  m.multiplyMatrices(G.HI,o.matrixWorld);const g=o.geometry;let n=0;const nm=(o.lab||o.name||o.parent?.lab||o.parent?.name||'')+'#'+(mt.name||mt.type.slice(4,12)+mt.color?.getHexString?.());const go=mm=>{if(!g.boundingBox)g.computeBoundingBox();bx.copy(g.boundingBox).applyMatrix4(mm);if(!bx.intersectsBox(R))return;if(!n){n=names.indexOf(nm);if(n<0){n=names.length<255?names.push(nm)-1:254}}put(g,mm,n)};
  if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);im.premultiply(m);go(im)}else go(m)})}
 return{A,N,L,H,names,id,tri,at(x,y,z){const i=(x-L[0])/H|0,j=(y-L[1])/H|0,k=(z-L[2])/H|0;return i<0||j<0||k<0||i>=N[0]||j>=N[1]||k>=N[2]?0:A[id(i,j,k)]}}})();
/* 玩偶表面的点（取绒毛外沿），每个部件各记一份 */
window.PTS=p=>{const T=YARD.THREE,out=[],v=new T.Vector3(),m=new T.Matrix4();p.g.updateMatrixWorld(true);const bases=new Map(p.furs.map(q=>[q.base,q]));p.g.traverse(o=>{if(!o.isMesh||o===p.sh||o.geometry.attributes.fh)return;m.multiplyMatrices(__globe.HI,o.matrixWorld);const g=o.geometry,P=g.attributes.position,n=P.count,s=Math.max(1,Math.round(n/2600));for(let i=0;i<n;i+=s){v.fromBufferAttribute(P,i).applyMatrix4(m);out.push(v.x,v.y,v.z)}});return out};
`;
const BAKE=`window.RUN=()=>{const G=__globe,{A,N,L,H}=VX,o=[];
 // 两只玩偶站、走、跑、歪头时，每 5 毫米高离中轴最远多少（再加绒毛 1 毫米、余量 1.5 毫米）
 const B=new Float32Array(26);for(const p of G.pals){p.g.visible=true;p.bl=99;for(const[v,n]of[[0,1],[.15,6],[.27,6],[.46,6],[.70,6]])for(let i=0;i<n;i++){p.sit=0;p.y=.055;p.yaw=0;p.g.rotation.y=0;p.g.position.set(0,.055,0);p.x=p.z=0;for(let t=0;t<40;t++){p.v=v;p.mx=0;p.mz=1;p.ph=i/6;G.palStep(p,.016)}const Q=PTS(p);for(let k=0;k<Q.length;k+=3){const j=Math.floor((Q[k+1]-.055)/.005);if(j>=0&&j<26)B[j]=Math.max(B[j],Math.hypot(Q[k],Q[k+2]))}}}
 const R=[...B].map((v,i)=>v?Math.max(v,B[i-1]||0,B[i+1]||0)+.0025:0);o.push('各高度半径(毫米) '+R.map(v=>(v*1e3).toFixed(0)).join(' '));window.PR=R;
 const h=.006,X0=-.6,Z0=-.802,nx=200,nz=225,F=new Float32Array(nx*nz).fill(9);
 const e=3,mx=nx*e,mz=nz*e,hh=h/e;const f=new Float32Array(700),v=new Int32Array(700),z=new Float32Array(701);
 R.forEach((r,lv)=>{if(!r)return;const y0=.055+lv*.005,y1=y0+.005;if(y1<.0665)return;const D=new Float32Array(mx*mz).fill(1e7),j0=Math.floor((Math.max(y0,.0645)-L[1])/H),j1=Math.floor((y1-L[1])/H);
  for(let k=0;k<N[2];k++)for(let i=0;i<N[0];i++){let s=0;for(let j=j0;j<=j1&&!s;j++)s=A[i+N[0]*(j+N[1]*k)];if(!s)continue;const a=Math.floor((L[0]+(i+.5)*H-X0)/hh),b=Math.floor((L[2]+(k+.5)*H-Z0)/hh);if(a>=0&&b>=0&&a<mx&&b<mz)D[b*mx+a]=0}
  for(const[n,m,a,b]of[[mx,mz,1,mx],[mz,mx,mx,1]])for(let k=0;k<m;k++){let c=0;for(let i=0;i<n;i++)f[i]=D[k*b+i*a];v[0]=0;z[0]=-1e9;z[1]=1e9;for(let q=1;q<n;q++){let s;do{const w=v[c];s=(f[q]+q*q-f[w]-w*w)/(2*(q-w))}while(s<=z[c]&&--c>=0);c++;v[c]=q;z[c]=s;z[c+1]=1e9}c=0;for(let q=0;q<n;q++){while(z[c+1]<q)c++;D[k*b+q*a]=(q-v[c])**2+f[v[c]]}}
  for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const d=Math.sqrt(D[(b*e+1)*mx+a*e+1])*hh-r;if(d<F[b*nx+a])F[b*nx+a]=d}});
 // 后墙外面，除了厨房都不能站
 for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const x=X0+(a+.5)*h,q=Z0+(b+.5)*h;if(q<-.37&&(x<G.KT.x0||x>G.KT.x1||q<G.KT.z0))F[b*nx+a]=-1}
 // 猫坐在壁炉石台上
 for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const x=X0+(a+.5)*h,q=Z0+(b+.5)*h;F[b*nx+a]=Math.min(F[b*nx+a],Math.hypot(x-.292,q+.130)-.032-Math.max(...R.slice(3,16)))}
 {const t=G.train;for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const x=X0+(a+.5)*h,q=Z0+(b+.5)*h;F[b*nx+a]=Math.min(F[b*nx+a],Math.hypot(x-t.X[0],q-t.X[1])-t.r-.012-Math.max(...R.slice(0,9)))}}
 const C='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';let s='';for(const d of F)s+=C[Math.max(0,Math.min(63,Math.round((d+.0315)*1000)))];window.FLD=s;
 const lab=new Int32Array(nx*nz);let n=0;const sz=[0];for(let q=0;q<nx*nz;q++)if(F[q]>=0&&!lab[q]){n++;let c=0;const S=[q];lab[q]=n;while(S.length){const k=S.pop();c++;for(const d of[1,-1,nx,-nx]){const w=k+d;if(w>=0&&w<nx*nz&&F[w]>=0&&!lab[w]){lab[w]=n;S.push(w)}}}sz.push(c)}
 o.push('各块 '+sz.map((v,i)=>i+':'+v).slice(1).filter(v=>+v.split(':')[1]>12).join(' '));for(let b=2;b<nz;b+=4){let r='';for(let a=1;a<nx;a+=2)r+=lab[b*nx+a]&&sz[lab[b*nx+a]]>12?String.fromCharCode(96+lab[b*nx+a]%26):'.';o.push(r)}
 return o.join('\\n')};

/* 院子：一格 12 毫米。高度都从脚下的雪面（或台阶）算起 */
window.YARDMAP=()=>{const G=__globe,T=YARD.THREE,R=PR,C='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',V=.005,X=-1.5,Z=-1.3,nx=600,nz=596,ny=26,fl=new Float32Array(nx*nz),A=new Uint32Array(nx*nz),S=new Float32Array(nx*nz),LOW=.0175;
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++)fl[k*nx+i]=G.floorY(X+(i+.5)*V,Z+(k+.5)*V);
 const skip=new Set([...G.pals.map(p=>p.g),...G.doors,...YARD.pengs,...YARD.team.map(q=>q[0]),YARD.sled]),bad=o=>{while(o){if(skip.has(o)||!o.visible)return true;o=o.parent}return false},m=new T.Matrix4(),im=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),s=new T.Vector3();let tri=0;
 const put=(g,mm)=>{const p=g.attributes.position,ix=g.index,E=Math.min(ix?ix.count:p.count,g.drawRange.start+g.drawRange.count);if(!g.boundingSphere)g.computeBoundingSphere();s.copy(g.boundingSphere.center).applyMatrix4(mm);const r=g.boundingSphere.radius*mm.getMaxScaleOnAxis();if(s.x+r<X||s.x-r>-X||s.z+r<Z||s.z-r>Z+nz*V||s.y-r>.6)return;
  for(let t=g.drawRange.start;t+2<E;t+=3){const q=i=>ix?ix.getX(t+i):t+i;a.fromBufferAttribute(p,q(0)).applyMatrix4(mm);b.fromBufferAttribute(p,q(1)).applyMatrix4(mm);c.fromBufferAttribute(p,q(2)).applyMatrix4(mm);if(Math.min(a.y,b.y,c.y)>.5||Math.max(a.x,b.x,c.x)<X||Math.min(a.x,b.x,c.x)>-X||Math.max(a.z,b.z,c.z)<Z||Math.min(a.z,b.z,c.z)>Z+nz*V)continue;tri++;
   const n=Math.min(400,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/(V*.8))||1);for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const w=n-u-v,x=(a.x*u+b.x*v+c.x*w)/n,y=(a.y*u+b.y*v+c.y*w)/n,z=(a.z*u+b.z*v+c.z*w)/n,i=(x-X)/V|0,k=(z-Z)/V|0;if(x<X||z<Z||i>=nx||k>=nz)continue;const q=y-fl[k*nx+i],j=Math.floor(q/V);if(q<LOW){if(q>S[k*nx+i])S[k*nx+i]=q}else if(j<ny)A[k*nx+i]|=1<<j}}};
 G.scene.updateMatrixWorld(true);G.scene.traverse(o=>{if(!o.isMesh||bad(o)||!o.geometry?.attributes?.position||o.geometry.attributes.fh)return;const mt=Array.isArray(o.material)?o.material[0]:o.material;if(mt.depthWrite===false||mt.colorWrite===false||mt.blending===T.AdditiveBlending)return;m.multiplyMatrices(G.HI,o.matrixWorld);if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);put(o.geometry,im.premultiply(m))}else put(o.geometry,m)});
 const h=.012,w=250,d=248,F=new Float32Array(w*d),E2=new Float32Array(w*d),HS=G.HM.getMaxScaleOnAxis(),e=G.HM.elements,K=11,D=[];for(let k=-K;k<=K;k++)for(let i=-K;i<=K;i++)D.push([i,k,Math.hypot(i,k)*V]);D.sort((p,q)=>p[2]-q[2]);
 for(let q=0;q<d;q++)for(let p=0;p<w;p++){const x=X+(p+.5)*h,z=Z+(q+.5)*h,I=(x-X)/V|0,J=(z-Z)/V|0,g0=G.palFoot(x,z);let g=g0;for(const[i,k,r]of D){if(r>.024)break;const q=(J+k)*nx+I+i;if(I+i>=0&&I+i<nx&&J+k>=0&&J+k<nz)g=Math.max(g,fl[q]+S[q])}E2[q*w+p]=g-g0;let v=(G.occD(x*HS+e[12],z*HS+e[14])-.030)/HS;
  for(const[i,k,r]of D){if(r-.0465>=v)break;const ii=I+i,kk=J+k;if(ii<0||kk<0||ii>=nx||kk>=nz)continue;const bits=A[kk*nx+ii];if(!bits)continue;const o=fl[kk*nx+ii]-g;for(let j=0;j<ny;j++)if(bits>>>j&1){const y=o+(j+1)*V;if(y<.006)continue;const l=Math.floor(y/.005),t=R[Math.min(25,l)];if(t&&r-t<v)v=r-t}}
  F[q*w+p]=v}
 // 人走不到的地方（篱笆外、墙里面）不留
 {const ok=new Uint8Array(w*d),at=(x,z)=>Math.floor((z-Z)/h)*w+Math.floor((x-X)/h),can=k=>{const x=(X+(k%w+.5)*h)*HS+e[12],z=(Z+((k/w|0)+.5)*h)*HS+e[14];return Math.hypot(x,z)<1.735&&G.occD(x,z)>.0302},S=[at(.2,1)];ok[S[0]]=1;while(S.length){const k=S.pop();for(const q of[k+1,k-1,k+w,k-w])if(q>=0&&q<w*d&&!ok[q]&&can(q)){ok[q]=1;S.push(q)}}for(let k=0;k<w*d;k++)if(!ok[k]&&F[k]>0)F[k]=-.0315}
 let s2='';for(const v of F)s2+=C[Math.max(0,Math.min(63,Math.round((v+.0315)*1000)))];window.YMAP=s2;s2='';for(const v of E2)s2+=C[Math.max(0,Math.min(63,Math.ceil(v*3000)))];window.YLIFT=s2;const o=['院子三角形 '+tri];for(let q=2;q<d;q+=6){let r='';for(let p=1;p<w;p+=3)r+=F[q*w+p]>.0012?'o':'.';o.push(r)}return o.join('\\n')};
`;
const b=await launch({exe:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',port:9790,dir:path.join(tmp,'profile'),w:700,h:500,flags:['--force_high_performance_gpu']});
await b.send('Page.navigate',{url:pathToFileURL(page).href});for(let i=0;i<300;i++){await sleep(100);if(b.logs.length||await b.ev('!!window.__globe'))break}
await b.ev('__globe.put(-.02,.33,.30,[.17,.10,.02]);0');await sleep(1500);await b.ev(VOX+';0');await b.ev(BAKE+';0');console.log(await b.ev('RUN()'));const f=await b.ev('FLD');console.log(await b.ev('YARDMAP()'));const y=await b.ev('YMAP'),l=await b.ev('YLIFT');if(f?.length!==45000||y?.length!==62000||l?.length!==62000)throw Error('没有算出地图 '+b.logs.slice(0,3));
const out=path.join(root,'src/palmap.js'),old=fs.readFileSync(out,'utf8');fs.writeFileSync(out,old.replace(/const PMAP='[^']*'/,()=>`const PMAP='${f}'`).replace(/const PYARD='[^']*'/,()=>`const PYARD='${y}'`).replace(/const PLIFT='[^']*'/,()=>`const PLIFT='${l}'`));console.log('已写入',out);
await b.close();setTimeout(()=>{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:300});process.exit()},2200);
