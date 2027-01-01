/* ───────── 两只会走路的玩偶：自习室里的蓝耳机小熊和粉色垂耳兔（样子照 build/art/study-ref/ref-both.webp），代表两个人在小屋里的位置 ───────── */
const pfurs=[],PLK=.049,PHIP=.40;                                         // PLK：玩偶一个单位合屋里多大，站着高约 1.95 个单位；PHIP：胯的高度
Object.assign(M,{pEye:new T.MeshPhysicalMaterial({color:0x1a0f0b,roughness:.10,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:2.6}),pGlint:new T.MeshBasicMaterial({color:0xfff6ea}),pBrown:S(0x4a2616,.6,{envMapIntensity:1.2}),pRose:S(0xd4606c,.6,{envMapIntensity:1.2}),
  pBlue:new T.MeshPhysicalMaterial({color:0x2c62bd,roughness:.38,clearcoat:.55,clearcoatRoughness:.25,envMapIntensity:1.3}),pBlueL:new T.MeshPhysicalMaterial({color:0x5b92e2,roughness:.35,clearcoat:.5,envMapIntensity:1.3}),pPadB:fab(0x1d3f82,{pat:'velvet',f:1.5,sheen:.5}),pGold:S(0xffc648,.34,{metalness:.45,envMapIntensity:1.8,emissive:0x8a5a10,emissiveIntensity:.35}),
  pBow:new T.MeshPhysicalMaterial({color:0xdb4557,roughness:.46,sheen:.7,sheenRoughness:.4,sheenColor:new T.Color(0xffb9b9),envMapIntensity:1.1}),pBowS:S(0xf7a3a6,.7),pSoleA:fab(0xf8e3bd,{pat:'velvet',f:1.4,sheen:.6}),pSoleB:fab(0xfbdcd6,{pat:'velvet',f:1.4,sheen:.6})});
// 云朵绒：表面分成一小团一小团，团是鼓的，团和团之间凹下去
const pNb=[];for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(let r=-1;r<2;r++)pNb.push([p,q,r]);pNb.sort((a,b)=>hypot(...a)-hypot(...b));
const pCell=(x,y,z,c)=>{const wx=fbm(y*9+3,z*9+x*5)-.5,wy=fbm(z*9+7,x*9+y*5)-.5,wz=fbm(x*9+1,y*9+z*5)-.5;x=x/c+wx*.9;y=y/c+wy*.9;z=z/c+wz*.9;const i=floor(x),j=floor(y),k=floor(z),fx=x-i,fy=y-j,fz=z-k;let a=9,b=9;for(const[p,q,r]of pNb){const ex=max(0,p+.12-fx,fx-p-.88),ey=max(0,q+.12-fy,fy-q-.88),ez=max(0,r+.12-fz,fz-r-.88);if(ex*ex+ey*ey+ez*ez>=b*b)continue;const I=i+p,J=j+q,L=k+r,s=I*12.71+L*5.37,d=hypot(I+.12+.76*h2(s,J*3.17)-x,J+.12+.76*h2(s+31.7,J*2.31)-y,L+.12+.76*h2(s+7.9,J*4.77)-z);if(d<a){b=a;a=d}else if(d<b)b=d}return sstep(-.04,.40,b-a)*(.80+.20*sstep(.75,.1,a))};
// col 返回 [颜色, 缝里的颜色, 绒长, 鼓多少]；缝线处不鼓。形状只算一次（key 相同就共用），颜色各上各的
const pShape={},curly=(key,mk,lo,hi,h,col,cell=.108,amp=.0140)=>{const S0=pShape[key]??=(()=>{const g=mk().mesh(lo,hi,h,()=>[1,1,1,1]),p=g.attributes.position,n=g.attributes.normal,P0=p.array.slice(),N0=n.array.slice(),W=new Float32Array(p.count);
  for(let i=0,o=0;i<p.count;i++,o+=3){const x=P0[o],y=P0[o+1],z=P0[o+2],N=[N0[o],N0[o+1],N0[o+2]],pf=col(x,y,z,N)[3],v=W[i]=pCell(x+3.1,y+1.7,z+5.3,cell),e=(v**.55-.6)*amp*pf;p.setXYZ(i,x+N[0]*e,y+N[1]*e,z+N[2]*e)}g.computeVertexNormals();return{g,P0,N0,W}})();
  const g=S0.g.clone(),C=g.attributes.color,F=g.attributes.fl,{P0,N0,W}=S0;for(let i=0,o=0;i<C.count;i++,o+=3){const x=P0[o],y=P0[o+1],z=P0[o+2],v=W[i],[c,dk,fl,pf]=col(x,y,z,[N0[o],N0[o+1],N0[o+2]]),k=(1-v)*(1-v)*.40*min(1,pf+.15)+.10*(fbm(x*5+2,y*5+z*4)-.4);C.setXYZ(i,...mixC(c,dk,k));F.setX(i,fl*mix(.62,1.05,v))}return g};
// 沿一条平面曲线扫出的扁带子（耳机头梁）
const pBand=(P,wz,th,z0,nz=22)=>{const n=P.length-1,D=P.map((p,i)=>{const a=P[max(0,i-1)],b=P[min(n,i+1)],l=hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/l,-(b[0]-a[0])/l]}),V_=[],I=[];
  for(let i=0;i<=n;i++)for(let j=0;j<nz;j++){const a=j/nz*PI*2,c=cos(a),s=sin(a),k=(abs(c)**3+abs(s)**3)**(-1/3),e=min(1,sqrt(min(i,n-i)/1.5+.02));V_.push(P[i][0]+D[i][0]*c*k*th*e,P[i][1]+D[i][1]*c*k*th*e,z0+s*k*wz*e)}
  for(let i=0;i<n;i++)for(let j=0;j<nz;j++){const k=(j+1)%nz,a=i*nz+j,b=i*nz+k;I.push(a,a+nz,b,b,a+nz,b+nz)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V_,3));g.setIndex(I);g.computeVertexNormals();return g};
