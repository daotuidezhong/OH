/* ───────── 精细建模工具 ───────── */
const noiseTex=(a,b)=>tex(128,128,(g,w)=>{g.fillStyle=a;g.fillRect(0,0,w,w);for(let i=0;i<2600;i++){g.globalAlpha=rnd(.05,.3);g.fillStyle=i%2?b:'#000';g.fillRect(rnd(w),rnd(w),rnd(1,4),rnd(1,3))}});
// 圆角方块
const rbox=(w,h,d,r)=>{r=min(r,w/2,h/2,d/2)*.999;const g=new T.BoxGeometry(2,2,2,3,3,3),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2],v=[0,0,0],c=[0,0,0];
  for(let i=0;i<p.count;i++){for(let k=0;k<3;k++){const q=p.getComponent(i,k);c[k]=Math.sign(q)*(H[k]-r);v[k]=abs(q)>.9?Math.sign(q):0}const l=hypot(...v)||1;for(let k=0;k<3;k++){p.setComponent(i,k,c[k]+v[k]/l*r);n.setComponent(i,k,v[k]/l)}}return g};
const rb=(b,k,w,h,d,r,x,y,z,rx,ry,rz)=>b.add(k,ISST.test(k)?chisel(w,h,d,r):WOODY.test(k)?wuv(rbox(w,h,d,r)):rbox(w,h,d,r),mat4(x,y,z,rx,ry,rz));
// 车削体：[半径,高度] 轮廓；smooth 时用样条圆滑
const lathe=(p,n=28,smooth=false)=>{let q=p.map(([r,y])=>new T.Vector2(max(r,1e-5),y));if(smooth)q=new T.SplineCurve(q).getPoints(p.length*5).map(v=>(v.x=max(v.x,1e-5),v));const g=new T.LatheGeometry(q,n),u=g.attributes.uv,y=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,y.getY(i)*7,u.getX(i)*.22);return g};
// 放样体：沿曲线变化粗细，做身体、鹿角、树枝
const loft=(pts,rad,seg=30,sd=12,mod=null)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),fr=c.computeFrenetFrames(seg,false),P=[],I=[],n=rad.length-1;
  const R=t=>{const x=t*n,i=min(n-1,x|0),f=x-i,a=rad[max(0,i-1)],b=rad[i],d=rad[i+1],e=rad[min(n,i+2)];return max(1e-5,.5*(2*b+(d-a)*f+(2*a-5*b+4*d-e)*f*f+(3*b-a-3*d+e)*f**3))};
  for(let j=0;j<=seg;j++){const u=j/seg,p=c.getPointAt(u),r=R(c.getUtoTmapping(u)),N=fr.normals[j],B=fr.binormals[j];for(let i=0;i<sd;i++){const a=i/sd*PI*2,q=mod?r*mod(u,i/sd):r,x=cos(a)*q,y=sin(a)*q;P.push(p.x+N.x*x+B.x*y,p.y+N.y*x+B.y*y,p.z+N.z*x+B.z*y)}}
  for(let j=0;j<seg;j++)for(let i=0;i<sd;i++){const k=(i+1)%sd,a=j*sd+i,b=j*sd+k,d=a+sd,e=b+sd;I.push(a,b,d,b,e,d)}
  const o=P.length/3,A=c.getPoint(0),Z=c.getPoint(1);P.push(A.x,A.y,A.z,Z.x,Z.y,Z.z);for(let i=0;i<sd;i++){const k=(i+1)%sd;I.push(o,k,i,o+1,seg*sd+i,seg*sd+k)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
const bare=g=>{g.deleteAttribute('uv');g.deleteAttribute('normal');return T.mergeVertices(g,1e-5)};
// 不规则团块：雪堆、石头
const lump=(r,amp,s=0,det=3,fq=2.2)=>{const g=bare(new T.IcosahedronGeometry(1,det)),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+amp*2*(fbm(x*fq+z*.7+s*3.1+9,y*fq+z*fq+s+5)-.5);p.setXYZ(i,x*r*k,y*r*k,z*r*k)}g.computeVertexNormals();return g};
// 鼓起的软垫（y 为厚度方向）
const puff=(w,h,d,sq=.42)=>{const g=bare(new T.BoxGeometry(2,2,2,12,4,12)),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),X=x*sqrt(1-y*y/2-z*z/2+y*y*z*z/3),Y=y*sqrt(1-z*z/2-x*x/2+z*z*x*x/3),Z=z*sqrt(1-x*x/2-y*y/2+x*x*y*y/3);p.setXYZ(i,mix(x,X,sq*.55)*w/2,mix(y,Y,sq*1.300)*h/2*(1+.22*(1-x*x)*(1-z*z)),mix(z,Z,sq*.55)*d/2)}g.computeVertexNormals();return g};
const rr=(w,d,r,y=0)=>{const P=[];for(const[sx,sz,a0]of[[1,1,0],[-1,1,PI/2],[-1,-1,PI],[1,-1,PI*1.500]])for(let i=0;i<=4;i++){const a=a0+i/4*PI/2;P.push(V(sx*(w/2-r)+cos(a)*r,y,sz*(d/2-r)+sin(a)*r))}return P};
const pipe=(b,k,w,d,r,y,t,m)=>b.add(k,new T.TubeGeometry(new T.CatmullRomCurve3(rr(w,d,r,y),true),72,t,6,true),m);
// 菱格拉扣面板，朝 +z
const tuft=(w,h,nx,ny,dp)=>surf(nx*14,ny*14,null,(u,v)=>{const a=u*nx,c=v*ny,k=abs(cos(PI/2*(a+c))*cos(PI/2*(a-c)));return[u*w/2,v*h/2,dp*(.25+.75*k**.32)*pil(u,12)*pil(v,10)]});
// 布带、毯子：沿折线铺一条有宽度的面
const strip=(pts,dir,w,n=26,wave=0)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.35),d=V(...dir).normalize();return surf(10,n,null,(u,v)=>{const p=c.getPoint((v+1)/2).addScaledVector(d,u*w/2);return[p.x,p.y+wave*sin(u*7+v*5),p.z+wave*cos(u*5+v*3)]})};
const extr=(sh,d,bv=0)=>new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:14});
const poly=(...p)=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)));
const leafG=(l,w)=>surf(6,10,null,(u,v)=>{const t=(v+1)/2;return[u*w*sin(PI*min(1,t*1.050+.02))**.7*(1-.25*(floor(t*6)%2)),.0+.12*w*(1-u*u)-l*.18*t*t,t*l]});
// 布料：按模型坐标生成织纹/针织/格子/天鹅绒，近看有起伏
const fab=(color,{pat='weave',f=1,sheen=.6,c2='#17402a',c3='#f0d9a0',rough=.9,uw=null}={})=>{const m=new T.MeshPhysicalMaterial({color,roughness:rough,sheen,sheenRoughness:.45,sheenColor:new T.Color(color).lerp(new T.Color(0xffffff),.35),side:T.DoubleSide,envMapIntensity:.8});
  const C=x=>{const c=new T.Color(x);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
  const P={weave:`h=sin(q.x*2600.*F)*sin(q.y*2600.*F);k=.86+.14*h;`,velvet:`h=nn(vP*900.*F)*.6;k=.86+.22*nn(vP*70.);`,
    knit:`vec2 s=q*vec2(300.,360.)*F;float cx=abs(fract(s.x)-.5)*2.;float cy=fract(s.y+cx*.55);h=(1.-pow(abs(cy-.5)*2.,2.))*(1.-pow(abs(cx-.5)*2.,3.)*.7);k=.5+.55*h;h*=2.4;`,
    plaid:`h=sin(q.x*2600.*F)*sin(q.y*2600.*F);vec2 s=fract(q*30.*F);vec2 a=step(.18,s)*step(s,vec2(.52));diffuseColor.rgb=mix(diffuseColor.rgb,${C(c2)},(a.x+a.y)*.45);vec2 l=step(abs(s-.72),vec2(.018))+step(abs(s-.08),vec2(.018));diffuseColor.rgb=mix(diffuseColor.rgb,${c3==='heart'||c3==='star'?'vec3(1.)':C(c3)},clamp(l.x+l.y,0.,1.)*.75);k=.86+.14*h;`,
    tabby:`h=nn(vP*1500.)*1.6;k=.9+.2*nn(vP*700.);float s1=sin(vP.x*520.-vP.z*560.+nn(vP*120.)*3.2);diffuseColor.rgb*=mix(vec3(1.06),vec3(.60,.44,.32),smoothstep(.45,.85,s1)*smoothstep(.066,.078,vP.y+.004*nn(vP*300.)));`,
    print:`h=sin(q.x*2600.*F)*sin(q.y*2600.*F);vec2 s=q*118.;s.x+=.5*mod(floor(s.y),2.);vec2 p=(fract(s)-.5)*2.;float d=HEART?length(vec2(p.x,p.y*1.05-.62*sqrt(abs(p.x))+.12))-.40:length(p)*(1.+.42*cos(atan(p.y,p.x)*5.-1.57))-.36;float pw=max(length(dFdx(q)),length(dFdy(q)))*236.;diffuseColor.rgb=mix(diffuseColor.rgb,${C(c2)},smoothstep(pw,-pw,d)*.92);k=.88+.12*h;`.replace('HEART',c3==='heart'?'true':'false'),
    stripe:`vec2 s=q*vec2(300.,360.)*F;float cx=abs(fract(s.x)-.5)*2.;float cy=fract(s.y+cx*.55);h=(1.-pow(abs(cy-.5)*2.,2.));k=.6+.42*h;h*=2.;diffuseColor.rgb=mix(diffuseColor.rgb,${C(c2)},step(.5,fract(s.y/7.)));`}[pat];
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN0=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vP;varying vec3 vN0;${NOISE}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {const float F=${f.toFixed(3)};vec3 an=abs(vN0);vec2 q=an.y>max(an.x,an.z)?vP.xz:an.x>an.z?vP.zy:vP.xy;${uw?`vec2 uc=vec2(${uw[0].toFixed(5)},${uw[1].toFixed(5)}),ud=vP.xz-uc;float ur=length(ud),uy=max(0.,${uw[3].toFixed(5)}-vP.y);q=uc+ud*(uy>1e-5&&ur>${uw[2].toFixed(5)}*.96?(${uw[2].toFixed(5)}+uy)/ur:1.);`:''}float h=0.,k=1.;${P}
       float fw=max(length(dFdx(vP)),length(dFdy(vP)));float fade=smoothstep(.0016,.00035,fw*F);diffuseColor.rgb*=mix(.92,k,fade);
       vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float de=dot(px,r1);h*=.00016*fade/F;if(abs(de)>1e-14)normal=normalize(normal-(dFdx(h)*r1+dFdy(h)*r2)/de);}`)};
  m.keepPos=true;m.customProgramCacheKey=()=>pat+f+c2+c3+(uw||'');return m};
const paper=(bg,fn)=>tex(512,512,g=>{const w=256;g.scale(2,2);g.fillStyle=bg;g.fillRect(0,0,w,w);fn(g,w)});
const flakeP=(g,x,y,s,c)=>{g.strokeStyle=c;g.lineWidth=s*.15;g.lineCap='round';for(let i=0;i<6;i++){const a=i*PI/3;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a)*s,y+sin(a)*s);for(const e of[-1,1]){const p=[x+cos(a)*s*.55,y+sin(a)*s*.55];g.moveTo(...p);g.lineTo(p[0]+cos(a+e*.8)*s*.34,p[1]+sin(a+e*.8)*s*.34)}g.stroke()}};
const PAPERS=[paper('#b3141c',(g,w)=>{for(let i=0;i<16;i++)flakeP(g,32+(i%4)*64+(i>>2)%2*20-10,32+(i>>2)*64,19,'#fff1dc')}),paper('#175238',(g,w)=>{g.fillStyle='#f2cf78';for(let i=0;i<36;i++){g.beginPath();g.arc(22+(i%6)*43,22+floor(i/6)*43+(i%2)*10,8,0,7);g.fill()}}),
  paper('#f6ead2',(g,w)=>{g.fillStyle='#c21a24';for(let i=-8;i<9;i++){g.beginPath();g.moveTo(i*44,256);g.lineTo(i*44+20,256);g.lineTo(i*44+276,0);g.lineTo(i*44+256,0);g.fill()}}),paper('#1d3f6e',(g,w)=>{for(let i=0;i<9;i++)flakeP(g,42+(i%3)*85,42+floor(i/3)*85,30,'#d8e8ff')}),paper('#c89a48',(g,w)=>{g.fillStyle='#7c1218';for(let i=0;i<25;i++){const x=26+(i%5)*51,y=30+floor(i/5)*51;g.beginPath();g.moveTo(x,y-17);g.lineTo(x-13,y+12);g.lineTo(x+13,y+12);g.fill()}})];
for(const p of['','i'])PAPERS.forEach((t,i)=>M[p+'gp'+i]=S(0xffffff,.42,{map:t}));
Object.assign(M,{stA:S(0x9b938b,.92,{map:noiseTex('#c9c2b8','#fff')}),stB:S(0x7f7a78,.92,{map:noiseTex('#c9c2b8','#fff')}),stC:S(0xaa9882,.92,{map:noiseTex('#cfc4b4','#fff')}),stD:S(0x686466,.92,{map:noiseTex('#c9c2b8','#fff')}),mort:S(0x4e4944,.98),
  knitR:fab(0xb5121b,{pat:'stripe',c2:'#f3e6cf',f:.7}),knitG:fab(0x1d5a3a,{pat:'knit',f:.7}),mitt:fab(0xb5121b,{pat:'knit',f:.8}),plaidO:fab(0xa3161c,{pat:'plaid',f:.8}),felt:S(0x141416,.95),ribR:S(0xc0141d,.35,{side:T.DoubleSide}),ribG:S(0xe5b44a,.3,{metalness:.7,side:T.DoubleSide,envMapIntensity:2}),
  oakO:S(0x8d6240,.75,{map:grain(false,'#c4b29a','#fff6e6',1100),bumpMap:texBump,bumpScale:1}),oakD:S(0x5b3b26,.8,{map:grain(true,'#c0ad94','#fff6e6',900)}),steel:S(0xcfd6dc,.18,{metalness:1,envMapIntensity:2.500}),glassW:new T.MeshPhysicalMaterial({color:0xfff2dc,transparent:true,opacity:.16,roughness:.05,envMapIntensity:3,side:T.DoubleSide,depthWrite:false}),
  floe:S(0xaedcf0,.18,{envMapIntensity:2.200}),leaf:S(0x1f6a3a,.4,{side:T.DoubleSide}),berry:S(0xc4101a,.18,{envMapIntensity:2}),card:S(0xc2161f,.75),beak:S(0xf09a28,.5),bag:S(0xffdfa8,.9,{side:T.DoubleSide,emissive:0xff9a35,emissiveIntensity:.95}),penB:S(0x1b2027,.5),dent:S(0xa9bad6,.95),straw:S(0xd2a956,.95),rope:S(0xb59463,.95),rabbit:S(0xe9e2da,.95),pinkO:S(0xe89a9c,.8),wax:S(0xfff0d8,.5,{emissive:0xffa050,emissiveIntensity:.35}),furD:S(0x4e3322,.9)});
const ST=['stA','stB','stC','stD'],anySt=()=>ST[floor(rnd(4))];
// 礼物：花纸按实际尺寸平铺到每个面（盒边不拉花），盒盖扣在盒身上；缎带是一整条，贴着盒身往上、绕过盒盖、从另一边下来。
// top=false 时不打蝴蝶结，盒顶是平的，好在上面再叠一盒；返回叠放面的高度
const gUV=(g,o,S)=>{const p=g.attributes.position,u=g.attributes.uv,n=p.count/6;for(let i=0;i<p.count;i++){const f=floor(i/n),x=p.getX(i),y=p.getY(i)+o,z=p.getZ(i);u.setXY(i,(f<2?(f?z:-z):x)/S+.5,(f===2?-z:f===3?z:y)/S+.06)}return g};
const giftBox=(b,w,h,d,p,r,top=true)=>{const S=max(w,d)*1.12,rr_=w*.028,lh=h*.25,e=w*.0075,rw=w*.165;b.add(p,gUV(rbox(w,h*.84,d,rr_),h*.42,S),mat4(0,h*.42,0));b.add(p,gUV(rbox(w*1.046,lh,d*1.046,rr_),h-lh/2,S),mat4(0,h-lh/2,0));
  const arch=(L,e)=>{const A=L/2,B=L*.523,y=h-lh,R=rr_+e,q=k=>{const P=[[A+k,0],[A+k,y-e*.6],[B+k,y+e*.5]];for(let i=0;i<=6;i++){const a=i/6*PI/2,c=rr_+k;P.push([B-rr_+cos(a)*c,h-rr_+sin(a)*c])}return P},O=q(e),I=q(-e*.4),M_=P=>P.map(([x,y])=>[-x,y]).reverse();return poly(...O,...M_(O),...[...I,...M_(I)].reverse())};
  b.add(r,new T.ExtrudeGeometry(arch(w,e),{depth:rw,bevelEnabled:false}),mat4(0,0,-rw/2));b.add(r,new T.ExtrudeGeometry(arch(d,e*1.7),{depth:rw,bevelEnabled:false}),mat4(-rw/2,0,0,0,PI/2,0));const y=h+e*1.7;if(!top)return y;
  // 蝴蝶结：四个圈两长两短，圈底压在缎带上；两条尾巴顺着盒面搭下来，末端剪成燕尾
  for(let i=0;i<4;i++){const a=i*PI/2+.6,L=w*(i%2?.30:.36);b.add(r,strip([[0,0,0],[L*.5,w*.17,0],[L,w*.15,0],[L*.97,w*.036,0],[L*.4,w*.006,0],[0,0,0]],[0,0,1],w*.135,24),mat4(0,y+.0002,0,0,a,0))}
  for(const a of[.1,2.500])b.add(r,surf(8,14,null,(u,v)=>{const t=(v+1)/2,x=w*.46*t-(t>.9?w*.05*(t-.9)*10*(1-abs(u)):0);return[x,e*.5+w*.035*sin(PI*min(1,t*1.15))*(1-t*.6)+w*.004*(1-u*u),u*w*.058]}),mat4(0,y,0,0,a,0));
  b.add(r,puff(w*.13,w*.095,w*.12,.8),mat4(0,y+w*.046,0,0,.6,0));return y};
const bow=(b,k,s,m)=>b.in(m,()=>{for(const e of[-1,1]){b.add(k,strip([[0,0,0],[e*.5*s,.38*s,.1*s],[e*s,.3*s,.12*s],[e*1.020*s,-.12*s,.1*s],[e*.5*s,-.16*s,.04*s],[0,0,0]],[0,.05,1],s*.5,24));b.add(k,strip([[0,0,.05*s],[e*.25*s,-.5*s,.12*s],[e*.4*s,-1*s,.08*s],[e*.62*s,-1.500*s,.12*s]],[1,0,.2],s*.34,16))}b.sph(k,.2*s,0,0,.08*s,1,.9,.8,12)});
const holly=(b,s,m,g='leaf',r='berry')=>b.in(m,()=>{for(const a of[-1.9,0,1.9])b.add(g,leafG(s,s*.36),mat4(0,0,0,-.25,a,0));for(let i=0;i<3;i++)b.sph(r,s*.17,cos(i*2.1)*s*.16,s*.12,sin(i*2.1)*s*.16,1,1,1,10)});
// 原木断面年轮
{const rings=tex(256,256,(g,w)=>{g.fillStyle='#f4e4c8';g.fillRect(0,0,w,w);for(let i=1;i<17;i++){g.strokeStyle=i%3?'rgba(150,95,50,.42)':'rgba(110,62,28,.6)';g.lineWidth=rnd(1.200,3);g.beginPath();for(let a=0;a<=64;a++){const t=a/64*PI*2,r=i*7.6+3*sin(t*3+i*.4)+2*sin(t*5+1);g.lineTo(w/2+cos(t)*r,w/2+sin(t)*r)}g.stroke()}g.strokeStyle='rgba(80,42,18,.6)';for(let i=0;i<6;i++){const a=rnd(7),r=rnd(30,105);g.lineWidth=1.600;g.beginPath();g.moveTo(w/2,w/2);g.lineTo(w/2+cos(a)*r,w/2+sin(a)*r);g.stroke()}});M.logEnd.map=rings;M.logEnd.needsUpdate=true;M.ringMap=rings}
