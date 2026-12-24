/* ───────── 圣诞小镇：十二种房型，墙面、门窗、屋檐雪都是真模型 ───────── */
// 材质编号：0 素色 1 木板墙 2 砖 3 石 4 灰泥 5 亮着灯的窗 6 雪。颜色为负表示乘上每栋房子自己的墙色
const townV=`attribute vec3 vc;attribute vec3 ve;attribute vec3 mu;varying vec3 c,e,w,n,lp,ln,mv;varying float hid;void main(){mat4 m=modelMatrix;vec3 tn=vec3(1.);hid=0.;
  #ifdef USE_INSTANCING
   m=modelMatrix*instanceMatrix;hid=floor(fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.73)*199.);
  #endif
  #ifdef USE_INSTANCING_COLOR
   tn=instanceColor;
  #endif
  vec4 q=m*vec4(position,1.);w=q.xyz;n=mat3(m)*normal;c=vc.x<0.?-vc*tn:vc;e=ve;mv=mu;lp=position;ln=normal;gl_Position=projectionMatrix*viewMatrix*q;}`;
const townF=`varying vec3 c,e,w,n,lp,ln,mv;varying float hid;uniform vec4 hs;uniform vec3 lan;${SKYF}${WS}
 float seam(float x,float k){float f=fract(x),d=min(f,1.-f),fw=fwidth(x);return smoothstep(k+fw,max(k-fw,0.),d)*smoothstep(.9,.35,fw);}
 void main(){vec3 N=normalize(n),L=normalize(ln);if(!gl_FrontFacing){N=-N;L=-L;}float k=floor(mv.x+.5);vec3 C=c,E=e;
  if(k==5.){vec2 u=mv.yz;float id=floor(c.x+.5),hi=floor(hid+.5),r=hh(vec3(id*1.7,hi*.37,4.)),r2=hh(vec3(id*2.3,hi*.61,9.));
   vec2 g=u*c.yz,fw=fwidth(g);vec2 d=min(fract(g),1.-fract(g));vec2 in2=step(vec2(.5),g)*step(g,c.yz-.5);float bar=max(smoothstep(.055+fw.x,.055,d.x)*in2.x,smoothstep(.05+fw.y,.05,d.y)*in2.y);
   vec3 warm=mix(vec3(2.5,1.22,.40),vec3(2.15,.92,.24),r2);float glow=.42+.75*exp(-dot((u-vec2(.3+.4*r2,.72))*vec2(1.6,1.9),(u-vec2(.3+.4*r2,.72))*vec2(1.6,1.9))*2.6);vec3 o=warm*glow*(.62+.5*r);
   float cu=smoothstep(.17,.20,min(u.x,1.-u.x)+.10*(1.-u.y)*(1.-u.y)-.05*u.y);vec3 cc=r<.4?vec3(.95,.16,.08):r<.7?vec3(1.25,.80,.42):vec3(.35,.55,.22);if(r2>.18)o=mix(cc*(.55+.35*sin(u.x*70.))*.8,o,max(cu,step(4.5,c.y)));
   if(r>.55&&r2<.62&&c.y<4.5){float tx=abs(u.x-.5),ty=u.y;float tr=step(tx,.20*(1.-fract(ty*4.2)*.45)*(1.-ty*1.25))*step(ty,.74);o=mix(o,vec3(.05,.22,.09)+step(.86,hh(vec3(floor(u*vec2(15.,17.)),id)))*vec3(2.4,.9,.35),tr);}
   if(c.y>4.5){float sh=step(u.y,.10)+step(abs(u.y-.46),.018);vec2 q=vec2(u.x*11.,u.y<.46?(u.y-.10)*2.9:(u.y-.478)*2.4);float a=hh(vec3(floor(q.x),step(.46,u.y),id));float it=step(abs(fract(q.x)-.5),.18+.18*a)*step(q.y,.25+.45*a);vec3 ic=a<.3?vec3(.9,.10,.07):a<.6?vec3(.10,.42,.18):vec3(.95,.55,.14);o=mix(o,ic*.75,it*.85);o=mix(o,vec3(.25,.11,.04),min(sh,1.));}
   float off=step(r,.13)*step(c.y,4.5);vec3 V0=normalize(w-cameraPosition),R=reflect(V0,N);R.y=abs(R.y);o=mix(o,skyB(R)*.9+vec3(.01,.015,.03),off);
   float fr=smoothstep(.30,.02,length((u-vec2(step(.5,u.x),0.))*vec2(1.,1.3))+.12*nn(vec3(u*13.,id)));o=mix(o,vec3(.30,.36,.50)+o*.35,fr*.7);
   gl_FragColor=vec4(fogW(lit(vec3(.62,.56,.48),N),w)*bar+o*(1.-bar),1.);return;}
  float t0=dot(lp.xz,normalize(vec2(-L.z,L.x)+1e-4)),y=lp.y;
  if(k==1.){float p=y/.092,id=floor(p);float f=fract(p),fw=fwidth(p),a=smoothstep(.9,.35,fw);C*=1.-a*(.62*smoothstep(.20,.0,f)-.10*f);C*=.88+.24*hh(vec3(id,floor(t0*.8+hh(vec3(id,3.,1.))*3.),2.));C*=.93+.14*nn(vec3(t0*3.,y*42.,1.));N=normalize(N+vec3(0.,-.30*a*(f-.35),0.));}
  else if(k==2.){float q=y/.066,row=floor(q);float x=t0/.15+.5*mod(row,2.),h=hh(vec3(floor(x),row,5.));float m=max(seam(q,.07),seam(x,.035));C*=mix(.72+.52*h,1.,smoothstep(.5,1.2,fwidth(x)));C=mix(C,vec3(.36,.33,.32),m*.55);}
  else if(k==3.){float q=y/.15+.35*nn(vec3(t0*2.,y,3.)),row=floor(q),x=t0/.25+hh(vec3(row,1.,1.))*3.+.3*nn(vec3(t0*5.,y*5.,8.)),h=hh(vec3(floor(x),row,7.));float m=max(seam(q,.06),seam(x,.04));C*=(.66+.58*h)*(.85+.3*nn(vec3(t0*13.,y*13.,2.)));C=mix(C,C*.38,m*.8);}
  else if(k==4.)C*=(.84+.20*nn(vec3(t0*4.,y*4.,1.))+.12*nn(vec3(t0*21.,y*21.,1.)));
  else if(k==6.){N=normalize(N+(vec3(nn(w*3.7),nn(w*3.7+7.),nn(w*3.7+15.))-.5)*.42);C*=.90+.16*nn(w*5.3);}
  if(k>.5&&k<4.5){float dd=hs.y+max(0.,hs.x-abs(lp.x))*hs.z-lp.y;C*=mix(1.,mix(.40,1.,smoothstep(-.02,.40,dd)),step(-.06,dd))*mix(.68,1.,smoothstep(-.02,.32,y));}
  vec3 o=lit(C,N);if(k==6.)o+=C*vec3(.010,.018,.040)+C*vec3(.10,.13,.20)*pow(1.-abs(dot(N,normalize(cameraPosition-w))),3.);
  if(lan.y>0.){vec3 q=lan-lp;float l=length(q);o+=C*vec3(1.75,.80,.27)*max(dot(L,q/l)*.8+.2,0.)*1.25/(1.+l*l*11.);o+=C*vec3(1.,.46,.17)*.13*smoothstep(1.3,-.1,y)*(1.-abs(L.y)*.4);}
  gl_FragColor=vec4(fogW(o,w)+E,1.);}`;