const makePal=(bear)=>{
  const P={g:new T.Group(),bear,x:0,z:0,y:FY,yaw:0,pitch:0,sit:0,ph:0,v:0,mx:0,mz:1,t:rnd(9),bl:2,ears:[],furs:[]},grp=(par,x,y,z)=>{const g=new T.Group();g.position.set(x*PLK,y*PLK,z*PLK);par.add(g);return g};
  const body=P.body=grp(P.g,0,0,0),tor=P.tor=grp(body,0,PHIP,0),head=P.head=grp(tor,0,1.10-PHIP,-.01);
  const base=LC(bear?'#fbe3b8':'#fbd3ca'),dk=LC(bear?'#d39a58':'#dd8f86'),lite=LC(bear?'#fff3d9':'#ffece5'),ck=LC(bear?'#eb9a78':'#e9747c');
  const fur=(lab,g,par,px,py,pz)=>furry((bear?'小熊':'小兔')+lab,g,mat4(-px*PLK,-py*PLK,-pz*PLK,0,0,0,PLK),{len:.00135,den:4400,n:10,comb:.45,dark:.80,par,list:P.furs});
  const seam=(x,z,on=1)=>on*sstep(.026,.008,abs(x))*(z<.02?1:0);
  /* 身子：上窄下圆，背后正中一道缝 */
  const bodyB=()=>{const b=Blob3();b.el([0,.585,.005],[.352,.340,.335],.08);b.el([0,.86,-.01],[.268,.300,.250],.16);b.el([0,.60,.10],[.268,.265,.280],.10);return b};
  fur('身子',curly('body',bodyB,[-.52,.16,-.50],[.52,1.24,.48],.0215,(x,y,z,n)=>{const s=seam(x,z,y>.55?1:0),bl=z>0?sstep(1,.72,hypot(x/.245,(y-.60)/.255)):0;return[mixC(base,lite,.75*bl),mixC(dk,base,.35*bl),1-.65*s,1-.95*s]}),tor,0,PHIP,0);
  /* 头 */
  const h=Blob3();h.el([0,1.510,0],[.500,.440,.452],.08);h.el([0,1.390,.030],[.485,.330,.430],.12);
  if(bear){h.el([0,1.350,.390],[.178,.128,.132],.055);for(const s of[-1,1]){h.el([s*.405,1.865,.045],[.172,.178,.090],.045,[0,0,s*-.25]);h.el([s*.412,1.872,.150],[.112,.118,.078],.03,[0,0,s*-.25],true)}}
  else{for(const s of[-1,1])h.el([s*.070,1.338,.400],[.108,.082,.082],.045);h.el([0,1.262,.372],[.075,.055,.060],.04);h.el([0,1.930,.060],[.110,.075,.100],.09)}
  const eyeY=bear?1.500:1.485,eyeX=bear?.190:.205;
  fur('头',curly('head'+bear,()=>h,[-.66,1.00,-.52],[.66,2.12,.62],.0195,(x,y,z,n)=>{const ax=abs(x),s=seam(x,z,1),mz=z>.30?sstep(1.12,.80,hypot(x/(bear?.190:.185),(y-(bear?1.350:1.335))/(bear?.140:.100))):0,ch=z>.12?exp(-(((ax-.315)/.082)**2+((y-1.345)/.058)**2)*1.1):0,ey=z>.2?sstep(.105,.055,hypot(ax-eyeX,y-eyeY)):0,inn=bear&&z>.055&&y>1.74?sstep(.125,.085,hypot(ax-.412,y-1.872)):0;
    let c=mixC(base,lite,.80*mz+.45*ey);c=mixC(c,ck,.62*ch+(inn?.30*inn:0));const flat=max(mz*.72,ey*.9,inn*.8,s*.95);return[c,mixC(dk,c,.45*max(mz,ey,inn)),mix(1,.42,max(mz*.8,ey,s,inn)),1-flat]}),head,0,1.10,-.01);
  /* 手和脚：各绕肩、胯转 */
  const armB=()=>{const arm=Blob3();arm.tube([[0,.02,0],[0,-.17,.012],[0,-.335,.040]],[.112,.126,.140],.05);arm.el([0,-.365,.050],[.152,.140,.150],.05);return arm};
  P.arms=[-1,1].map(s=>{const g=grp(tor,s*.262,.965-PHIP,.0);fur('手',curly('arm',armB,[-.22,-.56,-.20],[.22,.20,.26],.0210,(x,y,z)=>[base,dk,1,1]),g,0,0,0);return g});
  const legB=()=>{const leg=Blob3();leg.tube([[0,.03,0],[0,-.17,.012],[0,-.275,.030]],[.150,.150,.142],.05);leg.el([0,-.292,.095],[.150,.112,.205],.05);return leg};
  P.legs=[-1,1].map(s=>{const g=grp(body,s*.198,PHIP,.005);const q=curly('leg',legB,[-.22,-.46,-.24],[.22,.24,.36],.0205,(x,y,z,n)=>{const so=n[1]<-.55&&y<-.3?1:0;return[mixC(base,lite,.5*so),dk,1-.7*so,1-so]}),p=q.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),f=-PHIP+.012;if(y<f+.05)p.setY(i,f+.05*exp((y-f-.05)/.05))}q.computeVertexNormals();fur('脚',q,g,0,0,0);
    // 脚底：一块软垫，绣着小爪印（熊）或爱心（兔）
    const B_=new Batch(),y=-PHIP+.0265;B_.lab='玩偶脚底';B_.in(mat4(0,0,0,0,0,0,PLK),()=>{const pad=(k,x,z,a,c,t=.008)=>B_.add(k,new T.SphereGeometry(1,26,14),mat4(x,y,z,0,0,0,a,t,c));pad(bear?'pSoleA':'pSoleB',0,.085,.104,.150,.0125);
      if(bear){pad('pBrown',0,.055,.046,.038,.0135);for(const[u,v]of[[-.055,.110],[-.019,.138],[.019,.138],[.055,.110]])pad('pBrown',u,v,.0155,.021,.0130)}else{const H=new T.Shape(),k=.052;H.moveTo(0,-k);H.bezierCurveTo(-k*.35,-k*.55,-k*1.05,-k*.15,-k*1.0,k*.38);H.bezierCurveTo(-k*.95,k*.95,-k*.18,k*1.0,0,k*.42);H.bezierCurveTo(k*.18,k*1.0,k*.95,k*.95,k*1.0,k*.38);H.bezierCurveTo(k*1.05,-k*.15,k*.35,-k*.55,0,-k);B_.add('pRose',extr(H,.004,.0045),mat4(0,y-.0095,.090,PI/2,0,0))}});g.add(B_.build());return g});
  /* 五官：黑亮的扣子眼睛、绣出来的鼻子和嘴 */
  const at=(X,Y,d)=>[X,Y,h.front(X,Y)+d],F=new Batch(),E=new Batch();F.lab=E.lab='玩偶五官';const hm=mat4(0,-1.10*PLK,.01*PLK,0,0,0,PLK);
  E.in(hm.clone().premultiply(mat4(0,(1.10-eyeY)*PLK,0)),()=>{for(const s of[-1,1]){const r=bear?.0500:.0540,q=at(s*eyeX,eyeY,-.004);E.add('pEye',new T.SphereGeometry(r,36,26),mat4(...q,0,s*.34,0,.93,1.10,.62));E.add('pGlint',new T.SphereGeometry(1,14,10),mat4(q[0]+.0165,q[1]+.022,q[2]+r*.555,0,0,0,.0105,.0125,.004));E.add('pGlint',new T.SphereGeometry(1,10,8),mat4(q[0]-.017,q[1]-.021,q[2]+r*.540,0,0,0,.0052,.0058,.003))}});
  P.eyes=E.build();P.eyes.position.y=(eyeY-1.10)*PLK;head.add(P.eyes);
  F.in(hm,()=>{const line=(k,L,r)=>F.add(k,loft(L,r,34,8));
    if(!bear)for(const s of[-1,1])for(let i=0;i<3;i++){const X=s*(eyeX+.030+i*.013),Y=eyeY+.044-i*.016;line('pBrown',[at(X,Y,.004),at(X+s*(.018+i*.004),Y+.020-i*.003,.012),at(X+s*(.032+i*.007),Y+.045-i*.010,.015)],[.0046,.0036,.0010])}
    else for(const s of[-1,1])line('pBrown',[at(s*(eyeX-.046),eyeY+.122,.012),at(s*eyeX,eyeY+.144,.024),at(s*(eyeX+.044),eyeY+.128,.012)],[.0030,.0075,.0030]);
    // 鼻子：一针挨一针绣满
    const nk=bear?'pBrown':'pRose',ny=bear?1.405:1.372,nw=bear?.068:.044,nh=bear?.046:.031,N=bear?19:15;for(let i=0;i<N;i++){const u=(i-(N-1)/2)/((N-1)/2),X=u*nw,t=ny+nh*(.62-.16*u*u),lo_=ny-nh*(1-abs(u)**1.5)*1.0+nh*.10*abs(u);line(nk,[at(X,t,.002),at(X,(t+lo_)/2,.017*(1-u*u*.6)+.006),at(X*.94,lo_,.002)],[.0040,.0056,.0040])}
    const y0=ny-nh*.95,y1=y0-(bear?.050:.030),w=bear?.074:.052;line(nk,[at(0,y0,.004),at(0,(y0+y1)/2,.006),at(0,y1,.004)],[.0046,.0052,.0046]);
    for(const s of[-1,1])line(nk,[at(0,y1,.004),at(s*w*.34,y1-w*.30,.006),at(s*w*.80,y1-w*.24,.005),at(s*w*1.12,y1+w*.12,.002)],[.0048,.0054,.0050,.0030])});
  head.add(F.build());
  if(bear){
    /* 耳机：头梁贴着头顶绕过去，外面一道亮边，里面一层软垫；罩子椭圆，上面是金色的四角星 */
    const Hh_=Blob3();Hh_.el([0,1.510,0],[.500,.440,.452],.08);const z0=-.105,arc=(d,a0=.06)=>{const L=[];for(let i=0;i<=64;i++){const a=PI*(a0+i/64*(1-2*a0)),c=cos(a),s=sin(a);let r=.3;while(Hh_.f(c*r,1.510+s*r,z0)<0)r+=.002;L.push([c*(r+d),1.510+s*(r+d)])}return L},B_=new Batch();B_.lab='玩偶耳机';
    B_.in(hm,()=>{B_.add('pBlue',pBand(arc(.078,.02),.056,.021,z0));B_.add('pPadB',pBand(arc(.047,.20),.049,.017,z0));for(const e of[-1,1])B_.add('pBlueL',new T.TubeGeometry(new T.CatmullRomCurve3(arc(.0985,.05).map(p=>V(p[0],p[1],z0+e*.030))),90,.0052,8));
      const star=(k,r,q)=>{const p=[];for(let i=0;i<8;i++){const a=i*PI/4,R_=i%2?r*.36:r;p.push([sin(a)*R_,cos(a)*R_])}B_.add(k,extr(poly(...p),.004,.0035),q)};
      for(const s of[-1,1])B_.in(mat4(s*.535,1.455,-.035,0,s*PI/2,0),()=>B_.in(mat4(0,0,0,s*0,0,0),()=>{                                                            // 局部 +z 朝外
        const ov=(k,L,n=48)=>B_.add(k,lathe(L,n,true).rotateX(PI/2),mat4(0,0,0,0,0,0,.90,1.24,1));
        ov('pPadB',[[.060,-.050],[.108,-.052],[.133,-.030],[.139,.000],[.130,.022],[.09,.026]]);ov('pBlue',[[.118,.012],[.143,.020],[.150,.038],[.146,.056],[.128,.076],[.095,.093],[.050,.102],[0,.104]]);
        B_.add('pBlueL',new T.TorusGeometry(.1435,.0056,10,64),mat4(0,0,.0495,0,0,0,.905,1.245,1));
        const zz=(x,y)=>{const r=min(1,hypot(x/.90,y/1.24)/.146);return .104-.030*r*r-.016*r**6};for(const[x,y,r]of[[-.004,.070,.043],[.030,-.066,.036],[-.052,-.004,.019]])star('pGold',r,mat4(x*s,y,zz(x,y)-.002,-y*.9,x*s*1.1,0));
        // 连着头梁的叉臂
        B_.add('pBlue',loft([[0,.255,-.012],[0,.205,.026],[0,.150,.050]],[.026,.030,.022],22,16));B_.sph('pBlueL',.0135,0,.196,.052,1,1,.55,14)}))});
    head.add(B_.build());
  }else{
    /* 垂耳：从头顶两侧长出来，搭到肩膀；走路时会甩 */
    for(const s of[-1,1]){const e=Blob3();e.tube([[0,.01,0],[s*.120,.055,-.005],[s*.250,-.040,-.010],[s*.352,-.245,-.008],[s*.374,-.470,.004],[s*.366,-.650,.014]],[.088,.106,.115,.118,.124,.114],.05,false,1.75);
      const g=grp(head,s*.255,1.835-1.10,.02);fur('耳朵',curly('ear'+s,()=>e,[s>0?-.14:-.62,-.90,-.18],[s>0?.62:.14,.24,.20],.0205,(x,y,z,n)=>{const X=abs(x),I=n[2]>.25&&y<-.06?sstep(.105,.055,abs(X-(.262+(-.05-y)*.20)))*sstep(-.76,-.62,y):0;return[mixC(mixC(base,lite,.35*I),ck,.26*I),mixC(dk,base,.3*I),1-.45*I,1-.70*I]}),g,0,0,0);g.s=s;g.a=g.b=g.va=g.vb=0;P.ears.push(g)}
    /* 蝴蝶结：在它自己的左耳根上 */
    const w=Blob3();for(const s of[-1,1]){w.tube([[s*.030,0,.004],[s*.120,s*.004+.012,.016],[s*.205,.016,.006]],[.040,.092,.106],.03,false,1.55);w.el([s*.262,.060,.0],[.040,.045,.034],.05);w.el([s*.262,-.030,.0],[.040,.045,.034],.05)}w.el([0,0,.030],[.052,.060,.052],.012);
    const wg=w.mesh([-.34,-.17,-.12],[.34,.18,.13],.0095,()=>[1,1,1,1]),p=wg.attributes.position,n=wg.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),ax=abs(x);if(ax>.045){const f=-.0105*exp(-(((ax-.06)/.085)**2))*(.5+.5*cos(atan2(y,ax-.02)*9+(p.getZ(i)>0?0:1)));p.setXYZ(i,x+n.getX(i)*f,y+n.getY(i)*f,p.getZ(i)+n.getZ(i)*f)}}for(const k of['color','fl'])wg.deleteAttribute(k);wg.computeVertexNormals();
    const er=P.ears[1],B_=new Batch();B_.lab='玩偶蝴蝶结';B_.in(hm.clone().premultiply(mat4(-er.position.x,-er.position.y,-er.position.z)),()=>B_.in(mat4(.300,1.868,.130,-.24,.42,-.42,.92),()=>{B_.add('pBow',wg);
      for(const s of[-1,1]){const L=[];for(let i=0;i<=22;i++){const a=-1.9+i/22*3.8,X=s*(.165+cos(a)*.098),Y=.014+sin(a)*.078;L.push([X,Y,w.front(X,Y,.3)+.001])}for(let i=0;i<22;i++)if(i%2===0){const A=L[i],C=L[i+1];if(A[2]>-.1&&C[2]>-.1)B_.add('pBowS',loft([A,C],[.0030,.0030],2,6))}}}));
    er.add(B_.build());
  }
  /* 尾巴：兔子是一团浅色绒球，熊是小小一团 */
  {const R=bear?.074:.120,mk=()=>{const t=Blob3();t.el([0,0,0],[R*1.05,R,R*.92],.02);return t},w=R+.05,tg=grp(tor,0,(bear?.47:.50)-PHIP,bear?-.345:-.365);fur('尾巴',curly('tail'+bear,mk,[-w,-w,-w],[w,w,w],.0195,()=>bear?[base,dk,1,1]:[lite,mixC(dk,lite,.5),1.5,1.1],.085),tg,0,0,0)}
  /* 脚下的影子 */
  const sh=P.sh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:.5}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k;void main(){float d=length(u);gl_FragColor=vec4(.05,.02,.01,k*pow(max(0.,1.-d),1.6));}'}));sh.scale.set(1.18*PLK,1,1.05*PLK);sh.position.y=.0007;sh.renderOrder=2;P.g.add(sh);
  P.sd={head:h,body:bodyB(),arm:armB(),leg:legB()};for(const q of P.furs)q.n0=q.geometry.instanceCount;pfurs.push(...P.furs);room.add(P.g);return P};
