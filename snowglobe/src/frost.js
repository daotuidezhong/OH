/* ───────── 窗玻璃上的冰花和水汽 ─────────
   冰花照真的长法画：从窗框边往里长，一根主脉、两排斜枝、每根枝上再分小刺。红：冰花厚薄；绿：水汽；蓝：水珠的鼓起 */
const fernPaths=(x,y,a,L,R,px=1)=>{const n=ceil(clamp(L/(6.2*px),12,46)),ds=L/n,k=(R()-.5)*1.5,sp=.92+R()*.24,mid=new Path2D(),br=new Path2D(),tw=new Path2D();mid.moveTo(x,y);
  for(let i=1;i<=n;i++){const t=i/n;a+=k/n+(R()-.5)*.05;x+=cos(a)*ds;y+=sin(a)*ds;mid.lineTo(x,y);
    for(const s of[-1,1]){const l=L*.36*(1-t)**.72*(.62+.55*R())*min(1,t*5+.25);if(l<2*px)continue;let b=a+s*sp,X=x,Y_=y;const m=ceil(clamp(l/(3.6*px),2,22)),e=l/m;br.moveTo(X,Y_);for(let j=1;j<=m;j++){b-=s*.30/m;X+=cos(b)*e;Y_+=sin(b)*e;br.lineTo(X,Y_);const q=l*.30*(1-j/m)**.8*(.5+.7*R());if(q>1.2*px)for(const c of[-1,1]){tw.moveTo(X,Y_);tw.lineTo(X+cos(b+c*.95)*q,Y_+sin(b+c*.95)*q)}}}}
  return[mid,br,tw]};
const inkFern=(g,P,k,px=1)=>{const[m,b,t]=P;g.strokeStyle=`rgba(255,0,0,${.035*k})`;g.lineWidth=17*px;g.stroke(b);g.strokeStyle=`rgba(255,0,0,${.07*k})`;g.lineWidth=6*px;g.stroke(b);g.strokeStyle=`rgba(255,0,0,${.40*k})`;g.lineWidth=1.05*px;g.stroke(t);g.strokeStyle=`rgba(255,0,0,${.50*k})`;g.lineWidth=1.7*px;g.stroke(b);g.strokeStyle=`rgba(255,0,0,${.55*k})`;g.lineWidth=2.5*px;g.stroke(m)};
const FN=small?1024:1536,frostT=(()=>{const N=FN,q=N/1536;let s=0;const R=()=>h2(++s*1.137+4.3,s*.611+9.1);
  const t=tex(N,N,g=>{g.fillStyle='#000';g.fillRect(0,0,N,N);g.lineCap='round';g.lineJoin='round';
    for(const[x0,x1]of[[0,.48],[.52,1]])for(const[y0,y1]of[[0,.34],[.38,1]]){const X0=x0*N,X1=x1*N,Y0=y0*N,Y1=y1*N,W_=X1-X0,H_=Y1-Y0,m=min(W_,H_);g.save();g.beginPath();g.rect(X0,Y0,W_,H_);g.clip();
      // 水汽：窗格下半截最浓，边上一圈，中间淡开
      g.globalCompositeOperation='lighter';let l=g.createLinearGradient(0,Y1,0,Y0);l.addColorStop(0,'rgba(0,215,0,1)');l.addColorStop(.22,'rgba(0,130,0,1)');l.addColorStop(.55,'rgba(0,38,0,1)');l.addColorStop(1,'rgba(0,14,0,1)');g.fillStyle=l;g.fillRect(X0,Y0,W_,H_);
      for(let i=0;i<46;i++){const x=X0+R()*W_,y=Y1-R()**1.8*H_*.8,r=m*(.06+.16*R()),c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'rgba(0,70,0,.55)');c.addColorStop(1,'rgba(0,70,0,0)');g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r)}
      // 水珠越攒越大，压不住就往下淌，把水汽冲出一道清亮的痕
      const wipe=(x,y,r)=>{g.globalCompositeOperation='multiply';g.fillStyle='#ff00ff';g.beginPath();g.arc(x,y,r,0,7);g.fill()},bead=(x,y,r)=>{wipe(x,y,r*1.12);g.globalCompositeOperation='lighter';const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'rgba(0,0,255,1)');c.addColorStop(.55,'rgba(0,0,190,1)');c.addColorStop(.85,'rgba(0,0,95,1)');c.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
      for(let i=0;i<4;i++){let x=X0+(.14+.72*R())*W_,y=Y1-(.34+.3*R())*H_;const e=Y1-H_*(.03+.16*R()),w=(2.6+2.2*R())*q;g.globalCompositeOperation='multiply';g.strokeStyle='#ff00ff';g.lineWidth=w*2;g.beginPath();g.moveTo(x,y);while(y<e){y+=(7+9*R())*q;x+=(R()-.5)*3.2*q;g.lineTo(x,y);if(R()<.10)bead(x,y,w*(.45+.3*R()))}g.globalCompositeOperation='multiply';g.stroke();bead(x,y,w*1.5)}
      const nd=floor(W_*H_/(q*q)*.0024);for(let i=0;i<nd;i++){const y=Y1-R()**1.7*H_*.62;bead(X0+R()*W_,y,(.9+4.2*R()**4)*q)}
      // 冰花：底边和四角长得最旺，两侧往上渐短，上边只有薄薄一层
      g.globalCompositeOperation='lighter';const put=(x,y,a,L,k)=>inkFern(g,fernPaths(x,y,a,L,R,q),k,q);
      const nb=ceil(W_/(46*q));for(let i=0;i<nb;i++){const u=(i+R())/nb,c=abs(u*2-1);put(X0+u*W_,Y1+4*q,-PI/2+(R()-.5)*1.3-(u-.5)*.7,m*(.09+.20*R()+.17*c*c),.5+.45*R())}
      for(const S_ of[0,1]){const nh=ceil(H_/(46*q));for(let i=0;i<nh;i++){const v=(i+R())/nh;put(S_?X1+4*q:X0-4*q,Y0+v*H_,(S_?PI:0)+(S_?1:-1)*(.35+(R()-.5)*1.1),m*(.05+.09*R()+.19*v*v),.4+.45*R())}
        for(let i=0;i<4;i++)put(S_?X1:X0,Y1,(S_?-PI:0)+(S_?1:-1)*(.35+.9*R()),m*(.26+.34*R()),.6+.35*R());for(let i=0;i<3;i++)put(S_?X1:X0,Y0,(S_?PI:0)+(S_?-1:1)*(.3+.9*R()),m*(.12+.16*R()),.4+.3*R())}
      const nt=ceil(W_/(70*q));for(let i=0;i<nt;i++)put(X0+(i+R())/nt*W_,Y0-4*q,PI/2+(R()-.5)*1.3,m*(.04+.08*R()),.3+.35*R());
      g.restore()}},false);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=16;return t})();