const townMat=(hs=[0,1e3,0,0],lan=[0,-1,0])=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...worldU,hs:{value:new T.Vector4(...hs)},lan:{value:V(...lan)}},vertexShader:townV,fragmentShader:townF});
class HB extends WB{constructor(){super();this.mt=0}
  add(g,m,c,e=[0,0,0]){super.add(g,m,c,e);const q=this.g[this.g.length-1],n=q.attributes.position.count,k=c===SN?6:Array.isArray(e)&&!e[0]&&!e[1]&&!e[2]?this.mt:0,D=new Float32Array(n*3);if(typeof c==='function'){const C=q.attributes.vc;for(let i=0;i<n;i++)D[i*3]=C.getX(i)===SN[0]&&C.getZ(i)===SN[2]?6:k}else for(let i=0;i<n;i++)D[i*3]=k;q.setAttribute('mu',new T.BufferAttribute(D,3))}
  as(k,f){const o=this.mt;this.mt=k;f();this.mt=o}
  // 一块玻璃：uv 交给着色器画窗格、窗帘和屋里的灯
  pane(w,h,x,y,z,nx=2,ny=2){const g=new T.PlaneGeometry(w,h).toNonIndexed(),u=g.attributes.uv,n=u.count,D=new Float32Array(n*3);this.pid=(this.pid||0)+1;for(let i=0;i<n;i++)D.set([5,u.getX(i),u.getY(i)],i*3);WB.prototype.add.call(this,g,mat4(x,y,z),[this.pid,nx,ny]);this.g[this.g.length-1].setAttribute('mu',new T.BufferAttribute(D,3))}
  mesh(p=world,mat=townMat()){const m=new T.Mesh(this.geo(),mat);m.frustumCulled=false;p.add(m);return m}}