/* 每帧：给它位置、朝向、是不是坐着，走路的动作自己算出来 */
// 木马正往前低多少（弧度）；th 正的是马头朝下
const rk={th:0,v:0,cp:0,cr:0,push:0,tp:0};
const palFeet=[-.12,-.05,.05,.15,.20,.28],palStep=(P,dt)=>{const g=P.g,ox=g.position.x,oz=g.position.z;dt=max(dt,1e-3);P.t+=dt;
  const vx=(P.x-ox)/dt,vz=(P.z-oz)/dt,sp=min(1.2,hypot(vx,vz)),kv=1-exp(-dt*9);P.v1=(P.v1||0)+(sp-(P.v1||0))*(1-exp(-dt*16));P.v+=(P.v1-P.v)*kv;if(sp>.01){const c=cos(-P.yaw),s=sin(-P.yaw);P.mx+=((vx*c+vz*s)/sp-P.mx)*kv;P.mz+=((-vx*s+vz*c)/sp-P.mz)*kv}
  if(P.S!==undefined){P.v*=exp(-dt*14);P.v1=P.v}
  // 腿很短：慢走时脚踩着地不打滑；走快了不靠碎步，步子还是那么密，改成一步一小跳
  const v=P.v,S_=P.sit,sq=1-S_,mv=sstep(.012,.075,v)*sq,run=sstep(.22,.58,v),am=mix(.36,.60,sstep(.02,.30,v));P.ph=(P.ph+min(v/(am*PHIP*PLK*PI*2),mix(1.75,2.25,run))*dt)%1;
  // 两只脚差半拍，像钟摆一样前后荡；往前荡的那只抬起来一点
  const W=P.ph*PI*2,th=[0,PI].map(o=>am*cos(W+o)),lf=[0,PI].map(o=>max(0,-sin(W+o))**1.5);
  let low=9;const D=P.dp,dw=D?P.dw||0:0,rd=P.S===4?S_:0;P.legs.forEach((L,i)=>{const s=i?1:-1,a=th[i]*mv,f=a*P.mz,r=a*P.mx;L.rotation.set(-f-1.50*S_+lf[i]*.10*mv,s*.16*(1-mv)*sq,(-r+s*-.05*sq),'XZY');L.rotation.y+=s*.26*S_*(1-rd);if(rd){L.rotation.x=mix(L.rotation.x,-.30,rd);L.rotation.z=mix(L.rotation.z,s*1.02,rd)}if(dw){L.rotation.x-=D.l[i]*.75*dw;L.rotation.y+=s*(D.f?.[i]||0)*dw;L.rotation.z+=s*(D.k?.[i]||0)*dw}const up=lf[i]*.055*mv+(dw?D.l[i]*.055*dw:0);L.position.y=(PHIP+up+.045*S_)*PLK;
    // 最低的那只脚正好踩在地上
    const c=cos(L.rotation.x),n=sin(L.rotation.x);let m=9;for(const z of palFeet)m=min(m,-(PHIP-.007-(z>.2||z<-.1?.05:0))*c-z*n);low=min(low,m+up)});
  const hop=mix(.02,.17,sstep(.08,.40,v))*mv*cos(W)**2+(dw?D.hop*dw:0),br=sin(P.t*1.9),lift=(-PHIP-low)*sq,by=lift+hop-.330*S_;
  P.body.position.y=by*PLK;const w=sin(W),w2=cos(W);
  P.body.rotation.set((.03+.05*run)*mv*P.mz,-.08*w2*mv,.050*w*mv+.012*sin(P.t*.8)*(1-mv),'YXZ');if(dw){P.body.rotation.x+=D.pitch*dw;P.body.rotation.z+=D.roll*dw}
  const land=mv*(.020+.028*run)*cos(W*2);P.tor.scale.set(1-.006*br-land*.5,1+.010*br+land,1-.006*br-land*.5);P.tor.position.y=PHIP*PLK;P.tor.rotation.set(-.08*S_,dw?(D.ty||0)*dw:0,dw?(D.tz||0)*dw:0);if(dw&&D.sq){const q=D.sq*dw;P.tor.scale.y*=1-q;P.tor.scale.x*=1+q*.45;P.tor.scale.z*=1+q*.45}
  P.arms.forEach((A,i)=>{const s=i?1:-1,k=-th[i]*mv;A.rotation.set(-k*.95*P.mz-.16-.18*run*mv-.50*S_+.03*sin(P.t*1.9+i),0,s*(.60+.04*mv+.08*run*mv+.015*br-.06*S_),'XYZ');if(rd){A.rotation.x=mix(A.rotation.x,-1.30,rd);A.rotation.z=mix(A.rotation.z,s*-.10,rd)}if(dw){A.rotation.x=mix(A.rotation.x,D.a[i*2],dw);A.rotation.z=mix(A.rotation.z,D.a[i*2+1],dw)}});
  // 头：看向对方看的方向，走路时轻轻点；停着时偶尔歪一歪
  const look=sin(P.t*.43)*sin(P.t*.17+1),idle=(1-mv)*(P.still?0:1);P.head.rotation.set(-clamp(P.pitch,-.5,.62)*.7+.018*cos(W*2)*mv+.05*S_,(P.hy||0)+.20*look*idle,-.030*w*mv+.05*sin(P.t*.31+2)*idle,'YXZ');if(dw&&D.n){P.head.rotation.x+=D.n[0]*dw;P.head.rotation.y+=D.n[1]*dw;P.head.rotation.z+=D.n[2]*dw}
  P.bl-=dt;if(P.bl<-.16)P.bl=2.2+rnd()*4.5;P.eyes.scale.y=P.bl<0?max(.10,abs(P.bl+.08)/.08):1;
  // 垂耳：像两条软布，跟着身体的起伏和转向晚半拍甩
  const ay=(by-(P.by??by))/dt;P.by=by;const dy=near2(P.yaw-g.rotation.y)/dt;for(const e of P.ears){const f=min(dt,.033);e.va+=((-ay*.045-e.a*1)*150-e.va*11)*f;e.a=clamp(e.a+e.va*f,-.10,.15);e.vb+=((-v*.30*P.mz+dy*.030*e.s*0-e.b)*90-e.vb*9)*f;e.b=clamp(e.b+e.vb*f,-.22,.16);e.rotation.set(-e.b*.9-P.head.rotation.x*.4,0,e.s*(max(-.02,e.a)+.02*abs(e.b)))}
  P.sh.material.uniforms.k.value=.62*(1-.35*min(1,hop*4))*(1-S_);P.sh.scale.z=mix(1.05,1.5,S_)*PLK;
  g.position.set(P.x,P.y,P.z);g.rotation.order='YXZ';g.rotation.x=rd*rk.th;g.rotation.y+=near2(P.yaw-g.rotation.y)};