/* 水晶球底边的一圈薄霜：横向首尾相接 */
const rimT=(()=>{const w=small?1024:2048,h=w/4,q=w/2048;let s=0;const R=()=>h2(++s*.917+2.7,s*.433+31.7);const t=tex(w,h,g=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<150;i++){const x=(i+R())/150*w,z=.5+.5*sin(x/w*PI*2*3+1)*sin(x/w*PI*2*5+2),L=h*(.10+.30*R()+.52*R()**3*z),P=fernPaths(x,h+3*q,-PI/2+(R()-.5)*2.3,L,R,q);for(const o of[-w,0,w]){if(x+o+L<0||x+o-L>w)continue;g.save();g.translate(o,0);inkFern(g,P,.28+.5*R(),q);g.restore()}}},false);t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=16;return t})();
const paneMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,premultipliedAlpha:true,uniforms:{half_:{value:new T.Vector2()},fx:{value:1},env:{value:null},fr:{value:null}},
  vertexShader:'varying vec3 p;varying vec3 w;varying vec3 n,tx,ty;varying vec2 q;uniform float fx;void main(){p=position;q=vec2((uv.x-.5)*fx+.5,uv.y);w=(modelMatrix*vec4(position,1.)).xyz;mat3 m=mat3(modelMatrix);n=normalize(m*normal);tx=normalize(m*vec3(fx,0.,0.));ty=normalize(m*vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 p;varying vec3 w;varying vec3 n,tx,ty;varying vec2 q;uniform float fx;uniform vec2 half_;uniform samplerCube env;uniform sampler2D fr;${NOISE}
  vec3 E(vec3 d){return gl_FrontFacing?min(textureCube(env,vec3(-d.x,d.yz),2.2).rgb,vec3(1.4)):vec3(.17,.085,.04)*(.35+.9*smoothstep(-.5,.7,d.y))+vec3(1.,.55,.2)*(pow(max(dot(d,normalize(vec3(.35,.25,-.9))),0.),60.)+pow(max(dot(d,normalize(vec3(-.5,.1,-.85))),0.),240.))*.8;}
  void main(){float sd=gl_FrontFacing?1.:-1.;vec3 d=normalize(w-cameraPosition),N=n*sd;float fw=max(length(dFdx(p)),length(dFdy(p))),near=smoothstep(.0011,.00022,fw);
    // 到最近一根窗棂或窗框的距离
    vec2 a=abs(p.xy);float my=half_.y*.28,ed=min(min(half_.x-a.x,a.x-.004),min(half_.y-a.y,abs(p.y-my)-.004));
    float px=${(1/FN).toFixed(7)}*1.25;vec3 c=texture2D(fr,q).rgb,cx=texture2D(fr,q+vec2(px,0.)).rgb-c,cy=texture2D(fr,q+vec2(0.,px)).rgb-c;
    float gr=nn(p*1700.)*.6+nn(p*3900.)*.4,big=nn(vec3(p.xy*42.,fx*3.));
    float rime=smoothstep(.015,.0,ed+(big-.45)*.018)*.55;                                        // 贴着窗框结的一层细霜
    float f=clamp(c.r*(.82+.36*gr*near)+rime*mix(.8,.45+.8*gr,near),0.,1.);
    float fog=c.g*(.55+.7*big)*(1.-f*.6);
    vec3 H=normalize(N+(tx*cx.r+ty*cy.r)*-2.6*near+(tx*(nn(p*2300.)-.5)+ty*(nn(p*2300.+7.)-.5))*.5*near);
    // 屋外看：雪夜的冷光照在霜面上，屋里的灯火从背后透过来；屋里看正好反过来
    vec3 L=normalize(vec3(-.45,.72,.53));float li=.5+.5*dot(H,L),lo=.55+.45*dot(H,ty);
    vec3 cold=vec3(.40,.50,.68)*(.35+.75*li),warm=vec3(1.,.56,.27);
    vec3 ice=sd>0.?cold*.82+warm*.20*(.6+.4*lo):vec3(.42,.53,.74)*(.40+.45*li)+warm*.16*lo;
    vec3 mist=sd>0.?vec3(.36,.42,.54)*.62+warm*.17:vec3(.30,.38,.54)*.62+warm*.08;
    // 老玻璃不是绝对平的，倒影微微起伏
    vec3 G=normalize(N+tx*(nn(p*22.)-.5)*.030+ty*(nn(p*22.+9.)-.5)*.030);float ct=max(dot(-d,G),0.),F=.045+.955*pow(1.-ct,5.);F*=1.-.75*f;vec3 r=reflect(d,G);
    vec3 col=E(r)*F*1.25+E(reflect(d,normalize(G+tx*.012)))*F*.35;
    // 水珠：鼓起的小透镜，里面是倒过来的景，上沿暗、下沿亮，顶上一点高光
    float b=smoothstep(.06,.35,c.b)*near;vec3 B=normalize(N-(tx*cx.b+ty*cy.b)*3.2);vec3 bc=E(refract(d,B,.75))*.5+(sd>0.?warm*.16:vec3(.40,.47,.60))*(.55-.45*dot(B,ty))+vec3(1.)*pow(max(dot(reflect(d,B),L),0.),40.)*1.4;
    float af=f*.93,ag=clamp(fog*.50,0.,.5),ab=b*(sd>0.?.5:.34);
    // 冰晶的闪光，随视线一明一灭
    vec3 id=floor(p*1250.);float s=step(.992,hh(id))*smoothstep(.5,.12,length(fract(p.xy*1250.)-.5))*smoothstep(.75,1.,sin(hh(id+5.)*40.+dot(d,vec3(61.,83.,47.))))*near*f;
    col+=bc*ab*(1.-af);float t=1.-ab*(1.-af);col+=mist*ag*t*(1.-af);t*=1.-ag*(1.-af);col+=ice*af;t*=1.-af;col+=vec3(1.1,1.2,1.4)*s;
    float pu=smoothstep(.0016,.0004,ed);col*=1.-pu*.55;t*=1.-pu*.6;                               // 玻璃嵌进木槽的那道暗缝
    gl_FragColor=vec4(col,1.-t*(1.-F));}`});