// 小雪垫：四边圆下去，中间略鼓
const pad=(w,d,t,sd=0,nu=6,nv=4)=>surf(nu,nv,(u,v)=>{const a=Math.sign(u)*(1-(1-abs(u))**1.700),c=Math.sign(v)*(1-(1-abs(v))**1.700);return[a*w/2,t*(pil(u,5)*pil(v,5))*(.72+.56*n2(a*w*3+sd,c*d*3+sd)),c*d/2]},null);
const mnd=(r,h,sd=0)=>surf(16,5,(u,v)=>{const a=u*PI,q=(v+1)/2,R=r*(.82+.36*n2(cos(a)*1.300+sd+5,sin(a)*1.300+sd));return[sin(a)*R*q,h*(1-q*q)**1.500-.16*q**4,cos(a)*R*q]},null);
// 坡屋顶：木檐板、山墙封檐板，上面一整块有厚薄的积雪
const RB=[.105,.062,.045],roofM=(b,{o,ry,s,z0,z1,th0=.10,trim=RB,sd=0,nz,ice=0})=>{const L=z1-z0,zc=(z0+z1)/2,t=.055,y0=ry-s*o,k=sqrt(1+s*s),A=Math.atan(s);
  b.as(0,()=>{b.add(extr(poly([-o,y0],[0,ry],[o,y0],[o,y0+t*k*.8],[0,ry+t*k*.8],[-o,y0+t*k*.8]),L),mat4(0,0,z0),RB);for(const z of[z0-.012,z1+.012])for(const q of[-1,1])b.box(trim,o*k,.085,.03,q*o/2,ry-s*o/2+.012,z,undefined,0,0,-q*A)});
  nz??=max(5,floor(L*7));const nx=[.35,-.35],bs=t*k*.8,W=o+.045,LL=L+.09;
  b.add(surf(20,nz,(u,v)=>{const a=Math.sign(u)*(1-(1-abs(u))**1.450),c=Math.sign(v)*(1-(1-abs(v))**1.450),x=a*W,z=zc+c*LL/2,e=min((1-abs(a))*W*k,(1-abs(c))*LL/2),q=clamp(e/(th0*1.050),0,1),r=sqrt(1-(1-q)**2),th=th0*r*(.62+.85*fbm(x*2.300+sd*3.1,z*2.300+sd)),ax=abs(x),rn=sqrt(x*x+.0009)-.03*(1-min(1,ax/.12)),dn=max(0,ax-o)*.9+max(0,abs(z-zc)-L/2)*.35;return[x+Math.sign(x)*min(1,ax/.12)*s/k*th,ry+bs-s*rn+th*(ax<.12?mix(1,1/k,ax/.12):1/k)-dn+.004,z]},null),null,SN);
  if(ice)for(const q of[-1,1])for(let i=0,n=floor(L*7);i<n;i++){const l=.035+.15*h2(i*3.1+sd,q+7)**2.200;if(h2(i+sd,q*3)<.25)continue;b.add(new T.ConeGeometry(.013,l,5),mat4(q*(o+.012),y0+.012-l/2,z0+L*(i+.3+.4*h2(i,sd+2))/n,PI),[.62,.78,.95],[.012,.022,.04])}};
const bulb=(b,x,y,z,i,s=.034,m=1)=>b.add(okta(s),mat4(x,y,z,0,0,0,1,1.350,1),[0,0,0],XC[i%5].map(v=>v*m));
const beam=(b,c,x0,y0,x1,y1,z,w=.06,d=.035)=>b.box(c,hypot(x1-x0,y1-y0),w,d,(x0+x1)/2,(y0+y1)/2,z,undefined,0,0,atan2(y1-y0,x1-x0));
const windowT=(b,x,y,z,{w=.34,h=.46,nx=2,ny=3,trim,sh=null,fb=false,hood=true,round=false,plain=false})=>b.in(mat4(x,y,z),()=>b.as(0,()=>{const f=.042;
  b.pane(w,h,0,0,.012,nx,ny);for(const s of[-1,1]){b.box(trim,f,h+f*2,.05,s*(w/2+f/2),0,.012);b.box(trim,w,f,.05,0,s*(h/2+f/2),.012)}if(plain)return;
  b.box(trim,w+.17,.035,.095,0,-h/2-f-.012,.036);b.add(pad(w+.17,.10,.045,x*7+y),mat4(0,-h/2-f+.004,.04),SN);
  if(hood){b.box(trim,w+.14,.04,.075,0,h/2+f+.018,.03);b.add(pad(w+.15,.085,.05,x*5+y*3),mat4(0,h/2+f+.037,.034),SN)}
  if(sh)for(const s of[-1,1]){const q=w/2+f+.062;b.box(sh,.115,h+.05,.026,s*q,0,.014);for(const v of[-1,1])b.box(sh.map(k=>k*.55),.072,h*.36,.008,s*q,v*h*.235,.030)}
  if(fb){b.box([.17,.09,.05],w+.08,.085,.10,0,-h/2-f-.075,.075);for(let i=0;i<5;i++)b.add(new T.IcosahedronGeometry(.052,0),mat4((i-2)*w*.24,-h/2-f-.012,.082,i,i*2,0),i%2?SN:[.05,.17,.09]);for(let i=0;i<4;i++)b.add(okta(.017),mat4((i-1.500)*w*.25,-h/2-f+.012,.125),[.75,.04,.05],[.10,.004,.006])}}));