// 转身：有加速、有减速，不会一下子甩过去
const palTurn=(p,face,dt)=>{const e=near2(face-p.yaw),t=clamp(e*6.5,-5.2,5.2);p.yv=(p.yv||0)+(t-(p.yv||0))*(1-exp(-dt*13));p.yaw+=p.yv*dt;return abs(e)};
/* 走动：玩偶比人宽，所以不直接站到人的位置上，而是走到离那里最近、全身都不碰东西的地方。每一小步都先查地图，会碰到就不走 */
const PWIDE=.088,PC64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';                          // PWIDE：两只之间至少隔多远
// 连成一片的地方编同一个号；one：只留起点那一片。太小的一片不要
const palGrid=(s,h,x,z,w,d,sx,sz,one)=>{const F=Float32Array.from(s,c=>PC64.indexOf(c)/1e3-.0315),L=new Uint8Array(w*d);let n=0;if(!one)for(let k=0;k<F.length;k++){const X=x+(k%w+.5)*h,Z=z+((k/w|0)+.5)*h;if(Z>-.42&&(abs(X)<.64&&Z<(abs(X-.222)<.12?.425:.44)||abs(X+.27)<.25&&Z<.60))F[k]=-.0315}                    // 院子那张不管屋里和飘窗
  const fill=k0=>{const S=[k0],A=[k0];n++;L[k0]=n;while(S.length){const k=S.pop(),c=k%w;for(const e of[k-w,k+w,c?k-1:-1,c<w-1?k+1:-1])if(e>=0&&e<L.length&&F[e]>.0012&&!L[e]){L[e]=n;S.push(e);A.push(e)}}if(A.length<12&&n>1){n--;for(const k of A){L[k]=0;F[k]=-.0315}}};
  fill(floor((sz-z)/h)*w+floor((sx-x)/h));if(!one)for(let k=0;k<L.length;k++)if(F[k]>.0012&&!L[k]&&n<250)fill(k);return{h,x,z,w,d,F,L}};
