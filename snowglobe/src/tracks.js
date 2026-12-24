/* ───────── 雪地细节图：物件脚下的遮蔽，脚印、雪橇辙、动物足迹 ───────── */
{
  const sd=seed,N=1024,cell=v=>(v+2)/4*N;
  // 从地下往上拍一张：离雪面越近的东西越白
  const hT=new T.DataTexture(Uint16Array.from(HF,v=>T.DataUtils.toHalfFloat(v)),HN+1,HN+1,T.RedFormat,T.HalfFloatType);hT.magFilter=hT.minFilter=T.LinearFilter;hT.needsUpdate=true;
  const om=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{h:{value:hT}},vertexShader:`varying vec3 w;void main(){vec4 q=vec4(position,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
   q=modelMatrix*q;w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`varying vec3 w;uniform sampler2D h;void main(){float y=w.y-texture2D(h,((w.xz+2.)/4.*${HN.toFixed(1)}+.5)/${(HN+1).toFixed(1)}).r;if(y>.10)discard;gl_FragColor=vec4(vec3(1.-max(y,0.)/.10),1.);}`});
  const cam=new T.OrthographicCamera(-2,2,2,-2,.01,3);cam.position.set(0,-2,0);cam.up.set(0,0,1);cam.lookAt(0,0,0);
  const rt=new T.WebGLRenderTarget(N,N),s2=new T.Scene(),px=new Uint8Array(N*N*4),hid=[];s2.overrideMaterial=om;
  const par=globe.parent;globe.traverse(o=>{if((o.material===M.snowG||o===pondM||o.isPoints||o.isLine||o.isSprite)&&o.visible){o.visible=false;hid.push(o)}});
  s2.add(globe);const py=globe.position.y;globe.position.y=0;const cc=new T.Color();renderer.getClearColor(cc);const ca=renderer.getClearAlpha(),tm=renderer.toneMapping,se=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;renderer.toneMapping=T.NoToneMapping;
  renderer.setClearColor(0,1);renderer.setRenderTarget(rt);renderer.clear();renderer.render(s2,cam);renderer.readRenderTargetPixels(rt,0,0,N,N,px);
  renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);renderer.toneMapping=tm;renderer.shadowMap.enabled=se;globe.position.y=py;par.add(globe);for(const o of hid)o.visible=true;rt.dispose();om.dispose();
  // 相机朝上看：屏幕 x 与世界 x 的方向由矩阵决定，直接投影求对应关系
  cam.updateMatrixWorld();const e=V(1,0,0).project(cam),f=V(0,0,1).project(cam),mir=e.x<0,flz=f.y<0,occ=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)occ[j*N+i]=px[((flz?N-1-j:j)*N+(mir?N-1-i:i))*4]/255;
  const blur=(src,r)=>{let a=src.slice(),b=new Float32Array(N*N);for(let p=0;p<3;p++)for(const[st,ln]of[[1,N],[N,1]]){for(let k=0;k<N;k++){let q=0;const at=i=>a[k*ln+clamp(i,0,N-1)*st];for(let i=-r;i<=r;i++)q+=at(i);for(let i=0;i<N;i++){b[k*ln+i*st]=q/(2*r+1);q+=at(i+r+1)-at(i-r)}}[a,b]=[b,a]}return a};
  const n1=blur(occ,3),n3=blur(occ,13),A=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){const v=clamp(1-.52*sstep(0,.75,n1[i])-.50*sstep(.0,.8,n3[i]));A[i*4]=v*255;A[i*4+3]=255}
  const aT=new T.DataTexture(A,N,N,T.RGBAFormat);aT.magFilter=T.LinearFilter;aT.minFilter=T.LinearMipmapLinearFilter;aT.generateMipmaps=true;aT.needsUpdate=true;groundU.gA.value=aT;
  // 压痕：踩下去的坑和挤出来的一圈雪
  const M2=small?1024:2048,H=new Float32Array(M2*M2),k2=M2/4;
  const near=(x,z)=>n1[clamp(round(cell(z)),0,N-1)*N+clamp(round(cell(x)),0,N-1)];
  const press=(x,z,ry,w,l,d,rim=.4,edge=.72,tread=0)=>{const R=hypot(w,l)*1.7,c=cos(ry),s=sin(ry);for(let j=floor((z-R+2)*k2);j<=(z+R+2)*k2;j++)for(let i=floor((x-R+2)*k2);i<=(x+R+2)*k2;i++){if(i<0||j<0||i>=M2||j>=M2)continue;const X=(i+.5)/k2-2-x,Z=(j+.5)/k2-2-z,u=(X*c-Z*s)/w,v=(X*s+Z*c)/l,q=hypot(u,v)*(1+.10*sin(i*.31+j*.17));
      H[j*M2+i]+=-d*(1-sstep(edge,1.05,q))*(1+tread*sin(v*l*900))+d*rim*exp(-(((q-1.22)/.2)**2))}};
  const boot=(x,z,a,k=1)=>{if(near(x,z)>.16)return;const f=[sin(a),cos(a)];press(x+f[0]*.009*k,z+f[1]*.009*k,a,.0112*k,.0165*k,.0052,.34,.74,.12);press(x-f[0]*.0165*k,z-f[1]*.0165*k,a,.0092*k,.0098*k,.0056,.34,.74,.12)};
  const curve=p=>new T.CatmullRomCurve3(p.map(([x,z])=>V(x,0,z)),false,'catmullrom',.5);
  const walk=(p,st=.058,k=1,wd=.019)=>{const c=curve(p),n=round(c.getLength()/st);for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),a=atan2(t.x,t.z),s=i%2?1:-1;boot(q.x+cos(a)*s*wd+rnd(-.003,.003),q.z-sin(a)*s*wd+rnd(-.003,.003),a+s*.12+rnd(-.05,.05),k)}};
  const groove=(p,o,w,d)=>{const c=curve(p),n=round(c.getLength()/.005);for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),x=q.x+t.z*o,z=q.z-t.x*o;for(let j=floor((z-w*2.4+2)*k2);j<=(z+w*2.4+2)*k2;j++)for(let m=floor((x-w*2.4+2)*k2);m<=(x+w*2.4+2)*k2;m++){if(m<0||j<0||m>=M2||j>=M2)continue;const X=(m+.5)/k2-2-x,Z=(j+.5)/k2-2-z,al=abs(X*t.x+Z*t.z);if(al>.0052)continue;const v=abs(X*t.z-Z*t.x)/w,h=-d*(1-sstep(.6,1.05,v))+d*.42*exp(-(((v-1.35)/.28)**2));if(abs(h)>abs(H[j*M2+m])||h<H[j*M2+m]&&h<0)H[j*M2+m]=h}}};
  const hop=(p,k=1)=>{const c=curve(p),n=round(c.getLength()/.085);for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),a=atan2(t.x,t.z),P=(u,v,w,l,d)=>{const x=q.x+t.z*u+t.x*v,z=q.z-t.x*u+t.z*v;if(near(x,z)<.16)press(x,z,a,w*k,l*k,d,.35)};P(-.0105,.018,.0052,.0115,.0036);P(.0105,.018,.0052,.0115,.0036);P(-.003,-.012,.004,.0055,.003);P(.005,-.026,.004,.0055,.003)}};
  const hoof=p=>{const c=curve(p),n=round(c.getLength()/.062);for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),a=atan2(t.x,t.z),s=i%2?1:-1,x=q.x+t.z*s*.016,z=q.z-t.x*s*.016;if(near(x,z)>.16)continue;for(const e of[-1,1])press(x+t.z*e*.0052,z-t.x*e*.0052,a+e*.14,.0042,.0095,.0044,.3)}};
  const waddle=p=>{const c=curve(p),n=round(c.getLength()/.03);for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),a=atan2(t.x,t.z),s=i%2?1:-1,x=q.x+t.z*s*.0125,z=q.z-t.x*s*.0125;if(near(x,z)>.16)continue;for(const e of[-.55,0,.55])press(x+sin(a+e)*.006,z+cos(a+e)*.006,a+e,.0024,.0078,.003,.3)}};
  const PULL=[[.10,1.335],[-.02,1.325],[-.15,1.275],[-.29,1.195],[-.42,1.11],[-.475,1.03],[-.462,.955]];
  for(const e of[-1,1])groove(PULL,e*.038,.0050,.0046);walk(PULL,.066,1,.013);
  walk([[-.25,.70],[-.15,.70],[-.05,.75],[.02,.82]]);walk([[-.50,.80],[-.62,.78],[-.70,.88],[-.74,1.00],[-.82,1.09],[-.95,1.14]]);walk([[.31,1.16],[.40,1.21],[.47,1.28]]);
  hop([[-.66,1.41],[-.56,1.44],[-.47,1.40]]);hop([[-.10,1.47],[-.19,1.40],[-.28,1.33]]);hop([[1.60,.25],[1.40,.14],[1.31,-.08],[1.25,-.24]]);hop([[-1.24,1.24],[-1.02,1.42],[-.76,1.56],[-.50,1.67],[-.24,1.71]]);hop([[.52,1.68],[.80,1.56],[1.10,1.38],[1.38,1.12]]);
  hoof([[-1.66,.02],[-1.56,.17],[-1.42,.27],[-1.27,.34]]);hoof([[1.64,.24],[1.60,.08],[1.48,-.10]]);hoof([[-1.15,-1.05],[-.78,-1.10],[-.35,-1.08],[.05,-1.25],[.70,-1.10],[1.05,-.82]]);
  waddle([[.34,1.06],[.42,1.00],[.52,1.02],[.61,1.00]]);waddle([[.36,1.27],[.44,1.15],[.55,1.09],[.64,1.10]]);
  const hv=new Uint16Array(M2*M2);for(let i=0;i<hv.length;i++)hv[i]=T.DataUtils.toHalfFloat(H[i]);const t=new T.DataTexture(hv,M2,M2,T.RedFormat,T.HalfFloatType);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;groundU.gH.value=t;seed=sd;
}