const doorT=(b,x,y,z,{col,trim})=>b.in(mat4(x,y,z),()=>b.as(0,()=>{const w=.36,h=.72;b.box(col,w,h,.03,0,h/2,.012);for(const s of[-1,1]){b.box(trim,.05,h+.05,.06,s*(w/2+.025),h/2+.025,.014);for(const[q,v]of[[.17,.22]])b.box(col.map(k=>k*.6),.115,v,.012,s*.078,q,.029)}b.box(trim,w+.14,.055,.07,0,h+.055,.016);b.pane(.25,.17,0,h*.82,.030,3,1);
  b.add(new T.TorusGeometry(.078,.027,6,14),mat4(0,h*.53,.045),[.05,.19,.10]);for(let i=0;i<6;i++)b.add(okta(.013),mat4(cos(i*1.050)*.078,h*.53+sin(i*1.050)*.078,.073),[.8,.05,.05],[.22,.01,.01]);b.box([.75,.05,.06],.045,.06,.02,0,h*.53-.082,.068);b.add(okta(.02),mat4(.14,h*.42,.04),[.8,.6,.2])}));
const lanternT=(b,x,y,z)=>b.in(mat4(x,y,z),()=>b.as(0,()=>{const k=[.045,.04,.045];b.box(k,.02,.02,.10,0,.10,-.04);b.box(k,.075,.016,.075,0,-.062,.01);b.box([0,0,0],.05,.095,.05,0,0,.01,[2.900,1.480,.50]);b.add(new T.ConeGeometry(.066,.055,4),mat4(0,.075,.01,0,PI/4),k);b.add(pad(.085,.085,.03),mat4(0,.090,.01),SN)}));
const postT=(b,c,x,y0,y1,z,t=.06)=>{b.box(c,t,y1-y0,t,x,(y0+y1)/2,z);b.box(c,t*1.500,.035,t*1.500,x,y1-.018,z);b.box(c,t*1.500,.05,t*1.500,x,y0+.025,z)};
const TRIM=[.72,.66,.56],DK=[.115,.066,.042];
// 一栋房子：o 描述房型，返回几何、材质、烟囱口位置
const houseT=(o,sd)=>{const b=new HB(),{w,h,d,rise,wall,fr='G',trim=TRIM,sh=null,door=[.42,.07,.06],tb=false,porch='canopy',dorm=0,wing=false,shop=null,chalet=false,ice=1,lights=true,off=0}=o,s=rise/(w/2),W=[-1,-1,-1],fl=h>1.700?2:1,fh=h/fl,ov=chalet?.40:.23,F0=.13,A=fr==='G'?0:PI/2,Df=fr==='G'?d/2:w/2,Hf=fr==='G'?w/2:d/2;let lan=[0,-1,0];
  const face=(a,f)=>b.in(mat4(0,0,0,0,a,0),f),front=f=>face(A,f);
  // 墙体、石基、转角
  b.as(chalet?1:wall,()=>{b.box(chalet?[-.62,-.40,-.25]:W,w,h-.02,d,0,h/2,0);b.add(extr(poly([-w/2,h-.02],[w/2,h-.02],[0,h+rise-.02]),d),mat4(0,0,-d/2),chalet?[-.62,-.40,-.25]:W)});if(chalet)b.as(4,()=>b.box([.62,.57,.49],w+.035,fh,d+.035,0,fh/2,0));
  b.as(3,()=>b.box([.27,.265,.28],w+.09,1,d+.09,0,F0-.5,0));if(!tb&&wall!==3)for(const x of[-1,1])for(const z of[-1,1])b.box(wall===2?[.40,.36,.33]:trim,.075,h-F0,.075,x*(w/2-.026),(h+F0)/2,z*(d/2-.026));
  if(fl>1&&!tb)b.box(trim,w+.03,.05,d+.03,0,fh+.02,0);
  // 半木构：横竖梁、斜撑、山墙人字
  if(tb)for(const[a,D,H]of[[0,d/2,w/2],[PI,d/2,w/2],[PI/2,w/2,d/2],[-PI/2,w/2,d/2]])face(a,()=>{const z=D+.008;for(const y of[F0+.03,...(fl>1?[fh-.02,fh+.32]:[.42]),h-.03])b.box(DK,H*2+.03,.062,.035,0,y,z);for(const x of[-1,0,1]){if(x||fl>1)b.box(DK,.066,x?h-F0:h-fh,.035,x*(H-.028),x?(h+F0)/2:(h+fh)/2,z)}const y0=fl>1?fh:F0+.06,y1=fl>1?fh+.30:.40;for(const x of[-1,1]){const c=x*H*.52;if(fl>1){beam(b,DK,c-.17,y0,c+.17,y1,z,.045);beam(b,DK,c+.17,y0,c-.17,y1,z,.045)}}
    if(a===0||a===PI){b.box(DK,w*.56,.055,.035,0,h+rise*.44+.01,z);for(const x of[-1,1]){beam(b,DK,x*w*.36,h,x*w*.16,h+rise*.44,z,.05);beam(b,DK,x*w*.06,h+rise*.46,x*.02,h+rise*.86,z,.045)}}});
  roofM(b,{o:w/2+(chalet?.34:.20),ry:h+rise+.012,s,z0:-d/2-.18,z1:d/2+ov,th0:.125,trim,sd,ice});
  // 正面
  const g0=F0+.02,sill=F0+.62,q0=wall===2||wall===3?.004:.008;
  front(()=>{const z=Df+q0+(chalet?.0175:0);
    if(shop){const sx=Hf*.24,dx=-Hf*.66;doorT(b,dx,g0,z,{col:door,trim:shop.c});b.box(shop.c,Hf*1.180+.12,.11,.09,sx,F0+.06,z+.02);windowT(b,sx,F0+.42,z,{w:Hf*1.130,h:.56,nx:5,ny:1,trim:shop.c,hood:false,plain:true});
      const aw=Hf*1.280,ay=F0+.93,ad=.34,n=10;for(let i=0;i<n;i++){const x=sx-aw/2+aw*(i+.5)/n,c=i%2?[.80,.76,.68]:shop.a;b.add(extr(poly([0,0],[ad,-.17],[ad,-.185],[0,-.02]),aw/n),mat4(x-aw/n/2,ay,z,0,-PI/2,0).multiply(mat4(0,0,-aw/n)),c);b.add(new T.CylinderGeometry(aw/n/2,aw/n/2,.014,10,1,false,0,PI),mat4(x,ay-.18,z+ad,-PI/2,0,0).multiply(mat4(0,0,0,0,PI/2,0)),c)}
      b.add(surf(18,4,(u,v)=>{const q=(v+1)/2;return[sx+u*aw/2,ay+.006-.17*q*.86+.055*pil(u,6)*pil(v,4)*(.7+.6*n2(u*5+sd,v*2)),z+.01+q*ad*.86]},null),null,SN);b.box(DK,aw,.15,.03,sx,ay+.12,z+.01);b.box(shop.a,aw-.05,.105,.02,sx,ay+.12,z+.026);for(let i=0;i<9;i++)b.box([.9,.66,.24],.032+.03*h2(i,sd),.05,.008,sx-aw*.27+i*aw*.068,ay+.12,z+.039,[.35,.22,.05]);b.add(pad(aw+.03,.075,.05,sd),mat4(sx,ay+.195,z+.012),SN);
      b.box(DK,.02,.02,.30,dx-.02,fh-.04,z+.15);b.box(DK,.30,.012,.012,dx-.02,fh-.04,z+.28);b.add(new T.CylinderGeometry(.125,.125,.03,18),mat4(dx-.02,fh-.20,z+.28,PI/2),shop.a);b.add(new T.TorusGeometry(.125,.016,5,18),mat4(dx-.02,fh-.20,z+.28),[.85,.62,.22],[.20,.12,.03]);b.box([.9,.8,.6],.12,.09,.036,dx-.02,fh-.215,z+.28,[.12,.09,.04]);b.box([.75,.08,.07],.025,.092,.040,dx-.02,fh-.215,z+.28);b.add(pad(.16,.06,.04),mat4(dx-.02,fh-.08,z+.28),SN);
      b.as(3,()=>b.box([.31,.30,.31],.52,.60,.24,dx,F0-.29,z+.10));lan=[dx+.30,g0+.72,z+.09];lanternT(b,...lan)}
    else{const dx=off*Hf;doorT(b,dx,g0,z,{col:door,trim});
      const xs=off?[Hf*.36]:[-Hf*.60,Hf*.60];for(const x of xs)windowT(b,x,sill,z,{trim,sh,fb:o.fb,w:off?.56:.33,nx:off?4:2});
      const full=porch==='full',pd=full?.62:.40;b.as(3,()=>{b.box([.31,.30,.31],full?Hf*2+.04:.70,.9,pd,full?0:dx,F0-.45,Df+pd/2);b.box([.35,.34,.35],.56,.5,.17,dx,F0-.32,Df+pd+.08)});b.add(pad(.60,.18,.035,sd),mat4(dx,F0-.075,Df+pd+.085),SN);b.box([.55,.12,.09],.34,.012,.17,dx,F0+.008,Df+.20);
      lan=[dx+(off?-.30:.29),g0+.62,z+.085];lanternT(b,...lan);
      if(full){const py=F0+.94,zz=Df+pd-.05,X=Hf-.03;for(const x of[-X,-Hf*.34+dx*.5,Hf*.34+dx*.5,X]){postT(b,trim,x,F0,py,zz);for(const q of[-1,1])if(abs(x+q*.12)<X+.02)beam(b,trim,x,py-.16,x+q*.13,py-.03,zz,.03,.03)}b.box(trim,Hf*2+.06,.06,.06,0,py+.01,zz);
        for(const[a,c]of[[-X,-Hf*.34+dx*.5],[Hf*.34+dx*.5,X]]){b.box(trim,c-a,.03,.045,(a+c)/2,F0+.31,zz);b.box(trim,c-a,.025,.03,(a+c)/2,F0+.08,zz);b.add(pad(c-a-.06,.06,.035,a),mat4((a+c)/2,F0+.325,zz),SN);const n=max(2,floor((c-a)/.085));for(let i=1;i<n;i++)b.box(trim,.02,.23,.02,a+(c-a)*i/n,F0+.195,zz)}
        const sl=.30,pw=Hf*2+.24,pl=pd+.16;b.in(mat4(0,py+.05+.05+sl*pl*.5,Df+pl/2,Math.atan(sl)),()=>{b.box(RB,pw,.045,pl*1.050,0,0,0);b.box(trim,pw+.02,.075,.025,0,-.004,pl*.53);b.add(pad(pw+.05,pl*1.120,.125,sd,18,7),mat4(0,.02,.012),SN)});for(let i=0,n=floor(Hf*13);i<n;i++)bulb(b,-Hf+(i+.5)/n*Hf*2,py-.035-.03*abs(sin(i*.9)),zz+.045,i,.028)}
      else if(porch==='canopy'){const py=F0+.93;for(const x of[-1,1])postT(b,trim,dx+x*.29,F0,py+.02,Df+pd-.05,.05);b.box(trim,.66,.05,.05,dx,py+.02,Df+pd-.05);b.in(mat4(dx,0,0),()=>{b.box(trim,.60,.05,pd,0,py+.02,Df+pd/2);b.add(extr(poly([-.33,py+.02],[.33,py+.02],[0,py+.29]),.03),mat4(0,0,Df+pd-.07),trim);roofM(b,{o:.42,ry:py+.33,s:.80,z0:Df-.02,z1:Df+pd+.06,th0:.085,trim,sd:sd+4,nz:6})});if(lights)for(const q of[-1,1])for(let i=0;i<5;i++)bulb(b,dx+q*(.42*(i+.6)/5),py+.31-.80*.42*(i+.6)/5,Df+pd+.10,i+(q>0?2:0),.026)}
      else{const py=F0+.90;for(const x of[-1,1]){beam(b,trim,0,0,0,0,0);b.box(trim,.035,.20,.035,dx+x*.27,py-.08,Df+.03);b.box(trim,.03,.03,.30,dx+x*.27,py-.03,Df+.15,undefined,.62)}b.in(mat4(dx,py+.09,Df+.17,.28),()=>{b.box(RB,.74,.04,.40,0,0,0);b.box(trim,.76,.06,.022,0,0,.205);b.add(pad(.79,.44,.10,sd,9,6),mat4(0,.017,.008),SN)})}}
    if(fl>1){const y=chalet?fh+.50:fh+.60,H=chalet?.52:.42;for(const x of[-Hf*.52,Hf*.52])windowT(b,x,y,Df+.010,{trim,sh:tb?null:sh,h:H,fb:o.fb&&!chalet,hood:!tb});if(o.mid)windowT(b,0,y,Df+.010,{trim,h:H,w:.30,hood:!tb});
      if(chalet){const bd=.36,Y=fh+.02,c=[.30,.165,.085];b.box(c,Hf*2+.16,.05,bd,0,Y,Df+bd/2);for(const x of[-.9,-.3,.3,.9]){b.box(c,.055,.055,bd+.04,x*Hf,Y-.05,Df+bd/2);beam(b,c,0,0,0,0,0);b.box(c,.045,.045,.36,x*Hf,Y-.16,Df+.13,undefined,-.75)}const zz=Df+bd-.03;b.box(c,Hf*2+.18,.045,.06,0,Y+.31,zz);b.box(c,Hf*2+.14,.03,.035,0,Y+.09,zz);b.add(pad(Hf*2+.18,.08,.05,sd,16,4),mat4(0,Y+.332,zz),SN);const n=floor(Hf*20);for(let i=0;i<n;i++)b.box(c.map(v=>v*(.8+.4*h2(i,3))),.062,.24,.018,-Hf+(i+.5)/n*Hf*2,Y+.19,zz);for(const x of[-1,1])b.box(c,.05,.33,.05,x*(Hf+.05),Y+.16,zz);
        for(let i=0;i<7;i++){const x=(i-3)*Hf*.29;b.add(new T.IcosahedronGeometry(.062,0),mat4(x,Y+.10,zz+.065,i,i*1.700,0),i%3===1?SN:[.05,.18,.09]);b.add(okta(.022),mat4(x+.03,Y+.14,zz+.115),[.8,.04,.05],[.16,.006,.01])}for(let i=0,k=floor(Hf*12);i<k;i++)bulb(b,-Hf+(i+.5)/k*Hf*2,Y+.265-.035*abs(sin(i*.8)),zz+.045,i,.026)}}
  });
  // 山墙顶窗、侧窗、后窗
  const ay=h+rise*(fl>1||rise>1.500?.27:.30);if(rise>.7)for(const a of[0,PI])face(a,()=>windowT(b,0,ay,d/2+.010,{trim,w:.24,h:rise>1.500?.42:.30,ny:2,hood:!tb,plain:a>0,sh:a||tb||fr!=='G'?null:sh}));
  const sides=fr==='G'?[PI/2,-PI/2]:[0,PI];for(const a of sides){if(wing&&a===PI/2)continue;const D=fr==='G'?w/2:d/2,H=fr==='G'?d/2:w/2,z=D+q0+(chalet?.0175:0);face(a,()=>{for(let f=0;f<fl;f++)for(const x of[-H*.48,H*.48])windowT(b,x,f?fh+.58:sill,f?D+.010:z,{trim,sh:tb?null:sh,hood:!tb})})}
  face(A+PI,()=>{for(let f=0;f<fl;f++)for(const x of[-Hf*.5,Hf*.5])windowT(b,x,f?fh+.58:sill,Df+q0+(chalet?.0175:0),{trim,plain:true})});
  // 老虎窗
  if(dorm)for(const a of fr==='E'?[PI/2]:[PI/2,-PI/2])face(a,()=>{for(let i=0;i<dorm;i++){const x=dorm===1?0:(i?1:-1)*d*.25,zf=w/2*.66,yb=h+rise-s*zf,e=.46,r=.27,ins=(e+r)/s+.12;b.in(mat4(x,0,0),()=>{b.as(wall===2||wall===3?4:wall,()=>{const c=wall===2||wall===3?[.60,.55,.48]:W;b.box(c,.50,e+.4,ins,0,yb+(e-.4)/2,zf-ins/2);b.add(extr(poly([-.25,yb+e],[.25,yb+e],[0,yb+e+r-.02]),ins),mat4(0,0,zf-ins),c)});windowT(b,0,yb+.27,zf+.004,{trim,w:.25,h:.29,ny:2,hood:false});roofM(b,{o:.35,ry:yb+e+r+.004,s:r/.25,z0:zf-ins,z1:zf+.10,th0:.085,trim,sd:sd+i+8,nz:6})})}});
  // 侧翼
  if(wing){const ww=d*.46,p=.86,wh=.98,wr=.52,zc=-d*.10;face(PI/2,()=>b.in(mat4(-zc,0,0),()=>{b.as(wall,()=>{b.box(W,ww,wh,p+.1,0,wh/2,w/2+p/2-.05);b.add(extr(poly([-ww/2,wh],[ww/2,wh],[0,wh+wr-.02]),p+.3),mat4(0,0,w/2-.3),W)});b.as(3,()=>b.box([.27,.265,.28],ww+.09,1,p+.045,0,F0-.5,w/2+p/2));for(const x of[-1,1])b.box(trim,.07,wh-F0,.07,x*(ww/2-.024),(wh+F0)/2,w/2+p-.024);windowT(b,0,sill-.02,w/2+p+.008,{trim,sh,w:.40});roofM(b,{o:ww/2+.15,ry:wh+wr+.01,s:wr/(ww/2),z0:w/2-.36,z1:w/2+p+.17,th0:.10,trim,sd:sd+3,ice:1})}));
    b.in(mat4(w/2+p/2,0,zc),()=>windowT(b,.03,sill-.04,ww/2+.008,{trim,w:.42,h:.40,nx:3,ny:2,fb:true,hood:false}))}
  // 烟囱
  const cx=w*.23,cz=-d*.20,cy=h+rise+.26;b.as(wall===2?3:2,()=>{b.box(wall===2?[.34,.32,.32]:[.40,.19,.14],.25,rise*.9,.25,cx,cy-rise*.45,cz);b.box(wall===2?[.30,.29,.29]:[.34,.17,.13],.31,.06,.31,cx,cy-.05,cz)});for(const q of[-.055,.055]){b.add(new T.CylinderGeometry(.034,.042,.12,8),mat4(cx+q,cy+.05,cz),[.30,.13,.09]);}b.add(pad(.33,.33,.075,sd,6,6),mat4(cx,cy-.022,cz),SN);
  // 屋檐彩灯
  if(lights){const e=w/2+(chalet?.34:.20),z=d/2+ov+.045,n=max(7,floor(e*sqrt(1+s*s)/.145));for(const q of[-1,1])for(let i=0;i<n;i++){const x=e*(i+.5)/n;bulb(b,q*x,h+rise-s*x-.045-.012*(i%2),z,i+(q>0?2:0))}if(fr==='E'&&porch!=='full'){const n=floor(d*7);for(let i=0;i<n;i++)bulb(b,e+.03,h+rise-s*e-.035-.02*abs(sin(i*.8)),-d/2+(i+.5)/n*d,i,.03)}}
  // 柴垛、木桶
  if(!wing&&o.logs!==false)face(sides[0],()=>{const D=fr==='G'?w/2:d/2;for(let r=0;r<3;r++)for(let i=0;i<6-r;i++)b.add(new T.CylinderGeometry(.046,.046,.30,7),mat4((i-(5-r)/2)*.094,.12+r*.082,D+.20,PI/2),v=>abs(v.y)>.149?[.60,.42,.24]:[.22,.13,.085]);b.add(pad(.44,.32,.07,sd,8,5),mat4(0,.12+.082*2+.03,D+.20),SN);for(const x of[-.30,.30])for(const z of[.08,.32])b.box(DK,.03,.42,.03,x,.18,D+z)});
  const geo=T.mergeVertices(b.geo(),1e-4);return{geo,mat:townMat([w/2,h,s,d/2],lan[1]>0?[lan[0]*cos(A)+lan[2]*sin(A),lan[1],-lan[0]*sin(A)+lan[2]*cos(A)]:lan),sm:[cx,cy+.10,cz],rot:-A,r:hypot(w/2+(wing?.9:.3),d/2+.4),tint:o.tint,fw:Hf,fd:Df,w,d,wing,A,dx:shop?-Hf*.66:off*Hf,full:porch==='full'}};