// 屋里一张、院子一张，在门槛那里接起来：PDOOR 是门里、门外两个点
const PDOOR=[[.226,.345],[.226,.500]],PIN_=palGrid(PMAP,.006,-.6,-.802,200,225,...PDOOR[0],1),PEX=palGrid(PYARD,.012,-1.5,-1.3,250,248,...PDOOR[1]);
const palIn=(x,z)=>abs(x)<.62&&z>-.40&&z<(abs(x-.222)<.10?.43:.40)||inBay({x,z})&&z<.52||inKit({x,z}),palPar=(x,z)=>palIn(x,z)?z<-.405?kit:room:yardP,palG=(x,z)=>palIn(x,z)?PIN_:PEX;
const palGet=(G,x,z)=>{const{F,h,w,d}=G,u=clamp((x-G.x)/h-.5,0,w-1.01),v=clamp((z-G.z)/h-.5,0,d-1.01),i=u|0,j=v|0,f=u-i,g=v-j,o=j*w+i;return mix(mix(F[o],F[o+1],f),mix(F[o+w],F[o+w+1],f),g)},palRoom=(x,z)=>palGet(palG(x,z),x,z);
// 离 (x,z) 最近的能站的格子；from：现在在哪一片，换片要多近出 5 厘米才值得；no：哪些地方不要
const palC=(k,G=PIN_)=>[G.x+(k%G.w+.5)*G.h,G.z+((k/G.w|0)+.5)*G.h],palNear=(x,z,G=palG(x,z),from=0,no=null,own=null)=>{let b=-1,m=1e9;const{L,w,h}=G,i0=floor((x-G.x)/h),j0=floor((z-G.z)/h);for(let r=0;r<250&&(r-1.5)*h<m;r++)for(let j=j0-r;j<=j0+r;j++){if(j<0||j>=G.d)continue;const e=j===j0-r||j===j0+r?1:max(1,2*r);for(let i=i0-r;i<=i0+r;i+=e){if(i<0||i>=w)continue;const k=j*w+i;if(!L[k])continue;const c=palC(k,G),q=hypot(c[0]-x,c[1]-z)+(from&&L[k]!==from?.05:0)+(own?hypot(c[0]-own.x,c[1]-own.z)*.2:0);if(q<m&&!no?.(...c)){m=q;b=k}}}return b};
const palAt=(x,z)=>{const G=palG(x,z);return[G,G.L[palNear(x,z,G)]]};
const palClear=(a,b)=>{const n=ceil(hypot(b[0]-a[0],b[1]-a[1])/.003);let m0=palMe(...a);for(let i=1;i<=n;i++){const m=palMe(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n));if(m<PME-.003&&m<m0-1e-6)return false;m0=m;if(palRoom(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n))<.0004||palLeaf(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n))<PLEAF)return false}return true};
let pNo=false;                                       // 刚才那条路被门扇挡着，暂时走不通
const palPath=(a,g,G)=>{const{L,F,w}=G,s=palNear(...a,G),nd=abs(doorA)>.02,D=new Float32Array(L.length).fill(1e9),from=new Int32Array(L.length).fill(-1);let Q=[s];D[s]=0;while(Q.length){const R=[];for(const k of Q)for(const[d,c]of[[1,1],[-1,1],[w,1],[-w,1],[w+1,1.414],[w-1,1.414],[1-w,1.414],[-1-w,1.414]]){const e=k+d;if(!L[e])continue;if(meIn){const m=palMe(...palC(e,G));if(m<PME&&m<=palMe(...palC(k,G)))continue}if(nd){const c=palC(e,G);if(hypot(c[0]-HGX,c[1]-HGZ)<.29){const l=palLeaf(...c);if(l<PLEAF+.002&&l<=palLeaf(...palC(k,G)))continue}}const t=D[k]+c*(1+max(0,.010-F[e])*60);if(t<D[e]-1e-4&&t<D[g]){D[e]=t;from[e]=k;R.push(e)}}Q=R}
  if(D[g]>1e8){pNo=true;return[]}
  const P=[];for(let k=g;k>=0;k=from[k])P.push(palC(k,G));P.reverse();const O=[];let i=0,c=a;while(i<P.length){let j=P.length-1;while(j>i&&!palClear(c,P[j]))j-=max(1,(j-i)>>2);O.push(c=P[j]);i=j+1}return O};
// 门扇（现算）离这里多远；门扇扫得到的那一块不站人，等门也在外面等
const palLeaf=(x,z)=>{if(abs(x-.2)>.32||abs(z-.4)>.31)return 9;const{u,w}=leafAt({x,z});return hypot(u-clamp(u,0,DL),w-clamp(w,-.003,.042))},PLEAF=.0475;
// 门扇从关到两边全开，每个角度都算一遍，记下整个过程里会不会扫到（一格 6 毫米）
let pSw=null;const palSweep=(x,z)=>{if(!pSw){const a=doorA;pSw=new Uint8Array(100*100).fill(0);for(let i=-36;i<=36;i++){doorA=i/36*(i>0?1.480:1.440);for(let k=0;k<1e4;k++)if(!pSw[k]&&palLeaf(-.10+(k%100+.5)*.006,.10+((k/100|0)+.5)*.006)<PLEAF+.011)pSw[k]=1}doorA=a}const i=floor((x+.10)/.006),j=floor((z-.10)/.006);return i>=0&&j>=0&&i<100&&j<100&&!!pSw[j*100+i]};
let pWait=null;const palWait=()=>pWait??=[[PDOOR[0],PIN_],[PDOOR[1],PEX]].map(([q,G])=>palC(palNear(...q,G,0,(x,z)=>palSweep(x,z)||G.L[palNear(x,z,G)]!==1),G));
// 路被打开的门扇占住了：先让到门扇扫不到的地方，等门关上
const palAside=p=>{const c=[p.x,p.z],w=palWait()[+(palG(...c)===PEX)];return palSweep(...c)&&hypot(w[0]-c[0],w[1]-c[1])>.006&&palClear(c,w)?[w]:[]};
// 要去 (tx,tz)，实际站到哪：不站在门扇扫得到的地方，也不贴着看的人
const palSpot=(p,tx,tz)=>{const G=palG(tx,tz),A=palAt(p.x,p.z),k=palNear(tx,tz,G,G===A[0]?A[1]:1,(x,z)=>palSweep(x,z)||palMe(x,z)<PME||G===PEX&&palFoot(x,z,.038)-floorY(x,z)>.03,palMe(tx,tz)<PME*1.5?p:null);return[k<0?PDOOR[+(G===PEX)]:palC(k,G),G,G.L[k]]};
// 从 a 走到那里：在同一边就直接去，隔着门就先到门口等门开、再穿过去。走不过去（隔着窄口）返回 null
const palPlan=(p,x,z)=>{pNo=false;const a=[p.x,p.z],[x0,z0]=a,[e,G,n]=palSpot(p,x,z),[A,na]=palAt(...a),way=(p,q,G)=>palClear(p,q)?[q]:palPath(p,palNear(...q,G),G);
  if(G===A)return na===n?way(a,e,G):null;if(na!==1||n!==1)return null;
  const i=+(A===PEX),[q,r]=i?[PDOOR[1],PDOOR[0]]:PDOOR,w=palWait(),open=abs(doorA)>1.36,go=open&&(palSweep(...a)||palClear(a,q)),mid=open&&abs(x0-q[0])<.05&&(i?z0<q[1]+.004:z0>q[1]-.004);if(mid)return[Object.assign([...r],{gate:2})];return[...(go||!palSweep(...a)&&hypot(a[0]-w[i][0],a[1]-w[i][1])<.035?[]:way(a,w[i],A)),Object.assign([...q],{gate:1}),Object.assign([...r],{gate:2})]};                    // 门后面的路，等过了门、门停稳了再找