const GRN=[.07,.20,.12],BLU=[.10,.17,.28],REDD=[.42,.07,.06],SIDING=[[.44,.12,.085],[.16,.25,.36],[.27,.36,.27],[.56,.42,.19],[.60,.57,.50],[.36,.20,.11]],PLAS=[[.66,.60,.49],[.64,.50,.32],[.62,.44,.38],[.45,.52,.55]],BRK=[[.46,.18,.13],[.40,.20,.15],[.50,.27,.19]],STN=[[.44,.43,.43],[.47,.42,.36],[.36,.37,.41]];
const HT=[
  {w:1.950,h:1.230,d:2.200,rise:1.250,wall:1,sh:GRN,porch:'canopy',tint:SIDING},
  {w:2.000,h:2.120,d:2.100,rise:1.150,wall:4,tb:true,porch:'hood',fb:true,trim:[.50,.42,.32],door:GRN,tint:PLAS},
  {w:2.100,h:1.260,d:2.200,rise:1.100,wall:3,porch:'full',door:REDD,tint:STN},
  {w:1.900,h:2.150,d:2.200,rise:1.000,wall:2,shop:{c:[.09,.22,.15],a:[.62,.07,.07]},tint:BRK},
  {w:2.000,h:1.250,d:2.500,rise:1.150,wall:1,fr:'E',porch:'full',dorm:2,sh:null,door:BLU,tint:SIDING},
  {w:1.900,h:2.100,d:2.300,rise:1.050,wall:4,tb:true,fr:'E',porch:'canopy',dorm:1,trim:[.50,.42,.32],tint:PLAS},
  {w:1.800,h:2.120,d:2.150,rise:1.200,wall:1,sh:BLU,porch:'canopy',wing:true,door:GRN,tint:SIDING},
  {w:1.900,h:2.150,d:2.400,rise:1.000,wall:2,fr:'E',shop:{c:[.42,.07,.07],a:[.07,.26,.17]},dorm:2,tint:BRK},
  {w:1.900,h:1.250,d:2.200,rise:1.350,wall:3,sh:REDD,off:-.52,porch:'canopy',wing:true,door:BLU,tint:STN},
  {w:2.050,h:.980,d:2.200,rise:2.050,wall:1,porch:'hood',door:REDD,logs:false,tint:[SIDING[5],SIDING[0],SIDING[2]]},
  {w:2.150,h:2.050,d:2.200,rise:.820,wall:1,chalet:true,porch:'none',sh:REDD,mid:false,door:[.30,.15,.08],fb:true,tint:[[1,1,1],[.78,.80,.85],[1.150,1.050,.92]]},
  {w:2.000,h:1.260,d:2.200,rise:1.200,wall:4,off:-.52,porch:'canopy',sh:BLU,fb:true,door:REDD,tint:PLAS}];