// 朝目标走一步；tx、tz 是对方真正站的位置，face 是停下后朝哪边。w.far：走不过去，要换个办法
const palWalk=(p,tx,tz,dt,face,vm=.46)=>{const w=p.w_??={cx:9,cz:9,P:[],s:0,at:0};dt=min(dt,.05);w.at-=dt;const near=palMe(p.x,p.z)<PME-.004;
  if((hypot(tx-w.cx,tz-w.cz)>.004||near||w.near)&&w.at<=0){w.cx=tx;w.cz=tz;w.near=near;const P=palPlan(p,tx,tz);w.far=!P;w.no=pNo;w.P=pNo?palAside(p):P||[];if(w.P.length>1||near)w.at=.12}
  let left=0;{let c=[p.x,p.z];for(const q of w.P){left+=hypot(q[0]-c[0],q[1]-c[1]);c=q}if(w.P.at(-1)?.gate)left+=.3}
  // 前面是台阶就先慢下来、先抬脚
  let y=palFloor(p.x,p.z);const y0=y;if(w.P[0]&&left>.003)for(const e of[.018,.034,.048,.080]){let c=[p.x,p.z],r=e;for(const q of w.P){const l=hypot(q[0]-c[0],q[1]-c[1]);if(l>=r){c=[mix(c[0],q[0],r/l),mix(c[1],q[1],r/l)];break}r-=l;c=q}const f=palFloor(...c);if(abs(f-y0)>.022)vm=min(vm,.28);if(e<.05)y=max(y,f)}
  if(!palIn(p.x,p.z)){const f=palFoot(p.x,p.z,.036);if(f-y0>.02)y=max(y,f)}                    // 下台阶：脚跟离开台阶了才落下去
  // 对方一直在走：照 TA 的速度匀着跟，落后多了快一点，不会追上一个位置就顿一下
  const cv=p.cruise||0,want=left<.003?0:min(vm,cv>.03?max(.04,cv+(left-cv*.27)*2.4):left*6+.03);let ahead=face;if(left>.02){let c=[p.x,p.z],r=.04;for(const q of w.P){const l=hypot(q[0]-c[0],q[1]-c[1]);if(l>=r){c=[mix(c[0],q[0],r/l),mix(c[1],q[1],r/l)];break}r-=l;c=q}ahead=atan2(c[0]-p.x,c[1]-p.z)}
  const up=sstep(.005,.018,y-p.y),go=want*mix(1,.10,up)*mix(1,.12,sstep(.7,1.9,ahead===undefined?0:abs(near2(ahead-p.yaw))));w.s+=(go-w.s)*(1-exp(-dt*(go<w.s?mix(14,34,up):8)));let moved=0;
  if(w.P.length&&left>.0015){const q=w.P[0],dx=q[0]-p.x,dz=q[1]-p.z,l=hypot(dx,dz)||1e-6,st=min(l,w.s*dt),l0=palLeaf(p.x,p.z),m0=palMe(p.x,p.z),bad=(x,z)=>{const e=palLeaf(x,z);if(e<PLEAF&&e<l0)return true;const m=palMe(x,z);if(m<PME-.006&&m<m0)return true;for(const o of pals)if(o!==p&&o.g.visible){const a=hypot(o.x-x,o.z-z);if(a<PWIDE&&a<hypot(o.x-p.x,o.z-p.z)+1e-6)return true}return false};
    if(q.gate)p.gate=.4;
    // 过门要等门全开
    if(!(q.gate===1&&abs(doorA)<1.36&&palSweep(p.x+dx/l*st,p.z+dz/l*st)))for(const a of[0,(w.sd||1)*.6,(w.sd||1)*1.2,-(w.sd||1)*.6,-(w.sd||1)*1.2]){const c=cos(a),s=sin(a),k=a?cos(a)*.6+.4:1,x=p.x+(dx*c-dz*s)/l*st*k,z=p.z+(dx*s+dz*c)/l*st*k;if(bad(x,z)){w.at=min(w.at,.1);w.cx=9;break}if(palRoom(x,z)<0)continue;p.x=x;p.z=z;moved=st;if(a){w.off=true;w.sd=Math.sign(a)}break}
    if(hypot(q[0]-p.x,q[1]-p.z)<.004){w.P.shift();if(q.gate===2){w.cx=9;w.at=0}}else if(w.off&&!q.gate&&!palClear([p.x,p.z],q)){const P=palPlan(p,tx,tz);w.far=!P;w.no=pNo;w.P=pNo?palAside(p):P||[]}w.off=false;
    if(!moved)w.s=0;if(q.gate===1&&abs(doorA)<1.36)face=atan2(PDOOR[0][0]-p.x,.42-p.z);else if(left>.02)face=ahead}
  // 一直没有真的往前走：隔一会儿重新找路，太久了就换个办法
  if(!w.no&&left<=.0015||hypot(p.x-(w.ax??9),p.z-(w.az??9))>.025){w.ax=p.x;w.az=p.z;w.hold=0}else{w.hold=(w.hold||0)+dt;if(w.hold>.3&&(w.re=(w.re||0)-dt)<=0){w.re=.4;w.at=0;w.cx=9}}
  if(face!==undefined)palTurn(p,face,dt);
  // 上下台阶：抬起、落下都有快慢，不会一下子弹上去
  const e=y-p.y;p.vy=(p.vy||0)+(clamp(e*15,-.40,.34)-(p.vy||0))*(1-exp(-dt*30));p.y+=abs(p.vy*dt)>abs(e)&&p.vy*e>0?e:p.vy*dt;if(p.y<y0-.009)p.y=y0-.009;return left};
// 脚下的高度：地毯有厚度；院子里取整个脚掌范围里最高的地方，踩台阶、石板时不会陷进去
const PYL=Uint8Array.from(PLIFT,c=>PC64.indexOf(c)),palFoot=(x,z,r=.022)=>{let m=floorY(x,z);for(let i=0;i<8;i++){const a=i*PI/4;m=max(m,floorY(x+cos(a)*r,z+sin(a)*r))}return m};
const palFloor=(x,z)=>{if(z<.40&&abs(x)<.62&&z>-.38)return FY+.0042*sstep(.180,.168,abs(x-.36))*sstep(.120,.108,abs(z-.055));const u=clamp((x+1.5)/.012-.5,0,248.9),v=clamp((z+1.3)/.012-.5,0,246.9),i=u|0,j=v|0,o=j*250+i;return palFoot(x,z)+max(PYL[o],PYL[o+1],PYL[o+250],PYL[o+251])/3000};
// 四个座位：f 站哪里起跳，s 坐在哪里 [x,y,z]，a 朝向，A 跳多高，e 什么时候开始往后移。都是拿全身去试，挑出来不碰东西的
const PSEAT=[{f:[.327,.107],s:[.3545,.1364,.204],a:PI,A:.020,e:.12},{f:[.225,-.001],s:[.133,.1364,-.003],a:PI/2,A:.020,e:.12},{f:[-.407,.316],s:[-.433,.1282,.397],a:PI/2,A:.020,e:.12},{f:[-.133,.316],s:[-.107,.1282,.397],a:-PI/2,A:.020,e:.12},
  {f:[-.410,.144],s:[-.462,.14,.075],a:PI/2+.62,A:.030,e:.06}];                                  // 木马：s 跟着马鞍动（play.js）
// 坐垫的起伏（9×11 格，一格 9 毫米；A 是坐垫外面）：接触的阴影贴着它铺，看着才是坐实了的
const PCUSH=['AAAAA72A3hhhgfdZA3kl44727A3mnyy0w0A3noyyzx0A3nnxyzx0A3AmvxwvyA3ijtvuuvA3efospqsA3KMYeXbeAAAAAAAAAAA','AA2AAzAA0bAbeghhgfAA56849jAdJyzzx0m1eMxyyxzmkdMxzyxzmkdAvywwyliAAtwtuvigA8ptqrsedAAcgafgSJAAAAAAAAA','AAAAAAAAAAAAAFAAAAALZcdcZLAALdghgdLAAMeijieMAAMehiheMAALcefecLAAJLMMMLJAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],pCon=(()=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,uniforms:{k:{value:0}},vertexShader:'attribute float a;varying float v;varying vec2 u;void main(){v=a;u=vec2(position.x/.031,(position.z-.004)/.036);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying float v;varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(.035,.012,.008,k*v*v*(1.-smoothstep(.42,1.12,d)));}'});
  const o=new T.Mesh(new T.BufferGeometry(),m);o.renderOrder=3;o.visible=false;o.g=PCUSH.map(q=>{const g=new T.PlaneGeometry(.072,.090,8,10).rotateX(-PI/2),P=g.attributes.position,a=new Float32Array(99);for(let i=0;i<99;i++){const h=PC64.indexOf(q[i]);a[i]=h?1:0;P.setXYZ(i,(i%9-4)*.009,(h?.110+h*.0005:.133)+.0006,-.040+(i/9|0)*.009)}g.setAttribute('a',new T.Float32BufferAttribute(a,1));g.computeBoundingSphere();return g});o.geometry=o.g[0];room.add(o);
  o.set=(i,k)=>{const S=PSEAT[i];o.geometry=o.g[min(i,2)];o.position.set(S.s[0],0,S.s[2]);o.rotation.y=S.a;m.uniforms.k.value=k;o.visible=k>.01};return o})();
const palHop=(S,u)=>{const e=swIO(S.e,.92,u),y0=palFloor(...S.f);return{x:mix(S.f[0],S.s[0],e),z:mix(S.f[1],S.s[2],e),y:mix(y0,S.s[1],swIO(.04,S.e+.34,u))+S.A*sin(PI*clamp((u-.04)/.92))**1.2,sit:sstep(S.e+.25,.98,u)}};
// i 是座位号就坐，-1 就起来；坐着或正在跳的时候返回 true
const palSeat=(p,i,dt)=>{dt=min(dt,.05);if(p.S===undefined){if(i<0)return false;const S=PSEAT[i],d=hypot(p.x-S.f[0],p.z-S.f[1]);if(d>.006){palWalk(p,...S.f,dt,S.a);return true}const o=pals.find(o=>o!==p&&o.S===i&&o.g.visible);palWalk(p,...S.f,dt,S.a);if(o||abs(near2(S.a-p.yaw))>.08)return true;p.S=i;p.u=0}
  const S=PSEAT[p.S];p.u=clamp(p.u+(i===p.S?dt:-dt)/1.15);const q=palHop(S,p.u);p.x=q.x;p.z=q.z;p.y=q.y;p.vy=0;p.sit=q.sit;if(p.S<4)pCon.set(p.S,.62*sstep(.72,1,p.sit));palTurn(p,S.a,dt);if(!p.u&&i!==p.S){p.S=undefined;p.sit=0;if(p.w_)p.w_.cx=9}return true};
const pals=[makePal(false),makePal(true)];for(const p of pals)p.g.visible=false;
// 在屋里归屋里那一层画，出了门归院子那一层，灯光和遮挡才对
const yardP=new T.Group();yardP.applyMatrix4(mat4(HOUSE.x,G0,HOUSE.z,0,0,0,HOUSE.s));globe.add(yardP);
const palHome=p=>{const h=palPar(p.x,p.z);if(p.g.parent!==h){h.add(p.g);viaIn=viaEx=viaK=null}};
const pV=V();const simPals=(dt,t)=>{simMate(dt,t);for(const p of pals){if(p.drive)p.drive(p,dt,t);if(p.g.visible){palHome(p);palStep(p,dt);const d=pV.copy(p.g.position).applyMatrix4(HM).distanceTo(camera.position);for(const q of p.furs){q.visible=view==='in'&&d<1.6;q.geometry.instanceCount=ceil(q.n0*clamp(1.12-d*1.1,.4,1))}}}};
